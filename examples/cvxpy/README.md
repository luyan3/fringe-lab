# Two spectra, the same 48 detector readings

How much light falls in the absorption notch near 1549 nm? The same set of
simulated readings can put **0.952468% to 3.084883%** of the incident power
in the six bins with centers in [1548.8, 1549.2) nm.

| Spectrum | Power in those bins | Readout RMS | Relative spectral L² error |
| --- | ---: | ---: | ---: |
| Simulated input | 1.190133% | 4.910726% | 0% |
| FringeLab, regularization 0 | 1.884477% | 0.00000514% | 50.08% |
| Minimum band power | 0.952468% | < 0.0000001% | 155.15% |
| Maximum band power | 3.084883% | < 0.0000001% | 148.97% |

[Compare all 128 bins](spectra.csv). Each column after the wavelength holds
bin powers as fractions of the normalized incident power. Any convex mixture
of the last two columns fits the readings too.

## Run the example

From the repository root with Node.js and Python installed, run

~~~sh
python -m pip install "cvxpy>=1.6,<2"
python examples/cvxpy/bounds.py
~~~

Add `--csv` to regenerate the table of spectra. Tested with Node.js 24,
Python 3.12, CVXPY 1.10.0 and Clarabel 0.11.1. The script calls
[FringeLab's simulator](../../optics.js) once using Notches, seed 17,
48 calibrated channels, 25° phase jitter, 4% readout noise σ and zero
regularization. The input row's RMS is the realized noise in this draw.

## Check the endpoints

Let $b$ be the six-bin indicator. Solve $\min c^\mathsf{T}z$ subject to
$Az=y$ and $z\geq0$, first with $c=b$ and then $c=-b$. The equality uses
the **noisy** readings. Channel zero measures total power and forces both
solutions to sum to 0.9764072033. Adding a unit-sum constraint would make
this system infeasible.

The [script](bounds.py) also checks the dual weights $d$ from CVXPY.
If $A^\mathsf{T}d\leq c$, then $y^\mathsf{T}d\leq c^\mathsf{T}z$ for every
feasible spectrum. Both computed objectives agree with their bounds within
$10^{-9}$ in input-power units. The same tolerance applies to each reading.

These extremes describe exact interpolation of one noise realization.
The simulated input itself misses the noisy data, so the interval has
no statistical coverage guarantee. A physical smoothness prior or a noise
budget changes the feasible set.
