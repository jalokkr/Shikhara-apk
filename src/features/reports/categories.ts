import type { Category } from '@/core/types';

export interface CategoryMeta {
  id: Category;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  halfLifeLabel: string;
  choices: { value: string; label: string }[];
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: 'RIVER_LEVEL',
    label: 'River Level',
    shortLabel: 'River',
    icon: '🌊',
    color: '#0284c7',
    halfLifeLabel: '4h',
    choices: [
      { value: 'ankle', label: 'Ankle deep' },
      { value: 'knee', label: 'Knee deep' },
      { value: 'waist', label: 'Waist deep' },
      { value: 'above', label: 'Above waist (unsafe)' },
    ],
  },
  {
    id: 'LANDSLIDE_BLOCKED',
    label: 'Landslide / Blocked',
    shortLabel: 'Slide',
    icon: '🪨',
    color: '#b45309',
    halfLifeLabel: '7d',
    choices: [
      { value: 'passable', label: 'Passable with care' },
      { value: 'scrambling', label: 'Requires scrambling' },
      { value: 'blocked', label: 'Completely blocked' },
      { value: 'active_fall', label: 'Active rockfall' },
    ],
  },
  {
    id: 'SNOW_ICE',
    label: 'Snow / Ice',
    shortLabel: 'Snow',
    icon: '❄️',
    color: '#4f46e5',
    halfLifeLabel: '18h',
    choices: [
      { value: 'slush', label: 'Soft snow / slush' },
      { value: 'packed', label: 'Packed snow' },
      { value: 'icy', label: 'Icy (spikes needed)' },
      { value: 'deep', label: 'Deep / impassable' },
    ],
  },
  {
    id: 'BRIDGE',
    label: 'Bridge',
    shortLabel: 'Bridge',
    icon: '🌉',
    color: '#0f766e',
    halfLifeLabel: '30d',
    choices: [
      { value: 'intact', label: 'Safe & intact' },
      { value: 'damaged', label: 'Damaged / slippery' },
      { value: 'log_only', label: 'Temporary log bridge' },
      { value: 'washed_out', label: 'Washed out' },
    ],
  },
  {
    id: 'WATER_SOURCE',
    label: 'Water Source',
    shortLabel: 'Water',
    icon: '💧',
    color: '#0369a1',
    halfLifeLabel: '3d',
    choices: [
      { value: 'flowing', label: 'Clean & flowing' },
      { value: 'trickle', label: 'Low trickle' },
      { value: 'muddy', label: 'Muddy / filter strongly' },
      { value: 'dry', label: 'Dry' },
    ],
  },
  {
    id: 'SHELTER_CAMP',
    label: 'Shelter / Camp',
    shortLabel: 'Camp',
    icon: '⛺',
    color: '#15803d',
    halfLifeLabel: '6h',
    choices: [
      { value: 'space_ok', label: 'Open space available' },
      { value: 'crowded', label: 'Almost full' },
      { value: 'windy', label: 'Exposed / windy' },
      { value: 'closed', label: 'Closed / damaged' },
    ],
  },
];

export function getCategoryMeta(category: Category): CategoryMeta {
  return CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0]!;
}
