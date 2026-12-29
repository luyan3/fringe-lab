"use strict";
const fs = require("node:fs");
const assert = require("node:assert/strict");
const o = require("../optics");
const path = process.argv[2];
if (!path) throw new Error("Run node examples/replay.js fringelab-settings.json");
const saved = JSON.parse(fs.readFileSync(path, "utf8"));
assert.equal(saved.version, 1);
const result = o.simulate({...saved, input: saved.truth});
for (const key of ["measured", "fitted", "x"]) {
  assert.equal(result[key].length, saved[key].length);
  const difference = Math.max(...result[key].map((v,i) => Math.abs(v - saved[key][i])));
  assert.ok(difference < 1e-8, key + " changed by up to " + difference);
}
console.log("Replayed " + saved.count + " channels. Relative L2 error " + (result.error * 100).toFixed(3) + "%.");
