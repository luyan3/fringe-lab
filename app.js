"use strict";
const $ = id => document.getElementById(id);
const O = globalThis.Optics;
const messages = {
  en: {
    subtitle: "Silicon photonic spectrometer", guide: "Guide", export: "Export",
    source: "Input spectrum", reset: "Reset", pair: "Doublet", comb: "Comb",
    band: "Broadband", dip: "Notches", import: "Import spectrum CSV", spacing: "Line separation",
    array: "Interferometer array", count: "MZI channels", phase: "Phase error σ",
    noise: "Readout noise σ", random: "Resample", recovery: "Reconstruction",
    calibration: "Use calibrated matrix", strength: "Regularization", smooth: "Smooth", sparse: "Sparse",
    simulation: "SIMULATION · 1546–1554 nm", spectrum: "Spectral reconstruction",
    truth: "Input", recovered: "Reconstruction", error: "Relative L² error", peak: "Peak bin",
    rms: "Readout RMS error", maxDelay: "Max. arm imbalance", matrix: "Transfer matrix",
    response: "Chip response", interferogram: "Interferogram", balanced: "Balanced signal",
    footer: "Idealized model · 128 frequency bins · Computed locally", x: "Wavelength (nm)",
    y: "Power per bin (%)", signal: "Channel", seed: "Seed", bin: "Bin", hide: "Show or hide the input",
    columns: "Expected wavelength_nm,power with finite, nonnegative linear power.",
    range: "Cover the entire 1546–1554 nm range.", duplicate: "Remove duplicate wavelengths.",
    power: "No usable power at the bin centers.", size: "Choose a file up to 2 MB.", read: "Could not read the CSV.",
    exportText: "Download this simulation. Power is in fractions of total input. The matrix contains the physical response before readout noise.",
    spectra: "Input and reconstruction", observations: "Measured and fitted signals",
    transfer: "Chip response matrix", settings: "Complete experiment",
    help: [
      ["Can you resolve two lines?", "Choose Doublet and set separation to 0.36 nm. Compare 16 and 96 channels. The longer path imbalance captures faster spectral variations. Hover over the plots to inspect samples."],
      ["What does calibration fix?", "Increase phase error, then toggle the calibrated matrix. The same noisy readings are decoded using either the true simulated chip or its nominal design. Resampling changes both fabrication errors and detector noise."],
      ["How is the signal recovered?", "Each row is the signed difference between two complementary MZI outputs. The solver fits nonnegative bin powers. Smooth penalizes adjacent-bin differences. Sparse penalizes total absolute power and can suppress weak lines. Fewer than 128 readings leave the linear problem underdetermined."],
      ["Reading the errors", "Relative L² error compares the entire recovered spectrum to the simulated input. RMS error compares fitted and measured signals in units of input power. A low residual alone cannot establish accurate recovery. The peak is the brightest recovered bin."],
      ["Bring your own spectrum", "Import two numeric columns, wavelength_nm,power (header optional). Use nanometres and linear spectral power density per nm, covering 1546–1554 nm. Data are interpolated at 128 bin centers, converted to bin power and normalized. Very narrow features may be missed. Files stay on this device."],
      ["Model limits", "The delay step is 35.75 µm at group index 4.2. We model loss of 2 dB/cm in the extra path and independent Gaussian phase and readout errors. Calibration is exact. Dispersion, thermal drift and correlated noise are omitted. See README for equations."]
    ]
  },
  zh: {
    subtitle: "硅光片上光谱仪", guide: "指南", export: "导出",
    source: "输入光谱", reset: "重置", pair: "双峰", comb: "光频梳", band: "宽带", dip: "吸收谷",
    import: "导入光谱 CSV", spacing: "双峰间距", array: "干涉仪阵列", count: "MZI 通道数",
    phase: "相位误差 σ", noise: "读出噪声 σ", random: "重新采样", recovery: "光谱重建",
    calibration: "使用校准矩阵", strength: "正则化强度", smooth: "平滑", sparse: "稀疏",
    simulation: "仿真 · 1546–1554 nm", spectrum: "光谱重建对照", truth: "输入光谱", recovered: "重建光谱",
    error: "相对 L² 误差", peak: "最强谱点", rms: "读出均方根误差", maxDelay: "最大几何臂长差",
    matrix: "传输矩阵", response: "芯片响应", interferogram: "空间干涉图", balanced: "差分信号",
    footer: "理想化模型 · 128 个频率采样点 · 本地计算", x: "波长 (nm)", y: "单个频率区间功率占比 (%)",
    signal: "通道", seed: "种子", bin: "谱点", hide: "显示或隐藏输入光谱",
    columns: "需要两列数字 wavelength_nm,power，功率为非负线性值。", range: "光谱应完整覆盖 1546–1554 nm。",
    duplicate: "请去掉重复的波长。", power: "采样中心没有可用的光功率。", size: "文件大小须在 2 MB 以内。", read: "无法读取此 CSV。",
    exportText: "下载当前仿真结果。功率按总输入归一化，传输矩阵为添加读出噪声前的芯片响应。",
    spectra: "输入与重建光谱", observations: "测量与拟合的差分信号", transfer: "芯片传输矩阵", settings: "完整仿真实验",
    help: [
      ["两个峰还能分开吗？", "选择双峰，间距调到 0.36 nm，比较 16 和 96 个通道。更大的臂长差能捕捉更细的光谱变化。将指针移到图上可查看对应数值。"],
      ["校准修正了什么？", "调高相位误差，反复切换校准开关。相同的带噪声信号会分别用仿真芯片的真实矩阵和设计矩阵重建。重新采样会同时改变制造误差和探测器噪声。"],
      ["如何重建光谱？", "每个通道使用 MZI 两个互补输出的差值。求解器约束各谱点功率非负。平滑模式惩罚相邻谱点的差异，稀疏模式惩罚功率绝对值之和，可能压低弱峰。通道数少于 128 时，线性问题欠定。"],
      ["怎样看误差？", "相对 L² 误差衡量重建光谱与仿真输入的偏差。读出均方根误差衡量拟合信号与测量信号的偏差，以输入总功率为基准。拟合残差小仍可能重建出错误的谱形。最强谱点取自重建结果。"],
      ["导入自己的光谱", "两列数字，表头 wavelength_nm,power 可省略。波长单位为 nm，覆盖 1546–1554 nm。第二列为每纳米的线性光谱功率密度。插值到 128 个频率区间中心后换算并归一化。很窄的谱线可能漏采。文件仅在本机读取。"],
      ["模型边界", "群折射率取 4.2，几何臂长差步长约 35.75 µm，额外路径损耗取 2 dB/cm。相位误差和读出噪声独立且服从高斯分布。假设校准完全精确，忽略色散、温漂和相关噪声。公式见 README。"]
    ]
  }
};
const defaults = { kind: "pair", count: 48, spacing: 0.56, jitter: 25, noise: 0.35,
  method: "smooth", strength: 24, seed: 17, calibrated: true };
let lang = navigator.language.startsWith("zh") ? "zh" : "en";
let state = { ...defaults }, custom, data, selected = 8, cursor = null, visible = true;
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
  document.title = "FringeLab · " + t("subtitle");
  $("lang").textContent = lang === "en" ? "中文" : "English";
  for (const el of document.querySelectorAll("[data-t]")) el.textContent = t(el.dataset.t);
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
    el.style.setProperty("--p", 100 * (el.value - el.min) / (el.max - el.min) + "%");
    el.previousElementSibling.value = value;
  }
  const max = O.axis[data.x.indexOf(Math.max(...data.x))];
  $("seed").textContent = t("seed") + " " + state.seed;
  $("length").textContent = "ΔL = " + O.step.toFixed(2) + " µm";
  $("dimension").textContent = state.count + " × " + O.BINS;
  $("error").innerHTML = (data.error * 100).toFixed(2) + "<small>%</small>";
  $("peak").innerHTML = Math.max(...data.x) > 0 ? max.toFixed(2) + " <small>nm</small>" : "—";
  $("rms").innerHTML = (data.residual * 100).toFixed(3) + "<small>%</small>";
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
  state = { ...defaults }; selected = 8; visible = true; custom = null;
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
