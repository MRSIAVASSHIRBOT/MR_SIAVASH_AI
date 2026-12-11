import test from "node:test";
import assert from "node:assert/strict";
import { assessProbe, isCloudflareAccessLogin } from "./check-production-gateway-monitor.mjs";

const base = "https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev";

test("admin access accepts the application-level unauthorized contract", () => {
  assert.equal(assessProbe({ kind: "admin", status: 401, errorCode: "admin_auth_required" }, base), true);
  assert.equal(assessProbe({ kind: "admin", status: 401, errorCode: "wrong_error" }, base), false);
});

test("admin access accepts explicit upstream denial and verified Cloudflare Access login redirects", () => {
  assert.equal(assessProbe({ kind: "admin", status: 403 }, base), true);
  assert.equal(
    assessProbe({
      kind: "admin",
      status: 302,
      location: "https://team.cloudflareaccess.com/cdn-cgi/access/login/example",
    }, base),
    true,
  );
  assert.equal(
    assessProbe({
      kind: "admin",
      status: 302,
      location: "https://attacker.example/cdn-cgi/access/login/example",
    }, base),
    false,
  );
  assert.equal(
    assessProbe({
      kind: "admin",
      status: 302,
      location: "https://example.cloudflareaccess.com/other",
    }, base),
    false,
  );
});

test("consent probes require the exact non-mutating rejection contract", () => {
  assert.equal(assessProbe({ kind: "consent", status: 400, errorCode: "consent_required" }, base), true);
  assert.equal(assessProbe({ kind: "consent", status: 400, errorCode: "invalid_analytics_event" }, base), false);
  assert.equal(assessProbe({ kind: "consent", status: 200, errorCode: null }, base), false);
});

test("Cloudflare Access redirect validator requires HTTPS and an expected login path", () => {
  assert.equal(isCloudflareAccessLogin("/cdn-cgi/access/login/app", base), true);
  assert.equal(isCloudflareAccessLogin("http://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/cdn-cgi/access/login/app", base), false);
  assert.equal(isCloudflareAccessLogin("https://mr-siavash-ai-gateway.mrsiavashirbot.workers.dev/login", base), false);
});
