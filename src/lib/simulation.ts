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

  const narrativePromises: Promise<RaceResult>[] = [];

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
  let newDrivers = JSON.parse(JSON.stringify(currentDrivers)) as Driver[];
  const driverStandings = seasonResult.driverStandings;

  const teamTiers = {
    top: seasonResult.constructorStandings.slice(0, 3).map((t) => t.teamId),
    mid: seasonResult.constructorStandings.slice(3, 7).map((t) => t.teamId),
    bottom: seasonResult.constructorStandings.slice(7, 10).map((t) => t.teamId),
  };

  const getDriverTier = (driverId: number): keyof typeof teamTiers | null => {
    const driver = newDrivers.find((d) => d.id === driverId);
    if (!driver) return null;
    for (const tier in teamTiers) {
      if (teamTiers[tier as keyof typeof teamTiers].includes(driver.teamId)) {
        return tier as keyof typeof teamTiers;
      }
    }
    return null;
  };

  const driversByTier = {
    top: newDrivers.filter(
      (d) => getDriverTier(d.id) === 'top'
    ),
    mid: newDrivers.filter(
      (d) => getDriverTier(d.id) === 'mid'
    ),
    bottom: newDrivers.filter(
      (d) => getDriverTier(d.id) === 'bottom'
    ),
  };

  // Sort drivers within each tier by their championship position
  for (const tier in driversByTier) {
    driversByTier[tier as keyof typeof driversByTier].sort((a, b) => {
      const posA = driverStandings.find(d => d.driverId === a.id)!.position;
      const posB = driverStandings.find(d => d.driverId === b.id)!.position;
      return posA - posB;
    });
  }

  // --- Transfer Logic ---
  const transferProbability = 0.6; // 60% chance a transfer opportunity is taken

  // 1. Potential swap between worst top-tier driver and best mid-tier driver
  if (driversByTier.top.length > 0 && driversByTier.mid.length > 0 && Math.random() < transferProbability) {
    const worstTopDriver = driversByTier.top[driversByTier.top.length - 1];
    const bestMidDriver = driversByTier.mid[0];

    // Condition: Worst top driver finished below the best mid driver
    const worstTopPos = driverStandings.find(d => d.driverId === worstTopDriver.id)!.position;
    const bestMidPos = driverStandings.find(d => d.driverId === bestMidDriver.id)!.position;

    if (worstTopPos > bestMidPos) {
      const driverOutIndex = newDrivers.findIndex(d => d.id === worstTopDriver.id);
      const driverInIndex = newDrivers.findIndex(d => d.id === bestMidDriver.id);

      const tempTeamId = newDrivers[driverOutIndex].teamId;
      newDrivers[driverOutIndex].teamId = newDrivers[driverInIndex].teamId;
      newDrivers[driverInIndex].teamId = tempTeamId;
    }
  }

  // 2. Potential swap between worst mid-tier driver and best bottom-tier driver
  if (driversByTier.mid.length > 0 && driversByTier.bottom.length > 0 && Math.random() < transferProbability) {
    const worstMidDriver = driversByTier.mid[driversByTier.mid.length - 1];
    const bestBottomDriver = driversByTier.bottom[0];
    
    // Condition: Worst mid driver finished below best bottom driver
    const worstMidPos = driverStandings.find(d => d.driverId === worstMidDriver.id)!.position;
    const bestBottomPos = driverStandings.find(d => d.driverId === bestBottomDriver.id)!.position;

    if (worstMidPos > bestBottomPos) {
       const driverOutIndex = newDrivers.findIndex(d => d.id === worstMidDriver.id);
       const driverInIndex = newDrivers.findIndex(d => d.id === bestBottomDriver.id);

       const tempTeamId = newDrivers[driverOutIndex].teamId;
       newDrivers[driverOutIndex].teamId = newDrivers[driverInIndex].teamId;
       newDrivers[driverInIndex].teamId = tempTeamId;
    }
  }

  // 3. Potential swap for the absolute worst driver of the season
  if (driversByTier.bottom.length > 1 && Math.random() < transferProbability) {
     const lastPlaceDriver = driverStandings[driverStandings.length - 1];
     const secondToLastPlaceDriver = driverStandings[driverStandings.length - 2];

     // only swap if they are in different teams
     const lastDriverInfo = newDrivers.find(d => d.id === lastPlaceDriver.driverId);
     const secondLastDriverInfo = newDrivers.find(d => d.id === secondToLastPlaceDriver.driverId);
     
     if (lastDriverInfo && secondLastDriverInfo && lastDriverInfo.teamId !== secondLastDriverInfo.teamId) {
        const driverOutIndex = newDrivers.findIndex(d => d.id === lastPlaceDriver.driverId);
        const driverInIndex = newDrivers.findIndex(d => d.id === secondToLastPlaceDriver.driverId);

        const tempTeamId = newDrivers[driverOutIndex].teamId;
        newDrivers[driverOutIndex].teamId = newDrivers[driverInIndex].teamId;
        newDrivers[driverInIndex].teamId = tempTeamId;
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
