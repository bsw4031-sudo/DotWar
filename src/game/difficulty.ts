/**
 * @file difficulty.ts
 * @title 적 난이도
 * @description 스테이지 구간별 공식과 개별 예외로 적 AI의 능력치를 계산합니다.
 */
// === 1. Import 영역 ===

// === 2. 타입 및 상수 영역 ===
export interface EnemyStats {
  startingTroops: number
  productionTenths: number
  capacity: number
}

/**
 * One stage range that shares a difficulty curve. A tier covers stages from
 * `fromStage` until the next tier's `fromStage`.
 */
export interface EnemyDifficultyTier {
  fromStage: number
  baseLevel: number
  levelPerStage: number
}

const BASE_STARTING_TROOPS = 10
const STARTING_TROOPS_STEP = 5
const LEVELS_PER_STARTING_TROOPS_STEP = 5
const BASE_PRODUCTION_TENTHS = 9
const PRODUCTION_TENTHS_PER_LEVEL = 2
const BASE_CAPACITY = 50
const CAPACITY_PER_LEVEL = 2

/**
 * Each tier starts where a new turret is introduced. The starting level drops
 * back at those stages so a new mechanic does not arrive together with a jump
 * in enemy strength, then rises by one level per stage again.
 */
export const ENEMY_DIFFICULTY_TIERS: EnemyDifficultyTier[] = [
  { fromStage: 1, baseLevel: 0, levelPerStage: 1 },
  { fromStage: 8, baseLevel: 3, levelPerStage: 1 },
  { fromStage: 18, baseLevel: 6, levelPerStage: 1 },
  { fromStage: 28, baseLevel: 9, levelPerStage: 1 },
  { fromStage: 38, baseLevel: 12, levelPerStage: 1 },
  { fromStage: 48, baseLevel: 15, levelPerStage: 1 },
]

/**
 * Hand-tuned values for individual stages, such as boss stages. These replace
 * the tier result only for the fields they name.
 */
// TODO: 보스 스테이지 등 개별 예외가 필요해지면 여기에 추가한다. 예: { 17: { capacity: 120 } }
export const ENEMY_DIFFICULTY_OVERRIDES: Record<number, Partial<EnemyStats>> = {}

// === 3. 난이도 계산 ===
/**
 * Returns the difficulty level for a stage from the tier that contains it.
 */
export function getEnemyDifficultyLevel(
  stage: number,
  tiers: EnemyDifficultyTier[] = ENEMY_DIFFICULTY_TIERS,
): number {
  const tier = [...tiers]
    .sort((first, second) => second.fromStage - first.fromStage)
    .find((candidate) => candidate.fromStage <= stage)
  if (!tier) throw new Error(`No enemy difficulty tier covers stage ${stage}`)

  // Floor keeps every stat a whole number even with fractional growth rates.
  return Math.floor(tier.baseLevel + (stage - tier.fromStage) * tier.levelPerStage)
}

/**
 * Converts a stage into enemy AI stats, applying any per-stage override last.
 */
export function getEnemyStats(
  stage: number,
  tiers: EnemyDifficultyTier[] = ENEMY_DIFFICULTY_TIERS,
  overrides: Record<number, Partial<EnemyStats>> = ENEMY_DIFFICULTY_OVERRIDES,
): EnemyStats {
  const level = getEnemyDifficultyLevel(stage, tiers)
  return {
    startingTroops:
      BASE_STARTING_TROOPS +
      Math.floor(level / LEVELS_PER_STARTING_TROOPS_STEP) * STARTING_TROOPS_STEP,
    productionTenths: BASE_PRODUCTION_TENTHS + level * PRODUCTION_TENTHS_PER_LEVEL,
    capacity: BASE_CAPACITY + level * CAPACITY_PER_LEVEL,
    ...overrides[stage],
  }
}
