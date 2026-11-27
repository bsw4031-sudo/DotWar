/**
 * @file simulation.ts
 * @title 게임 진행
 * @description 게임 상태를 시간에 따라 진행시키는 리듀서로 출정, 생산, 재개를 처리합니다.
 */
// === 1. Import 영역 ===
import { cancelCollidingTroops, getWinner, interceptTroopsWithTurrets, resolveArrival } from './combat'
import {
  PRODUCTION_TENTHS_PER_TROOP,
  TROOP_PRODUCTION_INTERVAL_MS,
  TROOP_WAVE_INTERVAL_MS,
  TROOPS_PER_WAVE,
} from './constants'
import { createMovement } from './movement'
import { createInitialGameState } from './setup'
import type { FactionStats, GameAction, GameState, Territory, TroopDispatch, TroopMovement } from './types'

// === 2. 게임 진행 ===
/**
 * Applies troop production, wave dispatches, arrivals, and victory checks immutably.
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  if (action.type === 'reset') {
    return createInitialGameState(action.now, action.settings, action.stage)
  }
  if (action.type === 'resume') return resumeGame(state, action.now, action.pausedAt)
  if (state.result) return state
  if (action.type === 'send') return startDispatch(state, action)

  return advanceGame(state, action.now)
}

/**
 * Shifts scheduled game events forward so elapsed menu time does not advance play.
 */
function resumeGame(state: GameState, now: number, pausedAt: number): GameState {
  const pauseDuration = Math.max(0, now - pausedAt)
  if (pauseDuration === 0) return state

  return {
    ...state,
    productionNextAt: Object.fromEntries(
      Object.entries(state.productionNextAt)
        .map(([territoryId, nextAt]) => [territoryId, nextAt + pauseDuration]),
    ),
    dispatches: state.dispatches.map((dispatch) => ({
      ...dispatch,
      nextLaunchAt: dispatch.nextLaunchAt + pauseDuration,
    })),
    movements: state.movements.map((movement) => ({
      ...movement,
      startedAt: movement.startedAt + pauseDuration,
      arrivesAt: movement.arrivesAt + pauseDuration,
    })),
    turretNextShotAt: Object.fromEntries(
      Object.entries(state.turretNextShotAt)
        .map(([territoryId, nextAt]) => [territoryId, nextAt + pauseDuration]),
    ),
    simulationAt: state.simulationAt + pauseDuration,
  }
}

/**
 * Advances dispatches, resolves moving troop collisions, and produces troops.
 */
function advanceGame(state: GameState, now: number): GameState {
  const hasMovements = state.movements.length > 0 || state.dispatches.length > 0
  const hasDueWaves = state.dispatches.some((dispatch) => dispatch.nextLaunchAt <= now)
  const hasDueProduction = state.territories.some(
    (territory) =>
      territory.faction !== 'neutral' &&
      state.productionNextAt[territory.id] <= now &&
      !state.dispatches.some((dispatch) => dispatch.fromId === territory.id),
  )
  if (!hasMovements && !hasDueWaves && !hasDueProduction) return state

  let territories = state.territories
  let dispatches = [...state.dispatches]
  let movements = [...state.movements]
  let productionNextAt = { ...state.productionNextAt }
  let productionRemainderTenths = { ...state.productionRemainderTenths }
  let turretNextShotAt = { ...state.turretNextShotAt }
  let nextMovementId = state.nextMovementId
  let nextTroopId = state.nextTroopId

  const pendingDispatches: TroopDispatch[] = []
  for (const dispatch of dispatches) {
    const source = territories.find((territory) => territory.id === dispatch.fromId)
    const target = territories.find((territory) => territory.id === dispatch.toId)
    if (
      !source ||
      !target ||
      source.faction !== dispatch.faction ||
      (source.faction === 'enemy' && source.aiId !== dispatch.aiId)
    ) {
      if (source) productionNextAt[source.id] = now + TROOP_PRODUCTION_INTERVAL_MS
      continue
    }

    let remainingTroops = Math.min(dispatch.remainingTroops, source.troops)
    let sourceTroops = source.troops
    let nextLaunchAt = dispatch.nextLaunchAt
    let lastLaunchAt: number | null = null

    while (remainingTroops > 0 && nextLaunchAt <= now) {
      const waveTroops = Math.min(TROOPS_PER_WAVE, remainingTroops, sourceTroops)
      if (waveTroops === 0) break

      sourceTroops -= waveTroops
      remainingTroops -= waveTroops
      territories = territories.map((territory) =>
        territory.id === source.id ? { ...territory, troops: sourceTroops } : territory,
      )
      movements.push(createMovement(
        nextMovementId,
        dispatch.fromId,
        dispatch.toId,
        dispatch.faction,
        dispatch.aiId,
        waveTroops,
        source,
        target,
        nextTroopId,
        nextLaunchAt,
      ))
      nextMovementId += 1
      nextTroopId += waveTroops
      lastLaunchAt = nextLaunchAt
      nextLaunchAt += TROOP_WAVE_INTERVAL_MS
    }

    if (remainingTroops > 0 && sourceTroops > 0) {
      pendingDispatches.push({ ...dispatch, remainingTroops, nextLaunchAt })
    } else {
      productionNextAt[source.id] = Math.max(
        productionNextAt[source.id] ?? 0,
        (lastLaunchAt ?? now) + TROOP_PRODUCTION_INTERVAL_MS,
      )
    }
  }
  dispatches = pendingDispatches

  movements = cancelCollidingTroops(movements, territories, state.simulationAt, now)

  const inFlightMovements: TroopMovement[] = []
  movements.sort((first, second) => first.arrivesAt - second.arrivesAt)
  for (const movement of movements) {
    if (movement.arrivesAt > now) {
      inFlightMovements.push(movement)
      continue
    }

    const previousTerritory = territories.find((territory) => territory.id === movement.toId)
    territories = resolveArrival(territories, movement)
    const updatedTerritory = territories.find((territory) => territory.id === movement.toId)
    if (!previousTerritory || !updatedTerritory) continue

    const hasOwnershipChanged =
      previousTerritory.faction !== updatedTerritory.faction ||
      (previousTerritory.faction === 'enemy' &&
        previousTerritory.aiId !== updatedTerritory.aiId)
    if (hasOwnershipChanged) {
      dispatches = dispatches.filter((dispatch) => dispatch.fromId !== updatedTerritory.id)
      productionNextAt[updatedTerritory.id] = now + TROOP_PRODUCTION_INTERVAL_MS
      productionRemainderTenths[updatedTerritory.id] = 0
    } else if (updatedTerritory.troops < previousTerritory.troops) {
      const activeDispatches = dispatches.filter(
        (dispatch) => dispatch.fromId === updatedTerritory.id,
      )
      if (activeDispatches.length > 0) {
        dispatches = reallocateDispatches(
          dispatches,
          updatedTerritory.id,
          updatedTerritory.troops,
        )
        if (!dispatches.some((dispatch) => dispatch.fromId === updatedTerritory.id)) {
          productionNextAt[updatedTerritory.id] = now + TROOP_PRODUCTION_INTERVAL_MS
        }
      }
    }
  }
  movements = inFlightMovements
  const turretAttack = interceptTroopsWithTurrets(
    territories,
    movements,
    turretNextShotAt,
    now,
    state.nextTurretShotId,
  )
  movements = turretAttack.movements
  turretNextShotAt = turretAttack.turretNextShotAt

  const dispatchingTerritoryIds = new Set(dispatches.map((dispatch) => dispatch.fromId))
  territories = territories.map((territory) => {
    const nextProductionAt = productionNextAt[territory.id]
    if (
      territory.faction === 'neutral' ||
      territory.isTurret ||
      dispatchingTerritoryIds.has(territory.id) ||
      nextProductionAt === undefined ||
      nextProductionAt > now
    ) {
      return territory
    }

    const productionCount =
      Math.floor((now - nextProductionAt) / TROOP_PRODUCTION_INTERVAL_MS) + 1
    productionNextAt[territory.id] =
      nextProductionAt + productionCount * TROOP_PRODUCTION_INTERVAL_MS
    const capacity = territory.faction === 'player'
      ? state.playerCapacity
      : state.enemyCapacity
    if (territory.troops >= capacity) {
      productionRemainderTenths[territory.id] = 0
      return territory
    }

    const productionRateTenths = territory.faction === 'player'
      ? state.playerProductionTenths
      : state.enemyProductionTenths
    // Keep fractional production as tenths so troops remain whole units.
    const producedTenths =
      (productionRemainderTenths[territory.id] ?? 0) +
      productionRateTenths * productionCount
    const producedTroops = Math.min(
      capacity - territory.troops,
      Math.floor(producedTenths / PRODUCTION_TENTHS_PER_TROOP),
    )
    productionRemainderTenths[territory.id] =
      territory.troops + producedTroops >= capacity
        ? 0
        : producedTenths % PRODUCTION_TENTHS_PER_TROOP
    return producedTroops > 0
      ? { ...territory, troops: territory.troops + producedTroops }
      : territory
  })

  const result = getWinner(territories)
  return {
    ...state,
    territories,
    movements: result ? [] : movements,
    dispatches: result ? [] : dispatches,
    productionNextAt,
    productionRemainderTenths,
    turretNextShotAt,
    turretShots: [
      ...state.turretShots.filter((shot) => now - shot.firedAt < 420),
      ...turretAttack.shots,
    ],
    nextTurretShotId: turretAttack.nextTurretShotId,
    simulationAt: now,
    nextMovementId,
    nextTroopId,
    result,
  }
}

/**
 * Immediately launches the first wave and queues the remaining troops.
 */
function startDispatch(
  state: GameState,
  action: Extract<GameAction, { type: 'send' }>,
): GameState {
  const source = state.territories.find((territory) => territory.id === action.fromId)
  const target = state.territories.find((territory) => territory.id === action.toId)
  const aiId = action.faction === 'enemy' ? action.aiId ?? source?.aiId ?? null : null
  if (
    !source ||
    !target ||
    source.id === target.id ||
    source.faction !== action.faction ||
    (source.faction === 'enemy' && source.aiId !== aiId) ||
    !Number.isInteger(action.troopsToSend) ||
    action.troopsToSend < 1 ||
    source.troops < action.troopsToSend
  ) {
    return state
  }

  const newDispatch: TroopDispatch = {
    id: state.nextDispatchId,
    fromId: source.id,
    toId: target.id,
    faction: action.faction,
    aiId,
    remainingTroops: action.troopsToSend,
    nextLaunchAt: action.now + TROOP_WAVE_INTERVAL_MS,
  }
  const reallocatedDispatches = reallocateDispatches(
    [...state.dispatches, newDispatch],
    source.id,
    action.troopsToSend,
    newDispatch.id,
  ).map((dispatch) =>
    dispatch.fromId === source.id
      ? { ...dispatch, nextLaunchAt: newDispatch.nextLaunchAt }
      : dispatch,
  )
  const allocatedNewDispatch = reallocatedDispatches.find(
    (dispatch) => dispatch.id === newDispatch.id,
  )
  if (!allocatedNewDispatch) return state

  return {
    ...state,
    hasPlayerIssuedMove: state.hasPlayerIssuedMove || action.faction === 'player',
    dispatches: reallocatedDispatches,
    simulationAt: action.now,
    nextDispatchId: state.nextDispatchId + 1,
  }
}

/**
 * Splits a source's remaining troops evenly across its active dispatches.
 */
function reallocateDispatches(
  dispatches: TroopDispatch[],
  sourceId: string,
  totalTroops: number,
  priorityDispatchId?: number,
): TroopDispatch[] {
  const sourceDispatches = dispatches.filter((dispatch) => dispatch.fromId === sourceId)
  if (sourceDispatches.length === 0) return dispatches

  const baseTroops = Math.floor(totalTroops / sourceDispatches.length)
  const remainder = totalTroops % sourceDispatches.length
  const priorityIndex = sourceDispatches.findIndex(
    (dispatch) => dispatch.id === priorityDispatchId,
  )
  const troopAllocations = new Map<number, number>(
    sourceDispatches.map((dispatch) => [dispatch.id, baseTroops]),
  )
  for (let index = 0; index < remainder; index += 1) {
    const allocationIndex = (Math.max(0, priorityIndex) + index) % sourceDispatches.length
    const dispatchId = sourceDispatches[allocationIndex].id
    troopAllocations.set(dispatchId, (troopAllocations.get(dispatchId) ?? 0) + 1)
  }

  return dispatches.flatMap((dispatch) => {
    if (dispatch.fromId !== sourceId) return [dispatch]
    const remainingTroops = troopAllocations.get(dispatch.id) ?? 0
    return remainingTroops > 0
      ? [{ ...dispatch, remainingTroops }]
      : []
  })
}

/**
 * Counts territories controlled by each faction.
 */
export function getFactionStats(territories: Territory[]): FactionStats {
  const counts = { player: 0, enemy: 0, neutral: 0, total: territories.length }

  for (const territory of territories) {
    counts[territory.faction] += 1
  }

  return counts
}
