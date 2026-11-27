/**
 * @file StageSelectPanel.tsx
 * @title 개발자용 스테이지 선택
 * @description 메뉴 안에서 비밀번호를 확인한 뒤 이동할 스테이지를 고르는 화면을 표시합니다.
 */
// === 1. Import 영역 ===
import { useState } from 'react'
import type { FormEvent } from 'react'
import { STAGE_DEFINITIONS } from '../game/model'
import { getEnemyMatchedSettings, isDevStagePasswordValid } from '../game/devStage'
import { playSoundEffect } from '../game/sound'

// === 2. 타입 및 상수 영역 ===
interface StageSelectPanelProps {
  currentStage: number
  soundEnabled: boolean
  onBack: () => void
  onSelectStage: (stage: number) => void
}

// === 3. 컴포넌트 선언부 ===
/**
 * Asks for the developer password, then lets the tester jump to any stage.
 */
function StageSelectPanel({ currentStage, soundEnabled, onBack, onSelectStage }: StageSelectPanelProps) {
  const [password, setPassword] = useState('')
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [hasPasswordError, setHasPasswordError] = useState(false)
  const [selectedStage, setSelectedStage] = useState(currentStage)
  const selectedSettings = getEnemyMatchedSettings(selectedStage)

  // === 4. 이펙트 영역 ===
  // === 5. 이벤트 핸들러 및 내부 함수 영역 ===
  /** Unlocks the stage list when the password matches. */
  function handlePasswordSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    playSoundEffect(soundEnabled, 'click')
    if (!isDevStagePasswordValid(password)) {
      setHasPasswordError(true)
      return
    }
    setHasPasswordError(false)
    setIsUnlocked(true)
  }

  /** Starts the chosen stage with enemy-matched stats. */
  function handleStageSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    onSelectStage(selectedStage)
  }

  // === 6. 렌더링 영역 ===
  return (
    <>
      <p className="menu-eyebrow">DEVELOPER</p>
      <h2 id="menu-dialog-title">스테이지 선택</h2>
      <p className="feedback-instructions">
        개발자용
        <br />이동한 판에서는 내 능력치가 적과 같아지고, 끝나면 원래 능력치와 크레딧으로 돌아갑니다.
      </p>

      {!isUnlocked && (
        <form className="feedback-form" onSubmit={handlePasswordSubmit}>
          <label>비밀번호
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          {hasPasswordError && <p className="menu-storage-error" role="alert">비밀번호가 맞지 않습니다.</p>}
          <div className="reset-progress-actions">
            <button className="menu-secondary-button" type="button" onClick={onBack}>취소</button>
            <button className="menu-secondary-button" type="submit">확인</button>
          </div>
        </form>
      )}

      {isUnlocked && (
        <form className="feedback-form" onSubmit={handleStageSubmit}>
          <label>스테이지
            <select
              value={selectedStage}
              onChange={(event) => setSelectedStage(Number(event.target.value))}
            >
              {STAGE_DEFINITIONS.map(({ stage, territoryCount, enemyCount, turretCount }) => (
                <option key={stage} value={stage}>
                  {`스테이지 ${stage} · 영토 ${territoryCount} · 적 ${enemyCount} · 포탑 ${turretCount}`}
                </option>
              ))}
            </select>
          </label>
          <p className="menu-message">
            {`적용 능력치: 주둔군 ${selectedSettings.playerStartingTroops} · 생산력 ${(selectedSettings.playerProductionTenths / 10).toFixed(1)}/초 · 수용량 ${selectedSettings.playerCapacity}`}
          </p>
          <div className="reset-progress-actions">
            <button className="menu-secondary-button" type="button" onClick={onBack}>취소</button>
            <button className="menu-secondary-button" type="submit">확인</button>
          </div>
        </form>
      )}
    </>
  )
}

export default StageSelectPanel
