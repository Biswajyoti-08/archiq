import { useState, useRef, useEffect } from 'react'
import { Send, Loader, GitBranch, Zap, ChevronDown, ChevronUp } from 'lucide-react'
import { sendChat, connectTheDots } from '../utils/api'

const SUGGESTIONS = [
  "Why did we choose PostgreSQL over MongoDB?",
  "What should I know before touching the auth system?",
  "Why did the microservices approach fail?",
  "What decisions are irreversible and why?",
]

const METHOD_BADGE = {
  graph:  { label: 'graph memory',  color: 'var(--purple)' },
  chunks: { label: 'vector search', color: 'var(--teal)' },
  rag:    { label: 'text search',   color: 'var(--teal)' },
  none:   { label: 'no match',      color: 'var(--muted)' },
}

function Message({ msg, onHighlight }) {
  const [showSources, setShowSources] = useState(false)
  const badge = METHOD_BADGE[msg.retrieval_method] || METHOD_BADGE.none

  if (msg.role === 'user') {
    return (
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
        <div style={{
          background: 'var(--purple)',
          color: '#fff',
          padding: '10px 14px',
          borderRadius: '14px 14px 4px 14px',
          maxWidth: '75%',
          fontSize: 14,
          lineHeight: 1.5,
        }}>
          {msg.text}
        </div>
      </div>
    )
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{
        background: 'var(--bg2)',
        border: '1px solid var(--border)',
        padding: '12px 14px',
        borderRadius: '4px 14px 14px 14px',
        maxWidth: '85%',
        fontSize: 14,
        lineHeight: 1.6,
      }}>
        {msg.loading
          ? <span style={{ color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Loader size={12} className="spin" /> Thinking…
            </span>
          : msg.text
        }
      </div>

      {!msg.loading && (
        <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{
            fontSize: 11, padding: '2px 8px', borderRadius: 20,
            background: badge.color + '22', color: badge.color,
            border: `1px solid ${badge.color}44`,
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <GitBranch size={10} /> {badge.label}
          </span>

          {msg.used_node_ids?.length > 0 && (
            <button
              onClick={() => onHighlight(msg.used_node_ids)}
              style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 20,
                background: 'var(--amber)22', color: 'var(--amber)',
                border: '1px solid var(--amber)44',
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              <Zap size={10} /> show in graph
            </button>
          )}

          {msg.sources?.length > 0 && (
            <button
              onClick={() => setShowSources(s => !s)}
              style={{
                fontSize: 11, padding: '2px 8px', borderRadius: 20,
                background: 'var(--bg3)', color: 'var(--muted)',
                border: '1px solid var(--border)',
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              {showSources ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
              {msg.sources.length} source{msg.sources.length !== 1 ? 's' : ''}
            </button>
          )}
        </div>
      )}

      {showSources && msg.sources?.length > 0 && (
        <div style={{ marginTop: 8, maxWidth: '85%', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {msg.sources.map((s, i) => (
            <div key={i} style={{
              background: 'var(--bg3)',
              border: '1px solid var(--border)',
              borderRadius: 8, padding: '8px 12px',
              fontSize: 12, color: 'var(--muted)', lineHeight: 1.5,
            }}>
              {s.text}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ChatPanel({ sessionId, setSessionId, onHighlightNodes }) {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef()

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (query) => {
    if (!query.trim() || loading) return
    setInput('')
    setLoading(true)

    const userMsg = { role: 'user', text: query, id: Date.now() }
    const pendingMsg = { role: 'assistant', text: '', loading: true, id: Date.now() + 1 }
    setMessages(prev => [...prev, userMsg, pendingMsg])

    try {
      const data = await sendChat(query, sessionId)
      if (!sessionId) setSessionId(data.session_id)

      setMessages(prev => prev.map(m =>
        m.id === pendingMsg.id
          ? {
              ...m,
              loading: false,
              text: data.answer,
              retrieval_method: data.retrieval_method,
              sources: data.sources,
              used_node_ids: data.used_node_ids,
            }
          : m
      ))
    } catch (err) {
      setMessages(prev => prev.map(m =>
        m.id === pendingMsg.id
          ? { ...m, loading: false, text: 'Error connecting to ArchIQ. Is the backend running?' }
          : m
      ))
    } finally {
      setLoading(false)
    }
  }

  const handleDots = async () => {
    if (loading) return
    setLoading(true)
    const userMsg = { role: 'user', text: '🔗 Find cross-cutting patterns in our codebase decisions', id: Date.now() - 1 }
    const pendingMsg = { role: 'assistant', text: '', loading: true, id: Date.now() }
    setMessages(prev => [...prev, userMsg, pendingMsg])

    try {
      const data = await connectTheDots()
      setMessages(prev => prev.map(m =>
        m.id === pendingMsg.id
          ? {
              ...m, loading: false,
              text: data.answer,
              retrieval_method: 'graph',
              sources: data.sources,
              used_node_ids: data.used_node_ids,
            }
          : m
      ))
    } catch {
      setMessages(prev => prev.map(m =>
        m.id === pendingMsg.id
          ? { ...m, loading: false, text: 'Error running graph analysis.' }
          : m
      ))
    } finally {
      setLoading(false)
    }
  }

  const isEmpty = messages.length === 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
        {isEmpty && (
          <div style={{ paddingTop: 40, textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🏗️</div>
            <div style={{ fontSize: 18, fontWeight: 500, marginBottom: 6 }}>ArchIQ</div>
            <div style={{ color: 'var(--muted)', fontSize: 13, marginBottom: 32 }}>
              The codebase that never forgets why.
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
              {SUGGESTIONS.map((s, i) => (
                <button
                  key={i}
                  onClick={() => send(s)}
                  style={{
                    padding: '8px 16px',
                    background: 'var(--bg2)',
                    border: '1px solid var(--border)',
                    borderRadius: 20,
                    color: 'var(--text)',
                    fontSize: 13,
                    maxWidth: 420,
                    textAlign: 'center',
                    lineHeight: 1.4,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(msg => (
          <Message key={msg.id} msg={msg} onHighlight={onHighlightNodes} />
        ))}
        <div ref={bottomRef} />
      </div>

      <div style={{
        padding: '12px 16px',
        borderTop: '1px solid var(--border)',
        display: 'flex', gap: 8, alignItems: 'flex-end',
      }}>
        <button
          onClick={handleDots}
          disabled={loading}
          title="Find cross-cutting patterns in codebase decisions"
          style={{
            padding: '10px 12px',
            borderRadius: 'var(--radius)',
            background: 'var(--bg3)',
            border: '1px solid var(--border)',
            color: 'var(--amber)',
            flexShrink: 0,
            opacity: loading ? 0.4 : 1,
          }}
        >
          🔗
        </button>

        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              send(input)
            }
          }}
          placeholder="Ask anything about your codebase decisions…"
          rows={1}
          style={{
            flex: 1,
            padding: '10px 14px',
            borderRadius: 'var(--radius)',
            resize: 'none',
            maxHeight: 120,
            lineHeight: 1.5,
          }}
        />

        <button
          onClick={() => send(input)}
          disabled={!input.trim() || loading}
          style={{
            padding: '10px 14px',
            borderRadius: 'var(--radius)',
            background: 'var(--purple)',
            color: '#fff',
            flexShrink: 0,
            opacity: !input.trim() || loading ? 0.4 : 1,
          }}
        >
          {loading ? <Loader size={16} className="spin" /> : <Send size={16} />}
        </button>
      </div>

      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
