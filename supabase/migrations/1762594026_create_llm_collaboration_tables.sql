-- Migration: create_llm_collaboration_tables
-- Created at: 1762594026

-- 基于LLM的多智能体协作系统数据库设计

-- 1. 项目状态表
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_name VARCHAR(255) NOT NULL,
    project_description TEXT,
    current_version INTEGER DEFAULT 1,
    target_version INTEGER DEFAULT 8,
    status VARCHAR(50) DEFAULT 'active', -- active, completed, paused
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    completed_at TIMESTAMP
);

-- 2. 版本迭代记录表
CREATE TABLE version_iterations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL,
    content JSONB NOT NULL, -- 版本的具体内容（任务、描述等）
    status VARCHAR(50) DEFAULT 'generated', -- generated, approved, rejected, needs_revision
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    previous_version_id UUID REFERENCES version_iterations(id),
    
    -- 确保每个项目的版本号唯一
    UNIQUE(project_id, version_number)
);

-- 3. 监督者评分记录表
CREATE TABLE supervisor_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    version_id UUID REFERENCES version_iterations(id) ON DELETE CASCADE,
    supervisor_type VARCHAR(50) NOT NULL, -- product_manager, tech_manager, etc.
    supervisor_name VARCHAR(100) NOT NULL, -- 产品经理、技术经理等
    
    -- LLM评分结果
    score DECIMAL(3,1) NOT NULL, -- 0.0 - 10.0
    feedback TEXT NOT NULL, -- 监督者反馈
    improvements TEXT, -- 改进建议
    reasoning TEXT, -- 评分理由
    
    -- 版本对比信息
    previous_feedback_reviewed TEXT, -- 监督者是否关注了前版本的反馈
    improvement_acknowledged TEXT, -- 当前版本改进是否被认可
    
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    
    -- 确保每个监督者对每个版本只能评分一次
    UNIQUE(version_id, supervisor_type)
);

-- 4. 消息记录表（用于记录多智能体对话）
CREATE TABLE collaboration_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    version_id UUID REFERENCES version_iterations(id) ON DELETE CASCADE,
    message_id VARCHAR(100) NOT NULL, -- msg-1, msg-2, etc.
    role VARCHAR(50) NOT NULL, -- specialist, supervisor
    supervisor_type VARCHAR(50), -- 当role为supervisor时
    content TEXT NOT NULL,
    message_type VARCHAR(50) DEFAULT 'plan_proposal', -- plan_proposal, evaluation, acknowledgment
    created_at TIMESTAMP DEFAULT NOW()
);

-- 5. 协作会话总结表
CREATE TABLE collaboration_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    version_id UUID REFERENCES version_iterations(id) ON DELETE CASCADE,
    
    -- 整体评估
    overall_score DECIMAL(3,1), -- 所有监督者的平均分
    consensus_reached BOOLEAN DEFAULT FALSE, -- 是否达成共识
    ready_for_next BOOLEAN DEFAULT FALSE, -- 是否准备生成下一版本
    
    -- 改进总结
    key_improvements TEXT, -- 关键改进点
    remaining_issues TEXT, -- 剩余问题
    next_version_focus TEXT, -- 下一版本重点
    
    created_at TIMESTAMP DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_version_iterations_project_id ON version_iterations(project_id);
CREATE INDEX idx_version_iterations_number ON version_iterations(project_id, version_number);
CREATE INDEX idx_supervisor_evaluations_version_id ON supervisor_evaluations(version_id);
CREATE INDEX idx_supervisor_evaluations_supervisor_type ON supervisor_evaluations(supervisor_type);
CREATE INDEX idx_collaboration_messages_project_id ON collaboration_messages(project_id);
CREATE INDEX idx_collaboration_summaries_project_id ON collaboration_summaries(project_id);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为需要的表添加更新时间触发器
CREATE TRIGGER update_projects_updated_at 
    BEFORE UPDATE ON projects 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_version_iterations_updated_at 
    BEFORE UPDATE ON version_iterations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_supervisor_evaluations_updated_at 
    BEFORE UPDATE ON supervisor_evaluations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 辅助视图：获取项目当前状态
CREATE VIEW project_current_status AS
SELECT 
    p.id as project_id,
    p.project_name,
    p.current_version,
    p.target_version,
    p.status,
    COUNT(vi.id) as versions_created,
    COUNT(se.id) as evaluations_made,
    AVG(se.score) as average_score,
    MAX(se.score) as highest_score
FROM projects p
LEFT JOIN version_iterations vi ON p.id = vi.project_id
LEFT JOIN supervisor_evaluations se ON vi.id = se.version_id
GROUP BY p.id, p.project_name, p.current_version, p.target_version, p.status;

-- 辅助视图：获取版本评估详情
CREATE VIEW version_evaluation_details AS
SELECT 
    vi.id as version_id,
    vi.project_id,
    vi.version_number,
    vi.status as version_status,
    vi.created_at as version_created_at,
    se.supervisor_type,
    se.supervisor_name,
    se.score,
    se.feedback,
    se.improvements,
    se.reasoning,
    se.previous_feedback_reviewed,
    se.improvement_acknowledged
FROM version_iterations vi
JOIN supervisor_evaluations se ON vi.id = se.version_id
ORDER BY vi.project_id, vi.version_number, se.supervisor_type;;