const { answerQuestion } = require('../services/chatService');
const { asyncHandler, httpError } = require('../utils/helpers');

exports.ask = asyncHandler(async (req, res) => {
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';
  if (!message) throw httpError(400, 'Please type a question');
  if (message.length > 500) throw httpError(400, 'Question is too long (max 500 characters)');

  const history = Array.isArray(req.body.history)
    ? req.body.history
        .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string')
        .slice(-6)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    : [];

  try {
    const result = await answerQuestion(req.user, message, history);
    res.json(result);
  } catch (err) {
    console.error('Chat error:', err.message);
    if (err.status === 429) {
      throw httpError(429, 'The AI is busy right now. Please try again in a minute.');
    }
    throw httpError(502, 'The assistant could not answer right now. Please try again.');
  }
});