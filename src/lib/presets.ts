import type { Team, Driver } from './types';

export interface Preset {
  name: string;
  teams: Team[];
  drivers: Driver[];
}

export const presets: Preset[] = [
    {
    name: 'Current Season',
    teams: [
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
    ],
    drivers: [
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
    ],
  },
  {
    name: '2021 Season',
    teams: [
        { id: 1, name: 'Mercedes', color: '#6CD3BF', performanceRating: 9.5 },
        { id: 2, name: 'Red Bull Racing', color: '#3671C6', performanceRating: 9.4 },
        { id: 3, name: 'Ferrari', color: '#F91536', performanceRating: 7.0 },
        { id: 4, name: 'McLaren', color: '#F58020', performanceRating: 7.8 },
        { id: 5, name: 'Alpine', color: '#2293D1', performanceRating: 6.5 },
        { id: 6, name: 'AlphaTauri', color: '#6692FF', performanceRating: 6.0 },
        { id: 7, name: 'Aston Martin', color: '#358C75', performanceRating: 5.8 },
        { id: 8, name: 'Williams', color: '#37BEDD', performanceRating: 4.0 },
        { id: 9, name: 'Alfa Romeo', color: '#C92D4B', performanceRating: 3.5 },
        { id: 10, name: 'Haas', color: '#B6BABD', performanceRating: 2.5 },
    ],
    drivers: [
        { id: 101, name: 'Lewis Hamilton', teamId: 1, rating: 9.6, age: 36 },
        { id: 102, name: 'Valtteri Bottas', teamId: 1, rating: 8.2, age: 31 },
        { id: 103, name: 'Max Verstappen', teamId: 2, rating: 9.5, age: 23 },
        { id: 104, name: 'Sergio Pérez', teamId: 2, rating: 7.8, age: 31 },
        { id: 105, name: 'Charles Leclerc', teamId: 3, rating: 8.8, age: 23 },
        { id: 106, name: 'Carlos Sainz', teamId: 3, rating: 8.5, age: 26 },
        { id: 107, name: 'Lando Norris', teamId: 4, rating: 8.9, age: 21 },
        { id: 108, name: 'Daniel Ricciardo', teamId: 4, rating: 8.3, age: 31 },
        { id: 109, name: 'Fernando Alonso', teamId: 5, rating: 8.7, age: 39 },
        { id: 110, name: 'Esteban Ocon', teamId: 5, rating: 7.6, age: 24 },
        { id: 111, name: 'Pierre Gasly', teamId: 6, rating: 8.0, age: 25 },
        { id: 112, name: 'Yuki Tsunoda', teamId: 6, rating: 6.8, age: 21 },
        { id: 113, name: 'Sebastian Vettel', teamId: 7, rating: 8.4, age: 33 },
        { id: 114, name: 'Lance Stroll', teamId: 7, rating: 6.5, age: 22 },
        { id: 115, name: 'George Russell', teamId: 8, rating: 7.9, age: 23 },
        { id: 116, name: 'Nicholas Latifi', teamId: 8, rating: 5.2, age: 25 },
        { id: 117, name: 'Kimi Räikkönen', teamId: 9, rating: 7.5, age: 41 },
        { id: 118, name: 'Antonio Giovinazzi', teamId: 9, rating: 6.7, age: 27 },
        { id: 119, name: 'Mick Schumacher', teamId: 10, rating: 6.4, age: 22 },
        { id: 120, name: 'Nikita Mazepin', teamId: 10, rating: 4.8, age: 22 },
        // Reserve/Free Agents for 2021
        { id: 121, name: 'Nico Hülkenberg', teamId: null, rating: 7.8, age: 33 },
        { id: 122, name: 'Alexander Albon', teamId: null, rating: 7.5, age: 25 },
        { id: 123, name: 'Daniil Kvyat', teamId: null, rating: 7.0, age: 27 },
    ],
  },
];
