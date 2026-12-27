import { create } from "zustand"
import { persist } from "zustand/middleware"
import { v4 as uuidv4 } from "uuid"

const createEmptySheet = (rows = 8, cols = 12) =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => ""))

const defaultPlotSettings = () => ({
  title: "Dose-Response Curve",
  titleSize: 19,
  titleColor: "#000000",
  xLabel: "Concentration",
  yLabel: "OD",
  xUnit: "",
  yUnit: "",
  axisLabelSize: 21,
  axisLabelColor: "#000000",
  tickSize: 16,
  tickColor: "#000000",
  syncAxisSettings: true,
  xAxisLabelSize: 21,
  yAxisLabelSize: 21,
  xAxisLabelColor: "#000000",
  yAxisLabelColor: "#000000",
  xTickSize: 16,
  yTickSize: 16,
  xTickColor: "#000000",
  yTickColor: "#000000",
  lineWidth: 2.5,
  markerSize: 8,
  markerOpacity: 0.85,
  showGrid: true,
  gridColor: "#e2e8f0",
  plotBgColor: "#ffffff",
  paperBgColor: "#f8fafc",
  marginTop: 30,
  marginBottom: 60,
  marginLeft: 70,
  marginRight: 20,
  plotInternalWidth: null,
  plotInternalHeight: null,
  legendPosition: "top-left",
  legendSize: 12,
  showFormula: false,
  formulaSize: 12,
  formulaColor: "#334155",
  colorPalette: "default",
  curveColors: {},
  curveDashStyle: "solid",
  dashStyleMode: "same",
  curveDashStyles: {},
  showXAxisLine: true,
  showYAxisLine: true,
  showPointLabels: false,
  pointLabelSize: 9,
  pointLabelColor: "#000000",
  markerShape: "circle",
  markerShapeMode: "same",
  curveMarkerShapes: {},
  showLegend: true,
  xRangeAuto: true,
  xRangeMin: 0.001,
  xRangeMax: 100,
  yRangeAuto: true,
  yRangeMin: 0,
  yRangeMax: 2,
  // PlotPanel internal state (persisted)
  plotInnerW: null,
  plotInnerH: null,
  logScale: true,
  yLogScale: false,
  zoomMode: "zoom",
})

export const useTabsStore = create(
  persist(
    (set, get) => ({

      // =========================
      // ✅ 状态
      // =========================
      tabs: [],
      activeTab: null,

      // =========================
      // ✅ 新增 Tab
      // =========================
      addTab: (fileName, data) =>
        set((state) => {

          const id = uuidv4()

          const curveOrder = Object.keys(data?.curves || {})

          // ✅ 初始化参数（用于前端可调）
          const params = Object.fromEntries(
            curveOrder.map((k) => [k, (data?.fits?.[k]?.params) || {}])
          )

          const fitsWithXY = Object.fromEntries(
            curveOrder.map((k) => {
              const fit = data?.fits?.[k] || {}
              return [k, {
                ...fit,
                success: fit.success ?? Boolean(fit.params),
                _x: data?.curves?.[k]?.x || [],
                _y: data?.curves?.[k]?.y || []
              }]
            })
          )

          const layout = data?.layout || createEmptySheet()
          const conc = data?.conc || createEmptySheet()
          const od = data?.od || createEmptySheet()
          const direction = data?.mode || "column"
          const tab = {
            id,
            name: fileName,
            pinned: false,
            dirty: true,

            curves: data?.curves || {},
            fits: fitsWithXY,

            // ✅ ⭐ 保存UI状态
            params,
            curveOrder,
            selectedCurves: [...curveOrder],

            layout,
            conc,
            od,
            direction,
            plotSettings: defaultPlotSettings(),

            // ✅ Layout state (panel widths, collapse)
            leftMode: "samples",
            rightMode: "settings",
            leftWidth: null,
            plotWidth: null,
          }

          return {
            tabs: [...state.tabs, tab],
            activeTab: id
          }
        }),

      // =========================
      // ✅ 切换Tab
      // =========================
      setActive: (id) => set(() => ({ activeTab: id })),

      // =========================
      // ✅ 关闭Tab（保护pin）
      // =========================
      closeTab: (id) =>
        set((state) => {

          const tab = state.tabs.find(t => t.id === id)
          if (tab?.pinned) return state   // ✅ pinned不能关

          const newTabs = state.tabs.filter(t => t.id !== id)

          return {
            tabs: newTabs,
            activeTab:
              state.activeTab === id
                ? newTabs[0]?.id || null
                : state.activeTab
          }
        }),

      // =========================
      // ✅ Pin
      // =========================
      pinTab: (id) =>
        set((state) => ({
          tabs: state.tabs.map(t =>
            t.id === id ? { ...t, pinned: !t.pinned } : t
          )
        })),

      // =========================
      // ✅ 更新整个Tab
      // =========================
      updateTabData: (id, data) =>
        set((state) => ({
          tabs: state.tabs.map(t =>
            t.id === id ? { ...t, ...data, dirty: true } : t
          )
        })),

      // =========================
      // ✅ 新建空白Plate Tab
      // =========================
      addBlankTab: (fileName = "Manual Plate") =>
        set((state) => {
          const id = uuidv4()
          const tab = {
            id,
            name: fileName,
            pinned: false,
            dirty: true,  // blank tab is "unsaved"
            curves: {},
            fits: {},
            params: {},
            curveOrder: [],
            selectedCurves: [],
            layout: createEmptySheet(),
            conc: createEmptySheet(),
            od: createEmptySheet(),
            direction: "column",
            plotSettings: defaultPlotSettings(),
            leftMode: "samples",
            rightMode: "settings",
            leftWidth: null,
            plotWidth: null,
          }

          return {
            tabs: [...state.tabs, tab],
            activeTab: id,
          }
        }),

      updateSheetCell: (tabId, sheetName, row, col, value) =>
        set((state) => ({
          tabs: state.tabs.map((t) => {
            if (t.id !== tabId) return t

            const sheet = t[sheetName]
            if (!sheet) return t

            const newSheet = sheet.map((r, ri) =>
              ri === row ? r.map((c, ci) => (ci === col ? value : c)) : r
            )

            return { ...t, [sheetName]: newSheet, dirty: true }
          })
        })),

      setDirection: (tabId, direction) =>
        set((state) => ({
          tabs: state.tabs.map((t) =>
            t.id !== tabId ? t : { ...t, direction, dirty: true }
          )
        })),

      // =========================
      // ✅ ⭐ 加分项1：更新单条曲线参数
      // =========================
      updateParam: (tabId, curveName, key, value) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t

            return {
              ...t,
              dirty: true,
              params: {
                ...t.params,
                [curveName]: {
                  ...t.params[curveName],
                  [key]: value
                }
              }
            }
          })
        })),

      // =========================
      // ✅ ⭐ 加分项2：选择曲线
      // =========================
      toggleCurve: (tabId, curveName) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t

            const selected = t.selectedCurves || []

            const newSelected = selected.includes(curveName)
              ? selected.filter(c => c !== curveName)
              : [...selected, curveName]

            return {
              ...t,
              dirty: true,
              selectedCurves: newSelected
            }
          })
        })),

      selectAllCurves: (tabId) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t
            return { ...t, dirty: true, selectedCurves: [...(t.curveOrder || [])] }
          })
        })),

      deselectAllCurves: (tabId) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t
            return { ...t, dirty: true, selectedCurves: [] }
          })
        })),

      moveCurve: (tabId, curveName, direction) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t

            const order = [...(t.curveOrder || [])]
            const index = order.indexOf(curveName)
            if (index === -1) return t

            const target = index + (direction === 'up' ? -1 : 1)
            if (target < 0 || target >= order.length) return t

            const swapped = [...order]
            ;[swapped[index], swapped[target]] = [swapped[target], swapped[index]]

            return { ...t, dirty: true, curveOrder: swapped }
          })
        })),

      // =========================
      // ✅ ⭐ 加分项3：重置参数
      // =========================
      resetParams: (tabId) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t

            const params = Object.fromEntries(
              Object.entries(t.fits || {}).map(([k, v]) => [k, v.params])
            )

            return { ...t, dirty: true, params }
          })
        })),

      // =========================
      // ✅ 重命名 curve
      // =========================
      renameCurve: (tabId, oldName, newName) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t

            const newCurves = { ...t.curves }
            const newFits = { ...t.fits }
            const newParams = { ...t.params }

            if (newCurves[oldName]) {
              newCurves[newName] = newCurves[oldName]
              delete newCurves[oldName]
            }
            if (newFits[oldName]) {
              newFits[newName] = newFits[oldName]
              delete newFits[oldName]
            }
            if (newParams[oldName]) {
              newParams[newName] = newParams[oldName]
              delete newParams[oldName]
            }

            return {
              ...t,
              dirty: true,
              curves: newCurves,
              fits: newFits,
              params: newParams,
              curveOrder: (t.curveOrder || []).map(c => c === oldName ? newName : c),
              selectedCurves: (t.selectedCurves || []).map(c => c === oldName ? newName : c)
            }
          })
        })),

      // =========================
      // ✅ ⭐ 加分项4：删除单条curve（GraphPad神器）
      // =========================
      removeCurve: (tabId, curveName) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t

            const newCurves = { ...t.curves }
            const newFits = { ...t.fits }

            delete newCurves[curveName]
            delete newFits[curveName]

            return {
              ...t,
              dirty: true,
              curves: newCurves,
              fits: newFits,
              curveOrder: (t.curveOrder || []).filter(c => c !== curveName),
              selectedCurves: (t.selectedCurves || []).filter(c => c !== curveName)
            }
          })
        })),

        // =========================
        // ✅ 更新单条 fit 结果（例如 refit 后）
        // =========================
        setFit: (tabId, curveName, fit) =>
          set((state) => ({
            tabs: state.tabs.map(t => {
              if (t.id !== tabId) return t

              const newFits = { ...t.fits, [curveName]: { ...t.fits[curveName], ...fit } }
              const newParams = { ...t.params, [curveName]: fit.params }

              return { ...t, dirty: true, fits: newFits, params: newParams }
            })
          })),

      // =========================
      // ✅ 更新绘图设置
      // =========================
      updatePlotSettings: (tabId, settings) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t
            return {
              ...t,
              dirty: true,
              plotSettings: { ...t.plotSettings, ...settings }
            }
          })
        })),

      // =========================
      // ✅ UI Layout state (panel widths, collapse)
      // =========================
      updateLayout: (tabId, patch) =>
        set((state) => ({
          tabs: state.tabs.map(t => {
            if (t.id !== tabId) return t
            return { ...t, dirty: true, ...patch }
          })
        })),

      // =========================
      // ✅ Dirty tracking
      // =========================
      markDirty: (tabId) =>
        set((state) => ({
          tabs: state.tabs.map(t =>
            t.id === tabId ? { ...t, dirty: true } : t
          )
        })),

      markClean: (tabId) =>
        set((state) => ({
          tabs: state.tabs.map(t =>
            t.id === tabId ? { ...t, dirty: false } : t
          )
        })),

      markAllClean: () =>
        set((state) => ({
          tabs: state.tabs.map(t => ({ ...t, dirty: false }))
        })),

      // =========================
      // ✅ Session export / import
      // =========================
      exportSession: () => {
        const state = get()
        return {
          version: 1,
          exportedAt: new Date().toISOString(),
          tabs: state.tabs,
          activeTab: state.activeTab,
        }
      },

      importSession: (data) =>
        set(() => {
          if (!data || !data.tabs) return {}
          return {
            tabs: data.tabs.map(t => ({ ...t, dirty: false })),
            activeTab: data.activeTab || data.tabs[0]?.id || null,
          }
        }),

      // =========================
      // ✅ 清空所有数据（新建 session）
      // =========================
      clearAll: () =>
        set(() => ({
          tabs: [],
          activeTab: null,
        })),

    }),

    // =========================
    // ✅ 持久化配置
    // =========================
    {
      name: "graphpad-session",

      // ✅ ⭐ 加分项：只存关键数据（防止localStorage爆）
      partialize: (state) => ({
        tabs: state.tabs,
        activeTab: state.activeTab
      })
    }
  )
)