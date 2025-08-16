'use server';

import { runSimulation, handleDriverTransfers } from '@/lib/simulation';
import type { Team, Driver, Race, SeasonResult } from '@/lib/types';

export async function simulateSeason(
  teams: Team[],
  drivers: Driver[],
  races: Race[]
): Promise<SeasonResult> {
  const result = await runSimulation(teams, drivers, races);
  return result;
}

export async function getUpdatedRoster(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  teams: Team[]
): Promise<Driver[]> {
    return handleDriverTransfers(seasonResult, currentDrivers, teams);
}
