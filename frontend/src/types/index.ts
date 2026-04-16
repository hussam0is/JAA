export interface Machine {
  id: string
  name: string
  hostname: string
  ssh_port: number
  ssh_user: string
  ssh_key_path: string | null
  working_dir: string
  status: 'unknown' | 'online' | 'offline'
  last_seen_at: string | null
  created_at: string
}

export interface MachineCreate {
  name: string
  hostname: string
  ssh_port?: number
  ssh_user: string
  ssh_key_path?: string
  working_dir?: string
}

export interface ConnectivityResult {
  success: boolean
  latency_ms: number | null
  ssh_banner: string | null
  error: string | null
}

export interface Experiment {
  id: string
  name: string
  description: string | null
  tags: string[] | null
  created_at: string
  updated_at: string
  job_count: number
}

export interface ExperimentCreate {
  name: string
  description?: string
  tags?: string[]
}

export type JobStatus = 'pending' | 'queued' | 'running' | 'completed' | 'failed' | 'cancelled'
export type JobType = 'training' | 'evaluation'
export type MetricsSource = 'stdout' | 'tensorboard' | 'both'

export interface Job {
  id: string
  experiment_id: string | null
  machine_id: string
  name: string
  job_type: JobType
  framework: string
  command: string
  config_json: string | null
  config_file_remote: string | null
  metrics_source: MetricsSource
  tb_logdir: string | null
  status: JobStatus
  exit_code: number | null
  pid: number | null
  started_at: string | null
  finished_at: string | null
  created_at: string
  tags: string[] | null
  notes: string | null
}

export interface JobListItem {
  id: string
  name: string
  job_type: JobType
  framework: string
  status: JobStatus
  machine_id: string
  experiment_id: string | null
  created_at: string
  started_at: string | null
  finished_at: string | null
}

export interface JobCreate {
  name: string
  machine_id: string
  experiment_id?: string
  job_type?: JobType
  framework?: string
  command: string
  config_json?: string
  config_file_remote?: string
  metrics_source?: MetricsSource
  tb_logdir?: string
  tags?: string[]
  notes?: string
}

export interface MetricPoint {
  step: number | null
  epoch: number | null
  wall_time: number | null
  key: string
  value: number
}

export interface MetricSeries {
  key: string
  job_id: string
  points: Array<{ step: number | null; value: number; wall_time: number | null }>
}

export interface CompareResponse {
  keys: string[]
  series: MetricSeries[]
}

export interface LogLine {
  id: number
  job_id: string
  seq: number
  wall_time: number | null
  text: string
  is_metrics: boolean
}

export interface FrameworkTemplate {
  id: string
  display_name: string
  job_type: JobType
  description: string
  default_command: string
  config_schema: object
}

// WebSocket message types
export type WsEnvelope =
  | { type: 'metrics'; job_id: string; payload: Record<string, unknown> }
  | { type: 'log'; job_id: string; payload: { seq: number; text: string; wall_time: number } }
  | { type: 'status'; job_id: string; payload: { status: JobStatus; exit_code?: number; error?: string } }
  | { type: 'pong' }
  | { type: 'error'; job_id?: string; payload: { message: string } }
