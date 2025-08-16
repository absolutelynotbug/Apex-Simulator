import { generateRaceNarrative } from '@/ai/flows/generate-race-narrative';
import type { Team, Driver, Race, SeasonResult, DriverStanding, ConstructorStanding, RaceResult } from './types';

const F1_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

export async function runSimulation(
  teams: Team[],
  drivers: Driver[],
  races: Race[]
): Promise<SeasonResult> {
  const driverPoints: { [key: number]: number } = Object.fromEntries(drivers.map(d => [d.id, 0]));
  const constructorPoints: { [key: number]: number } = Object.fromEntries(teams.map(t => [t.id, 0]));

  const raceResults: RaceResult[] = [];

  const narrativePromises: Promise<RaceResult>[] = races.map(async (race) => {
    const raceRanking: { driver: Driver; score: number }[] = [];

    for (const driver of drivers) {
      const team = teams.find(t => t.id === driver.teamId);
      if (!team) continue;

      // Rating scale is 1-10, so multiply to give it more weight in score
      const teamPerformance = team.performanceRating * 6;
      const driverPerformance = driver.rating * 4;
      const randomFactor = Math.random() * 2.5; // Adjusted for new scale

      const score = teamPerformance + driverPerformance + randomFactor;
      raceRanking.push({ driver, score });
    }

    raceRanking.sort((a, b) => b.score - a.score);

    raceRanking.forEach((result, index) => {
      if (index < F1_POINTS.length) {
        const points = F1_POINTS[index];
        driverPoints[result.driver.id] += points;
        if (result.driver.teamId) {
          constructorPoints[result.driver.teamId] += points;
        }
      }
    });

    const winner = raceRanking[0].driver;
    const podium = raceRanking.slice(0, 3).map(r => r.driver.name);
    
    // Simple key event generation for narrative context
    const surprisingResult = raceRanking.find(r => r.driver.rating < 7 && raceRanking.indexOf(r) < 5);
    let keyEvents = `A commanding victory for ${winner.name}.`;
    if(surprisingResult) {
        keyEvents += ` A standout performance from ${surprisingResult.driver.name} who secured an unexpected high finish.`
    } else {
        keyEvents += ` The main rivals battled fiercely behind the leader.`
    }
    
    try {
        const narrativeResponse = await generateRaceNarrative({
            raceName: race.name,
            winningDriver: winner.name,
            keyEvents,
        });

        return {
            raceName: race.name,
            podium: podium,
            narrative: narrativeResponse.narrative,
        };
    } catch(e) {
        console.error(`Failed to generate narrative for ${race.name}`, e);
        // Add a placeholder narrative on failure
         return {
            raceName: race.name,
            podium: podium,
            narrative: "An exciting race with many twists and turns.",
        };
    }
  });

  // Await all narrative promises to resolve
  const resolvedRaceResults = await Promise.all(narrativePromises);

  // Re-calculate final standings after all races are processed
  const finalDriverPoints: { [key: number]: number } = Object.fromEntries(drivers.map(d => [d.id, 0]));
  const finalConstructorPoints: { [key: number]: number } = Object.fromEntries(teams.map(t => [t.id, 0]));

  for (const race of races) {
     const raceRanking: { driver: Driver; score: number }[] = [];
     for (const driver of drivers) {
      const team = teams.find(t => t.id === driver.teamId);
      if (!team) continue;
      const teamPerformance = team.performanceRating * 6;
      const driverPerformance = driver.rating * 4;
      const randomFactor = Math.random() * 2.5;
      const score = teamPerformance + driverPerformance + randomFactor;
      raceRanking.push({ driver, score });
    }
    raceRanking.sort((a, b) => b.score - a.score);
    raceRanking.forEach((result, index) => {
      if (index < F1_POINTS.length) {
        const points = F1_POINTS[index];
        finalDriverPoints[result.driver.id] = (finalDriverPoints[result.driver.id] || 0) + points;
        if (result.driver.teamId) {
            finalConstructorPoints[result.driver.teamId] = (finalConstructorPoints[result.driver.teamId] || 0) + points;
        }
      }
    });
  }


  const driverStandings: DriverStanding[] = Object.entries(finalDriverPoints)
    .map(([driverId, points]) => {
      const driver = drivers.find(d => d.id === parseInt(driverId))!;
      const team = teams.find(t => t.id === driver.teamId)!;
      return {
        driverId: driver.id,
        driverName: driver.name,
        teamName: team.name,
        teamColor: team.color,
        points: points,
        position: 0,
      };
    })
    .sort((a, b) => b.points - a.points)
    .map((standing, index) => ({ ...standing, position: index + 1 }));

  const constructorStandings: ConstructorStanding[] = Object.entries(finalConstructorPoints)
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
  const newDrivers = [...currentDrivers];

  // Identify bottom 5 drivers
  const bottomDrivers = seasonResult.driverStandings.slice(-5).map(ds => {
    return newDrivers.find(d => d.id === ds.driverId)!;
  });

  // Identify top 5 drivers not in top 2 teams
  const topTeams = seasonResult.constructorStandings.slice(0, 2).map(cs => cs.teamId);
  const topDrivers = seasonResult.driverStandings
    .filter(ds => {
      const driver = newDrivers.find(d => d.id === ds.driverId)!;
      return !topTeams.includes(driver.teamId);
    })
    .slice(0, 5)
    .map(ds => newDrivers.find(d => d.id === ds.driverId)!);

  // Attempt a swap
  const driverToSwapOut = bottomDrivers[Math.floor(Math.random() * bottomDrivers.length)];
  const driverToSwapIn = topDrivers[Math.floor(Math.random() * topDrivers.length)];

  if (driverToSwapOut && driverToSwapIn && driverToSwapOut.teamId !== driverToSwapIn.teamId) {
    const originalTeamIdOut = driverToSwapOut.teamId;
    const originalTeamIdIn = driverToSwapIn.teamId;

    // Perform the swap
    const driverOutIndex = newDrivers.findIndex(d => d.id === driverToSwapOut.id);
    const driverInIndex = newDrivers.findIndex(d => d.id === driverToSwapIn.id);

    if (driverOutIndex > -1 && driverInIndex > -1) {
        newDrivers[driverOutIndex] = { ...driverToSwapOut, teamId: originalTeamIdIn };
        newDrivers[driverInIndex] = { ...driverToSwapIn, teamId: originalTeamIdOut };
    }
  }

  return newDrivers;
}
