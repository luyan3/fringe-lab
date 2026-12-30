"""Bound the power in one absorption band using 48 simulated MZI readings."""
import json
import subprocess
import sys
from pathlib import Path

import cvxpy as cp
import numpy as np
from numpy.testing import assert_allclose


def experiment():
    script = """
        const o = require('./optics');
        const s = o.simulate({
            input: o.source('dip'), count: 48, jitter: 25, noise: 4,
            seed: 17, calibrated: true, method: 'smooth', strength: 0
        });
        console.log(JSON.stringify([
            o.axis, s.actual.map(row => [...row]), [...s.measured], [...s.truth], [...s.x]
        ]));
    """
    raw = subprocess.check_output(
        ["node", "-e", script], cwd=Path(__file__).resolve().parents[2]
    )
    return tuple(np.asarray(v) for v in json.loads(raw))


def extreme(A, y, c):
    """Minimize c @ z. Negate c to get the opposite endpoint."""
    z = cp.Variable(A.shape[1], nonneg=True)
    readings = A @ z == y
    lp = cp.Problem(cp.Minimize(c @ z), [readings])
    lp.solve(solver=cp.CLARABEL, tol_feas=1e-11, tol_gap_abs=1e-11, tol_gap_rel=1e-11)
    if lp.status != cp.OPTIMAL:
        raise RuntimeError(lp.status)
    assert_allclose(A @ z.value, y, atol=1e-9, rtol=0)
    if z.value.min() < 0:
        raise ValueError("Negative bin power")

    # A.T @ d <= c implies y @ d <= c @ z for every feasible z.
    # Channel zero is all ones, so a single shift covers dual roundoff.
    d = -readings.dual_value
    d[0] -= max(0, np.max(A.T @ d - c)) + 1e-12
    if (A.T @ d > c).any():
        raise ValueError("Infeasible dual weights")
    assert_allclose(y @ d, c @ z.value, atol=1e-9, rtol=0)
    return z.value


def main():
    nm, A, y, truth, fit = experiment()
    assert_allclose(A[0], 1, atol=0, rtol=0)
    band = ((nm >= 1548.8) & (nm < 1549.2)).astype(float)
    low = extreme(A, y, band)
    high = extreme(A, y, -band)
    print("spectrum      band power       readout RMS      relative L2 error")
    for name, z in [("input", truth), ("app", fit), ("minimum", low), ("maximum", high)]:
        rms = np.sqrt(np.mean((A @ z - y)**2))
        error = np.linalg.norm(z - truth) / np.linalg.norm(truth)
        print(f"{name:10} {band @ z:12.6%} {rms:18.12%} {error:18.6%}")
    print(f"Total power in either exact fit: {y[0]:.8%}")
    if "--csv" in sys.argv:
        np.savetxt(
            Path(__file__).with_name("spectra.csv"),
            np.column_stack((nm, truth, fit, low, high)),
            fmt="%.15g", delimiter=",", comments="",
            header="center_nm,input,app,band_min,band_max",
        )


if __name__ == "__main__":
    main()
