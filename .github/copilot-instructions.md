# GitHub Copilot 진입점

이 저장소의 모든 규칙은 루트의 [AGENTS.md](../AGENTS.md)에 있다. 이 파일에는 규칙을 따로 추가하지 않는다.

작업을 시작하기 전에 다음 순서를 따른다 (AGENTS.md 5.1):
1. [AGENTS.md](../AGENTS.md)를 읽고 따른다.
2. [docs/HANDOFF.md](../docs/HANDOFF.md)에서 진행 중인 작업, 결정 필요, 알려진 문제를 확인한다.
3. 작업이 다음에 해당하면 [README.md](../README.md)의 해당 부분을 먼저 읽는다.
   - 게임 규칙, 밸런스, AI, 스테이지, 업그레이드 → "게임 규칙"
   - 실행, 빌드, 환경 변수, 배포 → "실행 방법", "빌드와 테스트", "Vercel 배포"
   - 폴더 생성이나 파일 이동 → "폴더 구조"

Copilot이 AGENTS.md를 읽지 못하는 상황을 대비한 핵심 요약 (내용이 다르면 AGENTS.md가 우선):

- 모든 `.ts`, `.tsx`, `.css` 파일은 첫 줄부터 `@file`, `@title`, `@description`이 들어간 `/** ... */` 머리 주석으로 시작한다.
- `src/game/`은 React를 쓰지 않는 순수 함수로 작성한다.
- 게임 규칙을 바꾸면 코드, 테스트, README의 게임 규칙을 함께 고친다. 테스트 기대값만 바꿔서 통과시키지 않는다.
- 작업을 마치면 `npm run build`, `npm test`를 실행하고 `docs/HANDOFF.md`를 갱신한다.
- 커밋 메시지는 `<종류>: <한국어 요약>` 형식이고, 본문 마지막 줄에 `Agent: copilot`을 적는다.
