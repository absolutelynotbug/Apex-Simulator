'use server';
/**
 * @fileOverview This file defines a Genkit flow for generating race narratives based on race results.
 *
 * generateRaceNarrative - A function that generates a race narrative.
 * GenerateRaceNarrativeInput - The input type for the generateRaceNarrative function.
 * GenerateRaceNarrativeOutput - The return type for the generateRaceNarrative function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateRaceNarrativeInputSchema = z.object({
  raceName: z.string().describe('The name of the race.'),
  winningDriver: z.string().describe('The name of the winning driver.'),
  keyEvents: z.string().describe('A description of the key events during the race.'),
});
export type GenerateRaceNarrativeInput = z.infer<typeof GenerateRaceNarrativeInputSchema>;

const GenerateRaceNarrativeOutputSchema = z.object({
  narrative: z.string().describe('A short narrative describing the key events and outcomes of the race.'),
});
export type GenerateRaceNarrativeOutput = z.infer<typeof GenerateRaceNarrativeOutputSchema>;

export async function generateRaceNarrative(input: GenerateRaceNarrativeInput): Promise<GenerateRaceNarrativeOutput> {
  return generateRaceNarrativeFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateRaceNarrativePrompt',
  input: {schema: GenerateRaceNarrativeInputSchema},
  output: {schema: GenerateRaceNarrativeOutputSchema},
  prompt: `You are an F1 race commentator. Generate a short narrative (approx. 50-75 words) describing the key events and outcomes of the following F1 race. Focus on the most exciting parts of the race.

Race Name: {{{raceName}}}
Winning Driver: {{{winningDriver}}}
Key Events: {{{keyEvents}}}`,
});

const generateRaceNarrativeFlow = ai.defineFlow(
  {
    name: 'generateRaceNarrativeFlow',
    inputSchema: GenerateRaceNarrativeInputSchema,
    outputSchema: GenerateRaceNarrativeOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
