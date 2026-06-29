import { useState, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import ChatPanel from './components/ChatPanel'
import GraphPanel from './components/GraphPanel'
import DangerZone from './components/DangerZone'
import ADRGenerator from './components/ADRGenerator'

const TABS = [
  { id: 'chat',    label: '💬 Ask ArchIQ' },
  { id: 'danger',  label: '⛔ Danger Zone' },
  { id: 'adr',     label: '📄 ADR Generator' },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('chat')
  const [sessionId, setSessionId] = useState(null)
  const [highlightedNodeIds, setHighlightedNodeIds] = useState([])
  const [graphRefresh, setGraphRefresh] = useState(0)
  const [graphOpen, setGraphOpen] = useState(true)

  const triggerGraphRefresh = useCallback(() => {
    setGraphRefresh(n => n + 1)
  }, [])

  const handleHighlightNodes = useCallback((nodeIds) => {
    setHighlightedNodeIds(nodeIds)
    setTimeout(() => setHighlightedNodeIds([]), 8000)
  }, [])

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      {/* Left sidebar */}
      <Sidebar onGraphUpdate={triggerGraphRefresh} />

      {/* Center — tabs + content */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {/* Tab bar */}
        <div style={{
          display: 'flex', gap: 2, padding: '8px 12px',
          borderBottom: '1px solid var(--border)',
          background: 'var(--bg)',
          flexShrink: 0,
        }}>
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '6px 14px',
                borderRadius: 8,
                fontSize: 12, fontWeight: 500,
                background: activeTab === tab.id ? 'var(--purple)' : 'transparent',
                color: activeTab === tab.id ? '#fff' : 'var(--muted)',
                border: activeTab === tab.id ? '1px solid var(--purple)' : '1px solid transparent',
                transition: 'all 0.15s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Chat tab */}
          <div style={{ display: activeTab === 'chat' ? 'flex' : 'none', flexDirection: 'column', height: '100%' }}>
            <ChatPanel
              sessionId={sessionId}
              setSessionId={setSessionId}
              onHighlightNodes={handleHighlightNodes}
            />
          </div>

          {/* Danger Zone tab */}
          <div style={{ display: activeTab === 'danger' ? 'block' : 'none', height: '100%', overflowY: 'auto', padding: '0 20px' }}>
            <DangerZone onHighlightNodes={handleHighlightNodes} />
          </div>

          {/* ADR Generator tab */}
          <div style={{ display: activeTab === 'adr' ? 'block' : 'none', height: '100%', overflowY: 'auto', padding: '0 20px' }}>
            <ADRGenerator />
          </div>
        </div>
      </div>

      {/* Right — graph panel */}
      <div style={{
        width: graphOpen ? 380 : 0,
        minWidth: graphOpen ? 380 : 0,
        borderLeft: graphOpen ? '1px solid var(--border)' : 'none',
        background: 'var(--bg)',
        transition: 'width 0.2s, min-width 0.2s',
        overflow: 'hidden',
        position: 'relative',
      }}>
        {graphOpen && (
          <GraphPanel
            highlightedNodeIds={highlightedNodeIds}
            refreshTrigger={graphRefresh}
          />
        )}
      </div>

      {/* Toggle graph button */}
      <button
        onClick={() => setGraphOpen(o => !o)}
        title={graphOpen ? 'Hide graph' : 'Show knowledge graph'}
        style={{
          position: 'fixed',
          right: graphOpen ? 392 : 12,
          bottom: 72,
          zIndex: 100,
          background: 'var(--bg2)',
          border: '1px solid var(--border)',
          borderRadius: '50%',
          width: 32, height: 32,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: 'var(--purple)',
          fontSize: 14,
          transition: 'right 0.2s',
          cursor: 'pointer',
        }}
      >
        {graphOpen ? '⊡' : '⊞'}
      </button>
    </div>
  )
}
