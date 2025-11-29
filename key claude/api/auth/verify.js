import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

function hashHWID(hwid) {
  return crypto.createHash('sha256').update(hwid).digest('hex');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { apiKey, hwid } = req.body;

  // Tìm key
  const { data: keyData, error } = await supabase
    .from('api_keys')
    .select('*')
    .eq('key', apiKey)
    .single();

  if (error || !keyData) {
    return res.status(401).json({ 
      success: false, 
      error: 'Invalid API key' 
    });
  }

  // Kiểm tra expired
  if (Date.now() > keyData.expires_at) {
    return res.status(401).json({ 
      success: false, 
      error: 'API key expired' 
    });
  }

  // Kiểm tra active
  if (!keyData.active) {
    return res.status(401).json({ 
      success: false, 
      error: 'API key disabled' 
    });
  }

  const hashedHWID = hashHWID(hwid);

  // HWID lock
  if (!keyData.hwid) {
    await supabase
      .from('api_keys')
      .update({ 
        hwid: hashedHWID, 
        first_used: Date.now() 
      })
      .eq('key', apiKey);
  } else if (keyData.hwid !== hashedHWID) {
    return res.status(403).json({ 
      success: false, 
      error: 'HWID mismatch' 
    });
  }

  // Update usage
  await supabase
    .from('api_keys')
    .update({ 
      usage_count: keyData.usage_count + 1,
      last_used: Date.now()
    })
    .eq('key', apiKey);

  const remainingDays = Math.ceil(
    (keyData.expires_at - Date.now()) / (24 * 60 * 60 * 1000)
  );

  return res.json({
    success: true,
    username: keyData.username,
    expiresAt: new Date(keyData.expires_at).toISOString(),
    remainingDays
  });
}