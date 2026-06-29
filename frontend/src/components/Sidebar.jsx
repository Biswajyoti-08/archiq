import { useState, useEffect } from 'react'
import { Brain, Trash2, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react'
import UploadPanel from './UploadPanel'
import { listDatasets, forgetDataset } from '../utils/api'

export default function Sidebar({ onGraphUpdate }) {
  const [datasets, setDatasets] = useState([])
  const [uploadOpen, setUploadOpen] = useState(true)
  const [memoryOpen, setMemoryOpen] = useState(true)

  const loadDatasets = async () => {
    try {
      const data = await listDatasets()
      setDatasets(data.datasets || [])
    } catch (e) {
      console.error('Failed to load datasets', e)
    }
  }

  useEffect(() => { loadDatasets() }, [])

  const handleForget = async (name) => {
    if (!confirm(`Forget everything in "${name}"? This cannot be undone.`)) return
    await forgetDataset(name)
    loadDatasets()
    if (onGraphUpdate) onGraphUpdate()
  }

  const handleGraphUpdate = () => {
    loadDatasets()
    if (onGraphUpdate) onGraphUpdate()
  }

  return (
    <div style={{
      width: 260,
      borderRight: '1px solid var(--border)',
      background: 'var(--bg)',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto',
      flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{
        padding: '16px 16px 12px',
        borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 20 }}>🏗️</span>
        <div>
          <div style={{ fontWeight: 600, fontSize: 15 }}>ArchIQ</div>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>Codebase Memory</div>
        </div>
      </div>

      {/* Upload section */}
      <div style={{ borderBottom: '1px solid var(--border)' }}>
        <button
          onClick={() => setUploadOpen(o => !o)}
          style={{
            width: '100%', padding: '10px 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            color: 'var(--text)', fontSize: 12, fontWeight: 500,
          }}
        >
          <span>📝 Add to Codebase Memory</span>
          {uploadOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
        </button>
        {uploadOpen && (
          <div style={{ padding: '0 16px 12px' }}>
            <UploadPanel onGraphUpdate={handleGraphUpdate} />
          </div>
        )}
      </div>

      {/* Memory / datasets section */}
      <div style={{ flex: 1 }}>
        <button
          onClick={() => setMemoryOpen(o => !o)}
          style={{
            width: '100%', padding: '10px 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            color: 'var(--text)', fontSize: 12, fontWeight: 500,
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Brain size={13} /> Codebase Memory
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={(e) => { e.stopPropagation(); loadDatasets() }}
              style={{ color: 'var(--muted)', padding: 2 }}
            >
              <RefreshCw size={11} />
            </button>
            {memoryOpen ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </div>
        </button>

        {memoryOpen && (
          <div style={{ padding: '0 12px 12px' }}>
            {datasets.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--muted)', padding: '6px 4px', lineHeight: 1.5 }}>
                No codebase memory yet. Add ADRs, incidents, or decisions to get started.
              </div>
            ) : (
              datasets.map(ds => (
                <div
                  key={ds.name}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '6px 8px', borderRadius: 6,
                    background: 'var(--bg2)', marginBottom: 4,
                    border: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 500 }}>{ds.name}</div>
                  </div>
                  <button
                    onClick={() => handleForget(ds.name)}
                    title={`Forget "${ds.name}"`}
                    style={{ color: 'var(--muted)', padding: 4 }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        padding: '10px 16px',
        borderTop: '1px solid var(--border)',
        fontSize: 11, color: 'var(--muted)',
      }}>
        Powered by{' '}
        <a
          href="https://github.com/topoteretes/cognee"
          target="_blank"
          rel="noreferrer"
          style={{ color: 'var(--purple)', textDecoration: 'none' }}
        >
          Cognee
        </a>
      </div>
    </div>
  )
}
