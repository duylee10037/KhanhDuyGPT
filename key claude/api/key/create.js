// api/keys/create.js
// Tạo API key mới - CHỈ Discord Bot được gọi
// URL: https://your-project.vercel.app/api/keys/create

import { MongoClient } from 'mongodb';
import crypto from 'crypto';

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

// Tạo API key ngẫu nhiên mạnh
function generateAPIKey() {
  return crypto.randomBytes(32).toString('hex'); // 64 ký tự
}

export default async function handler(req, res) {
  // ============================================
  // 1. KIỂM TRA ADMIN KEY
  // ============================================
  const adminKey = req.headers['x-admin-key'];
  
  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(403).json({ 
      success: false,
      error: 'Unauthorized - Invalid admin key' 
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false,
      error: 'Method not allowed' 
    });
  }

  try {
    // ============================================
    // 2. LẤY THÔNG TIN TỪ DISCORD BOT
    // ============================================
    const { discordId, username, duration } = req.body;
    
    if (!discordId || !username) {
      return res.status(400).json({ 
        success: false,
        error: 'Missing required fields: discordId, username' 
      });
    }

    // ============================================
    // 3. TẠO API KEY MỚI
    // ============================================
    const apiKey = generateAPIKey();
    const now = Date.now();
    const durationDays = duration || 30; // Mặc định 30 ngày
    const expiresAt = now + (durationDays * 24 * 60 * 60 * 1000);

    // ============================================
    // 4. LƯU VÀO DATABASE
    // ============================================
    const { db } = await connectToDatabase();
    
    const keyDocument = {
      key: apiKey,
      discordId: discordId,
      username: username,
      createdAt: now,
      expiresAt: expiresAt,
      active: true,
      hwid: null, // Sẽ được lock khi dùng lần đầu
      usageCount: 0,
      lastUsed: null,
      firstUsed: null
    };

    await db.collection('apiKeys').insertOne(keyDocument);

    // ============================================
    // 5. LOG VÀ TRẢ VỀ KẾT QUẢ
    // ============================================
    console.log(`✅ Created key for ${username} (${discordId}) - ${durationDays} days`);

    return res.status(200).json({
      success: true,
      apiKey: apiKey,
      expiresAt: new Date(expiresAt).toISOString(),
      durationDays: durationDays
    });

  } catch (error) {
    console.error('❌ Create key error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
}

// ============================================
// DISCORD BOT GỌI NHƯ THẾ NÀO:
// ============================================
/*
const axios = require('axios');

const response = await axios.post(
  'https://your-project.vercel.app/api/keys/create',
  {
    discordId: '123456789',
    username: 'PlayerName',
    duration: 30 // 30 ngày
  },
  {
    headers: {
      'x-admin-key': 'your-admin-secret-key'
    }
  }
);

console.log('New API Key:', response.data.apiKey);
*/