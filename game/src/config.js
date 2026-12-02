// config.js — Haor Monsoon GP: every tunable number in one place.
// Cars, circuits, race rules, points and shop prices live here so the
// rest of the game reads them instead of hard-coding magic numbers.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const LAPS = 3;
export const TRACK_HALF_WIDTH = 95;

// Championship points for finishing 1st..6th in a race.
export const POINTS_TABLE = [10, 8, 6, 5, 4, 3];
export const COIN_BASE = 60;
export const COIN_PER_PLACE = [90, 70, 55, 40, 30, 20];

// The six playable cars. Silhouette is drawn from `body` (length/width
// in world units) and `shape` (nose style); handling comes from the stats.
export const CARS = [
  { id: 'falcon', name: 'Padma Falcon', color: '#e63b2e', dark: '#8f1d12', body: 'sleek', length: 46, width: 22, topSpeed: 335, accel: 150, grip: 1.0, nitro: 1.0, desc: 'Balanced all-rounder' },
  { id: 'dart', name: 'Jamuna Dart', color: '#2e7de6', dark: '#173f7d', body: 'long', length: 52, width: 20, topSpeed: 365, accel: 128, grip: 0.92, nitro: 0.9, desc: 'Top speed king, lazy off the line' },
  { id: 'swift', name: 'Meghna Swift', color: '#f2c200', dark: '#8a6d00', body: 'compact', length: 40, width: 22, topSpeed: 320, accel: 185, grip: 1.05, nitro: 1.0, desc: 'Rocket launches, lower top end' },
  { id: 'heron', name: 'Haor Heron', color: '#12a594', dark: '#07584f', body: 'wide', length: 46, width: 26, topSpeed: 325, accel: 145, grip: 1.22, nitro: 0.9, desc: 'Rain-tyre grip monster' },
  { id: 'storm', name: 'Sundarban Storm', color: '#8a4fd0', dark: '#4a2278', body: 'sleek', length: 48, width: 22, topSpeed: 340, accel: 150, grip: 0.98, nitro: 1.5, desc: 'Huge nitro tank, drinks it fast' },
  { id: 'bolt', name: 'Buriganga Bolt', color: '#f2701d', dark: '#8a3c08', body: 'long', length: 50, width: 21, topSpeed: 350, accel: 140, grip: 1.0, nitro: 1.1, desc: 'Long straights, steady hands' },
];

// The five AI rivals. Each drives a fixed car so the field is readable
// at a glance: colour + name + car shape never change mid-race.
export const RIVALS = [
  { name: 'Rina', title: 'Rain Queen', car: 1, color: '#ff5fa2', skill: 0.97, aggression: 0.85 },
  { name: 'Tanvir', title: 'Tornado', car: 2, color: '#39d353', skill: 0.93, aggression: 0.7 },
  { name: 'Mitu', title: 'Monsoon', car: 3, color: '#e8e8e8', skill: 0.9, aggression: 0.6 },
  { name: 'Arif', title: 'Aqua', car: 4, color: '#7dd3fc', skill: 0.86, aggression: 0.75 },
  { name: 'Sadia', title: 'Spray', car: 5, color: '#fbbf24', skill: 0.82, aggression: 0.55 },
];

// Circuits: control points are hand-placed in world units. The track
// builder samples them into a dense centreline (see tracks.js).
export const CIRCUITS = [
  {
    id: 'causeway',
    name: 'Causeway Loop',
    place: 'Sunamganj Haor',
    rain: 0.45,
    puddles: 6,
    boosts: 2,
    blurb: 'A fast causeway ring over open water. Brake late, trust the dry line.',
    points: [[0, -620], [520, -600], [880, -380], [900, 60], [640, 380], [180, 520], [-420, 520], [-820, 300], [-880, -160], [-560, -520]],
  },
  {
    id: 'paddy',
    name: 'Paddy Bend',
    place: 'Kishoreganj Paddies',
    rain: 0.85,
    puddles: 11,
    boosts: 2,
    blurb: 'S-bends between flooded paddies. Rain never lets up — grip is everything.',
    points: [[-700, -300], [-300, -480], [120, -420], [420, -160], [260, 120], [560, 320], [300, 520], [-140, 420], [-420, 180], [-760, 40]],
  },
  {
    id: 'ferry',
    name: 'Ferry Crossing',
    place: 'Barisal River Road',
    rain: 0.25,
    puddles: 4,
    boosts: 4,
    blurb: 'Long river straights, two hairpins, boost pads on the bridge. Top speed wins.',
    points: [[-900, -200], [-500, -420], [100, -440], [760, -380], [980, -80], [700, 180], [200, 260], [-260, 420], [-820, 380], [-1020, 80]],
  },
];

// Garage shop: three upgrade lines, three levels each. Costs in coins.
export const UPGRADES = [
  { id: 'nitro', name: 'Nitro Tank', desc: '+35% nitro capacity per level', costs: [80, 160, 280], apply: (u) => ({ nitroCap: 1 + 0.35 * u.nitro }) },
  { id: 'tyres', name: 'Rain Tyres', desc: '+10% wet grip per level', costs: [90, 180, 300], apply: (u) => ({ grip: 1 + 0.1 * u.tyres }) },
  { id: 'engine', name: 'Engine Tune', desc: '+6% top speed per level', costs: [100, 200, 340], apply: (u) => ({ top: 1 + 0.06 * u.engine }) },
];

export const WEATHER_NAMES = ['Clear', 'Light rain', 'Steady rain', 'Monsoon downpour'];
export function weatherName(rain) {
  if (rain < 0.15) return WEATHER_NAMES[0];
  if (rain < 0.5) return WEATHER_NAMES[1];
  if (rain < 0.75) return WEATHER_NAMES[2];
  return WEATHER_NAMES[3];
}
