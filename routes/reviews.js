'use strict';

const express = require('express');
const router = express.Router();
const { generateResponse, analyzeSentiment, BUSINESS_TYPES, TONES } = require('../lib/responder');

/**
 * POST /api/reviews/respond
 * Generate a response to a customer review.
 */
router.post('/respond', async (req, res) => {
  const { review_text, rating, business_name, business_type, tone, custom_instructions } = req.body;

  if (!review_text || typeof review_text !== 'string' || review_text.trim().length < 5) {
    return res.status(400).json({ error: 'review_text is required (min 5 characters)' });
  }

  const validTones = ['professional', 'friendly', 'apologetic', 'enthusiastic'];
  const useTone = validTones.includes(tone) ? tone : 'professional';

  try {
    const sentiment = analyzeSentiment(review_text, rating);
    const response = await generateResponse({
      reviewText: review_text.trim(),
      rating: rating || null,
      businessName: business_name || 'Our Business',
      businessType: business_type || 'general',
      tone: useTone,
      sentiment,
      customInstructions: custom_instructions || '',
    });

    res.json({
      response,
      sentiment,
      tone: useTone,
      business_name: business_name || 'Our Business',
      word_count: response.split(' ').length,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/reviews/batch
 * Generate responses for multiple reviews at once.
 */
router.post('/batch', async (req, res) => {
  const { reviews, business_name, business_type, tone } = req.body;

  if (!Array.isArray(reviews) || reviews.length === 0) {
    return res.status(400).json({ error: 'reviews must be a non-empty array' });
  }

  if (reviews.length > 20) {
    return res.status(400).json({ error: 'Max 20 reviews per batch request' });
  }

  const results = await Promise.all(
    reviews.map(async (r, i) => {
      try {
        const sentiment = analyzeSentiment(r.review_text, r.rating);
        const response = await generateResponse({
          reviewText: r.review_text,
          rating: r.rating || null,
          businessName: business_name || 'Our Business',
          businessType: business_type || 'general',
          tone: tone || 'professional',
          sentiment,
        });
        return { index: i, success: true, response, sentiment };
      } catch (err) {
        return { index: i, success: false, error: err.message };
      }
    })
  );

  res.json({
    processed: results.length,
    successful: results.filter(r => r.success).length,
    results,
  });
});

/**
 * GET /api/reviews/templates
 * Return example review/response pairs.
 */
router.get('/templates', (req, res) => {
  res.json({
    tones: TONES,
    business_types: BUSINESS_TYPES,
    examples: [
      {
        review: "Amazing food and great service! Will definitely come back.",
        rating: 5,
        sentiment: "positive",
        response_sample: "Thank you so much for the wonderful feedback! We're thrilled to hear you enjoyed the food and service. We can't wait to welcome you back soon!"
      },
      {
        review: "Waited 45 minutes and my order was wrong. Very disappointed.",
        rating: 2,
        sentiment: "negative",
        response_sample: "We sincerely apologize for this experience. A 45-minute wait and an incorrect order is not the standard we hold ourselves to. We'd love the opportunity to make this right — please contact us directly."
      },
    ],
  });
});

module.exports = router;
