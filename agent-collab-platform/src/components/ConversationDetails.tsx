import React from 'react'
import { LLMTraceItem, Supervisor } from '../types'

interface ConversationDetailsProps {
  trace: LLMTraceItem[]
}

const supervisorDisplay: Record<string, string> = {
  specialist: '产品专家',
  product_manager: '产品经理',
  project_manager: '项目经理',
  finance_manager: '财务经理',
  sales_manager: '销售经理',
  marketing_manager: '市场经理',
  tech_manager: '技术经理',
  legal_manager: '法务经理',
  compliance_manager: '合规经理'
}

export const ConversationDetails: React.FC<ConversationDetailsProps> = ({ trace }) => {
  const hasData = trace && trace.length > 0
  return (
    <div className="bg-surface-level-0 border-l border-border-subtle p-4 w-[360px] overflow-y-auto">
      <div className="mb-3">
        <h3 className="text-body font-semibold text-text-primary">对话详情</h3>
        <p className="text-small text-text-tertiary">显示提示词与 LLM 回复</p>
      </div>

      {!hasData && (
        <div className="text-small text-text-tertiary bg-surface-level-1 border border-border-subtle rounded-lg p-3">
          尚无对话轨迹。请在左侧填写需求并点击“开始协作”，配置好 LLM Key 后将显示提示词与回复。
        </div>
      )}

      {hasData && (
        <div className="space-y-4">
          {trace.map((item, idx) => (
            <div key={idx} className="bg-surface-level-1 border border-border-subtle rounded-lg p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="text-small font-semibold text-text-primary">
                    {supervisorDisplay[item.role] || item.role}
                  </span>
                  <span className="text-caption text-text-tertiary font-mono">{item.provider}/{item.model}</span>
                </div>
                {item.timestamp && (
                  <span className="text-caption text-text-tertiary">{new Date(item.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
                )}
              </div>

              <div className="space-y-2">
                <div>
                  <div className="text-small text-text-secondary mb-1">提示词</div>
                  <pre className="bg-surface-level-2 rounded-md p-2 text-xs overflow-x-auto border border-border-subtle">
{JSON.stringify(item.prompt_messages, null, 2)}
                  </pre>
                </div>
                <div>
                  <div className="text-small text-text-secondary mb-1">LLM 回复</div>
                  <pre className="bg-surface-level-2 rounded-md p-2 text-xs overflow-x-auto border border-border-subtle whitespace-pre-wrap">
{item.response_text}
                  </pre>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ConversationDetails
