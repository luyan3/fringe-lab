"use strict";
const $ = id => document.getElementById(id);
const O = globalThis.Optics;
const messages = {
  en: {
    subtitle: "On-chip Fourier spectrometer simulation", guide: "Guide", export: "Export",
    source: "Input spectrum", reset: "Reset", pair: "Doublet", comb: "Comb",
    band: "Broadband", dip: "Notches", import: "Import CSV", spacing: "Line spacing",
    count: "MZI channels", phase: "Phase error σ", noise: "Readout noise σ",
    random: "Resample", recovery: "Reconstruction", calibration: "Use calibrated matrix",
    strength: "Regularization", smooth: "Smooth", sparse: "Sparse",
    spectrum: "Power in each wavelength bin", truth: "Show input", input: "Input",
    recovered: "Recovered", error: "Relative L² error", peak: "Peak bin",
    rms: "RMS", belowFloor: "&lt;0.001", maxDelay: "Max. ΔL", matrix: "Chip response",
    interferogram: "Readout", balanced: "Measured", fitted: "Fit", increment: "Step",
    footer: "128 equal frequency bins. Each reading is the difference between two detector outputs.",
    limits: "Ideal calibration. No thermal drift.",
    strip: "False-color spectrum, 1546–1554 nm", single: "Isolate channel", all: "Show matrix",
    projected: "Before noise", channelGuide: "Each bar gives the channel response to a single wavelength.",
    y: "Power per bin (%)", signal: "Channel", seed: "Seed", hide: "Show or hide the input trace",
    channelHint: "Select a row to compare its reading with the fit.",
    spectrumHint: "Use the left and right arrow keys to inspect each wavelength. Press Escape to close the reading.",
    previous: "Previous channel", next: "Next channel", close: "Close",
    columns: "Use two numeric columns, wavelength_nm and power. Power must be linear and nonnegative.",
    range: "Cover the full range from 1546 to 1554 nm.", duplicate: "Remove duplicate wavelengths.",
    power: "No usable power at the bin centers.", size: "Choose a file up to 2 MB.", read: "Could not read this file. Choose a UTF-8 CSV.",
    exportText: "Power is a fraction of total input. The chip matrix contains only the physical response, before readout noise.",
    spectra: "Input and recovered spectra", observations: "Measured and fitted signals",
    transfer: "Chip response matrix", settings: "Complete experiment",
    help: [
      ["Separate two lines", "Set the doublet spacing to 0.36 nm. Compare 16 channels with 96. The additional interferometers sample longer delays. Watch the valley between the two peaks."],
      ["Read a spectrum", "The dashed line is the input. The solid line shows the reconstruction. The strip below uses false colors for infrared wavelengths. Each bin brightens with the square root of its recovered power relative to the largest bin. Use the plot for percentages. Click a wavelength or use the left and right arrow keys."],
      ["Read a channel", "A matrix row gives the physical response of one Mach–Zehnder interferometer. The bar on the same row shows the noisy difference of its detector signals in fractions of input power. The black tick is the fitted value. Point to a row, tap, or use the up and down arrow keys."],
      ["Isolate a channel", "Use Isolate channel under the matrix. Each bar on the left is one coefficient between −1 and +1. Multiply the coefficients by the corresponding input powers and add them to get this channel’s signal before noise. Channel 0 gives the total input power."],
      ["Test calibration", "Increase phase error and switch the calibrated matrix off. The readings stay fixed. The solver now uses the nominal design. Resample draws new phase offsets and noise."],
      ["Choose a penalty", "Both solvers enforce nonnegative power. Smooth penalizes differences between neighboring bins. Sparse penalizes total absolute power, which can suppress weak lines. With fewer than 128 channels the linear problem is underdetermined."],
      ["Compare the errors", "Relative L² error measures the spectral mismatch. RMS measures differences between fitted and measured signals as a percentage of total input. Even a close fit can give the wrong spectrum. The peak is the brightest recovered bin."],
      ["Import a spectrum", "Use a UTF-8 CSV up to 2 MB with two columns, wavelength_nm and power. The header is optional. Cover 1546–1554 nm with nonnegative linear power density per nm. The app samples at 128 frequency bin centers and normalizes their power. Very narrow lines may be missed. The file stays on your device."],
      ["Model limits", "At group index 4.2 the arm imbalance step is 35.75 µm. The model assumes 2 dB/cm of loss along the extra path, independent Gaussian phase and readout errors, and exact calibration. It omits higher-order dispersion, thermal drift and correlated noise."]
    ]
  },
  zh: {
    subtitle: "片上傅里叶变换光谱仪仿真", guide: "指南", export: "导出",
    source: "输入光谱", reset: "重置", pair: "双峰", comb: "光频梳", band: "宽带", dip: "吸收谷",
    import: "导入 CSV", spacing: "双峰间距", count: "MZI 通道数",
    phase: "相位误差 σ", noise: "读出噪声 σ", random: "重新采样", recovery: "光谱重建",
    calibration: "使用校准矩阵", strength: "正则化强度", smooth: "平滑", sparse: "稀疏",
    spectrum: "各谱点的功率占比", truth: "显示输入光谱", input: "输入", recovered: "重建",
    error: "相对 L² 误差", peak: "最强谱点", rms: "均方根误差", belowFloor: "&lt;0.001", maxDelay: "最大臂长差",
    matrix: "芯片响应矩阵", interferogram: "差分读数", balanced: "测量值", fitted: "拟合值", increment: "臂长差步长",
    footer: "光谱按频率等分为 128 份，每个通道记录两个探测器的读数之差。",
    limits: "假设校准准确，忽略热漂移。", strip: "重建光谱伪彩色图，1546–1554 nm", single: "展开单通道", all: "显示矩阵",
    projected: "加噪前", channelGuide: "每根柱子代表该通道对一个波长的响应。",
    y: "单个谱点功率占比 (%)", signal: "通道", seed: "随机种子", hide: "显示或隐藏输入光谱",
    channelHint: "选择一行，对照这个通道的读数和拟合值。",
    spectrumHint: "用左右方向键查看各谱点，按 Esc 关闭读数。",
    previous: "上一个通道", next: "下一个通道", close: "关闭",
    columns: "请使用 wavelength_nm 和 power 两列数字，功率应为非负线性值。", range: "光谱应覆盖 1546–1554 nm。",
    duplicate: "请去掉重复的波长。", power: "采样中心没有可用的光功率。", size: "请使用不超过 2 MB 的文件。", read: "无法读取文件，请选择 UTF-8 编码的 CSV。",
    exportText: "各项功率都以总输入功率为基准。矩阵记录芯片的实际响应，未叠加读出噪声。",
    spectra: "输入与重建光谱", observations: "测量与拟合的差分信号", transfer: "芯片响应矩阵", settings: "完整仿真实验",
    help: [
      ["分开相邻的谱线", "把双峰间距调到 0.36 nm，比较 16 和 96 个通道。新增的干涉仪可以采到更长的延迟。观察两个峰之间的谷底怎么变化。"],
      ["读取光谱", "虚线表示输入，实线表示重建结果。下方色带用伪彩色区分近红外波长。亮度按各谱点重建功率与最大值之比的平方根映射。要比较功率，请看上方曲线。点选波长或按左右方向键可以逐点读数。"],
      ["查看通道", "每一行对应一个马赫–曾德尔干涉仪。左侧是芯片对各波长的响应，右侧横条是同一行两个探测器的差分读数，黑色短线是拟合值。各读数以总输入功率为 1。移动指针、点选图中任一行或按上下方向键可切换通道。"],
      ["展开单通道", "点矩阵下方的「展开单通道」。左图每根柱子代表一个谱点的响应系数，范围为 −1 至 +1。将各系数乘以对应的输入功率再求和，就得到加噪前的差分读数。第 0 通道读出总输入功率。"],
      ["比较校准前后", "调高相位误差，再关闭「使用校准矩阵」。读数不变，求解器改用设计矩阵重建。点「重新采样」会同时更换相位偏差和读出噪声。"],
      ["选择正则化方式", "两种算法都约束各谱点功率非负。平滑模式惩罚相邻谱点的差值，稀疏模式惩罚功率绝对值之和，可能压低弱峰。通道数少于 128 时，线性问题欠定。"],
      ["比较误差", "相对 L² 误差反映重建光谱偏离输入光谱的程度。均方根误差衡量拟合值与差分读数的偏差，按总输入功率的百分比显示。即使读数拟合得很好，谱形仍可能失真。最强谱点取自重建结果。"],
      ["导入光谱", "请使用不超过 2 MB 的 UTF-8 CSV，表头 wavelength_nm,power 可省略。波长覆盖 1546–1554 nm，第二列为每纳米的非负线性功率密度。程序在 128 个频率区间的中心采样，换算功率并归一化。很窄的谱线可能漏采。文件只在本机读取。"],
      ["仿真假设", "群折射率为 4.2，几何臂长差步长约 35.75 µm，额外路径损耗为 2 dB/cm。相位误差和读出噪声相互独立，均服从高斯分布。假设校准完全准确，忽略高阶色散、热漂移和相关噪声。"]
    ]
  }
};
const defaults = { kind: "pair", count: 48, spacing: 0.56, jitter: 25, noise: 0.35,
  method: "smooth", strength: 24, seed: 17, calibrated: true };
let lang = new URLSearchParams(location.search).get("lang") || navigator.language;
lang = lang.startsWith("zh") ? "zh" : "en";
let state = { ...defaults }, custom, data, selected = 8, cursor = null, visible = true;
let showRow = false;
const t = key => messages[lang][key];
const groups = { kind: ["pair", "comb", "band", "dip"], count: [16, 32, 48, 64, 96, 128], method: ["smooth", "sparse"] };

function spark(key) {
  const v = O.source(key, 1.4);
  const scale = 17 / Math.max(...v);
  const nodes = v.map((a, i) => 19 - a * scale);
  return '<svg viewBox="0 0 36 21" aria-hidden="true"><polyline points="' +
    Array.from(nodes, (y, i) => (i * 35 / 127).toFixed(1) + "," + y.toFixed(1)).join(" ") + '"/></svg>';
}
function localize() {
  document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
  document.title = "FringeLab | " + t("subtitle");
  $("lang").textContent = lang === "en" ? "中文" : "English";
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
  $("prev").setAttribute("aria-label", t("previous"));
  $("next").setAttribute("aria-label", t("next"));
  for (const el of document.querySelectorAll(".close")) el.setAttribute("aria-label",t("close"));
  $("truth").title = t("hide");
  $("spectrum").setAttribute("aria-label", t("spectrum"));
  $("matrix").setAttribute("aria-label", t("matrix"));
  $("measured").setAttribute("aria-label", t("interferogram"));
  $("instructions").replaceChildren();
  for (const [header, paragraph] of t("help")) {
    const b = document.createElement("b"), p = document.createElement("p");
    b.textContent = header;
    p.textContent = paragraph;
    $("instructions").append(b, p);
  }
  for (const [id, options] of Object.entries(groups)) {
    $(id).replaceChildren();
    for (const value of options) {
      const button = document.createElement("button");
      button.dataset.value = value;
      if (id === "kind") button.innerHTML = spark(value);
      button.append(id === "count" ? String(value) : t(value));
      button.onclick = () => {
        state[id] = value;
        if (id === "kind") {
          custom = null;
          $("problem").hidden = true;
        }
        run();
      };
      $(id).append(button);
    }
  }
  $("files").replaceChildren();
  for (const id of ["spectra", "observations", "transfer", "settings"]) {
    const b = document.createElement("button"), code = document.createElement("code");
    code.textContent = id === "settings" ? "JSON ↓" : "CSV ↓";
    b.append(t(id), code);
    b.onclick = () => save(id);
    $("files").append(b);
  }
  if (!$("problem").hidden) $("problem").textContent = t($("problem").dataset.error);
  run();
}
function run() {
  const input = state.kind === "custom" ? custom.values : O.source(state.kind, state.spacing);
  data = O.simulate({ ...state, input });
  selected = Math.min(selected, state.count - 1);
  $("spacingRow").hidden = state.kind !== "pair";
  $("filename").textContent = custom ? custom.name : t("import");
  $("file").parentElement.classList.toggle("active", Boolean(custom));
  $("calibrated").checked = state.calibrated;
  $("truth").setAttribute("aria-pressed", visible);
  for (const id in groups)
    for (const b of $(id).children) b.setAttribute("aria-pressed", b.dataset.value === String(state[id]));
  const outputs = { spacing: state.spacing.toFixed(2) + " nm", jitter: state.jitter + "°",
    noise: state.noise.toFixed(2) + "%", strength: state.strength };
  for (const [id, value] of Object.entries(outputs)) {
    const el = $(id);
    el.value = state[id];
    el.setAttribute("aria-valuetext", value);
    el.style.setProperty("--p", 100 * (el.value - el.min) / (el.max - el.min) + "%");
    el.previousElementSibling.value = value;
  }
  const max = O.axis[data.x.indexOf(Math.max(...data.x))];
  $("seed").textContent = t("seed") + " " + state.seed;
  $("length").textContent = t("increment") + " " + O.step.toFixed(2) + " µm";
  $("analysis").style.setProperty("--channels",state.count);
  $("error").innerHTML = (data.error * 100).toFixed(2) + "<small>%</small>";
  $("peak").innerHTML = Math.max(...data.x) > 0 ? max.toFixed(2) + " <small>nm</small>" : "—";
  // Keep three decimals, but a positive residual that would print as 0.000 shows the smallest shown step instead.
  const rms = data.residual * 100, rmsText = rms === 0 ? "0.000" : rms.toFixed(3) === "0.000" ? t("belowFloor") : rms.toFixed(3);
  $("rms").innerHTML = rmsText + "<small>%</small>";
  $("delay").innerHTML = ((state.count - 1) * O.step / 1000).toFixed(3) + " <small>mm</small>";
  paint();
}
function save(id) {
  const asCSV = rows => rows.map(r => r.join(",")).join("\r\n") + "\r\n";
  let payload;
  if (id === "settings") {
    payload = JSON.stringify({ version: 1, generator: "mulberry32", ...state, wavelength_nm: O.axis, ...data },
      (_, v) => ArrayBuffer.isView(v) ? Array.from(v) : v, 2);
  } else if (id === "spectra") {
    payload = asCSV([["wavelength_nm","input_fraction","recovered_fraction"],
      ...O.axis.map((x, i) => [x, data.truth[i], data.x[i]])]);
  } else if (id === "observations") {
    payload = asCSV([["channel","imbalance_um","measured","fitted"],
      ...data.actual.map((_, i) => [i, i * O.step, data.measured[i], data.fitted[i]])]);
  } else {
    payload = asCSV([["channel", ...O.axis], ...data.actual.map((v, i) => [i, ...v])]);
  }
  const json = id === "settings", a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([payload], { type: json ? "application/json" : "text/csv" }));
  a.download = "fringelab-" + id + (json ? ".json" : ".csv");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
for (const el of document.querySelectorAll('input[type="range"]'))
  el.oninput = () => { state[el.id] = Number(el.value); run(); };
$("lang").onclick = () => { lang = lang === "en" ? "zh" : "en"; localize(); };
$("guide").onclick = () => $("docs").showModal();
$("export").onclick = () => $("save").showModal();
$("reset").onclick = () => {
  state = { ...defaults }; selected = 8; visible = true; cursor = null; custom = null; showRow = false;
  $("problem").hidden = true; run();
};
$("calibrated").onchange = e => { state.calibrated = e.target.checked; run(); };
$("resample").onclick = () => { state.seed++; run(); };
$("truth").onclick = () => { visible = !visible; run(); };
$("file").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  try {
    if (file.size > 2000000) throw new Error("size");
    const values = O.fromCSV(await file.text());
    custom = { name: file.name, values };
    state.kind = "custom";
    $("problem").hidden = true;
    run();
  } catch (err) {
    const key = ["size","power","columns","duplicate","range"].includes(err.message) ? err.message : "read";
    $("problem").dataset.error = key;
    $("problem").textContent = t(key);
    $("problem").hidden = false;
  } finally {
    e.target.value = "";
  }
};
