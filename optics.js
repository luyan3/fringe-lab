// CommonJS for headless runs, a single browser global for offline use.
(function (root) {
  "use strict";
  const BINS = 128, LO = 1546, HI = 1554;
  const C = 299792458, NG = 4.2;
  const bandwidth = C * 1e9 * (1 / LO - 1 / HI); // Hz
  const step = C / (2 * NG * bandwidth) * 1e6; // micrometres
  const axis = Array.from({ length: BINS }, (_, j) =>
    1 / (1 / LO - ((j + 0.5) / BINS) * (1 / LO - 1 / HI)));

  // Mulberry32 mixes all seed bits before the first Box–Muller draw.
  // Adjacent device seeds must not force similar first-channel errors.
  function normal(seed) {
    let s = seed >>> 0;
    function random() {
      s = (s + 0x6d2b79f5) >>> 0;
      let z = Math.imul(s ^ (s >>> 15), s | 1);
      z ^= z + Math.imul(z ^ (z >>> 7), z | 61);
      return ((z ^ (z >>> 14)) >>> 0) / 4294967296 + 0.5 / 4294967296;
    }
    return () => Math.sqrt(-2 * Math.log(random())) * Math.cos(2 * Math.PI * random());
  }
  function normalize(values) {
    const total = values.reduce((a, b) => a + b, 0);
    if (!(total > 0) || !Number.isFinite(total) ||
        values.some(x => !Number.isFinite(x) || x < 0))
      throw new Error("power");
    return Float64Array.from(values, x => x / total);
  }
  // Sample a wavelength density, including the Jacobian for equal-frequency bins.
  function sample(density) {
    return normalize(axis.map(x => density(x) * (x / 1550) ** 2));
  }
  function source(kind, spacing = 0.56) {
    return sample(x => {
      const line = (mu, sigma) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2);
      switch (kind) {
        case "pair":
          return line(1550 - spacing / 2, 0.085) + 0.74 * line(1550 + spacing / 2, 0.098);
        case "comb":
          return [0.51, 0.86, 0.69, 1, 0.84, 0.45, 0.31].reduce(
            (y, a, j) => y + a * line(1547.6 + 0.8 * j, 0.063), 0);
        case "band":
          return line(1548.42, 0.65) + 0.39 * line(1549.68, 0.83) + 0.76 * line(1551.59, 0.46);
        case "dip":
          return (0.91 + 0.04 * (x - 1550)) * (1 - 0.91 * line(1548.98, 0.17)
            - 0.64 * line(1551.22, 0.10) - 0.4 * line(1551.62, 0.14));
        default: throw new Error("source");
      }
    });
  }
  function fromCSV(text) {
    const lines = text.trim().split(/\r?\n/).filter(l => l.trim().length);
    if (/^wavelength_nm\s*,\s*power\s*$/i.test(lines[0])) lines.shift();
    const rows = lines.map(line => {
      const fields = line.split(",").map(s => s.trim());
      if (fields.length !== 2 || fields.some(f => !/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(f)))
        throw new Error("columns");
      const [x, y] = fields.map(Number);
      if (!Number.isFinite(x) || !Number.isFinite(y) || y < 0 || x <= 0) throw new Error("columns");
      return [x, y];
    }).sort((a, b) => a[0] - b[0]);
    if (rows.length < 2 || rows[0][0] > LO || rows.at(-1)[0] < HI) throw new Error("range");
    if (rows.some(([x], i) => i && x === rows[i - 1][0])) throw new Error("duplicate");
    let k = 1;
    return sample(x => {
      while (rows[k][0] < x) k++;
      const [x0, y0] = rows[k - 1], [x1, y1] = rows[k];
      return y0 + (y1 - y0) * ((x - x0) / (x1 - x0));
    });
  }
  function matrix(count, phaseDegrees, seed) {
    if (!Number.isInteger(count) || count < 1 || count > BINS ||
        !Number.isFinite(phaseDegrees) || phaseDegrees < 0) throw new RangeError("array");
    const gaussian = normal(seed);
    return Array.from({ length: count }, (_, k) => {
      const phase = k === 0 ? 0 : phaseDegrees * Math.PI / 180 * gaussian();
      // Balanced readout (difference of complementary outputs) per input branch.
      const amplitude = 10 ** (-2 * k * step / 1e4 / 20); // assumed 2 dB/cm excess power loss
      return Float64Array.from(axis, (_, j) =>
        amplitude * Math.cos(Math.PI * k * (j + 0.5) / BINS + phase));
    });
  }
  function dot(a, b) {
    let s = 0;
    for (let j = 0; j < a.length; j++) s += a[j] * b[j];
    return s;
  }
  function project(A, x) {
    return Float64Array.from(A, row => dot(row, x));
  }
  function measure(A, input, noise, seed) {
    if (input.length !== BINS || !Number.isFinite(noise) || noise < 0) throw new RangeError("signal");
    const gaussian = normal(seed ^ 0xa6b3e629);
    return project(A, input).map(x => x + noise / 100 * gaussian());
  }
  function distance(a, b) {
    let d = 0;
    for (let i = 0; i < a.length; i++) d += (a[i] - b[i]) ** 2;
    return Math.sqrt(d);
  }
  // Nonnegative FISTA on ||Ax-y||²/(2M) plus a slope or sparsity penalty.
  // Only use the response family from matrix(). Other instruments can require
  // a different Lipschitz bound and therefore a different step size.
  function invert(A, y, method = "smooth", strength = 25, limit = 240) {
    if (!["smooth", "sparse"].includes(method) || !(strength >= 0 && strength <= 100) ||
        !Number.isInteger(limit) || limit < 1 || !A.length || y.length !== A.length ||
        A.some(row => row.length !== BINS)) throw new RangeError("solver");
    const weight = (strength / 100) ** 2;
    const smooth = method === "smooth" ? 0.25 * weight : 0;
    const sparse = method === "sparse" ? 0.004 * weight : 0;
    // The cosine and sine bases give ||A||²/M <= 1.5, and ||D||² <= 4.
    const rate = 1 / (1.5 + 4 * smooth);
    const x = new Float64Array(BINS), z = x.slice(), g = x.slice();
    let t = 1;
    for (let it = 1; it <= limit; it++) {
      g.fill(0);
      for (let k = 0; k < A.length; k++) {
        const row = A[k], residual = (dot(row, z) - y[k]) / BINS;
        for (let j = 0; j < BINS; j++) g[j] += row[j] * residual;
      }
      for (let j = 1; j < BINS; j++) {
        const slope = smooth * (z[j] - z[j - 1]);
        g[j] += slope;
        g[j - 1] -= slope;
      }
      const nextT = (1 + Math.sqrt(1 + 4 * t * t)) / 2;
      let change = 0;
      for (let j = 0; j < BINS; j++) {
        const next = Math.max(0, z[j] - rate * (g[j] + sparse));
        change = Math.max(change, Math.abs(next - z[j]));
        z[j] = next + (t - 1) / nextT * (next - x[j]);
        x[j] = next;
      }
      if (change < 1e-10) return { x, iterations: it };
      t = nextT;
    }
    return { x, iterations: limit };
  }
  function simulate({ input, count, jitter, noise, seed, calibrated, method, strength }) {
    if (input.length !== BINS || !Number.isFinite(noise) || noise < 0) throw new RangeError("signal");
    const truth = normalize(input);
    const actual = matrix(count, jitter, seed);
    const assumed = calibrated ? actual : matrix(count, 0, seed);
    const measured = measure(actual, truth, noise, seed);
    const { x, iterations } = invert(assumed, measured, method, strength);
    const fitted = project(assumed, x);
    return { truth, actual, assumed, measured, fitted, x, iterations,
      error: distance(x, truth) / Math.sqrt(dot(truth, truth)),
      residual: distance(fitted, measured) / Math.sqrt(count) };
  }
  const api = { BINS, LO, HI, axis, step, bandwidth, source, fromCSV, matrix, project, measure, invert, simulate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Optics = api;
})(globalThis);
