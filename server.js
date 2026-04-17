'use strict';

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const reviewRoutes = require('./routes/reviews');
const { generateResponse } = require('./lib/responder');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', limiter);

app.use('/api/reviews', reviewRoutes);

app.get('/', (req, res) => {
  res.send(homepageHTML());
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`review-genie running on http://localhost:${PORT}`);
  console.log(`API docs: http://localhost:${PORT}/api-docs`);
});

function homepageHTML() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>review-genie — Review Response Generator</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #fff7ed; }
  header { background: #c2410c; color: white; padding: 20px 40px; display: flex; align-items: center; gap: 12px; }
  .container { max-width: 900px; margin: 40px auto; padding: 0 20px; }
  .card { background: white; border-radius: 12px; padding: 28px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); margin-bottom: 24px; }
  h2 { margin-bottom: 16px; color: #9a3412; }
  label { display: block; font-weight: 600; margin-bottom: 5px; color: #374151; font-size: 14px; }
  input, textarea, select { width: 100%; padding: 9px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px; margin-bottom: 12px; }
  textarea { height: 100px; resize: vertical; font-family: inherit; }
  .btn { background: #c2410c; color: white; border: none; padding: 11px 22px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 600; }
  .btn:hover { background: #9a3412; }
  .stars { font-size: 24px; cursor: pointer; margin-bottom: 12px; display: flex; gap: 4px; }
  .star { color: #d1d5db; transition: color 0.1s; }
  .star.active { color: #f59e0b; }
  #response-output { display: none; }
  #response-text { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; font-size: 14px; line-height: 1.6; white-space: pre-wrap; }
  .copy-btn { background: #6b7280; color: white; border: none; padding: 7px 14px; border-radius: 5px; cursor: pointer; font-size: 13px; margin-top: 10px; }
  .copy-btn:hover { background: #4b5563; }
  .tone-pills { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }
  .tone-pill { background: #fff7ed; border: 1px solid #fed7aa; color: #c2410c; padding: 5px 14px; border-radius: 20px; cursor: pointer; font-size: 13px; }
  .tone-pill.selected { background: #c2410c; color: white; border-color: #c2410c; }
</style>
</head>
<body>
<header>
  <span style="font-size:2rem">⭐</span>
  <div><h1 style="font-size:1.5rem">review-genie</h1><p style="opacity:0.8;font-size:0.9rem">Professional review responses in seconds</p></div>
</header>
<div class="container">
  <div class="card">
    <h2>Generate a Review Response</h2>
    <label>Customer Review</label>
    <textarea id="reviewText" placeholder="Paste the customer review here..."></textarea>
    <label>Rating</label>
    <div class="stars" id="stars">
      <span class="star" data-val="1">★</span>
      <span class="star" data-val="2">★</span>
      <span class="star" data-val="3">★</span>
      <span class="star" data-val="4">★</span>
      <span class="star" data-val="5">★</span>
    </div>
    <label>Business Name</label>
    <input type="text" id="businessName" placeholder="e.g. Joe's Pizza">
    <label>Business Type</label>
    <select id="businessType">
      <option value="restaurant">Restaurant / Cafe</option>
      <option value="retail">Retail Store</option>
      <option value="hotel">Hotel / Lodging</option>
      <option value="salon">Salon / Spa</option>
      <option value="medical">Medical / Dental</option>
      <option value="automotive">Automotive</option>
      <option value="fitness">Fitness / Gym</option>
      <option value="saas">Software / SaaS</option>
      <option value="general">General Business</option>
    </select>
    <label>Response Tone</label>
    <div class="tone-pills">
      <span class="tone-pill selected" data-tone="professional">Professional</span>
      <span class="tone-pill" data-tone="friendly">Friendly</span>
      <span class="tone-pill" data-tone="apologetic">Apologetic</span>
      <span class="tone-pill" data-tone="enthusiastic">Enthusiastic</span>
    </div>
    <button class="btn" onclick="generateResp()">Generate Response</button>
  </div>
  <div class="card" id="response-output">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">
      <h2>Generated Response</h2>
      <span id="sentiment-badge" style="font-size:12px;padding:4px 12px;border-radius:20px;font-weight:600"></span>
    </div>
    <div id="response-text"></div>
    <div style="display:flex;gap:8px;margin-top:12px">
      <button class="copy-btn" onclick="copyResponse()">Copy Response</button>
      <button class="copy-btn" onclick="generateResp()" style="background:#c2410c">Regenerate</button>
    </div>
  </div>
</div>
<script>
let selectedRating = 0;
let selectedTone = 'professional';

document.querySelectorAll('.star').forEach(star => {
  star.addEventListener('click', () => {
    selectedRating = parseInt(star.dataset.val);
    document.querySelectorAll('.star').forEach((s, i) => {
      s.classList.toggle('active', i < selectedRating);
    });
  });
});

document.querySelectorAll('.tone-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.tone-pill').forEach(p => p.classList.remove('selected'));
    pill.classList.add('selected');
    selectedTone = pill.dataset.tone;
  });
});

async function generateResp() {
  const review = document.getElementById('reviewText').value.trim();
  if (!review) { alert('Please paste a review first.'); return; }

  const btn = document.querySelector('.btn');
  btn.textContent = 'Generating...';
  btn.disabled = true;

  try {
    const res = await fetch('/api/reviews/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        review_text: review,
        rating: selectedRating || null,
        business_name: document.getElementById('businessName').value || 'Our Business',
        business_type: document.getElementById('businessType').value,
        tone: selectedTone
      })
    });
    const data = await res.json();
    document.getElementById('response-text').textContent = data.response;
    const badge = document.getElementById('sentiment-badge');
    const colors = { positive: '#dcfce7::#166534', negative: '#fee2e2::#991b1b', neutral: '#f3f4f6::#374151', mixed: '#fef9c3::#854d0e' };
    const [bg, color] = (colors[data.sentiment] || '#f3f4f6::#374151').split('::');
    badge.style.background = bg; badge.style.color = color;
    badge.textContent = data.sentiment.toUpperCase();
    document.getElementById('response-output').style.display = 'block';
    document.getElementById('response-output').scrollIntoView({ behavior: 'smooth' });
  } catch(err) {
    alert('Error: ' + err.message);
  } finally {
    btn.textContent = 'Generate Response';
    btn.disabled = false;
  }
}

function copyResponse() {
  const text = document.getElementById('response-text').textContent;
  navigator.clipboard.writeText(text).then(() => {
    const btn = document.querySelector('.copy-btn');
    btn.textContent = 'Copied!';
    setTimeout(() => btn.textContent = 'Copy Response', 2000);
  });
}
</script>
</body>
</html>`;
}

module.exports = app;
