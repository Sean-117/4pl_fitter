import { useTabsStore } from "../store/useTabsStore"
import { X, Pin, Plus } from "lucide-react"

export default function TabBar() {

  const { tabs, activeTab, setActive, closeTab, pinTab, addBlankTab } = useTabsStore()

  return (
    <div className="flex bg-gray-100 border-b">

      {tabs.map(tab => (
        <div
          key={tab.id}
          className={`px-3 py-1 flex items-center gap-2 cursor-pointer
            ${activeTab === tab.id ? "bg-white border-t border-l border-r" : ""}`}
          onClick={() => setActive(tab.id)}
        >
          <span>{tab.name}</span>

          <Pin
            size={14}
            className={tab.pinned ? "text-yellow-500" : ""}
            onClick={(e) => { e.stopPropagation(); pinTab(tab.id) }}
          />

          {!tab.pinned && (
            <X size={14}
               onClick={(e) => { e.stopPropagation(); closeTab(tab.id) }}
            />
          )}
        </div>
      ))}

      <button
        type="button"
        className="ml-auto px-3 py-1 text-sm text-gray-700 hover:bg-gray-200"
        onClick={() => addBlankTab()}
      >
        <Plus size={14} className="inline mr-1" /> New
      </button>
    </div>
  )
}