import { generateRaceNarrative } from '@/ai/flows/generate-race-narrative';
import type { Team, Driver, Race, SeasonResult, DriverStanding, ConstructorStanding, RaceResult } from './types';

const F1_POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

// Helper to introduce a delay
const delay = (ms: number) => new Promise(res => setTimeout(res, ms));

export async function runSimulation(
  teams: Team[],
  drivers: Driver[],
  races: Race[]
): Promise<SeasonResult> {
  const driverPoints: { [key: number]: number } = Object.fromEntries(drivers.map(d => [d.id, 0]));
  const constructorPoints: { [key: number]: number } = Object.fromEntries(teams.map(t => [t.id, 0]));

  const raceResults: RaceResult[] = [];

  for (const race of races) {
    const raceRanking: { driver: Driver; score: number }[] = [];

    for (const driver of drivers) {
      const team = teams.find(t => t.id === driver.teamId);
      if (!team) continue;

      const teamPerformance = team.performanceRating * 0.6;
      const driverPerformance = driver.rating * 0.4;
      const randomFactor = Math.random() * 25; // Adds unpredictability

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
    const surprisingResult = raceRanking.find(r => r.driver.rating < 85 && raceRanking.indexOf(r) < 5);
    let keyEvents = `A commanding victory for ${winner.name}.`;
    if(surprisingResult) {
        keyEvents += ` A standout performance from ${surprisingResult.driver.name} who secured an unexpected high finish.`
    } else {
        keyEvents += ` The main rivals battled fiercely behind the leader.`
    }

    // Process narrative generation sequentially to avoid rate limiting
    try {
        const narrativeResponse = await generateRaceNarrative({
            raceName: race.name,
            winningDriver: winner.name,
            keyEvents,
        });

        raceResults.push({
            raceName: race.name,
            podium: podium,
            narrative: narrativeResponse.narrative,
        });
    } catch(e) {
        console.error(`Failed to generate narrative for ${race.name}`, e);
        // Add a placeholder narrative on failure
         raceResults.push({
            raceName: race.name,
            podium: podium,
            narrative: "An exciting race with many twists and turns.",
        });
    }
  }

  const driverStandings: DriverStanding[] = Object.entries(driverPoints)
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

  return { driverStandings, constructorStandings, raceResults };
}
