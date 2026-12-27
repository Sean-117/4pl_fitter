# file: backend/services/plate.py
# ==========================================
# 96孔板逻辑
# - 自动识别行/列
# - 拆分多曲线
# - 复孔（Replicates）检测与统计
# ==========================================

import pandas as pd
import numpy as np
from collections import defaultdict


def _to_numeric(values):
    return pd.to_numeric(pd.Series(values), errors="coerce").to_numpy(dtype=float)


def _paired_numeric(x_values, y_values):
    """Pair x and y, keeping only finite positive-x pairs."""
    x = _to_numeric(x_values)
    y = _to_numeric(y_values)
    n = min(len(x), len(y))
    x = x[:n]
    y = y[:n]

    mask = np.isfinite(x) & np.isfinite(y) & (x > 0)
    return x[mask], y[mask]


def _valid_name(raw):
    """Check if a raw cell value is a valid sample name."""
    if raw is None:
        return False
    s = str(raw).strip()
    if not s or s.lower() == "nan" or s == "":
        return False
    return True


def detect_direction(layout_df):
    """
    判断是按列稀释 还是 按行稀释
    """

    layout_df = layout_df.replace("", np.nan).dropna(axis=0, how="all").dropna(axis=1, how="all")
    if layout_df.empty:
        return "column"

    col_uniques = layout_df.nunique(axis=0).mean()
    row_uniques = layout_df.nunique(axis=1).mean()

    return "column" if col_uniques < row_uniques else "row"


def _compute_replicate_stats(replicates, cv_threshold=None):
    """
    Given a list of {x: [...], y: [...]} replicate curves,
    compute per-concentration statistics and aggregated fit data.

    Parameters
    ----------
    replicates : list of dict
        Each dict has 'x' (list of float) and 'y' (list of float).
        All replicates should have the same x values (same dilution series).
    cv_threshold : float or None
        If set, concentrations where CV% > cv_threshold are excluded from aggregation.

    Returns
    -------
    dict with:
        - x_aggregated, y_aggregated, y_sd, y_cv : aggregated fit data
        - concentration_stats : per-concentration detail
        - excluded_points : points filtered by CV
    """
    n_reps = len(replicates)
    if n_reps == 0:
        return {"x_aggregated": [], "y_aggregated": [], "y_sd": [], "y_cv": [], "concentration_stats": {}, "excluded_points": []}

    # Collect all (x, y) pairs with replicate index
    by_conc = defaultdict(list)
    for rep_idx, rep in enumerate(replicates):
        xs = rep.get("x", [])
        ys = rep.get("y", [])
        for xi, yi in zip(xs, ys):
            # Round x to 6 significant digits for grouping
            key = float(f"{float(xi):.6g}")
            by_conc[key].append({"rep": rep_idx, "y": float(yi)})

    # Compute stats per concentration
    concentration_stats = {}
    excluded_points = []
    x_agg = []
    y_agg = []
    y_sd_list = []
    y_cv_list = []

    for conc_key in sorted(by_conc.keys()):
        entries = by_conc[conc_key]
        values = [e["y"] for e in entries]
        mean_val = float(np.mean(values))
        sd_val = float(np.std(values, ddof=1)) if len(values) > 1 else 0.0
        cv_val = (sd_val / mean_val * 100) if mean_val != 0 else 0.0

        stat = {
            "concentration": conc_key,
            "values": values,
            "n": len(values),
            "mean": mean_val,
            "sd": sd_val,
            "cv": cv_val,
            "excluded": False,
        }

        if cv_threshold is not None and cv_val > cv_threshold and len(values) > 1:
            stat["excluded"] = True
            excluded_points.append(stat)
        else:
            x_agg.append(conc_key)
            y_agg.append(mean_val)
            y_sd_list.append(sd_val)
            y_cv_list.append(cv_val)

        concentration_stats[str(conc_key)] = stat

    return {
        "x_aggregated": x_agg,
        "y_aggregated": y_agg,
        "y_sd": y_sd_list,
        "y_cv": y_cv_list,
        "concentration_stats": concentration_stats,
        "excluded_points": excluded_points,
    }


def _weighted_aggregate(replicates, cv_threshold=None):
    """
    Weighted average aggregation: weight by 1/SD² at each concentration.
    Falls back to simple mean if only 1 replicate or SD=0.
    """
    n_reps = len(replicates)
    if n_reps == 0:
        return {"x_aggregated": [], "y_aggregated": [], "y_sd": [], "y_cv": [], "concentration_stats": {}, "excluded_points": []}

    by_conc = defaultdict(list)
    for rep_idx, rep in enumerate(replicates):
        xs = rep.get("x", [])
        ys = rep.get("y", [])
        for xi, yi in zip(xs, ys):
            key = float(f"{float(xi):.6g}")
            by_conc[key].append({"rep": rep_idx, "y": float(yi)})

    concentration_stats = {}
    excluded_points = []
    x_agg = []
    y_agg = []
    y_sd_list = []
    y_cv_list = []

    for conc_key in sorted(by_conc.keys()):
        entries = by_conc[conc_key]
        values = [e["y"] for e in entries]
        n = len(values)

        if n == 1:
            mean_val = values[0]
            sd_val = 0.0
            cv_val = 0.0
        else:
            mean_val = float(np.mean(values))
            sd_val = float(np.std(values, ddof=1))
            cv_val = (sd_val / mean_val * 100) if mean_val != 0 else 0.0

        stat = {
            "concentration": conc_key,
            "values": values,
            "n": n,
            "mean": mean_val,
            "sd": sd_val,
            "cv": cv_val,
            "excluded": False,
        }

        if cv_threshold is not None and cv_val > cv_threshold and n > 1:
            stat["excluded"] = True
            excluded_points.append(stat)
        else:
            # Weighted average: weight = 1/(SD_i²) for each replicate, but here
            # we use 1/variance across replicates at each concentration
            # For weighted mean of the replicate values themselves:
            if n > 1 and sd_val > 0:
                weights = np.ones(n) / n  # Simple mean as fallback
                # Use inverse of deviation from mean as weight per point
                deviations = np.abs(np.array(values, dtype=float) - mean_val)
                denom = deviations + 1e-9
                w = 1.0 / denom
                w = w / np.sum(w)
                weighted_mean = float(np.sum(np.array(values) * w))
            else:
                weighted_mean = mean_val

            x_agg.append(conc_key)
            y_agg.append(weighted_mean)
            y_sd_list.append(sd_val)
            y_cv_list.append(cv_val)

        concentration_stats[str(conc_key)] = stat

    return {
        "x_aggregated": x_agg,
        "y_aggregated": y_agg,
        "y_sd": y_sd_list,
        "y_cv": y_cv_list,
        "concentration_stats": concentration_stats,
        "excluded_points": excluded_points,
    }


def extract_curves(layout, conc, od, mode="column"):
    """
    Extract curves from plate data. Detects replicate groups (same sample name
    across multiple columns/rows) and computes per-concentration statistics.

    Returns
    -------
    curves : dict
        {name: {x: [...], y: [...]}} — aggregated curves for fitting.
        For single samples, this is the raw data.
        For replicate groups, this is the mean-aggregated data.
    replicate_groups : dict
        {name: {replicates: [...], concentration_stats: {...}, ...}}
    """
    layout = layout.replace("", np.nan)

    # First pass: collect raw curves by base name (allowing duplicates)
    raw_by_name = defaultdict(list)

    if mode == "row":
        for row in layout.index:
            if row not in conc.index or row not in od.index:
                continue
            raw_name = layout.iloc[row, 0]
            if not _valid_name(raw_name):
                continue
            name = str(raw_name).strip()

            x_clean, y_clean = _paired_numeric(conc.iloc[row].values, od.iloc[row].values)
            if len(x_clean) == 0:
                continue
            raw_by_name[name].append({"x": x_clean.tolist(), "y": y_clean.tolist()})
    else:
        # Column mode
        for col in layout.columns:
            if col not in conc.columns or col not in od.columns:
                continue
            raw_name = layout[col].dropna().iloc[0] if not layout[col].dropna().empty else None
            if not _valid_name(raw_name):
                continue
            name = str(raw_name).strip()

            n = min(len(layout), len(conc), len(od))
            x_clean, y_clean = _paired_numeric(conc[col].values[:n], od[col].values[:n])
            if len(x_clean) == 0:
                continue
            raw_by_name[name].append({"x": x_clean.tolist(), "y": y_clean.tolist()})

    # Second pass: build curves and replicate_groups
    curves = {}
    replicate_groups = {}

    for name, replicates in raw_by_name.items():
        if len(replicates) == 1:
            # Single sample — no replicates
            curves[name] = replicates[0]
        else:
            # Replicate group
            stats = _compute_replicate_stats(replicates)
            replicate_groups[name] = {
                "replicates": [
                    {"label": f"{name} ({i+1})", "x": r["x"], "y": r["y"]}
                    for i, r in enumerate(replicates)
                ],
                "n_replicates": len(replicates),
                "concentration_stats": stats["concentration_stats"],
                "x_aggregated": stats["x_aggregated"],
                "y_aggregated": stats["y_aggregated"],
                "y_sd": stats["y_sd"],
                "y_cv": stats["y_cv"],
            }
            # Use mean-aggregated data for fitting
            curves[name] = {
                "x": stats["x_aggregated"],
                "y": stats["y_aggregated"],
            }

    return curves, replicate_groups
