import { useState } from "react"
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  TextField,
  Slider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Switch,
  IconButton,
  Box,
  Divider,
} from "@mui/material"
import { ChevronDown, RotateCcw } from "lucide-react"

const COLOR_PALETTES = {
  default: ["#1f77b4", "#ff7f0e", "#2ca02c", "#d62728", "#9467bd", "#8c564b", "#e377c2", "#7f7f7f", "#bcbd22", "#17becf"],
  tableau: ["#4e79a7", "#f28e2b", "#e15759", "#76b7b2", "#59a14f", "#edc948", "#b07aa1", "#ff9da7", "#9c755f", "#bab0ac"],
  vivid: ["#e41a1c", "#377eb8", "#4daf4a", "#984ea3", "#ff7f00", "#ffff33", "#a65628", "#f781bf", "#999999", "#66c2a5"],
  pastel: ["#a6cee3", "#1f78b4", "#b2df8a", "#33a02c", "#fb9a99", "#e31a1c", "#fdbf6f", "#ff7f00", "#cab2d6", "#6a3d9a"],
  dark: ["#e5e5e5", "#fca311", "#00b4d8", "#e71d36", "#9d4edd", "#06d6a0", "#ffd166", "#118ab2", "#073b4c", "#8338ec"],
}

const LINE_DASHES = [
  { label: "Solid", value: "solid" },
  { label: "Dash", value: "dash" },
  { label: "Dot", value: "dot" },
  { label: "Dash-dot", value: "dashdot" },
  { label: "Long dash", value: "longdash" },
]

const LEGEND_POSITIONS = [
  { label: "Top Right", value: "top-right" },
  { label: "Top Left", value: "top-left" },
  { label: "Bottom Right", value: "bottom-right" },
  { label: "Bottom Left", value: "bottom-left" },
]

const MARKER_SHAPES = [
  { label: "● Circle", value: "circle" },
  { label: "■ Square", value: "square" },
  { label: "◆ Diamond", value: "diamond" },
  { label: "▲ Triangle Up", value: "triangle-up" },
  { label: "▼ Triangle Down", value: "triangle-down" },
  { label: "◀ Triangle Left", value: "triangle-left" },
  { label: "▶ Triangle Right", value: "triangle-right" },
  { label: "⬟ Pentagon", value: "pentagon" },
  { label: "⬡ Hexagon", value: "hexagon" },
  { label: "✚ Cross", value: "cross" },
  { label: "✕ X", value: "x" },
  { label: "☆ Star", value: "star" },
  { label: "⬥ Diamond Wide", value: "diamond-wide" },
  { label: "● Circle Open", value: "circle-open" },
  { label: "□ Square Open", value: "square-open" },
]

export default function PlotSettingsPanel({ settings, onChange, onReset, curveOrder }) {
  const [expanded, setExpanded] = useState("general")

  const s = settings || {}
  const update = (key, value) => onChange({ [key]: value })

  const handleAccordion = (panel) => (_, isExpanded) => {
    setExpanded(isExpanded ? panel : null)
  }

  const accordionSx = {
    '&:before': { display: 'none' },
    '&.Mui-expanded': { margin: '0 0 8px 0' },
  }

  return (
    <div className="space-y-2 p-2">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-lg font-semibold">Plot Settings</div>
          <div className="text-sm text-slate-500">自定义图表样式，适配报告需求</div>
        </div>
        <IconButton size="small" onClick={onReset} title="Reset to defaults">
          <RotateCcw size={16} />
        </IconButton>
      </div>

      <div className="overflow-y-auto pr-1 space-y-2" style={{ maxHeight: "calc(100vh - 280px)" }}>

        {/* ========== General ========== */}
        <Accordion disableGutters expanded={expanded === "general"} onChange={handleAccordion("general")} className="rounded-lg border mb-2" sx={accordionSx}>
          <AccordionSummary expandIcon={<ChevronDown />} className="bg-slate-50">
            <Typography fontWeight={600} fontSize={14}>General</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <div className="space-y-4">
              <TextField
                label="Title"
                size="small"
                margin="dense"
                fullWidth
                value={s.title || ""}
                onChange={e => update("title", e.target.value)}
              />
              <div className="flex gap-2">
                <TextField
                  label="Title Size"
                  size="small"
                  margin="dense"
                  type="number"
                  sx={{ width: 100 }}
                  value={s.titleSize || 19}
                  onChange={e => update("titleSize", Number(e.target.value))}
                />
                <TextField
                  label="Title Color"
                  size="small"
                  margin="dense"
                  type="color"
                  sx={{ width: 80 }}
                  value={s.titleColor || "#000000"}
                  onChange={e => update("titleColor", e.target.value)}
                />
              </div>

              <Divider />

              <FormControl size="small" margin="dense" fullWidth>
                <InputLabel>Color Palette</InputLabel>
                <Select
                  value={s.colorPalette || "default"}
                  label="Color Palette"
                  onChange={e => update("colorPalette", e.target.value)}
                >
                  {Object.keys(COLOR_PALETTES).map(k => (
                    <MenuItem key={k} value={k}>
                      <div className="flex items-center gap-2">
                        {COLOR_PALETTES[k].slice(0, 5).map((c, i) => (
                          <span key={i} className="w-4 h-4 rounded-full border" style={{ backgroundColor: c }} />
                        ))}
                        <span className="capitalize">{k}</span>
                      </div>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Show Grid</Typography>
                <Switch checked={s.showGrid !== false} onChange={e => update("showGrid", e.target.checked)} />
              </div>

              <Divider />

              <div className="flex items-center justify-between">
                <div>
                  <Typography fontSize={13}>Sync Axis Settings</Typography>
                  <Typography fontSize={11} color="text.secondary">
                    同步 X/Y 轴的字体与刻度设置
                  </Typography>
                </div>
                <Switch checked={s.syncAxisSettings !== false} onChange={e => update("syncAxisSettings", e.target.checked)} />
              </div>

              <div className="flex gap-2">
                <TextField
                  label="Plot BG"
                  size="small"
                  margin="dense"
                  type="color"
                  sx={{ width: 80 }}
                  value={s.plotBgColor || "#ffffff"}
                  onChange={e => update("plotBgColor", e.target.value)}
                />
                <TextField
                  label="Paper BG"
                  size="small"
                  margin="dense"
                  type="color"
                  sx={{ width: 80 }}
                  value={s.paperBgColor || "#f8fafc"}
                  onChange={e => update("paperBgColor", e.target.value)}
                />
                <TextField
                  label="Grid Color"
                  size="small"
                  margin="dense"
                  type="color"
                  sx={{ width: 80 }}
                  value={s.gridColor || "#e2e8f0"}
                  onChange={e => update("gridColor", e.target.value)}
                />
              </div>

              <Divider />

              <Typography fontSize={13} fontWeight={500}>Margins (px) — controls label spacing from border</Typography>
              <div className="grid grid-cols-4 gap-2">
                <TextField
                  label="Top"
                  size="small"
                  margin="dense"
                  type="number"
                  value={s.marginTop ?? 30}
                  inputProps={{ min: 0, max: 200, step: 5 }}
                  onChange={e => update("marginTop", Number(e.target.value))}
                />
                <TextField
                  label="Bottom"
                  size="small"
                  margin="dense"
                  type="number"
                  value={s.marginBottom ?? 60}
                  inputProps={{ min: 0, max: 200, step: 5 }}
                  onChange={e => update("marginBottom", Number(e.target.value))}
                />
                <TextField
                  label="Left"
                  size="small"
                  margin="dense"
                  type="number"
                  value={s.marginLeft ?? 70}
                  inputProps={{ min: 0, max: 300, step: 5 }}
                  onChange={e => update("marginLeft", Number(e.target.value))}
                />
                <TextField
                  label="Right"
                  size="small"
                  margin="dense"
                  type="number"
                  value={s.marginRight ?? 20}
                  inputProps={{ min: 0, max: 200, step: 5 }}
                  onChange={e => update("marginRight", Number(e.target.value))}
                />
              </div>
              <Divider />

              <Typography fontSize={13} fontWeight={500}>Plot canvas size (px) — leave blank for auto</Typography>
              <div className="flex gap-2">
                <TextField
                  label="Width"
                  size="small"
                  margin="dense"
                  type="number"
                  sx={{ flex: 1 }}
                  value={s.plotInternalWidth || ""}
                  placeholder="Auto"
                  inputProps={{ min: 200, max: 3000, step: 50 }}
                  onChange={e => update("plotInternalWidth", e.target.value ? Number(e.target.value) : null)}
                />
                <TextField
                  label="Height"
                  size="small"
                  margin="dense"
                  type="number"
                  sx={{ flex: 1 }}
                  value={s.plotInternalHeight || ""}
                  placeholder="Auto"
                  inputProps={{ min: 150, max: 3000, step: 50 }}
                  onChange={e => update("plotInternalHeight", e.target.value ? Number(e.target.value) : null)}
                />
              </div>
            </div>
          </AccordionDetails>
        </Accordion>

        {/* ========== X Axis ========== */}
        <Accordion disableGutters expanded={expanded === "xaxis"} onChange={handleAccordion("xaxis")} className="rounded-lg border mb-2" sx={accordionSx}>
          <AccordionSummary expandIcon={<ChevronDown />} className="bg-slate-50">
            <Typography fontWeight={600} fontSize={14}>X Axis</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <div className="space-y-4">
              <TextField
                label="X Label"
                size="small"
                margin="dense"
                fullWidth
                value={s.xLabel || ""}
                onChange={e => update("xLabel", e.target.value)}
              />
              <TextField
                label="X Unit (e.g. nM, μM)"
                size="small"
                margin="dense"
                fullWidth
                value={s.xUnit || ""}
                onChange={e => update("xUnit", e.target.value)}
              />
              {s.syncAxisSettings !== false ? (
                <>
                  <div className="flex gap-2">
                    <TextField
                      label="Label Size"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ width: 100 }}
                      value={s.axisLabelSize || 21}
                      onChange={e => update("axisLabelSize", Number(e.target.value))}
                    />
                    <TextField
                      label="Label Color"
                      size="small"
                      margin="dense"
                      type="color"
                      sx={{ width: 80 }}
                      value={s.axisLabelColor || "#000000"}
                      onChange={e => update("axisLabelColor", e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <TextField
                      label="Tick Size"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ width: 100 }}
                      value={s.tickSize || 16}
                      onChange={e => update("tickSize", Number(e.target.value))}
                    />
                    <TextField
                      label="Tick Color"
                      size="small"
                      margin="dense"
                      type="color"
                      sx={{ width: 80 }}
                      value={s.tickColor || "#000000"}
                      onChange={e => update("tickColor", e.target.value)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="flex gap-2">
                    <TextField
                      label="X Label Size"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ width: 100 }}
                      value={s.xAxisLabelSize || 21}
                      onChange={e => update("xAxisLabelSize", Number(e.target.value))}
                    />
                    <TextField
                      label="X Label Color"
                      size="small"
                      margin="dense"
                      type="color"
                      sx={{ width: 80 }}
                      value={s.xAxisLabelColor || "#000000"}
                      onChange={e => update("xAxisLabelColor", e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <TextField
                      label="X Tick Size"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ width: 100 }}
                      value={s.xTickSize || 16}
                      onChange={e => update("xTickSize", Number(e.target.value))}
                    />
                    <TextField
                      label="X Tick Color"
                      size="small"
                      margin="dense"
                      type="color"
                      sx={{ width: 80 }}
                      value={s.xTickColor || "#000000"}
                      onChange={e => update("xTickColor", e.target.value)}
                    />
                  </div>
                </>
              )}

              <Divider />

              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Show Axis Line</Typography>
                <Switch
                  checked={s.showXAxisLine !== false}
                  onChange={e => update("showXAxisLine", e.target.checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Auto Range</Typography>
                <Switch
                  checked={s.xRangeAuto !== false}
                  onChange={e => update("xRangeAuto", e.target.checked)}
                />
              </div>
              {!s.xRangeAuto && (
                <>
                  <div className="px-1">
                    <Typography fontSize={11} color="text.secondary" gutterBottom>
                      Drag handles: {Number(s.xRangeMin ?? 0.001).toExponential(1)} – {Number(s.xRangeMax ?? 100).toExponential(1)}
                    </Typography>
                    <Slider
                      size="small"
                      min={-5}
                      max={5}
                      step={0.1}
                      value={[
                        Math.log10(s.xRangeMin ?? 0.001),
                        Math.log10(s.xRangeMax ?? 100),
                      ]}
                      onChange={(_, val) => {
                        update("xRangeMin", Math.pow(10, val[0]))
                        update("xRangeMax", Math.pow(10, val[1]))
                      }}
                      valueLabelDisplay="auto"
                      valueLabelFormat={(v) => Math.pow(10, v).toExponential(1)}
                      disableSwap
                    />
                  </div>
                  <div className="flex gap-2">
                    <TextField
                      label="X Min"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ flex: 1 }}
                      value={s.xRangeMin ?? 0.001}
                      onChange={e => update("xRangeMin", Number(e.target.value))}
                    />
                    <TextField
                      label="X Max"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ flex: 1 }}
                      value={s.xRangeMax ?? 100}
                      onChange={e => update("xRangeMax", Number(e.target.value))}
                    />
                  </div>
                </>
              )}
            </div>
          </AccordionDetails>
        </Accordion>

        {/* ========== Y Axis ========== */}
        <Accordion disableGutters expanded={expanded === "yaxis"} onChange={handleAccordion("yaxis")} className="rounded-lg border mb-2" sx={accordionSx}>
          <AccordionSummary expandIcon={<ChevronDown />} className="bg-slate-50">
            <Typography fontWeight={600} fontSize={14}>Y Axis</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <div className="space-y-4">
              <TextField
                label="Y Label"
                size="small"
                margin="dense"
                fullWidth
                value={s.yLabel || ""}
                onChange={e => update("yLabel", e.target.value)}
              />
              <TextField
                label="Y Unit (e.g. a.u., OD)"
                size="small"
                margin="dense"
                fullWidth
                value={s.yUnit || ""}
                onChange={e => update("yUnit", e.target.value)}
              />
              {s.syncAxisSettings !== false ? (
                <>
                  <Typography fontSize={12} color="text.secondary">
                    ⚡ 字体与刻度由 X 轴同步控制（可在 General 中关闭同步）
                  </Typography>
                </>
              ) : (
                <>
                  <div className="flex gap-2">
                    <TextField
                      label="Y Label Size"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ width: 100 }}
                      value={s.yAxisLabelSize || 21}
                      onChange={e => update("yAxisLabelSize", Number(e.target.value))}
                    />
                    <TextField
                      label="Y Label Color"
                      size="small"
                      margin="dense"
                      type="color"
                      sx={{ width: 80 }}
                      value={s.yAxisLabelColor || "#000000"}
                      onChange={e => update("yAxisLabelColor", e.target.value)}
                    />
                  </div>
                  <div className="flex gap-2">
                    <TextField
                      label="Y Tick Size"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ width: 100 }}
                      value={s.yTickSize || 16}
                      onChange={e => update("yTickSize", Number(e.target.value))}
                    />
                    <TextField
                      label="Y Tick Color"
                      size="small"
                      margin="dense"
                      type="color"
                      sx={{ width: 80 }}
                      value={s.yTickColor || "#000000"}
                      onChange={e => update("yTickColor", e.target.value)}
                    />
                  </div>
                </>
              )}

              <Divider />

              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Show Axis Line</Typography>
                <Switch
                  checked={s.showYAxisLine !== false}
                  onChange={e => update("showYAxisLine", e.target.checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Auto Range</Typography>
                <Switch
                  checked={s.yRangeAuto !== false}
                  onChange={e => update("yRangeAuto", e.target.checked)}
                />
              </div>
              {!s.yRangeAuto && (
                <>
                  <div className="px-1">
                    <Typography fontSize={11} color="text.secondary" gutterBottom>
                      Drag handles: {Number(s.yRangeMin ?? 0).toFixed(2)} – {Number(s.yRangeMax ?? 2).toFixed(2)}
                    </Typography>
                    <Slider
                      size="small"
                      min={-1}
                      max={5}
                      step={0.01}
                      value={[
                        s.yRangeMin ?? 0,
                        s.yRangeMax ?? 2,
                      ]}
                      onChange={(_, val) => {
                        update("yRangeMin", val[0])
                        update("yRangeMax", val[1])
                      }}
                      valueLabelDisplay="auto"
                      valueLabelFormat={(v) => Number(v).toFixed(2)}
                      disableSwap
                    />
                  </div>
                  <div className="flex gap-2">
                    <TextField
                      label="Y Min"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ flex: 1 }}
                      value={s.yRangeMin ?? 0}
                      onChange={e => update("yRangeMin", Number(e.target.value))}
                    />
                    <TextField
                      label="Y Max"
                      size="small"
                      margin="dense"
                      type="number"
                      sx={{ flex: 1 }}
                      value={s.yRangeMax ?? 2}
                      onChange={e => update("yRangeMax", Number(e.target.value))}
                    />
                  </div>
                </>
              )}
            </div>
          </AccordionDetails>
        </Accordion>

        {/* ========== Lines & Markers ========== */}
        <Accordion disableGutters expanded={expanded === "lines"} onChange={handleAccordion("lines")} className="rounded-lg border mb-2" sx={accordionSx}>
          <AccordionSummary expandIcon={<ChevronDown />} className="bg-slate-50">
            <Typography fontWeight={600} fontSize={14}>Lines & Markers</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <div className="space-y-4">
              <div className="flex gap-2">
                <TextField
                  label="Line Width"
                  size="small"
                  margin="dense"
                  type="number"
                  sx={{ flex: 1 }}
                  value={s.lineWidth || 2.5}
                  inputProps={{ min: 0.5, max: 10, step: 0.5 }}
                  onChange={e => update("lineWidth", Number(e.target.value))}
                />
                <FormControl size="small" margin="dense" sx={{ flex: 1 }}>
                  <InputLabel>Default Dash</InputLabel>
                  <Select
                    value={s.curveDashStyle || "solid"}
                    label="Default Dash"
                    onChange={e => update("curveDashStyle", e.target.value)}
                  >
                    {LINE_DASHES.map(d => (
                      <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Typography fontSize={13}>Distinct Dash per Group</Typography>
                  <Typography fontSize={11} color="text.secondary">
                    每个样品组使用不同线型（开启）或统一线型（关闭）
                  </Typography>
                </div>
                <Switch
                  checked={s.dashStyleMode === "different"}
                  onChange={e => update("dashStyleMode", e.target.checked ? "different" : "same")}
                />
              </div>

              <Divider />

              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Show Point Labels</Typography>
                <Switch checked={s.showPointLabels === true} onChange={e => update("showPointLabels", e.target.checked)} />
              </div>

              {s.showPointLabels && (
                <div className="flex gap-2">
                  <TextField
                    label="Label Size"
                    size="small"
                    margin="dense"
                    type="number"
                    sx={{ flex: 1 }}
                    value={s.pointLabelSize || 9}
                    inputProps={{ min: 6, max: 18, step: 1 }}
                    onChange={e => update("pointLabelSize", Number(e.target.value))}
                  />
                  <TextField
                    label="Label Color"
                    size="small"
                    margin="dense"
                    type="color"
                    sx={{ width: 80 }}
                    value={s.pointLabelColor || "#000000"}
                    onChange={e => update("pointLabelColor", e.target.value)}
                  />
                </div>
              )}

              <div className="flex gap-2">
                <TextField
                  label="Marker Size"
                  size="small"
                  margin="dense"
                  type="number"
                  sx={{ flex: 1 }}
                  value={s.markerSize || 8}
                  inputProps={{ min: 2, max: 20, step: 1 }}
                  onChange={e => update("markerSize", Number(e.target.value))}
                />
                <TextField
                  label="Opacity"
                  size="small"
                  margin="dense"
                  type="number"
                  sx={{ flex: 1 }}
                  value={s.markerOpacity || 0.85}
                  inputProps={{ min: 0, max: 1, step: 0.05 }}
                  onChange={e => update("markerOpacity", Number(e.target.value))}
                />
              </div>

              <Divider />

              <FormControl size="small" margin="dense" fullWidth>
                <InputLabel>Default Marker Shape</InputLabel>
                <Select
                  value={s.markerShape || "circle"}
                  label="Default Marker Shape"
                  onChange={e => update("markerShape", e.target.value)}
                >
                  {MARKER_SHAPES.map(m => (
                    <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>
                  ))}
                </Select>
              </FormControl>

              <div className="flex items-center justify-between">
                <div>
                  <Typography fontSize={13}>Distinct Shapes per Group</Typography>
                  <Typography fontSize={11} color="text.secondary">
                    每个样品组使用不同形状（开启）或统一形状（关闭）
                  </Typography>
                </div>
                <Switch
                  checked={s.markerShapeMode === "different"}
                  onChange={e => update("markerShapeMode", e.target.checked ? "different" : "same")}
                />
              </div>
            </div>
          </AccordionDetails>
        </Accordion>

        {/* ========== Legend ========== */}
        <Accordion disableGutters expanded={expanded === "legend"} onChange={handleAccordion("legend")} className="rounded-lg border mb-2" sx={accordionSx}>
          <AccordionSummary expandIcon={<ChevronDown />} className="bg-slate-50">
            <Typography fontWeight={600} fontSize={14}>Legend</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Show Legend</Typography>
                <Switch
                  checked={s.showLegend !== false}
                  onChange={e => update("showLegend", e.target.checked)}
                />
              </div>
              <FormControl size="small" margin="dense" fullWidth>
                <InputLabel>Position</InputLabel>
                <Select
                  value={s.legendPosition || "top-left"}
                  label="Position"
                  onChange={e => update("legendPosition", e.target.value)}
                >
                  {LEGEND_POSITIONS.map(p => (
                    <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <TextField
                label="Font Size"
                size="small"
                margin="dense"
                type="number"
                fullWidth
                value={s.legendSize || 19}
                onChange={e => update("legendSize", Number(e.target.value))}
              />
            </div>
          </AccordionDetails>
        </Accordion>

        {/* ========== Curve Colors ========== */}
        {curveOrder && curveOrder.length > 0 && (
          <Accordion disableGutters expanded={expanded === "colors"} onChange={handleAccordion("colors")} className="rounded-lg border mb-2" sx={accordionSx}>
            <AccordionSummary expandIcon={<ChevronDown />} className="bg-slate-50">
              <Typography fontWeight={600} fontSize={14}>Curve Colors</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <div className="space-y-2">
                <Typography fontSize={12} color="text.secondary">
                  为每条曲线单独指定颜色、点形状与线型，留空则使用上方默认值
                </Typography>
                {curveOrder.map((name, i) => {
                  const currentColor = s.curveColors?.[name] || ""
                  const currentShape = s.curveMarkerShapes?.[name] || ""
                  const currentDash = s.curveDashStyles?.[name] || ""
                  return (
                    <div key={name} className="flex items-center gap-2">
                      <div
                        className="w-4 h-4 rounded-full border flex-shrink-0"
                        style={{
                          backgroundColor: currentColor || COLOR_PALETTES[s.colorPalette || "default"][i % 10],
                        }}
                      />
                      <Typography fontSize={13} className="flex-1 truncate">{name}</Typography>
                      <FormControl size="small" sx={{ minWidth: 90 }}>
                        <Select
                          value={currentDash}
                          displayEmpty
                          onChange={e => {
                            const newDash = { ...(s.curveDashStyles || {}) }
                            if (e.target.value) {
                              newDash[name] = e.target.value
                            } else {
                              delete newDash[name]
                            }
                            update("curveDashStyles", newDash)
                          }}
                        >
                          <MenuItem value="">
                            <em>Dash</em>
                          </MenuItem>
                          {LINE_DASHES.map(d => (
                            <MenuItem key={d.value} value={d.value}>{d.label}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <FormControl size="small" sx={{ minWidth: 100 }}>
                        <Select
                          value={currentShape}
                          displayEmpty
                          onChange={e => {
                            const newShapes = { ...(s.curveMarkerShapes || {}) }
                            if (e.target.value) {
                              newShapes[name] = e.target.value
                            } else {
                              delete newShapes[name]
                            }
                            update("curveMarkerShapes", newShapes)
                          }}
                        >
                          <MenuItem value="">
                            <em>Shape</em>
                          </MenuItem>
                          {MARKER_SHAPES.map(m => (
                            <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                      <TextField
                        size="small"
                        type="color"
                        sx={{ width: 56 }}
                        value={currentColor}
                        onChange={e => {
                          const newColors = { ...(s.curveColors || {}) }
                          if (e.target.value) {
                            newColors[name] = e.target.value
                          } else {
                            delete newColors[name]
                          }
                          update("curveColors", newColors)
                        }}
                      />
                      {currentColor && (
                        <IconButton
                          size="small"
                          onClick={() => {
                            const newColors = { ...(s.curveColors || {}) }
                            delete newColors[name]
                            update("curveColors", newColors)
                          }}
                          title="Reset to palette"
                        >
                          <RotateCcw size={12} />
                        </IconButton>
                      )}
                    </div>
                  )
                })}
              </div>
            </AccordionDetails>
          </Accordion>
        )}

        {/* ========== Formula ========== */}
        <Accordion disableGutters expanded={expanded === "formula"} onChange={handleAccordion("formula")} className="rounded-lg border mb-2" sx={accordionSx}>
          <AccordionSummary expandIcon={<ChevronDown />} className="bg-slate-50">
            <Typography fontWeight={600} fontSize={14}>Formula Annotation</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Typography fontSize={13}>Show Formula</Typography>
                <Switch
                  checked={s.showFormula === true}
                  onChange={e => update("showFormula", e.target.checked)}
                />
              </div>
              <div className="flex gap-2">
                <TextField
                  label="Font Size"
                  size="small"
                  margin="dense"
                  type="number"
                  sx={{ flex: 1 }}
                  value={s.formulaSize || 12}
                  onChange={e => update("formulaSize", Number(e.target.value))}
                />
                <TextField
                  label="Color"
                  size="small"
                  margin="dense"
                  type="color"
                  sx={{ width: 80 }}
                  value={s.formulaColor || "#334155"}
                  onChange={e => update("formulaColor", e.target.value)}
                />
              </div>
            </div>
          </AccordionDetails>
        </Accordion>

      </div>
    </div>
  )
}
