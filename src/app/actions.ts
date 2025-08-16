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
  MultiSeasonSummary,
} from '@/lib/types';

export async function simulateSeason(
  teams: Team[],
  drivers: Driver[],
  races: Race[]
): Promise<SeasonResult> {
  const result = await runSimulation(teams, drivers, races, true); // Generate narratives for single season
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

export async function simulateMultipleSeasons(
  initialTeams: Team[],
  initialDrivers: Driver[],
  races: Race[],
  regulationChanges: RegulationChange[],
  numSeasons: number
): Promise<MultiSeasonSummary[]> {
  let currentTeams = initialTeams;
  let currentDrivers = initialDrivers;
  const summary: MultiSeasonSummary[] = [];

  for (let i = 0; i < numSeasons; i++) {
    // 1. Simulate the season
    const seasonResult = await runSimulation(currentTeams, currentDrivers, races, false); // Do NOT generate narratives

    // 2. Store the summary
    const driverChampion = seasonResult.driverStandings[0];
    const constructorChampion = seasonResult.constructorStandings[0];
    summary.push({
      season: i + 1,
      driverChampion: driverChampion?.driverName ?? 'N/A',
      constructorChampion: constructorChampion?.teamName ?? 'N/A',
    });

    // 3. Handle off-season
    const { driversForNextSeason } = await calculateTransfersAndRetirements(
      seasonResult,
      currentDrivers,
      currentTeams
    );
    
    const regulation = regulationChanges[Math.floor(Math.random() * regulationChanges.length)];

    const { newDrivers, newTeams } = await advanceToNextSeason(
      driversForNextSeason,
      currentTeams,
      regulation,
      seasonResult.driverStandings
    );

    // 4. Update state for next iteration
    const activeDriverIds = new Set(newDrivers.map(d => d.id));
      currentDrivers = currentDrivers.filter(d => activeDriverIds.has(d.id)).map(oldDriver => {
         const updatedDriver = newDrivers.find(nd => nd.id === oldDriver.id);
         return updatedDriver ? { ...oldDriver, ...updatedDriver } : oldDriver;
      });
    currentTeams = newTeams;
  }

  return summary;
}
