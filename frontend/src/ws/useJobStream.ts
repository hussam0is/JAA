import { useEffect, useCallback } from 'react'
import { useJobsStore } from '../store/jobsStore'
import { useMetricsStore } from '../store/metricsStore'
import type { WsEnvelope } from '../types'

let socket: WebSocket | null = null
let clientId: string | null = null
const subscribers = new Set<string>()
const messageHandlers = new Set<(env: WsEnvelope) => void>()

function getClientId(): string {
  if (!clientId) {
    clientId = crypto.randomUUID()
  }
  return clientId
}

function getOrCreateSocket(): WebSocket {
  if (socket && socket.readyState === WebSocket.OPEN) return socket

  const id = getClientId()
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
  const ws = new WebSocket(`${protocol}://${window.location.host}/ws/${id}`)

  ws.onmessage = (event) => {
    try {
      const envelope = JSON.parse(event.data) as WsEnvelope
      messageHandlers.forEach((h) => h(envelope))
    } catch {
      // ignore parse errors
    }
  }

  ws.onopen = () => {
    // Re-subscribe to any active subscriptions
    subscribers.forEach((jobId) => {
      ws.send(JSON.stringify({ type: 'subscribe', job_id: jobId }))
    })
  }

  ws.onclose = () => {
    socket = null
    // Reconnect after 2s
    setTimeout(() => {
      if (subscribers.size > 0) {
        socket = getOrCreateSocket()
      }
    }, 2000)
  }

  socket = ws
  return ws
}

/** Subscribe to live streams for one or more jobs. */
export function useJobStream(jobIds: string[]) {
  const updateJobStatus = useJobsStore((s) => s.updateStatus)
  const appendMetric = useMetricsStore((s) => s.appendMetric)
  const appendLog = useMetricsStore((s) => s.appendLog)

  const handler = useCallback(
    (env: WsEnvelope) => {
      if (env.type === 'status' && jobIds.includes(env.job_id)) {
        updateJobStatus(env.job_id, env.payload.status)
      } else if (env.type === 'metrics' && jobIds.includes(env.job_id)) {
        const p = env.payload as Record<string, unknown>
        const step = typeof p.step === 'number' ? p.step : null
        const wall_time = typeof p.wall_time === 'number' ? p.wall_time : null
        Object.entries(p).forEach(([key, val]) => {
          if (key === 'step' || key === 'wall_time' || key === 'epoch') return
          if (typeof val === 'number') {
            appendMetric(env.job_id, key, { step, value: val, wall_time })
          }
        })
      } else if (env.type === 'log' && jobIds.includes(env.job_id)) {
        appendLog(env.job_id, env.payload)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [jobIds.join(',')]
  )

  useEffect(() => {
    if (jobIds.length === 0) return

    const ws = getOrCreateSocket()
    messageHandlers.add(handler)

    jobIds.forEach((id) => {
      if (!subscribers.has(id)) {
        subscribers.add(id)
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'subscribe', job_id: id }))
        }
      }
    })

    return () => {
      messageHandlers.delete(handler)
      jobIds.forEach((id) => {
        subscribers.delete(id)
        if (socket?.readyState === WebSocket.OPEN) {
          socket.send(JSON.stringify({ type: 'unsubscribe', job_id: id }))
        }
      })
    }
  }, [jobIds.join(','), handler]) // eslint-disable-line react-hooks/exhaustive-deps
}
