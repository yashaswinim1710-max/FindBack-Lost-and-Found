import { ItemCategory, SamaritanTier } from '../types/findback';

export interface CategoryMeta {
  name: ItemCategory;
  subtitle: string;
}

export const CATEGORY_DETAILS: CategoryMeta[] = [
  {
    name: 'Electronics',
    subtitle: 'Phones, laptops, tablets & earbuds',
  },
  {
    name: 'Bags',
    subtitle: 'Backpacks, totes & briefcases',
  },
  {
    name: 'Wallets',
    subtitle: 'Billfolds, cardholders & pouches',
  },
  {
    name: 'Keys',
    subtitle: 'Key fobs, lanyards & keyrings',
  },
  {
    name: 'Documents',
    subtitle: 'Passports, student IDs & folders',
  },
  {
    name: 'Personal Items',
    subtitle: 'Water bottles, lunch boxes & flasks',
  },
  {
    name: 'Accessories',
    subtitle: 'Watches, glasses & jewelry',
  },
  {
    name: 'Clothing & Footwear',
    subtitle: 'Jackets, scarves, hats & shoes',
  },
  {
    name: 'Books',
    subtitle: 'Textbooks, notebooks & planners',
  },
  {
    name: 'Other',
    subtitle: 'Stationery, umbrellas & everyday gear',
  },
];

export interface BadgeTierSpec {
  tier: SamaritanTier;
  minPoints: number;
  minReturns: number;
  description: string;
}

export const BADGE_TIERS: BadgeTierSpec[] = [
  {
    tier: 'Newcomer',
    minPoints: 0,
    minReturns: 0,
    description: 'Starting tier for newly registered members (25 welcome points).',
  },
  {
    tier: 'Helper',
    minPoints: 200,
    minReturns: 2,
    description: 'Earned after completing at least two verified item returns.',
  },
  {
    tier: 'Guardian',
    minPoints: 500,
    minReturns: 5,
    description: 'Recognizes five or more verified community item reunions.',
  },
  {
    tier: 'Civic Beacon',
    minPoints: 1000,
    minReturns: 10,
    description: 'Highest recognition for ten or more verified item returns.',
  },
];

export function computeSamaritanTier(points: number, itemsReturned = 0): SamaritanTier {
  if (points >= 1000 && itemsReturned >= 10) return 'Civic Beacon';
  if (points >= 500 && itemsReturned >= 5) return 'Guardian';
  if (points >= 200 && itemsReturned >= 2) return 'Helper';
  return 'Newcomer';
}
