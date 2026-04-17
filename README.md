# review-genie

> AI-powered review response generator for local businesses — respond to Google, Yelp, G2, and Trustpilot reviews professionally in seconds.

## The Problem

Local businesses receive dozens of reviews every month and struggle to respond consistently. A Harvard Business Review study found that responding to reviews increases future ratings by 12% and generates 35% more reviews overall. But writing thoughtful, on-brand responses takes time — most small business owners spend 30-60 minutes per week on review responses alone.

**review-genie** generates contextually appropriate, professionally-toned responses in one click — with or without an AI API key.

## Features

- **Web UI** — paste a review, pick a tone, get a response instantly
- **Sentiment Detection** — automatically detects positive, negative, neutral, or mixed reviews
- **4 Response Tones** — Professional, Friendly, Apologetic, Enthusiastic
- **9 Business Types** — restaurant, retail, hotel, salon, medical, automotive, fitness, SaaS, general
- **OpenAI Integration** — uses GPT-4o-mini for AI-crafted responses (optional)
- **Template Fallback** — works without any API key using smart template library
- **Batch API** — generate responses for up to 20 reviews at once
- **Rate Limiting** — built-in API protection

## Tech Stack

- **Node.js 18+**
- **Express.js** — REST API server
- **OpenAI API** (optional) — GPT-4o-mini for AI responses
- **helmet** — security headers
- **express-rate-limit** — API protection

## Installation

```bash
git clone https://github.com/Everaldtah/review-genie
cd review-genie

npm install
cp .env.example .env
# Optionally add OPENAI_API_KEY to .env
```

## Usage

### Start the server
```bash
npm start
# Open http://localhost:3000
```

### Run the demo (no server needed)
```bash
node demo.js
```

### Development mode (auto-restart)
```bash
npm run dev
```

### Generate a response via API
```bash
curl -X POST http://localhost:3000/api/reviews/respond \
  -H "Content-Type: application/json" \
  -d '{
    "review_text": "Amazing food and great service! Will definitely come back.",
    "rating": 5,
    "business_name": "Joes Pizza",
    "business_type": "restaurant",
    "tone": "enthusiastic"
  }'
```

**Response:**
```json
{
  "response": "Thank you for the amazing review!! We are overjoyed to hear this...",
  "sentiment": "positive",
  "tone": "enthusiastic",
  "business_name": "Joes Pizza",
  "word_count": 24
}
```

### Batch process reviews
```bash
curl -X POST http://localhost:3000/api/reviews/batch \
  -H "Content-Type: application/json" \
  -d '{
    "business_name": "Joes Pizza",
    "business_type": "restaurant",
    "tone": "professional",
    "reviews": [
      {"review_text": "Great pizza!", "rating": 5},
      {"review_text": "Waited too long.", "rating": 2}
    ]
  }'
```

## API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Web UI |
| `/api/reviews/respond` | POST | Generate a single review response |
| `/api/reviews/batch` | POST | Generate responses for up to 20 reviews |
| `/api/reviews/templates` | GET | List tones, business types, and examples |
| `/health` | GET | Health check |

## Monetization Model

| Plan | Price | Features |
|------|-------|---------|
| **Free** | $0 | 10 responses/month, 2 tones |
| **Starter** | $19/mo | 100 responses/month, all tones, all business types |
| **Growth** | $49/mo | Unlimited responses, batch API, custom brand voice |
| **Agency** | $149/mo | Multi-location, team access, Google/Yelp integrations, analytics |

**Revenue path:** Local business SEO agencies (sign 10 clients at $49/mo = $490 MRR on day 1).

## Deployment

```bash
# Deploy to Railway:
railway up

# Or Heroku:
heroku create review-genie-app
heroku config:set OPENAI_API_KEY=sk-xxx
git push heroku main
```

## License

MIT
