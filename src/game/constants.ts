/**
 * @file constants.ts
 * @title 게임 상수
 * @description 병력 이동, 생산, 포탑 등 게임 규칙의 고정 수치를 정의합니다.
 */
// === 1. Import 영역 ===
import type { Faction, GameSettings } from './types'

// === 2. 상수 영역 ===
export const TROOPS_PER_WAVE = 5
export const TROOP_WAVE_INTERVAL_MS = 250
export const DEFAULT_TROOP_CAPACITY = 50
export const TROOP_PRODUCTION_INTERVAL_MS = 1000
export const PRODUCTION_TENTHS_PER_TROOP = 10
export const DEFAULT_PRODUCTION_TENTHS = 10
export const MOVEMENT_STARTUP_MS = 700
export const MIN_TERRITORY_TRAVEL_TIME_MS = 1500
export const MIN_TERRITORY_DISTANCE = 20
export const TURRET_ATTACK_INTERVAL_MS = 500
export const TURRET_RANGE = 20
export const MOVEMENT_MS_PER_DISTANCE =
  (MIN_TERRITORY_TRAVEL_TIME_MS - MOVEMENT_STARTUP_MS) / MIN_TERRITORY_DISTANCE
export const TROOP_COLLISION_RADIUS = 1.5
export const TROOP_DOT_SPACING = 1.5

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  playerStartingTroops: 10,
  playerProductionTenths: DEFAULT_PRODUCTION_TENTHS,
  playerCapacity: DEFAULT_TROOP_CAPACITY,
}

export const FACTION_LABELS: Record<Faction, string> = {
  player: '아군',
  enemy: '적군',
  neutral: '중립',
}
