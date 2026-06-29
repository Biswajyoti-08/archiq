const BASE = '/api'

// ── Ingestion ─────────────────────────────────────────────────────────────────

export async function ingestText(text, label = 'user text') {
  const res = await fetch(`${BASE}/ingest/text`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, label }),
  })
  return res.json()
}

export async function ingestUrl(url) {
  const res = await fetch(`${BASE}/ingest/url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  })
  return res.json()
}

export async function ingestFile(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/ingest/file`, { method: 'POST', body: form })
  return res.json()
}

export async function pollJobStatus(jobId) {
  const res = await fetch(`${BASE}/ingest/status/${jobId}`)
  return res.json()
}

// ── Chat ──────────────────────────────────────────────────────────────────────

export async function sendChat(query, sessionId = null) {
  const res = await fetch(`${BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, session_id: sessionId }),
  })
  return res.json()
}

export async function connectTheDots() {
  const res = await fetch(`${BASE}/chat/connect-the-dots`, { method: 'POST' })
  return res.json()
}

// ── Graph ─────────────────────────────────────────────────────────────────────

export async function getGraphNodes() {
  const res = await fetch(`${BASE}/graph/nodes`)
  return res.json()
}

// ── Datasets ──────────────────────────────────────────────────────────────────

export async function listDatasets() {
  const res = await fetch(`${BASE}/datasets`)
  return res.json()
}

export async function forgetDataset(name) {
  const res = await fetch(`${BASE}/datasets/${name}`, { method: 'DELETE' })
  return res.json()
}
