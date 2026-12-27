import { useState, useMemo, useRef, useCallback, useEffect } from "react"
import Plot from "react-plotly.js"
import Plotly from "plotly.js-basic-dist"
import { Copy, Download, RotateCcw } from "lucide-react"

const COLOR_PALETTES = {
  default: ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf"],
  tableau: ["#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f", "#edc948", "#b07aa1", "#ff9da7", "#9c755f", "#bab0ac"],
  vivid: ["#e41a1c", "#377eb8", "#4daf4a", "#984ea3", "#ff7f00", "#ffff33", "#a65628", "#f781bf", "#999999", "#66c2a5"],
  pastel: ["#a6cee3", "#1f78b4", "#b2df8a", "#33a02c", "#fb9a99", "#e31a1c", "#fdbf6f", "#ff7f00", "#cab2d6", "#6a3d9a"],
  dark: ["#e5e5e5", "#fca311", "#00b4d8", "#e71d36", "#9d4edd", "#06d6a0", "#ffd166", "#118ab2", "#073b4c", "#8338ec"],
}

function toNumbers(values, positiveOnly = false) {
  return (values || [])
    .map((v) => Number(v))
    .filter((v) => Number.isFinite(v) && (!positiveOnly || v > 0))
}

function getNumericCurve(curve, positiveX = false) {
  const x = (curve?.x || []).map(Number)
  const y = (curve?.y || []).map(Number)
  const filteredX = []
  const filteredY = []

  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const xv = x[i]
    const yv = y[i]
    if (!Number.isFinite(xv) || !Number.isFinite(yv)) continue
    if (positiveX && xv <= 0) continue
    filteredX.push(xv)
    filteredY.push(yv)
  }

  return { x: filteredX, y: filteredY }
}

function genNumericRange(x, points = 200, useLog = false) {
  const nums = toNumbers(x, useLog)
  if (!nums.length) return []
  const unique = [...new Set(nums)].sort((a, b) => a - b)
  const min = unique[0]
  const max = unique[unique.length - 1]
  if (useLog) {
    return Array.from({ length: points }, (_, i) => {
      const t = i / (points - 1)
      return min * Math.pow(max / min, t)
    })
  }
  return Array.from({ length: points }, (_, i) => min + (max - min) * (i / (points - 1)))
}

const LEGEND_MAP = {
  "top-left": { x: 1, y: 1, xanchor: "right", yanchor: "top" },
  "top-left": { x: 0, y: 1, xanchor: "left", yanchor: "top" },
  "bottom-right": { x: 1, y: 0, xanchor: "right", yanchor: "bottom" },
  "bottom-left": { x: 0, y: 0, xanchor: "left", yanchor: "bottom" },
}

const DISTINCT_MARKER_SHAPES = [
  "circle", "square", "diamond", "triangle-up", "triangle-down",
  "cross", "x", "pentagon", "hexagon", "star",
  "triangle-left", "triangle-right", "diamond-wide",
]

const DISTINCT_LINE_DASHES = [
  "solid", "dash", "dot", "dashdot", "longdash",
  "5px,2px,1px,2px", "10px,3px", "3px,3px",
]

export default function PlotPanel({ curves, fits, params, selected, plotSettings, onSettingsChange }) {
  const s = plotSettings || {}
  const update = (key, value) => onSettingsChange?.({ [key]: value })

  const zoomMode = s.zoomMode || "zoom"
  const logScale = s.logScale !== false
  const yLogScale = s.yLogScale === true
  const [copyFeedback, setCopyFeedback] = useState(null)
  const [restoreTick, setRestoreTick] = useState(0)
  const plotRef = useRef(null)

  // ----- In-panel plot resize (4 edges) -----
  const plotW = s.plotInnerW ?? null
  const plotH = s.plotInnerH ?? null
  const plotAreaRef = useRef(null)
  const plotInnerRef = useRef(null)
  const plotResizing = useRef(null)
  const plotResizeStart = useRef({ x: 0, y: 0, w: 0, h: 0 })

  const handlePlotEdgeStart = useCallback((edge) => (e) => {
    e.preventDefault()
    const el = plotInnerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    plotResizing.current = edge
    plotResizeStart.current = { x: e.clientX, y: e.clientY, w: rect.width, h: rect.height }
    document.body.style.cursor = edge === "left" || edge === "right" ? "ew-resize" : "ns-resize"
    document.body.style.userSelect = "none"
  }, [])

  const handlePlotResizeMove = useCallback((e) => {
    if (!plotResizing.current) return
    const { x, y, w, h } = plotResizeStart.current
    const dx = e.clientX - x
    const dy = e.clientY - y
    const edge = plotResizing.current
    let nw = w, nh = h
    if (edge === "right") nw = Math.max(150, w + dx)
    if (edge === "left") nw = Math.max(150, w - dx)
    if (edge === "bottom") nh = Math.max(100, h + dy)
    if (edge === "top") nh = Math.max(100, h - dy)
    if (nw !== w) update("plotInnerW", nw)
    if (nh !== h) update("plotInnerH", nh)
  }, [])

  const handlePlotResizeEnd = useCallback(() => {
    plotResizing.current = null
    document.body.style.cursor = ""
    document.body.style.userSelect = ""
  }, [])

  useEffect(() => {
    window.addEventListener("mousemove", handlePlotResizeMove)
    window.addEventListener("mouseup", handlePlotResizeEnd)
    return () => {
      window.removeEventListener("mousemove", handlePlotResizeMove)
      window.removeEventListener("mouseup", handlePlotResizeEnd)
    }
  }, [handlePlotResizeMove, handlePlotResizeEnd])

  const palette = COLOR_PALETTES[s.colorPalette] || COLOR_PALETTES.default

  // ----- Build layout from settings -----
  const baseLayout = useMemo(() => {
    const legendPos = LEGEND_MAP[s.legendPosition] || LEGEND_MAP["top-left"]
    const hasInternalSize = s.plotInternalWidth || s.plotInternalHeight || plotW || plotH
    return {
      autosize: !hasInternalSize,
      width: plotW || s.plotInternalWidth || undefined,
      height: plotH || s.plotInternalHeight || undefined,
      margin: {
        t: s.marginTop ?? (s.title ? 50 : 30),
        b: s.marginBottom ?? 60,
        l: s.marginLeft ?? 70,
        r: s.marginRight ?? 20,
      },
      hovermode: "closest",
      plot_bgcolor: s.plotBgColor || "#ffffff",
      paper_bgcolor: s.paperBgColor || "#f8fafc",
      font: {
        color: s.tickColor || "#000000",
        size: s.tickSize || 11,
      },
      title: s.title
        ? {
            text: s.title,
            font: { size: s.titleSize || 19, color: s.titleColor || "#000000" },
          }
        : undefined,
      xaxis: {
        type: logScale ? "log" : "linear",
        title: {
          text: (s.xLabel || "Concentration") + (s.xUnit ? ` (${s.xUnit})` : ""),
          font: {
            size: s.syncAxisSettings !== false ? (s.axisLabelSize || 21) : (s.xAxisLabelSize || 21),
            color: s.syncAxisSettings !== false ? (s.axisLabelColor || "#000000") : (s.xAxisLabelColor || "#000000"),
          },
        },
        tickfont: {
          size: s.syncAxisSettings !== false ? (s.tickSize || 16) : (s.xTickSize || 16),
          color: s.syncAxisSettings !== false ? (s.tickColor || "#000000") : (s.xTickColor || "#000000"),
        },
        showticklabels: true,
        zeroline: s.showXAxisLine !== false,
        showline: s.showXAxisLine !== false,
        linecolor: (s.syncAxisSettings !== false ? (s.tickColor || "#000000") : (s.xTickColor || "#000000")),
        linewidth: 1,
        showgrid: s.showGrid !== false,
        gridcolor: s.gridColor || "#e2e8f0",
        autorange: s.xRangeAuto !== false,
        range: s.xRangeAuto === false ? [s.xRangeMin, s.xRangeMax] : undefined,
        dtick: logScale ? 1 : undefined,
        tickformat: logScale ? "" : "",
        exponentformat: logScale ? undefined : "power",
        showexponent: logScale ? undefined : "all",
      },
      yaxis: {
        type: yLogScale ? "log" : "linear",
        title: {
          text: (s.yLabel || "OD") + (s.yUnit ? ` (${s.yUnit})` : ""),
          font: {
            size: s.syncAxisSettings !== false ? (s.axisLabelSize || 21) : (s.yAxisLabelSize || 21),
            color: s.syncAxisSettings !== false ? (s.axisLabelColor || "#000000") : (s.yAxisLabelColor || "#000000"),
          },
          standoff: 18,
        },
        tickfont: {
          size: s.syncAxisSettings !== false ? (s.tickSize || 16) : (s.yTickSize || 16),
          color: s.syncAxisSettings !== false ? (s.tickColor || "#000000") : (s.yTickColor || "#000000"),
        },
        zeroline: s.showYAxisLine !== false,
        showline: s.showYAxisLine !== false,
        linecolor: (s.syncAxisSettings !== false ? (s.tickColor || "#000000") : (s.yTickColor || "#000000")),
        linewidth: 1,
        showgrid: s.showGrid !== false,
        gridcolor: s.gridColor || "#e2e8f0",
        autorange: s.yRangeAuto !== false,
        range: s.yRangeAuto === false ? [s.yRangeMin, s.yRangeMax] : undefined,
        dtick: yLogScale ? 1 : undefined,
        tickformat: "",
        exponentformat: "power",
        showexponent: "all",
      },
      legend: {
        x: legendPos.x,
        y: legendPos.y,
        xanchor: legendPos.xanchor,
        yanchor: legendPos.yanchor,
        font: { size: s.legendSize || 19 },
        bgcolor: "rgba(255,255,255,0.8)",
        bordercolor: "#e2e8f0",
        borderwidth: 1,
      },
      uirevision: "persist-view",
    }
  }, [s, logScale, yLogScale, plotW, plotH])

  // revision: only changes when data identity changes, NOT on styling changes
  // this preserves zoom/pan when tweaking markers, legend, colors etc.
  // restoreTick forces a re-sync after copy/download disturbs the layout
  const dataRevision = useMemo(() => {
    return selected.join(",") + "|" + (logScale ? "log" : "lin") + "|" + (yLogScale ? "log" : "lin") + "|r" + restoreTick
  }, [selected, logScale, yLogScale, restoreTick])

  // ----- Scatter traces -----
  const scatter = selected.map((name, i) => {
    const curve = getNumericCurve(curves[name], logScale)
    const color = s.curveColors?.[name] || palette[i % palette.length]
    const showLabels = s.showPointLabels
    return {
      x: curve.x,
      y: curve.y,
      mode: showLabels ? "markers+text" : "markers",
      name,
      text: showLabels
        ? curve.x.map((xv, j) => `(${fmtSci(xv)}, ${fmtSci(curve.y[j])})`)
        : undefined,
      textposition: "top right",
      textfont: {
        size: s.pointLabelSize || 9,
        color: s.pointLabelColor || "#000000",
      },
      marker: {
        size: s.markerSize || 8,
        opacity: s.markerOpacity ?? 0.85,
        color,
        symbol: s.curveMarkerShapes?.[name]
          || (s.markerShapeMode === "different"
            ? DISTINCT_MARKER_SHAPES[i % DISTINCT_MARKER_SHAPES.length]
            : s.markerShape || "circle"),
      },
      showlegend: s.showLegend !== false,
      legendgroup: name,
    }
  })

  // ----- Line traces -----
  const lines = selected.map((name, i) => {
    const p = params[name] || fits[name]?.params || {}
    const curve = getNumericCurve(curves[name], logScale)
    const xs = genNumericRange(curve.x, 200, logScale)
    const ys = xs.map(x => p.D + (p.A - p.D) / (1 + Math.pow(x / p.C, p.B)))
    const color = s.curveColors?.[name] || palette[i % palette.length]
    const dash = s.curveDashStyles?.[name]
      || (s.dashStyleMode === "different"
        ? DISTINCT_LINE_DASHES[i % DISTINCT_LINE_DASHES.length]
        : s.curveDashStyle || "solid")

    return {
      x: xs,
      y: ys,
      mode: "lines",
      name: `${name} fit`,
      line: {
        width: s.lineWidth || 2.5,
        color,
        dash,
      },
      showlegend: false,
      legendgroup: name,
    }
  })

  // ----- Formula annotations -----
  const annotations = useMemo(() => {
    if (!s.showFormula) return []
    return selected.map((name, i) => {
      const p = params[name] || fits[name]?.params || {}
      if (!p.A && p.A !== 0) return null
      const formula = `y = ${fmtSci(p.D)}+(${fmtSci(p.A)}−${fmtSci(p.D)})/(1+(x/${fmtSci(p.C)})<sup>${fmtSci(p.B)}</sup>)`
      return {
        x: 0.02 + i * 0.3,
        y: 0.98 - Math.floor(i / 3) * 0.08,
        xref: "paper",
        yref: "paper",
        text: `<b>${name}:</b> ${formula}`,
        showarrow: false,
        font: {
          size: s.formulaSize || 12,
          color: s.formulaColor || "#334155",
        },
        align: "left",
        bgcolor: "rgba(255,255,255,0.85)",
        borderpad: 4,
      }
    }).filter(Boolean)
  }, [s.showFormula, s.formulaSize, s.formulaColor, selected, params, fits])

  const config = {
    responsive: true,
    scrollZoom: false,
    displayModeBar: true,
    modeBarButtonsToAdd: ["zoom2d", "pan2d", "resetScale2d"],
    doubleClick: "reset",
    displaylogo: false,
    toImageButtonOptions: {
      format: "png",
      filename: s.title || "dose_response",
      height: 800,
      width: 1200,
      scale: 2,
    },
  }

  // ----- Copy to clipboard (WYSIWYG, Win11-optimized) -----
  const handleCopy = useCallback(async () => {
    const el = plotRef.current?.el
    if (!el) return
    try {
      const dataUrl = await Plotly.toImage(el, {
        format: "png",
        scale: 2,
      })

      const mime = "image/png"
      const byteChars = atob(dataUrl.split(",")[1])
      const byteNums = new Array(byteChars.length)
      for (let i = 0; i < byteChars.length; i++) {
        byteNums[i] = byteChars.charCodeAt(i)
      }
      const blob = new Blob([new Uint8Array(byteNums)], { type: mime })

      await navigator.clipboard.write([
        new ClipboardItem({
          [mime]: blob,
          "text/html": new Blob(
            [`<img src="${dataUrl}" alt="${s.title || "plot"}">`],
            { type: "text/html" }
          ),
        }),
      ])
      setCopyFeedback("copied")
    } catch (err) {
      console.error("Copy failed, falling back to download:", err)
      try {
        const dataUrl = await Plotly.toImage(el, {
          format: "png",
          scale: 2,
        })
        const link = document.createElement("a")
        link.download = `${s.title || "dose_response"}.png`
        link.href = dataUrl
        link.click()
        setCopyFeedback("fallback")
      } catch (e) {
        setCopyFeedback("error")
      }
    }
    // Force re-sync: toImage may have disturbed plotly's internal layout
    setRestoreTick(t => t + 1)
    setTimeout(() => setCopyFeedback(null), 2500)
  }, [s.title])

  // ----- Download image -----
  const handleDownload = useCallback(async () => {
    const el = plotRef.current?.el
    if (!el) return
    await Plotly.toImage(el, {
      format: "png",
      width: 1200,
      height: 800,
      scale: 2,
    }).then(dataUrl => {
      const link = document.createElement("a")
      link.download = `${s.title || "dose_response"}.png`
      link.href = dataUrl
      link.click()
    })
    // Force re-sync after toImage re-renders at export dimensions
    setRestoreTick(t => t + 1)
  }, [s.title])

  return (
    <div className="h-full bg-white p-3 flex flex-col gap-3 min-h-0">
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div>
          <div className="text-lg font-semibold">Result Plot</div>
          <div className="text-sm text-slate-500">支持拖拽缩放、滚轮缩放与模式栏快速操作</div>
        </div>
        <div className="flex gap-2 flex-wrap items-center">
          <button
            className="rounded border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => update("logScale", !logScale)}
          >
            {logScale ? "Log X" : "Linear X"}
          </button>
          <button
            className="rounded border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => update("yLogScale", !yLogScale)}
          >
            {yLogScale ? "Log Y" : "Linear Y"}
          </button>
          <button
            className="rounded border border-slate-300 bg-white px-3 py-1 text-sm text-slate-700 hover:bg-slate-50"
            onClick={() => update("zoomMode", zoomMode === "zoom" ? "pan" : "zoom")}
          >
            {zoomMode === "zoom" ? "Zoom" : "Pan"}
          </button>
          <span className="w-px h-5 bg-slate-200" />
          <button
            className="rounded border border-blue-300 bg-blue-50 px-3 py-1 text-sm text-blue-700 hover:bg-blue-100 flex items-center gap-1.5"
            onClick={handleCopy}
            title="复制图像到剪贴板"
          >
            <Copy size={14} />
            {copyFeedback === "copied" ? "已复制" : copyFeedback === "fallback" ? "已下载" : copyFeedback === "error" ? "失败" : "复制"}
          </button>
          <button
            className="rounded border border-green-300 bg-green-50 px-3 py-1 text-sm text-green-700 hover:bg-green-100 flex items-center gap-1.5"
            onClick={handleDownload}
            title="下载图像 (PNG)"
          >
            <Download size={14} />
            下载
          </button>
        </div>
      </div>

      <div ref={plotAreaRef} className="flex-1 min-h-0 rounded-xl border border-slate-200 shadow-sm relative bg-white flex items-center justify-center group/plotarea">
        <div
          ref={plotInnerRef}
          className="relative"
          style={plotW || plotH ? { width: plotW, height: plotH, maxWidth: "100%", maxHeight: "100%" } : { width: "100%", height: "100%" }}
        >
          {/* Top resize edge */}
          <div
            className="absolute top-0 left-0 right-0 h-2 cursor-ns-resize hover:bg-blue-200/60 z-10"
            onMouseDown={handlePlotEdgeStart("top")}
            title="Drag to adjust plot height"
          />
          {/* Bottom resize edge */}
          <div
            className="absolute bottom-0 left-0 right-0 h-2 cursor-ns-resize hover:bg-blue-200/60 z-10"
            onMouseDown={handlePlotEdgeStart("bottom")}
            title="Drag to adjust plot height"
          />
          {/* Left resize edge */}
          <div
            className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-200/60 z-10"
            onMouseDown={handlePlotEdgeStart("left")}
            title="Drag to adjust plot width"
          />
          {/* Right resize edge */}
          <div
            className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-blue-200/60 z-10"
            onMouseDown={handlePlotEdgeStart("right")}
            title="Drag to adjust plot width"
          />
          <Plot
            ref={plotRef}
            data={[...scatter, ...lines]}
            style={{ width: "100%", height: "100%" }}
            layout={{ ...baseLayout, dragmode: zoomMode, annotations }}
            config={config}
            useResizeHandler={true}
            revision={dataRevision}
          />
        </div>
        {/* Size indicator + reset */}
        {(plotW || plotH) && (
          <div className="absolute bottom-1 right-1 z-20 flex items-center gap-0.5">
            <span className="text-[10px] text-slate-400 bg-white/80 px-1.5 py-0.5 rounded-l border border-slate-200">
              {plotW || "auto"}×{plotH || "auto"}
            </span>
            <button
              className="text-[10px] text-slate-400 hover:text-blue-600 bg-white/80 hover:bg-blue-50 px-1 py-0.5 rounded-r border border-l-0 border-slate-200 transition-colors"
              onClick={() => { update("plotInnerW", null); update("plotInnerH", null) }}
              title="Reset to auto size"
            >
              <RotateCcw size={10} />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function fmtSci(value) {
  if (value === undefined || value === null || !Number.isFinite(value)) return "?"
  if (Math.abs(value) >= 1e4 || (Math.abs(value) < 1e-2 && value !== 0))
    return value.toExponential(2)
  return Number(value).toFixed(3)
}
