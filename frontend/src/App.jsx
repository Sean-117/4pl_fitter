import { useEffect } from "react"
import TabBar from "./components/TabBar"
import PlateTab from "./components/PlateTab"
import Toolbar from "./components/ToolBar"
import { useTabsStore } from "./store/useTabsStore"

export default function App() {

  const { tabs, activeTab } = useTabsStore()

  const currentTab = tabs.find(t => t.id === activeTab)
  const hasDirty = tabs.some(t => t.dirty)

  // ✅ 未保存退出警告
  useEffect(() => {
    const handler = (e) => {
      if (hasDirty) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [hasDirty])

  return (
    <div className="h-screen flex flex-col bg-gray-50">

      {/* ✅ 工具栏 */}
      <Toolbar />

      {/* ✅ Tabs */}
      <TabBar />

      {/* ✅ 主区域 */}
      <div className="flex-1">

        {/* ✅ 空状态（不再用UploadPanel） */}
        {tabs.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-gray-400">

            <div className="text-2xl mb-2">No Data Loaded</div>
            <div className="text-sm">Click Upload to start</div>

          </div>
        )}

        {/* ✅ 工作区 */}
        {currentTab && <PlateTab tab={currentTab} />}

      </div>
    </div>
  )
}
