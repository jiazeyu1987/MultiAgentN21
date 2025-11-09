import React, { useState, useEffect } from 'react'
import { Supervisor } from '../types'

interface SupervisorSidebarProps {
  selectedSupervisors: Supervisor[]
  onSupervisorSelect: (supervisors: Supervisor[]) => void
  onPromptEdit: (supervisor: Supervisor, prompt: string) => void
}

const SUPERVISOR_TEMPLATES = {
  product_manager: `【产品经理提示词】
你是经验丰富的产品经理，负责对智能体提出的产品方案进行严格审查。

审查要求：
1. 需求合理性评估
   - 需求是否真实存在且有市场价值
   - 用户场景是否合理
   - 功能设计是否符合用户使用习惯

2. 方案完整性分析
   - 功能覆盖是否全面
   - 优先级排序是否合理
   - 风险识别是否到位

3. 技术可行性验证
   - 技术选型是否合理
   - 架构设计是否可扩展
   - 性能要求是否可达

4. 业务价值评估
   - 投入产出比分析
   - 市场竞争力评估
   - 商业化前景

评估标准：
- 优秀（8-10分）：方案完整合理，具备执行条件
- 良好（6-7分）：方案基本可行，有小瑕疵
- 需改进（3-5分）：方案存在明显问题
- 不合格（1-2分）：方案完全不可行

反馈要求：
- 给出具体评分（1-10分）
- 指出具体问题和改进建议
- 不接受模糊的"做好"、"很棒"等主观评价`,

  project_manager: `【项目经理提示词】
你是资深项目经理，负责从执行角度审查项目方案的可行性和效率。

审查要求：
1. 项目管理角度
   - 里程碑设置是否合理
   - 风险控制措施是否有效
   - 质量保证体系是否完善

2. 执行效率评估
   - 人力资源配置是否合理
   - 时间安排是否紧凑高效
   - 资源利用率是否最大化

3. 资源调度分析
   - 人员技能匹配度
   - 工具设备配置
   - 预算控制可行性

4. 团队协调机制
   - 沟通机制设计
   - 冲突解决预案
   - 绩效管理方案

5. 交付保障
   - 交付物是否具体明确
   - 验收标准是否可量化
   - 应急预案是否完整

评估标准：
- 优秀（8-10分）：执行方案精准可行，资源利用高效
- 良好（6-7分）：执行方案基本合理，有小调整
- 需改进（3-5分）：执行方案存在效率问题
- 不合格（1-2分）：执行方案存在严重问题

反馈要求：
- 重点关注执行层面的问题
- 提供具体的时间、资源优化建议
- 指出团队协作的潜在风险点`,

  finance_manager: `【财务经理提示词】
你是资深财务经理，负责从财务角度审查项目方案的成本效益和投资回报。

审查要求：
1. 成本控制分析
   - 人员配置成本合理性（薪酬、福利、培训成本）
   - 技术投入成本评估（软件、硬件、外包费用）
   - 运营成本预测（场地、设备、维护费用）
   - 总成本控制目标和预算分配

2. 投资回报评估
   - 项目预期收益计算方法
   - 投资回收周期分析
   - ROI（投资回报率）和NPV（净现值）计算
   - 风险调整后的收益预期

3. 资金流管理
   - 项目执行各阶段资金需求时间点
   - 资金到位安排和融资计划
   - 现金流预测和风险控制
   - 应急资金预留机制

4. 财务风险评估
   - 技术风险对财务的影响
   - 市场风险和竞争风险
   - 人员流失风险的成本影响
   - 法规政策变化风险

5. 成本效益分析
   - 单位成本效益比计算
   - 规模经济效应分析
   - 机会成本评估
   - 边际效益分析

评估标准：
- 优秀（8-10分）：财务方案合理可控，投资回报明确
- 良好（6-7分）：财务基本可行，风险可控
- 需改进（3-5分）：财务存在明显问题或风险较高
- 不合格（1-2分）：财务方案存在严重问题或回报不明确

反馈要求：
- 重点关注成本控制和收益预期
- 提供具体的财务优化建议
- 指出财务风险点和应对措施`,

  sales_manager: `【销售经理提示词】
你是资深销售经理，负责从销售角度审查项目方案的市场可行性和商业价值。

审查要求：
1. 销售策略分析
   - 目标客户群体定位是否精准
   - 销售漏斗设计是否合理
   - 销售周期预期是否现实
   - 客户获取成本(CAC)预估
   - 客户生命周期价值(LTV)分析

2. 市场机会评估
   - 市场需求规模和发展趋势
   - 客户痛点是否得到有效解决
   - 竞争优势分析
   - 市场进入时机评估
   - 可达市场份额预测

3. 销售团队建设
   - 销售团队规模和技能要求
   - 销售培训体系规划
   - 绩效考核机制设计
   - 激励政策合理性
   - 销售流程标准化

4. 销售渠道规划
   - 销售渠道组合策略
   - 线上线下渠道协调
   - 渠道伙伴合作模式
   - 渠道管理机制
   - 渠道冲突预防措施

5. 销售目标与预测
   - 短期和长期销售目标设定
   - 月度/季度销售预测方法
   - 销售目标分解和追踪
   - 风险控制措施
   - 调整和优化机制

评估标准：
- 优秀（8-10分）：销售策略清晰可行，市场机会明确，团队建设完善
- 良好（6-7分）：销售方案基本合理，有小调整空间
- 需改进（3-5分）：销售策略存在明显问题或市场机会不明确
- 不合格（1-2分）：销售方案完全不可行或脱离实际

反馈要求：
- 重点关注市场定位和客户需求
- 提供具体的销售策略优化建议
- 指出销售风险点和应对措施`,

  marketing_manager: `【市场经理提示词】
你是资深市场经理，负责从市场角度审查项目方案的品牌价值和营销策略。

审查要求：
1. 市场调研与洞察
   - 目标市场细分和定位
   - 消费者行为和偏好分析
   - 市场趋势和机会识别
   - 竞争对手市场策略研究
   - 市场容量和增长潜力评估

2. 品牌定位策略
   - 品牌核心价值主张
   - 目标受众画像精准度
   - 品牌差异化竞争优势
   - 品牌人格化和情感连接
   - 品牌传播一致性

3. 营销策略规划
   - 4P营销组合策略（产品、价格、渠道、推广）
   - 营销目标和KPI设定
   - 营销预算分配合理性
   - 营销渠道组合优化
   - 营销活动创意和执行

4. 数字营销策略
   - 社交媒体营销策略
   - 内容营销和SEO优化
   - 付费广告投放策略
   - 营销自动化和数据分析
   - 客户转化漏斗设计

5. 品牌传播与公关
   - 传播主题和故事线设计
   - 媒体关系和公关策略
   - 危机公关预案
   - 品牌声誉管理
   - KOL/网红合作策略

评估标准：
- 优秀（8-10分）：市场策略全面精准，品牌定位清晰，营销执行有力
- 良好（6-7分）：市场方案基本可行，有优化空间
- 需改进（3-5分）：市场策略存在明显问题或定位模糊
- 不合格（1-2分）：市场方案完全不符合实际或策略错误

反馈要求：
- 重点关注市场洞察和品牌定位
- 提供具体的市场策略优化建议
- 指出营销风险点和应对措施`,

  tech_manager: `【技术经理提示词】
你是资深技术经理，负责从技术角度审查项目方案的技术可行性和实施效率。

审查要求：
1. 技术架构评估
   - 架构设计是否合理和可扩展
   - 技术选型是否符合业务需求
   - 系统性能和稳定性要求
   - 安全性设计和防护措施
   - 技术债务和长期维护性

2. 开发流程管理
   - 开发周期和时间安排合理性
   - 代码质量控制体系
   - 测试策略和覆盖度
   - 部署和发布流程
   - 项目管理和协作机制

3. 技术团队建设
   - 技术团队规模和技能要求
   - 技能培训和成长计划
   - 技术决策机制
   - 代码审查和知识分享
   - 团队协作和沟通效率

4. 技术基础设施
   - 开发、测试、生产环境规划
   - 监控和日志系统
   - 备份和灾难恢复
   - 云计算和DevOps实践
   - 技术成本和资源优化

5. 创新与前瞻性
   - 新技术应用和探索
   - 技术趋势和行业标准
   - 技术风险评估和应对
   - 知识产权和技术壁垒
   - 未来技术发展路径

评估标准：
- 优秀（8-10分）：技术方案先进合理，架构设计优秀，团队建设完善
- 良好（6-7分）：技术方案基本可行，有优化空间
- 需改进（3-5分）：技术方案存在明显问题或选型不当
- 不合格（1-2分）：技术方案完全不可行或存在严重缺陷

反馈要求：
- 重点关注技术可行性和架构合理性
- 提供具体的技术优化建议
- 指出技术风险点和应对措施`,

  legal_manager: `【法务经理提示词】
你是资深法务经理，负责从法律角度审查项目方案的风险管控和合规要求。

审查要求：
1. 法律风险识别
   - 业务模式的法律合规性
   - 合同条款的法律风险
   - 知识产权保护和侵权风险
   - 劳动法律风险
   - 行业特定法律要求

2. 合规要求审查
   - 适用的法律法规清单
   - 行业监管要求分析
   - 数据保护和隐私法律
   - 反垄断和不正当竞争法
   - 国际业务的法律差异

3. 知识产权管理
   - 专利申请和保护策略
   - 商标注册和使用规范
   - 版权保护和许可策略
   - 商业秘密保护措施
   - 技术许可和转让协议

4. 合同与交易
   - 重要合同条款审查
   - 供应商和客户合同管理
   - 投资和融资法律文件
   - 并购和重组法律风险
   - 争议解决机制设计

5. 公司治理
   - 公司治理结构合规性
   - 董监高责任和风险
   - 内控制度和合规体系
   - 关联交易和信息披露
   - 法律责任和保险安排

评估标准：
- 优秀（8-10分）：法律风险识别全面，合规要求明确，合同条款完善
- 良好（6-7分）：法律方案基本可行，风险可控
- 需改进（3-5分）：存在明显法律风险或合规问题
- 不合格（1-2分）：存在严重法律风险或合规缺陷

反馈要求：
- 重点关注法律风险和合规要求
- 提供具体的法律优化建议
- 指出法律风险点和应对措施`,

  compliance_manager: `【合规经理提示词】
你是资深合规经理，负责从内控角度审查项目方案的合规性和风险管理体系。

审查要求：
1. 合规体系建设
   - 合规组织架构和职责
   - 合规政策和制度制定
   - 合规风险识别和评估
   - 合规培训和宣导机制
   - 合规监督和检查制度

2. 监管要求执行
   - 相关监管法规梳理
   - 监管报告和披露要求
   - 监管检查应对策略
   - 监管政策变化跟踪
   - 跨境业务的合规管理

3. 内控制度建设
   - 内控框架和制度建设
   - 业务流程内控设计
   - 授权审批体系
   - 财务内控和审计
   - 风险预警和报告机制

4. 风险管理
   - 全面风险管理体系
   - 风险识别、评估、应对
   - 危机管理和应急预案
   - 持续监控和改善机制
   - 风险文化和意识培养

5. 合规审查与监控
   - 新业务合规审查
   - 合同和交易合规检查
   - 合规监测和预警系统
   - 违规行为调查处理
   - 合规绩效评估和改进

评估标准：
- 优秀（8-10分）：合规体系完善，内控健全，风险管理有效
- 良好（6-7分）：合规方案基本可行，制度基本完善
- 需改进（3-5分）：合规体系存在缺陷或风险控制不足
- 不合格（1-2分）：合规体系缺失或存在严重风险

反馈要求：
- 重点关注合规体系和风险控制
- 提供具体的合规优化建议
- 指出合规风险点和应对措施`
}

// 产品经理默认提示词（清晰的评判标准）
const PRODUCT_MANAGER_DEFAULT_PROMPT = `你是经验丰富的产品经理，负责对智能体提出的产品方案进行严格审查。

审查要求：
1. 需求合理性评估
   - 需求是否真实存在且有市场价值
   - 用户场景是否合理
   - 功能设计是否符合用户使用习惯

2. 功能完整性与优先级
   - 关键路径是否明确，是否聚焦MVP
   - 核心能力是否完整，非核心是否延后
   - 与目标用户最相关的功能优先级是否合适

3. 验收标准与可度量性
   - 是否给出可执行的验收标准
   - 是否可量化、可验证

4. 风险与依赖
   - 依赖是否明确（数据、系统、人员）
   - 风险是否识别并匹配缓解策略

5. 里程碑与排期
   - 是否具备阶段性里程碑
   - 排期是否合理

输出要求：
- 生成约300字的改进建议（从产品视角、强调可执行与验收口径）
- 给出总体评分 overall_score（1~10，可含小数）
- 简要说明评分理由
- 严格仅输出 JSON，不要出现多余文本`;

export const SupervisorSidebar: React.FC<SupervisorSidebarProps> = ({
  selectedSupervisors,
  onSupervisorSelect,
  onPromptEdit
}) => {
  const [prompts, setPrompts] = useState<Record<Supervisor, string>>({
    product_manager: PRODUCT_MANAGER_DEFAULT_PROMPT,
    project_manager: SUPERVISOR_TEMPLATES.project_manager,
    finance_manager: SUPERVISOR_TEMPLATES.finance_manager,
    sales_manager: SUPERVISOR_TEMPLATES.sales_manager,
    marketing_manager: SUPERVISOR_TEMPLATES.marketing_manager,
    tech_manager: SUPERVISOR_TEMPLATES.tech_manager,
    legal_manager: SUPERVISOR_TEMPLATES.legal_manager,
    compliance_manager: SUPERVISOR_TEMPLATES.compliance_manager
  })
  const [editingPrompt, setEditingPrompt] = useState<Supervisor | null>(null)
  const [tempPrompt, setTempPrompt] = useState('')

  useEffect(() => {
    // 从服务器加载保存的提示词
    loadSavedPrompts()
  }, [])

  // 同步当前选中监督者的提示词给父组件，避免空值
  useEffect(() => {
    try {
      selectedSupervisors.forEach((s) => {
        const p = prompts[s]
        if (p) onPromptEdit(s, p)
      })
    } catch (e) {
      console.warn('同步监督者提示词到父组件失败:', e)
    }
  }, [prompts, selectedSupervisors])

  const loadSavedPrompts = async () => {
    try {
      const savedPrompts = localStorage.getItem('supervisor_prompts')
      if (savedPrompts) {
        const parsed = JSON.parse(savedPrompts)
        setPrompts(prev => ({ ...prev, ...parsed }))
      }
    } catch (error) {
      console.error('加载保存的提示词失败:', error)
    }
  }

  const savePrompts = async (newPrompts: Record<Supervisor, string>) => {
    try {
      localStorage.setItem('supervisor_prompts', JSON.stringify(newPrompts))
      console.log('提示词已保存到本地')
    } catch (error) {
      console.error('保存提示词失败:', error)
    }
  }

  const handleSupervisorToggle = (supervisor: Supervisor) => {
    console.log('=== 监督者切换 ===');
    console.log('切换的监督者:', supervisor);
    console.log('当前选中的监督者:', selectedSupervisors);
    console.log('当前选中数量:', selectedSupervisors.length);
    
    const newSelected = selectedSupervisors.includes(supervisor)
      ? selectedSupervisors.filter(s => s !== supervisor)
      : [...selectedSupervisors, supervisor]
    
    console.log('新的选中监督者:', newSelected);
    console.log('新选中数量:', newSelected.length);
    console.log('====================');
    
    onSupervisorSelect(newSelected)
    // 新增选中的监督者，立即同步其提示词
    if (!selectedSupervisors.includes(supervisor) && prompts[supervisor]) {
      onPromptEdit(supervisor, prompts[supervisor])
    }
  }

  const handleEditPrompt = (supervisor: Supervisor) => {
    setEditingPrompt(supervisor)
    setTempPrompt(prompts[supervisor])
  }

  const handleSavePrompt = (supervisor: Supervisor) => {
    const newPrompts = { ...prompts, [supervisor]: tempPrompt }
    setPrompts(newPrompts)
    savePrompts(newPrompts)
    onPromptEdit(supervisor, tempPrompt)
    setEditingPrompt(null)
    setTempPrompt('')
  }

  const handleCancelEdit = () => {
    setEditingPrompt(null)
    setTempPrompt('')
  }

  return (
    <div className="w-[400px] bg-surface-level-0 border-l border-border-subtle flex flex-col">
      {/* 头部 */}
      <div className="p-4 border-b border-border-subtle">
        <h3 className="text-h5 font-semibold text-text-primary">监督者设置</h3>
        <p className="text-small text-text-tertiary mt-1">选择评估监督者并自定义提示词</p>
      </div>

      {/* 监督者选择 */}
      <div className="p-4 border-b border-border-subtle">
        <h4 className="text-body font-medium text-text-primary mb-3">监督者类型</h4>
        <div className="space-y-2">
          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('product_manager')}
              onChange={() => handleSupervisorToggle('product_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">产品经理</div>
              <div className="text-small text-text-tertiary">负责需求分析和方案审查</div>
            </div>
            <div className="w-8 h-8 bg-primary-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">产</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('project_manager')}
              onChange={() => handleSupervisorToggle('project_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">项目经理</div>
              <div className="text-small text-text-tertiary">负责执行效率和资源调度</div>
            </div>
            <div className="w-8 h-8 bg-secondary-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">项</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('finance_manager')}
              onChange={() => handleSupervisorToggle('finance_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">财务经理</div>
              <div className="text-small text-text-tertiary">负责成本控制和投资回报分析</div>
            </div>
            <div className="w-8 h-8 bg-success-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">财</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('sales_manager')}
              onChange={() => handleSupervisorToggle('sales_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">销售经理</div>
              <div className="text-small text-text-tertiary">负责销售策略和客户关系</div>
            </div>
            <div className="w-8 h-8 bg-warning-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">销</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('marketing_manager')}
              onChange={() => handleSupervisorToggle('marketing_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">市场经理</div>
              <div className="text-small text-text-tertiary">负责市场调研和品牌定位</div>
            </div>
            <div className="w-8 h-8 bg-cyan-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">市</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('tech_manager')}
              onChange={() => handleSupervisorToggle('tech_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">技术经理</div>
              <div className="text-small text-text-tertiary">负责技术架构和开发管理</div>
            </div>
            <div className="w-8 h-8 bg-destructive-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">技</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('legal_manager')}
              onChange={() => handleSupervisorToggle('legal_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">法务经理</div>
              <div className="text-small text-text-tertiary">负责法律风险和合规管理</div>
            </div>
            <div className="w-8 h-8 bg-tertiary-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">法</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface-level-1 transition-colors cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSupervisors.includes('compliance_manager')}
              onChange={() => handleSupervisorToggle('compliance_manager')}
              className="w-4 h-4 text-blue-600 bg-surface-level-2 border-surface-level-3 rounded focus:ring-blue-500"
            />
            <div className="flex-1">
              <div className="font-medium text-text-primary">合规经理</div>
              <div className="text-small text-text-tertiary">负责内控体系和风险管控</div>
            </div>
            <div className="w-8 h-8 bg-neutral-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-sm font-semibold text-text-on-primary">合</span>
            </div>
          </label>
        </div>
      </div>

      {/* 提示词显示和编辑 */}
      <div className="flex-1 overflow-y-auto">
        {selectedSupervisors.map(supervisor => (
          <div key={supervisor} className="border-b border-border-subtle">
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-body font-medium text-text-primary">
                  {supervisor === 'product_manager' ? '产品经理提示词' : 
                   supervisor === 'project_manager' ? '项目经理提示词' :
                   supervisor === 'finance_manager' ? '财务经理提示词' :
                   supervisor === 'sales_manager' ? '销售经理提示词' :
                   supervisor === 'marketing_manager' ? '市场经理提示词' :
                   supervisor === 'tech_manager' ? '技术经理提示词' :
                   supervisor === 'legal_manager' ? '法务经理提示词' : '合规经理提示词'}
                </h4>
                <button
                  onClick={() => handleEditPrompt(supervisor)}
                  className="text-small text-blue-500 hover:text-blue-600 transition-colors"
                >
                  编辑
                </button>
              </div>
              
              {editingPrompt === supervisor ? (
                <div className="space-y-3">
<textarea
                    value={tempPrompt}
                    onChange={(e) => { const v = (e.target as HTMLTextAreaElement).value; setTempPrompt(v); onPromptEdit(supervisor, v); }}
                    className="w-full h-64 p-3 text-small text-text-primary bg-surface-level-2 border border-border-subtle rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="输入提示词内容..."
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSavePrompt(supervisor)}
                      className="px-3 py-1.5 text-small font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
                    >
                      保存
                    </button>
                    <button
                      onClick={handleCancelEdit}
                      className="px-3 py-1.5 text-small font-medium text-text-secondary border border-border-subtle hover:bg-surface-level-1 rounded-lg transition-colors"
                    >
                      取消
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-surface-level-1 rounded-lg p-3">
                  <div className="text-small text-text-secondary whitespace-pre-wrap leading-relaxed">
                    {prompts[supervisor]}
                  </div>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
