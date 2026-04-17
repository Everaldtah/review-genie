'use strict';

/**
 * Review response generator.
 * Uses OpenAI if API key is configured, otherwise falls back to template-based responses.
 */

const BUSINESS_TYPES = ['restaurant', 'retail', 'hotel', 'salon', 'medical', 'automotive', 'fitness', 'saas', 'general'];
const TONES = ['professional', 'friendly', 'apologetic', 'enthusiastic'];

const POSITIVE_WORDS = ['great', 'amazing', 'excellent', 'love', 'wonderful', 'fantastic', 'best', 'perfect', 'awesome', 'recommend', 'happy', 'pleased', '5 star', 'outstanding'];
const NEGATIVE_WORDS = ['terrible', 'awful', 'horrible', 'worst', 'disgusting', 'rude', 'disappointed', 'never again', 'waste', 'broken', 'dirty', 'unacceptable', 'complained'];

function analyzeSentiment(text, rating) {
  const lower = text.toLowerCase();
  const posScore = POSITIVE_WORDS.filter(w => lower.includes(w)).length;
  const negScore = NEGATIVE_WORDS.filter(w => lower.includes(w)).length;

  if (rating !== null && rating !== undefined) {
    if (rating >= 4) return 'positive';
    if (rating <= 2) return 'negative';
    if (rating === 3) return posScore > negScore ? 'mixed' : (negScore > posScore ? 'mixed' : 'neutral');
  }

  if (posScore > negScore + 1) return 'positive';
  if (negScore > posScore + 1) return 'negative';
  if (posScore > 0 && negScore > 0) return 'mixed';
  return 'neutral';
}

async function generateResponse({ reviewText, rating, businessName, businessType, tone, sentiment, customInstructions }) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (apiKey) {
    try {
      return await generateWithOpenAI({ reviewText, rating, businessName, businessType, tone, sentiment, customInstructions, apiKey });
    } catch (err) {
      console.warn('OpenAI failed, falling back to templates:', err.message);
    }
  }

  return generateFromTemplate({ reviewText, businessName, tone, sentiment });
}

async function generateWithOpenAI({ reviewText, rating, businessName, businessType, tone, sentiment, customInstructions, apiKey }) {
  const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args));

  const toneInstructions = {
    professional: 'professional, courteous, and business-appropriate',
    friendly: 'warm, friendly, and personable — like talking to a friend',
    apologetic: 'empathetic and genuinely apologetic, focused on making things right',
    enthusiastic: 'enthusiastic, upbeat, and genuinely excited to engage',
  };

  const systemPrompt = `You are a review response expert for ${businessType} businesses.
Write ${toneInstructions[tone] || 'professional'} responses to customer reviews.
Keep responses concise (2-4 sentences), genuine, and never defensive.
For negative reviews: acknowledge, apologize, offer to resolve.
For positive reviews: thank, highlight what they appreciated, invite return.
${customInstructions ? `Additional instructions: ${customInstructions}` : ''}`;

  const userPrompt = `Write a ${tone} response to this ${rating ? rating + '-star ' : ''}review for "${businessName}":

"${reviewText}"

Respond only with the response text, no quotes, no preamble.`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.7,
      max_tokens: 200,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI API error: ${res.status} ${err}`);
  }

  const data = await res.json();
  return data.choices[0].message.content.trim();
}

function generateFromTemplate({ reviewText, businessName, tone, sentiment }) {
  const templates = {
    positive: {
      professional: [
        `Thank you for taking the time to share your experience with ${businessName}. We're delighted to hear your positive feedback and look forward to serving you again.`,
        `We truly appreciate your kind words! It's wonderful to know you had a great experience at ${businessName}. We hope to see you again soon!`,
        `Your feedback means the world to us at ${businessName}. Thank you for sharing — we're so glad we could exceed your expectations!`,
      ],
      friendly: [
        `Wow, thank you so much! 😊 We're thrilled you enjoyed your experience at ${businessName}. Come back and see us again soon!`,
        `This made our day! Thank you for the wonderful review — we love having customers like you at ${businessName}!`,
      ],
      enthusiastic: [
        `This is absolutely wonderful to hear! 🎉 We're SO excited that you had such a great experience at ${businessName}! We can't wait to have you back!`,
        `Thank you for the amazing review!! We're overjoyed to hear this — your support means everything to us at ${businessName}!`,
      ],
      apologetic: [
        `Thank you so much for the positive feedback! We're grateful you enjoyed your experience at ${businessName} and truly appreciate you taking the time to share.`,
      ],
    },
    negative: {
      professional: [
        `We sincerely apologize for your experience at ${businessName}. This is not the standard we hold ourselves to, and we take your feedback seriously. We'd welcome the opportunity to discuss this further and make things right.`,
        `Thank you for bringing this to our attention. We're truly sorry your experience with ${businessName} didn't meet your expectations. Please contact us directly so we can address this properly.`,
      ],
      friendly: [
        `Oh no, we're really sorry to hear this! 😞 This isn't the experience we want for anyone at ${businessName}. Please reach out to us — we'd love to make this right for you.`,
      ],
      apologetic: [
        `We are deeply sorry for the experience you had at ${businessName}. Please know that your concerns are being taken very seriously, and we sincerely apologize for falling short. We would really appreciate the chance to speak with you directly.`,
        `We cannot apologize enough for what you experienced at ${businessName}. This is truly not acceptable, and we are committed to making this right. Please contact us at your earliest convenience.`,
      ],
      enthusiastic: [
        `Thank you for your honest feedback — it truly helps us improve! We're so sorry this wasn't the experience you deserved at ${businessName}, and we'd love to turn this around for you. Please reach out!`,
      ],
    },
    neutral: {
      professional: [
        `Thank you for sharing your feedback about ${businessName}. We appreciate you taking the time and will use your input to continue improving our service.`,
        `We value your honest feedback at ${businessName}. Thank you for sharing your experience — your insights help us serve our customers better.`,
      ],
      friendly: [
        `Thanks for the feedback! We're always looking to improve at ${businessName} and really appreciate you sharing your thoughts. Hope to see you again!`,
      ],
      apologetic: [
        `Thank you for your honest feedback about ${businessName}. We appreciate you sharing your thoughts and will definitely take your experience into consideration to improve.`,
      ],
      enthusiastic: [
        `Thank you for taking the time to share! 🙌 At ${businessName} we're always working to improve, and feedback like yours helps us do exactly that. We hope to wow you next time!`,
      ],
    },
    mixed: {
      professional: [
        `Thank you for your candid review of ${businessName}. We're glad there were positive aspects to your visit, and we sincerely apologize for the areas where we fell short. Your feedback will help us improve.`,
      ],
      friendly: [
        `Thank you for the honest review! We're really glad parts of your experience were great, and we're sorry other parts weren't up to par. We'd love to do better next time you visit ${businessName}!`,
      ],
      apologetic: [
        `We appreciate your honest feedback about ${businessName}. While we're glad some aspects met your expectations, we're truly sorry that others did not. We take all feedback seriously and are committed to improving.`,
      ],
      enthusiastic: [
        `Thank you so much for sharing both the highs and the areas where we can improve! 😊 We're always working to make ${businessName} better and we appreciate your honest review!`,
      ],
    },
  };

  const sentimentTemplates = templates[sentiment] || templates.neutral;
  const toneTemplates = sentimentTemplates[tone] || sentimentTemplates.professional;
  const idx = Math.floor(Math.random() * toneTemplates.length);
  return toneTemplates[idx];
}

module.exports = { generateResponse, analyzeSentiment, BUSINESS_TYPES, TONES };
