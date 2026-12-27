import numpy as np
from lmfit import Parameters, Minimizer
from models.fourpl import fourpl


def fit_curve(x, y, config=None):
    """
    Robust 4PL curve fitting with fallback strategies for sparse data.
    """

    config = config or {}

    x = np.array(x, dtype=float)
    y = np.array(y, dtype=float)

    # Sort by x for better stability
    order = np.argsort(x)
    x = x[order]
    y = y[order]

    # Estimate initial parameters
    y_min = float(np.min(y))
    y_max = float(np.max(y))
    x_med = float(np.median(x))

    # Build parameter sets — try multiple initializations
    param_sets = [
        # Standard init
        {"A": y_min, "B": 1.0, "C": x_med, "D": y_max},
        # If B is negative (inverse curve)
        {"A": y_min, "B": -1.0, "C": x_med, "D": y_max},
        # Wider initial slope
        {"A": y_min, "B": 0.5, "C": x_med, "D": y_max},
        # Alternative C estimate (mid-point of log range)
        {"A": y_min, "B": 1.0, "C": np.exp((np.log(max(x_med, 1e-9)) + np.log(max(np.max(x), 1e-8))) / 2), "D": y_max},
    ]

    best_result = None
    best_aic = float("inf")

    for init_vals in param_sets:
        try:
            params = Parameters()
            params.add('A', value=init_vals["A"])
            params.add('B', value=init_vals["B"])
            params.add('C', value=max(init_vals["C"], 1e-9), min=1e-9)
            params.add('D', value=init_vals["D"])

            def residual(params, x, y):
                model = fourpl(x, params['A'], params['B'], params['C'], params['D'])
                return y - model

            minner = Minimizer(residual, params, fcn_args=(x, y))
            result = minner.minimize()

            if hasattr(result, 'aic') and result.aic is not None and np.isfinite(result.aic):
                if result.aic < best_aic:
                    best_aic = result.aic
                    best_result = result
        except Exception:
            continue

    if best_result is None:
        # All attempts failed — return empty result
        return {
            "params": {"A": 0, "B": 0, "C": 0, "D": 0},
            "ec50": None,
            "ic50": None,
            "slope": None,
            "a_ratio": None,
            "d_ratio": None,
            "r2": None,
            "rmse": None,
            "aic": None,
            "success": False,
        }

    p = best_result.params

    y_pred = fourpl(x, p['A'].value, p['B'].value, p['C'].value, p['D'].value)

    ss_res = np.sum((y - y_pred) ** 2)
    ss_tot = np.sum((y - np.mean(y)) ** 2)

    r2 = 1 - ss_res / max(ss_tot, 1e-15)
    rmse = np.sqrt(ss_res / max(len(y), 1))

    a_val = p['A'].value
    d_val = p['D'].value

    return {
        "params": {
            "A": a_val,
            "B": p['B'].value,
            "C": p['C'].value,
            "D": d_val
        },
        "ec50": p['C'].value,
        "ic50": p['C'].value,
        "slope": p['B'].value,
        "a_ratio": a_val / (d_val or 1),
        "d_ratio": d_val / (a_val or 1),
        "r2": float(r2),
        "rmse": float(rmse),
        "aic": float(best_result.aic) if best_result.aic is not None else None,
        "success": True,
    }
