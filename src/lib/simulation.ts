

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
  EngineSupplier,
  OffSeasonActivity,
  OffSeasonResult,
  TeamOffer,
  RatingSystem,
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
  engineSuppliers: EngineSupplier[],
  isEngineSupplierEnabled: boolean,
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
      
      const engine = engineSuppliers.find(e => e.id === team.engineSupplierId);

      let teamPerformance = team.performanceRating;
      if (isEngineSupplierEnabled && engine) {
        teamPerformance = (team.performanceRating + engine.rating) / 2;
      }

      const dnfProbability =
        DNF_PROBABILITY_BASE +
        (10 - teamPerformance) * 0.005 +
        (10 - driver.rating) * 0.005;
      if (Math.random() < dnfProbability) {
        dnfDrivers.push(driver);
        driverStats[driver.id].dnfs++;
        continue;
      }

      const teamScore = teamPerformance * 6;
      const driverPerformance = driver.rating * 4;
      const randomFactor = Math.random() * 2.5;

      const score = teamScore + driverPerformance + randomFactor;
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
  allTeams: Team[],
  isPromotion: boolean = false,
  replacementFor?: string,
) {
  const driver = allDrivers.find((d) => d.id === driverId);
  const fromTeam = fromTeamId ? allTeams.find((t) => t.id === fromTeamId) : null;
  const toTeam = toTeamId ? allTeams.find((t) => t.id === toTeamId) : null;

  if (driver) {
     transfers.push({
      driverName: driver.name,
      fromTeam: fromTeam ? { name: fromTeam.name, color: fromTeam.color } : null,
      toTeam: toTeam ? { name: toTeam.name, color: toTeam.color } : null,
      isPromotion,
      replacementFor,
    });
  }
}

async function handleRetirementsAndAging(currentDrivers: Driver[]): Promise<{
  agedDrivers: Driver[];
  retiredDrivers: Driver[];
}> {
  const retiredDrivers: Driver[] = [];
  const agedDrivers = currentDrivers.map(d => ({ 
      ...d, 
      age: d.age + 1,
      seasonsRemaining: Math.max(0, d.seasonsRemaining - 1),
  }));
  
  const remainingDrivers = agedDrivers.filter(driver => {
      if (driver.isPlayer) return true; // Player doesn't auto-retire

      let retirementProb = 0;
      if (driver.age >= 40) {
          retirementProb = 0.40 + (driver.age - 40) * 0.1; // 40% at 40, increases by 10% each year
      } else if (driver.age >= 38) {
          retirementProb = 0.15; // 15% at 38
      } else if (driver.age >= 35) {
          retirementProb = 0.05; // 5% at 35
      }

      // If contract is up, more likely to retire
      if (driver.seasonsRemaining === 0) {
          retirementProb *= 1.5;
      }

      if (Math.random() < retirementProb) {
          retiredDrivers.push(driver);
          return false; // This driver retires
      }
      return true; // This driver continues
  });

  return { agedDrivers: remainingDrivers, retiredDrivers };
}


async function handleDriverTransfers(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  teams: Team[],
  isPrestigeEnabled: boolean,
  isAffiliationEnabled: boolean,
  isContractsEnabled: boolean,
  isCareerModeEnabled: boolean,
  isAffiliateDriverSystemEnabled: boolean,
): Promise<{
  updatedDrivers: Driver[];
  transfers: DriverTransfer[];
  contractActivities: OffSeasonActivity[];
  playerOffers: TeamOffer[];
}> {
  const preTransferDrivers = JSON.parse(JSON.stringify(currentDrivers)) as Driver[];
  let updatedDrivers = JSON.parse(JSON.stringify(currentDrivers)) as Driver[];
  const transfers: DriverTransfer[] = [];
  const contractActivities: OffSeasonActivity[] = [];
  let playerOffers: TeamOffer[] = [];
  const playerDriver = updatedDrivers.find(d => d.isPlayer);

  const getDriversInTeam = (teamId: number) => updatedDrivers.filter(d => d.teamId === teamId);

  const calculateFormAdjustedRating = (driver: Driver): number => {
    const standing = seasonResult.driverStandings.find(s => s.driverId === driver.id);
    if (!standing) {
      return driver.rating; // Return base rating if no standing found
    }
    
    // Bonus is higher for better positions (lower position number)
    const positionBonus = (21 - standing.position) * 0.15; // Max bonus of 3.0 for P1, penalty for P20+
    
    // Factor in wins
    const winBonus = standing.wins * 0.2;
    
    const formAdjustedRating = driver.rating + positionBonus + winBonus;
    return Math.max(1, Math.min(10, formAdjustedRating)); // Clamp between 1 and 10
  };
  
  // Free agents are drivers whose contract is up OR they have no team
  let freeAgents = updatedDrivers.filter(d => (isContractsEnabled && d.seasonsRemaining === 0) || d.teamId === null)
    .sort((a,b) => calculateFormAdjustedRating(b) - calculateFormAdjustedRating(a));
  
  // Drivers locked into a contract or by promotion
  let lockedDrivers: Driver[] = isContractsEnabled ? updatedDrivers.filter(d => d.seasonsRemaining > 0) : [];

  const performSwap = (driver1Id: number, driver2Id: number, isPromotion: boolean = false) => {
    const driver1Index = updatedDrivers.findIndex((d) => d.id === driver1Id);
    const driver2Index = updatedDrivers.findIndex((d) => d.id === driver2Id);
    if (driver1Index === -1 || driver2Index === -1) return false;

    const team1Id = updatedDrivers[driver1Index].teamId;
    const team2Id = updatedDrivers[driver2Index].teamId;
    
    if (team1Id === team2Id || !team1Id || !team2Id) return false;

    recordTransfer(transfers, driver1Id, team1Id, team2Id, preTransferDrivers, teams, isPromotion);
    recordTransfer(transfers, driver2Id, team2Id, team1Id, preTransferDrivers, teams);

    updatedDrivers[driver1Index].teamId = team2Id;
    updatedDrivers[driver2Index].teamId = team1Id;
    return true;
  };
  
  // --- AFFILIATION PROMOTIONS (Skip if player is involved) ---
  if (isAffiliationEnabled) {
      for (const seniorTeam of teams.filter(t => !t.seniorTeamId)) {
          const juniorTeams = teams.filter(t => t.seniorTeamId === seniorTeam.id);
          if (juniorTeams.length === 0) continue;

          const seniorTeamDrivers = getDriversInTeam(seniorTeam.id).sort((a,b) => calculateFormAdjustedRating(a) - calculateFormAdjustedRating(b));
          const juniorTeamDrivers = updatedDrivers.filter(d => juniorTeams.some(jt => jt.id === d.teamId)).sort((a,b) => calculateFormAdjustedRating(b) - calculateFormAdjustedRating(a));

          if (seniorTeamDrivers.length === 0 || juniorTeamDrivers.length === 0) continue;

          const worstSeniorDriver = seniorTeamDrivers[0];
          const bestJuniorDriver = juniorTeamDrivers[0];
          
          if (isCareerModeEnabled && (worstSeniorDriver.isPlayer || bestJuniorDriver.isPlayer)) {
              continue;
          }

          if (isContractsEnabled && (worstSeniorDriver.seasonsRemaining > 0 || bestJuniorDriver.seasonsRemaining > 0)) {
              continue; // Can't promote if one of them is in a contract
          }
          
          const ratingGap = calculateFormAdjustedRating(bestJuniorDriver) - calculateFormAdjustedRating(worstSeniorDriver);
          const wantsToMove = Math.random() < 0.2 + ratingGap * 0.2; 
          
          if (ratingGap > 0.5 && wantsToMove) {
              const swapped = performSwap(bestJuniorDriver.id, worstSeniorDriver.id, true);
              if (swapped) {
                 lockedDrivers.push(...updatedDrivers.filter(d => d.id === bestJuniorDriver.id || d.id === worstSeniorDriver.id));
                 freeAgents = freeAgents.filter(d => d.id !== bestJuniorDriver.id && d.id !== worstSeniorDriver.id);
                 continue;
              }
          }
      }
  }

  // --- PROGRAM SIGNINGS ---
  if (isAffiliateDriverSystemEnabled) {
    const teamsWithAffiliations = teams.filter(t => t.affiliation);
    for (const team of teamsWithAffiliations) {
        const programDrivers = updatedDrivers.filter(d => d.affiliation === team.affiliation);
        if (programDrivers.length >= 2) continue; // Program is full

        const potentialRecruits = updatedDrivers.filter(d => 
            d.teamId === null && 
            !d.affiliation &&
            !d.isPlayer
        ).sort((a,b) => {
            const scoreA = a.rating - (a.age * 0.05);
            const scoreB = b.rating - (b.age * 0.05);
            return scoreB - scoreA;
        });

        if (potentialRecruits.length === 0) continue;

        const desireToSign = 0.15 + (8 - team.prestige) * 0.05; // Lower prestige teams are more eager
        if (Math.random() < desireToSign) {
            const recruit = potentialRecruits[0];
            const recruitIndex = updatedDrivers.findIndex(d => d.id === recruit.id);
            if (recruitIndex > -1) {
                updatedDrivers[recruitIndex].affiliation = team.affiliation!;
                contractActivities.push({
                    type: 'offer',
                    message: `${team.name} has signed ${recruit.name} to their young driver program.`
                });
            }
        }
    }
  }


  // RENEW/REPLACE existing contracts
  if (isContractsEnabled) {
      const driversWithExpiredContracts = [...updatedDrivers.filter(d => !d.isPlayer && d.seasonsRemaining === 0 && d.teamId !== null && !lockedDrivers.some(ld => ld.id === d.id))];

      for (const driver of driversWithExpiredContracts) {
         const driverIndex = updatedDrivers.findIndex(d => d.id === driver.id);
         if (driverIndex === -1) continue;

         const team = teams.find(t => t.id === driver.teamId);
         if (!team) continue;
        
         const driverStanding = seasonResult.driverStandings.find(s => s.driverId === driver.id);
         const teammate = updatedDrivers.find(d => d.teamId === team.id && d.id !== driver.id);
         const teammateStanding = teammate ? seasonResult.driverStandings.find(s => s.driverId === teammate.id) : undefined;
         
         let renewalChance = 0.5; // Base chance

         if (driverStanding) {
            // Strong performance boosts chance significantly
            if (driverStanding.position <= 3 || driverStanding.wins >= 5) renewalChance = 1.0; 
            else if (driverStanding.position <= 10 || driverStanding.wins > 0) renewalChance += 0.4;
            else if (driverStanding.position > 15) renewalChance -= 0.3;

            // Compare to teammate
            if (teammateStanding) {
                const positionDiff = teammateStanding.position - driverStanding.position; // Positive if driver is ahead
                const pointsDiff = driverStanding.points - teammateStanding.points;
                if (positionDiff > 5 || pointsDiff > 50) {
                    renewalChance += 0.2; // Clearly beat teammate
                } else if (positionDiff < -5 || pointsDiff < -50) {
                    renewalChance -= 0.4; // Clearly beaten by teammate
                }
            }
         } else {
             // No standing data, likely a poor season or reserve driver
             renewalChance = 0.1;
         }


         if (Math.random() < renewalChance) {
             const newDuration = Math.floor(Math.random() * 3) + 1; // 1-3 seasons
             updatedDrivers[driverIndex].seasonsRemaining = newDuration;
             updatedDrivers[driverIndex].contractDuration = newDuration;
             contractActivities.push({
                 type: 'contract',
                 driverName: driver.name,
                 message: `${driver.name} signs a new ${newDuration}-year contract with ${team.name}.`
             });
             // Add to locked drivers to prevent further moves
             lockedDrivers.push(updatedDrivers[driverIndex]);
         } else {
             // --- TEAM REPLACES DRIVER ---
             const currentFreeAgents = updatedDrivers.filter(d => d.teamId === null && d.id !== driver.id && !lockedDrivers.some(ld => ld.id === d.id)).sort((a,b) => calculateFormAdjustedRating(b) - calculateFormAdjustedRating(a));
             
             // Find a replacement ONLY if they are better than the current driver
             const replacement = currentFreeAgents.find(fa => calculateFormAdjustedRating(fa) > calculateFormAdjustedRating(driver));

             if (replacement) {
                 const replacementIndex = updatedDrivers.findIndex(d => d.id === replacement.id);
                 const oldDriverIndex = updatedDrivers.findIndex(d => d.id === driver.id);
                 if (replacementIndex === -1 || oldDriverIndex === -1) continue;
                 
                 // Old driver becomes a free agent
                 updatedDrivers[oldDriverIndex].teamId = null;

                 // New driver joins team
                 updatedDrivers[replacementIndex].teamId = team.id;
                 const newDuration = Math.floor(Math.random() * 3) + 1; // 1-3 years
                 updatedDrivers[replacementIndex].seasonsRemaining = newDuration;
                 updatedDrivers[replacementIndex].contractDuration = newDuration;
                 
                 contractActivities.push({
                     type: 'transfer',
                     driverName: replacement.name,
                     message: `${team.name} signs ${replacement.name} to a ${newDuration}-year contract, replacing ${driver.name}.`
                 });
                 // Lock the new hire
                 lockedDrivers.push(updatedDrivers[replacementIndex]);

             } else {
                 // No suitable replacement found, renew the current driver's contract out of necessity
                 const newDuration = 1; // 1-year deal
                 updatedDrivers[driverIndex].seasonsRemaining = newDuration;
                 updatedDrivers[driverIndex].contractDuration = newDuration;
                 contractActivities.push({
                     type: 'contract',
                     driverName: driver.name,
                     message: `${driver.name} signs a new ${newDuration}-year contract with ${team.name}.`
                 });
                 lockedDrivers.push(updatedDrivers[driverIndex]);
             }
         }
      }
  }
  
  // --- CAREER MODE OFFERS ---
  if (isCareerModeEnabled && playerDriver && isContractsEnabled && playerDriver.seasonsRemaining === 0) {
      const playerStanding = seasonResult.driverStandings.find(s => s.driverId === playerDriver.id);
      
      if (playerStanding) {
          const playerTeam = teams.find(pt => pt.id === playerDriver.teamId);
          let wasFired = false;
          
          // 1. Renewal Offer from current team
          if (playerTeam) {
            let renewalChance = 0.1;
            const constructorStanding = seasonResult.constructorStandings.find(cs => cs.teamId === playerTeam.id);
            if(constructorStanding){
                // Heuristic: expected position is based on constructor standing
                // e.g. P1 constructor -> expected P1-P4, P5 constructor -> P9-P12
                const expectedPosition = constructorStanding.position * 2.2 - 2;
                const performanceDelta = expectedPosition - playerStanding.position;

                if (performanceDelta > 5) renewalChance = 0.95; // Significantly outperformed car
                else if (performanceDelta >= 0) renewalChance = 0.8; // Met or slightly beat expectations
                else if (performanceDelta > -5) renewalChance = 0.4; // Slightly underperformed
                else renewalChance = 0.0; // Massively underperformed
            }

            if (Math.random() < renewalChance) {
                let contractLength = 1;
                if (playerStanding.position <= 3) contractLength = 3;
                else if (playerStanding.position <= 10) contractLength = 2;

                playerOffers.push({
                    teamId: playerTeam.id,
                    teamName: `${playerTeam.name}`,
                    teamColor: playerTeam.color,
                    message: `We were pleased with your performance. We'd like you to stay with us.`,
                    contractLength: contractLength
                });
            } else {
                wasFired = true;
                const playerIndex = updatedDrivers.findIndex(d => d.id === playerDriver.id);
                if (playerIndex > -1) {
                    updatedDrivers[playerIndex].teamId = null;
                    contractActivities.push({
                        type: 'contract',
                        driverName: playerDriver.name,
                        message: `${playerDriver.name}'s contract was not renewed by ${playerTeam.name}.`
                    });
                }
            }
          }

          // 2. Offers from other teams (Rebalanced Logic)
          const allOtherTeams = teams.filter(t => t.id !== playerDriver?.teamId);
          const playerPerfRating = calculateFormAdjustedRating(playerDriver);

          for (const team of allOtherTeams) {
              if (playerOffers.filter(o => o.contractLength > 0).length >= 2) break; // Max 2 new offers

              const teamDrivers = getDriversInTeam(team.id);
              const teamPrestige = team.prestige;
              const playerPrestige = playerTeam?.prestige ?? 4;
              
              let offerChance = 0.0;

              // Offer from a much better team (player must be exceptional)
              if (isPrestigeEnabled && teamPrestige > playerPrestige + 1.5) { 
                  const worstTeamDriver = teamDrivers.sort((a,b) => calculateFormAdjustedRating(a) - calculateFormAdjustedRating(b))[0];
                  // A top team will only replace a driver if their contract is up.
                  const canReplaceDriver = worstTeamDriver && (isContractsEnabled ? worstTeamDriver.seasonsRemaining === 0 : true);
                  
                  if (canReplaceDriver && playerStanding.position <= 5) {
                      // Player must be a clear upgrade
                      if (playerPerfRating > calculateFormAdjustedRating(worstTeamDriver) + 1.0) {
                          offerChance = 0.25; 
                      }
                  }
              } else if (isPrestigeEnabled && Math.abs(teamPrestige - playerPrestige) <= 1.5) { // Offer from a rival/similar team
                  const positionBonus = (15 - playerStanding.position) * 0.05; // Bonus for finishing P1-P14
                  offerChance = 0.1 + positionBonus;
              } else { // Offer from a worse team
                  const positionPenalty = playerStanding.position * 0.01;
                  offerChance = 0.2 - positionPenalty; // Higher chance if player did poorly, as they are a cheap option
              }

              if (Math.random() < offerChance) {
                  const contractLength = Math.floor(Math.random() * 3) + 1;
                  playerOffers.push({
                      teamId: team.id,
                      teamName: team.name,
                      teamColor: team.color,
                      message: `Impressed by your season, we'd like to offer you a ${contractLength}-year deal.`,
                      contractLength: contractLength,
                  });
              }
          }
          
          // 3. Guaranteed "lifeline" offer if fired and no other offers
          if (wasFired && playerOffers.length === 0) {
              const lifelineTeams = teams
                  .filter(t => t.id !== playerTeam?.id && t.prestige < (playerTeam?.prestige ?? 6))
                  .sort((a, b) => b.prestige - a.prestige);
              
              if(lifelineTeams.length > 0){
                   playerOffers.push({
                      teamId: lifelineTeams[0].id,
                      teamName: lifelineTeams[0].name,
                      teamColor: lifelineTeams[0].color,
                      message: `We have a seat available and believe you'd be a good fit for our team.`,
                      contractLength: 1,
                  });
              }
          }
      }
  }


  // --- "STAR DRIVER" INTER-TEAM TRANSFERS (Prestige-based, contract-aware, skip player) ---
  if(isPrestigeEnabled){
    const outOfContractDrivers = updatedDrivers.filter(d => (isContractsEnabled ? d.seasonsRemaining === 0 : d.teamId !== null) && d.teamId && !d.isPlayer && !lockedDrivers.some(ld => ld.id === d.id));

    const topTeams = teams.filter(t => t.prestige > 7.5 && !t.seniorTeamId).sort((a,b) => b.prestige - a.prestige);
    const midAndLowerTeams = teams.filter(t => t.prestige <= 7.5);

    // Chance for a top team to poach a young star from a lower team
    if (topTeams.length > 0 && midAndLowerTeams.length > 0 && Math.random() < 0.25) { // 25% chance for a silly season swap
        const starMidDrivers = outOfContractDrivers
            .filter(d => d.age < 21 && midAndLowerTeams.some(t => t.id === d.teamId)) // Young drivers in non-top teams
            .sort((a,b) => calculateFormAdjustedRating(b) - calculateFormAdjustedRating(a)); // Sort by performance

        if(starMidDrivers.length > 0) {
            const starDriver = starMidDrivers[0]; // The best performing young driver
            const starDriverIndex = updatedDrivers.findIndex(d => d.id === starDriver.id);
            
            // Find a top team that could use an upgrade
            for(const topTeam of topTeams){
                const driversInNeed = outOfContractDrivers
                    .filter(d => d.teamId === topTeam.id)
                    .sort((a,b) => calculateFormAdjustedRating(a) - calculateFormAdjustedRating(b)); // Sort by worst performance

                if(driversInNeed.length > 0){
                    const worstTopDriver = driversInNeed[0]; // The underperformer on the top team
                    const worstTopDriverIndex = updatedDrivers.findIndex(d => d.id === worstTopDriver.id);
                    
                    // If the star is a significant upgrade and there's interest, perform the swap
                    if (calculateFormAdjustedRating(starDriver) > calculateFormAdjustedRating(worstTopDriver) + 0.5 && Math.random() < 0.5) {
                        recordTransfer(transfers, starDriver.id, starDriver.teamId, topTeam.id, preTransferDrivers, teams);
                        recordTransfer(transfers, worstTopDriver.id, topTeam.id, null, preTransferDrivers, teams);
                        
                        // Star driver moves to top team
                        if (starDriverIndex > -1) {
                            updatedDrivers[starDriverIndex].teamId = topTeam.id;
                            lockedDrivers.push(updatedDrivers[starDriverIndex]);
                        }
                        
                        // Displaced driver becomes a free agent
                        if (worstTopDriverIndex > -1) {
                            updatedDrivers[worstTopDriverIndex].teamId = null;
                            // Prepend to free agents to give them priority for a good seat
                            freeAgents.unshift(updatedDrivers[worstTopDriverIndex]);
                        }

                        break; // Only one big swap per off-season
                    }
                }
            }
        }
    }
  }

  // Update free agents list after potential star moves
  freeAgents = updatedDrivers.filter(d => d.teamId === null && !d.isPlayer && !lockedDrivers.some(ld => ld.id === d.id))
    .sort((a,b) => calculateFormAdjustedRating(b) - calculateFormAdjustedRating(a));

  // Identify teams with open seats
  const teamDriverCounts: {[teamId: number]: number} = {};
  updatedDrivers.filter(d => d.teamId !== null).forEach(d => {
    if (d.teamId) {
       teamDriverCounts[d.teamId] = (teamDriverCounts[d.id] || 0) + 1;
    }
  });
  
  let teamsWithOpenSeats = teams
    .filter(t => (teamDriverCounts[t.id] || 0) < 2)
    .sort((a,b) => (isPrestigeEnabled ? (b.prestige - a.prestige) : (b.performanceRating - a.performanceRating)));


  // Fill any remaining open seats with best available free agents
  for (const team of teamsWithOpenSeats) {
     const seatsToFill = 2 - (teamDriverCounts[team.id] || 0);
     for (let i=0; i<seatsToFill; i++) {
        if(freeAgents.length > 0) {
            let newHire: Driver | undefined;
            let newHireIndexInFa = -1;

            // **PRIORITY HIRING**: Check for an affiliate driver first.
            if (isAffiliateDriverSystemEnabled && team.affiliation) {
                const affiliateDriverIndex = freeAgents.findIndex(d => d.affiliation === team.affiliation);
                if (affiliateDriverIndex !== -1) {
                    newHire = freeAgents[affiliateDriverIndex];
                    newHireIndexInFa = affiliateDriverIndex;
                }
            }
            
            // If no affiliate found or system disabled, find a suitable free agent based on prestige
            if (!newHire) {
                for(let j = 0; j < freeAgents.length; j++){
                    const agent = freeAgents[j];
                    const prestigeThreshold = isPrestigeEnabled ? 2 + (agent.rating - 5) * 0.8 : 0; 
                    if(!isPrestigeEnabled || team.prestige > prestigeThreshold || freeAgents.length === 1){
                        newHire = agent;
                        newHireIndexInFa = j;
                        break;
                    }
                }
            }
            
            if(newHire && newHireIndexInFa > -1){
                freeAgents.splice(newHireIndexInFa, 1); // Remove from available free agents
                const newHireIndexInAll = updatedDrivers.findIndex(d => d.id === newHire!.id);
                if(newHireIndexInAll !== -1) {
                    const originalTeamId = preTransferDrivers.find(d => d.id === newHire!.id)?.teamId ?? null;
                    recordTransfer(transfers, newHire.id, originalTeamId, team.id, preTransferDrivers, teams);
                    updatedDrivers[newHireIndexInAll].teamId = team.id;
                    updatedDrivers[newHireIndexInAll].affiliation = null; // Driver is no longer a junior
                    if(isContractsEnabled) {
                        const newDuration = Math.floor(Math.random() * 3) + 1; // 1-3 seasons
                        updatedDrivers[newHireIndexInAll].seasonsRemaining = newDuration;
                        updatedDrivers[newHireIndexInAll].contractDuration = newDuration;
                        contractActivities.push({
                            type: 'transfer',
                            driverName: newHire.name,
                            message: `${newHire.name} signs a ${newDuration}-year contract with ${team.name}.`
                        });
                    }
                }
            }
        }
     }
  }

  return { updatedDrivers, transfers, contractActivities, playerOffers };
}


async function handleRatingChanges(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[],
  currentEngineSuppliers: EngineSupplier[],
  regulationChange: RegulationChange,
  isPrestigeEnabled: boolean,
  isContractsEnabled: boolean,
  isSeasonEventsEnabled: boolean,
  driverVolatility: number,
  regulationChangeImpact: number,
  ratingSystem: RatingSystem,
): Promise<{
  newDrivers: Driver[];
  newTeams: Team[];
  newEngineSuppliers: EngineSupplier[];
  offSeasonActivities: OffSeasonActivity[];
}> {
  let newDrivers = [...currentDrivers];

  if (ratingSystem === 'random') {
    newDrivers = currentDrivers.map((driver) => {
      let change = 0;
      const currentRating = driver.rating;

      if (driver.teamId === null) {
        change = (Math.random() * 3 - 1.5) * driverVolatility; // Random change between -1.5 and 1.5
      } else {
        const standing = seasonResult.driverStandings.find((s) => s.driverId === driver.id);
        
        if (standing) {
          if (standing.position <= 5) {
            change = (Math.random() * 1.5) * driverVolatility;
          } else if (standing.position > 15) {
            change = (Math.random() * -1.5) * driverVolatility;
          } else {
            change = (Math.random() * 2 - 1) * driverVolatility;
          }
        } else {
          change = (Math.random() * 2 - 1) * driverVolatility; 
        }
      }

      if (currentRating >= 10.0) {
        change = (Math.random() * -2) * driverVolatility;
      } else if (currentRating <= 1.0) {
        change = (Math.random() * 2) * driverVolatility;
      }

      let ratingChange = Math.max(-2, Math.min(2, change));
      
      const score = driver.rating - (driver.age * 0.05);
      if (score <= 5) {
          ratingChange += 0.5 * driverVolatility;
      }
      
      const newRating = Math.max(1, Math.min(10, currentRating + ratingChange));
      
      return { ...driver, rating: newRating };
    });
  } else { // Progressive system
     newDrivers = currentDrivers.map(driver => {
        let ratingChange = 0;
        const standing = seasonResult.driverStandings.find(s => s.driverId === driver.id);
        const isYoungDriver = driver.age < 23;
        const teammate = currentDrivers.find(d => d.teamId === driver.teamId && d.id !== driver.id);

        // Age boost/penalty
        const score = driver.rating - (driver.age * 0.05);
        if (score <= 5) {
            ratingChange += 0.2;
        } else if (driver.age >= 35 && driver.age <= 39) {
            ratingChange -= 0.2;
        } else if (driver.age >= 40) {
            ratingChange -= 0.4;
        }

        // Mentor bonus
        if (isYoungDriver && teammate && teammate.age >= 25 && teammate.rating >= 9.0) {
            ratingChange += 0.2;
        }

        if (standing) {
            // Pointless season penalty
            if (standing.points === 0) {
                ratingChange -= 0.2;
            }
            
            // DNF penalty
            ratingChange -= standing.dnfs * 0.1;

            // Podium/Win bonus
            if (standing.podiums > 0) {
                ratingChange += 0.2;
            }
            if (standing.wins > 0) {
                ratingChange += 0.2; // This is *in addition* to the podium bonus
            }
            if (standing.wins > 5) {
                ratingChange += 0.2;
            }

            // Teammate comparison
            if (teammate) {
                const teammateStanding = seasonResult.driverStandings.find(s => s.driverId === teammate.id);
                if (teammateStanding) {
                    const positionDiff = teammateStanding.position - standing.position; // Positive if driver is ahead
                    if (Math.abs(positionDiff) <= 1) {
                        ratingChange += 0.2; // Finished next to teammate
                    } else if (positionDiff > 1) { // Driver finished ahead
                        if (positionDiff === 2) {
                            ratingChange += 0.2; // 2 positions ahead
                        } else if (positionDiff >= 3) {
                           const bonus = 0.1 + (positionDiff - 2) * 0.1;
                           ratingChange += bonus;
                        }
                    } else { // Driver finished behind
                        // Young drivers are immune to teammate penalty
                        const score = driver.rating - (driver.age * 0.05);
                        if (score >= 5 && positionDiff <= -3) {
                            const penalty = (Math.abs(positionDiff) - 2) * -0.2;
                            ratingChange += penalty;
                        }
                        // No change for finishing 2 positions behind
                    }
                }
            }
        }
        
        const newRating = Math.max(1, Math.min(10, driver.rating + ratingChange));
        return { ...driver, rating: newRating };
    });
  }


  const offSeasonActivities: OffSeasonActivity[] = [];

  let updatedTeams = currentTeams.map(team => ({
      ...team,
      engineContractRemaining: isContractsEnabled ? Math.max(0, team.engineContractRemaining - 1) : 1,
  }));

  for (const team of updatedTeams) {
    const teamIndex = updatedTeams.findIndex(t => t.id === team.id);
    if (teamIndex === -1) continue;

    const shouldConsiderSwitch = (isContractsEnabled && updatedTeams[teamIndex].engineContractRemaining === 0) || (!isContractsEnabled && Math.random() < 0.20);

    if (shouldConsiderSwitch) {
        const currentEngine = currentEngineSuppliers.find(e => e.id === team.engineSupplierId)!;
        const newDuration = Math.floor(Math.random() * 3) + 2; 
        
        const isWorksTeam = currentEngine.isWorksTeam && team.name.includes(currentEngine.name.split(' ')[0]);
        if (isWorksTeam) {
            updatedTeams[teamIndex].engineContractRemaining = newDuration;
             offSeasonActivities.push({
                type: 'engine',
                driverName: team.name, 
                message: `${team.name} has renewed its Power Unit partnership for another ${newDuration} years.`
            });
            continue;
        }

        if (isPrestigeEnabled && team.prestige > 7.0 && Math.random() < 0.3) {
            const betterEngines = currentEngineSuppliers.filter(e => e.rating > currentEngine.rating + 0.5).sort((a,b) => b.rating - a.rating);
            if (betterEngines.length > 0) {
                const newEngine = betterEngines[0];
                updatedTeams[teamIndex].engineSupplierId = newEngine.id;
                updatedTeams[teamIndex].engineContractRemaining = newDuration;
                offSeasonActivities.push({
                    type: 'engine',
                    driverName: team.name,
                    message: `${team.name} signs a new ${newDuration}-year Power Unit deal with ${newEngine.name}.`
                });
                continue;
            }
        } 
        
        updatedTeams[teamIndex].engineContractRemaining = newDuration;
        offSeasonActivities.push({
            type: 'engine',
            driverName: team.name,
            message: `${team.name} has renewed its Power Unit partnership with ${currentEngine.name} for another ${newDuration} years.`
        });
    }
  }

  let newTeams: Team[];

  if (ratingSystem === 'progressive') {
    const preSeasonRanking = [...updatedTeams]
      .sort((a, b) => b.performanceRating - a.performanceRating)
      .map((team, index) => ({ teamId: team.id, expectedPosition: index + 1 }));

    newTeams = updatedTeams.map(team => {
      const standing = seasonResult.constructorStandings.find(s => s.teamId === team.id);
      const ranking = preSeasonRanking.find(r => r.teamId === team.id);

      let perfChange = 0;
      
      // Pointless season penalty
      if (standing && standing.points === 0) {
        perfChange -= 0.5;
      }

      // Driver rating contribution
      const teamDrivers = newDrivers.filter(d => d.teamId === team.id);
      for(const driver of teamDrivers) {
          if (driver.rating >= 8.0) {
              perfChange += 0.2;
          }
      }

      if (standing && ranking) {
        const performanceDelta = ranking.expectedPosition - standing.position; // Positive = over-performance

        if (performanceDelta >= 3) {
          perfChange += 0.25 + ((performanceDelta -2) * 0.1);
        } else if (performanceDelta >= 1) {
          perfChange += 0.15;
        } else if (performanceDelta === 0) {
          // No change
        } else if (performanceDelta >= -2) {
          perfChange += -0.2;
        } else {
          perfChange += -0.25 + ((performanceDelta + 2) * 0.1);
        }
      }
      
      let newPrestige = team.prestige;
      if (isPrestigeEnabled && standing) {
          let prestigeChange = 0;
          if (standing.position <= 3) prestigeChange = Math.random() * 1.0 + 0.5;
          else if (standing.position <= 5) prestigeChange = Math.random() * 0.5;
          else if (standing.position > 7) prestigeChange = Math.random() * -0.5 - 0.5;
          newPrestige = Math.max(1, Math.min(10, team.prestige + prestigeChange));
      }

      return { ...team, performanceRating: team.performanceRating + perfChange, prestige: newPrestige };
    });
  } else {
    newTeams = updatedTeams.map((team) => {
        let perfChange = (Math.random() * (regulationChange.max - regulationChange.min) + regulationChange.min) * regulationChangeImpact;
        
        let newPrestige = team.prestige;
        if (isPrestigeEnabled) {
            const standing = seasonResult.constructorStandings.find(s => s.teamId === team.id);
            let prestigeChange = 0;
            if (standing) {
               if (standing.position <= 3) prestigeChange = Math.random() * 1.0 + 0.5;
               else if (standing.position <= 5) prestigeChange = Math.random() * 0.5;
               else if (standing.position > 7) prestigeChange = Math.random() * -0.5 - 0.5;
            }
            newPrestige = Math.max(1, Math.min(10, team.prestige + prestigeChange));
        }

        return { ...team, performanceRating: team.performanceRating + perfChange, prestige: newPrestige };
    });
  }
  
  let newEngineSuppliers = currentEngineSuppliers.map(engine => {
      let minChange = -1;
      let maxChange = 1;

      if (regulationChange.value === 'medium' || regulationChange.value === 'big') {
          minChange = -2;
          maxChange = 2;
      }
      
      const ratingChange = (Math.random() * (maxChange - minChange) + minChange) * regulationChangeImpact;
      const newRating = Math.max(1, Math.min(10, engine.rating + ratingChange));

      return { ...engine, rating: newRating };
  });

  if (isSeasonEventsEnabled) {
      const eventMagnitude = Math.abs(regulationChange.max);
      
      const teamsCopy = [...newTeams];
      let teamBreakthroughs = 0;
      let teamIssues = 0;
      const teamEventChance = 0.15;

      for (const team of teamsCopy) {
          if (Math.random() < teamEventChance) {
              const teamIndex = newTeams.findIndex(t => t.id === team.id);
              if (teamIndex === -1) continue;

              const teamRank = newTeams.sort((a,b) => b.performanceRating - a.performanceRating).findIndex(t => t.id === team.id);

              if (team.prestige < 6.0 && teamRank > 5 && teamBreakthroughs < 2 && Math.random() < 0.3) {
                  let stagnationPenalty = 0;
                  if (regulationChange.value === 'small') {
                    stagnationPenalty = -0.5;
                  } else if (regulationChange.value === 'medium') {
                    stagnationPenalty = -1.25;
                  } else if (regulationChange.value === 'big') {
                    stagnationPenalty = -2.0;
                  }
                  newTeams[teamIndex].performanceRating += (eventMagnitude * 0.75); 
                  newTeams[teamIndex].prestige += 1.0;
                  offSeasonActivities.push({
                      type: 'breakthrough',
                      message: `TEAM BREAKTHROUGH: ${team.name} had a surprisingly strong season, securing extra funding and improving their factory.`
                  });
                  teamBreakthroughs++;

              } else if (team.prestige < 6.0 && teamRank > 5 && teamIssues < 2 && Math.random() < 0.3) {
                  let stagnationPenalty = 0;
                  if (regulationChange.value === 'small') {
                    stagnationPenalty = 0.5;
                  } else if (regulationChange.value === 'medium') {
                    stagnationPenalty = 1.25;
                  } else if (regulationChange.value === 'big') {
                    stagnationPenalty = 2.0;
                  }
                  newTeams[teamIndex].performanceRating -= stagnationPenalty;
                   offSeasonActivities.push({
                      type: 'issue',
                      message: `TEAM STAGNATION: ${team.name} has struggled for pace, leading to budget cuts and a loss of key staff.`
                  });
                  teamIssues++;

              } else if (Math.random() < 0.5 && teamBreakthroughs < 2) { 
                  newTeams[teamIndex].performanceRating += eventMagnitude * regulationChangeImpact;
                  offSeasonActivities.push({
                      type: 'breakthrough',
                      message: `CHASSIS BREAKTHROUGH: ${team.name} has nailed the new regulations!`
                  });
                  teamBreakthroughs++;
              } else if (teamIssues < 2) {
                   newTeams[teamIndex].performanceRating -= eventMagnitude * regulationChangeImpact;
                   offSeasonActivities.push({
                      type: 'issue',
                      message: `CHASSIS ISSUE: ${team.name} has struggled with the new regulations!`
                  });
                  teamIssues++;
              }
          }
      }

      const engineSuppliersCopy = [...newEngineSuppliers];
      let engineBreakthroughs = 0;
      let engineIssues = 0;
      const engineEventChance = 0.10;

      for (const engine of engineSuppliersCopy) {
          if (Math.random() < engineEventChance) {
              const engineIndex = newEngineSuppliers.findIndex(e => e.id === engine.id);
              if (engineIndex === -1) continue;

              if (Math.random() < 0.5 && engineBreakthroughs < 2) {
                  newEngineSuppliers[engineIndex].rating += eventMagnitude * regulationChangeImpact;
                  offSeasonActivities.push({
                      type: 'breakthrough',
                      message: `ENGINE BREAKTHROUGH: ${engine.name} has made a significant step forward!`
                  });
                  engineBreakthroughs++;
              } else if (engineIssues < 2) {
                  newEngineSuppliers[engineIndex].rating -= eventMagnitude * regulationChangeImpact;
                   offSeasonActivities.push({
                      type: 'issue',
                      message: `ENGINE ISSUE: ${engine.name} power units are suffering reliability problems.`
                  });
                  engineIssues++;
              }
          }
      }
  }
  
  const finalTeams = newTeams.map(team => ({
      ...team,
      performanceRating: Math.max(1, Math.min(10, team.performanceRating)),
      prestige: Math.max(1, Math.min(10, team.prestige)),
  }));

  const finalEngineSuppliers = newEngineSuppliers.map(engine => ({
      ...engine,
      rating: Math.max(1, Math.min(10, engine.rating)),
  }));

  return { newDrivers, newTeams: finalTeams, newEngineSuppliers: finalEngineSuppliers, offSeasonActivities };
}

export async function runOffSeason(
  seasonResult: SeasonResult,
  currentDrivers: Driver[],
  currentTeams: Team[],
  currentEngineSuppliers: EngineSupplier[],
  regulationChange: RegulationChange,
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
  let allOffSeasonActivities: OffSeasonActivity[] = [];

  const { agedDrivers, retiredDrivers } = await handleRetirementsAndAging(currentDrivers);
  const retirementActivities: OffSeasonActivity[] = retiredDrivers.map(d => ({
    type: 'retirement',
    driverName: d.name,
    message: `${d.name} has retired from Formula 1 at the age of ${d.age}.`
  }));
  allOffSeasonActivities.push(...retirementActivities);

  const { updatedDrivers, transfers, contractActivities, playerOffers } = await handleDriverTransfers(
    seasonResult,
    agedDrivers,
    currentTeams,
    isPrestigeEnabled,
    isAffiliationEnabled,
    isContractsEnabled,
    isCareerModeEnabled,
    isAffiliateDriverSystemEnabled,
  );
  allOffSeasonActivities.push(...contractActivities);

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
  });
  allOffSeasonActivities.push(...transferActivities);

  const { newDrivers, newTeams, newEngineSuppliers, offSeasonActivities: ratingChangeActivities } = await handleRatingChanges(
    seasonResult,
    updatedDrivers,
    currentTeams,
    currentEngineSuppliers,
    regulationChange,
    isPrestigeEnabled,
    isContractsEnabled,
    isSeasonEventsEnabled,
    driverVolatility,
    regulationChangeImpact,
    ratingSystem,
  );
  allOffSeasonActivities.push(...ratingChangeActivities);

  return {
    newDrivers,
    newTeams,
    newEngineSuppliers,
    offSeasonActivities: allOffSeasonActivities,
    playerOffers,
  };
}
