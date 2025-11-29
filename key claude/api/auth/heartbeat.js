// api/auth/heartbeat.js
// Endpoint để check API còn hoạt động không
// URL: https://your-project.vercel.app/api/auth/heartbeat

export default async function handler(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Trả về status OK
  return res.status(200).json({
    status: 'ok',
    message: 'API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime() // Số giây API đã chạy
  });
}

// ============================================
// SỬ DỤNG:
// ============================================
// Roblox script có thể gọi trước khi verify
// để check API có online không

/*
-- Trong Lua:
local success, response = pcall(function()
  return HttpService:GetAsync(
    "https://your-project.vercel.app/api/auth/heartbeat"
  )
end)

if success then
  local data = HttpService:JSONDecode(response)
  print("✅ API online:", data.message)
else
  warn("❌ API offline hoặc không kết nối được")
end
*/