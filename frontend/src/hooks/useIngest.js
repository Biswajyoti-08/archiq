import { useState, useCallback, useRef, useEffect } from 'react'
import { ingestFile, ingestText, ingestUrl, pollJobStatus } from '../utils/api'

const POLL_INTERVAL = 2500   // ms between polls
const POLL_TIMEOUT  = 300000 // 5 minutes max — cognify can be slow on large docs

export function useIngest(onComplete) {
  const [status,  setStatus]  = useState('idle')
  const [message, setMessage] = useState('')
  const intervalRef  = useRef(null)
  const startTimeRef = useRef(null)

  // Clear interval on unmount — prevents setState on unmounted component
  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current) }, [])

  const _stopPolling = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
  }

  const startPolling = useCallback((id) => {
    _stopPolling()
    startTimeRef.current = Date.now()

    intervalRef.current = setInterval(async () => {
      // Hard timeout — cognify can hang (known upstream issue #2717)
      if (Date.now() - startTimeRef.current > POLL_TIMEOUT) {
        _stopPolling()
        setStatus('error')
        setMessage('Timed out waiting for graph to build. Try a smaller document.')
        return
      }

      try {
        const job = await pollJobStatus(id)

        // Update the progress message with elapsed time so user knows it's working
        const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000)
        const base = job.message || 'Building knowledge graph…'
        setMessage(elapsed > 10 ? `${base} (${elapsed}s)` : base)

        if (job.status === 'ready') {
          _stopPolling()
          setStatus('ready')
          setMessage(job.message || 'Done!')
          if (onComplete) onComplete(job)
          setTimeout(() => { setStatus('idle'); setMessage('') }, 4000)
        } else if (job.status === 'error') {
          _stopPolling()
          setStatus('error')
          setMessage(job.message || 'Ingestion failed.')
        }
      } catch {
        _stopPolling()
        setStatus('error')
        setMessage('Network error while checking job status.')
      }
    }, POLL_INTERVAL)
  }, [onComplete])

  const uploadFile = useCallback(async (file) => {
    setStatus('processing')
    setMessage(`Uploading ${file.name}…`)
    try {
      const { job_id } = await ingestFile(file)
      setMessage('Building knowledge graph… (30–90s for PDFs)')
      startPolling(job_id)
    } catch {
      setStatus('error')
      setMessage('Upload failed. Is the backend running?')
    }
  }, [startPolling])

  const uploadText = useCallback(async (text, label) => {
    setStatus('processing')
    setMessage('Processing text…')
    try {
      const { job_id } = await ingestText(text, label)
      startPolling(job_id)
    } catch {
      setStatus('error')
      setMessage('Upload failed.')
    }
  }, [startPolling])

  const uploadUrl = useCallback(async (url) => {
    setStatus('processing')
    setMessage(`Fetching ${url}…`)
    try {
      const { job_id } = await ingestUrl(url)
      startPolling(job_id)
    } catch {
      setStatus('error')
      setMessage('Upload failed.')
    }
  }, [startPolling])

  return { status, message, uploadFile, uploadText, uploadUrl }
}
