// 测试start-collaboration函数的调试脚本
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://yfcsmgqbuacpznklxiux.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3NtZ3FidWFjcHpua2x4aXV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNDU3NDAsImV4cCI6MjA3NzYyMTc0MH0._byEOY2yeZn36iujnvypuGejzUOpHOCrtSJLSk60PN4';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testCollaboration() {
    try {
        console.log('开始测试协作流程...');
        
        // 创建一个测试项目
        const { data: project, error: projectError } = await supabase
            .from('projects')
            .insert({
                title: '测试项目',
                description: '用于调试协作流程',
                requirement: '开发一个在线购物网站，包含用户注册、商品展示、购物车和支付功能'
            })
            .select()
            .single();
            
        if (projectError) {
            console.error('创建项目失败:', projectError);
            return;
        }
        
        console.log('项目创建成功:', project.id);
        
        // 调用Edge Function
        const response = await fetch(`${supabaseUrl}/functions/v1/start-collaboration`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${supabaseKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                projectId: project.id,
                requirement: '开发一个在线购物网站，包含用户注册、商品展示、购物车和支付功能'
            })
        });
        
        const result = await response.json();
        console.log('Edge Function响应:', JSON.stringify(result, null, 2));
        
        // 检查生成的版本
        const { data: versions, error: versionsError } = await supabase
            .from('task_versions')
            .select('*')
            .eq('project_id', project.id)
            .order('version_number');
            
        if (versionsError) {
            console.error('查询版本失败:', versionsError);
        } else {
            console.log('生成的版本:', versions);
        }
        
        // 检查反馈记录
        const { data: feedbacks, error: feedbackError } = await supabase
            .from('feedback_records')
            .select('*')
            .in('task_version_id', versions.map(v => v.id))
            .order('created_at');
            
        if (feedbackError) {
            console.error('查询反馈失败:', feedbackError);
        } else {
            console.log('反馈记录:', feedbacks);
        }
        
    } catch (error) {
        console.error('测试失败:', error);
    }
}

testCollaboration();