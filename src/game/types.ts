/**
 * @file types.ts
 * @title 게임 타입
 * @description 영토, 병력 이동, 게임 상태 등 게임 전반에서 쓰는 타입을 정의합니다.
 */
// === 1. 타입 영역 ===
export type Faction = 'player' | 'enemy' | 'neutral'

export interface Territory {
  id: string
  name: string
  x: number
  y: number
  faction: Faction
  aiId: number | null
  isTurret: boolean
  troops: number
}

export interface TerritoryLink {
  fromId: string
  toId: string
}

export interface TroopMovement {
  id: number
  fromId: string
  toId: string
  faction: Faction
  aiId: number | null
  troops: number
  unitIds: number[]
  startedAt: number
  durationMs: number
  arrivesAt: number
}

export interface TroopPosition {
  unitId: number
  x: number
  y: number
}

export interface TurretShot {
  id: number
  turretId: string
  targetX: number
  targetY: number
  firedAt: number
}

export interface TroopDispatch {
  id: number
  fromId: string
  toId: string
  faction: 'player' | 'enemy'
  aiId: number | null
  remainingTroops: number
  nextLaunchAt: number
}

export interface GameState {
  stage: number
  territories: Territory[]
  hasPlayerIssuedMove: boolean
  links: TerritoryLink[]
  movements: TroopMovement[]
  dispatches: TroopDispatch[]
  productionNextAt: Record<string, number>
  productionRemainderTenths: Record<string, number>
  playerProductionTenths: number
  playerCapacity: number
  enemyStartingTroops: number
  enemyProductionTenths: number
  enemyCapacity: number
  turretNextShotAt: Record<string, number>
  turretShots: TurretShot[]
  nextTurretShotId: number
  simulationAt: number
  nextMovementId: number
  nextDispatchId: number
  nextTroopId: number
  result: 'player' | 'enemy' | null
}

export interface GameSettings {
  playerStartingTroops: number
  playerProductionTenths: number
  playerCapacity: number
}

export interface StageDefinition {
  stage: number
  territoryCount: number
  enemyCount: number
  turretCount: number
}

export interface EnemyMove {
  aiId: number
  fromId: string
  toId: string
  troopsToSend: number
}

export interface FactionStats {
  player: number
  enemy: number
  neutral: number
  total: number
}

export type GameAction =
  | { type: 'reset'; now: number; settings?: GameSettings; stage?: number }
  | { type: 'resume'; now: number; pausedAt: number }
  | { type: 'tick'; now: number }
  | {
      type: 'send'
      fromId: string
      toId: string
      faction: 'player' | 'enemy'
      aiId?: number
      troopsToSend: number
      now: number
    }

export interface MapPoint {
  x: number
  y: number
}
