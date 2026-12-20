const axios = require('axios');
const https = require('https');
const cheerio = require('cheerio');
const pdfParse = require('pdf-parse');
const { sleep } = require('../utils/helpers');

const MAX_CHARS = 60000;

// New connection every time; some government servers drop reused connections
const httpsAgent = new https.Agent({ keepAlive: false });

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf;q=0.8,*/*;q=0.7',
  'Accept-Language': 'en-IN,en;q=0.9',
  Connection: 'close',
};

function clean(text) {
  return text
    .replace(/\r/g, '')
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n')
    .slice(0, MAX_CHARS);
}

async function download(url) {
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await axios.get(url, {
        responseType: 'arraybuffer',
        timeout: 30000,
        maxContentLength: 15 * 1024 * 1024,
        headers: BROWSER_HEADERS,
        httpsAgent,
      });
    } catch (err) {
      lastErr = err;
      // Real HTTP errors (403, 404...) won't fix themselves, so only retry network failures
      if (err.response) break;
      console.log(`Fetch attempt ${attempt} failed for ${url}: ${err.message}`);
      await sleep(2000 * attempt);
    }
  }
  throw lastErr;
}

async function fetchPageText(url) {
  const res = await download(url);
  const type = String(res.headers['content-type'] || '').toLowerCase();

  // PDF notices
  if (type.includes('pdf') || url.toLowerCase().split('?')[0].endsWith('.pdf')) {
    const data = await pdfParse(Buffer.from(res.data));
    return clean(data.text);
  }

  // Normal web page
  const html = Buffer.from(res.data).toString('utf-8');
  const $ = cheerio.load(html);
  $('script, style, noscript, iframe, svg, nav, footer').remove();

  // Keep link addresses in the text so the AI can return the official "apply" link
  $('a[href]').each((_, el) => {
    try {
      const abs = new URL($(el).attr('href'), url).href;
      if (abs.startsWith('http')) $(el).append(` [${abs}]`);
    } catch {
      /* ignore bad links */
    }
  });

  $('br').replaceWith('\n');
  $('p, div, li, tr, h1, h2, h3, h4, h5, h6').append('\n');

  return clean($('body').text());
}

module.exports = { fetchPageText };