# file: backend/services/parser.py

import pandas as pd
import numpy as np


ROW_LABELS = [chr(ord("A") + i) for i in range(8)]
COLS = 12
ROWS = 8


def _looks_like_header_row(row):
    """Detect if a row looks like column numbers 1..12 (header row)."""
    values = [v for v in row.tolist() if pd.notna(v)]
    if not values or len(values) < 6:
        return False

    numeric_labels = 0
    for value in values:
        try:
            numeric = float(value)
        except (TypeError, ValueError):
            continue

        if numeric.is_integer() and 1 <= int(numeric) <= COLS:
            numeric_labels += 1

    # Require at least 80% of values to be column-number-like
    return numeric_labels >= max(6, len(values) * 0.8)


def _looks_like_row_label_column(series):
    """Detect if a column looks like row labels A..H."""
    values = [str(v).strip().upper() for v in series.tolist() if pd.notna(v)]
    if not values or len(values) < 4:
        return False
    labels = set(ROW_LABELS)
    matches = sum(v in labels for v in values)
    # Require at least 80% of values to be row-label-like
    return matches >= max(4, len(values) * 0.8)


def load_excel(file):
    """
    Robust Excel loader — handles sparse, partially-filled plates.
    """

    def read_sheet(name):
        file.file.seek(0)
        try:
            return pd.read_excel(file.file, sheet_name=name, header=None)
        except ValueError:
            # Sheet might not exist
            return pd.DataFrame()

    df_layout = read_sheet("Layout")
    df_conc = read_sheet("Conc")
    df_od = read_sheet("OD")

    def clean(df):
        if df.empty:
            return df

        # Keep original shape for reference
        original_shape = df.shape

        # Drop fully-empty rows and columns
        df = df.dropna(axis=0, how='all')
        df = df.dropna(axis=1, how='all')

        if df.empty:
            return df

        # Only strip header row if we're confident AND it won't destroy data
        if len(df) > 2 and _looks_like_header_row(df.iloc[0]):
            # Check: after stripping, do we still have meaningful data?
            below = df.iloc[1:]
            if len(below) >= 2:
                df = below

        # Only strip row label column if confident
        if len(df.columns) > 2 and _looks_like_row_label_column(df.iloc[:, 0]):
            # Check: after stripping, do we still have enough columns?
            if len(df.columns) > 2:
                df = df.iloc[:, 1:]

        # Standardize to 8×12, but preserve smaller data
        df = df.reset_index(drop=True)
        df.columns = range(len(df.columns))

        # Pad or trim to ROWS×COLS
        n_rows = min(len(df), ROWS)
        n_cols = min(len(df.columns), COLS)
        df = df.iloc[:n_rows, :n_cols]

        # Reindex to full 8×12 (pads with NaN for missing cells)
        full = pd.DataFrame(index=range(ROWS), columns=range(COLS), dtype=object)
        for r in range(n_rows):
            for c in range(n_cols):
                full.iloc[r, c] = df.iloc[r, c]

        return full

    return clean(df_layout), clean(df_conc), clean(df_od)
