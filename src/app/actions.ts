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
  DriverTransfer,
  DriverStanding,
} from '@/lib/types';

export async function simulateSeason(
  teams: Team[],
  drivers: Driver[],
  races: Race[]
): Promise<SeasonResult> {
  const result = await runSimulation(teams, drivers, races);
  return result;
}

export async function calculateTransfers(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[]
): Promise<{
  updatedDrivers: Driver[];
  transfers: DriverTransfer[];
}> {
  return await handleDriverTransfers(seasonResult, currentDrivers, currentTeams);
}

export async function advanceToNextSeason(
  currentDrivers: Driver[],
  currentTeams: Team[],
  regulationChange: RegulationChange,
  originalStandings: DriverStanding[]
): Promise<{ newDrivers: Driver[]; newTeams: Team[] }> {
  // We need to create a dummy season result to pass to handleRatingChanges, as it expects it.
  // The content isn't as important as the structure.
  const seasonResultForRatings: SeasonResult = {
    driverStandings: originalStandings,
    constructorStandings: [], // Not used in rating changes
    raceResults: [], // Not used
  };

  const { newDrivers, newTeams } = await handleRatingChanges(
    seasonResultForRatings,
    currentDrivers,
    currentTeams,
    regulationChange
  );
  return { newDrivers, newTeams };
}
