// A paired, seeded comparison. Calibration changes only the inverse operator.
"use strict";
const o = require("../optics");
const seeds = Array.from({length: 100}, (_, j) => j + 1);
function median(values) {
  const s = values.slice().sort((a,b) => a-b);
  return (s[49] + s[50]) / 2;
}
console.log("channels,nominal_median_pct,calibrated_median_pct,improved_out_of_100");
for (const count of [16,32,48,64,96,128]) {
  const nominal = [], calibrated = [];
  for (const seed of seeds) {
    const config = { input: o.source("pair", 0.56), count, jitter: 25, noise: 0.35,
      method: "smooth", strength: 24, seed };
    nominal.push(o.simulate({...config,calibrated:false}).error * 100);
    calibrated.push(o.simulate({...config,calibrated:true}).error * 100);
  }
  const better = calibrated.filter((e, i) => e < nominal[i]).length;
  console.log([count, median(nominal).toFixed(2), median(calibrated).toFixed(2), better].join(","));
}
