import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflowDirectory = path.join(root, ".github", "workflows");

test("every workflow checkout is immutable and does not persist credentials", () => {
  const files = readdirSync(workflowDirectory).filter((name) => name.endsWith(".yml") || name.endsWith(".yaml"));
  assert.ok(files.length > 0, "workflow inventory must not be empty");

  for (const file of files) {
    const source = readFileSync(path.join(workflowDirectory, file), "utf8");
    const checkoutPattern = /^\s*(?:-\s*)?uses:\s*actions\/checkout@[0-9a-f]{40}\b/gm;
    const allCheckoutPattern = /^\s*(?:-\s*)?uses:\s*actions\/checkout@[^\s#]+/gm;
    const checkouts = source.match(checkoutPattern) ?? [];
    const allCheckoutRefs = source.match(allCheckoutPattern) ?? [];
    const safeCredentialSettings = source.match(/^\s*persist-credentials:\s*false\s*$/gm) ?? [];

    assert.equal(
      checkouts.length,
      allCheckoutRefs.length,
      "Every actions/checkout reference must use a full immutable commit SHA",
    );
    assert.equal(
      safeCredentialSettings.length,
      checkouts.length,
      "Every checkout must explicitly disable persisted credentials",
    );
  }
});
