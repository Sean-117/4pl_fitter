from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import numpy as np
from scipy.optimize import curve_fit

app = FastAPI()

# ✅ ✅ 加这个（解决 Axios Network Error 的关键）
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 4PL
def four_pl(x, A, B, C, D):
    return D + (A - D) / (1 + (x / C) ** B)

class SimRequest(BaseModel):
    A: float
    B: float
    C: float
    D: float
    start_conc: float
    dilution: float
    points: int
    noise: float = 0.0

@app.post("/simulate")
def simulate(req: SimRequest):

    conc = np.array([
        req.start_conc / (req.dilution ** i)
        for i in range(req.points)
    ])

    conc[conc <= 0] = 1e-12

    log_conc = np.log10(conc)

    od_true = four_pl(conc, req.A, req.B, req.C, req.D)

    noise = np.random.normal(0, req.noise, size=len(od_true))
    od_obs = od_true + noise

    # 拟合
    popt, _ = curve_fit(four_pl, conc, od_obs, maxfev=10000)

    od_fit = four_pl(conc, *popt)

    residuals = od_obs - od_fit

    ss_res = np.sum(residuals ** 2)
    ss_tot = np.sum((od_obs - np.mean(od_obs)) ** 2)
    r2 = 1 - ss_res / ss_tot

    return {
        "log_concentration": log_conc.tolist(),
        "od_obs": od_obs.tolist(),
        "od_fit": od_fit.tolist(),
        "residuals": residuals.tolist(),
        "r2": float(r2),
        "fit_params": {
            "A": float(popt[0]),
            "B": float(popt[1]),
            "C": float(popt[2]),
            "D": float(popt[3]),
        }
    }