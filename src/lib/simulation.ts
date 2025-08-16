import { generateRaceNarrative } from '@/ai/flows/generate-race-narrative';
import type { Team, Driver, Race, SeasonResult, DriverStanding, ConstructorStanding, RaceResult } from './types';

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
  races: Race[]
): Promise<SeasonResult> {
  const driverStats: { [key: number]: DriverStats } = Object.fromEntries(
    drivers.map(d => [d.id, { points: 0, wins: 0, podiums: 0, dnfs: 0 }])
  );
  const constructorPoints: { [key: number]: number } = Object.fromEntries(teams.map(t => [t.id, 0]));

  const raceResults: RaceResult[] = [];

  const narrativePromises = races.map(async (race) => {
    const raceRanking: { driver: Driver; score: number }[] = [];
    const dnfDrivers: Driver[] = [];

    for (const driver of drivers) {
      const team = teams.find(t => t.id === driver.teamId);
      if (!team) continue;

      // DNF Calculation
      const dnfProbability = DNF_PROBABILITY_BASE + (10 - team.performanceRating) * 0.005 + (10 - driver.rating) * 0.005;
      if (Math.random() < dnfProbability) {
        dnfDrivers.push(driver);
        driverStats[driver.id].dnfs++;
        continue; // Skip to next driver, they don't score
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
      // Points
      if (index < F1_POINTS.length) {
        const points = F1_POINTS[index];
        driverStats[driverId].points += points;
        if (result.driver.teamId) {
          constructorPoints[result.driver.teamId] = (constructorPoints[result.driver.teamId] || 0) + points;
        }
      }
      // Wins & Podiums
      if (index === 0) driverStats[driverId].wins++;
      if (index < 3) driverStats[driverId].podiums++;
    });

    const winner = raceRanking[0].driver;
    const podium = raceRanking.slice(0, 3).map(r => r.driver.name);
    
    let keyEvents = `A commanding victory for ${winner.name}.`;
    const surprisingResult = raceRanking.find(r => r.driver.rating < 7 && raceRanking.indexOf(r) < 5);
    if(surprisingResult) {
        keyEvents += ` A standout performance from ${surprisingResult.driver.name} who secured an unexpected high finish.`
    } else {
        keyEvents += ` The main rivals battled fiercely behind the leader.`
    }
    if (dnfDrivers.length > 0) {
        keyEvents += ` The race saw ${dnfDrivers.length} retirement(s), including ${dnfDrivers.map(d => d.name).join(', ')}.`
    }
    
    try {
        const narrativeResponse = await generateRaceNarrative({
            raceName: race.name,
            winningDriver: winner.name,
            keyEvents,
        });
        return { raceName: race.name, podium, narrative: narrativeResponse.narrative };
    } catch(e) {
        console.error(`Failed to generate narrative for ${race.name}`, e);
        return { raceName: race.name, podium, narrative: "An exciting race with many twists and turns." };
    }
  });

  const resolvedRaceResults = await Promise.all(narrativePromises);

  const driverStandings: DriverStanding[] = Object.entries(driverStats)
    .map(([driverId, stats]) => {
      const driver = drivers.find(d => d.id === parseInt(driverId))!;
      const team = teams.find(t => t.id === driver.teamId)!;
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

  const constructorStandings: ConstructorStanding[] = Object.entries(constructorPoints)
    .map(([teamId, points]) => {
      const team = teams.find(t => t.id === parseInt(teamId))!;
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

  return { driverStandings, constructorStandings, raceResults: resolvedRaceResults };
}

export function handleDriverTransfers(seasonResult: SeasonResult, currentDrivers: Driver[], teams: Team[]): Driver[] {
    let newDrivers = [...currentDrivers];

    const driverScores = seasonResult.driverStandings.map(ds => {
        const score = (ds.points * 1) + (ds.wins * 10) + (ds.podiums * 5) - (ds.dnfs * 5);
        return { driverId: ds.driverId, score };
    }).sort((a, b) => a.score - b.score);

    const bottomDrivers = driverScores.slice(0, 5).map(s => newDrivers.find(d => d.id === s.driverId)!);
    
    const topConstructorIds = seasonResult.constructorStandings.slice(0, 2).map(cs => cs.teamId);

    const topDriversFromOtherTeams = seasonResult.driverStandings
        .filter(ds => {
            const driver = newDrivers.find(d => d.id === ds.driverId)!;
            return !topConstructorIds.includes(driver.teamId);
        })
        .slice(0, 5)
        .map(ds => newDrivers.find(d => d.id === ds.driverId)!);

    // Ensure there are drivers to swap
    if (bottomDrivers.length === 0 || topDriversFromOtherTeams.length === 0) {
        return newDrivers;
    }

    const driverToSwapOut = bottomDrivers[Math.floor(Math.random() * bottomDrivers.length)];
    const driverToSwapIn = topDriversFromOtherTeams[Math.floor(Math.random() * topDriversFromOtherTeams.length)];

    if (driverToSwapOut && driverToSwapIn && driverToSwapOut.teamId !== driverToSwapIn.teamId) {
        const originalTeamIdOut = driverToSwapOut.teamId;
        const originalTeamIdIn = driverToSwapIn.teamId;
        
        // Find teammates
        const teammateOfDriverOut = newDrivers.find(d => d.teamId === originalTeamIdOut && d.id !== driverToSwapOut.id);
        const teammateOfDriverIn = newDrivers.find(d => d.teamId === originalTeamIdIn && d.id !== driverToSwapIn.id);
        
        // Prevent swapping with a teammate
        if (teammateOfDriverOut?.id === driverToSwapIn.id || teammateOfDriverIn?.id === driverToSwapOut.id) {
            return newDrivers;
        }

        const driverOutIndex = newDrivers.findIndex(d => d.id === driverToSwapOut.id);
        const driverInIndex = newDrivers.findIndex(d => d.id === driverToSwapIn.id);

        if (driverOutIndex > -1 && driverInIndex > -1) {
            newDrivers[driverOutIndex] = { ...newDrivers[driverOutIndex], teamId: originalTeamIdIn };
            newDrivers[driverInIndex] = { ...newDrivers[driverInIndex], teamId: originalTeamIdOut };
        }
    }

    return newDrivers;
}
