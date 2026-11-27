/**
 * @file devStage.ts
 * @title 개발자용 스테이지 이동
 * @description 개발자용 스테이지 선택의 비밀번호 확인과 적과 같은 플레이어 능력치를 계산합니다.
 */
// === 1. Import 영역 ===
import { getEnemyStats } from './difficulty'
import type { GameSettings } from './types'

// === 2. 상수 영역 ===
/**
 * Front-end only gate that keeps players from opening the tool by accident.
 * It ships in the bundle, so it is not a security measure.
 */
export const DEV_STAGE_PASSWORD = '4321'

// === 3. 개발자용 스테이지 로직 ===
/**
 * Checks the password typed into the developer stage-select popup.
 */
export function isDevStagePasswordValid(input: string): boolean {
  return input.trim() === DEV_STAGE_PASSWORD
}

/**
 * Builds match settings that give the player the same stats as the stage's
 * enemy AI, so a skipped-to stage is playable without the matching upgrades.
 */
export function getEnemyMatchedSettings(stage: number): GameSettings {
  const enemyStats = getEnemyStats(stage)
  return {
    playerStartingTroops: enemyStats.startingTroops,
    playerProductionTenths: enemyStats.productionTenths,
    playerCapacity: enemyStats.capacity,
  }
}
