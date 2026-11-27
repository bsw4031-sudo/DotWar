/**
 * @file combat.ts
 * @title 전투 판정
 * @description 이동 병력 충돌, 포탑 요격, 도착 시 전투, 승패를 판정합니다.
 */
// === 1. Import 영역 ===
import { TROOP_COLLISION_RADIUS, TURRET_ATTACK_INTERVAL_MS, TURRET_RANGE } from './constants'
import { getMapDistance, getMovementUnitPositions } from './movement'
import type { GameState, Territory, TroopMovement, TroopPosition, TurretShot } from './types'

// === 2. 타입 영역 ===
interface InterceptableTroop {
  movementId: number
  unitId: number
  distance: number
  x: number
  y: number
}

// === 3. 전투 판정 ===
/**
 * Removes each colliding pair of opposing troops without clearing whole waves.
 */
export function cancelCollidingTroops(
  movements: TroopMovement[],
  territories: Territory[],
  intervalStart: number,
  intervalEnd: number,
): TroopMovement[] {
  const cancelledUnitIds = new Map<number, Set<number>>()

  for (let firstIndex = 0; firstIndex < movements.length; firstIndex += 1) {
    const first = movements[firstIndex]
    for (let secondIndex = firstIndex + 1; secondIndex < movements.length; secondIndex += 1) {
      const second = movements[secondIndex]
      if (
        first.faction === second.faction &&
        (first.faction !== 'enemy' || first.aiId === second.aiId)
      ) {
        continue
      }

      const firstSource = territories.find((territory) => territory.id === first.fromId)
      const firstTarget = territories.find((territory) => territory.id === first.toId)
      const secondSource = territories.find((territory) => territory.id === second.fromId)
      const secondTarget = territories.find((territory) => territory.id === second.toId)
      if (!firstSource || !firstTarget || !secondSource || !secondTarget) continue

      const overlapStart = Math.max(intervalStart, first.startedAt, second.startedAt)
      const overlapEnd = Math.min(intervalEnd, first.arrivesAt, second.arrivesAt)
      if (overlapEnd < overlapStart) continue

      const firstStart = getMovementUnitPositions(first, firstSource, firstTarget, overlapStart)
      const firstEnd = getMovementUnitPositions(first, firstSource, firstTarget, overlapEnd)
      const secondStart = getMovementUnitPositions(second, secondSource, secondTarget, overlapStart)
      const secondEnd = getMovementUnitPositions(second, secondSource, secondTarget, overlapEnd)
      const firstEndById = new Map(firstEnd.map((position) => [position.unitId, position]))
      const secondEndById = new Map(secondEnd.map((position) => [position.unitId, position]))

      for (const firstPosition of firstStart) {
        if (hasCancelledUnit(cancelledUnitIds, first.id, firstPosition.unitId)) continue
        const firstEndPosition = firstEndById.get(firstPosition.unitId)
        if (!firstEndPosition) continue

        for (const secondPosition of secondStart) {
          if (hasCancelledUnit(cancelledUnitIds, second.id, secondPosition.unitId)) continue
          const secondEndPosition = secondEndById.get(secondPosition.unitId)
          if (
            secondEndPosition &&
            doTroopPathsCollide(
              firstPosition,
              firstEndPosition,
              secondPosition,
              secondEndPosition,
            )
          ) {
            markUnitCancelled(cancelledUnitIds, first.id, firstPosition.unitId)
            markUnitCancelled(cancelledUnitIds, second.id, secondPosition.unitId)
            break
          }
        }
      }
    }
  }

  if (cancelledUnitIds.size === 0) return movements
  return movements.flatMap((movement) => {
    const cancelled = cancelledUnitIds.get(movement.id)
    if (!cancelled) return [movement]

    const unitIds = movement.unitIds.filter((unitId) => !cancelled.has(unitId))
    if (unitIds.length === 0) return []
    return [{ ...movement, unitIds, troops: unitIds.length }]
  })
}

/**
 * Checks whether two troop trajectories approach within one dot's collision radius.
 */
function doTroopPathsCollide(
  firstStart: TroopPosition,
  firstEnd: TroopPosition,
  secondStart: TroopPosition,
  secondEnd: TroopPosition,
): boolean {
  const relativeStartX = firstStart.x - secondStart.x
  const relativeStartY = firstStart.y - secondStart.y
  const relativeVelocityX =
    (firstEnd.x - firstStart.x) - (secondEnd.x - secondStart.x)
  const relativeVelocityY =
    (firstEnd.y - firstStart.y) - (secondEnd.y - secondStart.y)
  const velocitySquared =
    relativeVelocityX * relativeVelocityX + relativeVelocityY * relativeVelocityY
  const closestFraction = velocitySquared === 0
    ? 0
    : Math.max(
        0,
        Math.min(
          1,
          -(relativeStartX * relativeVelocityX + relativeStartY * relativeVelocityY) /
            velocitySquared,
        ),
      )
  const closestX = relativeStartX + relativeVelocityX * closestFraction
  const closestY = relativeStartY + relativeVelocityY * closestFraction
  return Math.hypot(closestX, closestY) <= TROOP_COLLISION_RADIUS
}

/**
 * Returns whether a specific troop in a movement has already collided.
 */
function hasCancelledUnit(
  cancelledUnitIds: Map<number, Set<number>>,
  movementId: number,
  unitId: number,
): boolean {
  return cancelledUnitIds.get(movementId)?.has(unitId) ?? false
}

/**
 * Records one troop consumed by a collision.
 */
function markUnitCancelled(
  cancelledUnitIds: Map<number, Set<number>>,
  movementId: number,
  unitId: number,
): void {
  const movementCancelledIds = cancelledUnitIds.get(movementId) ?? new Set<number>()
  movementCancelledIds.add(unitId)
  cancelledUnitIds.set(movementId, movementCancelledIds)
}

/**
 * Removes one hostile moving troop per ready turret when it is inside range.
 */
export function interceptTroopsWithTurrets(
  territories: Territory[],
  movements: TroopMovement[],
  initialNextShotAt: Record<string, number>,
  now: number,
  initialNextShotId: number,
): {
  movements: TroopMovement[]
  turretNextShotAt: Record<string, number>
  shots: TurretShot[]
  nextTurretShotId: number
} {
  let activeMovements = movements
  const turretNextShotAt = { ...initialNextShotAt }
  const shots: TurretShot[] = []
  let nextTurretShotId = initialNextShotId

  for (const turret of territories.filter((territory) => territory.isTurret)) {
    if ((turretNextShotAt[turret.id] ?? now + TURRET_ATTACK_INTERVAL_MS) > now) continue

    const interceptableTroops: InterceptableTroop[] = []
    for (const movement of activeMovements) {
      if (
        movement.startedAt > now ||
        movement.arrivesAt <= now ||
        !isMovementHostileToTurret(turret, movement)
      ) {
        continue
      }

      const source = territories.find((territory) => territory.id === movement.fromId)
      const target = territories.find((territory) => territory.id === movement.toId)
      if (!source || !target) continue

      for (const position of getMovementUnitPositions(movement, source, target, now)) {
        const distance = getMapDistance(turret, position)
        if (distance <= TURRET_RANGE) {
          interceptableTroops.push({
            movementId: movement.id,
            unitId: position.unitId,
            distance,
            x: position.x,
            y: position.y,
          })
        }
      }
    }

    const targetTroop = interceptableTroops.sort(
      (first, second) =>
        first.distance - second.distance ||
        first.movementId - second.movementId ||
        first.unitId - second.unitId,
    )[0]
    if (!targetTroop) continue

    shots.push({
      id: nextTurretShotId,
      turretId: turret.id,
      targetX: targetTroop.x,
      targetY: targetTroop.y,
      firedAt: now,
    })
    nextTurretShotId += 1

    activeMovements = activeMovements.flatMap((movement) => {
      if (movement.id !== targetTroop.movementId) return [movement]
      const unitIds = movement.unitIds.filter((unitId) => unitId !== targetTroop.unitId)
      return unitIds.length > 0
        ? [{ ...movement, unitIds, troops: unitIds.length }]
        : []
    })
    turretNextShotAt[turret.id] = now + TURRET_ATTACK_INTERVAL_MS
  }

  return { movements: activeMovements, turretNextShotAt, shots, nextTurretShotId }
}

/**
 * Treats all opposing owners as hostile while a turret is neutral.
 */
function isMovementHostileToTurret(
  turret: Territory,
  movement: TroopMovement,
): boolean {
  if (turret.faction === 'neutral' || turret.faction !== movement.faction) return true
  return turret.faction === 'enemy' && turret.aiId !== movement.aiId
}

/**
 * Resolves reinforcement or combat for one troop group at its destination.
 */
export function resolveArrival(territories: Territory[], movement: TroopMovement): Territory[] {
  return territories.map((territory) => {
    if (territory.id !== movement.toId) return territory
    const isSameAiFaction =
      territory.faction !== 'enemy' || territory.aiId === movement.aiId
    if (territory.faction === movement.faction && isSameAiFaction) {
      return { ...territory, troops: territory.troops + movement.troops }
    }

    const remainingTroops = territory.troops - movement.troops
    return remainingTroops > 0
      ? { ...territory, troops: remainingTroops }
      : {
          ...territory,
          faction: movement.faction,
          aiId: movement.faction === 'enemy' ? movement.aiId : null,
          troops: Math.abs(remainingTroops),
        }
  })
}

/**
 * Ends the match when the player loses all territory or enemy AIs are eliminated.
 */
export function getWinner(territories: Territory[]): GameState['result'] {
  if (!territories.some((territory) => territory.faction === 'player')) return 'enemy'
  if (!territories.some((territory) => territory.faction === 'enemy')) return 'player'
  return null
}
