// ============================================
// api/keys/disable.js - Vô hiệu hóa key
// ============================================
import { MongoClient } from 'mongodb';

let cachedClient = null;
let cachedDb = null;

async function connectToDatabase() {
  if (cachedDb) return { client: cachedClient, db: cachedDb };
  const client = await MongoClient.connect(process.env.MONGODB_URI);
  const db = client.db('roblox_script');
  cachedClient = client;
  cachedDb = db;
  return { client, db };
}

export default async function handler(req, res) {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { key } = req.body;
    const { db } = await connectToDatabase();

    const result = await db.collection('apiKeys').updateOne(
      { key },
      { $set: { active: false, disabledAt: Date.now() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Key not found' });
    }

    return res.status(200).json({ 
      success: true, 
      message: 'Key disabled successfully' 
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}