import { create } from 'zustand'

export interface LiveMetricPoint {
  step: number | null
  value: number
  wall_time: number | null
}

export interface LiveLogLine {
  seq: number
  text: string
  wall_time: number
}

interface MetricsState {
  // job_id → key → points[]
  metrics: Record<string, Record<string, LiveMetricPoint[]>>
  // job_id → log lines
  logs: Record<string, LiveLogLine[]>
  appendMetric: (jobId: string, key: string, point: LiveMetricPoint) => void
  appendLog: (jobId: string, line: LiveLogLine) => void
  setMetrics: (jobId: string, key: string, points: LiveMetricPoint[]) => void
  clearJob: (jobId: string) => void
}

export const useMetricsStore = create<MetricsState>((set) => ({
  metrics: {},
  logs: {},

  appendMetric: (jobId, key, point) =>
    set((state) => {
      const jobMetrics = state.metrics[jobId] ?? {}
      const existing = jobMetrics[key] ?? []
      return {
        metrics: {
          ...state.metrics,
          [jobId]: { ...jobMetrics, [key]: [...existing, point] },
        },
      }
    }),

  appendLog: (jobId, line) =>
    set((state) => {
      const existing = state.logs[jobId] ?? []
      return { logs: { ...state.logs, [jobId]: [...existing, line] } }
    }),

  setMetrics: (jobId, key, points) =>
    set((state) => ({
      metrics: {
        ...state.metrics,
        [jobId]: { ...(state.metrics[jobId] ?? {}), [key]: points },
      },
    })),

  clearJob: (jobId) =>
    set((state) => {
      const { [jobId]: _m, ...metrics } = state.metrics
      const { [jobId]: _l, ...logs } = state.logs
      return { metrics, logs }
    }),
}))
