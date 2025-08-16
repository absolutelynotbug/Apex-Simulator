import type { Team, Driver, Race, RegulationChange } from './types';

const teams: Team[] = [
  { id: 1, name: 'Red Bull Racing', color: '#3671C6', performanceRating: 9.1 },
  { id: 2, name: 'Ferrari', color: '#F91536', performanceRating: 8.6 },
  { id: 3, name: 'McLaren', color: '#F58020', performanceRating: 8.2 },
  { id: 4, name: 'Mercedes', color: '#6CD3BF', performanceRating: 7.8 },
  { id: 5, name: 'Aston Martin', color: '#358C75', performanceRating: 7.1 },
  { id: 6, name: 'RB', color: '#6692FF', performanceRating: 5.5 },
  { id: 7, name: 'Haas', color: '#B6BABD', performanceRating: 4.6 },
  { id: 8, name: 'Williams', color: '#37BEDD', performanceRating: 4.9 },
  { id: 9, name: 'Sauber', color: '#52E252', performanceRating: 4.2 },
  { id: 10, name: 'Alpine', color: '#2293D1', performanceRating: 3.7 },
];

const drivers: Driver[] = [
  // Active Drivers
  { id: 1, name: 'Max Verstappen', teamId: 1, rating: 9.6, age: 26 },
  { id: 2, name: 'Sergio Pérez', teamId: 1, rating: 7.3, age: 34 },
  { id: 3, name: 'Charles Leclerc', teamId: 2, rating: 8.9, age: 26 },
  { id: 4, name: 'Carlos Sainz', teamId: 2, rating: 8.4, age: 29 },
  { id: 5, name: 'Lando Norris', teamId: 3, rating: 9.1, age: 24 },
  { id: 6, name: 'Oscar Piastri', teamId: 3, rating: 7.8, age: 23 },
  { id: 7, name: 'Lewis Hamilton', teamId: 4, rating: 8.9, age: 39 },
  { id: 8, name: 'George Russell', teamId: 4, rating: 8.2, age: 26 },
  { id: 9, name: 'Fernando Alonso', teamId: 5, rating: 8.6, age: 42 },
  { id: 10, name: 'Lance Stroll', teamId: 5, rating: 6.4, age: 25 },
  { id: 11, name: 'Yuki Tsunoda', teamId: 6, rating: 7.5, age: 24 },
  { id: 12, name: 'Daniel Ricciardo', teamId: 6, rating: 6.9, age: 34 },
  { id: 13, name: 'Nico Hülkenberg', teamId: 7, rating: 7.1, age: 36 },
  { id: 14, name: 'Kevin Magnussen', teamId: 7, rating: 6.8, age: 31 },
  { id: 15, name: 'Alexander Albon', teamId: 8, rating: 7.7, age: 28 },
  { id: 16, name: 'Logan Sargeant', teamId: 8, rating: 5.5, age: 23 },
  { id: 17, name: 'Valtteri Bottas', teamId: 9, rating: 6.9, age: 34 },
  { id: 18, name: 'Zhou Guanyu', teamId: 9, rating: 6.6, age: 25 },
  { id: 19, name: 'Pierre Gasly', teamId: 10, rating: 7.5, age: 28 },
  { id: 20, name: 'Esteban Ocon', teamId: 10, rating: 7.3, age: 27 },
  // Free Agents & Rookies
  { id: 21, name: 'Liam Lawson', teamId: null, rating: 7.2, age: 22 },
  { id: 22, name: 'Felipe Drugovich', teamId: null, rating: 7.0, age: 24 },
  { id: 23, name: 'Théo Pourchaire', teamId: null, rating: 6.9, age: 20 },
  { id: 24, name: 'Mick Schumacher', teamId: null, rating: 6.7, age: 25 },
  { id: 25, name: 'Kimi Antonelli', teamId: null, rating: 7.5, age: 17 },
];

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
  { label: 'Small', value: 'small', min: -1, max: 1 },
  { label: 'Medium', value: 'medium', min: -2, max: 2 },
  { label: 'Big', value: 'big', min: -3, max: 3 },
];

export const getInitialData = () => ({
  teams,
  drivers,
  races,
  regulationChanges,
});
