'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEditorStore } from '@/store/editorStore';
import { MENU_STEP_INDEX, Rect4, TOTAL_STEPS, buildBlockers } from '../constants';
import { DraggableTourPanel } from '../DraggableTourPanel';

export default function InteractiveBlockHintStep({
  domIndex,
  onNext,
  onSkip,
}: {
  domIndex: number;
  onNext: () => void;
  onSkip: () => void;
}) {
  const selectedBlockId = useEditorStore((s) => s.selectedBlockId);
  const [blockRect,      setBlockRect]      = useState<Rect4 | null>(null);
  const targetBlockIdRef = useRef<string | null>(null);
  const onNextRef        = useRef(onNext);
  const advancedRef      = useRef(false);

  useEffect(() => { onNextRef.current = onNext; }, [onNext]);

  const measure = useCallback(() => {
    const blockEls = document.querySelectorAll<HTMLElement>('[data-block-id]');
    const el = blockEls[domIndex];
    if (!el) return;
    targetBlockIdRef.current = el.dataset.blockId ?? null;
    const r = el.getBoundingClientRect();
    setBlockRect({ left: r.left, top: r.top, width: r.width, height: r.height });
  }, [domIndex]);

  useEffect(() => {
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    // ResizeDivider はウィンドウリサイズを発火しないため ResizeObserver で補完
    // ブロック要素 (内部 ResizeDivider) と preview-iframe (外部 ResizeDivider) を監視
    const ro = new ResizeObserver(measure);
    const blockEl  = document.querySelectorAll<HTMLElement>('[data-block-id]')[domIndex];
    const iframeEl = document.getElementById('preview-iframe');
    blockEl  && ro.observe(blockEl);
    iframeEl && ro.observe(iframeEl);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); ro.disconnect(); };
  }, [measure, domIndex]);

  // ブロックがクリック（⋮ or ダブルクリック）されたら自動進行
  useEffect(() => {
    if (!selectedBlockId) return;
    if (selectedBlockId !== targetBlockIdRef.current) return;
    if (advancedRef.current) return;
    advancedRef.current = true;
    onNextRef.current();
  }, [selectedBlockId]);

  const vw = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  const PAD = 6;
  const blockers = blockRect ? buildBlockers(blockRect, blockRect, vw, vh) : [];

  return createPortal(
    <>
      <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 40, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <mask id="tour-blockhint-mask">
            <rect width="100%" height="100%" fill="white" />
            {blockRect && (
              <rect
                x={blockRect.left - PAD} y={blockRect.top - PAD}
                width={blockRect.width + PAD * 2} height={blockRect.height + PAD * 2}
                fill="black" rx="10"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-blockhint-mask)" />
      </svg>

      {blockers.map((b, i) => (
        <div key={i} style={{ position: 'fixed', top: b.top, left: b.left, width: b.width, height: b.height, zIndex: 41, pointerEvents: 'all' }} />
      ))}

      {blockRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top: blockRect.top - PAD, left: blockRect.left - PAD,
            width: blockRect.width + PAD * 2, height: blockRect.height + PAD * 2,
            borderRadius: 10,
            border: '2px solid rgba(59,130,246,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      <DraggableTourPanel stepLabel={`${MENU_STEP_INDEX + 3} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 4 }}>
          次はこちらのブロックを設定しましょう
        </p>
        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>
          右上の <span style={{ fontWeight: 700, fontFamily: 'monospace' }}>⋮</span> をクリック、またはブロックをダブルクリックして設定を開いてください
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
