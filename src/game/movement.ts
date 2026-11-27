/**
 * @file movement.ts
 * @title 병력 이동 계산
 * @description 맵 거리, 이동 시간, 이동 중인 병력의 위치를 계산합니다.
 */
// === 1. Import 영역 ===
import { MOVEMENT_MS_PER_DISTANCE, MOVEMENT_STARTUP_MS, TROOP_DOT_SPACING } from './constants'
import type { MapPoint, Territory, TroopMovement, TroopPosition } from './types'

// === 2. 이동 계산 ===
/**
 * Measures distance in the map's normalized coordinates.
 */
export function getMapDistance(first: MapPoint, second: MapPoint): number {
  return Math.hypot(first.x - second.x, first.y - second.y)
}

/**
 * Calculates movement time using the same distance rule as dispatched troops.
 */
export function getMovementDurationMs(source: Territory, target: Territory): number {
  const distance = Math.hypot(source.x - target.x, source.y - target.y)
  return MOVEMENT_STARTUP_MS + distance * MOVEMENT_MS_PER_DISTANCE
}

/**
 * Returns the on-map position of every troop in a moving wave.
 */
export function getMovementUnitPositions(
  movement: TroopMovement,
  source: Territory,
  target: Territory,
  now: number,
): TroopPosition[] {
  const progress = Math.max(0, Math.min(1, (now - movement.startedAt) / movement.durationMs))
  const deltaX = target.x - source.x
  const deltaY = target.y - source.y
  const distance = Math.hypot(deltaX, deltaY) || 1

  return movement.unitIds.map((unitId, index) => {
    const offset = index - (movement.unitIds.length - 1) / 2
    return {
      unitId,
      x: source.x + deltaX * progress - (deltaY / distance) * offset * TROOP_DOT_SPACING,
      y: source.y + deltaY * progress + (deltaX / distance) * offset * TROOP_DOT_SPACING,
    }
  })
}

/**
 * Creates an in-flight wave with a distance-based travel time.
 */
export function createMovement(
  id: number,
  fromId: string,
  toId: string,
  faction: 'player' | 'enemy',
  aiId: number | null,
  troops: number,
  source: Territory,
  target: Territory,
  firstTroopId: number,
  startedAt: number,
): TroopMovement {
  const durationMs = getMovementDurationMs(source, target)
  return {
    id,
    fromId,
    toId,
    faction,
    aiId,
    troops,
    unitIds: Array.from({ length: troops }, (_, index) => firstTroopId + index),
    startedAt,
    durationMs,
    arrivesAt: startedAt + durationMs,
  }
}
