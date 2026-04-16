import { api } from './client'
import type { Job, JobCreate, JobListItem, LogLine, MetricPoint } from '../types'

export const jobsApi = {
  list: (params?: Record<string, string>) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : ''
    return api.get<JobListItem[]>(`/jobs${qs}`)
  },
  create: (body: JobCreate) => api.post<Job>('/jobs', body),
  get: (id: string) => api.get<Job>(`/jobs/${id}`),
  update: (id: string, body: Partial<JobCreate>) => api.put<Job>(`/jobs/${id}`, body),
  delete: (id: string) => api.delete<void>(`/jobs/${id}`),
  cancel: (id: string) => api.post<{ success: boolean }>(`/jobs/${id}/cancel`),
  resubmit: (id: string) => api.post<Job>(`/jobs/${id}/resubmit`),
  getLogs: (id: string, params?: { offset?: number; limit?: number; after_seq?: number }) => {
    const qs = params ? '?' + new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString() : ''
    return api.get<LogLine[]>(`/jobs/${id}/logs${qs}`)
  },
  getMetrics: (id: string, params?: { key?: string; step_min?: number; step_max?: number }) => {
    const qs = params ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])).toString() : ''
    return api.get<MetricPoint[]>(`/jobs/${id}/metrics${qs}`)
  },
  getMetricKeys: (id: string) => api.get<string[]>(`/jobs/${id}/metrics/keys`),
}
