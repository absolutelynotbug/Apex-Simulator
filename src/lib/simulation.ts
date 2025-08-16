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
  races: Race[]
): Promise<SeasonResult> {
  const driverStats: { [key: number]: DriverStats } = Object.fromEntries(
    drivers.map((d) => [d.id, { points: 0, wins: 0, podiums: 0, dnfs: 0 }])
  );
  const constructorPoints: { [key: number]: number } = Object.fromEntries(
    teams.map((t) => [t.id, 0])
  );

  const narrativePromises: Promise<{
    raceName: string;
    podium: string[];
    narrative: string;
  }>[] = [];

  for (const race of races) {
    const raceRanking: { driver: Driver; score: number }[] = [];
    const dnfDrivers: Driver[] = [];

    for (const driver of drivers) {
      const team = teams.find((t) => t.id === driver.teamId);
      if (!team) continue;

      // DNF Calculation
      const dnfProbability =
        DNF_PROBABILITY_BASE +
        (10 - team.performanceRating) * 0.005 +
        (10 - driver.rating) * 0.005;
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
          constructorPoints[result.driver.teamId] =
            (constructorPoints[result.driver.teamId] || 0) + points;
        }
      }
      // Wins & Podiums
      if (index === 0) driverStats[driverId].wins++;
      if (index < 3) driverStats[driverId].podiums++;
    });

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

    narrativePromises.push(
      generateRaceNarrative({
        raceName: race.name,
        winningDriver: winner.name,
        keyEvents,
      })
        .then((response) => ({
          raceName: race.name,
          podium,
          narrative: response.narrative,
        }))
        .catch((e) => {
          console.error(`Failed to generate narrative for ${race.name}`, e);
          return {
            raceName: race.name,
            podium,
            narrative: 'An exciting race with many twists and turns.',
          };
        })
    );
  }

  const raceResults = await Promise.all(narrativePromises);

  const driverStandings: DriverStanding[] = Object.entries(driverStats)
    .map(([driverId, stats]) => {
      const driver = drivers.find((d) => d.id === parseInt(driverId))!;
      const team = teams.find((t) => t.id === driver.teamId)!;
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

  return { driverStandings, constructorStandings, raceResults };
}

export function handleDriverTransfers(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  teams: Team[]
): Driver[] {
  let newDrivers = [...currentDrivers];

  const teamRatings = teams.reduce((acc, team) => {
    acc[team.id] = team.performanceRating;
    return acc;
  }, {} as Record<number, number>);

  const driverScores = seasonResult.driverStandings
    .map((ds) => {
      const driver = newDrivers.find((d) => d.id === ds.driverId)!;
      const teamRating = teamRatings[driver.teamId] || 5;
      const score =
        (ds.points * 1.0 + ds.wins * 10 + ds.podiums * 5 - ds.dnfs * 5) /
        teamRating;
      return {
        driverId: ds.driverId,
        teamId: driver.teamId,
        score,
        position: ds.position,
      };
    })
    .sort((a, b) => b.score - a.score);

  const topTeamIds = seasonResult.constructorStandings
    .slice(0, 4)
    .map((cs) => cs.teamId);
  const bottomTeamIds = seasonResult.constructorStandings
    .slice(-4)
    .map((cs) => cs.teamId);

  const underperformersInTopTeams = driverScores.filter(
    (d) => topTeamIds.includes(d.teamId) && d.position > 10
  );
  const overperformersInBottomTeams = driverScores.filter(
    (d) => bottomTeamIds.includes(d.teamId) && d.position <= 10
  );

  if (underperformersInTopTeams.length > 0 && overperformersInBottomTeams.length > 0) {
    const driverToSwapOut = underperformersInTopTeams.sort(
      (a, b) => b.position - a.position
    )[0];
    const driverToSwapIn = overperformersInBottomTeams.sort(
      (a, b) => a.position - b.position
    )[0];

    if (
      driverToSwapOut &&
      driverToSwapIn &&
      driverToSwapOut.teamId !== driverToSwapIn.teamId
    ) {
      const driverOutIndex = newDrivers.findIndex(
        (d) => d.id === driverToSwapOut.driverId
      );
      const driverInIndex = newDrivers.findIndex(
        (d) => d.id === driverToSwapIn.driverId
      );

      if (driverOutIndex > -1 && driverInIndex > -1) {
        newDrivers[driverOutIndex].teamId = driverToSwapIn.teamId;
        newDrivers[driverInIndex].teamId = driverToSwapOut.teamId;
      }
    }
  }

  return newDrivers;
}

export function handleRatingChanges(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[],
  regulationChange: RegulationChange
): { newDrivers: Driver[]; newTeams: Team[] } {
  const newDrivers = currentDrivers.map((driver) => {
    const standing = seasonResult.driverStandings.find(
      (s) => s.driverId === driver.id
    );
    let change = 0;
    if (standing) {
      // Small boost for top 5, small penalty for bottom 5
      if (standing.position <= 5) {
        change = Math.random() * 1.5; // 0 to 1.5
      } else if (standing.position > 15) {
        change = Math.random() * -1.5; // -1.5 to 0
      } else {
        change = Math.random() * 2 - 1; // -1 to 1
      }
    } else {
      change = Math.random() * 2 - 1; //-1 to 1
    }

    // Clamp change between -2 and 2
    const ratingChange = Math.max(-2, Math.min(2, change));
    // Clamp new rating between 1 and 10
    const newRating = Math.max(1, Math.min(10, driver.rating + ratingChange));
    return { ...driver, rating: newRating };
  });

  const newTeams = currentTeams.map((team) => {
    const randomChange =
      Math.random() * (regulationChange.max - regulationChange.min) +
      regulationChange.min;
    // Clamp new rating between 1 and 10
    const newRating = Math.max(
      1,
      Math.min(10, team.performanceRating + randomChange)
    );
    return { ...team, performanceRating: newRating };
  });

  return { newDrivers, newTeams };
}
