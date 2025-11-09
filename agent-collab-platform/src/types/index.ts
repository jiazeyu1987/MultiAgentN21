export interface Project {
  id: string
  user_id: string
  title: string
  description: string | null
  status: string
  created_at: string
  updated_at: string
}

export interface ProjectFile {
  id: string
  project_id: string
  file_name: string
  file_url: string
  file_type: string | null
  file_size: number | null
  uploaded_at: string
}

export interface TaskVersion {
  id: string
  project_id: string
  version_number: number
  content: TaskContent
  created_by: string
  created_at: string
  status: string
}

export interface TaskContent {
  tasks: Task[]
  summary?: string
  total_estimated_days?: number
  manager_evaluation?: {
    approved: boolean
    feedback: string
    overall_score: number
    improvements_noted?: string
    strict_feedback?: string
    execution_recommendations?: string[]
  }
  supervisor_evaluations?: {
    [supervisor: string]: {
      approved: boolean
      feedback: string
      overall_score: number
      improvements_noted?: string
      strict_feedback?: string
      implementation_feedback?: string
    }
  }
  iteration_info?: {
    iteration_number: number
    previous_feedback?: string
  }
}

export interface Task {
  id: string
  title: string
  description: string
  priority: 'high' | 'medium' | 'low'
  estimated_days: number
  dependencies?: string[]
  status?: 'pending' | 'in-progress' | 'completed'
  
  // 版本2+字段
  deliverables?: string[]
  technical_details?: any
  acceptance_criteria?: string[]
  resource_requirements?: any
  personnel_allocation?: any
  
  // 版本3+字段
  detailed_work?: string[]
  specific_deliverables?: any
  risk_assessment?: {
    risks: string[]
    mitigation: string[]
  }
  
  // 版本4+字段
  daily_schedule?: {
    [day: string]: {
      morning: string[]
      afternoon: string[]
    }
  }
  
  // 其他字段
  [key: string]: any
}

export interface FeedbackRecord {
  id: string
  task_version_id: string
  feedback_type: 'approval' | 'revision' | 'rejection'
  content: string
  created_at: string
}

export interface CollaborationSession {
  id: string
  project_id: string
  current_step: 'idle' | 'analyzing' | 'evaluating' | 'iterating' | 'completed' | 'error'
  status: string
  current_version: number
  created_at: string
  updated_at: string
}

export type Supervisor = 'product_manager' | 'project_manager' | 'finance_manager' | 'sales_manager' | 'marketing_manager' | 'tech_manager' | 'legal_manager' | 'compliance_manager'

export interface ChatMessage {
  id: string
  role: 'specialist' | Supervisor
  supervisor?: Supervisor  // 当role是监督者时，指定具体的监督者类型
  content: string
  timestamp: string
  typing?: boolean
}

export type CollaborationStep = 
  | { step: 'idle', message?: string }
  | { step: 'analyzing', progress: number }
  | { step: 'evaluating', version: number }
  | { step: 'iterating', iteration: number }
  | { step: 'completed', finalVersion: number }
  | { step: 'error', error: string }

export interface LLMStatus {
  id: string
  label: string
  provider: string
  model: string
  status: 'waiting' | 'working' | 'completed' | 'error'
}

export interface LLMTraceItem {
  id: string
  role: 'specialist' | Supervisor | string
  provider: string
  model: string
  prompt_messages: Array<{ role: string; content: string }>
  response_text: string
  timestamp?: string
}
