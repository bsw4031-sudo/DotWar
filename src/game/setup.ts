/**
 * @file setup.ts
 * @title 게임 시작 상태
 * @description 스테이지와 플레이어 설정으로 새 게임의 초기 상태를 만듭니다.
 */
// === 1. Import 영역 ===
import { DEFAULT_GAME_SETTINGS, TROOP_PRODUCTION_INTERVAL_MS, TURRET_ATTACK_INTERVAL_MS } from './constants'
import { getEnemyStats } from './difficulty'
import { buildTerritoryLinks, getRandomizedPositions } from './mapGenerator'
import { getStageDefinition, TERRITORY_TEMPLATES } from './stages'
import type { Faction, GameSettings, GameState } from './types'

// === 2. 초기 상태 생성 ===
/**
 * Creates a stage map with randomized, spaced positions and faction upgrades.
 */
export function createInitialGameState(
  now = Date.now(),
  settings: GameSettings = DEFAULT_GAME_SETTINGS,
  stage = 1,
  random: () => number = Math.random,
): GameState {
  const stageDefinition = getStageDefinition(stage)
  const territoryTemplates = TERRITORY_TEMPLATES.slice(0, stageDefinition.territoryCount)
  const centerTerritoryIndex = territoryTemplates.findIndex((template) => template.id === 'center')
  const turretCandidates = territoryTemplates
    .map((template, index) => ({ template, index }))
    .filter(({ template, index }) => template.faction === 'neutral' && index !== centerTerritoryIndex)
  const turretTerritoryIndices = [
    ...(centerTerritoryIndex >= 0 ? [centerTerritoryIndex] : []),
    ...turretCandidates.map(({ index }) => index),
  ].slice(0, stageDefinition.turretCount)
  const positions = getRandomizedPositions(
    stageDefinition.territoryCount,
    random,
    turretTerritoryIndices,
  )
  const {
    startingTroops: enemyStartingTroops,
    productionTenths: enemyProductionTenths,
    capacity: enemyCapacity,
  } = getEnemyStats(stageDefinition.stage)
  const territories = territoryTemplates
    .map((template, index) => {
      const isEnemy =
        template.faction === 'enemy' &&
        template.aiId !== null &&
        template.aiId <= stageDefinition.enemyCount
      const faction: Faction = isEnemy ? 'enemy' : template.faction === 'player' ? 'player' : 'neutral'
      const aiId = isEnemy ? template.aiId : null
      return {
        ...template,
        faction,
        aiId,
        ...positions[index],
        isTurret: turretTerritoryIndices.includes(index),
        troops: faction === 'player'
          ? settings.playerStartingTroops
          : faction === 'enemy'
            ? enemyStartingTroops
            : 10,
      }
    })
  const links = buildTerritoryLinks(territories)
  const productionNextAt = Object.fromEntries(
    territories
      .filter((territory) => territory.faction !== 'neutral')
      .map((territory) => [territory.id, now + TROOP_PRODUCTION_INTERVAL_MS]),
  )
  const productionRemainderTenths = Object.fromEntries(
    territories
      .filter((territory) => territory.faction !== 'neutral')
      .map((territory) => [territory.id, 0]),
  )
  const turretNextShotAt = Object.fromEntries(
    territories
      .filter((territory) => territory.isTurret)
      .map((territory) => [territory.id, now + TURRET_ATTACK_INTERVAL_MS]),
  )

  return {
    stage: stageDefinition.stage,
    territories,
    hasPlayerIssuedMove: false,
    links,
    movements: [],
    dispatches: [],
    productionNextAt,
    productionRemainderTenths,
    playerProductionTenths: settings.playerProductionTenths,
    playerCapacity: settings.playerCapacity,
    enemyStartingTroops,
    enemyProductionTenths,
    enemyCapacity,
    turretNextShotAt,
    turretShots: [],
    nextTurretShotId: 1,
    simulationAt: now,
    nextMovementId: 1,
    nextDispatchId: 1,
    nextTroopId: 1,
    result: null,
  }
}
