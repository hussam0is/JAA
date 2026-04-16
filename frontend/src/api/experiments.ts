import { api } from './client'
import type { Experiment, ExperimentCreate, CompareResponse } from '../types'

export const experimentsApi = {
  list: () => api.get<Experiment[]>('/experiments'),
  create: (body: ExperimentCreate) => api.post<Experiment>('/experiments', body),
  get: (id: string) => api.get<Experiment>(`/experiments/${id}`),
  update: (id: string, body: Partial<ExperimentCreate>) => api.put<Experiment>(`/experiments/${id}`, body),
  delete: (id: string) => api.delete<void>(`/experiments/${id}`),
  assignJob: (expId: string, jobId: string) => api.post<void>(`/experiments/${expId}/jobs/${jobId}`),
  removeJob: (expId: string, jobId: string) => api.delete<void>(`/experiments/${expId}/jobs/${jobId}`),
  compare: (expId: string, jobIds: string[], keys?: string[]) =>
    api.post<CompareResponse>(`/experiments/${expId}/compare`, { job_ids: jobIds, keys }),
}
