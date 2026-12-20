const axios = require('axios');
const env = require('../config/env');
const { sleep } = require('../utils/helpers');

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

// Groq's free tier allows about 8,000 tokens per minute and counts the INPUT plus the
// max_tokens we ask for. We keep a rolling 60-second tally and wait BEFORE sending when
// the next call would go over, instead of sending it and getting rejected with a 429.
const TPM_BUDGET = Number(process.env.AI_TPM_LIMIT) || 5500;
const WINDOW_MS = 60000;
const usage = []; // { at, tokens }

const estimateTokens = (messages, maxTokens) =>
  Math.ceil(messages.reduce((n, m) => n + String(m.content).length, 0) / 3) + maxTokens;

async function reserve(tokens) {
  for (;;) {
    const now = Date.now();
    while (usage.length && now - usage[0].at > WINDOW_MS) usage.shift();
    const used = usage.reduce((n, u) => n + u.tokens, 0);
    if (usage.length === 0 || used + tokens <= TPM_BUDGET) break;
    const wait = WINDOW_MS - (now - usage[0].at) + 300;
    await sleep(Math.min(Math.max(wait, 500), 15000));
  }
  const entry = { at: Date.now(), tokens };
  usage.push(entry);
  return entry;
}

function post(body) {
  return axios.post(GROQ_URL, body, {
    headers: {
      Authorization: `Bearer ${env.aiApiKey}`,
      'Content-Type': 'application/json',
    },
    timeout: 90000,
  });
}

// Groq's 429 message says "Please try again in 14.25s" (or "1m2.5s"), so wait exactly that long
function waitSeconds(err) {
  const msg = (err.response && err.response.data && err.response.data.error && err.response.data.error.message) || '';
  const m = msg.match(/try again in (?:(\d+)m)?\s*([\d.]+)s/i);
  if (m) return Math.ceil(Number(m[1] || 0) * 60 + Number(m[2])) + 1;
  const header = Number(err.response && err.response.headers && err.response.headers['retry-after']);
  return header > 0 ? header + 1 : 15;
}

async function sendWithRetry(body, retryOn429) {
  const attempts = retryOn429 ? 4 : 1; // 1 try + up to 3 retries
  for (let i = 1; ; i += 1) {
    try {
      return await post(body);
    } catch (err) {
      const limited = err.response && err.response.status === 429;
      if (!limited || i >= attempts) throw err;
      const wait = Math.min(waitSeconds(err), 65);
      console.log(`Groq rate limit hit, waiting ${wait}s (retry ${i}/${attempts - 1})...`);
      await sleep(wait * 1000);
    }
  }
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
// retryOn429: wait and retry if the free-tier limit is hit
// throttle:    wait for token budget first (the chatbot turns this off so it answers fast)
async function groqChat({ messages, json = false, temperature = 0, maxTokens = 1000, retryOn429 = true, throttle = true }) {
  if (!env.aiApiKey) throw new Error('AI_API_KEY is missing in .env');

  const isReasoningModel = env.aiModel.startsWith('openai/gpt-oss');

  const body = {
    model: env.aiModel,
    temperature,
    // Reasoning models spend part of this budget on thinking, so give them some room
    max_tokens: isReasoningModel ? maxTokens + 1000 : maxTokens,
    messages,
  };
  if (isReasoningModel) body.reasoning_effort = 'low';
  if (json) body.response_format = { type: 'json_object' };

  const entry = throttle ? await reserve(estimateTokens(messages, body.max_tokens)) : null;

  try {
    const res = await sendWithRetry(body, retryOn429);
    // Replace our estimate with what Groq says was really used
    const used = res.data.usage && res.data.usage.total_tokens;
    if (entry && used) entry.tokens = used;
    return res.data.choices[0].message.content || '';
  } catch (err) {
    if (entry && !(err.response && err.response.status === 429)) entry.tokens = 0;
    throw toReadableError(err);
  }
}

module.exports = { groqChat };