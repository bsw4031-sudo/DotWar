/**
 * @file model.ts
 * @title 게임 로직 진입점
 * @description 분리된 게임 로직 모듈을 한곳에서 다시 내보내 기존 import 경로를 유지합니다.
 */
// === 1. 다시 내보내기 영역 ===
export * from './types'
export * from './constants'
export * from './stages'
export * from './movement'
export * from './ai'
export * from './setup'
export * from './simulation'
