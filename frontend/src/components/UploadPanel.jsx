import { useState, useRef, useCallback } from 'react'
import { Upload, Link, FileText, Loader, CheckCircle, AlertCircle } from 'lucide-react'
import { useIngest } from '../hooks/useIngest'

const STATUS_ICON = {
  idle: null,
  processing: <Loader size={14} className="spin" />,
  ready: <CheckCircle size={14} style={{ color: 'var(--teal)' }} />,
  error: <AlertCircle size={14} style={{ color: 'var(--coral)' }} />,
}

export default function UploadPanel({ onGraphUpdate }) {
  const [tab, setTab] = useState('file')
  const [url, setUrl] = useState('')
  const [text, setText] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef()

  const { status, message, uploadFile, uploadText, uploadUrl } = useIngest(() => {
    if (onGraphUpdate) onGraphUpdate()
    setUrl('')
    setText('')
  })

  const onDragOver = useCallback((e) => { e.preventDefault(); setDragging(true) }, [])
  const onDragLeave = useCallback(() => setDragging(false), [])
  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) uploadFile(file)
  }, [uploadFile])

  const onFileInput = (e) => {
    const file = e.target.files[0]
    if (file) uploadFile(file)
  }

  const isWorking = status === 'processing'

  return (
    <div style={{ padding: '12px 0' }}>
      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 12 }}>
        {['file', 'url', 'text'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              fontSize: 12,
              background: tab === t ? 'var(--purple)' : 'var(--bg3)',
              color: tab === t ? '#fff' : 'var(--muted)',
              border: '1px solid',
              borderColor: tab === t ? 'var(--purple)' : 'var(--border)',
            }}
          >
            {t === 'file' ? '📄 File' : t === 'url' ? '🔗 URL' : '✏️ Text'}
          </button>
        ))}
      </div>

      {/* File drop zone */}
      {tab === 'file' && (
        <div
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          onClick={() => !isWorking && fileRef.current.click()}
          style={{
            border: `1.5px dashed ${dragging ? 'var(--purple)' : 'var(--border)'}`,
            borderRadius: 'var(--radius)',
            padding: '24px 16px',
            textAlign: 'center',
            cursor: isWorking ? 'not-allowed' : 'pointer',
            background: dragging ? 'rgba(127,119,221,0.06)' : 'transparent',
            transition: 'all 0.15s',
          }}
        >
          <Upload size={20} style={{ color: 'var(--muted)', margin: '0 auto 8px' }} />
          <div style={{ color: 'var(--muted)', fontSize: 12 }}>
            Drop an ADR, incident report, or design doc
            <br />
            <span style={{ fontSize: 11, opacity: 0.6 }}>PDF, TXT, MD, DOCX supported</span>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.txt,.md,.docx,.doc"
            style={{ display: 'none' }}
            onChange={onFileInput}
          />
        </div>
      )}

      {/* URL */}
      {tab === 'url' && (
        <div style={{ display: 'flex', gap: 8 }}>
          <input
            value={url}
            onChange={e => setUrl(e.target.value)}
            placeholder="https://github.com/org/repo/wiki/ADR-001"
            style={{ flex: 1, padding: '8px 12px', borderRadius: 'var(--radius)' }}
            onKeyDown={e => e.key === 'Enter' && !isWorking && url && uploadUrl(url)}
          />
          <button
            onClick={() => !isWorking && url && uploadUrl(url)}
            disabled={isWorking || !url}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius)',
              background: 'var(--purple)',
              color: '#fff',
              opacity: isWorking || !url ? 0.5 : 1,
            }}
          >
            <Link size={14} />
          </button>
        </div>
      )}

      {/* Text */}
      {tab === 'text' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Paste an ADR, incident report, PR description, or decision note…"
            rows={5}
            style={{ padding: '10px 12px', borderRadius: 'var(--radius)', resize: 'vertical' }}
          />
          <button
            onClick={() => !isWorking && text && uploadText(text, 'decision note')}
            disabled={isWorking || !text}
            style={{
              padding: '8px 14px',
              borderRadius: 'var(--radius)',
              background: 'var(--purple)',
              color: '#fff',
              opacity: isWorking || !text ? 0.5 : 1,
              display: 'flex', alignItems: 'center', gap: 6, justifyContent: 'center',
            }}
          >
            <FileText size={14} /> Add to codebase memory
          </button>
        </div>
      )}

      {/* Status message */}
      {status !== 'idle' && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          marginTop: 10, fontSize: 12,
          color: status === 'error' ? 'var(--coral)' : status === 'ready' ? 'var(--teal)' : 'var(--muted)',
        }}>
          {STATUS_ICON[status]}
          {message}
        </div>
      )}

      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); }}`}</style>
    </div>
  )
}
