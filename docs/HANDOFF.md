# 작업 인계 기록

AI 도구(Claude Code, Copilot, Codex)를 바꿔가며 작업할 때 상태를 넘겨주는 파일이다.
작업을 마칠 때마다 갱신하고, 끝난 항목은 "최근 작업 기록"으로 옮긴다. 규칙은 `AGENTS.md` 5장을 따른다.

## 진행 중인 작업

| 작업 | 담당 도구 | 브랜치 | 상태 |
|---|---|---|---|
| (없음) | | | |

## 결정 필요

사용자가 답해야 진행할 수 있는 항목이다. 결정되면 결과를 적고 "최근 작업 기록"으로 옮긴다.

1. **보스 스테이지 등 개별 난이도 예외**: 구조(`ENEMY_DIFFICULTY_OVERRIDES`)만 있고 비어 있다. 필요해지면 채운다.
2. **주둔군 업그레이드 증가량**: 코드(`GARRISON_PER_UPGRADE_LEVEL`)는 레벨당 +1, 업그레이드 화면 문구와 테스트는 +2.
3. **16개를 넘는 스테이지 영토 수**: `STAGE_DEFINITIONS`에는 영토가 최대 34개, 적 AI가 최대 5명인 스테이지가 있다.
   하지만 영토 템플릿과 배치 슬롯은 16개, 적 템플릿은 4개뿐이라 실제로는 잘린다.
   선택지는 둘이다: 템플릿/슬롯을 늘린다(이 경우 맵 크기나 최소 간격 규칙도 바꿔야 함), 또는 스테이지 정의를 줄인다.

## 알려진 문제

- `npm test`: 88개 중 33개가 실패한다(2026-11-26 기준). 원인은 "결정 필요" 2번(1개)과 3번(32개)뿐이다.
  결정 전까지는 새로 실패하는 테스트가 생기지 않았는지만 확인한다.
- Git Bash에서 `npx vitest run`을 실행하면 모든 테스트가 `0 test`와
  `Cannot read properties of undefined (reading 'config')`로 실패한다. PowerShell이나 VS Code 터미널에서
  `npm test`로 실행하면 정상이다. 드라이브 문자 대소문자(`C:/`와 `c:\`) 차이로 vitest가 두 번 로드되는 것으로 추정된다.
- `App.tsx`, `profile.ts`, `sound.ts`, `GameScreen.tsx`, `OverflowMenuButton.tsx` 등은 머리 주석보다
  `// === 1. Import 영역 ===`이 먼저 나와서 AGENTS.md 4.1을 어긴다. 해당 파일을 수정할 때 같이 고친다.
- 승리/패배 보상(50/10 CR)이 `profile.ts`, `GameScreen.tsx`, `UpgradeScreen.tsx`에 따로 적혀 있다.

## 리팩터링 후보 (우선순위 순)

1. `src/game/model.ts`(약 1300줄) 분리: `types`, `constants`, `stages`, `mapGenerator`, `ai`, `combat`, `simulation`.
2. `App.tsx`의 게임 루프, 일시정지, 사운드 처리를 `useGameLoop`, `usePause`, `useGameSounds` 훅으로 분리하고,
   피드백 전송은 `services/feedback.ts`로 분리.
3. `useTerritoryDrag`의 애니메이션 시계(`now`)를 별도 훅으로 분리.
4. `style.css`(약 1700줄)를 컴포넌트별로 분리하고, 쓰지 않는 클래스 정리.
5. `TutorialOverlay`와 `TurretTutorialOverlay`를 공통 가이드 컴포넌트로 통합.

## 최근 작업 기록

- 2026-11-26 · Claude Code · 적 난이도를 스테이지 구간별 공식으로 변경: `src/game/difficulty.ts` 추가
  (`ENEMY_DIFFICULTY_TIERS`, `ENEMY_DIFFICULTY_OVERRIDES`, `getEnemyStats`), `difficulty.test.ts` 추가.
  포탑이 늘어나는 스테이지(8, 18, 28, 38, 48)에서 난이도 레벨을 낮췄다가 다시 올린다.
  스테이지 1 적 생산량 0.9명/초를 확정하고 관련 테스트 기대값을 맞췄다. `model.ts` 머리 주석 순서도 수정.

- 2026-11-26 · Claude Code · 규칙 문서 정리: `AGENTS.md`를 단일 규칙 원본으로 재작성,
  `CLAUDE.md`와 `.github/copilot-instructions.md` 진입점 추가, `README.md`를 실제 코드 기준으로 수정,
  `.env.example` 추가. `node_modules` 재설치로 테스트 실행 문제 해결.
