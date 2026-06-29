import { useState } from 'react'
import { FileText, Loader, Download, AlertTriangle } from 'lucide-react'

const BASE = '/api'

async function generateADR(decision, context) {
  const res = await fetch(`${BASE}/adr`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ decision, context }),
  })
  return res.json()
}

export default function ADRGenerator() {
  const [decision, setDecision] = useState('')
  const [context, setContext] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  const generate = async () => {
    if (!decision.trim() || loading) return
    setLoading(true)
    setResult(null)
    setError('')
    try {
      const data = await generateADR(decision.trim(), context.trim())
      setResult(data)
    } catch (e) {
      setError('Generation failed. Is the backend running?')
    } finally {
      setLoading(false)
    }
  }

  const download = () => {
    if (!result?.adr) return
    const blob = new Blob([result.adr], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ADR-${Date.now()}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '16px 0' }}>
      <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.5 }}>
        Describe a decision you're about to make. ArchIQ will search memory for
        related past decisions, surface conflicts, and generate a structured ADR.
      </div>

      {/* Decision input */}
      <div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>Decision *</div>
        <input
          value={decision}
          onChange={e => setDecision(e.target.value)}
          placeholder="e.g. We are considering switching to MongoDB for the user service"
          style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius)', fontSize: 13 }}
        />
      </div>

      {/* Context input */}
      <div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 4 }}>Context (optional)</div>
        <textarea
          value={context}
          onChange={e => setContext(e.target.value)}
          placeholder="Why are you considering this? What problem does it solve?"
          rows={3}
          style={{ width: '100%', padding: '8px 12px', borderRadius: 'var(--radius)', fontSize: 13, resize: 'vertical' }}
        />
      </div>

      <button
        onClick={generate}
        disabled={loading || !decision.trim()}
        style={{
          padding: '10px 14px',
          borderRadius: 'var(--radius)',
          background: 'var(--purple)',
          color: '#fff',
          fontSize: 13, fontWeight: 500,
          opacity: loading || !decision.trim() ? 0.5 : 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        }}
      >
        {loading ? <Loader size={14} className="spin" /> : <FileText size={14} />}
        {loading ? 'Searching memory & generating…' : 'Generate ADR'}
      </button>

      {error && <div style={{ fontSize: 12, color: 'var(--coral)' }}>{error}</div>}

      {/* Result */}
      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {/* Stats */}
          <div style={{ display: 'flex', gap: 8 }}>
            <div style={{
              padding: '4px 10px', borderRadius: 20,
              background: 'var(--teal)22', color: 'var(--teal)',
              border: '1px solid var(--teal)44', fontSize: 11,
            }}>
              {result.related_count} related memories found
            </div>
            {result.conflict_count > 0 && (
              <div style={{
                padding: '4px 10px', borderRadius: 20,
                background: 'var(--coral)22', color: 'var(--coral)',
                border: '1px solid var(--coral)44', fontSize: 11,
                display: 'flex', alignItems: 'center', gap: 4,
              }}>
                <AlertTriangle size={10} /> {result.conflict_count} conflict{result.conflict_count !== 1 ? 's' : ''} detected
              </div>
            )}
          </div>

          {/* Conflicts warning */}
          {result.conflicts?.length > 0 && (
            <div style={{
              background: 'var(--coral)11',
              border: '1px solid var(--coral)33',
              borderLeft: '3px solid var(--coral)',
              borderRadius: 'var(--radius)',
              padding: '10px 12px',
            }}>
              <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--coral)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                ⚠️ Conflicts with past decisions
              </div>
              {result.conflicts.map((c, i) => (
                <div key={i} style={{ fontSize: 12, color: 'var(--text)', lineHeight: 1.5, marginBottom: 4 }}>
                  {c.slice(0, 200)}…
                </div>
              ))}
            </div>
          )}

          {/* ADR preview */}
          <div style={{
            background: 'var(--bg2)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius)',
            padding: '12px 14px',
            maxHeight: 300,
            overflowY: 'auto',
          }}>
            <pre style={{
              fontFamily: 'var(--mono)', fontSize: 11,
              color: 'var(--text)', lineHeight: 1.6,
              whiteSpace: 'pre-wrap', margin: 0,
            }}>
              {result.adr}
            </pre>
          </div>

          {/* Download button */}
          <button
            onClick={download}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius)',
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              color: 'var(--text)',
              fontSize: 12,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
            }}
          >
            <Download size={13} /> Download ADR.md
          </button>
        </div>
      )}

      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
