

'use server';

import {
  runSimulation,
  runOffSeason,
} from '@/lib/simulation';
import type {
  Team,
  Driver,
  Race,
  SeasonResult,
  RegulationChange,
  OffSeasonActivity,
  DriverStanding,
  DriverCareerStats,
  EngineSupplier,
  OffSeasonResult,
  RatingSystem,
} from '@/lib/types';

export async function simulateSeason(
  teams: Team[],
  drivers: Driver[],
  races: Race[],
  engineSuppliers: EngineSupplier[],
  isEngineSupplierEnabled: boolean
): Promise<SeasonResult> {
  const result = await runSimulation(teams, drivers, races, engineSuppliers, isEngineSupplierEnabled, true); // Generate narratives for single season
  return result;
}

export async function advanceToNextSeason(
  currentDrivers: Driver[],
  currentTeams: Team[],
  currentEngineSuppliers: EngineSupplier[],
  regulationChange: RegulationChange,
  seasonResult: SeasonResult,
  isPrestigeEnabled: boolean,
  isAffiliationEnabled: boolean,
  isContractsEnabled: boolean,
  isSeasonEventsEnabled: boolean,
  isCareerModeEnabled: boolean,
  driverVolatility: number,
  regulationChangeImpact: number,
  ratingSystem: RatingSystem,
  isAffiliateDriverSystemEnabled: boolean,
): Promise<OffSeasonResult> {
  const result = await runOffSeason(
    seasonResult,
    currentDrivers,
    currentTeams,
    currentEngineSuppliers,
    regulationChange,
    isPrestigeEnabled,
    isAffiliationEnabled,
    isContractsEnabled,
    isSeasonEventsEnabled,
    isCareerModeEnabled,
    driverVolatility,
    regulationChangeImpact,
    ratingSystem,
    isAffiliateDriverSystemEnabled,
  );
  return result;
}


export async function simulateMultipleSeasons(
  initialTeams: Team[],
  initialDrivers: Driver[],
  races: Race[],
  engineSuppliers: EngineSupplier[],
  regulationChanges: RegulationChange[],
  numSeasons: number,
  isPrestigeEnabled: boolean,
  isAffiliationEnabled: boolean,
  isEngineSupplierEnabled: boolean,
  isContractsEnabled: boolean,
  isSeasonEventsEnabled: boolean,
): Promise<{
  finalSeasonResult: SeasonResult,
  finalTeams: Team[],
  finalDrivers: Driver[],
  careerStats: DriverCareerStats[]
}> {
  let currentTeams = JSON.parse(JSON.stringify(initialTeams));
  let currentDrivers = JSON.parse(JSON.stringify(initialDrivers));
  let currentEngineSuppliers = JSON.parse(JSON.stringify(engineSuppliers));
  
  const careerStats: Map<number, DriverCareerStats> = new Map(
    initialDrivers.map(d => [d.id, {
      driverId: d.id,
      driverName: d.name,
      wins: 0,
      wdcs: 0,
      lastTeam: null
    }])
  );

  // Simulate n-1 seasons in the background
  for (let i = 0; i < numSeasons - 1; i++) {
    // 1. Simulate the season without narratives
    const seasonResult = await runSimulation(currentTeams, currentDrivers, races, currentEngineSuppliers, isEngineSupplierEnabled, false);

    // Update career stats
    seasonResult.driverStandings.forEach(standing => {
      if (careerStats.has(standing.driverId)) {
        const stats = careerStats.get(standing.driverId)!;
        stats.wins += standing.wins;
        if (standing.position === 1) {
          stats.wdcs += 1;
        }
        const team = currentTeams.find(t => t.name === standing.teamName);
        if (team) {
            stats.lastTeam = { name: team.name, color: team.color };
        }
      }
    });

    // 2. Run the entire off-season process
    const regulation = regulationChanges[Math.floor(Math.random() * regulationChanges.length)];
    const { newDrivers, newTeams, newEngineSuppliers } = await runOffSeason(
      seasonResult,
      currentDrivers,
      currentTeams,
      currentEngineSuppliers,
      regulation,
      isPrestigeEnabled,
      isAffiliationEnabled,
      isContractsEnabled,
      isSeasonEventsEnabled,
      false, // Career mode is disabled for multi-season sim
      1.0, // Default volatility for multi-season
      1.0, // Default impact for multi-season
      'random', // Always use random for multi-season for now
      false // Affiliate driver system disabled for multi-season
    );
    
    // 4. Update state for the next season
    const activeDriverIds = new Set(newDrivers.map(d => d.id));
    const nextSeasonDrivers = currentDrivers
        .filter(d => activeDriverIds.has(d.id))
        .map(oldDriver => {
            const updatedDriver = newDrivers.find(nd => nd.id === oldDriver.id);
            return updatedDriver ? { ...oldDriver, ...updatedDriver } : oldDriver;
        });

     // Make sure to carry over any new free agents that were not part of the original list
    const existingIds = new Set(nextSeasonDrivers.map(d => d.id));
    const newFreeAgents = newDrivers.filter(d => !existingIds.has(d.id) && d.teamId === null);
    
    const allKnownDrivers = [...nextSeasonDrivers, ...newFreeAgents];
    
    // Add any newly created drivers to career stats tracking
    newFreeAgents.forEach(d => {
        if(!careerStats.has(d.id)) {
            careerStats.set(d.id, {
                driverId: d.id,
                driverName: d.name,
                wins: 0,
                wdcs: 0,
                lastTeam: null
            })
        }
    })

    currentDrivers = allKnownDrivers;
    currentTeams = newTeams;
    currentEngineSuppliers = newEngineSuppliers;
  }
  
  // Simulate the final season with full details and narratives
  const finalSeasonResult = await runSimulation(currentTeams, currentDrivers, races, currentEngineSuppliers, isEngineSupplierEnabled, true);

  // Update career stats for the final season
  finalSeasonResult.driverStandings.forEach(standing => {
      if (careerStats.has(standing.driverId)) {
        const stats = careerStats.get(standing.driverId)!;
        stats.wins += standing.wins;
        if (standing.position === 1) {
          stats.wdcs += 1;
        }
        const team = currentTeams.find(t => t.name === standing.teamName);
        if (team) {
            stats.lastTeam = { name: team.name, color: team.color };
        }
      }
  });

  const sortedStats = Array.from(careerStats.values())
    .filter(s => s.wins > 0 || s.wdcs > 0)
    .sort((a,b) => {
        if(b.wdcs !== a.wdcs) return b.wdcs - a.wdcs;
        return b.wins - a.wins;
    })
    .slice(0,10);

  return {
    finalSeasonResult,
    finalTeams: currentTeams,
    finalDrivers: currentDrivers,
    careerStats: sortedStats,
  };
}

    