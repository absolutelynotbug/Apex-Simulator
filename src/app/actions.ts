'use server';

import {
  runSimulation,
  handleDriverTransfers,
  handleRatingChanges,
  handleRetirementsAndAging,
} from '@/lib/simulation';
import type {
  Team,
  Driver,
  Race,
  SeasonResult,
  RegulationChange,
  OffSeasonActivity,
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

export async function calculateTransfersAndRetirements(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[]
): Promise<{
  driversForNextSeason: Driver[];
  offSeasonActivity: OffSeasonActivity[];
}> {
  // 1. Handle retirements and aging
  const { agedDrivers, retiredDrivers } = await handleRetirementsAndAging(currentDrivers);

  const retirementActivities: OffSeasonActivity[] = retiredDrivers.map(d => ({
    type: 'retirement',
    driverName: d.name,
    message: `${d.name} has retired from Formula 1 at the age of ${d.age}.`
  }));

  // 2. Handle transfers with the remaining drivers
  const { updatedDrivers, transfers } = await handleDriverTransfers(
    seasonResult,
    agedDrivers,
    currentTeams
  );
  
  const transferActivities: OffSeasonActivity[] = transfers.map(t => {
     let message = `${t.driverName} moves from ${t.fromTeam?.name ?? 'Free Agency'} to ${t.toTeam?.name ?? 'Free Agency'}.`;
     return {
        type: 'transfer',
        driverName: t.driverName,
        message,
     }
  })

  return {
    driversForNextSeason: updatedDrivers,
    offSeasonActivity: [...retirementActivities, ...transferActivities],
  };
}

export async function advanceToNextSeason(
  currentDrivers: Driver[],
  currentTeams: Team[],
  regulationChange: RegulationChange,
  originalStandings: DriverStanding[]
): Promise<{ newDrivers: Driver[]; newTeams: Team[] }> {
  const seasonResultForRatings: SeasonResult = {
    driverStandings: originalStandings,
    constructorStandings: [],
    raceResults: [], 
  };

  const { newDrivers, newTeams } = await handleRatingChanges(
    seasonResultForRatings,
    currentDrivers,
    currentTeams,
    regulationChange
  );
  return { newDrivers, newTeams };
}
