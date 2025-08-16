'use client';

import { useState } from 'react';
import type {
  Team,
  Driver,
  Race,
  SeasonResult,
  RegulationChange,
} from '@/lib/types';
import { simulateSeason, advanceToNextSeason } from '@/app/actions';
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
  const [results, setResults] = useState<SeasonResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [selectedRegulation, setSelectedRegulation] = useState<string>(
    regulationChanges.find((r) => r.label === 'Medium')?.value ?? 'medium'
  );
  const { toast } = useToast();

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

  const handleDriverTeamChange = (driverId: number, newTeamId: number) => {
    setDrivers((prevDrivers) => {
      const driversInNewTeam = prevDrivers.filter((d) => d.teamId === newTeamId);
      const driverToMove = prevDrivers.find((d) => d.id === driverId);

      if (!driverToMove) return prevDrivers;

      const currentTeamId = driverToMove.teamId;

      // If the new team already has 2 drivers, we need to find one to swap with.
      if (driversInNewTeam.length >= 2) {
        // Find a driver in the new team to swap with.
        // For simplicity, we'll just take the first one that isn't the driver we're moving.
        const driverToSwap = driversInNewTeam.find((d) => d.id !== driverId);
        if (driverToSwap) {
          return prevDrivers.map((d) => {
            if (d.id === driverId) return { ...d, teamId: newTeamId };
            if (d.id === driverToSwap.id) return { ...d, teamId: currentTeamId };
            return d;
          });
        }
        // Fallback if something weird happens, just cancel the move.
        return prevDrivers;
      } else {
        // If the new team has space, just move the driver.
        return prevDrivers.map((d) =>
          d.id === driverId ? { ...d, teamId: newTeamId } : d
        );
      }
    });
  };

  const handleRunSimulation = async () => {
    setIsLoading(true);
    setResults(null);
    try {
      const simResults = await simulateSeason(teams, drivers, races);
      setResults(simResults);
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
    if (!results) return;
    setIsResetting(true);
    try {
      const regulation = regulationChanges.find(
        (r) => r.value === selectedRegulation
      )!;
      const { newDrivers, newTeams } = await advanceToNextSeason(
        results,
        drivers,
        teams,
        regulation
      );
      setDrivers(newDrivers);
      setTeams(newTeams);
      toast({
        title: 'New Season!',
        description:
          "Driver rosters and ratings have been updated for the new season.",
      });
    } catch (error) {
      console.error('Failed to advance to next season:', error);
      toast({
        title: 'Advancement Failed',
        description: 'Could not prepare the simulator for the next season.',
        variant: 'destructive',
      });
    }
    setResults(null);
    setIsResetting(false);
  };

  const handleResetToDefault = () => {
    setResults(null);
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

      {results ? (
        <div className="space-y-6 animate-in fade-in duration-500">
          <div className="flex flex-col sm:flex-row justify-end gap-2 items-center">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Wrench className="text-muted-foreground" />
              <Select
                value={selectedRegulation}
                onValueChange={setSelectedRegulation}
              >
                <SelectTrigger className="w-full sm:w-[200px]">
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
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <Button onClick={handleNextSeason} disabled={isResetting} className="w-full">
                {isResetting ? (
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
                standings={results.driverStandings}
                teams={teams}
                onDriverTeamChange={handleDriverTeamChange}
              />
            </TabsContent>
            <TabsContent value="constructors">
              <ConstructorStandingsTable standings={results.constructorStandings} />
            </TabsContent>
            <TabsContent value="recaps">
              <RaceRecaps results={results.raceResults} />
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
