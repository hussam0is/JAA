import { api } from './client'
import type { FrameworkTemplate } from '../types'

export const frameworksApi = {
  list: () => api.get<FrameworkTemplate[]>('/frameworks'),
  get: (id: string) => api.get<FrameworkTemplate>(`/frameworks/${id}`),
}
