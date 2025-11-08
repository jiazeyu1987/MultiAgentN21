const testData = {
  projectId: "28d5b76a-f065-4710-8984-0f2bcc65f248",
  requirement: "开发一个在线任务管理系统",
  fileUrls: []
};

fetch('https://yfcsmgqbuacpznklxiux.supabase.co/functions/v1/start-collaboration-mock', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3NtZ3FidWFjcHpua2x4aXV4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIwNDU3NDAsImV4cCI6MjA3NzYyMTc0MH0._byEOY2yeZn36iujnvypuGejzUOpHOCrtSJLSk60PN4'
  },
  body: JSON.stringify(testData)
})
.then(response => {
  console.log('Status:', response.status);
  return response.text();
})
.then(data => {
  console.log('Response:', data);
})
.catch(error => {
  console.error('Error:', error);
});