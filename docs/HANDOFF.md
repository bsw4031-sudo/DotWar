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
2. **맵 확장 여부**: 영토는 최대 16개, 적 AI는 최대 4명이다(영토 템플릿과 배치 슬롯 16개, 적 템플릿 4개).
   더 늘리려면 맵 크기(스크롤/확대) 또는 영토 크기와 최소 간격 규칙을 바꿔야 하는 기획 작업이 필요하다.

## 알려진 문제

- `npm test`: 94개 모두 통과한다(2026-11-27 기준).
- `MenuOverlay.tsx`가 약 245줄로 200줄 목표를 넘는다. 피드백, 진행도 초기화 화면도
  `StageSelectPanel`처럼 별도 컴포넌트로 빼면 줄어든다.
- 개발자용 스테이지 선택 비밀번호(`4321`)는 번들에 그대로 들어간다. 일반 플레이어가 실수로 여는 것만 막는다.
- 스테이지 테스트는 고정 난수(`() => 0.37`) 하나로만 맵 배치를 검사한다. 다른 난수에서도
  16개 영토와 포탑 5개가 항상 간격을 지키는지는 아직 확인하지 않았다.
- Git Bash에서 `npx vitest run`을 실행하면 모든 테스트가 `0 test`와
  `Cannot read properties of undefined (reading 'config')`로 실패한다. PowerShell이나 VS Code 터미널에서
  `npm test`로 실행하면 정상이다. 드라이브 문자 대소문자(`C:/`와 `c:\`) 차이로 vitest가 두 번 로드되는 것으로 추정된다.
- `sound.ts`, `OverflowMenuButton.tsx` 등은 머리 주석보다
  `// === 1. Import 영역 ===`이 먼저 나와서 AGENTS.md 4.1을 어긴다. 해당 파일을 수정할 때 같이 고친다.
- 승리/패배 보상(50/10 CR)이 `profile.ts`, `GameScreen.tsx`, `UpgradeScreen.tsx`에 따로 적혀 있다.

## 리팩터링 후보 (우선순위 순)

1. `simulation.ts`의 `advanceGame`(약 190줄)을 출정 → 충돌 → 도착 → 포탑 → 생산 → 승패 단계별 함수로 분리.
2. `App.tsx`의 게임 루프, 일시정지, 사운드 처리를 `useGameLoop`, `usePause`, `useGameSounds` 훅으로 분리하고,
   피드백 전송은 `services/feedback.ts`로 분리.
3. `useTerritoryDrag`의 애니메이션 시계(`now`)를 별도 훅으로 분리.
4. `style.css`(약 1700줄)를 컴포넌트별로 분리하고, 쓰지 않는 클래스 정리.
5. `TutorialOverlay`와 `TurretTutorialOverlay`를 공통 가이드 컴포넌트로 통합.

## 최근 작업 기록

- 2026-11-27 · Claude Code · 메뉴에 개발자용 "스테이지 선택" 추가: 비밀번호 확인 후 스테이지를 골라 바로 시작.
  `src/game/devStage.ts`(비밀번호, `getEnemyMatchedSettings`)와 테스트, `StageSelectPanel.tsx` 추가.
  이 판은 플레이어 능력치를 적과 같게 하고(`App.tsx`의 `isDevRun`), 보상과 진행도를 저장하지 않아
  끝나면 원래 능력치와 크레딧으로 돌아간다. `App.tsx`, `MenuOverlay.tsx`, `GameScreen.tsx` 머리 주석 순서도 수정.

- 2026-11-27 · Claude Code · `refactor/split-model` 브랜치: `model.ts`(약 1300줄)를 `types`, `constants`, `stages`,
  `movement`, `mapGenerator`, `ai`, `combat`, `setup`, `simulation`으로 분리. 함수 본문은 스크립트로 원문 그대로 옮겨서
  동작 변경 없음. `model.ts`는 다시 내보내기만 해서 컴포넌트와 테스트의 import 경로는 그대로다.
  의존 방향: `types` ← `constants` ← `movement` ← `mapGenerator`/`ai`/`combat` ← `setup` ← `simulation` (순환 없음).
  같은 날 `master`에 병합하고 브랜치 삭제.

- 2026-11-27 · Claude Code · 스테이지 영토 수를 최대 16개, 적 AI를 최대 4명으로 맞춤(구간별로 다시 적게 시작하는
  톱니 모양 유지). 주둔군 업그레이드를 레벨당 +2로 확정하고 `UPGRADE_INCREMENTS`로 상수화해 업그레이드 화면 문구도
  이 값으로 만들게 함. `profile.ts`, `UpgradeScreen.tsx` 머리 주석 순서 수정. 테스트 88개 모두 통과.

- 2026-11-26 · Claude Code · 적 난이도를 스테이지 구간별 공식으로 변경: `src/game/difficulty.ts` 추가
  (`ENEMY_DIFFICULTY_TIERS`, `ENEMY_DIFFICULTY_OVERRIDES`, `getEnemyStats`), `difficulty.test.ts` 추가.
  포탑이 늘어나는 스테이지(8, 18, 28, 38, 48)에서 난이도 레벨을 낮췄다가 다시 올린다.
  스테이지 1 적 생산량 0.9명/초를 확정하고 관련 테스트 기대값을 맞췄다. `model.ts` 머리 주석 순서도 수정.

- 2026-11-26 · Claude Code · 규칙 문서 정리: `AGENTS.md`를 단일 규칙 원본으로 재작성,
  `CLAUDE.md`와 `.github/copilot-instructions.md` 진입점 추가, `README.md`를 실제 코드 기준으로 수정,
  `.env.example` 추가. `node_modules` 재설치로 테스트 실행 문제 해결.
