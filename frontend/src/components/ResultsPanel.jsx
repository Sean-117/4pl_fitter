import { Card, Typography, Stack, Chip, Button, Divider } from "@mui/material"
import { Download } from "lucide-react"
import { useTabsStore } from "../store/useTabsStore"
import { apiUrl } from "../api"

export default function ResultsPanel({ fits, order = [], tabId }) {

  const setFit = useTabsStore(state => state.setFit)

  const names = Array.from(
    new Set([...(Array.isArray(order) ? order : []), ...Object.keys(fits || {})])
  )
  const entries = names.map((name) => [name, fits?.[name] || null])
  const totalFits = Object.keys(fits || {}).length

  // ----- Download fit results as CSV -----
  const handleDownloadCSV = () => {
    const headers = [
      "Sample", "A", "B", "C", "D", "IC50", "R²", "RMSE", "AIC",
      "EC50", "Slope", "A/D_Ratio", "Points", "Status"
    ]
    const rows = entries.map(([name, f]) => {
      const p = f?.params || {}
      return [
        name,
        p.A?.toFixed?.(4) ?? "",
        p.B?.toFixed?.(4) ?? "",
        p.C?.toFixed?.(4) ?? "",
        p.D?.toFixed?.(4) ?? "",
        f?.ic50?.toFixed?.(4) ?? "",
        f?.r2?.toFixed?.(4) ?? "",
        f?.rmse?.toFixed?.(4) ?? "",
        f?.aic?.toFixed?.(2) ?? "",
        f?.ec50?.toFixed?.(4) ?? f?.ic50?.toFixed?.(4) ?? "",
        p.B?.toFixed?.(4) ?? "",
        f?.a_ratio?.toFixed?.(4) ?? "",
        f?._x?.length ?? "",
        f?.params ? "OK" : "Pending",
      ]
    })

    const csv = [headers, ...rows]
      .map(row => row.map(v => `"${v}"`).join(","))
      .join("\n")

    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `fit_results_${new Date().toISOString().slice(0, 10)}.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleRefit = async (name) => {
    const fit = fits[name]
    if (!fit) return

    try {
      const res = await fetch(apiUrl("/refit"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ x: fit._x || [], y: fit._y || [], config: {} })
      })
      const data = await res.json()
      setFit(tabId, name, data)
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <Card className="m-2 p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div>
          <Typography variant="h6">Fit Summary</Typography>
          <Typography variant="body2" color="text.secondary">关键评价指标、曲线质量与 refit 操作</Typography>
          <Typography variant="caption" color="text.secondary">
            显示 {entries.length} / {totalFits} 条拟合结果
          </Typography>
        </div>
        <Button
          size="small"
          variant="outlined"
          startIcon={<Download size={14} />}
          onClick={handleDownloadCSV}
          disabled={entries.length === 0}
        >
          Export CSV
        </Button>
      </div>

      {entries.length === 0 ? (
        <Typography color="text.secondary">暂无拟合结果，请先导入数据或点击 Plate 编辑区的 Fit Sheet。</Typography>
      ) : (
        <div className="flex-1 overflow-y-auto space-y-3">
          {entries.map(([name, f]) => {
            const hasFit = Boolean(f && f.params)
            return (
              <Card key={name} variant="outlined" className="p-3 bg-slate-50 min-h-[200px]">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Typography variant="subtitle1" className="font-semibold text-slate-900">{name}</Typography>
                    <Typography variant="body2" className="text-slate-600">
                      {hasFit
                        ? `A=${f.params.A?.toFixed?.(4) ?? '-'} B=${f.params.B?.toFixed?.(4) ?? '-'} C=${f.params.C?.toFixed?.(4) ?? '-'} D=${f.params.D?.toFixed?.(4) ?? '-'}`
                        : '尚未拟合或数据不足'}
                    </Typography>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="small" variant="outlined" onClick={() => handleRefit(name)}>Refit</Button>
                  </div>
                </div>

                <Divider className="my-3" />

                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <Typography className="text-slate-500">IC50</Typography>
                    <Typography className="font-medium">{f?.ic50?.toFixed?.(4) ?? '-'}</Typography>
                  </div>
                  <div>
                    <Typography className="text-slate-500">R²</Typography>
                    <Typography className="font-medium">{f?.r2?.toFixed?.(4) ?? '-'}</Typography>
                  </div>
                  <div>
                    <Typography className="text-slate-500">RMSE</Typography>
                    <Typography className="font-medium">{f?.rmse?.toFixed?.(4) ?? '-'}</Typography>
                  </div>
                  <div>
                    <Typography className="text-slate-500">AIC</Typography>
                    <Typography className="font-medium">{f?.aic?.toFixed?.(2) ?? '-'}</Typography>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <Typography className="text-slate-500">EC50</Typography>
                    <Typography className="font-medium">{f?.ec50?.toFixed?.(4) ?? f?.ic50?.toFixed?.(4) ?? '-'}</Typography>
                  </div>
                  <div>
                    <Typography className="text-slate-500">Slope (B)</Typography>
                    <Typography className="font-medium">{f?.params?.B?.toFixed?.(4) ?? '-'}</Typography>
                  </div>
                  <div>
                    <Typography className="text-slate-500">A/D Ratio</Typography>
                    <Typography className="font-medium">{f?.a_ratio?.toFixed?.(4) ?? '-'}</Typography>
                  </div>
                  <div>
                    <Typography className="text-slate-500">D/A Ratio</Typography>
                    <Typography className="font-medium">{f?.d_ratio?.toFixed?.(4) ?? '-'}</Typography>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Chip label={`Points ${f?._x?.length ?? 0}`} size="small" />
                  <Chip label={`Status ${hasFit ? 'OK' : 'Pending'}`} size="small" />
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </Card>
  )
}
