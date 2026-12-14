#!/usr/bin/env node
/**
 * Build guard: refuses to produce a bundle from .env.example placeholders.
 * Runs from `prebuild` right after angular-env-generator, so a production
 * build without a real .env fails loudly instead of silently shipping
 * placeholder Firebase config and a non-existent campaign slug.
 */
import { readFileSync } from 'node:fs';

const MARKERS = [
  'your_', // your_firebase_api_key, your_campaign_slug
  'your-project', // your-project.firebaseapp.com, your-project-id
  'G-XXXXXXXXXX', // FIREBASE__MEASUREMENT_ID
  '000000000000', // FIREBASE__MESSAGING_SENDER_ID, FIREBASE__APP_ID
];

const FILES = [
  'src/environments/environment.ts',
  'src/environments/environment.prod.ts',
];

const hits = [];
for (const file of FILES) {
  const content = readFileSync(file, 'utf8');
  for (const marker of MARKERS) {
    if (content.includes(marker)) {
      hits.push(`${file} contains placeholder "${marker}"`);
    }
  }
}

if (hits.length > 0) {
  console.error('✖ Build blocked: generated environments contain .env.example placeholders:');
  for (const hit of hits) console.error(`  - ${hit}`);
  console.error('Create a real .env (copy .env.example and fill in real values) and retry.');
  process.exit(1);
}
