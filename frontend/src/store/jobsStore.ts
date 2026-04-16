import { create } from 'zustand'
import type { JobStatus } from '../types'

interface JobsState {
  statusMap: Record<string, JobStatus>
  updateStatus: (jobId: string, status: JobStatus) => void
}

export const useJobsStore = create<JobsState>((set) => ({
  statusMap: {},
  updateStatus: (jobId, status) =>
    set((state) => ({ statusMap: { ...state.statusMap, [jobId]: status } })),
}))
