// 比较不同项目类型的V1个性化任务
const testV1Comparison = async () => {
    const testCases = [
        {
            name: "电商平台",
            requirement: "开发一个B2C电商平台，包含商品管理、购物车、订单系统、支付集成、用户管理、库存管理等功能"
        },
        {
            name: "在线教育",
            requirement: "构建在线教育平台，支持视频课程、直播课堂、作业提交、考试系统、学习进度跟踪等功能"
        },
        {
            name: "企业ERP",
            requirement: "开发企业ERP系统，包含财务管理、人力资源、项目管理、客户服务、报表分析等模块"
        }
    ];

    const SUPABASE_URL = 'https://yfcsmgqbuacpznklxiux.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3NtZ3FidWFjcHpua2x4aXV4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjA0NTc0MCwiZXhwIjoyMDc3NjIxNzQwfQ.4vU4UXPUySdcQ7F3fbVt4YOGlFSnQ_8e4C6hrMjNqHI';

    for (const testCase of testCases) {
        console.log(`\n=== 测试: ${testCase.name} ===`);
        
        try {
            const response = await fetch(`${SUPABASE_URL}/functions/v1/start-collaboration-llm`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${SUPABASE_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    requirement: testCase.requirement,
                    supervisors: ["产品经理"]
                })
            });

            if (response.ok) {
                const result = await response.json();
                const v1Tasks = result.versions?.[0]?.content?.tasks || [];
                console.log(`✅ ${testCase.name} - 任务数量: ${v1Tasks.length}`);
                
                // 显示前3个任务
                v1Tasks.slice(0, 3).forEach((task, index) => {
                    console.log(`   ${index + 1}. ${task.title}`);
                });
                
                if (v1Tasks.length === 3) {
                    console.log("   ⚠️  可能使用了默认任务");
                } else {
                    console.log("   ✨ 包含项目特定任务");
                }
            } else {
                console.log(`❌ ${testCase.name} - 请求失败: ${response.status}`);
            }
            
        } catch (error) {
            console.log(`❌ ${testCase.name} - 错误: ${error.message}`);
        }
        
        // 防止请求过于频繁
        await new Promise(resolve => setTimeout(resolve, 3000));
    }
};

testV1Comparison().catch(console.error);
