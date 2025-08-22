'use server';
import { generateRaceNarrative } from '@/ai/flows/generate-race-narrative';
import type {
  Team,
  Driver,
  Race,
  SeasonResult,
  DriverStanding,
  ConstructorStanding,
  RaceResult,
  RegulationChange,
  DriverTransfer,
} from './types';

const F1_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];
const DNF_PROBABILITY_BASE = 0.02; // Base 2% chance of DNF

interface DriverStats {
  points: number;
  wins: number;
  podiums: number;
  dnfs: number;
}

export async function runSimulation(
  teams: Team[],
  drivers: Driver[],
  races: Race[],
  generateNarratives: boolean = true,
): Promise<SeasonResult> {
  const activeDrivers = drivers.filter((d) => d.teamId !== null);

  const driverStats: { [key: number]: DriverStats } = Object.fromEntries(
    activeDrivers.map((d) => [d.id, { points: 0, wins: 0, podiums: 0, dnfs: 0 }])
  );
  const constructorPoints: { [key: number]: number } = Object.fromEntries(
    teams.map((t) => [t.id, 0])
  );

  const allRaceResults: RaceResult[] = [];

  for (const race of races) {
    const raceRanking: { driver: Driver; score: number }[] = [];
    const dnfDrivers: Driver[] = [];

    for (const driver of activeDrivers) {
      const team = teams.find((t) => t.id === driver.teamId);
      if (!team) continue;

      const dnfProbability =
        DNF_PROBABILITY_BASE +
        (10 - team.performanceRating) * 0.005 +
        (10 - driver.rating) * 0.005;
      if (Math.random() < dnfProbability) {
        dnfDrivers.push(driver);
        driverStats[driver.id].dnfs++;
        continue;
      }

      const teamPerformance = team.performanceRating * 6;
      const driverPerformance = driver.rating * 4;
      const randomFactor = Math.random() * 2.5;

      const score = teamPerformance + driverPerformance + randomFactor;
      raceRanking.push({ driver, score });
    }

    raceRanking.sort((a, b) => b.score - a.score);

    raceRanking.forEach((result, index) => {
      const driverId = result.driver.id;
      if (index < F1_POINTS.length) {
        const points = F1_POINTS[index];
        driverStats[driverId].points += points;
        if (result.driver.teamId) {
          constructorPoints[result.driver.teamId] =
            (constructorPoints[result.driver.teamId] || 0) + points;
        }
      }
      if (index === 0) driverStats[driverId].wins++;
      if (index < 3) driverStats[driverId].podiums++;
    });

     if (raceRanking.length > 0 && generateNarratives) {
      const winner = raceRanking[0].driver;
      const podium = raceRanking.slice(0, 3).map((r) => r.driver.name);
      
      let keyEvents = `A commanding victory for ${winner.name}.`;
      const surprisingResult = raceRanking.find(
        (r) => r.driver.rating < 7 && raceRanking.indexOf(r) < 5
      );
      if (surprisingResult) {
        keyEvents += ` A standout performance from ${surprisingResult.driver.name} who secured an unexpected high finish.`;
      } else {
        keyEvents += ` The main rivals battled fiercely behind the leader.`;
      }
      if (dnfDrivers.length > 0) {
        keyEvents += ` The race saw ${
          dnfDrivers.length
        } retirement(s), including ${dnfDrivers.map((d) => d.name).join(', ')}.`;
      }
        
      try {
        const response = await generateRaceNarrative({
          raceName: race.name,
          winningDriver: winner.name,
          keyEvents,
        });
        allRaceResults.push({
          raceName: race.name,
          podium,
          narrative: response.narrative,
        });
      } catch (e) {
         console.error(`Failed to generate narrative for ${race.name}`, e);
         allRaceResults.push({
           raceName: race.name,
           podium,
           narrative: 'An exciting race with many twists and turns.',
         });
      }
    }
  }

  const driverStandings: DriverStanding[] = Object.entries(driverStats)
    .map(([driverId, stats]) => {
      const driver = activeDrivers.find((d) => d.id === parseInt(driverId))!;
      const team = teams.find((t) => t.id === driver.teamId!)!;
      return {
        driverId: driver.id,
        driverName: driver.name,
        teamName: team.name,
        teamColor: team.color,
        points: stats.points,
        wins: stats.wins,
        podiums: stats.podiums,
        dnfs: stats.dnfs,
        position: 0,
      };
    })
    .sort((a, b) => b.points - a.points)
    .map((standing, index) => ({ ...standing, position: index + 1 }));

  const constructorStandings: ConstructorStanding[] = Object.entries(
    constructorPoints
  )
    .map(([teamId, points]) => {
      const team = teams.find((t) => t.id === parseInt(teamId))!;
      return {
        teamId: team.id,
        teamName: team.name,
        teamColor: team.color,
        points: points,
        position: 0,
      };
    })
    .sort((a, b) => b.points - a.points)
    .map((standing, index) => ({ ...standing, position: index + 1 }));

  return { driverStandings, constructorStandings, raceResults: allRaceResults };
}

function recordTransfer(
  transfers: DriverTransfer[],
  driverId: number,
  fromTeamId: number | null,
  toTeamId: number | null,
  allDrivers: Driver[],
  allTeams: Team[]
) {
  const driver = allDrivers.find((d) => d.id === driverId);
  const fromTeam = fromTeamId ? allTeams.find((t) => t.id === fromTeamId) : null;
  const toTeam = toTeamId ? allTeams.find((t) => t.id === toTeamId) : null;

  if (driver) {
     transfers.push({
      driverName: driver.name,
      fromTeam: fromTeam ? { name: fromTeam.name, color: fromTeam.color } : null,
      toTeam: toTeam ? { name: toTeam.name, color: toTeam.color } : null,
    });
  }
}

export async function handleRetirementsAndAging(currentDrivers: Driver[]): Promise<{
  agedDrivers: Driver[];
  retiredDrivers: Driver[];
}> {
  const retiredDrivers: Driver[] = [];
  const agedDrivers = currentDrivers.map(d => ({ ...d, age: d.age + 1 }));
  
  const remainingDrivers = agedDrivers.filter(driver => {
      let retirementProb = 0;
      if (driver.age >= 40) {
          retirementProb = 0.40 + (driver.age - 40) * 0.1; // 40% at 40, increases by 10% each year
      } else if (driver.age >= 38) {
          retirementProb = 0.15; // 15% at 38
      } else if (driver.age >= 35) {
          retirementProb = 0.05; // 5% at 35
      }

      if (Math.random() < retirementProb) {
          retiredDrivers.push(driver);
          return false; // This driver retires
      }
      return true; // This driver continues
  });

  return { agedDrivers: remainingDrivers, retiredDrivers };
}


export async function handleDriverTransfers(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  teams: Team[],
  isPrestigeEnabled: boolean,
): Promise<{
  updatedDrivers: Driver[];
  transfers: DriverTransfer[];
}> {
  let updatedDrivers = JSON.parse(JSON.stringify(currentDrivers)) as Driver[];
  const transfers: DriverTransfer[] = [];
  const driverStandings = seasonResult.driverStandings;

  let driversWithTeams = updatedDrivers.filter(d => d.teamId !== null);
  let freeAgents = updatedDrivers.filter(d => d.teamId === null)
    .sort((a,b) => b.rating - a.rating); // Best free agents first

  // Identify teams with open seats (due to retirements)
  const teamDriverCounts: {[teamId: number]: number} = {};
  driversWithTeams.forEach(d => {
    if (d.teamId) {
       teamDriverCounts[d.teamId] = (teamDriverCounts[d.teamId] || 0) + 1;
    }
  });
  
  // Sort teams by prestige, so better teams get first pick of free agents
  const teamsWithOpenSeats = teams
    .filter(t => (teamDriverCounts[t.id] || 0) < 2)
    .sort((a,b) => b.prestige - a.prestige);

  // Fill open seats with best available free agents, considering prestige
  for (const team of teamsWithOpenSeats) {
     const seatsToFill = 2 - (teamDriverCounts[team.id] || 0);
     for (let i=0; i<seatsToFill; i++) {
        if(freeAgents.length > 0) {
            // Find the best agent willing to join
            let newHire: Driver | undefined;
            let newHireIndexInFa = -1;

            for(let j = 0; j < freeAgents.length; j++){
                const agent = freeAgents[j];
                // Higher rated drivers are pickier about prestige
                const prestigeThreshold = 2 + (agent.rating - 5) * 0.8; 
                if(!isPrestigeEnabled || team.prestige > prestigeThreshold || freeAgents.length === 1){
                    newHire = agent;
                    newHireIndexInFa = j;
                    break;
                }
            }
            
            if(newHire){
                freeAgents.splice(newHireIndexInFa, 1);
                const newHireIndexInAll = updatedDrivers.findIndex(d => d.id === newHire!.id);
                if(newHireIndexInAll !== -1) {
                    recordTransfer(transfers, newHire.id, null, team.id, currentDrivers, teams);
                    updatedDrivers[newHireIndexInAll].teamId = team.id;
                }
            }
        }
     }
  }

  // Update lists after filling seats
  driversWithTeams = updatedDrivers.filter(d => d.teamId !== null);
  freeAgents = updatedDrivers.filter(d => d.teamId === null).sort((a,b) => b.rating - a.rating);

  // --- INTER-TEAM TRANSFERS (only if prestige is on) ---
  if(isPrestigeEnabled){
    const performSwap = (driver1Id: number, driver2Id: number) => {
        const driver1Index = updatedDrivers.findIndex((d) => d.id === driver1Id);
        const driver2Index = updatedDrivers.findIndex((d) => d.id === driver2Id);
        if (driver1Index === -1 || driver2Index === -1) return false;

        const team1Id = updatedDrivers[driver1Index].teamId;
        const team2Id = updatedDrivers[driver2Index].teamId;
        
        if (team1Id === team2Id || !team1Id || !team2Id) return false;

        recordTransfer(transfers, driver1Id, team1Id, team2Id, currentDrivers, teams);
        recordTransfer(transfers, driver2Id, team2Id, team1Id, currentDrivers, teams);

        updatedDrivers[driver1Index].teamId = team2Id;
        updatedDrivers[driver2Index].teamId = team1Id;
        return true;
    };
    
    // Chance for top drivers in mid-tier teams to get poached by top teams
    const topTeams = teams.filter(t => t.prestige > 7.5).sort((a,b) => b.prestige - a.prestige);
    const midTeams = teams.filter(t => t.prestige >= 5 && t.prestige <= 7.5);

    if (topTeams.length > 0 && midTeams.length > 0 && Math.random() < 0.25) {
        const midDrivers = updatedDrivers.filter(d => midTeams.some(t => t.id === d.teamId)).sort((a,b) => b.rating - a.rating);
        if(midDrivers.length > 0) {
            const starMidDriver = midDrivers[0]; // Best driver in the midfield
            
            for(const topTeam of topTeams){
                const topTeamDrivers = updatedDrivers.filter(d => d.teamId === topTeam.id).sort((a,b) => a.rating - b.rating);
                if(topTeamDrivers.length > 0){
                    const worstTopDriver = topTeamDrivers[0]; // Worst driver in a top team
                    // If the mid driver is better and wants to move
                    if (starMidDriver.rating > worstTopDriver.rating + 0.5 && Math.random() < 0.5) {
                        const swapped = performSwap(starMidDriver.id, worstTopDriver.id);
                        if(swapped) break; // Only one big transfer of this type per season
                    }
                }
            }
        }
    }
    
    // Chance for underperforming drivers in high-prestige teams to be dropped
    const highPrestigeTeams = teams.filter(t => t.prestige > 7.0);
    for(const team of highPrestigeTeams){
      const teamDrivers = updatedDrivers.filter(d => d.teamId === team.id).sort((a,b) => a.rating - b.rating);
      if(teamDrivers.length > 1){
        const underperformer = teamDrivers[0];
        const teamStanding = seasonResult.constructorStandings.find(cs => cs.teamId === team.id);
        const driverStanding = seasonResult.driverStandings.find(ds => ds.driverId === underperformer.id);

        // High prestige team with poor results may drop a driver
        if(teamStanding && teamStanding.position > 4 && Math.random() < 0.4) {
            const bestAvailableAgent = freeAgents.sort((a,b) => b.rating - a.rating)[0];
            if (bestAvailableAgent && bestAvailableAgent.rating > underperformer.rating) {
                  const underperformerIndex = updatedDrivers.findIndex(d => d.id === underperformer.id);
                  const replacementIndex = updatedDrivers.findIndex(d => d.id === bestAvailableAgent.id);
                  if(underperformerIndex !== -1 && replacementIndex !== -1){
                      recordTransfer(transfers, underperformer.id, team.id, null, currentDrivers, teams);
                      recordTransfer(transfers, bestAvailableAgent.id, null, team.id, currentDrivers, teams);
                      
                      updatedDrivers[underperformerIndex].teamId = null;
                      updatedDrivers[replacementIndex].teamId = team.id;

                      freeAgents = updatedDrivers.filter(d => d.teamId === null);
                  }
            }
        }
      }
    }
  }

  return { updatedDrivers, transfers };
}


export async function handleRatingChanges(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[],
  regulationChange: RegulationChange,
  isPrestigeEnabled: boolean,
): Promise<{ newDrivers: Driver[]; newTeams: Team[] }> {
  const newDrivers = currentDrivers.map((driver) => {
    let change = 0;
    const currentRating = driver.rating;

    // Handle Free Agents
    if (driver.teamId === null) {
      change = Math.random() * 3 - 1.5; // Random change between -1.5 and 1.5
    } else {
      // Handle drivers with teams based on standings
      const standing = seasonResult.driverStandings.find(
        (s) => s.driverId === driver.id
      );
      
      if (standing) {
        if (standing.position <= 5) {
          change = Math.random() * 1.5; // Better performance, higher chance to increase: [0, 1.5)
        } else if (standing.position > 15) {
          change = Math.random() * -1.5; // Worse performance, higher chance to decrease: (-1.5, 0]
        } else {
          change = Math.random() * 2 - 1; // Mid-field, can go either way: [-1, 1)
        }
      } else {
        // Driver didn't participate or no standing found, small random change
        change = Math.random() * 2 - 1; 
      }
    }

    // Apply special logic for min/max ratings
    if (currentRating >= 10.0) {
      // If at max, change can only be negative or zero
      change = Math.random() * -2; // [ -2, 0 ]
    } else if (currentRating <= 1.0) {
      // If at min, change can only be positive or zero
      change = Math.random() * 2; // [ 0, 2 ]
    }

    // Ensure the change is within the overall bounds
    const ratingChange = Math.max(-2, Math.min(2, change));
    // Calculate and clamp the new rating between 1 and 10
    const newRating = Math.max(1, Math.min(10, currentRating + ratingChange));
    
    return { ...driver, rating: newRating };
  });

  const newTeams = currentTeams.map((team) => {
    // Performance Rating Change
    const perfRandomChange =
      Math.random() * (regulationChange.max - regulationChange.min) +
      regulationChange.min;
    let newPerfRating = Math.max(
      1,
      Math.min(10, team.performanceRating + perfRandomChange)
    );
    
    // Prestige Change
    let newPrestige = team.prestige;
    if (isPrestigeEnabled) {
        const standing = seasonResult.constructorStandings.find(s => s.teamId === team.id);
        let prestigeChange = 0;
        if (standing) {
            if (standing.position <= 3) {
                prestigeChange = Math.random() * 1.5 + 0.5; // Increase: [0.5, 2.0]
            } else if (standing.position >= 8) {
                prestigeChange = Math.random() * -1.5 - 0.5; // Decrease: [-2.0, -0.5]
            } else {
                prestigeChange = Math.random() * 1 - 0.5; // Fluctuate: [-0.5, 0.5]
            }
        }
        newPrestige = Math.max(1, Math.min(10, team.prestige + prestigeChange));
    }


    return { ...team, performanceRating: newPerfRating, prestige: newPrestige };
  });

  return { newDrivers, newTeams };
}

    