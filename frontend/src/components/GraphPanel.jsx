import { useEffect, useRef, useState, useCallback } from 'react'
import { RefreshCw, Loader, ZoomIn } from 'lucide-react'
import { getGraphNodes } from '../utils/api'

// Dynamically import react-force-graph-2d (it's heavy)
let ForceGraph2D = null

export default function GraphPanel({ highlightedNodeIds = [], refreshTrigger }) {
  const [graphData, setGraphData] = useState({ nodes: [], links: [] })
  const [loading, setLoading] = useState(true)
  const [GraphComponent, setGraphComponent] = useState(null)
  const [tooltip, setTooltip] = useState(null)
  const graphRef = useRef()

  // Load the heavy graph library once
  useEffect(() => {
    import('react-force-graph-2d').then(mod => {
      setGraphComponent(() => mod.default)
    })
  }, [])

  const loadGraph = useCallback(async () => {
    setLoading(true)
    try {
      const data = await getGraphNodes()
      // Transform edges to "links" format that react-force-graph expects
      const links = (data.edges || []).map(e => ({
        source: e.source,
        target: e.target,
        label: e.relation,
      }))
      setGraphData({ nodes: data.nodes || [], links })
    } catch (e) {
      console.error('Graph load error', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadGraph() }, [loadGraph, refreshTrigger])

  const highlightSet = new Set(highlightedNodeIds)

  const nodeColor = useCallback((node) => {
    if (highlightSet.has(node.id)) return '#EF9F27'  // amber — highlighted
    return node.color || '#7F77DD'
  }, [highlightedNodeIds])

  const nodeRelSize = useCallback((node) => {
    return highlightSet.has(node.id) ? 7 : 4
  }, [highlightedNodeIds])

  const linkColor = useCallback((link) => {
    const srcHighlighted = highlightSet.has(
      typeof link.source === 'object' ? link.source.id : link.source
    )
    const tgtHighlighted = highlightSet.has(
      typeof link.target === 'object' ? link.target.id : link.target
    )
    return (srcHighlighted && tgtHighlighted) ? '#EF9F27' : 'rgba(255,255,255,0.12)'
  }, [highlightedNodeIds])

  const handleNodeClick = useCallback((node) => {
    setTooltip({ label: node.label, type: node.type, desc: node.desc, x: 0, y: 0 })
    setTimeout(() => setTooltip(null), 3000)
  }, [])

  const isEmpty = graphData.nodes.length === 0

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', position: 'relative' }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 14px', borderBottom: '1px solid var(--border)',
      }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--muted)' }}>
          Knowledge Graph
          {graphData.nodes.length > 0 && (
            <span style={{ marginLeft: 8, opacity: 0.6 }}>
              {graphData.nodes.length}n · {graphData.links.length}e
            </span>
          )}
        </span>
        <button onClick={loadGraph} style={{ color: 'var(--muted)', padding: 4 }}>
          <RefreshCw size={13} />
        </button>
      </div>

      {/* Graph area */}
      <div style={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
        {loading && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex',
            alignItems: 'center', justifyContent: 'center', color: 'var(--muted)',
            gap: 8, fontSize: 13, zIndex: 10,
          }}>
            <Loader size={14} className="spin" /> Loading graph…
          </div>
        )}

        {!loading && isEmpty && (
          <div style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', color: 'var(--muted)',
            gap: 8, fontSize: 13, textAlign: 'center', padding: 24,
          }}>
            <ZoomIn size={24} style={{ opacity: 0.3 }} />
            <div>No graph data yet.</div>
            <div style={{ fontSize: 11 }}>Upload documents or run the seed script to populate memory.</div>
          </div>
        )}

        {!loading && !isEmpty && GraphComponent && (
          <GraphComponent
            ref={graphRef}
            graphData={graphData}
            nodeId="id"
            nodeLabel="label"
            nodeColor={nodeColor}
            nodeRelSize={nodeRelSize}
            linkColor={linkColor}
            linkWidth={1}
            linkDirectionalArrowLength={3}
            linkDirectionalArrowRelPos={1}
            backgroundColor="transparent"
            onNodeClick={handleNodeClick}
            nodeCanvasObject={(node, ctx, globalScale) => {
              const label = node.label || ''
              const isHighlighted = highlightSet.has(node.id)
              const r = isHighlighted ? 7 : 4

              // Draw node circle
              ctx.beginPath()
              ctx.arc(node.x, node.y, r, 0, 2 * Math.PI)
              ctx.fillStyle = isHighlighted ? '#EF9F27' : (node.color || '#7F77DD')
              ctx.fill()

              // Draw label only when zoomed in enough
              if (globalScale > 1.5 || isHighlighted) {
                const fontSize = 10 / globalScale
                ctx.font = `${fontSize}px Inter, sans-serif`
                ctx.textAlign = 'center'
                ctx.textBaseline = 'top'
                ctx.fillStyle = isHighlighted ? '#EF9F27' : 'rgba(255,255,255,0.7)'
                ctx.fillText(label.slice(0, 20), node.x, node.y + r + 2)
              }
            }}
          />
        )}

        {/* Node tooltip on click */}
        {tooltip && (
          <div style={{
            position: 'absolute', bottom: 16, left: 16,
            background: 'var(--bg2)', border: '1px solid var(--border)',
            borderRadius: 8, padding: '10px 14px', maxWidth: 240, zIndex: 20,
          }}>
            <div style={{ fontWeight: 500, fontSize: 13, marginBottom: 4 }}>{tooltip.label}</div>
            <div style={{ fontSize: 11, color: 'var(--purple)', marginBottom: 4 }}>{tooltip.type}</div>
            {tooltip.desc && <div style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.4 }}>{tooltip.desc}</div>}
          </div>
        )}
      </div>

      {/* Legend */}
      <div style={{
        padding: '8px 14px', borderTop: '1px solid var(--border)',
        display: 'flex', gap: 12, flexWrap: 'wrap',
      }}>
        {[
          { color: '#7F77DD', label: 'entity' },
          { color: '#1D9E75', label: 'summary' },
          { color: '#EF9F27', label: 'highlighted' },
          { color: '#888780', label: 'chunk' },
        ].map(({ color, label }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--muted)' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: color }} />
            {label}
          </div>
        ))}
      </div>

      <style>{`.spin { animation: spin 1s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  )
}
