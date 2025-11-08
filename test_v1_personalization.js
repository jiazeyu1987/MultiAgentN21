// 测试 V1 版本个性化生成
const testV1Personalization = async () => {
    const testCases = [
        {
            name: "电商平台开发",
            requirement: "开发一个B2C电商平台，包含商品管理、购物车、订单系统、支付集成、用户管理、库存管理等功能，支持PC和移动端"
        },
        {
            name: "在线教育系统", 
            requirement: "构建在线教育平台，支持视频课程、直播课堂、作业提交、考试系统、学习进度跟踪、师生互动等功能"
        },
        {
            name: "企业管理系统",
            requirement: "开发企业ERP系统，包含财务管理、人力资源、项目管理、客户服务、报表分析等模块"
        }
    ];

    const SUPABASE_URL = 'https://yfcsmgqbuacpznklxiux.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3NtZ3FidWFjcHpua2x4aXV4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjA0NTc0MCwiZXhwIjoyMDc3NjIxNzQwfQ.4vU4UXPUySdcQ7F3fbVt4YOGlFSnQ_8e4C6hrMjNqHI';

    for (const testCase of testCases) {
        console.log(`\n=== 测试用例: ${testCase.name} ===`);
        console.log(`需求: ${testCase.requirement}`);
        
        try {
            const response = await fetch(`${SUPABASE_URL}/functions/v1/start-collaboration-llm`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${SUPABASE_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    projectId: `test-${testCase.name}-${Date.now()}`,
                    requirement: testCase.requirement,
                    supervisors: ['产品经理', '项目经理', '技术经理']
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            console.log(`✅ 成功生成版本 (迭代次数: ${result.iterationSummary.total_iterations})`);
            
            // 分析V1版本
            const v1Version = result.versions.find(v => v.version_number === 1);
            if (v1Version && v1Version.content.tasks) {
                console.log(`\n📋 V1版本任务数量: ${v1Version.content.tasks.length}`);
                console.log("🎯 V1任务列表:");
                v1Version.content.tasks.forEach((task, index) => {
                    console.log(`   ${index + 1}. ${task.title} (${task.priority}, ${task.estimated_days}天)`);
                    console.log(`      ${task.description}`);
                });
                
                // 检查是否包含项目特定的关键词
                const taskText = v1Version.content.tasks.map(t => t.title + t.description).join(' ').toLowerCase();
                const requirementText = testCase.requirement.toLowerCase();
                
                const keywords = {
                    '电商': ['商品', '购物车', '订单', '支付', '库存'],
                    '教育': ['课程', '视频', '学习', '作业', '考试', '课堂'],
                    '企业': ['财务', '人力', '管理', '报表', '服务']
                };
                
                let matchedKeywords = [];
                for (const [category, words] of Object.entries(keywords)) {
                    if (taskText.includes(category) || requirementText.includes(category)) {
                        matchedKeywords = matchedKeywords.concat(words.filter(word => taskText.includes(word)));
                    }
                }
                
                if (matchedKeywords.length > 0) {
                    console.log(`✨ 任务包含项目特定关键词: ${[...new Set(matchedKeywords)].join(', ')}`);
                } else {
                    console.log("⚠️ 任务相对通用，未充分体现项目特色");
                }
            }
            
        } catch (error) {
            console.error(`❌ 测试失败: ${error.message}`);
        }
        
        // 防止请求过于频繁
        await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    console.log("\n=== V1个性化测试完成 ===");
};

// 运行测试
testV1Personalization().catch(console.error);
