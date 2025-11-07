

export type DriverAffiliation = 'Ferrari' | 'Mercedes' | 'Red Bull' | 'McLaren' | 'Alpine' | null;

export interface Driver {
  id: number;
  name: string;
  rating: number;
  teamId: number | null; // Can be null for free agents
  age: number;
  contractDuration: number; // 1-3 seasons
  seasonsRemaining: number;
  isPlayer?: boolean;
  affiliation?: DriverAffiliation;
}

export interface EngineSupplier {
  id: number;
  name: string;
  rating: number;
  isWorksTeam?: boolean;
}

export interface Team {
  id: number;
  name: string;
  color: string;
  performanceRating: number;
  prestige: number;
  seniorTeamId?: number | null;
  engineSupplierId: number;
  engineContractRemaining: number; // 2-4 seasons
  affiliation?: Exclude<DriverAffiliation, null>;
}

export interface Preset {
  name: string;
  teams: Team[];
  drivers: Driver[];
  engineSuppliers: EngineSupplier[];
}

export interface Race {
  name: string;
}

export interface RaceResult {
  raceName: string;
  podium: string[];
  narrative: string;
}

export interface DriverStanding {
  driverId: number;
  driverName: string;
  teamName: string;
  teamColor: string;
  points: number;
  position: number;
  wins: number;
  podiums: number;
  dnfs: number;
}

export interface ConstructorStanding {
  teamId: number;
  teamName:string;
  teamColor: string;
  points: number;
  position: number;
}

export interface SeasonResult {
  driverStandings: DriverStanding[];
  constructorStandings: ConstructorStanding[];
  raceResults: RaceResult[];
}

export interface RegulationChange {
  label: string;
  value: string;
  min: number;
  max: number;
}

export interface DriverTransfer {
  driverName: string;
  fromTeam: { name: string; color: string } | null;
  toTeam: { name: string; color: string } | null;
  isPromotion?: boolean;
  replacementFor?: string;
}

export interface TeamOffer {
    teamId: number;
    teamName: string;
    teamColor: string;
    message: string;
    contractLength: number;
}

export interface OffSeasonActivity {
  type: 'transfer' | 'retirement' | 'promotion' | 'contract' | 'engine' | 'breakthrough' | 'issue' | 'offer';
  message: string;
  driverName?: string; // Can be optional for engine activities
}

export interface OffSeasonResult {
  newDrivers: Driver[];
  newTeams: Team[];
  newEngineSuppliers: EngineSupplier[];
  offSeasonActivities: OffSeasonActivity[];
  playerOffers?: TeamOffer[];
}


// This is no longer used for multi-season, but kept for potential future use.
export interface MultiSeasonSummary {
  season: number;
  driverChampion: string;
  constructorChampion: string;
}

export interface DriverCareerStats {
  driverId: number;
  driverName: string;
  wdcs: number;
  wins: number;
  lastTeam: { name: string; color: string } | null;
}

export type RatingSystem = 'random' | 'progressive';

export interface SaveState {
  teams: Team[];
  drivers: Driver[];
  engineSuppliers: EngineSupplier[];
  seasonNumber: number;
  careerStats: DriverCareerStats[];
  settings: {
      isPrestigeEnabled: boolean;
      isAffiliationEnabled: boolean;
      isEngineSupplierEnabled: boolean;
      isContractsEnabled: boolean;
      isSeasonEventsEnabled: boolean;
      isCareerModeEnabled: boolean;
      driverVolatility: number;
      regulationChangeImpact: number;
      ratingSystem: RatingSystem;
      isAffiliateDriverSystemEnabled: boolean;
  };
}

    