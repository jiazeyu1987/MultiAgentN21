# 动态版本升级算法设计

## 核心升级流程

### 1. 迭代循环逻辑
```
V1版本生成 → [监督者1评分+优化方向] → [监督者2评分+优化方向] → ... → [监督者N评分+优化方向] 
→ 执行智能体基于所有反馈生成V2版本 → 重复直到所有监督者≥8分
```

### 2. 算法核心组件

#### 2.1 监督者评分系统
```typescript
interface SupervisorEvaluation {
  supervisor_type: string;  // 监督者类型
  score: number;           // 0-10分评分
  feedback: string;        // 详细反馈
  improvements: string[];  // 具体改进建议
  reasoning: string;       // 评分理由
  is_approved: boolean;    // 是否通过（≥8分）
}

async function evaluateVersionWithSupervisors(
  version: TaskVersion,
  supervisors: string[],
  previousFeedback?: PreviousFeedback[]
): Promise<SupervisorEvaluation[]> {
  
  // 并行调用所有监督者进行独立评分
  const evaluations = await Promise.all(
    supervisors.map(async (supervisorType) => {
      const prompt = buildSupervisorPrompt(supervisorType, version, previousFeedback);
      const llmResponse = await callLLM(prompt);
      return parseSupervisorResponse(llmResponse, supervisorType);
    })
  );
  
  return evaluations;
}
```

#### 2.2 执行智能体升级逻辑
```typescript
async function generateNextVersion(
  currentVersion: TaskVersion,
  allEvaluations: SupervisorEvaluation[],
  requirement: string
): Promise<TaskVersion> {
  
  // 汇总所有监督者的改进建议
  const consolidatedImprovements = consolidateFeedback(allEvaluations);
  
  const upgradePrompt = `
    你是一位专业的产品执行智能体。
    
    原始需求：${requirement}
    
    当前版本：
    ${JSON.stringify(currentVersion.content, null, 2)}
    
    监督者反馈汇总：
    ${JSON.stringify(consolidatedImprovements, null, 2)}
    
    请基于所有监督者的建议，生成一个改进的版本。
    要求：
    1. 解决所有监督者提出的问题
    2. 保持原有优点和核心功能
    3. 提升整体质量和完整性
    4. 返回格式与原版本一致
  `;
  
  const llmResponse = await callLLM(upgradePrompt);
  return parseNewVersion(llmResponse, currentVersion.version_number + 1);
}
```

#### 2.3 迭代控制逻辑
```typescript
function shouldContinueIteration(evaluations: SupervisorEvaluation[]): {
  shouldContinue: boolean;
  allApproved: boolean;
  minScore: number;
  averageScore: number;
} {
  
  const scores = evaluations.map(e => e.score);
  const approved = evaluations.map(e => e.is_approved);
  
  return {
    shouldContinue: !approved.every(isApproved => isApproved), // 只要有未通过的就要继续
    allApproved: approved.every(isApproved => isApproved),     // 所有都通过
    minScore: Math.min(...scores),                             // 最低分
    averageScore: scores.reduce((sum, score) sum + score, 0) / scores.length
  };
}
```

### 3. 监督者提示词适配

#### 3.1 提示词模板
每个监督者有自己的评估标准，使用 `supervisor-prompts.js` 中的提示词系统：

```typescript
function buildSupervisorPrompt(
  supervisorType: string, 
  version: TaskVersion, 
  previousFeedback?: PreviousFeedback[]
): string {
  
  const supervisorConfig = supervisorPrompts[supervisorType];
  if (!supervisorConfig) {
    throw new Error(`未知的监督者类型: ${supervisorType}`);
  }
  
  return supervisorConfig.prompt(
    version.content, 
    previousFeedback ? JSON.stringify(previousFeedback) : null
  );
}
```

#### 3.2 响应解析
```typescript
function parseSupervisorResponse(
  llmResponse: string, 
  supervisorType: string
): SupervisorEvaluation {
  
  const supervisorConfig = supervisorPrompts[supervisorType];
  return supervisorConfig.outputFormat.parse(llmResponse);
}
```

### 4. 数据库设计优化

#### 4.1 版本迭代记录
```sql
-- 增强 feedback_records 表结构
ALTER TABLE feedback_records ADD COLUMN supervisor_type TEXT;
ALTER TABLE feedback_records ADD COLUMN score DECIMAL(3,1);
ALTER TABLE feedback_records ADD COLUMN improvements JSONB;
ALTER TABLE feedback_records ADD COLUMN reasoning TEXT;

-- 添加迭代控制表
CREATE TABLE iteration_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collaboration_session_id UUID NOT NULL,
  iteration_number INTEGER NOT NULL,
  version_id UUID NOT NULL,
  supervisor_evaluations JSONB NOT NULL,  -- 所有监督者的评估结果
  status TEXT DEFAULT 'evaluating',       -- 'evaluating', 'upgrading', 'completed'
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### 4.2 状态管理
```typescript
interface CollaborationSession {
  id: string;
  current_iteration: number;     // 当前迭代轮次
  current_version: number;       // 当前版本号
  selected_supervisors: string[]; // 选择的监督者
  status: 'initializing' | 'evaluating' | 'upgrading' | 'completed' | 'failed';
  min_score_threshold: number;   // 通过阈值（默认8分）
  max_iterations: number;        // 最大迭代次数
}
```

### 5. 错误处理和边界情况

#### 5.1 API调用失败
- 单个监督者API失败不影响其他监督者评估
- 失败时使用默认评分和通用反馈
- 记录详细错误日志供调试

#### 5.2 LLM解析失败
- 提供JSON解析兜底机制
- 提取关键信息的正则匹配
- 解析失败时使用保守评分

#### 5.3 迭代限制
- 默认最大迭代10次
- 超过限制时使用当前最佳版本
- 记录迭代终止原因

### 6. 性能优化

#### 6.1 并行评估
- 多个监督者同时进行LLM调用
- 减少总体等待时间
- 合理的API调用频率控制

#### 6.2 缓存机制
- 相同内容的评估结果缓存
- 避免重复的LLM调用
- 智能缓存失效策略

#### 6.3 分段处理
- 大版本内容分段处理
- 减少单次LLM调用token消耗
- 分段结果的智能整合

### 7. 监控和日志

#### 7.1 评估指标
- 每轮迭代的平均分变化
- 监督者评分一致性分析
- 迭代收敛速度统计

#### 7.2 调试信息
- 详细的API调用日志
- LLM响应原始内容
- 每个版本的改进历史

## 实施优先级

1. **核心算法实现** (高优先级)
   - 监督者并行评估逻辑
   - 执行智能体升级逻辑  
   - 迭代控制机制

2. **数据库增强** (高优先级)
   - 反馈表结构优化
   - 迭代历史表创建

3. **错误处理** (中优先级)
   - API失败兜底机制
   - LLM解析容错处理

4. **性能优化** (低优先级)
   - 并行调用优化
   - 缓存机制实现
   - 监控指标收集
