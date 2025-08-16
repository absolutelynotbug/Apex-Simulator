'use client';

import { useEffect, useState } from 'react';
import type {
  Team,
  Driver,
  Race,
  SeasonResult,
  RegulationChange,
  DriverTransfer,
  DriverStanding,
} from '@/lib/types';
import {
  simulateSeason,
  advanceToNextSeason,
  calculateTransfers,
} from '@/app/actions';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TeamEditor } from '@/components/editors/team-editor';
import { DriverEditor } from '@/components/editors/driver-editor';
import { DriverStandingsTable } from '@/components/driver-standings-table';
import { ConstructorStandingsTable } from '@/components/constructor-standings-table';
import { RaceRecaps } from '@/components/race-recaps';
import { Logo } from '@/components/icons/logo';
import {
  Loader2,
  Play,
  Settings,
  RefreshCw,
  Users as UsersIcon,
  User,
  Repeat,
  Wrench,
  ArrowRight,
  Shuffle,
  Ban,
  PlusCircle,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface ApexSimulatorClientProps {
  initialTeams: Team[];
  initialDrivers: Driver[];
  races: Race[];
  regulationChanges: RegulationChange[];
}

export function ApexSimulatorClient({
  initialTeams,
  initialDrivers,
  races,
  regulationChanges,
}: ApexSimulatorClientProps) {
  const [teams, setTeams] = useState<Team[]>(initialTeams);
  const [drivers, setDrivers] = useState<Driver[]>(initialDrivers);
  const [seasonResult, setSeasonResult] = useState<SeasonResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transfers, setTransfers] = useState<DriverTransfer[]>([]);
  const [driversForNextSeason, setDriversForNextSeason] = useState<Driver[]>([]);
  const [selectedRegulation, setSelectedRegulation] = useState<string>(
    regulationChanges.find((r) => r.label === 'Medium')?.value ?? 'medium'
  );
  const { toast } = useToast();
  
  const handleAddDriver = (name: string) => {
    const newDriver: Driver = {
      id: Math.max(...drivers.map(d => d.id)) + 1,
      name,
      rating: 5, // Default rating
      teamId: null, // Starts as a free agent
    };
    setDrivers(prev => [...prev, newDriver]);
    toast({
      title: "Driver Added",
      description: `${name} has been added to the free agent pool.`,
    })
  };

  const handleTeamRatingChange = (teamId: number, newRating: number) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, performanceRating: newRating } : t))
    );
  };

  const handleDriverRatingChange = (driverId: number, newRating: number) => {
    setDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, rating: newRating } : d))
    );
  };

  const handleDriverTeamChange = (driverId: number, newTeamId: number | null) => {
    setDrivers((prevDrivers) => {
       const nextDrivers = [...prevDrivers];
       const driverToMoveIndex = nextDrivers.findIndex(d => d.id === driverId);
       if (driverToMoveIndex === -1) return prevDrivers;
       
       const driverToMove = nextDrivers[driverToMoveIndex];
       const originalTeamId = driverToMove.teamId;

       // If moving to a team (not free agency)
       if (newTeamId !== null) {
          const driversInNewTeam = nextDrivers.filter(d => d.teamId === newTeamId);
          if (driversInNewTeam.length >= 2) {
            // Find a driver in the target team to swap with
             const driverToSwap = driversInNewTeam[0]; // simple swap with first driver
             const driverToSwapIndex = nextDrivers.findIndex(d => d.id === driverToSwap.id);
             
             if (driverToSwapIndex !== -1) {
                // Swap teams
                nextDrivers[driverToMoveIndex] = { ...driverToMove, teamId: newTeamId };
                nextDrivers[driverToSwapIndex] = { ...driverToSwap, teamId: originalTeamId };
             }
          } else {
             // Simply move the driver if the team has a spot
             nextDrivers[driverToMoveIndex] = { ...driverToMove, teamId: newTeamId };
          }
       } else {
           // Moving to free agency
           nextDrivers[driverToMoveIndex] = { ...driverToMove, teamId: null };
       }

       return nextDrivers;
    });
  };
  
  const handleStandingsChange = (newStandings: DriverStanding[]) => {
    if (seasonResult) {
      setSeasonResult({ ...seasonResult, driverStandings: newStandings });
    }
  };

  useEffect(() => {
    if (seasonResult) {
      handleCalculateTransfers();
    }
  }, [seasonResult?.driverStandings]);
  
  const handleCalculateTransfers = async () => {
    if (!seasonResult) return;
    setIsProcessing(true);
    try {
      const { updatedDrivers, transfers } = await calculateTransfers(
        seasonResult,
        drivers,
        teams
      );
      setDriversForNextSeason(updatedDrivers);
      setTransfers(transfers);
    } catch (error) {
      console.error('Failed to calculate transfers:', error);
      toast({
        title: 'Transfer Calculation Failed',
        description: 'Could not determine driver transfers.',
        variant: 'destructive',
      });
    }
    setIsProcessing(false);
  };

  const handleRunSimulation = async () => {
    setIsLoading(true);
    setSeasonResult(null);
    setTransfers([]);
    
    const driversOnGrid = drivers.filter(d => d.teamId !== null);
    if(driversOnGrid.length < 2) {
       toast({
        title: 'Simulation Error',
        description: 'Not enough drivers on the grid to start a simulation.',
        variant: 'destructive',
      });
      setIsLoading(false);
      return;
    }

    try {
      const simResults = await simulateSeason(teams, drivers, races);
      setSeasonResult(simResults);
    } catch (error) {
      console.error('Simulation failed:', error);
      toast({
        title: 'Simulation Error',
        description:
          'Something went wrong during the simulation. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNextSeason = async () => {
    if (!seasonResult) return;
    setIsProcessing(true);
    try {
      const regulation = regulationChanges.find(
        (r) => r.value === selectedRegulation
      )!;
      const { newDrivers, newTeams } = await advanceToNextSeason(
        driversForNextSeason.length > 0 ? driversForNextSeason : drivers,
        teams,
        regulation,
        seasonResult.driverStandings,
      );
      setDrivers(newDrivers);
      setTeams(newTeams);
      toast({
        title: 'New Season!',
        description:
          "Driver rosters and ratings have been updated for the new season.",
      });
      setSeasonResult(null);
      setTransfers([]);
    } catch (error) {
      console.error('Failed to advance to next season:', error);
      toast({
        title: 'Advancement Failed',
        description: 'Could not prepare the simulator for the next season.',
        variant: 'destructive',
      });
    }
    setIsProcessing(false);
  };

  const handleResetToDefault = () => {
    setSeasonResult(null);
    setTransfers([]);
    setTeams(initialTeams);
    setDrivers(initialDrivers);
    toast({
      title: 'Reset Complete',
      description: 'The simulator has been reset to its initial state.',
    });
  };

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8">
      <header className="flex items-center gap-4 mb-8">
        <Logo className="h-10 w-10" />
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-primary">
            Apex Simulator
          </h1>
          <p className="text-muted-foreground">
            Craft your own F1 reality. Adjust ratings, simulate seasons.
          </p>
        </div>
      </header>

      {seasonResult ? (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="grid md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench /> Next Season Setup
                </CardTitle>
                <CardDescription>
                  Choose the impact of regulation changes for the upcoming season.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select
                  value={selectedRegulation}
                  onValueChange={setSelectedRegulation}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Regulation Change" />
                  </SelectTrigger>
                  <SelectContent>
                    {regulationChanges.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label} Regulations
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex gap-2 w-full">
                  <Button onClick={handleNextSeason} disabled={isProcessing} className="w-full">
                    {isProcessing ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Repeat className="mr-2 h-4 w-4" />
                    )}
                    Start Next Season
                  </Button>
                  <Button
                    onClick={handleResetToDefault}
                    variant="outline"
                    className="w-full"
                  >
                    <RefreshCw className="mr-2 h-4 w-4" />
                    Reset
                  </Button>
                </div>
              </CardContent>
            </Card>
             <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shuffle /> Off-Season Transfers
                </CardTitle>
                 <CardDescription>
                  Driver movements based on last season's results. Edit standings to influence.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isProcessing ? (
                  <div className="flex items-center justify-center h-24">
                     <Loader2 className="mr-2 h-6 w-6 animate-spin" /> Calculating...
                  </div>
                ) : transfers.length > 0 ? (
                  <ul className="space-y-2 text-sm max-h-48 overflow-y-auto">
                    {transfers.map((t, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="font-semibold">{t.driverName}</span>
                         <div className="flex items-center gap-1 text-muted-foreground">
                           {t.fromTeam ? (
                             <>
                              <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: t.fromTeam.color }} />
                              {t.fromTeam.name}
                             </>
                           ) : <><Ban size={14}/> Free Agent</>}
                        </div>
                        <ArrowRight size={16} className="text-primary"/>
                         <div className="flex items-center gap-1 font-medium">
                          {t.toTeam ? (
                             <>
                              <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: t.toTeam.color }} />
                              {t.toTeam.name}
                             </>
                           ) : <><Ban size={14}/> Free Agent</>}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-muted-foreground text-center h-24 flex items-center justify-center">No driver transfers this off-season.</p>
                )}
              </CardContent>
            </Card>
          </div>
          <Tabs defaultValue="drivers">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="drivers">Driver Standings</TabsTrigger>
              <TabsTrigger value="constructors">
                Constructor Standings
              </TabsTrigger>
              <TabsTrigger value="recaps">Race Recaps</TabsTrigger>
            </TabsList>
            <TabsContent value="drivers">
              <DriverStandingsTable
                standings={seasonResult.driverStandings}
                teams={teams}
                onDriverTeamChange={handleDriverTeamChange}
                onStandingsChange={handleStandingsChange}
              />
            </TabsContent>
            <TabsContent value="constructors">
              <ConstructorStandingsTable standings={seasonResult.constructorStandings} />
            </TabsContent>
            <TabsContent value="recaps">
              <RaceRecaps results={seasonResult.raceResults} />
            </TabsContent>
          </Tabs>
        </div>
      ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <Card className="bg-card/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings />
                  Season Configuration
                </CardTitle>
                <CardDescription>
                  Adjust team and driver ratings to influence the simulation
                  outcome.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="teams">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="teams">
                      <UsersIcon className="mr-2" />
                      Teams
                    </TabsTrigger>
                    <TabsTrigger value="drivers">
                      <User className="mr-2" />
                      Drivers
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="teams" className="mt-6">
                    <TeamEditor
                      teams={teams}
                      onTeamRatingChange={handleTeamRatingChange}
                    />
                  </TabsContent>
                  <TabsContent value="drivers" className="mt-6">
                    <DriverEditor
                      drivers={drivers}
                      teams={teams}
                      onDriverRatingChange={handleDriverRatingChange}
                      onDriverTeamChange={handleDriverTeamChange}
                      onAddDriver={handleAddDriver}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
          <div className="lg:col-span-1">
            <Card className="sticky top-8 bg-gradient-to-br from-card/50 to-transparent">
              <CardHeader>
                <CardTitle>Ready to Race?</CardTitle>
                <CardDescription>
                  Once you've set your ratings, start the season simulation to
                  see who comes out on top.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  size="lg"
                  className="w-full text-lg"
                  onClick={handleRunSimulation}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Simulating...
                    </>
                  ) : (
                    <>
                      <Play className="mr-2 h-5 w-5" />
                      Simulate Season
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
