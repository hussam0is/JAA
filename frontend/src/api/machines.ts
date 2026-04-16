import { api } from './client'
import type { Machine, MachineCreate, ConnectivityResult } from '../types'

export const machinesApi = {
  list: () => api.get<Machine[]>('/machines'),
  create: (body: MachineCreate) => api.post<Machine>('/machines', body),
  get: (id: string) => api.get<Machine>(`/machines/${id}`),
  update: (id: string, body: Partial<MachineCreate>) => api.put<Machine>(`/machines/${id}`, body),
  delete: (id: string) => api.delete<void>(`/machines/${id}`),
  test: (id: string) => api.post<ConnectivityResult>(`/machines/${id}/test`),
}
