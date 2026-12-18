// Only inspect synthetic local Metro exports, never print any bundle contents.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const samples = ["Show feedback examples in More", "Hide feedback examples in More", "Security diagnostics", "Screen capture protection", "Manual results for this request only", "Material comparison", "Use previous materials", "Use refined materials", "Capture allowed for local review.", "Allow synthetic screenshots", "Test capture restrictions", "Feedback examples", "Sample sheet", "Sample destructive dialog",
  "Simulate pending response", "One sample notice", "Synthetic feedback only."];
const diagnostics = ["Tab motion laboratory","R4 Accepted","R5 A / Glide","R5 B / Inset","Capsule interruptions / starts","Feed starts / stops","Measure 8 seconds", "Sampling UI callbacks", "Use performance v2", "Next scenario /", "JS 50 ms timer max gap"];
const motionSamples = ["Motion comparison /", "Use original motion", "Use refined motion",
  "Replace motion notice", "Motion sample loading", "Motion sample empty", "Synthetic maximum"];
for (const variant of ["dev", "prod"]) {
  const folder = join(".expo", "feedback-" + variant, "_expo", "static", "js", "android");
  const files = readdirSync(folder).filter(name => /\.(js|hbc)$/.test(name));
  assert.ok(files.length);
  const bundles = files.map(file => readFileSync(join(folder, file)));
  const present = text => bundles.some(bytes => bytes.includes(text));
  for (const marker of ["Discard unsaved changes?", "Keep transaction", "Wallet created"])
    assert.ok(present(marker), "Expected live feedback path missing");
  const found = diagnostics.filter(present);
  console.log(variant, found.length + "/" + diagnostics.length, "benchmark fixtures");
  assert.equal(found.length, variant === "dev" ? diagnostics.length : 0);
  const matches = motionSamples.filter(present);
  console.log(variant, matches.length + "/" + motionSamples.length, "motion fixtures");
  assert.equal(matches.length, variant === "dev" ? motionSamples.length : 0);
  const count = samples.filter(present).length;
  console.log(variant, count + "/" + samples.length, "feedback fixtures");
  assert.equal(count, variant === "dev" ? samples.length : 0);
}
