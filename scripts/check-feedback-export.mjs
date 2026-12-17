// Only inspect synthetic local Metro exports, never print any bundle contents.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const samples = ["Feedback examples", "Sample sheet", "Sample destructive dialog",
  "Simulate pending response", "One sample notice", "Synthetic feedback only."];
for (const variant of ["dev", "prod"]) {
  const folder = join(".expo", "feedback-" + variant, "_expo", "static", "js", "android");
  const files = readdirSync(folder).filter(name => /\.(js|hbc)$/.test(name));
  assert.ok(files.length);
  const bundles = files.map(file => readFileSync(join(folder, file)));
  const present = text => bundles.some(bytes => bytes.includes(text));
  for (const marker of ["Discard unsaved changes?", "Keep transaction", "Wallet created"])
    assert.ok(present(marker), "Expected live feedback path missing");
  const count = samples.filter(present).length;
  console.log(variant, count + "/" + samples.length, "feedback fixtures");
  assert.equal(count, variant === "dev" ? samples.length : 0);
}
