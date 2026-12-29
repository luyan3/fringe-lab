"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const o = require("../optics.js");
const defaults = { input: o.source("pair"), count: 64, jitter: 25, noise: 0.35,
  calibrated: true, seed: 17, method: "smooth", strength: 24 };
const sum = v => v.reduce((a,b) => a+b, 0);
const near = (a,b,tol=1e-10) => assert.ok(Math.abs(a-b)<tol, a+" differs from "+b);
test("bin centers progress in wavelength with uniform frequency intervals", () => {
  near(o.step, 35.75125, 1e-9);
  near(2 * o.step * 1e-6 * 4.2 * o.bandwidth / 299792458, 1);
  for (let j = 1; j < o.BINS; j++) {
    assert.ok(o.axis[j] > o.axis[j-1]);
    near((1/o.axis[j-1]-1/o.axis[j]) * 299792458e9 / o.bandwidth, 1/o.BINS);
  }
});
test("DC, amplitude bounds and analytic delta-line response", () => {
  const A = o.matrix(64, 0, 0);
  const v = new Float64Array(o.BINS);
  v[29] = 1;
  const y = o.project(A,v);
  near(y[0],1);
  for (let k=1;k<64;k++) {
    const attenuation = 10 ** (-2*k*35.75125/10000/20);
    const u = (1/o.LO - 1/o.axis[29]) / (1/o.LO - 1/o.HI);
    near(y[k], attenuation*Math.cos(k*Math.PI*u));
    assert.ok(A[k].every(z=>Math.abs(z)<=1));
  }
});
test("nominal cosine rows are orthogonal even with path attenuation", () => {
  const A = o.matrix(o.BINS,0,13);
  for (let k=0;k<o.BINS;k++) {
    const col = o.project(A,A[k]);
    for (let j=0;j<o.BINS;j++) if (k!==j) near(col[j],0);
  }
});
test("full-rank unregularized recovery of a noiseless spectrum", () => {
  for (const kind of ["pair","comb","dip","band"]) {
    const result = o.simulate({...defaults,input:o.source(kind),count:128,jitter:0,noise:0,strength:0});
    assert.ok(result.error < 1e-6);
    assert.ok(result.residual < 1e-7);
  }
});
test("calibration improves the fixed doublet example without modifying readings", () => {
  const cal = o.simulate(defaults);
  const ideal = o.simulate({...defaults,calibrated:false});
  assert.deepEqual(cal.measured,ideal.measured);
  assert.ok(cal.error < 0.03 && ideal.error > 0.20);
  assert.notDeepEqual(cal.measured,o.simulate({...defaults,seed:18}).measured);
});
test("changing channel count preserves the common prefix, including noise", () => {
  const small = o.simulate({...defaults,count:16}), large = o.simulate(defaults);
  assert.deepEqual(small.actual,large.actual.slice(0,16));
  assert.deepEqual(small.measured,large.measured.slice(0,16));
});
test("consecutive chip seeds preserve the first channels' Gaussian scales", () => {
  const noise = [], phases = [];
  for (let seed = 1; seed <= 2048; seed++) {
    const A = o.matrix(2,10,seed);
    const y = o.measure(A,defaults.input,1,seed);
    noise.push((y[0]-1)*100);
    // For k=1, columns 0 and M/2 differ by pi/2, recovering the phase.
    const phi = Math.atan2(-A[1][o.BINS/2],A[1][0]) - Math.PI/(2*o.BINS);
    phases.push(phi*180/(Math.PI*10));
  }
  for (const values of [noise,phases]) {
    near(sum(values)/values.length,0,0.07);
    near(Math.sqrt(sum(values.map(v=>v*v))/values.length),1,0.07);
  }
  near(sum(noise.map((v,i)=>v*phases[i]))/noise.length,0,0.07);
});
test("the two nonnegative recovery penalties have distinct effects", () => {
  const smooth = o.simulate({...defaults,count:16});
  const sparse = o.simulate({...defaults,count:16,method:"sparse"});
  assert.ok(sparse.error < smooth.error);
  for (const fit of [sparse,smooth]) {
    assert.ok(fit.x.every(v=>Number.isFinite(v)&&v>=0));
    near(sum(fit.truth), 1);
    assert.deepEqual(fit.fitted,o.project(fit.assumed,fit.x));
  }
});
test("CSV accepts unsorted density, optional header and linear interpolation", () => {
  const power = o.fromCSV("wavelength_nm,power\r\n1554,3e0\r\n1546,1");
  const weights = o.axis.map(x => (1+(x-1546)/4)*x*x);
  power.forEach((p,i) => near(p,weights[i]/sum(weights)));
  near(sum(o.fromCSV("1546,1\n1554,1")),1);
  const file = fs.readFileSync(path.join(__dirname,"../examples/multiline.csv"),"utf8");
  near(sum(o.fromCSV(file)),1);
});
test("malformed, negative, incomplete or empty spectra are rejected", () => {
  for (const csv of ["","1546,0\n1554,0","1546,-1\n1554,2","1547,1\n1554,2",
    "1546,6\n1554,5\n1554,7","1546,\n1554,1","1546,1e999\n1554,1",
    "1546,0x2\n1554,1","1546,1\n1554,1,2"]) assert.throws(()=>o.fromCSV(csv));
});
test("unsupported model dimensions and solver choices fail explicitly", () => {
  for (const changes of [{count:0},{count:129},{count:32.5},{jitter:-1},
    {noise:-1},{input:[1]},{method:"invalid"},{strength:120}])
    assert.throws(()=>o.simulate({...defaults,...changes}));
});
test("strong phase errors, high noise and extreme regularization remain finite", () => {
  for (const count of [16,128]) for (const method of ["smooth","sparse"]) for (const strength of [0,100]) {
    const f = o.simulate({...defaults,count,method,strength,noise:4,jitter:60});
    assert.ok(Number.isFinite(f.error) && Number.isFinite(f.residual));
    assert.ok(f.x.every(v=>v>=0));
  }
});
