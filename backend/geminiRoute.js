const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

// Initialize Gemini client
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn('GEMINI_API_KEY not set. Gemini endpoints will fail until you configure it.');
}
const modelName = process.env.MODEL_NAME || 'gemini-1.5-flash';
let genAI;
try {
  genAI = new GoogleGenerativeAI(apiKey);
} catch (e) {
  console.error('Failed to init GoogleGenerativeAI:', e.message);
}

// POST /chat  { message: string, history?: [{role, parts:[{text}]}] }
router.post('/', async (req, res) => {
  try {
    if (!genAI) return res.status(500).json({ error: 'Gemini client not initialized' });
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ error: 'message is required' });
    const model = genAI.getGenerativeModel({ model: modelName });
    const chat = model.startChat({ history });
    const result = await chat.sendMessage(message);
    const reply = result.response.text();
    res.json({ reply });
  } catch (err) {
    console.error('Gemini chat error:', err);
    res.status(500).json({ error: 'Failed to get response' });
  }
});

module.exports = router;
