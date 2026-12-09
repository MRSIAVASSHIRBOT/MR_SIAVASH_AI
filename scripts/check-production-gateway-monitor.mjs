import { pathToFileURL } from "node:url";

const MAX_RESPONSE_BYTES = 4096;
const REQUEST_TIMEOUT_MS = 20_000;

export function isCloudflareAccessLogin(location, gatewayBaseUrl) {
  if (typeof location !== "string" || !location) return false;
  try {
    const base = new URL(gatewayBaseUrl);
    const target = new URL(location, base);
    const allowedHost =
      target.hostname === base.hostname ||
      target.hostname === "cloudflareaccess.com" ||
      target.hostname.endsWith(".cloudflareaccess.com");
    return (
      target.protocol === "https:" &&
      allowedHost &&
      target.pathname.startsWith("/cdn-cgi/access/login/") &&
      !target.username &&
      !target.password
    );
  } catch {
    return false;
  }
}

export function assessProbe({ kind, status, errorCode, location }, gatewayBaseUrl) {
  if (kind === "admin") {
    if (status === 401 && errorCode === "admin_auth_required") return true;
    if (status === 403) return true; // Explicit denial by an upstream access policy.
    return status === 302 && isCloudflareAccessLogin(location, gatewayBaseUrl);
  }
  return status === 400 && errorCode === "consent_required";
}

async function readBoundedBody(response) {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (total <= MAX_RESPONSE_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      chunks.push(value);
    }
    if (total > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      return null;
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function runProbe(base, probe) {
  const url = new URL(probe.path, base);
  const init = {
    method: probe.method,
    redirect: "manual",
    cache: "no-store",
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    headers: {},
  };
  if (probe.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(probe.body);
  }

  let response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    const report = {
      probe: probe.name,
      path: probe.path,
      transport_error: error?.name || "Error",
      ok: false,
    };
    console.log(JSON.stringify(report));
    return false;
  }

  const text = await readBoundedBody(response);
  let payload = null;
  if (typeof text === "string") {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }
  const location = response.headers.get("location");
  const kind = probe.kind;
  const errorCode = typeof payload?.error?.code === "string" ? payload.error.code : null;
  const ok = assessProbe({ kind, status: response.status, errorCode, location }, base);

  let redirectHost = null;
  let redirectPath = null;
  if (location) {
    try {
      const target = new URL(location, base);
      redirectHost = target.hostname;
      redirectPath = target.pathname;
    } catch {
      redirectHost = "invalid";
    }
  }

  console.log(JSON.stringify({
    probe: probe.name,
    path: probe.path,
    status: response.status,
    content_type: response.headers.get("content-type"),
    request_id: typeof payload?.request_id === "string" ? payload.request_id.slice(0, 80) : null,
    error_code: errorCode,
    response_bytes: text === null ? `>${MAX_RESPONSE_BYTES}` : Buffer.byteLength(text),
    redirect_host: redirectHost,
    redirect_path: redirectPath,
    ok,
  }));
  return ok;
}

async function main() {
  let base;
  try {
    base = new URL(process.env.GATEWAY_BASE_URL || "");
    if (base.protocol !== "https:" || base.pathname !== "/" || base.search || base.hash) {
      throw new Error("GATEWAY_BASE_URL must be an HTTPS origin.");
    }
  } catch {
    console.error("Production monitor: GATEWAY_BASE_URL is missing or invalid.");
    process.exitCode = 2;
    return;
  }

  const probes = [
    { name: "admin-page", path: "/admin", method: "GET", kind: "admin" },
    { name: "admin-dashboard", path: "/v1/admin/dashboard", method: "GET", kind: "admin" },
    { name: "admin-analytics", path: "/v1/admin/analytics/daily", method: "GET", kind: "admin" },
    {
      name: "support-consent",
      path: "/v1/support/tickets",
      method: "POST",
      kind: "consent",
      body: {
        category: "question",
        subject: "production monitor consent check",
        message: "This request must not create a ticket.",
      },
    },
    {
      name: "analytics-consent",
      path: "/v1/analytics/events",
      method: "POST",
      kind: "consent",
      body: { consent: false, event: "page_view", route: "home" },
    },
  ];

  let failed = false;
  for (const probe of probes) {
    if (!(await runProbe(base, probe))) failed = true;
  }
  if (failed) {
    console.error("Production monitor: one or more admin-denial or consent probes failed; inspect the structured probe records above.");
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
