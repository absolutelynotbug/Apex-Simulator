'use server';

import { runSimulation } from '@/lib/simulation';
import type { Team, Driver, Race, SeasonResult } from '@/lib/types';

export async function simulateSeason(
  teams: Team[],
  drivers: Driver[],
  races: Race[]
): Promise<SeasonResult> {
  const result = await runSimulation(teams, drivers, races);
  return result;
}
