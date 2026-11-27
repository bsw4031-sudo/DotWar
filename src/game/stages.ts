/**
 * @file stages.ts
 * @title 캠페인 스테이지
 * @description 스테이지별 영토, 적 AI, 포탑 수와 영토 템플릿을 정의합니다.
 */
// === 1. Import 영역 ===
import type { Faction, StageDefinition } from './types'

// === 2. 타입 및 상수 영역 ===
export interface TerritoryTemplate {
  id: string
  name: string
  faction: Faction
  aiId: number | null
  isTurret: boolean
}

/**
 * Campaign stages. Each turret tier restarts with fewer territories and grows
 * toward the 16-territory map limit; enemy AIs are capped at the four enemy templates.
 */
export const STAGE_DEFINITIONS: StageDefinition[] = [
  { stage: 1, territoryCount: 6, enemyCount: 1, turretCount: 0 },
  { stage: 2, territoryCount: 8, enemyCount: 1, turretCount: 0 },
  { stage: 3, territoryCount: 9, enemyCount: 2, turretCount: 0 },
  { stage: 4, territoryCount: 10, enemyCount: 2, turretCount: 0 },
  { stage: 5, territoryCount: 12, enemyCount: 3, turretCount: 0 },
  { stage: 6, territoryCount: 13, enemyCount: 3, turretCount: 0 },
  { stage: 7, territoryCount: 15, enemyCount: 4, turretCount: 0 },
  { stage: 8, territoryCount: 7, enemyCount: 1, turretCount: 1 },
  { stage: 9, territoryCount: 9, enemyCount: 1, turretCount: 1 },
  { stage: 10, territoryCount: 10, enemyCount: 2, turretCount: 1 },
  { stage: 11, territoryCount: 12, enemyCount: 2, turretCount: 1 },
  { stage: 12, territoryCount: 13, enemyCount: 3, turretCount: 1 },
  { stage: 13, territoryCount: 14, enemyCount: 3, turretCount: 1 },
  { stage: 14, territoryCount: 15, enemyCount: 4, turretCount: 1 },
  { stage: 15, territoryCount: 16, enemyCount: 4, turretCount: 1 },
  { stage: 16, territoryCount: 16, enemyCount: 4, turretCount: 1 },
  { stage: 17, territoryCount: 16, enemyCount: 4, turretCount: 1 },
  { stage: 18, territoryCount: 10, enemyCount: 1, turretCount: 2 },
  { stage: 19, territoryCount: 11, enemyCount: 1, turretCount: 2 },
  { stage: 20, territoryCount: 12, enemyCount: 2, turretCount: 2 },
  { stage: 21, territoryCount: 13, enemyCount: 2, turretCount: 2 },
  { stage: 22, territoryCount: 14, enemyCount: 3, turretCount: 2 },
  { stage: 23, territoryCount: 15, enemyCount: 3, turretCount: 2 },
  { stage: 24, territoryCount: 16, enemyCount: 4, turretCount: 2 },
  { stage: 25, territoryCount: 16, enemyCount: 4, turretCount: 2 },
  { stage: 26, territoryCount: 16, enemyCount: 4, turretCount: 2 },
  { stage: 27, territoryCount: 16, enemyCount: 4, turretCount: 2 },
  { stage: 28, territoryCount: 11, enemyCount: 1, turretCount: 3 },
  { stage: 29, territoryCount: 12, enemyCount: 1, turretCount: 3 },
  { stage: 30, territoryCount: 13, enemyCount: 2, turretCount: 3 },
  { stage: 31, territoryCount: 14, enemyCount: 2, turretCount: 3 },
  { stage: 32, territoryCount: 15, enemyCount: 3, turretCount: 3 },
  { stage: 33, territoryCount: 16, enemyCount: 3, turretCount: 3 },
  { stage: 34, territoryCount: 16, enemyCount: 4, turretCount: 3 },
  { stage: 35, territoryCount: 16, enemyCount: 4, turretCount: 3 },
  { stage: 36, territoryCount: 16, enemyCount: 4, turretCount: 3 },
  { stage: 37, territoryCount: 16, enemyCount: 4, turretCount: 3 },
  { stage: 38, territoryCount: 12, enemyCount: 1, turretCount: 4 },
  { stage: 39, territoryCount: 13, enemyCount: 1, turretCount: 4 },
  { stage: 40, territoryCount: 14, enemyCount: 2, turretCount: 4 },
  { stage: 41, territoryCount: 15, enemyCount: 2, turretCount: 4 },
  { stage: 42, territoryCount: 16, enemyCount: 3, turretCount: 4 },
  { stage: 43, territoryCount: 16, enemyCount: 3, turretCount: 4 },
  { stage: 44, territoryCount: 16, enemyCount: 4, turretCount: 4 },
  { stage: 45, territoryCount: 16, enemyCount: 4, turretCount: 4 },
  { stage: 46, territoryCount: 16, enemyCount: 4, turretCount: 4 },
  { stage: 47, territoryCount: 16, enemyCount: 4, turretCount: 4 },
  { stage: 48, territoryCount: 13, enemyCount: 1, turretCount: 5 },
  { stage: 49, territoryCount: 14, enemyCount: 1, turretCount: 5 },
  { stage: 50, territoryCount: 16, enemyCount: 2, turretCount: 5 },
]

export const TERRITORY_TEMPLATES: TerritoryTemplate[] = [
  { id: 'home', name: '본진', faction: 'player', aiId: null, isTurret: false },
  { id: 'enemy-1', name: '전초 1', faction: 'enemy', aiId: 1, isTurret: false },
  { id: 'west', name: '서부', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'east', name: '동부', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'center', name: '중앙', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'southwest', name: '남서', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'southeast', name: '남동', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'north', name: '북부', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'enemy-2', name: '전초 2', faction: 'enemy', aiId: 2, isTurret: false },
  { id: 'northwest', name: '고원', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'south', name: '남부', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'enemy-3', name: '전초 3', faction: 'enemy', aiId: 3, isTurret: false },
  { id: 'enemy-4', name: '전초 4', faction: 'enemy', aiId: 4, isTurret: false },
  { id: 'outpost-west', name: '서초소', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'outpost-east', name: '동초소', faction: 'neutral', aiId: null, isTurret: false },
  { id: 'outpost-north', name: '북초소', faction: 'neutral', aiId: null, isTurret: false },
]

// === 3. 스테이지 조회 ===
/**
 * Returns a supported stage definition, clamping values to the campaign.
 */
export function getStageDefinition(stage: number): StageDefinition {
  const stageNumber = Math.max(1, Math.min(STAGE_DEFINITIONS.length, Math.floor(stage)))
  return STAGE_DEFINITIONS[stageNumber - 1]
}
