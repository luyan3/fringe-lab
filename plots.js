"use strict";
const blue = "#1948e5", orange = "#e16b25", axisColor = "#627087";
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
function canvas(id) {
  const el = $(id), w = el.clientWidth, h = el.clientHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  el.width = Math.round(w * ratio);
  el.height = Math.round(h * ratio);
  const ctx = el.getContext("2d");
  ctx.scale(ratio, ratio);
  ctx.font = '11px "Segoe UI","Microsoft YaHei",sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = axisColor;
  return [ctx, w, h];
}
function line(ctx, x, y, u, v, color = "#e2e7ef", width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.stroke();
}
function circle(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, 4, 0, 2 * Math.PI); ctx.fill();
  ctx.strokeStyle = "white"; ctx.lineWidth = 1.5; ctx.stroke();
}
function drawSpectrum() {
  const [ctx, w, h] = canvas("spectrum");
  const left = 38, right = w - 20, top = 32, base = h - 40;
  const max = Math.max(...data.truth, ...data.x);
  const step = Math.ceil(max * 100 * 1.07 / 4 * (max < 0.05 ? 10 : 1)) / (max < 0.05 ? 10 : 1);
  const x = n => left + (right - left) * (n - O.LO) / (O.HI - O.LO);
  const y = a => base - a * 100 * (base - top) / (4 * step);
  ctx.textAlign = "left";
  ctx.fillText(t("y"), 0, 9);
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const v = y(step * i / 100);
    line(ctx, left, v, right, v, i ? "#e7ebf1" : "#c6cfde");
    ctx.fillText((step * i).toFixed(max < 0.05 ? 1 : 0), left - 10, v);
  }
  ctx.textAlign = "center";
  for (let n = O.LO; n <= O.HI; n += w < 480 ? 2 : 1) {
    line(ctx, x(n), top, x(n), base, "#eef1f7");
    ctx.fillText(n, x(n), base + 13);
  }
  ctx.fillText(t("x"), (left + right) / 2, h - 6);
  function path(values) {
    ctx.beginPath();
    O.axis.forEach((n, j) => ctx.lineTo(x(n), y(values[j])));
  }
  const wash = ctx.createLinearGradient(0, top, 0, base);
  wash.addColorStop(0, "rgba(42,96,248,0.24)");
  wash.addColorStop(1, "rgba(42,96,248,0.035)");
  path(data.x);
  ctx.lineTo(x(O.axis.at(-1)), base); ctx.lineTo(x(O.axis[0]), base);
  ctx.closePath(); ctx.fillStyle = wash; ctx.fill();
  path(data.x); ctx.strokeStyle = blue; ctx.lineWidth = 2.6; ctx.stroke();
  if (visible) {
    path(data.truth); ctx.strokeStyle = orange; ctx.lineWidth = 1.9;
    ctx.setLineDash([5, 5]); ctx.stroke(); ctx.setLineDash([]);
  }
  const tip = $("tooltip");
  tip.hidden = cursor === null;
  if (cursor !== null) {
    const target = O.LO + (cursor - left) / (right - left) * (O.HI - O.LO);
    const i = O.axis.reduce((k, n, j) => Math.abs(n - target) < Math.abs(O.axis[k] - target) ? j : k, 0);
    const xx = x(O.axis[i]);
    line(ctx, xx, top, xx, base, "#8394b5");
    if (visible) circle(ctx, xx, y(data.truth[i]), orange);
    circle(ctx, xx, y(data.x[i]), blue);
    tip.textContent = O.axis[i].toFixed(3) + " nm" +
      (visible ? "\n" + t("truth") + "  " + (100 * data.truth[i]).toFixed(3) + "%" : "") +
      "\n" + t("recovered") + "  " + (100 * data.x[i]).toFixed(3) + "%";
    tip.style.left = clamp(xx + 12 + tip.offsetWidth < w ? xx + 12 : xx - tip.offsetWidth - 12, 0, w - tip.offsetWidth) + "px";
    tip.style.top = top + "px";
  }
}
function drawMatrix() {
  const [ctx, w, h] = canvas("matrix");
  const l = 28, r = w - 15, a = 8, b = h - 24, rows = state.count;
  const colors = [[22,54,188],[244,247,252],[242,118,49]];
  const grid = document.createElement("canvas");
  grid.width = O.BINS; grid.height = rows;
  const gridCtx = grid.getContext("2d");
  const pixels = gridCtx.createImageData(O.BINS, rows);
  let p = 0;
  for (const row of data.actual) for (const v of row) {
    const c = colors[v < 0 ? 0 : 2], m = Math.abs(v);
    for (let k = 0; k < 3; k++) pixels.data[p++] = (1 - m) * colors[1][k] + m * c[k];
    pixels.data[p++] = 255;
  }
  gridCtx.putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(grid, l, a, r - l, b - a);
  ctx.textAlign = "right";
  for (const k of [0,rows/2,rows-1])
    ctx.fillText(k, l - 8, a + (b - a) * (k + 0.5) / rows);
  ctx.textAlign = "center";
  for (const j of [0,1,2,3,4]) ctx.fillText(O.LO + 2 * j, l + j * (r - l) / 4, h - 8);
  const y = a + (b - a) * (selected + 0.5) / rows;
  ctx.fillStyle = "#132147";
  ctx.beginPath(); ctx.moveTo(r + 1, y); ctx.lineTo(r + 9, y - 5);
  ctx.lineTo(r + 9, y + 5); ctx.fill();
}
function drawReadout() {
  const [ctx, w, h] = canvas("measured");
  const l = 32, r = w - 12, a = 9, b = h - 24, rows = state.count;
  const scale = Math.max(1, ...data.measured.map(Math.abs));
  const x = j => l + (j + 0.5) * (r - l) / rows;
  const y = v => (a + b) / 2 - v / scale * (b - a) / 2;
  for (const v of [-1,-0.5,0,0.5,1]) {
    ctx.textAlign = "right";
    ctx.fillText(v, l - 6, y(v));
    line(ctx, l, y(v), r, y(v), v === 0 ? "#bbc6dd" : "#e8edf6");
  }
  ctx.textAlign = "center";
  for (const j of [0,rows/4,rows/2,rows*3/4,rows-1]) ctx.fillText(j, x(j), h - 8);
  const bar = clamp(0.62 * (r - l) / rows, 1, 8);
  data.measured.forEach((v, j) => {
    ctx.fillStyle = j === selected ? "#12224b" : v < 0 ? blue : orange;
    ctx.fillRect(x(j) - bar / 2, y(0), bar, y(v) - y(0));
  });
  circle(ctx, x(selected), y(data.measured[selected]), "#12224b");
  $("channel").textContent = t("signal") + " " + selected;
  $("reading").textContent = data.measured[selected].toFixed(4);
}
function paint() { drawSpectrum(); drawMatrix(); drawReadout(); }
$("spectrum").onpointermove = e => { cursor = e.offsetX; drawSpectrum(); };
$("spectrum").onpointerleave = () => { cursor = null; drawSpectrum(); };
for (const id of ["matrix","measured"]) {
  $(id).onpointermove = e => {
    const f = id === "matrix" ? (e.offsetY - 8) / ($(id).clientHeight - 32)
      : (e.offsetX - 32) / ($(id).clientWidth - 44);
    selected = clamp(Math.floor(f * state.count), 0, state.count - 1);
    drawMatrix(); drawReadout();
  };
}
localize();
const observer = new ResizeObserver(paint);
for (const id of ["spectrum", "matrix", "measured"]) observer.observe($(id).parentElement);
