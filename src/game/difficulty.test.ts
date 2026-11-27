/**
 * @file difficulty.test.ts
 * @title 적 난이도 테스트
 * @description 구간별 난이도 곡선과 개별 스테이지 예외가 기획 의도대로 동작하는지 확인합니다.
 */
import { describe, expect, it } from 'vitest'
import {
  ENEMY_DIFFICULTY_TIERS,
  getEnemyDifficultyLevel,
  getEnemyStats,
} from './difficulty'
import { STAGE_DEFINITIONS } from './model'

const ALL_STAGES = STAGE_DEFINITIONS.map(({ stage }) => stage)
const TIER_START_STAGES = ENEMY_DIFFICULTY_TIERS
  .map(({ fromStage }) => fromStage)
  .filter((stage) => stage > 1)

describe('enemy difficulty tiers', () => {
  it('starts the campaign at the base enemy stats', () => {
    expect(getEnemyStats(1)).toEqual({ startingTroops: 10, productionTenths: 9, capacity: 50 })
  })

  it('covers every campaign stage with whole, positive stats', () => {
    for (const stage of ALL_STAGES) {
      const stats = getEnemyStats(stage)
      for (const value of Object.values(stats)) {
        expect(Number.isInteger(value)).toBe(true)
        expect(value).toBeGreaterThan(0)
      }
    }
  })

  it('begins each tier where the stage definitions add a turret', () => {
    const turretIncreaseStages = STAGE_DEFINITIONS
      .filter((definition, index) =>
        index > 0 && definition.turretCount > STAGE_DEFINITIONS[index - 1].turretCount)
      .map(({ stage }) => stage)

    expect(TIER_START_STAGES).toEqual(turretIncreaseStages)
  })

  it('eases enemy strength when a new tier starts', () => {
    for (const stage of TIER_START_STAGES) {
      expect(getEnemyDifficultyLevel(stage)).toBeLessThan(getEnemyDifficultyLevel(stage - 1))
    }
  })

  it('never gets weaker between stages inside the same tier', () => {
    for (const stage of ALL_STAGES.slice(1)) {
      if (TIER_START_STAGES.includes(stage)) continue
      expect(getEnemyDifficultyLevel(stage)).toBeGreaterThanOrEqual(getEnemyDifficultyLevel(stage - 1))
    }
  })

  it('keeps late-game enemies within reach of an upgraded player', () => {
    for (const stage of ALL_STAGES) {
      const stats = getEnemyStats(stage)
      expect(stats.productionTenths).toBeLessThanOrEqual(55)
      expect(stats.capacity).toBeLessThanOrEqual(100)
    }
  })

  it('applies a per-stage override only to the fields it names', () => {
    const tierStats = getEnemyStats(17)
    const bossStats = getEnemyStats(17, ENEMY_DIFFICULTY_TIERS, { 17: { capacity: 120 } })

    expect(bossStats).toEqual({ ...tierStats, capacity: 120 })
    expect(getEnemyStats(16, ENEMY_DIFFICULTY_TIERS, { 17: { capacity: 120 } }))
      .toEqual(getEnemyStats(16))
  })

  it('supports fractional growth by rounding the level down', () => {
    const tiers = [{ fromStage: 1, baseLevel: 0, levelPerStage: 0.5 }]

    expect(getEnemyDifficultyLevel(1, tiers)).toBe(0)
    expect(getEnemyDifficultyLevel(2, tiers)).toBe(0)
    expect(getEnemyDifficultyLevel(3, tiers)).toBe(1)
  })
})
