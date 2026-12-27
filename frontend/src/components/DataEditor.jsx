import { useTabsStore } from "../store/useTabsStore"

export default function DataEditor({ tab }) {

  const updateTabData = useTabsStore(state => state.updateTabData)

  const handleChange = (curve, i, key, value) => {

    const newCurves = { ...tab.curves }

    newCurves[curve][key][i] = parseFloat(value) || 0

    updateTabData(tab.id, { curves: newCurves })
  }

  return (
    <div className="border-t h-64 overflow-auto bg-white">

      {Object.keys(tab.curves).map(name => {

        const data = tab.curves[name]

        return (
          <div key={name} className="p-2">

            <div className="font-bold mb-1">{name}</div>

            {data.x.map((x, i) => (
              <div key={i} className="flex gap-2 mb-1">

                <input
                  value={x}
                  className="border px-2 w-24"
                  onChange={e => handleChange(name, i, "x", e.target.value)}
                />

                <input
                  value={data.y[i]}
                  className="border px-2 w-24"
                  onChange={e => handleChange(name, i, "y", e.target.value)}
                />

              </div>
            ))}

          </div>
        )
      })}

    </div>
  )
}