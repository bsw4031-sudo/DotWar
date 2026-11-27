/**
 * @file mapGenerator.ts
 * @title 맵 생성
 * @description 영토를 간격을 지켜 무작위로 배치하고 인접 영토를 연결합니다.
 */
// === 1. Import 영역 ===
import { MIN_TERRITORY_DISTANCE } from './constants'
import { getMapDistance } from './movement'
import type { MapPoint, Territory, TerritoryLink } from './types'

// === 2. 상수 영역 ===
const MAP_POSITION_SLOTS: MapPoint[] = [
  { x: 14, y: 10 }, { x: 38, y: 10 }, { x: 62, y: 10 }, { x: 86, y: 10 },
  { x: 14, y: 36 }, { x: 38, y: 36 }, { x: 62, y: 36 }, { x: 86, y: 36 },
  { x: 14, y: 64 }, { x: 38, y: 64 }, { x: 62, y: 64 }, { x: 86, y: 64 },
  { x: 14, y: 90 }, { x: 38, y: 90 }, { x: 62, y: 90 }, { x: 86, y: 90 },
]

// === 3. 맵 생성 ===
/**
 * Places territories with randomized offsets while preserving minimum travel distance.
 */
export function getRandomizedPositions(
  count: number,
  random: () => number,
  turretIndices: number[],
): MapPoint[] {
  for (let layoutAttempt = 0; layoutAttempt < 8; layoutAttempt += 1) {
    const availablePositions = [...MAP_POSITION_SLOTS]
    for (let index = availablePositions.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1))
      ;[availablePositions[index], availablePositions[swapIndex]] =
        [availablePositions[swapIndex], availablePositions[index]]
    }

    const positions: Array<MapPoint | undefined> = new Array(count)
    const placedPositions: MapPoint[] = []
    let hasValidLayout = true

    // Place every turret in the central horizontal band before regular territories.
    for (const territoryIndex of turretIndices) {
      let foundTurretPosition = false
      for (let positionAttempt = 0; positionAttempt < 600; positionAttempt += 1) {
        const candidate = {
          x: 35 + random() * 30,
          y: 8 + random() * 84,
        }
        if (placedPositions.every((position) =>
          Math.hypot(candidate.x - position.x, candidate.y - position.y) >= MIN_TERRITORY_DISTANCE,
        )) {
          positions[territoryIndex] = candidate
          placedPositions.push(candidate)
          foundTurretPosition = true
          break
        }
      }
      if (!foundTurretPosition) {
        hasValidLayout = false
        break
      }
    }
    if (!hasValidLayout) continue

    const regularTerritoryIndices = Array.from({ length: count }, (_, index) => index)
      .filter((index) => !turretIndices.includes(index))
    for (const [positionIndex, slot] of availablePositions
      .slice(0, regularTerritoryIndices.length)
      .entries()) {
      let foundPosition = false
      for (let positionAttempt = 0; positionAttempt < 300; positionAttempt += 1) {
        const candidate = {
          x: Math.max(12, Math.min(88, slot.x + (random() - 0.5) * 18)),
          y: Math.max(8, Math.min(92, slot.y + (random() - 0.5) * 16)),
        }
        if (placedPositions.every((position) =>
          Math.hypot(candidate.x - position.x, candidate.y - position.y) >= MIN_TERRITORY_DISTANCE,
        )) {
          positions[regularTerritoryIndices[positionIndex]] = candidate
          placedPositions.push(candidate)
          foundPosition = true
          break
        }
      }

      if (!foundPosition) {
        hasValidLayout = false
        break
      }
    }

    if (hasValidLayout) return positions as MapPoint[]
  }

  const centralSlots = MAP_POSITION_SLOTS.filter((slot) => slot.x >= 35 && slot.x <= 65)
  const regularSlots = MAP_POSITION_SLOTS.filter((slot) => slot.x < 35 || slot.x > 65)
  const fallback: Array<MapPoint | undefined> = new Array(count)
  const reservedTurretSlots = centralSlots.slice(0, turretIndices.length)
  turretIndices.forEach((territoryIndex, index) => {
    fallback[territoryIndex] = reservedTurretSlots[index]
  })
  const remainingSlots = [
    ...regularSlots,
    ...centralSlots.slice(turretIndices.length),
  ].slice(0, count - turretIndices.length)
  const regularTerritoryIndices = Array.from({ length: count }, (_, index) => index)
    .filter((index) => !turretIndices.includes(index))
  regularTerritoryIndices.forEach((territoryIndex, index) => {
    fallback[territoryIndex] = remainingSlots[index]
  })
  return fallback as MapPoint[]
}

/**
 * Connects nearby territories and adds links as needed to keep the map connected.
 */
export function buildTerritoryLinks(territories: Territory[]): TerritoryLink[] {
  const links: TerritoryLink[] = []
  const linkKeys = new Set<string>()
  const addLink = (from: Territory, to: Territory) => {
    const key = [from.id, to.id].sort().join(':')
    if (linkKeys.has(key)) return
    linkKeys.add(key)
    links.push({ fromId: from.id, toId: to.id })
  }

  for (const territory of territories) {
    const nearestTerritories = territories
      .filter((candidate) => candidate.id !== territory.id)
      .sort((first, second) =>
        getMapDistance(territory, first) - getMapDistance(territory, second),
      )
      .slice(0, 2)
    for (const nearest of nearestTerritories) addLink(territory, nearest)
  }

  const connected = new Set([territories[0]?.id])
  while (connected.size < territories.length) {
    let shortestLink: { from: Territory; to: Territory; distance: number } | null = null
    for (const from of territories.filter((territory) => connected.has(territory.id))) {
      for (const to of territories.filter((territory) => !connected.has(territory.id))) {
        const distance = getMapDistance(from, to)
        if (!shortestLink || distance < shortestLink.distance) {
          shortestLink = { from, to, distance }
        }
      }
    }
    if (!shortestLink) break
    addLink(shortestLink.from, shortestLink.to)
    connected.add(shortestLink.to.id)
  }

  return links
}
