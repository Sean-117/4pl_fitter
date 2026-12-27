import { useState, useRef, useCallback, useEffect } from "react"
import PlotPanel from "./PlotPanel"
import CurveSelector from "./CurveSelector"
import ResultsPanel from "./ResultsPanel"
import PlateEditor from "./PlateEditor"
import PlotSettingsPanel from "./PlotSettingsPanel"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { useTabsStore } from "../store/useTabsStore"
import { apiUrl } from "../api"

export default function PlateTab({ tab }) {

  const updateParam = useTabsStore(state => state.updateParam)
  const updateTabData = useTabsStore(state => state.updateTabData)
  const updateSheetCell = useTabsStore(state => state.updateSheetCell)
  const setDirection = useTabsStore(state => state.setDirection)
  const toggleCurve = useTabsStore(state => state.toggleCurve)
  const moveCurve = useTabsStore(state => state.moveCurve)
  const removeCurve = useTabsStore(state => state.removeCurve)
  const renameCurve = useTabsStore(state => state.renameCurve)
  const updatePlotSettings = useTabsStore(state => state.updatePlotSettings)
  const updateLayout = useTabsStore(state => state.updateLayout)
  const selectAllCurves = useTabsStore(state => state.selectAllCurves)
  const deselectAllCurves = useTabsStore(state => state.deselectAllCurves)
  const setFit = useTabsStore(state => state.setFit)

  const selectedCurves = tab.selectedCurves
  const leftMode = tab.leftMode || "samples"
  const rightMode = tab.rightMode || "settings"

  // ----- Resize: left panel -----
  const leftWidth = tab.leftWidth ?? null
  const leftResizing = useRef(false)
  const leftDragStartX = useRef(0)
  const leftWasDrag = useRef(false)
  const rowRef = useRef(null)

  const handleLeftResizeStart = useCallback((e) => {
    e.preventDefault()
    leftResizing.current = true
    leftDragStartX.current = e.clientX
    leftWasDrag.current = false
    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"
  }, [])

  const handleLeftResizeMove = useCallback((e) => {
    if (!leftResizing.current || !rowRef.current) return
    // Dead zone: ignore sub-5px movement (hand tremor on click)
    if (Math.abs(e.clientX - leftDragStartX.current) < 5) return
    leftWasDrag.current = true
    const rect = rowRef.current.getBoundingClientRect()
    const w = e.clientX - rect.left
    if (w > 180) updateLayout(tab.id, { leftWidth: w })
  }, [])

  const handleLeftResizeEnd = useCallback(() => {
    leftResizing.current = false
    document.body.style.cursor = ""
    document.body.style.userSelect = ""
  }, [])

  // ----- Resize: right panel (center plot width) -----
  const plotWidth = tab.plotWidth ?? null
  const rightResizing = useRef(false)
  const rightDragStartX = useRef(0)
  const rightWasDrag = useRef(false)
  const plotContainerRef = useRef(null)

  const handleRightResizeStart = useCallback((e) => {
    e.preventDefault()
    rightResizing.current = true
    rightDragStartX.current = e.clientX
    rightWasDrag.current = false
    document.body.style.cursor = "col-resize"
    document.body.style.userSelect = "none"
  }, [])

  const handleRightResizeMove = useCallback((e) => {
    if (!rightResizing.current || !plotContainerRef.current) return
    if (Math.abs(e.clientX - rightDragStartX.current) < 5) return
    rightWasDrag.current = true
    const rect = plotContainerRef.current.getBoundingClientRect()
    const w = e.clientX - rect.left
    if (w > 200) updateLayout(tab.id, { plotWidth: w })
  }, [])

  const handleRightResizeEnd = useCallback(() => {
    rightResizing.current = false
    document.body.style.cursor = ""
    document.body.style.userSelect = ""
  }, [])

  // Attach global listeners for both drag handles
  useEffect(() => {
    const onMove = (e) => { handleLeftResizeMove(e); handleRightResizeMove(e) }
    const onUp = () => { handleLeftResizeEnd(); handleRightResizeEnd() }
    window.addEventListener("mousemove", onMove)
    window.addEventListener("mouseup", onUp)
    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mouseup", onUp)
    }
  }, [handleLeftResizeMove, handleLeftResizeEnd, handleRightResizeMove, handleRightResizeEnd])

  const handleFitSheet = async () => {
    try {
      const res = await fetch(apiUrl("/fit-sheet"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          layout: tab.layout,
          conc: tab.conc,
          od: tab.od,
          direction: tab.direction
        })
      })
      const data = await res.json()
      const curves = data.curves || {}
      const fitsWithXY = Object.fromEntries(
        Object.keys(curves).map((k) => {
          const fit = (data.fits || {})[k] || {}
          return [k, {
            ...fit,
            success: fit.success ?? Boolean(fit.params),
            _x: curves[k]?.x || [],
            _y: curves[k]?.y || []
          }]
        })
      )
      const params = Object.fromEntries(
        Object.keys(curves).map((k) => [k, (data.fits || {})[k]?.params || {}])
      )

      updateTabData(tab.id, {
        curves,
        fits: fitsWithXY,
        params,
        curveOrder: Object.keys(curves),
        selectedCurves: Object.keys(curves)
      })
    } catch (err) {
      console.error(err)
    }
  }

  const handleCurvePointChange = (curveName, key, index, value) => {
    const newCurves = { ...tab.curves }
    const parsed = parseFloat(value)
    newCurves[curveName] = {
      ...newCurves[curveName],
      [key]: newCurves[curveName][key].map((existing, idx) => idx === index ? (Number.isNaN(parsed) ? 0 : parsed) : existing)
    }
    updateTabData(tab.id, { curves: newCurves })
  }

  const handleResetSample = (curveName) => {
    const original = tab.fits?.[curveName]?.params
    if (!original) return
    Object.entries(original).forEach(([key, value]) => {
      updateParam(tab.id, curveName, key, value)
    })
  }

  const handleRefit = async (curveName) => {
    const curve = tab.curves[curveName]
    if (!curve) return

    try {
      const res = await fetch(apiUrl("/refit"), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ x: curve.x, y: curve.y })
      })
      const data = await res.json()
      setFit(tab.id, curveName, data)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="flex flex-col h-full min-h-0 gap-4 p-3">

      <div ref={rowRef} className="flex flex-col xl:flex-row gap-4">

        {/* ===== Left Panel ===== */}
        {leftMode === 'hidden' ? (
          <div
            className="hidden xl:flex w-6 shrink-0 cursor-pointer bg-slate-200 hover:bg-blue-200 rounded border border-slate-300 items-center justify-center h-[560px] transition-colors"
            onClick={() => updateLayout(tab.id, { leftMode: 'samples' })}
            title="Show left panel"
          >
            <ChevronRight size={14} className="text-slate-500" />
          </div>
        ) : (
          <>
            <div
              className="border rounded bg-slate-50 overflow-hidden h-[560px] shrink-0"
              style={leftWidth ? { width: leftWidth } : { width: '24rem' }}
            >
              <div className="flex gap-2 p-3 border-b bg-white items-center">
                <button
                  type="button"
                  className={`px-3 py-1 rounded text-sm ${leftMode === 'plate' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}
                  onClick={() => updateLayout(tab.id, { leftMode: 'plate' })}
                >
                  Plate
                </button>
                <button
                  type="button"
                  className={`px-3 py-1 rounded text-sm ${leftMode === 'samples' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}
                  onClick={() => updateLayout(tab.id, { leftMode: 'samples' })}
                >
                  Samples
                </button>
              </div>

              <div className="h-[520px] overflow-auto">
                {leftMode === 'plate' ? (
                  <PlateEditor
                    layout={tab.layout}
                    conc={tab.conc}
                    od={tab.od}
                    direction={tab.direction}
                    onChange={(sheet, row, col, value) => updateSheetCell(tab.id, sheet, row, col, value)}
                    onDirectionChange={(dir) => setDirection(tab.id, dir)}
                    onFitSheet={handleFitSheet}
                  />
                ) : (
                  <CurveSelector
                    tab={tab}
                    onToggle={(name) => toggleCurve(tab.id, name)}
                    onMove={(name, dir) => moveCurve(tab.id, name, dir)}
                    onRemove={(name) => removeCurve(tab.id, name)}
                    onRename={(oldName, newName) => renameCurve(tab.id, oldName, newName)}
                    onSelectAll={() => selectAllCurves(tab.id)}
                    onDeselectAll={() => deselectAllCurves(tab.id)}
                    onReset={handleResetSample}
                    onRefit={handleRefit}
                    onParamChange={(name, key, value) => updateParam(tab.id, name, key, value)}
                    onPointChange={handleCurvePointChange}
                  />
                )}
              </div>
            </div>

            {/* Left drag handle (click=toggle, drag=resize) */}
            <div
              className="hidden xl:flex w-3.5 shrink-0 cursor-col-resize bg-slate-200 hover:bg-blue-300 active:bg-blue-400 rounded transition-colors items-center justify-center h-[560px] group border border-slate-300"
              onMouseDown={handleLeftResizeStart}
              onClick={() => { if (!leftWasDrag.current) updateLayout(tab.id, { leftMode: 'hidden' }) }}
              title="Drag to resize · Click to hide"
            >
              <ChevronLeft size={10} className="text-slate-400 group-hover:text-slate-600 transition-colors" />
            </div>
          </>
        )}

        {/* ===== Center Plot ===== */}
        <div
          ref={plotContainerRef}
          className="border rounded bg-white overflow-hidden h-[560px]"
          style={plotWidth ? { width: plotWidth, flexShrink: 0 } : { flex: 1, minWidth: 0 }}
        >
          <PlotPanel
            curves={tab.curves}
            fits={tab.fits}
            params={tab.params}
            selected={selectedCurves}
            plotSettings={tab.plotSettings}
            onSettingsChange={(patch) => updatePlotSettings(tab.id, patch)}
          />
        </div>

        {/* Right drag handle (click=toggle, drag=resize) */}
        {rightMode !== 'hidden' ? (
          <div
            className="hidden xl:flex w-3.5 shrink-0 cursor-col-resize bg-slate-200 hover:bg-blue-300 active:bg-blue-400 rounded transition-colors items-center justify-center h-[560px] group border border-slate-300"
            onMouseDown={handleRightResizeStart}
            onClick={() => { if (!rightWasDrag.current) updateLayout(tab.id, { rightMode: 'hidden' }) }}
            title="Drag to resize · Click to hide"
          >
            <ChevronRight size={10} className="text-slate-400 group-hover:text-slate-600 transition-colors" />
          </div>
        ) : (
          <div
            className="hidden xl:flex w-3.5 shrink-0 cursor-pointer bg-slate-200 hover:bg-blue-300 rounded border border-slate-300 items-center justify-center h-[560px] transition-colors"
            onClick={() => updateLayout(tab.id, { rightMode: 'settings' })}
            title="Show right panel"
          >
            <ChevronLeft size={10} className="text-slate-400" />
          </div>
        )}

        {/* Right: Plot Settings */}
        {rightMode !== 'hidden' && (
          <div className="w-full xl:w-80 min-w-0 border rounded bg-slate-50 overflow-hidden h-[560px] shrink-0">
            <div className="flex gap-2 p-3 border-b bg-white">
              <button
                type="button"
                className={`px-3 py-1 rounded ${rightMode === 'settings' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}
                onClick={() => updateLayout(tab.id, { rightMode: 'settings' })}
              >
                Style
              </button>
            </div>

          {rightMode !== 'hidden' && (
            <div className="h-[520px] overflow-auto">
              <PlotSettingsPanel
                settings={tab.plotSettings}
                curveOrder={tab.curveOrder}
                onChange={(patch) => updatePlotSettings(tab.id, patch)}
                onReset={() => {
                  const defaults = {
                    title: "Dose-Response Curve", titleSize: 19, titleColor: "#000000",
                    xLabel: "Concentration", yLabel: "OD",
                    xUnit: "", yUnit: "",
                    axisLabelSize: 21, axisLabelColor: "#000000",
                    tickSize: 16, tickColor: "#000000",
                    syncAxisSettings: true,
                    xAxisLabelSize: 21, yAxisLabelSize: 21,
                    xAxisLabelColor: "#000000", yAxisLabelColor: "#000000",
                    xTickSize: 16, yTickSize: 16,
                    xTickColor: "#000000", yTickColor: "#000000",
                    lineWidth: 2.5, markerSize: 8, markerOpacity: 0.85,
                    showGrid: true, gridColor: "#e2e8f0",
                    plotBgColor: "#ffffff", paperBgColor: "#f8fafc",
                    marginTop: 30, marginBottom: 60, marginLeft: 70, marginRight: 20,
                    legendPosition: "top-left", legendSize: 12,
                    showFormula: false, formulaSize: 12, formulaColor: "#334155",
                    colorPalette: "default", curveColors: {}, curveDash: "solid",
                    showXAxisLine: true, showYAxisLine: true,
                    showPointLabels: false, pointLabelSize: 9, pointLabelColor: "#000000",
                    xRangeAuto: true, yRangeAuto: true,
                    plotInnerW: null, plotInnerH: null,
                    logScale: true, yLogScale: false, zoomMode: "zoom",
                  }
                  updatePlotSettings(tab.id, defaults)
                }}
              />
            </div>
          )}
        </div>
      )}

      </div>

      <div className="border rounded bg-slate-50 p-3 overflow-auto max-h-[340px]">
        <ResultsPanel fits={tab.fits} order={tab.curveOrder} tabId={tab.id} />
      </div>
    </div>
  )
}
