const express = require("express");
const router = express.Router();
const { HfInference } = require("@huggingface/inference");
const dotenv = require("dotenv");
dotenv.config();

const hf = new HfInference(process.env.HUGGINGFACE_API_KEY);

// Route: POST /chat  (HuggingFace model)
// Accepts: { message: string, history?: [{role:'user'|'assistant', content:string}] }
router.post('/', async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message) return res.status(400).json({ error: 'Message is required' });

    // Build messages array for chatCompletion (multi-turn)
    const messages = [
      ...history.map(h => ({
        role: h.role === 'assistant' ? 'assistant' : 'user',
        content: [{ type: 'text', text: h.content || h.text || '' }]
      })),
      { role: 'user', content: [{ type: 'text', text: message }] }
    ];

    const result = await hf.chatCompletion({
      model: 'HuggingFaceH4/zephyr-7b-beta',
      messages,
      max_tokens: 500,
      temperature: 0.7
    });

    const reply = result?.choices?.[0]?.message?.content?.[0]?.text || 'No response';
    res.json({ reply });
  } catch (error) {
    console.error('Error from model:', error);
    // Fallback: try basic text generation with a different model if available
    if (error.message?.includes('not supported')) {
      try {
        const alt = await hf.textGeneration({
          model: 'mistralai/Mistral-7B-Instruct-v0.2',
          inputs: message,
          parameters: { max_new_tokens: 300 }
        });
        const altReply = alt.generated_text || alt[0]?.generated_text;
        return res.json({ reply: altReply || 'Model fallback returned empty.' });
      } catch (e2) {
        console.error('Fallback model also failed:', e2);
      }
    }
    res.status(500).json({ error: 'Model request failed.' });
  }
});

module.exports = router;
