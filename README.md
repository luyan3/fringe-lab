# FringeLab

[Open the spectrometer](https://luyan3.github.io/fringe-lab/) · [中文实验](https://luyan3.github.io/fringe-lab/?lang=zh) · [中文指南](docs/zh-CN.md) · [8 photonics labs · 硅光实验手册](https://luyan3.github.io/mzi-studio/labs/#fringe-lab)

The simulated chip uses an array of Mach–Zehnder interferometers (MZIs) to recover a spectrum between 1546 and 1554 nm. Each row in the chip response image corresponds to one detector pair. Its signed reading is on the right.

在片上傅里叶变换光谱仪中，每个通道都能接收到多个波长的光。点「展开单通道」，可以看出哪些波长让差分读数增大，哪些让它减小。网页支持导入光谱，所有计算都在本机完成。

![FringeLab reconstructing a synthetic optical comb from 64 balanced MZI signals, with the response of channel 8 expanded below](docs/preview.png)

## Run it locally

Download the repository, extract it and open **[index.html](index.html)** in a current browser. No server, build step, account or external assets required. The **中文** button switches languages.

1. Start with the doublet and choose **64** channels. Turn **Use calibrated matrix** off, then on again. For the default seed 17 the relative spectral error falls from 22.89% to 2.46% with the same readings.
2. Set the line spacing to **0.36 nm**. Switch between **16** and **96** channels. Watch the valley between the peaks. Clear **Show input** to hide the dashed reference.
3. Choose **Notches** and compare smooth and sparse penalties. A low readout residual can coexist with a poor spectral estimate.
4. Point to a row of the response matrix, tap it, or use the up and down arrow keys. The bar on the right is the measured signal, with a black tick for its fit. Its sign tells you which complementary detector is brighter.

**Try a near-perfect fit with a poor spectrum.** Reset, choose **Notches**, set **Readout noise σ** to 4.00% and drag **Regularization** to 0. The RMS residual across 48 readings is `<0.001%`, yet the 128-bin spectrum has 50.08% relative error. Without resampling, raise regularization to 100. The RMS rises to 0.913% while the spectral error falls to 41.85%.

[Why the display used to show zero](https://github.com/luyan3/fringe-lab/issues/1) · [读出残差接近零，光谱为什么还会差这么多？](docs/zh-CN.md#读出残差和光谱误差)

[How much power could be hiding in the notch?](examples/cvxpy) Two nonnegative spectra match all 48 noisy readings, yet their powers in a 0.4 nm band differ by a factor of 3.24. The example finds both extremes with CVXPY and includes the spectra as a CSV.

## Inspect one channel

Choose **Isolate channel** below the matrix. The 128 bars show one interferometer’s response at each bin center. Multiply each response by the corresponding input power, then sum those products to get the displayed **Before noise** signal. Try channel 0, where every response is +1. Its noiseless signal equals the normalized input power.

The strip under the spectrum maps infrared wavelengths to false colors. Brightness scales with the square root of each recovered bin power relative to the maximum. The plot above it uses a linear scale. The two peak labels identify the largest bin of each trace separately. Point to a bin or focus the plot and use the left and right arrow keys to compare both values at the same wavelength.

## Try your own spectrum

Use [examples/multiline.csv](examples/multiline.csv) or a UTF-8 CSV of up to 2 MB with two numeric columns. The optional header is `wavelength_nm,power`. Use positive wavelengths in nm and nonnegative **linear spectral power density per nm** across 1546–1554 nm. Duplicate wavelengths are rejected. Samples can be unsorted.

FringeLab interpolates at 128 equal-frequency bin centers, weights each sample by the wavelength Jacobian proportional to $\lambda^2$, then normalizes to unit power. This midpoint approximation can miss narrow features. The imported file is the input to a simulated instrument. For a measured interferogram you would need its own transfer matrix, gain calibration and noise model.

**Export** writes individual CSV files for bin powers, readouts or the physical chip matrix. In the matrix CSV the first column is zero-based channel index and the remaining column labels are wavelengths in nm. The complete JSON preserves both matrices, normalized input, simulated measurements, fit, settings and solver iteration count. It omits the original file name and raw samples.

## A paired calibration experiment

Each row compares 100 simulated devices with and without exact calibration. A pair shares a chip, source and noise realization. These are **median relative spectral L² errors** for a synthetic 0.56 nm doublet, 25° phase-error standard deviation, 0.35% readout noise, smooth penalty strength 24 and seeds 1–100.

| MZIs | Design matrix | Calibrated matrix | Lower error after calibration |
| ---: | ---: | ---: | ---: |
| 16 | 67.79% | 56.89% | 98/100 |
| 32 | 35.80% | 12.97% | 100/100 |
| 48 | 32.55% | 8.77% | 100/100 |
| 64 | 30.41% | 2.81% | 100/100 |
| 96 | 29.37% | 1.80% | 100/100 |
| 128 | 29.24% | 1.80% | 100/100 |

These are simulations using Mulberry32 with Box–Muller sampling and separate seed streams for phase and readout noise. A different source, prior or calibration error can change the result.

The Node API exposes `matrix`, `measure` and `invert` for experiments with this chip model. The inverse solver's fixed step uses a bound on these particular cosine rows. Arbitrary measured matrices require a new bound. JSON files from the first prototype used another generator. Replay checks those files against the archived measurements.

With Node.js 20+ and no packages, run the tests, reproduce this table, or check a browser export with

~~~sh
node --test
node examples/compare.js
node examples/replay.js /path/to/fringelab-settings.json
~~~

## Model and inverse problem

The $M=128$ bins run from high to low optical frequency, with $u_j=(j+1/2)/M$. The frequency span is $B=c(1/\lambda_{\min}-1/\lambda_{\max})$. For group index $n_g=4.2$ the geometric path increment is $\Delta L=c/(2n_g B)\approx35.75$ µm. We assume a compensated phase reference at the high-frequency edge and negligible group-index variation. Channel $k=0,\ldots,N-1$ has excess arm length $L_k=k\Delta L$.

After normalizing out common splitting and detector gain, the balanced signal is

$$
A_{kj}=10^{-\alpha L_k/20}\cos(\pi k u_j+\phi_k),\qquad y=Ax+\epsilon.
$$

Here $L_k$ is in cm for loss $\alpha=2$ dB/cm. The excess arm's field attenuation multiplies the interference term. $x$ contains fractions of input power. Independent zero-mean Gaussian phase offsets are fixed for each chip, with $\phi_0=0$. The zero-delay row measures total power. Noise is additive Gaussian, specified as a percentage of the normalized input. The transfer image always shows the physical matrix $A$.

For recovery, $H=A$ with calibration, or the nominal zero-error matrix otherwise. The estimate minimizes

$$
\frac{1}{2M}\Vert Hz-y\Vert_2^2+R(z),\qquad z\geq 0.
$$

For slider value $s$, let $w=(s/100)^2$. Smooth mode uses $R=0.25w\Vert Dz\Vert_2^2/2$ with first differences $D$. Sparse mode uses $R=0.004w\Vert z\Vert_1$. There is no exact sum constraint, so the sparsity penalty can reduce recovered power. The solver uses accelerated projected gradient (FISTA), a conservative step bound and at most 240 iterations. It can stop early at a maximum projected step below $10^{-10}$. Finite iterations can leave optimization error.

Relative spectral error is $\Vert z-x\Vert_2/\Vert x\Vert_2$. Readout RMS error is $\Vert Hz-y\Vert_2/\sqrt{N}$ in fractions of total branch input. The brightest recovered bin is reported without sub-bin fitting.

**Limits.** Fewer than 128 rows leave the linear system underdetermined. Neither fine grid spacing nor two visible reconstructed peaks guarantees a particular resolution. The simulation omits thermal drift, nonlinear dispersion, detector saturation, correlation, shot noise and calibration uncertainty. Channel-normalized noise stays fixed as the array grows, so this is not a link budget for a fixed optical power split among more detectors.

## Background

The following papers describe physical devices and reconstruction methods that motivate this simplified model.

- [Velasco et al., Optics Letters 38, 706–708 (2013)](https://pubmed.ncbi.nlm.nih.gov/23455272/) describe an array of silicon spiral waveguides with transformation-matrix calibration.
- [Podmore et al., Optics Letters 42, 1440–1443 (2017)](https://opg.optica.org/ol/abstract.cfm?uri=ol-42-7-1440) study sparse recovery from subsets of an on-chip interferogram.
- [Temperature dependence mitigation in stationary Fourier-transform on-chip spectrometers](https://opg.optica.org/ol/abstract.cfm?uri=ol-42-11-2239) explains why drift can matter in a real device.

## License

[MIT](LICENSE) © 2026 luyan3.
