import type { Team, Driver, Race, RegulationChange, EngineSupplier } from './types';
import type { Preset } from './presets';
import { presets as allPresets } from './presets';

const defaultPreset = allPresets.find(p => p.name === '2024 Season')!;
if (!defaultPreset) {
    throw new Error("Default preset not found. Please ensure a '2024 Season' preset exists.");
}

const { teams: defaultTeams, drivers: defaultDrivers, engineSuppliers: defaultEngineSuppliers } = defaultPreset;

const races: Race[] = [
  { name: 'Bahrain Grand Prix' },
  { name: 'Saudi Arabian Grand Prix' },
  { name: 'Australian Grand Prix' },
  { name: 'Japanese Grand Prix' },
  { name: 'Chinese Grand Prix' },
  { name: 'Miami Grand Prix' },
  { name: 'Emilia Romagna Grand Prix' },
  { name: 'Monaco Grand Prix' },
  { name: 'Canadian Grand Prix' },
  { name: 'Spanish Grand Prix' },
  { name: 'Austrian Grand Prix' },
  { name: 'British Grand Prix' },
  { name: 'Hungarian Grand Prix' },
  { name: 'Belgian Grand Prix' },
  { name: 'Dutch Grand Prix' },
  { name: 'Italian Grand Prix' },
  { name: 'Azerbaijan Grand Prix' },
  { name: 'Singapore Grand Prix' },
  { name: 'United States Grand Prix' },
  { name: 'Mexican Grand Prix' },
  { name: 'Brazilian Grand Prix' },
  { name: 'Las Vegas Grand Prix' },
  { name: 'Qatar Grand Prix' },
  { name: 'Abu Dhabi Grand Prix' },
];

const regulationChanges: RegulationChange[] = [
  { label: 'Small', value: 'small', min: -0.5, max: 0.5 },
  { label: 'Medium', value: 'medium', min: -1, max: 1 },
  { label: 'Big', value: 'big', min: -1.5, max: 1.5 },
];

export const getInitialData = () => ({
  teams: defaultTeams,
  drivers: defaultDrivers,
  engineSuppliers: defaultEngineSuppliers,
  races,
  regulationChanges,
  presets: allPresets,
});

    