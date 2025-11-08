import React from 'react'
import { Card } from './ui'
import { Loader2 } from 'lucide-react'

interface StatusCardProps {
  status: 'idle' | 'analyzing' | 'evaluating' | 'iterating' | 'completed' | 'error'
  progress?: number
  message?: string
}

export const StatusCard: React.FC<StatusCardProps> = ({ status, progress, message }) => {
  const statusConfig = {
    idle: {
      title: '等待开始',
      icon: null,
      type: undefined,
      color: 'text-text-secondary'
    },
    analyzing: {
      title: '专员分析中',
      icon: <Loader2 className="w-6 h-6 animate-spin" />,
      type: 'executing' as const,
      color: 'text-primary-400'
    },
    evaluating: {
      title: '经理评估中',
      icon: <Loader2 className="w-6 h-6 animate-spin" />,
      type: 'executing' as const,
      color: 'text-secondary-400'
    },
    iterating: {
      title: '迭代优化中',
      icon: <Loader2 className="w-6 h-6 animate-spin" />,
      type: 'executing' as const,
      color: 'text-primary-400'
    },
    completed: {
      title: '协作完成',
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ),
      type: 'completed' as const,
      color: 'text-semantic-success'
    },
    error: {
      title: '执行错误',
      icon: (
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="15" y1="9" x2="9" y2="15" />
          <line x1="9" y1="9" x2="15" y2="15" />
        </svg>
      ),
      type: 'error' as const,
      color: 'text-semantic-error'
    }
  }

  const config = statusConfig[status]

  return (
    <Card variant="status" statusType={config.type}>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-body font-semibold text-text-primary">实时状态</h3>
          <div className={config.color}>
            {config.icon}
          </div>
        </div>

        <div>
          <p className={`text-h2 font-semibold ${config.color}`}>
            {config.title}
          </p>
          {message && (
            <p className="text-small text-text-secondary mt-2">{message}</p>
          )}
        </div>

        {progress !== undefined && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-small text-text-tertiary">进度</span>
              <span className="text-hero font-bold text-primary-400 font-mono">{progress}%</span>
            </div>
            <div className="w-full h-2 bg-surface-level-3 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary-500 transition-all duration-normal"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}
      </div>
    </Card>
  )
}
