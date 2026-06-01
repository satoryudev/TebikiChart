'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEditorStore } from '@/store/editorStore';
import { REORDER_STEP_INDEX, Rect4, TOTAL_STEPS, buildBlockers } from '../constants';
import { AnimatedSwapCards } from '../AnimatedCards';
import { DraggableTourPanel } from '../DraggableTourPanel';

export default function InteractiveReorderStep({ onSkip }: { onSkip: () => void }) {
  const blocks = useEditorStore((s) => s.scenario?.blocks ?? []);
  const [speechRect,    setSpeechRect]    = useState<Rect4 | null>(null);
  const [spotlightRect, setSpotlightRect] = useState<Rect4 | null>(null);
  const [canvasRect,    setCanvasRect]    = useState<Rect4 | null>(null);
  const retryRef = useRef(0);

  const speechBlock    = blocks.find((b) => b.type === 'speech');
  const spotlightBlock = blocks.find((b) => b.type === 'input-spotlight');

  const measure = useCallback(() => {
    if (!speechBlock || !spotlightBlock) return;

    const speechEl    = document.querySelector(`[data-block-id="${speechBlock.id}"]`)    as HTMLElement | null;
    const spotlightEl = document.querySelector(`[data-block-id="${spotlightBlock.id}"]`) as HTMLElement | null;
    const canvasEl    = document.getElementById('editor-canvas')                          as HTMLElement | null;

    if (!speechEl || !spotlightEl || !canvasEl) {
      if (retryRef.current < 15) {
        retryRef.current += 1;
        setTimeout(measure, 200);
      }
      return;
    }

    const sr  = speechEl.getBoundingClientRect();
    const spr = spotlightEl.getBoundingClientRect();
    const cr  = canvasEl.getBoundingClientRect();

    setSpeechRect({    left: sr.left,  top: sr.top,  width: sr.width,  height: sr.height  });
    setSpotlightRect({ left: spr.left, top: spr.top, width: spr.width, height: spr.height });
    setCanvasRect({    left: cr.left,  top: cr.top,  width: cr.width,  height: cr.height  });
  }, [speechBlock?.id, spotlightBlock?.id]);

  useEffect(() => {
    retryRef.current = 0;
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); };
  }, [measure]);

  const vw = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;

  // Canvas-only blockers
  const blockers = canvasRect
    ? buildBlockers(canvasRect, canvasRect, vw, vh)
    : [];

  return createPortal(
    <>
      {/* Overlay with hole for canvas */}
      <svg
        style={{
          position: 'fixed', top: 0, left: 0,
          width: '100vw', height: '100vh',
          zIndex: 40, pointerEvents: 'none',
          overflow: 'visible',
        }}
      >
        <defs>
          <mask id="tour-reorder-mask">
            <rect width="100%" height="100%" fill="white" />
            {canvasRect && (
              <rect
                x={canvasRect.left - 6} y={canvasRect.top - 6}
                width={canvasRect.width + 12} height={canvasRect.height + 12}
                fill="black" rx="10"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-reorder-mask)" />

        {/* Crossing dashed trajectory lines */}
        {speechRect && spotlightRect && (() => {
          const sx  = speechRect.left    + speechRect.width    / 2;
          const sy  = speechRect.top     + speechRect.height   / 2;
          const spx = spotlightRect.left + spotlightRect.width  / 2;
          const spy = spotlightRect.top  + spotlightRect.height / 2;
          const offset = 18; // horizontal offset so lines don't overlap perfectly
          return (
            <>
              <line x1={sx - offset} y1={sy} x2={spx - offset} y2={spy}
                style={{ stroke: 'var(--tour-dash-1)' }} strokeWidth="2.5"
                strokeDasharray="9 6" strokeLinecap="round" />
              <line x1={spx + offset} y1={spy} x2={sx + offset} y2={sy}
                style={{ stroke: 'var(--tour-dash-2)' }} strokeWidth="2.5"
                strokeDasharray="9 6" strokeLinecap="round" />
            </>
          );
        })()}
      </svg>

      {/* Pointer-event blockers outside canvas */}
      {blockers.map((b, i) => (
        <div
          key={i}
          style={{
            position: 'fixed',
            top: b.top, left: b.left,
            width: b.width, height: b.height,
            zIndex: 41,
            pointerEvents: 'all',
          }}
        />
      ))}

      {/* Animated swap cards */}
      {speechRect && spotlightRect && (
        <AnimatedSwapCards speechRect={speechRect} spotlightRect={spotlightRect} />
      )}

      {/* Instruction tooltip */}
      <DraggableTourPanel stepLabel={`${REORDER_STEP_INDEX + 1} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 4 }}>
          <span style={{ fontWeight: 600 }}>💬 吹き出し</span>と
          <span style={{ fontWeight: 600 }}>✏️ スポットライト</span>の順序を入れ替えてみましょう
        </p>
        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>
          ドラッグ＆ドロップでキャンバス内のブロックを並び替えられます
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          <button
            onClick={onSkip}
            style={{
              fontSize: 12, color: '#9ca3af', background: 'none',
              border: 'none', cursor: 'pointer', padding: '2px 4px',
            }}
          >
            スキップ
          </button>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
