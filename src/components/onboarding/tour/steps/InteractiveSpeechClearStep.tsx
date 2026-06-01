'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEditorStore } from '@/store/editorStore';
import { Block } from '@/types/scenario';
import { Rect4, SPEECH_CLEAR_STEP_DISPLAY, TOTAL_STEPS, buildBlockers } from '../constants';
import { DraggableTourPanel } from '../DraggableTourPanel';

export default function InteractiveSpeechClearStep({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const blocks           = useEditorStore((s) => s.scenario?.blocks ?? []);
  const setSelectedBlockId = useEditorStore((s) => s.setSelectedBlockId);
  const [fieldRect, setFieldRect] = useState<Rect4 | null>(null);
  const advancedRef = useRef(false);

  // speech ブロックを選択して editor を開く
  useEffect(() => {
    const speechBlock = blocks.find((b: Block) => b.type === 'speech');
    if (speechBlock) setSelectedBlockId(speechBlock.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const measure = useCallback(() => {
    const el = document.getElementById('speech-editor-message');
    if (!el) return;
    const r = el.getBoundingClientRect();
    setFieldRect({ left: r.left, top: r.top, width: r.width, height: r.height });
  }, []);

  // textarea が DOM に現れるのを待って測定
  useEffect(() => {
    if (document.getElementById('speech-editor-message')) {
      const id = requestAnimationFrame(measure);
      window.addEventListener('resize', measure);
      return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); };
    }
    const observer = new MutationObserver(() => {
      if (document.getElementById('speech-editor-message')) {
        observer.disconnect();
        requestAnimationFrame(measure);
        window.addEventListener('resize', measure);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [measure]);

  // speech ブロックの message が空になったら次へ
  useEffect(() => {
    if (advancedRef.current) return;
    const speechBlock = blocks.find((b: Block) => b.type === 'speech');
    if (speechBlock && (speechBlock as { message: string }).message === '') {
      advancedRef.current = true;
      onNext();
    }
  }, [blocks, onNext]);

  const vw  = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh  = typeof window !== 'undefined' ? window.innerHeight : 0;
  const PAD = 6;
  const TW  = 260;

  const blockers = fieldRect
    ? buildBlockers(
        { left: fieldRect.left - PAD, top: fieldRect.top - PAD, width: fieldRect.width + PAD * 2, height: fieldRect.height + PAD * 2 },
        { left: fieldRect.left - PAD, top: fieldRect.top - PAD, width: fieldRect.width + PAD * 2, height: fieldRect.height + PAD * 2 },
        vw, vh,
      )
    : [];

  const tTop  = fieldRect ? fieldRect.top + fieldRect.height + 12 : 200;
  const tLeft = fieldRect ? Math.max(8, Math.min(fieldRect.left + fieldRect.width / 2 - TW / 2, vw - TW - 8)) : Math.max(8, (vw - TW) / 2);

  return createPortal(
    <>
      <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 40, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <mask id="tour-speech-clear-mask">
            <rect width="100%" height="100%" fill="white" />
            {fieldRect && (
              <rect
                x={fieldRect.left - PAD} y={fieldRect.top - PAD}
                width={fieldRect.width + PAD * 2} height={fieldRect.height + PAD * 2}
                fill="black" rx="6"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-speech-clear-mask)" />
      </svg>

      {blockers.map((b, i) => (
        <div key={i} style={{ position: 'fixed', top: b.top, left: b.left, width: b.width, height: b.height, zIndex: 41, pointerEvents: 'all' }} />
      ))}

      {fieldRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top: fieldRect.top - PAD, left: fieldRect.left - PAD,
            width: fieldRect.width + PAD * 2, height: fieldRect.height + PAD * 2,
            borderRadius: 6,
            border: '2px solid rgba(59,130,246,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      <DraggableTourPanel initialTop={tTop} initialLeft={tLeft} width={TW} stepLabel={`${SPEECH_CLEAR_STEP_DISPLAY} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 12 }}>
          次に、吹き出しのセリフを全て削除してみましょう。
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
