import { Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, List, ListItemButton, ListItemText, ListItemSecondaryAction, IconButton, Typography } from "@mui/material"
import { useRef, useState, useEffect } from "react"
import axios from "axios"
import { useTabsStore } from "../store/useTabsStore"
import { createWorkbook } from "../utils/plateUtils"
import { apiUrl } from "../api"
import * as XLSX from "xlsx"
import { Trash2, Save, FolderOpen, FilePlus } from "lucide-react"

export default function Toolbar() {

  const fileRef = useRef()
  const loadRef = useRef()
  const addTab = useTabsStore(state => state.addTab)
  const addBlankTab = useTabsStore(state => state.addBlankTab)
  const updateTabData = useTabsStore(state => state.updateTabData)
  const tabs = useTabsStore(state => state.tabs)
  const activeTab = useTabsStore(state => state.activeTab)
  const exportSession = useTabsStore(state => state.exportSession)
  const importSession = useTabsStore(state => state.importSession)
  const markAllClean = useTabsStore(state => state.markAllClean)
  const clearAll = useTabsStore(state => state.clearAll)

  const currentTab = tabs.find((tab) => tab.id === activeTab)
  const hasDirty = tabs.some(t => t.dirty)

  // ---- Dialogs ----
  const [saveOpen, setSaveOpen] = useState(false)
  const [loadOpen, setLoadOpen] = useState(false)
  const [newSessionOpen, setNewSessionOpen] = useState(false)
  const [sessionName, setSessionName] = useState("")
  const [serverSessions, setServerSessions] = useState([])
  const [pendingNewSession, setPendingNewSession] = useState(false)

  useEffect(() => {
    if (saveOpen) setSessionName(currentTab?.name?.replace(/\.xlsx?$/i, "") || "session")
  }, [saveOpen])

  // ---- Upload ----
  const handleUploadClick = () => fileRef.current?.click()

  const handleUpload = async (e) => {
    const files = e.target.files
    if (!files.length) return
    for (let file of files) {
      const formData = new FormData()
      formData.append("file", file)
      const res = await axios.post(apiUrl("/fit-plate"), formData)
      addTab(file.name, res.data)
    }
    e.target.value = ""
  }

  // ---- Export Excel ----
  const handleExport = () => {
    if (!currentTab) return
    const workbook = createWorkbook(currentTab)
    const rawName = currentTab.name || "plate"
    const fileName = rawName.replace(/\.xlsx$/i, "") || "plate"
    XLSX.writeFile(workbook, `${fileName}.xlsx`)
  }

  // ---- Save Session (server) ----
  const handleSaveToServer = async () => {
    const data = exportSession()
    const name = sessionName.trim() || "session"
    await axios.post(apiUrl("/session/save"), { name, data })
    markAllClean()
    setSaveOpen(false)
    if (pendingNewSession) {
      setPendingNewSession(false)
      clearAll()
    }
  }

  // ---- Save Session (local file) ----
  const handleSaveToFile = () => {
    const data = exportSession()
    const name = sessionName.trim() || "session"
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${name}.fitter`
    a.click()
    URL.revokeObjectURL(url)
    markAllClean()
    setSaveOpen(false)
    if (pendingNewSession) {
      setPendingNewSession(false)
      clearAll()
    }
  }

  // ---- Load Session from server ----
  const fetchServerSessions = async () => {
    try {
      const res = await axios.get(apiUrl("/session/list"))
      setServerSessions(res.data.sessions || [])
    } catch { setServerSessions([]) }
  }

  const handleLoadFromServer = async (name) => {
    try {
      const res = await axios.get(apiUrl("/session/load"), { params: { name } })
      importSession(res.data.data)
      setLoadOpen(false)
    } catch (err) {
      console.error(err)
    }
  }

  const handleDeleteServerSession = async (name) => {
    await axios.delete(apiUrl("/session/delete"), { params: { name } })
    fetchServerSessions()
  }

  // ---- Load Session from local file ----
  const handleLoadFileClick = () => loadRef.current?.click()

  const handleLoadFile = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLocalFileName(file.name)
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result)
        importSession(data)
        setLoadOpen(false)
      } catch (err) {
        console.error("Invalid session file", err)
      }
    }
    reader.readAsText(file)
    e.target.value = ""
  }

  // ---- New Session ----
  const handleNewSessionClick = () => {
    if (hasDirty) {
      setNewSessionOpen(true)
    } else {
      clearAll()
    }
  }

  const handleNewSessionSaveFirst = () => {
    setNewSessionOpen(false)
    setPendingNewSession(true)
    setSaveOpen(true)
  }

  const handleNewSessionDiscard = () => {
    setNewSessionOpen(false)
    clearAll()
  }

  // ---- Reset ----
  const handleReset = () => {
    if (!currentTab) return
    updateTabData(currentTab.id, {
      layout: Array.from({ length: 8 }, () => Array.from({ length: 12 }, () => "")),
      conc: Array.from({ length: 8 }, () => Array.from({ length: 12 }, () => "")),
      od: Array.from({ length: 8 }, () => Array.from({ length: 12 }, () => "")),
      curves: {},
      fits: {},
      params: {},
      curveOrder: [],
      selectedCurves: [],
    })
  }

  return (
    <div className="flex flex-wrap items-center gap-1 p-2 border-b bg-white">

      {/* ============ SESSION ============ */}
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 select-none">Session</span>

      <Button
        variant="outlined" size="small"
        startIcon={<Save size={14} />}
        onClick={() => setSaveOpen(true)}
        disabled={tabs.length === 0}
      >Save</Button>

      <Button
        variant="outlined" size="small"
        startIcon={<FolderOpen size={14} />}
        onClick={() => { setLoadOpen(true); fetchServerSessions() }}
      >Load</Button>

      <Button
        variant="outlined" size="small"
        startIcon={<FilePlus size={14} />}
        onClick={handleNewSessionClick}
      >New</Button>

      {hasDirty && (
        <span className="text-[11px] text-amber-600 font-medium ml-1">● Unsaved</span>
      )}

      {/* ============ DIVIDER ============ */}
      <div className="w-px h-5 bg-slate-300 mx-2" />

      {/* ============ DATA ============ */}
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 select-none">Data</span>

      <Button variant="contained" size="small" onClick={handleUploadClick}>Upload</Button>
      <Button variant="outlined" size="small" onClick={() => addBlankTab()}>New Plate</Button>
      <Button variant="outlined" size="small" onClick={handleExport} disabled={!currentTab}>Export</Button>
      <Button variant="outlined" size="small" onClick={() => {
        if (!currentTab) return
        const newName = window.prompt("Rename tab", currentTab.name || "plate")
        if (newName && newName.trim()) {
          updateTabData(currentTab.id, { name: newName.trim() })
        }
      }} disabled={!currentTab}>Rename</Button>
      <Button variant="outlined" size="small" onClick={handleReset} disabled={!currentTab}>Reset</Button>

      {hasDirty && (
        <span className="text-xs text-amber-600 font-medium ml-1">● Unsaved changes</span>
      )}

      {/* ---- Save Dialog ---- */}
      <Dialog open={saveOpen} onClose={() => setSaveOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Save Session</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Session Name"
            fullWidth
            value={sessionName}
            onChange={e => setSessionName(e.target.value)}
          />
          <div className="flex gap-2 mt-4">
            <Button variant="contained" onClick={handleSaveToServer} fullWidth>
              Save to Server
            </Button>
            <Button variant="outlined" onClick={handleSaveToFile} fullWidth>
              Save to File (.fitter)
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ---- Load Dialog ---- */}
      <Dialog open={loadOpen} onClose={() => setLoadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Load Session</DialogTitle>
        <DialogContent>
          <Button variant="outlined" fullWidth onClick={handleLoadFileClick} className="mb-3">
            Load from File (.fitter)
          </Button>

          <Typography variant="subtitle2" className="mt-3 mb-2">Or load from server:</Typography>
          {serverSessions.length === 0 ? (
            <Typography color="text.secondary" fontSize={13}>No saved sessions on server</Typography>
          ) : (
            <List dense>
              {serverSessions.map(s => (
                <ListItemButton key={s.name} onClick={() => handleLoadFromServer(s.name)}>
                  <ListItemText
                    primary={s.name}
                    secondary={`${s.nTabs} tabs · ${s.savedAt?.slice(0, 16) || ""}`}
                  />
                  <ListItemSecondaryAction>
                    <IconButton edge="end" size="small" onClick={(e) => { e.stopPropagation(); handleDeleteServerSession(s.name) }}>
                      <Trash2 size={14} />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItemButton>
              ))}
            </List>
          )}
        </DialogContent>
      </Dialog>

      {/* ---- New Session Confirmation Dialog ---- */}
      <Dialog open={newSessionOpen} onClose={() => setNewSessionOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Unsaved Changes</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary" fontSize={14}>
            You have unsaved changes in the current session. What would you like to do?
          </Typography>
        </DialogContent>
        <DialogActions sx={{ flexDirection: "column", gap: 1, p: 2 }}>
          <Button
            variant="contained" fullWidth
            startIcon={<Save size={16} />}
            onClick={handleNewSessionSaveFirst}
          >
            Save current session first
          </Button>
          <Button
            variant="outlined" color="error" fullWidth
            onClick={handleNewSessionDiscard}
          >
            Discard changes & start new
          </Button>
          <Button
            variant="text" fullWidth
            onClick={() => setNewSessionOpen(false)}
          >
            Cancel
          </Button>
        </DialogActions>
      </Dialog>

      {/* Hidden file inputs */}
      <input type="file" multiple ref={fileRef} style={{ display: "none" }} onChange={handleUpload} accept=".xlsx,.xls" />
      <input type="file" ref={loadRef} style={{ display: "none" }} onChange={handleLoadFile} accept=".fitter,.json" />

    </div>
  )
}
