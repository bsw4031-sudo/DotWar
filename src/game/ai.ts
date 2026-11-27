/**
 * @file ai.ts
 * @title 적 AI
 * @description 적 AI가 공격할 출발지와 목표를 고르고, 도착 시점의 수비 병력을 예측합니다.
 */
// === 1. Import 영역 ===
import {
  PRODUCTION_TENTHS_PER_TROOP,
  TROOP_PRODUCTION_INTERVAL_MS,
  TROOP_WAVE_INTERVAL_MS,
  TROOPS_PER_WAVE,
} from './constants'
import { getMovementDurationMs } from './movement'
import type { EnemyMove, GameState, Territory } from './types'

// === 2. AI 판단 ===
/**
 * Chooses one move per active enemy AI, including forced attacks at capacity.
 */
export function getEnemyMoves(state: GameState, now = state.simulationAt): EnemyMove[] {
  const enemyAiIds = Array.from(new Set(
    state.territories
      .filter((territory) => territory.faction === 'enemy' && territory.aiId !== null)
      .map((territory) => territory.aiId)
      .filter((aiId): aiId is number => aiId !== null),
  )).sort((first, second) => first - second)
  const territoriesById = new Map(
    state.territories.map((territory) => [territory.id, territory]),
  )

  return enemyAiIds.flatMap((aiId) => {
    const regularCandidates: Array<EnemyMove & {
      targetTroops: number
      distance: number
      sourceTroops: number
    }> = []
    const fullCapacityCandidates: Array<EnemyMove & {
      distance: number
      sourceTroops: number
    }> = []
    const sources = state.territories.filter(
      (territory) => territory.faction === 'enemy' &&
        territory.aiId === aiId &&
        territory.troops > 0 &&
        !state.dispatches.some((dispatch) => dispatch.fromId === territory.id),
    )

    for (const source of sources) {
      const neighborIds = state.links.flatMap((link) =>
        link.fromId === source.id
          ? [link.toId]
          : link.toId === source.id
            ? [link.fromId]
            : [],
      )

      for (const targetId of new Set(neighborIds)) {
        const target = territoriesById.get(targetId)
        if (
          !target ||
          (target.faction === 'enemy' && target.aiId === aiId)
        ) {
          continue
        }

        const durationMs = getMovementDurationMs(source, target)
        const move = {
          aiId,
          fromId: source.id,
          toId: target.id,
          troopsToSend: source.troops,
          distance: durationMs,
          sourceTroops: source.troops,
        }
        if (source.troops >= state.enemyCapacity && target.faction !== 'neutral') {
          fullCapacityCandidates.push(move)
        }

        const targetTroops = getTargetTroopsAtArrival(
          state,
          target,
          now,
          now + durationMs,
        )
        if (source.troops > targetTroops) {
          regularCandidates.push({ ...move, targetTroops })
        }
      }
    }

    const forcedMove = fullCapacityCandidates.sort(
      (first, second) => first.distance - second.distance ||
        second.sourceTroops - first.sourceTroops,
    )[0]
    const regularMove = regularCandidates.sort(
      (first, second) => first.targetTroops - second.targetTroops ||
        first.distance - second.distance ||
        second.sourceTroops - first.sourceTroops,
    )[0]
    const selectedMove = forcedMove ?? regularMove
    return selectedMove
      ? [{
          aiId,
          fromId: selectedMove.fromId,
          toId: selectedMove.toId,
          troopsToSend: selectedMove.troopsToSend,
        }]
      : []
  })
}

/**
 * Predicts a territory's defenders after production during an incoming march.
 */
function getTargetTroopsAtArrival(
  state: GameState,
  target: Territory,
  now: number,
  arrivalAt: number,
): number {
  if (target.faction === 'neutral') return target.troops

  const activeDispatch = state.dispatches.find(
    (dispatch) => dispatch.fromId === target.id,
  )
  let nextProductionAt = state.productionNextAt[target.id] ?? now + TROOP_PRODUCTION_INTERVAL_MS

  if (activeDispatch) {
    const remainingTroops = Math.min(activeDispatch.remainingTroops, target.troops)
    const remainingWaves = Math.ceil(remainingTroops / TROOPS_PER_WAVE)
    const lastLaunchAt = remainingWaves > 0
      ? activeDispatch.nextLaunchAt + (remainingWaves - 1) * TROOP_WAVE_INTERVAL_MS
      : now
    nextProductionAt = lastLaunchAt + TROOP_PRODUCTION_INTERVAL_MS
  }

  if (nextProductionAt >= arrivalAt) return target.troops

  // Arrival is resolved before production on the same simulation tick.
  const productionCount = Math.ceil(
    (arrivalAt - nextProductionAt) / TROOP_PRODUCTION_INTERVAL_MS,
  )
  const productionRemainderTenths = state.productionRemainderTenths[target.id] ?? 0
  const productionRateTenths = target.faction === 'player'
    ? state.playerProductionTenths
    : state.enemyProductionTenths
  const productionUnits = Math.floor(
    (productionRemainderTenths + productionRateTenths * productionCount) /
      PRODUCTION_TENTHS_PER_TROOP,
  )
  const capacity = target.faction === 'player'
    ? state.playerCapacity
    : state.enemyCapacity
  return Math.min(capacity, target.troops + productionUnits)
}
