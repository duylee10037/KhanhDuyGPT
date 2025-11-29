// api/keys/info.js
// Xem thông tin chi tiết của API key
// URL: https://your-project.vercel.app/api/keys/info?key=abc123...

import { MongoClient } from 'mongodb';

let cachedClient = null;
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) {
    return { client: cachedClient, db: cachedDb };
  }
  const client = await MongoClient.connect(process.env.MONGODB_URI);
  const db = client.db('roblox_script');
  cachedClient = client;
  cachedDb = db;
  return { client, db };
}

export default async function handler(req, res) {
  // ============================================
  // KIỂM TRA ADMIN KEY
  // ============================================
  const adminKey = req.headers['x-admin-key'];
  
  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(403).json({ 
      success: false,
      error: 'Unauthorized' 
    });
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ 
      success: false,
      error: 'Method not allowed' 
    });
  }

  try {
    // ============================================
    // LẤY API KEY TỪ QUERY PARAMETER
    // ============================================
    const { key } = req.query;

    if (!key) {
      return res.status(400).json({
        success: false,
        error: 'Missing key parameter'
      });
    }

    // ============================================
    // TÌM KEY TRONG DATABASE
    // ============================================
    const { db } = await connectToDatabase();
    const keyData = await db.collection('apiKeys').findOne({ key });

    if (!keyData) {
      return res.status(404).json({
        success: false,
        error: 'Key not found'
      });
    }

    // ============================================
    // TÍNH TOÁN THÔNG TIN BỔ SUNG
    // ============================================
    const now = Date.now();
    const remainingDays = Math.ceil(
      (keyData.expiresAt - now) / (24 * 60 * 60 * 1000)
    );
    const isExpired = now > keyData.expiresAt;

    // ============================================
    // TRẢ VỀ THÔNG TIN CHI TIẾT
    // ============================================
    return res.status(200).json({
      success: true,
      key: keyData.key,
      username: keyData.username,
      discordId: keyData.discordId,
      createdAt: new Date(keyData.createdAt).toISOString(),
      expiresAt: new Date(keyData.expiresAt).toISOString(),
      remainingDays: isExpired ? 0 : remainingDays,
      isExpired: isExpired,
      active: keyData.active,
      hwidLocked: keyData.hwid !== null,
      usageCount: keyData.usageCount,
      lastUsed: keyData.lastUsed ? new Date(keyData.lastUsed).toISOString() : null,
      firstUsed: keyData.firstUsed ? new Date(keyData.firstUsed).toISOString() : null
    });

  } catch (error) {
    console.error('❌ Info error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}

// ============================================
// DISCORD BOT SỬ DỤNG:
// ============================================
/*
// Command: /checkkey abc123...

const response = await axios.get(
  'https://your-project.vercel.app/api/keys/info',
  {
    params: { key: 'abc123...' },
    headers: { 'x-admin-key': 'admin-secret' }
  }
);

const info = response.data;
console.log(`Username: ${info.username}`);
console.log(`Days left: ${info.remainingDays}`);
console.log(`Usage count: ${info.usageCount}`);
console.log(`HWID locked: ${info.hwidLocked ? 'Yes' : 'No'}`);
*/