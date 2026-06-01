'use client';

import { useEffect, useRef, useState } from 'react';
import { useEditorStore } from '@/store/editorStore';
import { Block } from '@/types/scenario';
import {
  DRAG_STAGES,
  MENU_STEP_INDEX,
  Phase,
  TOUR_STEPS,
  TOUR_STATE_KEY,
  loadTourState,
  saveTourState,
  setTourPanelPos,
} from './tour/constants';
import InteractiveReorderStep from './tour/steps/InteractiveReorderStep';
import InteractiveMenuStep from './tour/steps/InteractiveMenuStep';
import InteractiveBlockFillStep from './tour/steps/InteractiveBlockFillStep';
import InteractiveBlockHintStep from './tour/steps/InteractiveBlockHintStep';
import InteractiveRibbonStep from './tour/steps/InteractiveRibbonStep';
import InteractiveSpeechClearStep from './tour/steps/InteractiveSpeechClearStep';
import InteractiveRunPreviewStep from './tour/steps/InteractiveRunPreviewStep';
import InteractiveThemeStep from './tour/steps/InteractiveThemeStep';
import InteractiveFieldStep from './tour/steps/InteractiveFieldStep';
import InteractiveDragStep from './tour/steps/InteractiveDragStep';
import { TooltipSteps } from './tour/TooltipSteps';
import { CompletionOverlay } from './tour/CompletionOverlay';

// ─── Orchestrator ──────────────────────────────────────────────────────────

interface Props {
  active: boolean;
  onComplete: () => void;
  onSkip: () => void;
  onPhaseChange?: (phase: string) => void;
}

function TourOrchestrator({ onComplete, onSkip, onPhaseChange }: Omit<Props, 'active'>) {
  const blockCount = useEditorStore((s) => s.scenario?.blocks.length ?? 0);
  const blocks     = useEditorStore((s) => s.scenario?.blocks ?? []);
  // localStorage から保存済み状態を復元（lazy initializer により初回マウント時のみ読み込む）
  const [phase, setPhase]               = useState<Phase>          (() => { const s = loadTourState(); return s?.phase          ?? 'drag';  });
  const [dragStageIndex, setDragStageIndex] = useState<number>     (() => { const s = loadTourState(); return s?.dragStageIndex ?? 0;       });
  const [tooltipStep, setTooltipStep]   = useState<number>         (() => { const s = loadTourState(); return s?.tooltipStep    ?? 0;       });
  const [fillPhaseIndex,  setFillPhaseIndex]  = useState<number>   (() => { const s = loadTourState(); return s?.fillPhaseIndex  ?? 0;      });
  const [fillDoneCount,   setFillDoneCount]   = useState<number>   (() => { const s = loadTourState(); return s?.fillDoneCount   ?? 0;      });
  const [hintStepDone,    setHintStepDone]    = useState<boolean>  (() => { const s = loadTourState(); return s?.hintStepDone    ?? false;  });
  const [fieldDone,       setFieldDone]       = useState<boolean>  (() => { const s = loadTourState(); return s?.fieldDone       ?? false;  });
  const [ribbonStepDone,  setRibbonStepDone]  = useState<boolean>  (() => { const s = loadTourState(); return s?.ribbonStepDone  ?? false;  });
  const [speechClearDone, setSpeechClearDone] = useState<boolean>  (() => { const s = loadTourState(); return s?.speechClearDone ?? false;  });
  const [runPreviewDone,  setRunPreviewDone]  = useState<boolean>  (() => { const s = loadTourState(); return s?.runPreviewDone  ?? false;  });
  const [themeStepDone,   setThemeStepDone]   = useState<boolean>  (() => { const s = loadTourState(); return s?.themeStepDone   ?? false;  });
  const [showCompletion,  setShowCompletion]  = useState<boolean>  (() => { const s = loadTourState(); return s?.showCompletion  ?? false;  });
  const prevBlockCountRef = useRef(blockCount);

  // 状態が変化するたびに localStorage へ保存
  useEffect(() => {
    saveTourState({
      phase, dragStageIndex, tooltipStep, fillPhaseIndex, fillDoneCount,
      hintStepDone, fieldDone, ribbonStepDone, speechClearDone, runPreviewDone,
      themeStepDone, showCompletion,
    });
  }, [phase, dragStageIndex, tooltipStep, fillPhaseIndex, fillDoneCount,
      hintStepDone, fieldDone, ribbonStepDone, speechClearDone, runPreviewDone,
      themeStepDone, showCompletion]);

  useEffect(() => { onPhaseChange?.(phase); }, [phase, onPhaseChange]);
  // 並び替えステップ開始時の speech / spotlight の相対順序を記録
  const initialOrderRef = useRef<{ speechFirst: boolean } | null>(null);

  // ─ ドラッグフェーズ: ブロックが追加されたら次のステージへ ─
  useEffect(() => {
    const prev = prevBlockCountRef.current;
    prevBlockCountRef.current = blockCount;

    if (phase !== 'drag') return;
    if (blockCount > prev) {
      setDragStageIndex((s) => {
        if (s + 1 >= DRAG_STAGES.length) {
          setPhase('reorder');
          return s;
        }
        return s + 1;
      });
    }
  }, [blockCount, phase]);

  // ─ 並び替えフェーズ開始時: 初期順序を記録 ─
  useEffect(() => {
    if (phase !== 'reorder') return;
    const si  = blocks.findIndex((b: Block) => b.type === 'speech');
    const spi = blocks.findIndex((b: Block) => b.type === 'input-spotlight');
    if (si !== -1 && spi !== -1) {
      initialOrderRef.current = { speechFirst: si < spi };
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // ─ 並び替えフェーズ: 順序が入れ替わったらツールチップフェーズへ ─
  useEffect(() => {
    if (phase !== 'reorder' || !initialOrderRef.current) return;
    const si  = blocks.findIndex((b: Block) => b.type === 'speech');
    const spi = blocks.findIndex((b: Block) => b.type === 'input-spotlight');
    if (si === -1 || spi === -1) return;

    const currentSpeechFirst = si < spi;
    if (currentSpeechFirst !== initialOrderRef.current.speechFirst) {
      setPhase('menu');
    }
  }, [blocks, phase]);

  if (phase === 'drag') {
    return <InteractiveDragStep stageIndex={dragStageIndex} onSkip={onSkip} />;
  }

  if (phase === 'reorder') {
    return <InteractiveReorderStep onSkip={onSkip} />;
  }

  if (phase === 'menu') {
    return <InteractiveMenuStep onNext={() => { setFillPhaseIndex(0); setPhase('fill'); }} onSkip={onSkip} />;
  }

  if (phase === 'fill') {
    const domIndex = fillPhaseIndex + 1; // 2nd block = DOM index 1, 3rd = 2
    // fill 0 = step 5, fill 1 = step 7 (hint takes step 6)
    const stepDisplay = fillPhaseIndex === 0 ? MENU_STEP_INDEX + 2 : MENU_STEP_INDEX + 4;
    return (
      <InteractiveBlockFillStep
        domIndex={domIndex}
        stepDisplay={stepDisplay}
        onNext={() => {
          const next = fillPhaseIndex + 1;
          setFillDoneCount(next);
          if (next < 2) {
            setPhase('block-hint'); // fill 0 完了 → ヒント表示
          } else {
            setPhase('ribbon');     // fill 1 完了 → リボンへ
          }
        }}
        onSkip={onSkip}
      />
    );
  }

  if (phase === 'block-hint') {
    return (
      <InteractiveBlockHintStep
        domIndex={2} // 3番目のブロック
        onNext={() => { setHintStepDone(true); setFillPhaseIndex(1); setPhase('fill'); }}
        onSkip={onSkip}
      />
    );
  }

  if (phase === 'ribbon') {
    return (
      <InteractiveRibbonStep
        onNext={() => { setRibbonStepDone(true); setPhase('speech-clear'); }}
        onSkip={onSkip}
      />
    );
  }

  if (phase === 'speech-clear') {
    return (
      <InteractiveSpeechClearStep
        onNext={() => { setSpeechClearDone(true); setPhase('run-preview'); }}
        onSkip={onSkip}
      />
    );
  }

  if (phase === 'run-preview') {
    return (
      <InteractiveRunPreviewStep
        onNext={() => { setRunPreviewDone(true); setPhase('tooltip'); }}
        onSkip={onSkip}
      />
    );
  }

  if (phase === 'field') {
    return (
      <InteractiveFieldStep
        onNext={() => { setFieldDone(true); setTooltipStep(s => s + 1); setPhase('tooltip'); }}
        onSkip={onSkip}
      />
    );
  }

  if (phase === 'theme') {
    return (
      <InteractiveThemeStep
        onNext={() => { setThemeStepDone(true); setTooltipStep(s => s + 1); setPhase('tooltip'); }}
        onSkip={onSkip}
      />
    );
  }

  if (showCompletion) {
    return <CompletionOverlay onDismiss={onComplete} />;
  }

  return (
    <TooltipSteps
      step={tooltipStep}
      displayOffset={fillDoneCount + (hintStepDone ? 1 : 0) + (ribbonStepDone ? 1 : 0) + (speechClearDone ? 1 : 0) + (runPreviewDone ? 1 : 0) + (fieldDone ? 1 : 0) + (themeStepDone ? 1 : 0)}
      onNext={() => {
        if (TOUR_STEPS[tooltipStep]?.transitionToField) {
          setPhase('field');
        } else if (TOUR_STEPS[tooltipStep]?.transitionToTheme) {
          setPhase('theme');
        } else {
          setTooltipStep(s => s + 1);
        }
      }}
      onSkip={onSkip}
      onComplete={() => setShowCompletion(true)}
    />
  );
}


export default function EditorTour({ active, onComplete, onSkip, onPhaseChange }: Props) {
  if (!active || typeof document === 'undefined') return null;
  const handleComplete = () => {
    setTourPanelPos(null);
    localStorage.removeItem(TOUR_STATE_KEY);
    onComplete();
  };
  const handleSkip = () => {
    setTourPanelPos(null);
    localStorage.removeItem(TOUR_STATE_KEY);
    onSkip();
  };
  return <TourOrchestrator onComplete={handleComplete} onSkip={handleSkip} onPhaseChange={onPhaseChange} />;
}
