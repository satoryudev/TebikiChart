'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RUN_PREVIEW_STEP_DISPLAY, Rect4, TOTAL_STEPS, buildBlockers } from '../constants';
import { DraggableTourPanel } from '../DraggableTourPanel';

export default function InteractiveRunPreviewStep({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const [btnRect, setBtnRect] = useState<Rect4 | null>(null);
  const onNextRef = useRef(onNext);
  useEffect(() => { onNextRef.current = onNext; }, [onNext]);

  const measure = useCallback(() => {
    const el = document.getElementById('preview-run-btn');
    if (!el) return;
    const r = el.getBoundingClientRect();
    setBtnRect({ left: r.left, top: r.top, width: r.width, height: r.height });
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); };
  }, [measure]);

  // 実行ボタンのクリックで次へ
  useEffect(() => {
    const el = document.getElementById('preview-run-btn');
    if (!el) return;
    const handler = () => onNextRef.current();
    el.addEventListener('click', handler);
    return () => el.removeEventListener('click', handler);
  }, []);

  const vw  = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh  = typeof window !== 'undefined' ? window.innerHeight : 0;
  const PAD = 6;
  const TW  = 260;

  const blockers = btnRect
    ? buildBlockers(
        { left: btnRect.left - PAD, top: btnRect.top - PAD, width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2 },
        { left: btnRect.left - PAD, top: btnRect.top - PAD, width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2 },
        vw, vh,
      )
    : [];

  const tTop  = btnRect ? btnRect.top + btnRect.height + 12 : 200;
  const tLeft = btnRect ? Math.max(8, Math.min(btnRect.left + btnRect.width / 2 - TW / 2, vw - TW - 8)) : Math.max(8, (vw - TW) / 2);

  return createPortal(
    <>
      <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 40, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <mask id="tour-run-preview-mask">
            <rect width="100%" height="100%" fill="white" />
            {btnRect && (
              <rect
                x={btnRect.left - PAD} y={btnRect.top - PAD}
                width={btnRect.width + PAD * 2} height={btnRect.height + PAD * 2}
                fill="black" rx="6"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-run-preview-mask)" />
      </svg>

      {blockers.map((b, i) => (
        <div key={i} style={{ position: 'fixed', top: b.top, left: b.left, width: b.width, height: b.height, zIndex: 41, pointerEvents: 'all' }} />
      ))}

      {btnRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top: btnRect.top - PAD, left: btnRect.left - PAD,
            width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2,
            borderRadius: 6,
            border: '2px solid rgba(59,130,246,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      <DraggableTourPanel initialTop={tTop} initialLeft={tLeft} width={TW} stepLabel={`${RUN_PREVIEW_STEP_DISPLAY} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 12 }}>
          セリフが欠けた状態で実行してみましょう。
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
