

'use client';

import { useEffect, useState, useRef, useMemo } from 'react';
import type {
  Team,
  Driver,
  Race,
  SeasonResult,
  RegulationChange,
  OffSeasonActivity,
  DriverStanding,
  Preset,
  DriverCareerStats,
  EngineSupplier,
  TeamOffer,
  RatingSystem,
  ConstructorStanding,
  SaveState,
} from '@/lib/types';
import {
  simulateSeason,
  advanceToNextSeason,
  simulateMultipleSeasons,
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
import { EngineEditor } from '@/components/editors/engine-editor';
import { DriverStandingsTable } from '@/components/driver-standings-table';
import { ConstructorStandingsTable } from '@/components/constructor-standings-table';
import { RaceRecaps } from '@/components/race-recaps';
import { Logo } from '@/components/icons/logo';
import {
  Loader2,
  Play,
  Settings as SettingsIcon,
  RefreshCw,
  Users as UsersIcon,
  User,
  Repeat,
  Wrench,
  ArrowRight,
  Shuffle,
  TrendingDown,
  History,
  FastForward,
  Calendar,
  BarChart,
  ArrowUp,
  Zap,
  FileText,
  AlertTriangle,
  Sparkles,
  Handshake,
  UserCircle,
  X,
  Upload,
  Download,
  Smartphone,
  FileUp,
  Link,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CareerStatsTable } from './career-stats-table';
import { SettingsPanel } from './settings-panel';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { DriverEditorHandles } from './editors/driver-editor';

interface ApexSimulatorClientProps {
  initialTeams: Team[];
  initialDrivers: Driver[];
  races: Race[];
  regulationChanges: RegulationChange[];
  presets: Preset[];
  initialEngineSuppliers: EngineSupplier[];
}

const activityIcons = {
  transfer: <ArrowRight size={14} className="text-primary"/>,
  retirement: <TrendingDown size={14} className="text-destructive" />,
  promotion: <ArrowUp size={14} className="text-green-400" />,
  contract: <FileText size={14} className="text-rose-400" />,
  offer: <Handshake size={14} className="text-blue-400" />,
  engine: <Zap size={14} className="text-yellow-400" />,
  breakthrough: <Sparkles size={14} className="text-cyan-400" />,
  issue: <AlertTriangle size={14} className="text-amber-500" />,
};

export function ApexSimulatorClient({
  initialTeams,
  initialDrivers,
  races,
  regulationChanges,
  presets,
  initialEngineSuppliers,
}: ApexSimulatorClientProps) {
  const [teams, setTeams] = useState<Team[]>(initialTeams);
  const [drivers, setDrivers] = useState<Driver[]>(initialDrivers);
  const [engineSuppliers, setEngineSuppliers] = useState<EngineSupplier[]>(initialEngineSuppliers);
  const [seasonResult, setSeasonResult] = useState<SeasonResult | null>(null);
  const [careerStats, setCareerStats] = useState<DriverCareerStats[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [transferActivity, setTransferActivity] = useState<OffSeasonActivity[]>([]);
  const [seasonEvents, setSeasonEvents] = useState<OffSeasonActivity[]>([]);
  const [playerOffers, setPlayerOffers] = useState<TeamOffer[]>([]);
  const [selectedRegulation, setSelectedRegulation] = useState<string>(
    regulationChanges.find((r) => r.label === 'Medium')?.value ?? 'medium'
  );
  const [selectedPreset, setSelectedPreset] = useState<string>('2024 Season');
  const [seasonNumber, setSeasonNumber] = useState<number>(1);
  const [hasAdvanced, setHasAdvanced] = useState(false);
  const [hasPlayerDecidedContract, setHasPlayerDecidedContract] = useState(false);
  
  // Settings state
  const [isPrestigeEnabled, setIsPrestigeEnabled] = useState(true);
  const [isAffiliationEnabled, setIsAffiliationEnabled] = useState(true);
  const [isEngineSupplierEnabled, setIsEngineSupplierEnabled] = useState(true);
  const [isContractsEnabled, setIsContractsEnabled] = useState(true);
  const [isSeasonEventsEnabled, setIsSeasonEventsEnabled] = useState(true);
  const [isCareerModeEnabled, setIsCareerModeEnabled] = useState(false);
  const [isAffiliateDriverSystemEnabled, setIsAffiliateDriverSystemEnabled] = useState(true);
  const [driverVolatility, setDriverVolatility] = useState(1.0);
  const [regulationChangeImpact, setRegulationChangeImpact] = useState(1.0);
  const [ratingSystem, setRatingSystem] = useState<RatingSystem>('random');
  
  const { toast } = useToast();
  const importFileInputRef = useRef<HTMLInputElement>(null);
  const driverEditorRef = useRef<DriverEditorHandles>(null);
  
  useEffect(() => {
    if (hasAdvanced && seasonResult) {
      const recalculateOffSeason = async () => {
        setIsProcessing(true);
        try {
          const regulation = regulationChanges.find((r) => r.value === selectedRegulation)!;
          const result = await advanceToNextSeason(
            drivers,
            teams,
            engineSuppliers,
            regulation,
            seasonResult,
            isPrestigeEnabled,
            isAffiliationEnabled,
            isContractsEnabled,
            isSeasonEventsEnabled,
            isCareerModeEnabled,
            driverVolatility,
            regulationChangeImpact,
            ratingSystem,
            isAffiliateDriverSystemEnabled,
          );
          
          setTransferActivity(result.offSeasonActivities.filter(a => a.type !== 'breakthrough' && a.type !== 'issue' && a.type !== 'engine'));
          setSeasonEvents(result.offSeasonActivities.filter(a => a.type === 'breakthrough' || a.type === 'issue' || a.type === 'engine'));
          setPlayerOffers(result.playerOffers ?? []);

          // Silently update the state so next recalculation is correct.
          // This becomes the new source of truth for the next step.
          setDrivers(result.newDrivers);
          setTeams(result.newTeams);
          setEngineSuppliers(result.newEngineSuppliers);

        } catch (error) {
          console.error('Failed to recalculate off-season:', error);
          toast({ title: 'Recalculation Error', description: 'Could not update off-season activities.', variant: 'destructive' });
        } finally {
          setIsProcessing(false);
        }
      };
      
      const debounce = setTimeout(recalculateOffSeason, 500);
      return () => clearTimeout(debounce);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seasonResult]);


  const handleAddDriver = (name: string, age: number, rating: number) => {
    const newDriver: Driver = {
      id: Math.max(0, ...drivers.map(d => d.id)) + 1,
      name,
      rating,
      age,
      teamId: null,
      contractDuration: 1,
      seasonsRemaining: 1,
      affiliation: null,
    };
    setDrivers(prev => [...prev, newDriver]);
    toast({
      title: "Driver Added",
      description: `${name} has been added to the free agent pool.`,
    })
  };
  
  const handleBulkAddDrivers = (newDrivers: Omit<Driver, 'id' | 'teamId' | 'contractDuration' | 'seasonsRemaining' | 'affiliation'>[]) => {
      let maxId = Math.max(0, ...drivers.map(d => d.id));
      const driversToAdd: Driver[] = newDrivers.map(d => ({
          ...d,
          id: ++maxId,
          teamId: null,
          contractDuration: 1,
          seasonsRemaining: 1,
          affiliation: null,
      }));
      setDrivers(prev => [...prev, ...driversToAdd]);
      toast({
          title: "Drivers Imported",
          description: `${newDrivers.length} new drivers have been added to the free agent pool.`,
      });
  };

  const handleDeleteDriver = (driverId: number) => {
    const driverName = drivers.find(d => d.id === driverId)?.name;
    setDrivers(prev => prev.filter(d => d.id !== driverId));
    toast({
      title: 'Driver Removed',
      description: `${driverName} has been removed.`,
      variant: 'destructive',
    })
  }

  const handleAddTeam = (teamData: Omit<Team, 'id'| 'engineContractRemaining'>) => {
    const newTeam: Team = {
      ...teamData,
      id: Math.max(0, ...teams.map(t => t.id)) + 1,
      engineContractRemaining: Math.floor(Math.random() * 3) + 2,
    };
    setTeams(prev => [...prev, newTeam]);
    toast({
      title: 'Team Added',
      description: `${newTeam.name} has been added to the grid.`
    })
  };

  const handleDeleteTeam = (teamId: number) => {
    const teamName = teams.find(t => t.id === teamId)?.name;
    setTeams(prev => prev.filter(t => t.id !== teamId));
    // Make drivers of the deleted team free agents
    setDrivers(prev => prev.map(d => d.teamId === teamId ? { ...d, teamId: null } : d));
    toast({
      title: 'Team Removed',
      description: `${teamName} has been removed from the grid. Its drivers are now free agents.`,
      variant: 'destructive',
    })
  }

  const handleAddEngine = (engineData: Omit<EngineSupplier, 'id'>) => {
    const newEngine: EngineSupplier = {
      ...engineData,
      id: Math.max(0, ...engineSuppliers.map(e => e.id)) + 1,
    };
    setEngineSuppliers(prev => [...prev, newEngine]);
     toast({
      title: 'Powertrain Added',
      description: `${newEngine.name} is now available as an engine supplier.`
    })
  }

  const handleDeleteEngine = (engineId: number) => {
    const isEngineInUse = teams.some(t => t.engineSupplierId === engineId);
    if(isEngineInUse) {
      toast({
        title: 'Cannot Remove Powertrain',
        description: 'This powertrain is currently in use by at least one team.',
        variant: 'destructive',
      });
      return;
    }
    const engineName = engineSuppliers.find(e => e.id === engineId)?.name;
    setEngineSuppliers(prev => prev.filter(e => e.id !== engineId));
    toast({
      title: 'Powertrain Removed',
      description: `${engineName} has been removed.`,
      variant: 'destructive',
    })
  }

  const handleTeamRatingChange = (teamId: number, newRating: number) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, performanceRating: newRating } : t))
    );
  };
  
  const handleTeamPrestigeChange = (teamId: number, newPrestige: number) => {
    setTeams((prev) =>
      prev.map((t) => (t.id === teamId ? { ...t, prestige: newPrestige } : t))
    );
  };

  const handleDriverRatingChange = (driverId: number, newRating: number) => {
    setDrivers((prev) =>
      prev.map((d) => (d.id === driverId ? { ...d, rating: newRating } : d))
    );
  };
  
  const handleEngineRatingChange = (engineId: number, newRating: number) => {
    setEngineSuppliers(prev => 
      prev.map(e => e.id === engineId ? { ...e, rating: newRating } : e)
    );
  };

  const handleDriverTeamChange = (driverId: number, newTeamId: number | null, contractLength?: number) => {
    setDrivers((prevDrivers) => {
       const nextDrivers = [...prevDrivers];
       const driverToMoveIndex = nextDrivers.findIndex(d => d.id === driverId);
       if (driverToMoveIndex === -1) return prevDrivers;
       
       const driverToMove = {...nextDrivers[driverToMoveIndex]};
       const originalTeamId = driverToMove.teamId;

       if (contractLength) {
         driverToMove.contractDuration = contractLength;
         driverToMove.seasonsRemaining = contractLength;
       }

       if (newTeamId !== null) {
          const driversInNewTeam = nextDrivers.filter(d => d.teamId === newTeamId && d.id !== driverId);
          if (driversInNewTeam.length >= 2) {
             const driverToSwap = driversInNewTeam[0];
             const driverToSwapIndex = nextDrivers.findIndex(d => d.id === driverToSwap.id);
             
             if (driverToSwapIndex !== -1) {
                nextDrivers[driverToMoveIndex] = { ...driverToMove, teamId: newTeamId };
                nextDrivers[driverToSwapIndex] = { ...driverToSwap, teamId: originalTeamId };
             }
          } else {
             nextDrivers[driverToMoveIndex] = { ...driverToMove, teamId: newTeamId };
          }
       } else {
           nextDrivers[driverToMoveIndex] = { ...driverToMove, teamId: null };
       }

       return nextDrivers;
    });
  };
  
  const handleStandingsChange = (newDriverStandings: DriverStanding[], reSort: boolean = false) => {
    if (seasonResult) {
      let finalDriverStandings = newDriverStandings;
      if (reSort) {
        finalDriverStandings = [...newDriverStandings]
          .sort((a,b) => b.points - a.points)
          .map((s, i) => ({ ...s, position: i + 1 }));
      }
      
      // Recalculate constructor standings
      const constructorPoints: { [key: string]: number } = {};
      teams.forEach(t => constructorPoints[t.name] = 0);

      finalDriverStandings.forEach(ds => {
        if(ds.teamName && constructorPoints[ds.teamName] !== undefined){
          constructorPoints[ds.teamName] += ds.points;
        }
      });
      
      const newConstructorStandings: ConstructorStanding[] = Object.entries(constructorPoints)
        .map(([teamName, points]) => {
          const team = teams.find(t => t.name === teamName)!;
          return {
            teamId: team.id,
            teamName: team.name,
            teamColor: team.color,
            points: points,
            position: 0 // Will be set in sorting
          };
        })
        .sort((a, b) => b.points - a.points)
        .map((standing, index) => ({ ...standing, position: index + 1 }));

      setSeasonResult({
        ...seasonResult,
        driverStandings: finalDriverStandings,
        constructorStandings: newConstructorStandings
      });
    }
  };

  const handleRunSimulation = async () => {
    setIsLoading(true);
    setSeasonResult(null);
    setTransferActivity([]);
    setSeasonEvents([]);
    setCareerStats([]);
    setHasAdvanced(false);
    setPlayerOffers([]);
    setHasPlayerDecidedContract(false);
    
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
     if(isCareerModeEnabled && !drivers.some(d => d.isPlayer)) {
        toast({
            title: 'Career Mode Error',
            description: 'Please select a player driver in the drivers tab before starting.',
            variant: 'destructive',
        });
        setIsLoading(false);
        return;
    }

    try {
      const simResults = await simulateSeason(teams, drivers, races, engineSuppliers, isEngineSupplierEnabled);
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
  
  const handleMultiSeasonSimulation = async () => {
     setIsLoading(true);
     setSeasonResult(null);
     setTransferActivity([]);
     setSeasonEvents([]);
     setCareerStats([]);
     setHasAdvanced(false);
     setPlayerOffers([]);
     setHasPlayerDecidedContract(false);
     
     try {
       const { finalSeasonResult, finalTeams, finalDrivers, careerStats } = await simulateMultipleSeasons(
           teams, 
           drivers, 
           races,
           engineSuppliers,
           regulationChanges, 
           10, 
           isPrestigeEnabled, 
           isAffiliationEnabled,
           isEngineSupplierEnabled,
           isContractsEnabled,
           isSeasonEventsEnabled
        );
       setTeams(finalTeams);
       setDrivers(finalDrivers);
       setSeasonResult(finalSeasonResult);
       setCareerStats(careerStats);
       setSeasonNumber(prev => prev + 9); // Fast-forward 9 seasons, then simulate the 10th
       toast({
          title: "10 Seasons Later...",
          description: "The grid has evolved over a decade. Check out the results!",
       })
     } catch(error) {
        console.error('Multi-season simulation failed:', error);
        toast({
          title: 'Simulation Error',
          description:
            'Something went wrong during the multi-season simulation. Please try again.',
          variant: 'destructive',
        });
     } finally {
        setIsLoading(false);
     }
  }

  const handleNextSeason = async () => {
    if (!seasonResult) return;
    setIsProcessing(true);
    setHasPlayerDecidedContract(false);
    
    try {
      const regulation = regulationChanges.find(
        (r) => r.value === selectedRegulation
      )!;
      
      const result = await advanceToNextSeason(
        drivers,
        teams,
        engineSuppliers,
        regulation,
        seasonResult,
        isPrestigeEnabled,
        isAffiliationEnabled,
        isContractsEnabled,
        isSeasonEventsEnabled,
        isCareerModeEnabled,
        driverVolatility,
        regulationChangeImpact,
        ratingSystem,
        isAffiliateDriverSystemEnabled,
      );

      setDrivers(result.newDrivers);
      setTeams(result.newTeams);
      setEngineSuppliers(result.newEngineSuppliers);
      
      setSeasonNumber(prev => prev + 1);
      setTransferActivity(result.offSeasonActivities.filter(a => a.type !== 'breakthrough' && a.type !== 'issue' && a.type !== 'engine'));
      setSeasonEvents(result.offSeasonActivities.filter(a => a.type === 'breakthrough' || a.type === 'issue' || a.type === 'engine'));
      setPlayerOffers(result.playerOffers ?? []);
      setHasAdvanced(true);
      
      toast({
        title: `Off-Season Complete!`,
        description:
          "Rosters and ratings have been updated. Review the changes before continuing.",
      });

    } catch (error) {
      console.error('Failed to advance to next season:', error);
      toast({
        title: 'Advancement Failed',
        description: 'Could not prepare the simulator for the next season.',
        variant: 'destructive',
      });
    } finally {
        setIsProcessing(false);
    }
  };

  const handleProceedToConfig = () => {
    setSeasonResult(null);
    setCareerStats([]);
    setTransferActivity([]);
    setSeasonEvents([]);
    setHasAdvanced(false);
    setPlayerOffers([]);
    setHasPlayerDecidedContract(false);
  }

  const handleResetToDefault = () => {
    const defaultPreset = presets.find(p => p.name === '2024 Season')!;
    setSeasonResult(null);
    setTransferActivity([]);
    setSeasonEvents([]);
    setCareerStats([]);
    setHasAdvanced(false);
    setPlayerOffers([]);
    setHasPlayerDecidedContract(false);
    setTeams(defaultPreset.teams);
    setDrivers(defaultPreset.drivers.map(d => ({ ...d, isPlayer: false })));
    setEngineSuppliers(defaultPreset.engineSuppliers);
    setSelectedPreset('2024 Season');
    setSeasonNumber(1);
    toast({
      title: 'Reset Complete',
      description: 'The simulator has been reset to its initial state.',
    });
  };

  const handlePresetChange = (presetName: string) => {
    const preset = presets.find(p => p.name === presetName);
    if (preset) {
        setTeams(preset.teams);
        setDrivers(preset.drivers.map(d => ({ ...d, isPlayer: false })));
        setEngineSuppliers(preset.engineSuppliers);
        setSelectedPreset(presetName);
        setSeasonResult(null);
        setTransferActivity([]);
        setSeasonEvents([]);
        setCareerStats([]);
        setHasAdvanced(false);
        setPlayerOffers([]);
        setHasPlayerDecidedContract(false);
        setSeasonNumber(1);
        toast({
            title: `Loaded ${preset.name}`,
            description: 'The grid has been updated to the selected season preset.',
        })
    }
  }

  const handleSetPlayer = (driverId: number) => {
      setDrivers(prev => prev.map(d => ({
          ...d,
          isPlayer: d.id === driverId ? !d.isPlayer : false // Toggle for selected, disable for others
      })));
  };

  const handleDriverAffiliationChange = (driverId: number, affiliation: string | null) => {
      setDrivers(prev => prev.map(d => 
          d.id === driverId 
          ? { ...d, affiliation: affiliation as Driver['affiliation'] } 
          : d
      ));
  }

  const handleAcceptOffer = (teamId: number, contractLength: number) => {
    const playerDriver = drivers.find(d => d.isPlayer);
    if (!playerDriver) return;

    handleDriverTeamChange(playerDriver.id, teamId, contractLength);
    
    // Auto-reject other offers and clear
    setPlayerOffers([]);
    setHasPlayerDecidedContract(true);

    const acceptedTeam = teams.find(t => t.id === teamId);
    toast({
        title: "Contract Signed!",
        description: `You will be driving for ${acceptedTeam?.name} next season.`,
    })
  };

  const handleExportSave = () => {
    if (!isCareerModeEnabled) {
        toast({ title: "Export Failed", description: "Save export is only available in Career Mode.", variant: "destructive" });
        return;
    }
    const saveState: SaveState = {
        teams,
        drivers,
        engineSuppliers,
        seasonNumber,
        careerStats,
        settings: {
            isPrestigeEnabled,
            isAffiliationEnabled,
            isEngineSupplierEnabled,
            isContractsEnabled,
            isSeasonEventsEnabled,
            isCareerModeEnabled,
            driverVolatility,
            regulationChangeImpact,
            ratingSystem,
            isAffiliateDriverSystemEnabled,
        },
    };
    const jsonString = JSON.stringify(saveState, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `apex_career_save_s${seasonNumber}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast({ title: "Career Saved!", description: "Your career progress has been downloaded." });
  };
  
  const runOffSeasonFromLoad = async (loadedDrivers: Driver[], loadedTeams: Team[], loadedEngineSuppliers: EngineSupplier[]) => {
      // Create a dummy season result to trigger the off-season logic
      const dummySeasonResult: SeasonResult = {
        driverStandings: loadedDrivers.map((d, i) => ({
          driverId: d.id, driverName: d.name, teamName: loadedTeams.find(t => t.id === d.teamId)?.name ?? 'N/A', teamColor: loadedTeams.find(t => t.id === d.teamId)?.color ?? '#ffffff',
          points: 0, wins: 0, podiums: 0, dnfs: 0, position: i + 1,
        })),
        constructorStandings: loadedTeams.map((t, i) => ({
          teamId: t.id, teamName: t.name, teamColor: t.color, points: 0, position: i + 1,
        })),
        raceResults: [],
      };
      
      try {
        setIsProcessing(true);
        const regulation = regulationChanges.find((r) => r.value === selectedRegulation)!;
        const result = await advanceToNextSeason(
          loadedDrivers,
          loadedTeams,
          loadedEngineSuppliers,
          regulation,
          dummySeasonResult, // Use the dummy result
          isPrestigeEnabled,
          isAffiliationEnabled,
          isContractsEnabled,
          isSeasonEventsEnabled,
          isCareerModeEnabled,
          driverVolatility,
          regulationChangeImpact,
          ratingSystem,
          isAffiliateDriverSystemEnabled,
        );
        
        // Directly update the state with the results of the off-season calculation
        setDrivers(result.newDrivers);
        setTeams(result.newTeams);
        setEngineSuppliers(result.newEngineSuppliers);
        setTransferActivity(result.offSeasonActivities.filter(a => a.type !== 'breakthrough' && a.type !== 'issue' && a.type !== 'engine'));
        setSeasonEvents(result.offSeasonActivities.filter(a => a.type === 'breakthrough' || a.type === 'issue' || a.type === 'engine'));
        setPlayerOffers(result.playerOffers ?? []);

        // Crucially, set hasAdvanced to true so the UI switches to the results/activity view
        setHasAdvanced(true);
        // And ensure the season result is cleared so we don't show old/dummy standings
        setSeasonResult(null);

      } catch (e) {
          console.error("Error running off-season from load", e);
          toast({ title: "Load Error", description: "Could not process the off-season from the loaded save.", variant: "destructive" });
          // If it fails, just go to the config screen
          handleProceedToConfig();
      } finally {
        setIsProcessing(false);
      }
  };

  const handleImportSave = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const text = e.target?.result as string;
            const loadedState = JSON.parse(text) as SaveState;

            if (!loadedState.drivers || !loadedState.teams || !loadedState.settings) {
                throw new Error("Invalid save file format.");
            }
            
            const migratedDrivers = loadedState.drivers.map(driver => ({
                ...driver,
                affiliation: driver.affiliation !== undefined ? driver.affiliation : null,
            }));

            // Restore settings first
            const { settings } = loadedState;
            setIsPrestigeEnabled(settings.isPrestigeEnabled);
            setIsAffiliationEnabled(settings.isAffiliationEnabled);
            setIsEngineSupplierEnabled(settings.isEngineSupplierEnabled);
            setIsContractsEnabled(settings.isContractsEnabled);
            setIsSeasonEventsEnabled(settings.isSeasonEventsEnabled);
            setIsCareerModeEnabled(settings.isCareerModeEnabled);
            setDriverVolatility(settings.driverVolatility);
            setRegulationChangeImpact(settings.regulationChangeImpact);
            setRatingSystem(settings.ratingSystem);
            setIsAffiliateDriverSystemEnabled(settings.isAffiliateDriverSystemEnabled ?? true);
            setSeasonNumber(loadedState.seasonNumber || 1);
            setCareerStats(loadedState.careerStats || []);
            
            const loadedTeams = loadedState.teams;
            const loadedEngineSuppliers = loadedState.engineSuppliers || initialEngineSuppliers;

            // Immediately run off-season logic with the loaded data
            runOffSeasonFromLoad(migratedDrivers, loadedTeams, loadedEngineSuppliers);

            toast({ title: "Career Loaded", description: `Resumed career in Season ${loadedState.seasonNumber}. Review off-season changes.` });

        } catch (error) {
            console.error("Failed to load save file:", error);
            toast({ title: "Load Failed", description: "The selected file is not a valid career save.", variant: "destructive" });
        } finally {
            if (importFileInputRef.current) {
                importFileInputRef.current.value = "";
            }
        }
    };
    reader.readAsText(file);
  };


  const playerDriver = drivers.find(d => d.isPlayer);
  const playerWasFired = isCareerModeEnabled && hasAdvanced && playerOffers.length > 0 && !playerOffers.some(o => o.teamId === playerDriver?.teamId);
  const showActivityAndEvents = !isCareerModeEnabled || (playerOffers.length === 0 || hasPlayerDecidedContract);
  
  const ResultsView = () => {
    // Show this view if we have advanced, even if seasonResult is null (e.g. after loading a save)
    if (!hasAdvanced) return null;

    const TABS = ['drivers', 'constructors', 'recaps'];
    if (careerStats.length > 0) {
        TABS.push('career');
    }

    return (
         <div className="space-y-6 animate-in fade-in duration-500">
            {seasonResult && (
              <Tabs defaultValue="drivers" className="w-full">
                  <div className="flex justify-center mb-4">
                      <TabsList className="grid w-full max-w-lg" style={{ gridTemplateColumns: `repeat(${TABS.length}, 1fr)` }}>
                          <TabsTrigger value="drivers">Driver Standings</TabsTrigger>
                          <TabsTrigger value="constructors">
                          Constructor Standings
                          </TabsTrigger>
                          <TabsTrigger value="recaps">Race Recaps</TabsTrigger>
                          {TABS.includes('career') && (
                          <TabsTrigger value="career">
                              <BarChart className="mr-2" />
                              Career Stats
                          </TabsTrigger>
                          )}
                      </TabsList>
                  </div>
                  <TabsContent value="drivers">
                  <DriverStandingsTable
                      standings={seasonResult.driverStandings}
                      teams={teams}
                      drivers={drivers}
                      onDriverTeamChange={handleDriverTeamChange}
                      onStandingsChange={handleStandingsChange}
                  />
                  </TabsContent>
                  <TabsContent value="constructors">
                  <ConstructorStandingsTable standings={seasonResult.constructorStandings} />
                  </TabsContent>
                  <TabsContent value="recaps">
                    <div className="sm:hidden">
                      <RaceRecaps results={seasonResult.raceResults} opts={{ slidesToScroll: 1, loop: true }} />
                    </div>
                    <div className="hidden sm:block">
                      <RaceRecaps results={seasonResult.raceResults} />
                    </div>
                  </TabsContent>
                  {TABS.includes('career') && (
                      <TabsContent value="career">
                          <CareerStatsTable stats={careerStats} />
                      </TabsContent>
                  )}
              </Tabs>
            )}
          <div className="flex flex-col md:flex-row justify-center items-start gap-4 mt-6">
            <Card className={cn("w-full md:w-96", hasAdvanced && 'md:w-96')}>
               <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Wrench /> Next Season Setup
                </CardTitle>
                {!seasonResult && (
                    <CardDescription>
                      Review the off-season changes, then continue to the next season.
                    </CardDescription>
                )}
                {seasonResult && (
                    <CardDescription>
                      Choose regulation changes, then advance or reset.
                    </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {seasonResult && (
                    <Select
                        value={selectedRegulation}
                        onValueChange={setSelectedRegulation}
                        disabled={!seasonResult}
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
                )}
                <div className={cn("flex w-full", hasAdvanced ? "flex-col gap-2" : "gap-2")}>
                {seasonResult ? (
                     <Button onClick={handleNextSeason} disabled={isProcessing} className="w-full">
                        {isProcessing ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                        <Repeat className="mr-2 h-4 w-4" />
                        )}
                        Advance to Season {seasonNumber + 1}
                    </Button>
                ) : (
                    <Button onClick={handleProceedToConfig} className="w-full">
                        Continue to Season {seasonNumber}
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                )}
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
            
            {playerOffers.length > 0 && !hasPlayerDecidedContract && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            <Handshake /> Contract Offers
                        </CardTitle>
                         {playerWasFired && (
                            <CardDescription className="text-destructive/90">
                                Your contract was not renewed. You must choose a new team.
                            </CardDescription>
                        )}
                    </CardHeader>
                    <CardContent className='space-y-3'>
                        {playerOffers.map(offer => (
                            <div key={offer.teamId} className="border rounded-lg p-3 space-y-2">
                                <div className="flex items-center justify-between font-semibold">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-4 rounded-sm" style={{ backgroundColor: offer.teamColor }} />
                                        <span>{offer.teamName}</span>
                                    </div>
                                    <Badge variant="secondary">{offer.contractLength} Year Deal</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground italic">"{offer.message}"</p>
                                <Button size="sm" className="w-full" onClick={() => handleAcceptOffer(offer.teamId, offer.contractLength)}>Accept Offer</Button>
                            </div>
                        ))}
                         <Button size="sm" variant="ghost" className="w-full" onClick={() => {
                             if (playerDriver) {
                                handleDriverTeamChange(playerDriver.id, null);
                             }
                             setPlayerOffers([]); 
                             setHasPlayerDecidedContract(true);
                             toast({ description: "You have rejected all offers and will become a free agent." });
                         }}
                         disabled={playerWasFired}
                         >
                            <X className="mr-2" /> Reject All Offers
                        </Button>
                    </CardContent>
                </Card>
            )}

            {transferActivity.length > 0 && showActivityAndEvents && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                        <Shuffle /> Off-Season Activity
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm max-h-48 overflow-y-auto">
                            {transferActivity.map((activity, i) => {
                                return (
                                    <li key={i} className="flex items-center gap-2">
                                    {activityIcons[activity.type] ?? activityIcons.transfer}
                                    <p>{activity.message}</p>
                                    </li>
                                )
                            })}
                        </ul>
                    </CardContent>
                </Card>
            )}
             {seasonEvents.length > 0 && showActivityAndEvents && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                        <Sparkles /> Season Events
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-2 text-sm max-h-48 overflow-y-auto">
                            {seasonEvents.map((activity, i) => {
                                return (
                                    <li key={i} className="flex items-center gap-2">
                                    {activityIcons[activity.type] ?? activityIcons.transfer}
                                    <p>{activity.message}</p>
                                    </li>
                                )
                            })}
                        </ul>
                    </CardContent>
                </Card>
            )}
          </div>
        </div>
    )
  }

  return (
    <div className="w-full">
      <div className="container mx-auto p-4 sm:p-6 lg:p-8">
        <header className="flex justify-between items-start mb-6 sm:mb-8">
          <div className="flex items-center gap-2 sm:gap-4">
              <Logo className="h-8 w-8 sm:h-10 sm:w-10" />
              <div>
              <h1 className="text-xl sm:text-3xl md:text-4xl font-bold tracking-tight text-primary">
                  Apex Simulator
              </h1>
              <p className="text-muted-foreground text-xs sm:text-base">
                  Craft your own F1 reality. Adjust ratings, simulate seasons.
              </p>
              </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex flex-col items-end">
              <div className="flex items-center gap-2 text-sm sm:text-lg font-semibold text-muted-foreground">
                  {isCareerModeEnabled && drivers.some(d => d.isPlayer) && <UserCircle size={18} className='text-blue-400'/>}
                  <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span>Season: {seasonNumber}</span>
              </div>
              <div className='flex items-center gap-2'>
                {isCareerModeEnabled && (
                  <Button onClick={handleExportSave} variant="link" className="text-xs h-auto p-0 text-muted-foreground/80">
                      <Download size={12} className="mr-1" />
                      Export Save
                  </Button>
                )}
                <Button onClick={handleResetToDefault} variant="link" className="text-xs h-auto p-0 text-muted-foreground/80">
                    <RefreshCw size={12} className="mr-1" />
                    Reset Simulation
                </Button>
              </div>
            </div>
            <SettingsPanel
              isPrestigeEnabled={isPrestigeEnabled}
              onPrestigeEnabledChange={setIsPrestigeEnabled}
              isAffiliationEnabled={isAffiliationEnabled}
              onAffiliationEnabledChange={setIsAffiliationEnabled}
              isEngineSupplierEnabled={isEngineSupplierEnabled}
              onEngineSupplierEnabledChange={setIsEngineSupplierEnabled}
              isContractsEnabled={isContractsEnabled}
              onContractsEnabledChange={setIsContractsEnabled}
              isSeasonEventsEnabled={isSeasonEventsEnabled}
              onSeasonEventsEnabledChange={setIsSeasonEventsEnabled}
              isCareerModeEnabled={isCareerModeEnabled}
              onCareerModeEnabledChange={setIsCareerModeEnabled}
              isAffiliateDriverSystemEnabled={isAffiliateDriverSystemEnabled}
              onAffiliateDriverSystemEnabledChange={setIsAffiliateDriverSystemEnabled}
              driverVolatility={driverVolatility}
              onDriverVolatilityChange={setDriverVolatility}
              regulationChangeImpact={regulationChangeImpact}
              onRegulationChangeImpactChange={setRegulationChangeImpact}
              selectedRegulation={selectedRegulation}
              regulationChanges={regulationChanges}
              ratingSystem={ratingSystem}
              onRatingSystemChange={setRatingSystem}
            />
          </div>
        </header>

        {hasAdvanced ? (
          <ResultsView />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card className="bg-card/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                    <SettingsIcon />
                    Season Configuration
                  </CardTitle>
                  <div className="flex justify-between items-center">
                      <CardDescription className="text-xs sm:text-sm">
                      Adjust team and driver ratings to influence the simulation
                      outcome.
                      </CardDescription>
                      <div className="flex items-center gap-2">
                          <input
                              type="file"
                              ref={importFileInputRef}
                              onChange={handleImportSave}
                              accept=".json"
                              className="hidden"
                          />
                           <Button onClick={() => importFileInputRef.current?.click()} variant="outline" className='text-xs h-8'>
                              <Upload size={14} className='mr-1 text-muted-foreground' />
                              Import Save
                          </Button>
                          <div className="w-48">
                            <Select value={selectedPreset} onValueChange={handlePresetChange}>
                                <SelectTrigger className='text-xs h-8'>
                                    <History size={14} className='mr-1 text-muted-foreground' />
                                    <SelectValue placeholder="Load Preset" />
                                </SelectTrigger>
                                <SelectContent>
                                    {presets.map(p => (
                                        <SelectItem key={p.name} value={p.name}>{p.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                          </div>
                      </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="teams">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="teams">
                        <UsersIcon className="mr-2" />
                        Teams
                      </TabsTrigger>
                      <TabsTrigger value="drivers">
                        <User className="mr-2" />
                        Drivers
                      </TabsTrigger>
                      <TabsTrigger value="engines">
                        <Zap className="mr-2" />
                        Engines
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent value="teams" className="mt-4">
                      <TeamEditor
                        teams={teams}
                        engineSuppliers={engineSuppliers}
                        onTeamRatingChange={handleTeamRatingChange}
                        onTeamPrestigeChange={handleTeamPrestigeChange}
                        onAddTeam={handleAddTeam}
                        onDeleteTeam={handleDeleteTeam}
                        isPrestigeEnabled={isPrestigeEnabled}
                        isEngineSupplierEnabled={isEngineSupplierEnabled}
                        isContractsEnabled={isContractsEnabled}
                      />
                    </TabsContent>
                    <TabsContent value="drivers" className="mt-4">
                      <DriverEditor
                        ref={driverEditorRef}
                        drivers={drivers}
                        teams={teams}
                        onDriverRatingChange={handleDriverRatingChange}
                        onDriverTeamChange={handleDriverTeamChange}
                        onDriverAffiliationChange={handleDriverAffiliationChange}
                        onAddDriver={handleAddDriver}
                        onBulkAddDrivers={handleBulkAddDrivers}
                        onDeleteDriver={handleDeleteDriver}
                        isContractsEnabled={isContractsEnabled}
                        isCareerModeEnabled={isCareerModeEnabled}
                        onSetPlayer={handleSetPlayer}
                        isAffiliateDriverSystemEnabled={isAffiliateDriverSystemEnabled}
                      />
                    </TabsContent>
                    <TabsContent value="engines" className="mt-4">
                      <EngineEditor
                        engineSuppliers={engineSuppliers}
                        teams={teams}
                        onEngineRatingChange={handleEngineRatingChange}
                        onAddEngine={handleAddEngine}
                        onDeleteEngine={handleDeleteEngine}
                      />
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
            <div className="lg:col-span-1 space-y-4">
              <Card className="sticky top-8 bg-gradient-to-br from-card/50 to-transparent">
                <CardHeader>
                  <CardTitle className="text-lg sm:text-xl">Ready to Race?</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Once you've set your ratings, start the season simulation to
                    see who comes out on top.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Button
                    size="lg"
                    className="w-full text-base sm:text-lg"
                    onClick={handleRunSimulation}
                    disabled={isLoading || isProcessing}
                  >
                    {isLoading || isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        {isProcessing ? 'Processing...' : 'Simulating...'}
                      </>
                    ) : (
                      <>
                        <Play className="mr-2 h-5 w-5" />
                        Simulate Season
                      </>
                    )}
                  </Button>
                  <Button
                    size="lg"
                    variant="secondary"
                    className="w-full text-base sm:text-lg"
                    onClick={handleMultiSeasonSimulation}
                    disabled={isLoading || isProcessing || isCareerModeEnabled}
                  >
                    {isLoading || isProcessing ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Simulating...
                      </>
                    ) : (
                      <>
                        <FastForward className="mr-2 h-5 w-5" />
                        Simulate 10 Seasons
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
