/**
 * @file devStage.test.ts
 * @title 개발자용 스테이지 이동 테스트
 * @description 비밀번호 확인과 적과 같은 플레이어 능력치 계산을 검사합니다.
 */
// === 1. Import 영역 ===
import { describe, expect, it } from 'vitest'
import { getEnemyStats } from './difficulty'
import { getEnemyMatchedSettings, isDevStagePasswordValid } from './devStage'
import { createInitialGameState } from './model'

// === 2. 테스트 ===
describe('developer stage select', () => {
  it('accepts only the developer password', () => {
    expect(isDevStagePasswordValid('4321')).toBe(true)
    expect(isDevStagePasswordValid(' 4321 ')).toBe(true)
    expect(isDevStagePasswordValid('1234')).toBe(false)
    expect(isDevStagePasswordValid('')).toBe(false)
  })

  it.each([1, 8, 25, 50])('gives the player the stage %i enemy stats', (stage) => {
    const enemyStats = getEnemyStats(stage)
    expect(getEnemyMatchedSettings(stage)).toEqual({
      playerStartingTroops: enemyStats.startingTroops,
      playerProductionTenths: enemyStats.productionTenths,
      playerCapacity: enemyStats.capacity,
    })
  })

  it('starts a match where player and enemy stats are equal', () => {
    const state = createInitialGameState(0, getEnemyMatchedSettings(30), 30, () => 0.37)
    const player = state.territories.find((territory) => territory.faction === 'player')
    expect(player?.troops).toBe(state.enemyStartingTroops)
    expect(state.playerProductionTenths).toBe(state.enemyProductionTenths)
    expect(state.playerCapacity).toBe(state.enemyCapacity)
  })
})
