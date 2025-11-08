# 当前系统评分问题分析与LLM评分设计

## 当前系统的错误

### 硬编码评分算法（问题所在）
```typescript
// 第224-232行：错误的硬编码评分
const progressRatio = (i - 1) / (maxIterations - 1);
const complexityBonus = i * 0.1; 
const supervisorFactor = getSupervisorScoringFactor(supervisor, i);
const randomFactor = (Math.random() - 0.5) * 0.3;

let score = 3.5 + progressRatio * 5.5 + complexityBonus + supervisorFactor + randomFactor;
```

**问题：**
1. **不是LLM评分**：纯数学公式计算，不涉及LLM
2. **没有专业判断**：算法不知道什么是好的产品设计
3. **没有版本对比**：评分不基于前版本的改进情况
4. **监督者身份缺失**：每个监督者的专业视角没有体现

## 正确的LLM评分设计

### 监督者评分机制

每个监督者应该有自己的专业提示词，基于：

**输入材料：**
- 当前版本内容（项目计划详情）
- 前一个版本的反馈和不足
- 监督者的专业角色和评估标准

**监督者专业提示词：**

```typescript
const supervisorPrompts = {
    'product_manager': `
        你是一位资深产品经理，拥有10年以上的B2B SaaS产品管理经验。
        
        请基于以下信息对产品计划进行专业评分（0-10分）：
        
        当前版本内容：{currentVersion}
        
        评分标准：
        - 需求分析的深度和准确性
        - 用户研究和画像的完善程度
        - 产品功能和用户体验的合理性
        - 市场定位和商业模式的清晰度
        - 产品路线图和优先级规划
        
        评分要求：
        1. 给出0-10分的具体分数
        2. 说明评分理由和主要关注点
        3. 指出需要改进的具体方面
        4. 提供专业的改进建议
        
        你的专业判断应该基于：
        - 市场需求与产品功能的匹配度
        - 用户体验设计的完整性
        - 产品策略的可执行性
        - 商业价值的实现路径
    `,
    
    'tech_manager': `
        你是一位资深技术总监，拥有10年以上的全栈开发和架构设计经验。
        
        请基于以下信息对技术方案进行专业评分（0-10分）：
        
        当前版本内容：{currentVersion}
        
        评分标准：
        - 技术选型的合理性和前瞻性
        - 系统架构的可扩展性和稳定性
        - 安全性设计的完整性
        - 性能优化和可维护性
        - 技术风险识别和应对方案
        
        评分要求：
        1. 给出0-10分的具体分数
        2. 分析技术方案的优缺点
        3. 指出技术风险和挑战
        4. 提供技术改进建议
    `,
    
    'project_manager': `
        你是一位资深项目经理，拥有10年以上的敏捷项目管理经验。
        
        请基于以下信息对项目管理计划进行专业评分（0-10分）：
        
        当前版本内容：{currentVersion}
        
        评分标准：
        - 项目范围和目标的可衡量性
        - 时间规划和里程碑的合理性
        - 资源配置和人员安排的可行性
        - 风险识别和应对措施的完整性
        - 项目执行流程和监控机制
        
        评分要求：
        1. 给出0-10分的具体分数
        2. 评估项目计划的执行可行性
        3. 识别潜在的项目风险点
        4. 提供项目管理优化建议
    `,
    
    'finance_manager': `
        你是一位资深财务经理，拥有10年以上的科技公司财务管理经验。
        
        请基于以下信息对项目财务规划进行专业评分（0-10分）：
        
        当前版本内容：{currentVersion}
        
        评分标准：
        - 预算规划的准确性和合理性
        - 成本控制的策略和措施
        - ROI预期和盈利模型的可行性
        - 资金流管理计划
        - 财务风险识别和管控
        
        评分要求：
        1. 给出0-10分的具体分数
        2. 分析成本效益比和投资回报
        3. 评估财务风险和资金压力
        4. 提供财务优化建议
    `
    // ... 其他监督者
};
```

### 评分工作流程

**第一步：收集版本内容**
```typescript
const currentVersionContent = {
    version: i,
    summary: version.summary,
    tasks: version.tasks.map(task => ({
        title: task.title,
        description: task.description,
        priority: task.priority,
        estimated_days: task.estimated_days
    })),
    total_estimated_days: version.total_estimated_days
};
```

**第二步：构建评分提示词**
```typescript
function buildScoringPrompt(supervisor, currentVersion, previousFeedback = null) {
    const basePrompt = supervisorPrompts[supervisor];
    
    let enhancedPrompt = basePrompt
        .replace('{currentVersion}', JSON.stringify(currentVersion, null, 2));
        
    if (previousFeedback) {
        enhancedPrompt += `
        
        前版本反馈回顾：
        ${previousFeedback}
        
        请特别关注：
        - 当前版本是否解决了前版本的不足
        - 改进的程度是否满足专业标准
        - 还有什么遗留问题需要继续优化
        `;
    }
    
    return enhancedPrompt;
}
```

**第三步：LLM评分调用**
```typescript
async function supervisorLLMScoring(supervisor, currentVersion, previousFeedback = null) {
    const prompt = buildScoringPrompt(supervisor, currentVersion, previousFeedback);
    
    // 这里调用OpenAI/Anthropic API进行真实评分
    const response = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [
            {
                role: "system",
                content: "你是一位专业的项目监督者，需要对项目计划进行客观、准确的评分。"
            },
            {
                role: "user", 
                content: prompt
            }
        ],
        max_tokens: 1000,
        temperature: 0.1
    });
    
    // 解析LLM返回的评分结果
    const result = parseLLMScore(response.choices[0].message.content);
    
    return {
        score: result.score,
        feedback: result.feedback,
        improvements: result.improvements,
        reasoning: result.reasoning
    };
}
```

## 新的版本升级流程

### 版本间真实迭代
1. **V1生成** → 监督者LLM评分 → 记录反馈
2. **V2生成** → 基于V1反馈，监督者LLM评分 → 记录反馈
3. **V3生成** → 基于V2反馈，监督者LLM评分 → 记录反馈
4. **继续迭代** → 直到达到专业标准

### 数据库设计（用于状态管理）
```sql
-- 监督者评分记录表
CREATE TABLE supervisor_evaluations (
    id SERIAL PRIMARY KEY,
    version_id VARCHAR(50) NOT NULL,
    supervisor_type VARCHAR(50) NOT NULL,
    score DECIMAL(3,1) NOT NULL,
    feedback TEXT NOT NULL,
    improvements TEXT,
    reasoning TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- 版本迭代记录表
CREATE TABLE version_iterations (
    id SERIAL PRIMARY KEY,
    project_id VARCHAR(100) NOT NULL,
    version_number INTEGER NOT NULL,
    content JSONB NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT NOW(),
    previous_version_id INTEGER REFERENCES version_iterations(id)
);
```

## 实现要点

1. **真正LLM参与**：每个监督者的评分由LLM生成
2. **专业提示词**：每个监督者有基于其专业背景的评估标准
3. **版本对比**：评分考虑前版本的不足和当前版本的改进
4. **持续改进**：每次评分都会产生具体的改进建议
5. **状态管理**：需要数据库来管理版本历史和评估记录

这样的设计才能实现真正的"多智能体协作"，而不是硬编码的数学公式。