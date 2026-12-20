const mongoose = require('mongoose');
const env = require('../config/env');
const connectDB = require('../config/db');
const Source = require('../models/Source');
const Scholarship = require('../models/Scholarship');
const User = require('../models/User');
const { groqChat } = require('../services/groqClient');
const { fetchPageText } = require('../services/scraperService');

const ok = (m) => console.log('  OK    ' + m);
const bad = (m) => console.log('  FAIL  ' + m);

(async () => {
  console.log('\n1. Settings');
  console.log('  AI model: ' + env.aiModel);
  env.aiApiKey ? ok('AI_API_KEY is set') : bad('AI_API_KEY is empty');
  console.log('  Admin emails: ' + (env.adminEmails.join(', ') || '(none)'));

  console.log('\n2. Database');
  await connectDB();
  const users = await User.countDocuments();
  const sources = await Source.find();
  const schol = await Scholarship.countDocuments();
  ok('users: ' + users + ', sources: ' + sources.length + ', scholarships: ' + schol);
  sources.forEach((s) =>
    console.log('   - ' + s.name + ' | ' + s.url + ' | active=' + s.active + ' | lastError=' + (s.lastError || 'none'))
  );

  console.log('\n3. AI (Groq)');
  try {
    const r = await groqChat({
      messages: [{ role: 'user', content: 'Reply with the single word: ready' }],
      maxTokens: 20,
      retryOn429: false,
    });
    ok('Groq replied: "' + r.trim() + '"');
  } catch (e) {
    bad(e.message);
  }

  console.log('\n4. Scraper');
  try {
    const t = await fetchPageText('https://scholarships.gov.in/public/All-Scholarships');
    ok('fetched ' + t.length + ' characters from the NSP page');
  } catch (e) {
    bad(e.message);
  }
})()
  .catch((e) => console.error('FAILED:', e.message))
  .finally(() => mongoose.disconnect());
