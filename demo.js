'use strict';

/**
 * Demo script — run with: node demo.js
 * Shows review response generation without starting a server.
 */

const { generateResponse, analyzeSentiment } = require('./lib/responder');

const TEST_CASES = [
  {
    review_text: "Best pizza I've had in years! The crust was perfect and the service was incredibly fast.",
    rating: 5,
    business_name: "Mario's Pizzeria",
    business_type: "restaurant",
    tone: "enthusiastic",
  },
  {
    review_text: "Waited over an hour and the food arrived cold. Staff were dismissive when I complained.",
    rating: 1,
    business_name: "Corner Bistro",
    business_type: "restaurant",
    tone: "apologetic",
  },
  {
    review_text: "The haircut was fine but the wait time was longer than expected. Nice staff though.",
    rating: 3,
    business_name: "Style Studio",
    business_type: "salon",
    tone: "professional",
  },
  {
    review_text: "Great product but the onboarding docs are confusing. Once I figured it out, worked perfectly.",
    rating: 4,
    business_name: "CloudStack",
    business_type: "saas",
    tone: "friendly",
  },
];

async function runDemo() {
  console.log('review-genie Demo\n' + '='.repeat(50));

  for (const tc of TEST_CASES) {
    const sentiment = analyzeSentiment(tc.review_text, tc.rating);
    const response = await generateResponse({ ...tc, sentiment });

    console.log(`\n📝 REVIEW (${tc.rating}★ — ${sentiment}):`);
    console.log(`   "${tc.review_text}"`);
    console.log(`\n💬 RESPONSE (${tc.tone} tone):`);
    console.log(`   ${response}`);
    console.log('\n' + '-'.repeat(50));
  }

  console.log('\n✅ Demo complete. Run "npm start" to start the server.');
}

runDemo().catch(console.error);
