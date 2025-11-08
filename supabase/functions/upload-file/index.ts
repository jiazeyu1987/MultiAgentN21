Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { fileData, fileName, fileType, projectId } = await req.json();

        if (!fileData || !fileName || !projectId) {
            throw new Error('Missing required fields: fileData, fileName, projectId');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Supabase configuration missing');
        }

        // 从base64数据中提取实际内容
        let binaryData;
        let mimeType = fileType;
        
        if (fileData.startsWith('data:')) {
            const parts = fileData.split(',');
            mimeType = parts[0].split(':')[1].split(';')[0];
            const base64Data = parts[1];
            binaryData = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        } else {
            // 假设是纯base64
            binaryData = Uint8Array.from(atob(fileData), c => c.charCodeAt(0));
        }

        // 生成存储路径
        const timestamp = Date.now();
        const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
        const storagePath = `${projectId}/${timestamp}-${sanitizedFileName}`;

        // 上传到Supabase Storage
        const uploadResponse = await fetch(
            `${supabaseUrl}/storage/v1/object/project-files/${storagePath}`,
            {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'Content-Type': mimeType || 'application/octet-stream',
                    'x-upsert': 'true'
                },
                body: binaryData
            }
        );

        if (!uploadResponse.ok) {
            const errorText = await uploadResponse.text();
            throw new Error(`Upload failed: ${errorText}`);
        }

        // 获取公共URL
        const publicUrl = `${supabaseUrl}/storage/v1/object/public/project-files/${storagePath}`;

        // 保存文件记录到数据库
        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/project_files`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                project_id: projectId,
                file_name: fileName,
                file_url: publicUrl,
                file_type: mimeType,
                file_size: binaryData.length
            })
        });

        if (!insertResponse.ok) {
            const errorText = await insertResponse.text();
            throw new Error(`Database insert failed: ${errorText}`);
        }

        const fileRecord = await insertResponse.json();

        return new Response(JSON.stringify({
            data: {
                publicUrl,
                fileRecord: fileRecord[0],
                message: 'File uploaded successfully'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('File upload error:', error);

        const errorResponse = {
            error: {
                code: 'FILE_UPLOAD_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
