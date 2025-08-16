'use server';

import {
  runSimulation,
  handleDriverTransfers,
  handleRatingChanges,
} from '@/lib/simulation';
import type {
  Team,
  Driver,
  Race,
  SeasonResult,
  RegulationChange,
} from '@/lib/types';

export async function simulateSeason(
  teams: Team[],
  drivers: Driver[],
  races: Race[]
): Promise<SeasonResult> {
  const result = await runSimulation(teams, drivers, races);
  return result;
}

export async function advanceToNextSeason(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[],
  regulationChange: RegulationChange
): Promise<{ newDrivers: Driver[]; newTeams: Team[] }> {
  const transferredDrivers = handleDriverTransfers(
    seasonResult,
    currentDrivers,
    currentTeams
  );
  const { newDrivers, newTeams } = handleRatingChanges(
    seasonResult,
    transferredDrivers,
    currentTeams,
    regulationChange
  );
  return { newDrivers, newTeams };
}
