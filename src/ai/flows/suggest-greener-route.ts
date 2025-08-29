'use server';
/**
 * @fileOverview Recommends the greenest route based on traffic data and CO2 emissions.
 *
 * - suggestGreenerRoute - A function that suggests the greenest route.
 * - SuggestGreenerRouteInput - The input type for the suggestGreenerRoute function.
 * - SuggestGreenerRouteOutput - The return type for the suggestGreenerRoute function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestGreenerRouteInputSchema = z.object({
  routes: z
    .array(
      z.object({
        routeId: z.string().describe('The ID of the route.'),
        distance: z.number().describe('The distance of the route in kilometers.'),
        vehicleCounts: z
          .object({
            twoWheelers: z.number().describe('The number of two-wheelers on the route.'),
            fourWheelers: z.number().describe('The number of four-wheelers on the route.'),
            buses: z.number().describe('The number of buses on the route.'),
            trucks: z.number().describe('The number of trucks on the route.'),
          })
          .describe('The estimated number of vehicles on the route.'),
        co2Emissions: z.number().describe('The estimated CO2 emissions for the route in grams.'),
      })
    )
    .describe('An array of possible routes with traffic and emission data.'),
});

export type SuggestGreenerRouteInput = z.infer<typeof SuggestGreenerRouteInputSchema>;

const SuggestGreenerRouteOutputSchema = z.object({
  recommendedRouteId: z
    .string()
    .describe('The ID of the recommended greener route with the lowest environmental impact.'),
  reasoning: z
    .string()
    .describe('Explanation of why the route was chosen as the greenest, considering traffic and emissions.'),
});

export type SuggestGreenerRouteOutput = z.infer<typeof SuggestGreenerRouteOutputSchema>;

export async function suggestGreenerRoute(input: SuggestGreenerRouteInput): Promise<SuggestGreenerRouteOutput> {
  return suggestGreenerRouteFlow(input);
}

const suggestGreenerRoutePrompt = ai.definePrompt({
  name: 'suggestGreenerRoutePrompt',
  input: {schema: SuggestGreenerRouteInputSchema},
  output: {schema: SuggestGreenerRouteOutputSchema},
  prompt: `Given the following routes with their estimated traffic and CO2 emissions, determine the greenest route. The greenest route should minimize both traffic volume and CO2 emissions. Provide a reasoning for your choice.

Routes:
{{#each routes}}
  Route ID: {{this.routeId}}
  Distance: {{this.distance}} km
  Vehicle Counts: 
    Two-Wheelers: {{this.vehicleCounts.twoWheelers}}
    Four-Wheelers: {{this.vehicleCounts.fourWheelers}}
    Buses: {{this.vehicleCounts.buses}}
    Trucks: {{this.vehicleCounts.trucks}}
  CO2 Emissions: {{this.co2Emissions}} grams
{{/each}}

Consider both the total CO2 emissions and the number of vehicles when recommending a route.

Output:
{
  "recommendedRouteId": "The ID of the greenest route",
  "reasoning": "Explanation of why this route is the greenest"
}
`,
});

const suggestGreenerRouteFlow = ai.defineFlow(
  {
    name: 'suggestGreenerRouteFlow',
    inputSchema: SuggestGreenerRouteInputSchema,
    outputSchema: SuggestGreenerRouteOutputSchema,
  },
  async input => {
    const {output} = await suggestGreenerRoutePrompt(input);
    return output!;
  }
);
