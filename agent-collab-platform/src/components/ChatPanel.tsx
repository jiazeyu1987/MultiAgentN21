import React, { useEffect, useRef, useState } from 'react'
import { ChatMessage, Supervisor } from '../types'

interface ChatPanelProps {
  messages: ChatMessage[]
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ messages }) => {
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [typingMessages, setTypingMessages] = useState<Set<string>>(new Set())

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  }

  const TypeWriter: React.FC<{ text: string; onComplete?: () => void }> = ({ text, onComplete }) => {
    const [displayText, setDisplayText] = useState('')
    const [currentIndex, setCurrentIndex] = useState(0)

    useEffect(() => {
      if (currentIndex < text.length) {
        const timer = setTimeout(() => {
          setDisplayText(prev => prev + text[currentIndex])
          setCurrentIndex(prev => prev + 1)
        }, 40)
        return () => clearTimeout(timer)
      } else if (onComplete) {
        onComplete()
      }
    }, [currentIndex, text, onComplete])

    return (
      <span>
        {displayText}
        {currentIndex < text.length && (
          <span className="inline-block w-0.5 h-3 bg-primary-500 ml-1 animate-typing-cursor" />
        )}
      </span>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="mb-4 pb-3 border-b border-border-subtle">
        <h2 className="text-h3 font-semibold text-text-primary">智能体协作对话</h2>
        <p className="text-small text-text-tertiary mt-1">实时查看产品专员与监督者的协作过程</p>
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <div className="w-16 h-16 bg-surface-level-2 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-text-tertiary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <p className="text-body text-text-secondary">等待开始协作...</p>
              <p className="text-small text-text-tertiary mt-2">上传文件并输入需求后，点击开始协作按钮</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role !== 'specialist' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'specialist' && (
                <div className="w-9 h-9 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-text-on-primary">专</span>
                </div>
              )}
              
              {(message.role === 'product_manager' || message.role === 'project_manager' || message.role === 'finance_manager' || message.role === 'sales_manager' || message.role === 'marketing_manager' || message.role === 'tech_manager' || message.role === 'legal_manager' || message.role === 'compliance_manager') && (
                <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${
                  message.role === 'product_manager' 
                    ? 'bg-primary-500' 
                    : message.role === 'project_manager'
                    ? 'bg-secondary-500'
                    : message.role === 'finance_manager'
                    ? 'bg-success-500'
                    : message.role === 'sales_manager'
                    ? 'bg-warning-500'
                    : message.role === 'marketing_manager'
                    ? 'bg-cyan-500'
                    : message.role === 'tech_manager'
                    ? 'bg-destructive-500'
                    : message.role === 'legal_manager'
                    ? 'bg-tertiary-500'
                    : 'bg-neutral-500'
                }`}>
                  <span className="text-sm font-semibold text-text-on-primary">
                    {message.role === 'product_manager' ? '产' : 
                     message.role === 'project_manager' ? '项' :
                     message.role === 'finance_manager' ? '财' :
                     message.role === 'sales_manager' ? '销' :
                     message.role === 'marketing_manager' ? '市' :
                     message.role === 'tech_manager' ? '技' :
                     message.role === 'legal_manager' ? '法' : '合'}
                  </span>
                </div>
              )}
              
              <div className={`max-w-[70%] ${message.role !== 'specialist' ? 'order-first' : ''}`}>
                <div
                  className={`p-4 rounded-lg ${
                    message.role === 'specialist'
                      ? 'bg-surface-level-1 border-l-[3px] border-primary-500 rounded-tl-sm'
                      : message.role === 'product_manager'
                      ? 'bg-surface-level-1 border-r-[3px] border-primary-500 rounded-tr-sm'
                      : message.role === 'project_manager'
                      ? 'bg-surface-level-1 border-r-[3px] border-secondary-500 rounded-tr-sm'
                      : message.role === 'finance_manager'
                      ? 'bg-surface-level-1 border-r-[3px] border-success-500 rounded-tr-sm'
                      : message.role === 'sales_manager'
                      ? 'bg-surface-level-1 border-r-[3px] border-warning-500 rounded-tr-sm'
                      : message.role === 'marketing_manager'
                      ? 'bg-surface-level-1 border-r-[3px] border-cyan-500 rounded-tr-sm'
                      : message.role === 'tech_manager'
                      ? 'bg-surface-level-1 border-r-[3px] border-destructive-500 rounded-tr-sm'
                      : message.role === 'legal_manager'
                      ? 'bg-surface-level-1 border-r-[3px] border-tertiary-500 rounded-tr-sm'
                      : 'bg-surface-level-1 border-r-[3px] border-neutral-500 rounded-tr-sm'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`text-small font-semibold ${
                      message.role === 'specialist' 
                        ? 'text-primary-400' 
                        : message.role === 'product_manager'
                        ? 'text-primary-400'
                        : message.role === 'project_manager'
                        ? 'text-secondary-400'
                        : message.role === 'finance_manager'
                        ? 'text-success-400'
                        : message.role === 'sales_manager'
                        ? 'text-warning-400'
                        : message.role === 'marketing_manager'
                        ? 'text-cyan-400'
                        : message.role === 'tech_manager'
                        ? 'text-destructive-400'
                        : message.role === 'legal_manager'
                        ? 'text-tertiary-400'
                        : 'text-neutral-400'
                    }`}>
                      {message.role === 'specialist' 
                        ? '产品专员' 
                        : message.role === 'product_manager'
                        ? '产品经理'
                        : message.role === 'project_manager'
                        ? '项目经理'
                        : message.role === 'finance_manager'
                        ? '财务经理'
                        : message.role === 'sales_manager'
                        ? '销售经理'
                        : message.role === 'marketing_manager'
                        ? '市场经理'
                        : message.role === 'tech_manager'
                        ? '技术经理'
                        : message.role === 'legal_manager'
                        ? '法务经理'
                        : '合规经理'
                      }
                    </span>
                    <span className="text-caption text-text-tertiary font-mono">
                      {formatTime(message.timestamp)}
                    </span>
                  </div>
                  <div className="text-body text-text-primary whitespace-pre-wrap">
                    {message.typing ? (
                      <TypeWriter text={message.content} />
                    ) : (
                      message.content
                    )}
                  </div>
                </div>
              </div>


            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>
    </div>
  )
}
