export const MAX_JSON_INPUT_BYTES = 64 * 1024;
export const MAX_JSON_OUTPUT_BYTES = 512 * 1024;
export const MAX_JSON_DEPTH = 64;
export const MAX_JSON_NODES = 10_000;

function measureJsonTree(root) {
  const pending = [{ value: root, depth: 0 }];
  let nodes = 0;
  let depth = 0;

  while (pending.length) {
    const current = pending.pop();
    nodes += 1;
    depth = Math.max(depth, current.depth);

    if (nodes > MAX_JSON_NODES) {
      return { ok: false, code: "too_many_nodes", nodes, depth };
    }
    if (current.depth > MAX_JSON_DEPTH) {
      return { ok: false, code: "too_deep", nodes, depth: current.depth };
    }

    if (current.value !== null && typeof current.value === "object") {
      for (const child of Object.values(current.value)) {
        pending.push({ value: child, depth: current.depth + 1 });
      }
    }
  }

  return { ok: true, nodes, depth };
}

export function inspectJsonInput(input) {
  if (typeof input !== "string") {
    return { ok: false, code: "invalid_input", bytes: 0 };
  }

  const bytes = new TextEncoder().encode(input).byteLength;
  if (bytes > MAX_JSON_INPUT_BYTES) {
    return { ok: false, code: "input_too_large", bytes };
  }
  if (!input.trim()) {
    return { ok: false, code: "empty_input", bytes };
  }

  let value;
  try {
    value = JSON.parse(input);
  } catch {
    return { ok: false, code: "invalid_json", bytes };
  }

  const measurement = measureJsonTree(value);
  if (!measurement.ok) {
    return { ...measurement, bytes };
  }

  return {
    ok: true,
    value,
    bytes,
    nodes: measurement.nodes,
    depth: measurement.depth,
  };
}

export function serializeJsonValue(value, mode = "pretty") {
  if (mode !== "pretty" && mode !== "compact") {
    throw new TypeError("Unsupported JSON output mode");
  }

  const output = mode === "compact"
    ? JSON.stringify(value)
    : JSON.stringify(value, null, 2);

  if (typeof output !== "string") {
    throw new TypeError("JSON value could not be serialized");
  }

  const bytes = new TextEncoder().encode(output).byteLength;
  if (bytes > MAX_JSON_OUTPUT_BYTES) {
    throw new RangeError("Formatted JSON output exceeds the supported size");
  }

  return { text: output, bytes };
}
