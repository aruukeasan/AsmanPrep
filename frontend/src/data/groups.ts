import { prices } from '../config';
import type { Group } from './types';

/** All groups meet online (so students from any region can join), 2 lessons per week. */
export const groups: Group[] = [
  {
    id: 'math-l1',
    subject: 'math',
    level: 1,
    tutorId: 'begimai',
    language: 'ky',
    days: ['mon', 'wed'],
    time: '17:00',
    capacity: 8,
    seatsLeft: 3,
    targetRange: [0, 119],
    startDate: '2027-01-11',
  },
  {
    id: 'math-l2',
    subject: 'math',
    level: 2,
    tutorId: 'aibek',
    language: 'ky',
    days: ['tue', 'thu'],
    time: '18:00',
    capacity: 8,
    seatsLeft: 5,
    targetRange: [120, 159],
    startDate: '2027-01-12',
  },
  {
    id: 'math-l3',
    subject: 'math',
    level: 3,
    tutorId: 'nurlan',
    language: 'ru',
    days: ['mon', 'thu'],
    time: '19:00',
    capacity: 6,
    seatsLeft: 2,
    targetRange: [160, 245],
    startDate: '2027-01-11',
  },
  {
    id: 'math-regions',
    subject: 'math',
    level: 2,
    tutorId: 'aibek',
    language: 'ky',
    days: ['sat', 'sun'],
    time: '11:00',
    capacity: 8,
    seatsLeft: 2,
    targetRange: [100, 159],
    regions: true,
    startDate: '2027-01-16',
  },
];

export const groupsById: Record<string, Group> = Object.fromEntries(groups.map((g) => [g.id, g]));

/**
 * Pick a math group for a predicted score (non-regions groups by level).
 * Falls back to the closest level, or undefined if there are no math groups at all.
 */
export function recommendGroup(all: Group[], predictedScore: number): Group | undefined {
  const regular = all.filter((g) => g.subject === 'math' && !g.regions);
  return (
    regular.find((g) => predictedScore >= g.targetRange[0] && predictedScore <= g.targetRange[1]) ??
    [...regular].sort(
      (a, b) =>
        Math.abs(predictedScore - (a.targetRange[0] + a.targetRange[1]) / 2) -
        Math.abs(predictedScore - (b.targetRange[0] + b.targetRange[1]) / 2),
    )[0]
  );
}

/** Monthly price of a group: from the admin if set, else by level (regions groups are cheaper). */
export function groupPrice(g: Group): number {
  return g.monthlyPrice ?? (g.regions ? prices.groupRegions : prices.group.byLevel[g.level]);
}
