'use server';
import {genkit, getSecret} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import {nextBeta} from '@genkit-ai/next/beta';

export const ai = genkit({
  plugins: [
    googleAI(),
    nextBeta({
      secrets: {
        GOOGLE_MAPS_API_KEY: {required: true},
      },
    }),
  ],
  model: 'googleai/gemini-pro',
  enableTracingAndMetrics: true,
});
