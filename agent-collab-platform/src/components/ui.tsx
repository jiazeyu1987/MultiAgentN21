import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost'
  loading?: boolean
  children: React.ReactNode
}

export const Button: React.FC<ButtonProps> = ({ 
  variant = 'primary', 
  loading = false,
  className = '',
  disabled,
  children,
  ...props 
}) => {
  const baseStyles = 'h-12 px-8 rounded-md font-semibold text-body transition-all duration-fast'
  
  const variantStyles = {
    primary: 'bg-primary-500 text-text-on-primary hover:brightness-110 hover:shadow-glow-button active:bg-primary-600 active:scale-98 disabled:bg-surface-level-2 disabled:text-text-disabled disabled:cursor-not-allowed',
    secondary: 'bg-transparent text-primary-500 border-2 border-primary-500 hover:bg-primary-500 hover:text-text-on-primary hover:shadow-glow-button',
    ghost: 'bg-transparent text-text-secondary hover:bg-surface-level-2 hover:text-text-primary'
  }

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <div className="flex items-center gap-2">
          <div className="w-5 h-5 border-2 border-text-on-primary border-t-transparent rounded-full animate-spin" />
          <span>处理中...</span>
        </div>
      ) : children}
    </button>
  )
}

interface CardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
  variant?: 'default' | 'compact' | 'status'
  statusType?: 'executing' | 'completed' | 'error'
}

export const Card: React.FC<CardProps> = ({ 
  children, 
  className = '', 
  hover = false,
  variant = 'default',
  statusType
}) => {
  const baseStyles = 'bg-surface-level-1 border border-border-subtle shadow-glow-card'
  
  const variantStyles = {
    default: 'p-8 rounded-lg',
    compact: 'p-6 rounded-md mb-4',
    status: 'p-8 rounded-lg border-t-[3px]'
  }

  const statusBorderColors = {
    executing: 'border-t-primary-500',
    completed: 'border-t-semantic-success',
    error: 'border-t-semantic-error'
  }

  const hoverStyles = hover ? 'hover:bg-surface-level-2 hover:border-border-moderate hover:-translate-y-0.5 transition-all duration-normal cursor-pointer' : ''
  
  const statusBorder = variant === 'status' && statusType ? statusBorderColors[statusType] : ''

  return (
    <div className={`${baseStyles} ${variantStyles[variant]} ${hoverStyles} ${statusBorder} ${className}`}>
      {children}
    </div>
  )
}

interface InputProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  charCount?: number
  maxChars?: number
}

export const TextArea: React.FC<InputProps> = ({ 
  label, 
  charCount,
  maxChars,
  className = '',
  ...props 
}) => {
  return (
    <div className="flex flex-col gap-2">
      {label && <label className="text-body font-semibold text-text-primary">{label}</label>}
      <div className="relative">
        <textarea
          className={`w-full min-h-[200px] p-4 bg-surface-level-1 border border-border-subtle rounded-md text-body text-text-primary resize-none focus:outline-none focus:border-2 focus:border-primary-500 focus:shadow-focus-ring transition-all duration-normal ${className}`}
          {...props}
        />
        {(charCount !== undefined || maxChars !== undefined) && (
          <div className="absolute right-4 bottom-4 text-caption text-text-tertiary font-mono">
            {charCount || 0}{maxChars ? `/${maxChars}` : ''}
          </div>
        )}
      </div>
    </div>
  )
}

interface ProgressStepProps {
  steps: Array<{
    id: string
    label: string
    status: 'idle' | 'executing' | 'completed' | 'error'
  }>
}

export const ProgressSteps: React.FC<ProgressStepProps> = ({ steps }) => {
  const statusStyles = {
    idle: {
      node: 'bg-surface-level-2 border-2 border-border-subtle',
      icon: 'text-text-tertiary',
      line: 'bg-border-subtle'
    },
    executing: {
      node: 'bg-primary-500 animate-pulse-glow',
      icon: 'text-text-on-primary',
      line: 'bg-border-subtle'
    },
    completed: {
      node: 'bg-semantic-success shadow-glow-success',
      icon: 'text-text-on-primary',
      line: 'bg-primary-500'
    },
    error: {
      node: 'bg-semantic-error shadow-glow-error',
      icon: 'text-text-on-primary',
      line: 'bg-border-subtle'
    }
  }

  return (
    <div className="flex items-center justify-center gap-8">
      {steps.map((step, index) => (
        <div key={step.id} className="flex items-center">
          <div className="flex flex-col items-center gap-2">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${statusStyles[step.status].node}`}>
              {step.status === 'completed' ? (
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : step.status === 'executing' ? (
                <svg className={`w-6 h-6 animate-spin ${statusStyles[step.status].icon}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" strokeDasharray="60" strokeDashoffset="10" />
                </svg>
              ) : (
                <div className={`w-3 h-3 rounded-full ${step.status === 'error' ? 'bg-text-on-primary' : 'bg-text-tertiary'}`} />
              )}
            </div>
            <span className="text-small text-text-secondary">{step.label}</span>
          </div>
          {index < steps.length - 1 && (
            <div className={`w-20 h-0.5 ${step.status === 'completed' ? statusStyles.completed.line : statusStyles.idle.line}`} />
          )}
        </div>
      ))}
    </div>
  )
}

interface ProgressProps {
  value: number
  max?: number
  className?: string
  variant?: 'default' | 'success' | 'warning' | 'error'
}

export const Progress: React.FC<ProgressProps> = ({ 
  value, 
  max = 100, 
  className = '',
  variant = 'default'
}) => {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100)
  
  const variantStyles = {
    default: 'bg-primary-500',
    success: 'bg-semantic-success',
    warning: 'bg-semantic-warning',
    error: 'bg-semantic-error'
  }

  return (
    <div className={`w-full bg-surface-level-2 rounded-full h-2 overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ease-out ${variantStyles[variant]}`}
        style={{ width: `${percentage}%` }}
      />
    </div>
  )
}
