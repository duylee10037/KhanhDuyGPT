// ============================================
// api/keys/extend.js - Gia hạn key
// ============================================
export default async function handler(req, res) {
  const adminKey = req.headers['x-admin-key'];
  if (adminKey !== process.env.ADMIN_SECRET_KEY) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { key, days } = req.body;

    if (!days || days <= 0) {
      return res.status(400).json({ error: 'Invalid days value' });
    }

    const { db } = await connectToDatabase();
    const keyData = await db.collection('apiKeys').findOne({ key });

    if (!keyData) {
      return res.status(404).json({ error: 'Key not found' });
    }

    // Thêm số ngày vào thời gian hết hạn hiện tại
    const additionalMs = days * 24 * 60 * 60 * 1000;
    const newExpiresAt = keyData.expiresAt + additionalMs;

    await db.collection('apiKeys').updateOne(
      { key },
      { $set: { expiresAt: newExpiresAt } }
    );

    return res.status(200).json({
      success: true,
      message: `Extended by ${days} days`,
      newExpiresAt: new Date(newExpiresAt).toISOString()
    });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}
