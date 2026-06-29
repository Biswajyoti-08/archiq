import { useState } from 'react'
import { AlertTriangle, Loader, Shield } from 'lucide-react'

const BASE = '/api'

async function scanDanger(component) {
  const res = await fetch(`${BASE}/danger`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ component }),
  })
  return res.json()
}

export default function DangerZone({ onHighlightNodes }) {
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const scan = async () => {
    if (!input.trim() || loading) return
    setLoading(true)
    setResult(null)
    setError('')
    try {
      const data = await scanDanger(input.trim())
      setResult(data)
      if (data.used_node_ids?.length > 0 && onHighlightNodes) {
        onHighlightNodes(data.used_node_ids)
      }
    } catch (e) {
      setError('Scan failed. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 0' }}>
      <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
        Enter a file, component, or system name. ArchIQ will surface every incident,
        warning, and red flag from codebase memory.
      </div>

      {/* Input */}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && scan()}
          placeholder="e.g. auth.py, notification_service, JWT"
          style={{
            flex: 1, padding: '8px 12px',
            borderRadius: 'var(--radius)',
            fontFamily: 'var(--mono)', fontSize: 12,
          }}
        />
        <button
          onClick={scan}
          disabled={loading || !input.trim()}
          style={{
            padding: '8px 14px',
            borderRadius: 'var(--radius)',
            background: '#E24B4A',
            color: '#fff',
            fontSize: 12, fontWeight: 500,
            opacity: loading || !input.trim() ? 0.5 : 1,
            display: 'flex', alignItems: 'center', gap: 6,
          }}
        >
          {loading
            ? <Loader size={13} className="spin" />
            : <AlertTriangle size={13} />
          }
          Scan
        </button>
      </div>

      {/* Quick examples */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['auth.py', 'notification_service', 'JWT tokens', 'MongoDB', 'microservices'].map(ex => (
          <button
            key={ex}
            onClick={() => { setInput(ex); }}
            style={{
              padding: '2px 8px', borderRadius: 4,
              background: 'var(--bg3)', color: 'var(--muted)',
              border: '1px solid var(--border)', fontSize: 11,
              fontFamily: 'var(--mono)',
            }}
          >
            {ex}
          </button>
        ))}
      </div>

      {error && (
        <div style={{ fontSize: 12, color: 'var(--coral)' }}>{error}</div>
      )}

      {/* Result */}
      {result && (
        <div style={{
          border: `1px solid ${result.color}44`,
          borderLeft: `3px solid ${result.color}`,
          borderRadius: 'var(--radius)',
          padding: '12px 14px',
          background: `${result.color}08`,
        }}>
          {/* Score header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ fontWeight: 600, fontSize: 14, color: result.color }}>
              {result.label}
            </div>
            <div style={{
              fontFamily: 'var(--mono)', fontSize: 20, fontWeight: 700,
              color: result.color,
            }}>
              {result.score}<span style={{ fontSize: 12, opacity: 0.7 }}>/100</span>
            </div>
          </div>

          {/* Score bar */}
          <div style={{
            height: 4, borderRadius: 2, background: 'var(--border)',
            marginBottom: 12, overflow: 'hidden',
          }}>
            <div style={{
              height: '100%', width: `${result.score}%`,
              background: result.color, borderRadius: 2,
              transition: 'width 0.6s ease',
            }} />
          </div>

          {/* Component name */}
          <div style={{
            fontFamily: 'var(--mono)', fontSize: 12,
            color: 'var(--muted)', marginBottom: 10,
          }}>
            Scanning: <span style={{ color: 'var(--text)' }}>{result.component}</span>
          </div>

          {/* Findings */}
          {result.findings?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Findings from memory
              </div>
              {result.findings.map((f, i) => (
                <div key={i} style={{
                  background: 'var(--bg2)',
                  border: '1px solid var(--border)',
                  borderRadius: 6, padding: '8px 10px',
                  fontSize: 12, color: 'var(--text)', lineHeight: 1.5,
                }}>
                  {f.slice(0, 200)}{f.length > 200 ? '…' : ''}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Shield size={13} /> No historical issues found for this component.
            </div>
          )}
        </div>
      )}

      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
