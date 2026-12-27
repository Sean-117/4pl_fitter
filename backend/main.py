# file: backend/main.py
# ==========================================
# FastAPI入口：对接前端上传Excel → 返回多曲线 + 拟合结果
# ==========================================
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
import pandas as pd
import numpy as np
import json
import os
from pathlib import Path

from services.parser import load_excel
from services.plate import extract_curves, detect_direction
from services.fitter import fit_curve
from services.predictor import predict_curve


class SheetPayload(BaseModel):
    layout: list[list]
    conc: list[list]
    od: list[list]
    direction: str | None = None

app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?",
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/fit-plate")
async def fit_plate(file: UploadFile = File(...)):
    """
    输入：
        Excel（三个 sheet：Layout / Conc / OD）

    输出：
        curves：所有样本的拟合曲线
        replicate_groups：复孔原始数据及统计结果
        fits：拟合结果
    """

    # ===== 1. 读取 Excel =====
    layout_df, conc_df, od_df = load_excel(file)

    # ===== 2. 判断是行稀释还是列稀释 =====
    mode = detect_direction(layout_df)

    # ===== 3. 拆分曲线并获取复孔信息 =====
    curves, replicate_groups = extract_curves(
        layout_df,
        conc_df,
        od_df,
        mode
    )

    # ===== 4. 拟合 =====
    results = {}

    for name, data in curves.items():
        x = data["x"]
        y = data["y"]

        if len(x) < 4:
            results[name] = {
                "success": False,
                "params": None,
                "ic50": None,
                "r2": None,
                "rmse": None,
                "aic": None,
                "ec50": None,
                "slope": None,
                "a_ratio": None,
                "d_ratio": None,
            }
            continue

        results[name] = fit_curve(x, y)

    return {
        "mode": mode,
        "curves": curves,
        "replicate_groups": replicate_groups,
        "fits": results,
        "layout": layout_df.fillna("").values.tolist(),
        "conc": conc_df.fillna("").values.tolist(),
        "od": od_df.fillna("").values.tolist(),
        "meta": {
            "n_curves": len(curves),
            "n_replicate_groups": len(replicate_groups),
            "fit_model": "4PL",
        },
    }

@app.post("/fit-sheet")
async def fit_sheet(payload: SheetPayload):
    layout_df = pd.DataFrame(payload.layout)
    conc_df = pd.DataFrame(payload.conc)
    od_df = pd.DataFrame(payload.od)

    mode = payload.direction or detect_direction(layout_df)

    curves, replicate_groups = extract_curves(
        layout_df,
        conc_df,
        od_df,
        mode
    )

    results = {}

    for name, data in curves.items():
        x = data["x"]
        y = data["y"]

        if len(x) < 4:
            results[name] = {
                "success": False,
                "params": None,
                "ic50": None,
                "r2": None,
                "rmse": None,
                "aic": None,
                "ec50": None,
                "slope": None,
                "a_ratio": None,
                "d_ratio": None,
            }
            continue

        results[name] = fit_curve(x, y)

    return {
        "mode": mode,
        "curves": curves,
        "replicate_groups": replicate_groups,
        "fits": results,
        "meta": {
            "n_curves": len(curves),
            "n_replicate_groups": len(replicate_groups),
            "fit_model": "4PL",
        },
    }

@app.post("/predict")
async def predict(data: dict):
    xs = data["xs"]
    params = data["params"]

    ys = predict_curve(xs, params)

    return {"ys": ys}

@app.post("/refit")
async def refit(data: dict):

    x = data["x"]
    y = data["y"]
    config = data.get("config", {})

    weights = None
    if config.get("weighted"):
        weights = 1 / (np.array(y) + 1e-6)

    result = fit_curve(x, y, config=config)

    return result

@app.post("/export")
async def export(data: dict):

    import pandas as pd

    rows = []

    for name, fit in data["fits"].items():
        rows.append({
            "name": name,
            "IC50": fit["ic50"],
            "R2": fit["r2"]
        })

    df = pd.DataFrame(rows)

    file = EXPORT_DIR / "result.xlsx"
    df.to_excel(file, index=False)


    return {"file": file}


# ==========================================
# ✅ Session 管理（保存 / 加载 / 列表）
# ==========================================
BASE_DIR = Path(__file__).resolve().parent

SESSION_DIR = BASE_DIR / "sessions"
SESSION_DIR.mkdir(exist_ok=True)

EXPORT_DIR = BASE_DIR / "exports"
EXPORT_DIR.mkdir(exist_ok=True)



class SessionSavePayload(BaseModel):
    name: str
    data: dict


@app.post("/session/save")
async def save_session(payload: SessionSavePayload):
    """保存 session 到服务器"""
    safe_name = "".join(c for c in payload.name if c.isalnum() or c in "._- ")
    if not safe_name.strip():
        raise HTTPException(400, "Invalid session name")
    filepath = SESSION_DIR / f"{safe_name}.json"
    payload.data["_savedAt"] = pd.Timestamp.now().isoformat()
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(payload.data, f, ensure_ascii=False, indent=2)
    return {"ok": True, "name": safe_name}


@app.get("/session/load")
async def load_session(name: str):
    """从服务器加载 session"""
    safe_name = "".join(c for c in name if c.isalnum() or c in "._- ")
    filepath = SESSION_DIR / f"{safe_name}.json"
    if not filepath.exists():
        raise HTTPException(404, f"Session '{safe_name}' not found")
    with open(filepath, "r", encoding="utf-8") as f:
        data = json.load(f)
    return {"ok": True, "data": data}


@app.get("/session/list")
async def list_sessions():
    """列出服务器上所有已保存的 session"""
    sessions = []
    for f in sorted(SESSION_DIR.glob("*.json"), key=lambda p: p.stat().st_mtime, reverse=True):
        try:
            with open(f, "r", encoding="utf-8") as fh:
                d = json.load(fh)
            sessions.append({
                "name": f.stem,
                "savedAt": d.get("_savedAt", ""),
                "nTabs": len(d.get("tabs", [])),
            })
        except Exception:
            sessions.append({"name": f.stem, "savedAt": "", "nTabs": 0})
    return {"sessions": sessions}


@app.delete("/session/delete")
async def delete_session(name: str):
    """删除服务器上的 session 文件"""
    safe_name = "".join(c for c in name if c.isalnum() or c in "._- ")
    filepath = SESSION_DIR / f"{safe_name}.json"
    if filepath.exists():
        filepath.unlink()
        return {"ok": True}
    raise HTTPException(404, f"Session '{safe_name}' not found")
