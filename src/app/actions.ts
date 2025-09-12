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
  DriverCareerStats,
  EngineSupplier,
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

export async function calculateTransfersAndRetirements(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[],
  isPrestigeEnabled: boolean,
  isAffiliationEnabled: boolean,
  isContractsEnabled: boolean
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
  const { updatedDrivers, transfers, contractActivities } = await handleDriverTransfers(
    seasonResult,
    agedDrivers,
    currentTeams,
    isPrestigeEnabled,
    isAffiliationEnabled,
    isContractsEnabled,
  );
  
  const transferActivities: OffSeasonActivity[] = transfers.map(t => {
     let message = `${t.driverName} moves from ${t.fromTeam?.name ?? 'Free Agency'} to ${t.toTeam?.name ?? 'Free Agency'}.`;
     if (t.isPromotion) {
        message = `PROMOTION: ${t.driverName} moves from junior team ${t.fromTeam?.name} to senior team ${t.toTeam?.name}!`;
     }
     if (t.replacementFor) {
        message = `${t.toTeam?.name} replaces ${t.replacementFor} with ${t.driverName}.`;
     }
     return {
        type: t.isPromotion ? 'promotion' : 'transfer',
        driverName: t.driverName,
        message,
     }
  })

  return {
    driversForNextSeason: updatedDrivers,
    offSeasonActivity: [...retirementActivities, ...transferActivities, ...contractActivities],
  };
}

export async function advanceToNextSeason(
  currentDrivers: Driver[],
  currentTeams: Team[],
  currentEngineSuppliers: EngineSupplier[],
  regulationChange: RegulationChange,
  seasonResult: SeasonResult,
  isPrestigeEnabled: boolean,
  isContractsEnabled: boolean,
  isSeasonEventsEnabled: boolean,
): Promise<{ newDrivers: Driver[]; newTeams: Team[]; newEngineSuppliers: EngineSupplier[]; offSeasonActivities: OffSeasonActivity[] }> {
  const { newDrivers, newTeams, newEngineSuppliers, offSeasonActivities } = await handleRatingChanges(
    seasonResult,
    currentDrivers,
    currentTeams,
    currentEngineSuppliers,
    regulationChange,
    isPrestigeEnabled,
    isContractsEnabled,
    isSeasonEventsEnabled,
  );
  return { newDrivers, newTeams, newEngineSuppliers, offSeasonActivities };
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
  const allDriversEver: Driver[] = [...currentDrivers];
  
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

    // 2. Handle off-season transfers and retirements
    const { driversForNextSeason } = await calculateTransfersAndRetirements(
      seasonResult,
      currentDrivers,
      currentTeams,
      isPrestigeEnabled,
      isAffiliationEnabled,
      isContractsEnabled,
    );
    
    // 3. Handle rating changes and team performance changes
    const regulation = regulationChanges[Math.floor(Math.random() * regulationChanges.length)];
    const { newDrivers, newTeams, newEngineSuppliers } = await advanceToNextSeason(
      driversForNextSeason,
      currentTeams,
      currentEngineSuppliers,
      regulation,
      seasonResult,
      isPrestigeEnabled,
      isContractsEnabled,
      isSeasonEventsEnabled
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
    
    currentDrivers = [...nextSeasonDrivers, ...newFreeAgents];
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

    

    