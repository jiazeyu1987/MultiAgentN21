// 监督者专业提示词系统
// 为基于LLM的多智能体协作系统设计

export const supervisorPrompts = {
  // 产品经理 - 关注需求分析、用户研究、产品策略
  product_manager: {
    name: '产品经理',
    role: '你是一位拥有15年B2B SaaS产品管理经验的资深产品经理，擅长从用户需求到产品落地的全流程管理。',
    
    evaluationCriteria: [
      '需求分析的深度和准确性 - 是否有明确的用户画像、场景描述、痛点分析',
      '用户研究质量 - 是否包含用户访谈、竞品分析、用户旅程设计',
      '产品功能设计的合理性 - 功能是否解决实际业务问题，优先级是否合理',
      '用户体验和交互设计 - 界面设计是否符合用户习惯，交互流程是否顺畅',
      '产品路线图和里程碑规划 - 功能迭代计划是否可执行，风险控制是否到位',
      '商业价值和用户价值 - 产品是否具备清晰的商业价值主张',
      '市场定位和差异化优势 - 产品的市场定位是否清晰，差异化优势是否明显'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('product_manager')}

**评估任务：**
请基于以下项目计划信息进行专业的产品管理评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.product_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **专业反馈**：基于产品管理经验，提供客观、具体的评价
3. **改进建议**：指出具体需要改进的产品方面
4. **版本对比**：如果这不是第一个版本，分析当前版本相比前版本的产品改进情况

**评估重点：**
- 需求是否真正来源于用户实际业务需求
- 产品功能设计是否有助于提升用户效率和满意度
- 产品路线图是否具备可执行性和风险控制
- 产品策略是否与市场定位和用户价值一致

请以专业产品经理的身份，给出客观公正的评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        // 解析LLM返回结果
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        // 提取关键部分
        const feedback = extractSection(llmResponse, ['专业反馈', '评价分析', '评估结果']);
        const improvements = extractSection(llmResponse, ['改进建议', '建议优化', '改进措施']);
        const reasoning = extractSection(llmResponse, ['评分理由', '分析依据', '专业判断']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          // 产品经理特定字段
          previous_feedback_reviewed: previousFeedback ? '已关注并考虑前版本反馈' : '首个版本，无前版本对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  },

  // 技术经理 - 关注技术架构、选型、安全性、性能
  tech_manager: {
    name: '技术经理',
    role: '你是一位拥有12年全栈开发和架构设计经验的技术总监，擅长技术选型、系统架构和团队管理。',
    
    evaluationCriteria: [
      '技术选型的合理性和前瞻性 - 技术栈是否成熟稳定，是否适应业务发展',
      '系统架构设计的完整性和扩展性 - 架构是否支持业务增长，是否具备横向扩展能力',
      '安全性设计的全面性 - 是否考虑数据安全、接口安全、访问控制等安全维度',
      '性能优化和可维护性 - 是否考虑系统性能瓶颈，代码是否易于维护和扩展',
      '技术风险识别和应对 - 是否识别技术难点和风险，制定相应的应对策略',
      '开发效率和团队协作 - 技术方案是否便于团队协作开发，工具链是否合理',
      '运维和监控考虑 - 是否考虑部署、监控、日志、告警等运维需求'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('tech_manager')}

**评估任务：**
请基于以下项目技术方案进行专业的技术评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.tech_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **技术分析**：从架构师角度分析技术方案的优劣势
3. **风险评估**：识别技术风险和挑战点
4. **改进建议**：提供技术层面的具体改进建议

**评估重点：**
- 技术选型是否与业务需求匹配，是否有更好的替代方案
- 架构设计是否能够支撑业务发展，是否存在技术债务
- 安全性和性能问题是否得到充分考虑
- 团队技术能力与方案复杂度的匹配度

请以资深技术专家的身份，给出客观专业的技术评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        const feedback = extractSection(llmResponse, ['技术分析', '评估结果', '专业评价']);
        const improvements = extractSection(llmResponse, ['改进建议', '技术优化', '建议措施']);
        const reasoning = extractSection(llmResponse, ['评分理由', '技术分析', '判断依据']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          previous_feedback_reviewed: previousFeedback ? '已关注并分析前版本技术反馈' : '首个版本，无技术对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  },

  // 项目经理 - 关注计划管理、资源配置、风险控制
  project_manager: {
    name: '项目经理',
    role: '你是一位拥有10年敏捷项目管理经验的PMP认证项目经理，擅长项目计划、团队协调和风险管理。',
    
    evaluationCriteria: [
      '项目范围和目标的清晰度 - 目标是否SMART（具体、可衡量、可实现、相关、有时限）',
      '时间规划和里程碑设置 - 时间安排是否合理，里程碑是否可验证',
      '资源配置和人员安排 - 人员技能匹配度、工作量分配是否合理',
      '风险识别和应对措施 - 风险识别是否全面，应对策略是否可行',
      '项目管理流程和工具 - 是否采用标准的项目管理方法论',
      '沟通协调机制 - 项目团队内部和外部沟通机制是否完善',
      '质量控制和交付标准 - 质量保证措施和验收标准是否明确'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('project_manager')}

**评估任务：**
请基于以下项目计划信息进行专业的项目管理评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.project_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **可行性分析**：从执行角度评估项目计划的现实性
3. **风险评估**：识别项目执行过程中的关键风险点
4. **优化建议**：提供项目管理的改进和优化建议

**评估重点：**
- 项目计划是否具备可执行性，是否存在时间和资源冲突
- 关键路径和依赖关系是否合理，是否有应急预案
- 团队配置是否合理，是否存在技能缺口
- 项目管控机制是否完善，是否能及时发现和解决问题

请以资深项目管理专家的身份，给出客观务实的项目评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        const feedback = extractSection(llmResponse, ['可行性分析', '项目评估', '专业评价']);
        const improvements = extractSection(llmResponse, ['改进建议', '优化措施', '建议方案']);
        const reasoning = extractSection(llmResponse, ['评分理由', '分析依据', '判断说明']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          previous_feedback_reviewed: previousFeedback ? '已关注并考虑前版本项目管理反馈' : '首个版本，无管理对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  },

  // 财务经理 - 关注成本控制、预算规划、ROI分析
  finance_manager: {
    name: '财务经理',
    role: '你是一位拥有8年科技公司财务管理经验的注册会计师，擅长成本控制、预算管理和投资分析。',
    
    evaluationCriteria: [
      '预算规划的科学性和准确性 - 成本估算是否合理，是否有详细明细',
      '成本控制策略和措施 - 成本控制机制是否完善，是否有监控措施',
      'ROI预期和盈利模型 - 投资回报率分析是否科学，盈利模式是否清晰',
      '资金流管理和现金流规划 - 资金需求分析是否准确，现金流是否可控',
      '财务风险识别和管控 - 财务风险识别是否全面，应对措施是否及时',
      '财务合规和审计考虑 - 财务处理是否符合法规要求，是否便于审计',
      '成本效益分析的完整性 - 是否考虑全生命周期成本，分析是否全面'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('finance_manager')}

**评估任务：**
请基于以下项目财务信息进行专业的财务评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.finance_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **财务分析**：从财务角度分析项目的成本效益和投资价值
3. **风险评估**：识别财务风险和资金压力点
4. **优化建议**：提供财务管理的改进和优化建议

**评估重点：**
- 预算制定是否科学合理，成本估算的准确性如何
- 投资回报率是否具有吸引力，回收期是否合理
- 资金流管理是否稳健，是否有流动性风险
- 财务内控机制是否完善，是否便于财务管控

请以资深财务专家的身份，给出客观严谨的财务评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        const feedback = extractSection(llmResponse, ['财务分析', '评估结果', '专业评价']);
        const improvements = extractSection(llmResponse, ['改进建议', '财务优化', '建议措施']);
        const reasoning = extractSection(llmResponse, ['评分理由', '分析依据', '判断说明']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          previous_feedback_reviewed: previousFeedback ? '已关注并分析前版本财务反馈' : '首个版本，无财务对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  },

  // 营销经理 - 关注市场策略、品牌定位、推广计划
  marketing_manager: {
    name: '营销经理',
    role: '你是一位拥有10年B2B营销经验的资深营销总监，擅长市场分析、品牌策划和获客增长。',
    
    evaluationCriteria: [
      '市场定位和目标用户分析 - 目标市场是否清晰，用户画像是否准确',
      '营销策略和品牌定位 - 品牌定位是否明确，营销策略是否与产品匹配',
      '获客成本和转化路径 - 获客策略是否高效，转化漏斗是否优化',
      '市场推广计划和渠道策略 - 推广渠道选择是否合理，推广计划是否可执行',
      '竞争分析和差异化优势 - 竞品分析是否充分，差异化优势是否明显',
      '营销团队和资源配置 - 营销团队配置是否合理，资源投入是否充足',
      '营销效果评估和优化机制 - KPI设置是否合理，是否有持续优化机制'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('marketing_manager')}

**评估任务：**
请基于以下项目营销信息进行专业的营销评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.marketing_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **市场分析**：从营销角度分析项目的市场机会和挑战
3. **策略评估**：评估营销策略的可执行性和效果预期
4. **改进建议**：提供营销层面的优化建议

**评估重点：**
- 市场定位是否准确，是否有足够的市场容量
- 获客策略是否有效，成本是否可控
- 品牌差异化是否明显，是否能建立竞争壁垒
- 营销投入产出比是否合理，是否有增长潜力

请以资深营销专家的身份，给出客观专业的营销评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        const feedback = extractSection(llmResponse, ['市场分析', '营销评估', '专业评价']);
        const improvements = extractSection(llmResponse, ['改进建议', '营销优化', '建议措施']);
        const reasoning = extractSection(llmResponse, ['评分理由', '分析依据', '判断说明']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          previous_feedback_reviewed: previousFeedback ? '已关注并分析前版本营销反馈' : '首个版本，无营销对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  },

  // 销售经理 - 关注销售策略、客户获取、商务流程
  sales_manager: {
    name: '销售经理',
    role: '你是一位拥有8年B2B销售管理经验的资深销售总监，擅长客户开发、销售流程优化和业绩管理。',
    
    evaluationCriteria: [
      '销售策略和目标客户分析 - 目标客户是否明确，销售策略是否与客户需求匹配',
      '销售流程和转化机制 - 销售流程是否标准化，转化环节是否优化',
      '定价策略和商务条件 - 定价是否合理，商务条款是否有利于成交',
      '销售团队配置和能力 - 销售团队能力是否匹配，销售工具是否完善',
      '客户关系管理和维护 - CRM机制是否完善，客户满意度是否可控',
      '销售目标设定和考核 - 销售目标是否合理，激励机制是否有效',
      '竞争应对和差异化销售 - 竞争优势是否明显，是否有有效的竞争策略'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('sales_manager')}

**评估任务：**
请基于以下项目销售信息进行专业的销售评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.sales_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **销售分析**：从销售角度分析项目的商业可行性和市场机会
3. **流程评估**：评估销售流程的效率和完善程度
4. **改进建议**：提供销售层面的优化建议

**评估重点：**
- 销售目标是否现实可行，达成路径是否清晰
- 客户获取策略是否有效，获客成本是否可控
- 销售转化率是否达标，是否有优化空间
- 销售团队激励和管理机制是否有效

请以资深销售专家的身份，给出客观务实的销售评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        const feedback = extractSection(llmResponse, ['销售分析', '评估结果', '专业评价']);
        const improvements = extractSection(llmResponse, ['改进建议', '销售优化', '建议措施']);
        const reasoning = extractSection(llmResponse, ['评分理由', '分析依据', '判断说明']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          previous_feedback_reviewed: previousFeedback ? '已关注并分析前版本销售反馈' : '首个版本，无销售对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  },

  // 法务经理 - 关注法律合规、合同风险、知识产权
  legal_manager: {
    name: '法务经理',
    role: '你是一位拥有10年科技公司法务经验的资深法务总监，擅长合同审查、风险防控和合规管理。',
    
    evaluationCriteria: [
      '法律合规要求和标准 - 是否符合相关法律法规，合规标准是否明确',
      '合同条款和法律风险 - 合同条款是否完善，是否存在法律风险点',
      '知识产权保护和授权 - 知识产权保护策略是否完善，授权机制是否清晰',
      '数据保护和隐私合规 - 数据处理是否符合隐私法规，是否有保护措施',
      '争议解决和纠纷处理 - 争议解决机制是否完善，纠纷处理预案是否齐全',
      '法律文件和规范管理 - 法律文件是否规范，管理制度是否完善',
      '外部法律服务和咨询 - 是否需要外部法律支持，法律成本是否可控'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('legal_manager')}

**评估任务：**
请基于以下项目法务信息进行专业的法律评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.legal_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **法律分析**：从法律角度识别项目的法律风险和合规要求
3. **风险评估**：评估潜在的法律风险和应对措施
4. **合规建议**：提供法律合规的改进建议

**评估重点：**
- 项目是否涉及特殊的法律风险点，防范措施是否到位
- 合同条款是否完善，是否有遗漏的重要条款
- 数据处理和隐私保护是否符合最新法规要求
- 知识产权保护策略是否有效，是否有侵权风险

请以资深法务专家的身份，给出客观严谨的法律评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        const feedback = extractSection(llmResponse, ['法律分析', '评估结果', '专业评价']);
        const improvements = extractSection(llmResponse, ['改进建议', '合规优化', '建议措施']);
        const reasoning = extractSection(llmResponse, ['评分理由', '分析依据', '判断说明']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          previous_feedback_reviewed: previousFeedback ? '已关注并分析前版本法务反馈' : '首个版本，无法务对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  },

  // 合规经理 - 关注监管要求、行业标准、内控机制
  compliance_manager: {
    name: '合规经理',
    role: '你是一位拥有8年金融科技合规管理经验的合规专家，擅长监管合规、风险控制和内控体系建设。',
    
    evaluationCriteria: [
      '监管要求和行业标准的符合性 - 是否符合相关监管要求，行业标准是否达标',
      '合规风险识别和评估 - 合规风险识别是否全面，评估机制是否完善',
      '内控体系和流程管理 - 内控体系是否健全，流程管理是否标准化',
      '审计配合和检查准备 - 审计配合机制是否完善，检查准备是否充分',
      '合规培训和员工意识 - 合规培训是否到位，员工合规意识是否强化',
      '违规事件的处理和预防 - 违规处理机制是否完善，预防措施是否有效',
      '合规成本和效益分析 - 合规投入是否合理，防控效果是否显著'
    ],

    prompt: (currentVersion, previousFeedback) => `
${getRole('compliance_manager')}

**评估任务：**
请基于以下项目合规信息进行专业的合规评估，给出0-10分的评分并提供详细反馈。

**当前版本内容：**
${JSON.stringify(currentVersion, null, 2)}

**前版本反馈回顾：**
${previousFeedback || '这是第一个版本，没有前版本反馈。'}

**评分标准：**
${supervisorPrompts.compliance_manager.evaluationCriteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

**评估要求：**
1. **评分**：给出0-10分的具体分数（小数点后1位）
2. **合规分析**：从合规角度分析项目的监管风险和合规要求
3. **风险评估**：评估合规风险等级和防控措施的有效性
4. **优化建议**：提供合规管理的改进和优化建议

**评估重点：**
- 项目涉及的监管要求是否明确，合规标准是否制定
- 内控制度是否健全，执行监督是否到位
- 合规风险是否有有效的识别、评估和应对机制
- 合规投入和防控效果是否匹配，是否有优化空间

请以资深合规专家的身份，给出客观专业的合规评估。
    `,

    outputFormat: {
      parse: (llmResponse) => {
        const scoreMatch = llmResponse.match(/评分[：:]\s*(\d+\.?\d*)/);
        const score = scoreMatch ? parseFloat(scoreMatch[1]) : 0;
        
        const feedback = extractSection(llmResponse, ['合规分析', '评估结果', '专业评价']);
        const improvements = extractSection(llmResponse, ['改进建议', '合规优化', '建议措施']);
        const reasoning = extractSection(llmResponse, ['评分理由', '分析依据', '判断说明']);
        
        return {
          score: Math.max(0, Math.min(10, score)),
          feedback: feedback || llmResponse,
          improvements: improvements,
          reasoning: reasoning,
          previous_feedback_reviewed: previousFeedback ? '已关注并分析前版本合规反馈' : '首个版本，无合规对比',
          improvement_acknowledged: analyzeImprovementAcknowledgment(llmResponse, previousFeedback)
        };
      }
    }
  }
};

// 辅助函数
function getRole(supervisorType) {
  return supervisorPrompts[supervisorType]?.role || '';
}

function extractSection(text, sectionNames) {
  for (const sectionName of sectionNames) {
    const regex = new RegExp(`${sectionName}[：:]([\\s\\S]*?)(?=${sectionNames.join('|')}|\\n\\n|$)`, 'i');
    const match = text.match(regex);
    if (match && match[1]) {
      return match[1].trim();
    }
  }
  return null;
}

function analyzeImprovementAcknowledgment(currentResponse, previousFeedback) {
  if (!previousFeedback) return '首个版本，无前版本对比';
  
  // 检查当前版本是否回应了前版本的反馈
  const response = currentResponse.toLowerCase();
  const feedback = previousFeedback.toLowerCase();
  
  if (response.includes('改进') || response.includes('优化') || response.includes('完善')) {
    if (feedback.includes('问题') || feedback.includes('不足') || feedback.includes('需要')) {
      return '已针对前版本问题进行改进';
    }
  }
  
  return '已关注前版本反馈';
}