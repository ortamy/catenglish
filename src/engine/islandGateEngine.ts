export interface IslandGateSpec {
  islandId: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  requiredMasteryScore: number;
}

export const ISLAND_GATES: readonly IslandGateSpec[] = [
  { islandId: 'lantern-port', level: 'A1', requiredMasteryScore: 0 },
  { islandId: 'compass-cove', level: 'A2', requiredMasteryScore: 3 },
  { islandId: 'mist-tropics', level: 'B1', requiredMasteryScore: 9 },
  { islandId: 'aurora-north', level: 'B2', requiredMasteryScore: 18 },
  { islandId: 'volcano-crag', level: 'C1', requiredMasteryScore: 30 },
  { islandId: 'horizon-peak', level: 'C2', requiredMasteryScore: 45 },
];

export function isIslandUnlocked(
  islandId: string,
  userCompletedLessonsCount: number
): boolean {
  const gate = ISLAND_GATES.find((g) => g.islandId === islandId);
  if (!gate) return true;
  return userCompletedLessonsCount >= gate.requiredMasteryScore;
}
