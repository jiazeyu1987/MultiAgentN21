const { createClient } = require('@supabase/supabase-js');
const crypto = require('crypto');

const supabaseUrl = 'https://yfcsmgqbuacpznklxiux.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3NtZ3FidWFjcHpua2x4aXV4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjA0NTc0MCwiZXhwIjoyMDc3NjIxNzQwfQ.4vU4UXPUySdcQ7F3fbVt4YOGlFSnQ_8e4C6hrMjNqHI';

const supabase = createClient(supabaseUrl, supabaseKey);

// 测试不同项目类型的V1任务生成
const testProjects = [
    {
        name: '在线教育系统',
        requirement: `
开发一个综合性在线教育平台，主要功能包括：
1. 课程管理系统：支持课程创建、编辑、分类、搜索
2. 学员管理：用户注册、登录、学员档案、学习进度跟踪
3. 视频播放：支持多种视频格式、播放控制、进度记录
4. 在线作业：作业发布、提交、批改、成绩统计
5. 讨论区：师生互动、问题讨论、答疑
6. 考试系统：题库管理、试卷生成、在线考试、自动评分
7. 支付系统：课程购买、会员服务、优惠券
8. 移动端支持：响应式设计，支持手机和平板访问
技术要求：现代化UI、高并发支持、数据安全
        `,
        projectId: null
    },
    {
        name: '企业ERP系统',
        requirement: `
构建一个企业资源规划(ERP)系统，核心模块包括：
1. 财务模块：账务管理、成本核算、财务报表、资金管理
2. 销售模块：客户关系、销售订单、合同管理、业绩分析
3. 采购模块：供应商管理、采购计划、订单管理、库存对接
4. 库存模块：仓库管理、库存盘点、出入库管理、安全库存
5. 生产模块：生产计划、工艺管理、质检管理、设备维护
6. 人事模块：员工信息、考勤管理、薪资管理、绩效评估
7. 办公模块：审批流程、通知公告、文档管理、通讯录
8. 报表系统：数据分析、可视化图表、决策支持
集成要求：各模块数据互通、权限控制、审计日志
        `,
        projectId: null
    }
];

async function testV1Generation() {
    console.log('开始测试V1任务个性化生成...\n');
    
    for (const project of testProjects) {
        console.log(`=== 测试项目：${project.name} ===`);
        console.log(`项目需求摘要：${project.requirement.substring(0, 200)}...`);
        
        try {
            // 生成随机项目ID
            const projectId = crypto.randomUUID();
            project.projectId = projectId;
            
            console.log(`项目ID：${projectId}`);
            
            // 调用开始协作API
            const response = await fetch('https://yfcsmgqbuacpznklxiux.supabase.co/functions/v1/start-collaboration-llm', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${supabaseKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    projectId: projectId,
                    requirement: project.requirement.trim(),
                    supervisors: ['产品经理', '项目经理', '技术经理']
                })
            });

            if (!response.ok) {
                const errorText = await response.text();
                console.error(`❌ API调用失败: ${response.status}`);
                console.error('错误详情:', errorText);
                console.log();
                continue;
            }

            const result = await response.json();
            
            if (!result.success) {
                console.error('❌ API返回错误:', result.error);
                console.log();
                continue;
            }

            console.log('✅ V1版本生成成功！');
            console.log(`版本信息：V${result.versions[0].version_number}`);
            console.log(`任务数量：${result.versions[0].content.tasks?.length || 0}个任务`);
            
            // 分析V1任务内容
            if (result.versions[0].content.tasks) {
                console.log('\n📋 V1个性化任务列表：');
                result.versions[0].content.tasks.forEach((task, index) => {
                    console.log(`${index + 1}. ${task.title} (优先级: ${task.priority}, 预计: ${task.estimated_days}天)`);
                    console.log(`   描述: ${task.description.substring(0, 100)}...`);
                    console.log();
                });
                
                // 验证任务个性化程度
                const tasks = result.versions[0].content.tasks;
                const isPersonalized = tasks.some(task => {
                    const title = task.title.toLowerCase();
                    const desc = task.description.toLowerCase();
                    const requirement = project.requirement.toLowerCase();
                    
                    // 检查任务是否反映项目特点
                    const keywords = {
                        '在线教育系统': ['课程', '学员', '视频', '作业', '考试', '教学', '学习'],
                        '企业ERP系统': ['财务', '采购', '库存', '销售', '生产', '人事', '办公', '客户']
                    };
                    
                    const projectKeywords = keywords[project.name] || [];
                    return projectKeywords.some(keyword => 
                        title.includes(keyword) || desc.includes(keyword)
                    );
                });
                
                if (isPersonalized) {
                    console.log('✅ 任务生成具有项目个性化特征');
                } else {
                    console.log('⚠️ 任务可能未充分体现项目特色');
                }
            } else {
                console.log('❌ V1版本未包含任务列表');
            }
            
            // 检查是否使用了硬编码任务
            const hasHardcodedTasks = result.versions[0].content.tasks?.some(task => 
                task.title.includes('需求分析与规划') && 
                task.title.includes('系统架构设计') && 
                task.title.includes('数据库设计')
            );
            
            if (hasHardcodedTasks) {
                console.log('⚠️ 可能仍在使用硬编码的基础任务');
            } else {
                console.log('✅ 未检测到明显的硬编码任务');
            }
            
        } catch (error) {
            console.error(`❌ 测试${project.name}时出错:`, error.message);
        }
        
        console.log('\n' + '='.repeat(80) + '\n');
    }
    
    // 总结
    console.log('🏁 测试完成总结：');
    console.log('- 通过在线教育系统和ERP系统的测试，可以验证V1任务生成是否具有个性化特征');
    console.log('- 个性化任务应该包含项目特有的功能模块和业务逻辑');
    console.log('- 硬编码任务会生成相同的基础任务，不反映具体项目特点');
}

// 运行测试
testV1Generation();