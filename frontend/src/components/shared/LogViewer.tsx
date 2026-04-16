import { useEffect, useRef } from 'react'
import { useMetricsStore } from '../../store/metricsStore'
import type { LogLine } from '../../types'

interface Props {
  jobId: string
  historicalLogs?: LogLine[]
}

export function LogViewer({ jobId, historicalLogs = [] }: Props) {
  const liveLogs = useMetricsStore((s) => s.logs[jobId] ?? [])
  const bottomRef = useRef<HTMLDivElement>(null)

  // Combine historical + live (deduplicate by seq)
  const seenSeqs = new Set(liveLogs.map((l) => l.seq))
  const all = [
    ...historicalLogs.filter((l) => !seenSeqs.has(l.seq)).map((l) => ({ seq: l.seq, text: l.text })),
    ...liveLogs.map((l) => ({ seq: l.seq, text: l.text })),
  ].sort((a, b) => a.seq - b.seq)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [all.length])

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl overflow-hidden">
      <div className="h-96 overflow-y-auto p-4 font-mono text-xs text-gray-300 space-y-0.5">
        {all.length === 0 && (
          <span className="text-gray-600">No output yet…</span>
        )}
        {all.map((line) => (
          <div key={line.seq} className="whitespace-pre-wrap break-all leading-5">
            <span className="text-gray-600 select-none mr-2">{String(line.seq).padStart(4, '0')}</span>
            {line.text}
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
    </div>
  )
}
