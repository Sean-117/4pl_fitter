# Fitter

A 4-parameter logistic (4PL) curve fitting tool for ELISA data. Upload an
Excel plate file (Layout / Conc / OD sheets), and the app extracts dilution
curves, groups replicates, fits GraphPad-compatible 4PL models, computes
EC50/IC50, and lets you tune the curves interactively before exporting
results.

## Features

- Excel plate parsing (96-well Layout / Conc / OD sheets, row or column dilution)
- 4PL and 5PL fitting with robust multi-start initialization (lmfit)
- Replicate grouping and statistics
- EC50 / IC50, slope, R², RMSE, AIC and 95 % confidence intervals
- Interactive plotting (Plotly): zoom, axis ranges, curve selection, export
- Plate editor for quick manual data entry
- Session autosave and restore
- Bonus: a WPF (VB.NET) desktop port under `vb.net_version/`

## Tech stack

- **Frontend:** React 18, Vite, Material UI, Tailwind CSS, Plotly, Zustand
- **Backend:** Python, FastAPI, pandas, numpy, lmfit, openpyxl

## Project layout

```
fitter/
├── backend/          # FastAPI service (fit endpoints, Excel parsing)
├── frontend/         # React + Vite SPA
├── demo/             # Gradient-descent demo used during development
├── prototype1/       # Early 4PL simulator prototype (CRA)
└── vb.net_version/   # WPF desktop port of the 4PL fitter
```

## Getting started

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8002
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173, proxied to the backend
```

## Demo data

The `*.xlsx` files at the repo root and under `vb.net_version/` are synthetic
demo plates generated with the 4PL model — no real experimental data is
included.

## License

MIT — see [LICENSE](LICENSE).
