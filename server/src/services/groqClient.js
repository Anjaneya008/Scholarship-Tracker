const axios = require('axios');
const env = require('../config/env');
const { sleep } = require('../utils/helpers');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

function post(body) {
  return axios.post(GROQ_URL, body, {
    headers: {
      Authorization: `Bearer ${env.aiApiKey}`,
      'Content-Type': 'application/json',
    },
    timeout: 90000,
  });
}

function toReadableError(err) {
  if (err.response) {
    const detail = err.response.data && err.response.data.error && err.response.data.error.message;
    const e = new Error(`Groq error ${err.response.status}: ${detail || err.message}`);
    e.status = err.response.status;
    return e;
  }
  return err;
}

// Shared by the extractor and the chatbot.
// retryOn429: wait and retry once if the free-tier limit is hit
async function groqChat({ messages, json = false, temperature = 0, maxTokens = 1000, retryOn429 = true }) {
  if (!env.aiApiKey) throw new Error('AI_API_KEY is missing in .env');

  const isReasoningModel = env.aiModel.startsWith('openai/gpt-oss');

  const body = {
    model: env.aiModel,
    temperature,
    // Reasoning models spend part of this budget on thinking, so give them more room
    max_tokens: isReasoningModel ? maxTokens + 2000 : maxTokens,
    messages,
  };
  if (isReasoningModel) body.reasoning_effort = 'low';
  if (json) body.response_format = { type: 'json_object' };

  try {
    let res;
    try {
      res = await post(body);
    } catch (err) {
      if (retryOn429 && err.response && err.response.status === 429) {
        const wait = Math.min(Number(err.response.headers['retry-after']) || 20, 60);
        console.log(`Groq rate limit hit, retrying in ${wait}s...`);
        await sleep(wait * 1000);
        res = await post(body);
      } else {
        throw err;
      }
    }
    return res.data.choices[0].message.content || '';
  } catch (err) {
    throw toReadableError(err);
  }
}

module.exports = { groqChat };