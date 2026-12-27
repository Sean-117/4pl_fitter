import React, { useState } from "react";
import axios from "axios";
import Plot from "react-plotly.js";

export default function App() {

  // ✅ 注意：初始值全部改为字符串（关键）
  const [params, setParams] = useState({
    A: "1.5",
    B: "1.2",
    C: "50",
    D: "0.05",
    start_conc: "8000",
    dilution: "10",
    points: "8",
    noise: "0.02"
  });

  const [data, setData] = useState(null);

  // ✅ ✅ 修复点1：不做 parseFloat
  const update = (k, v) => {
    setParams({
      ...params,
      [k]: v
    });
  };

  // ✅ ✅ 修复点2：提交时才做 parse
  const run = async () => {

    const payload = {
      A: parseFloat(params.A),
      B: parseFloat(params.B),
      C: parseFloat(params.C),
      D: parseFloat(params.D),
      start_conc: parseFloat(params.start_conc),
      dilution: parseFloat(params.dilution),
      points: parseInt(params.points),
      noise: parseFloat(params.noise)
    };

    const res = await axios.post(
      "http://127.0.0.1:8000/simulate",
      payload
    );

    setData(res.data);
  };

  return (
    <div style={{ padding: 30, fontFamily: "Segoe UI" }}>
      <h2>4PL ELISA Simulator</h2>

      <div style={{ display: "flex", gap: 20 }}>

        {/* 控制面板 */}
        <div style={{
          padding: 20,
          borderRadius: 10,
          boxShadow: "0 0 10px #ccc"
        }}>
          <h4>Parameters</h4>

          {["A","B","C","D"].map(k => (
            <div key={k}>
              {k}: {params[k]}
              <input
                type="range"
                min="0.01"
                max="5"
                step="0.01"
                value={params[k]}
                onChange={e => update(k, e.target.value)}
              />
            </div>
          ))}

          <hr />

          Start:
          <input
            type="number"
            value={params.start_conc}
            onChange={e => update("start_conc", e.target.value)}
          />

          <br />

          Dilution:
          <input
            type="number"
            value={params.dilution}
            onChange={e => update("dilution", e.target.value)}
          />

          <br />

          Points:
          <input
            type="number"
            value={params.points}
            onChange={e => update("points", e.target.value)}
          />

          <br />

          Noise:
          <input
            type="number"
            step="0.01"
            value={params.noise}
            onChange={e => update("noise", e.target.value)}
          />

          <br /><br />

          <button onClick={run}>Run</button>
        </div>

        {/* 图 */}
        <div>
          {data && (
            <>
              <h4>R²: {data.r2.toFixed(4)}</h4>

              <Plot
                data={[
                  {
                    x: data.log_concentration,
                    y: data.od_obs,
                    mode: "markers",
                    name: "Observed"
                  },
                  {
                    x: data.log_concentration,
                    y: data.od_fit,
                    mode: "lines",
                    name: "Fit"
                  }
                ]}
                layout={{
                  width: 600,
                  height: 400,
                  title: "4PL Curve (log10 conc)"
                }}
              />

              <Plot
                data={[
                  {
                    x: data.log_concentration,
                    y: data.residuals,
                    mode: "markers",
                  }
                ]}
                layout={{
                  width: 600,
                  height: 300,
                  title: "Residuals"
                }}
              />
            </>
          )}
        </div>

      </div>
    </div>
  );
}