'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { RIBBON_ITEMS, RIBBON_STEP_DISPLAY, Rect4, TOTAL_STEPS, buildBlockers } from '../constants';
import { DraggableTourPanel } from '../DraggableTourPanel';

export default function InteractiveRibbonStep({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const [subIndex,    setSubIndex]    = useState(0);
  const [btnRect,     setBtnRect]     = useState<Rect4 | null>(null);
  const [iframeRect,  setIframeRect]  = useState<Rect4 | null>(null);
  const current = RIBBON_ITEMS[subIndex];

  const measure = useCallback(() => {
    const el = document.getElementById(current.targetId);
    if (!el) return;
    const r = el.getBoundingClientRect();
    setBtnRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    const el2 = document.getElementById('preview-iframe');
    if (el2) {
      const r2 = el2.getBoundingClientRect();
      setIframeRect({ left: r2.left, top: r2.top, width: r2.width, height: r2.height });
    }
  }, [current.targetId]);

  useEffect(() => {
    setBtnRect(null);
    setIframeRect(null);
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); };
  }, [measure]);

  const handleNextRef = useRef<() => void>(() => {});
  const [previewDone, setPreviewDone] = useState(false);

  const handleNext = () => {
    if (subIndex < RIBBON_ITEMS.length - 1) {
      setSubIndex(s => s + 1);
    } else {
      onNext();
    }
  };
  handleNextRef.current = handleNext;

  // waitForClick / clickAdvances: 対象ボタンのクリックで自動進行
  useEffect(() => {
    if (!current.waitForClick && !current.clickAdvances) return;
    const el = document.getElementById(current.targetId);
    if (!el) return;
    const handler = () => handleNextRef.current();
    el.addEventListener('click', handler);
    return () => el.removeEventListener('click', handler);
  }, [subIndex, current.targetId, current.waitForClick, current.clickAdvances]);

  // 停止ステップ中にプレビューのシナリオ完了を検知して「次へ」ボタンを表示
  const STOP_INDEX = 1; // RIBBON_ITEMS内の停止ボタンのindex
  useEffect(() => {
    if (subIndex !== STOP_INDEX) return;
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'TEBIKI_CHART_FINISHED') setPreviewDone(true);
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, [subIndex]);

  const vw = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  const PAD = 6;
  const TW  = 260;

  const blockers = (btnRect && iframeRect)
    ? buildBlockers(
        { left: btnRect.left - PAD, top: btnRect.top - PAD, width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2 },
        { left: iframeRect.left - PAD, top: iframeRect.top - PAD, width: iframeRect.width + PAD * 2, height: iframeRect.height + PAD * 2 },
        vw, vh,
      )
    : btnRect
    ? buildBlockers(
        { left: btnRect.left - PAD, top: btnRect.top - PAD, width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2 },
        { left: btnRect.left - PAD, top: btnRect.top - PAD, width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2 },
        vw, vh,
      )
    : [];

  // ツールチップをボタンの真下に配置
  const tTop  = btnRect ? btnRect.top + btnRect.height + 12 : undefined;
  const tLeft = btnRect ? Math.max(8, Math.min(btnRect.left + btnRect.width / 2 - TW / 2, vw - TW - 8)) : undefined;

  return createPortal(
    <>
      <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 40, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <mask id="tour-ribbon-mask">
            <rect width="100%" height="100%" fill="white" />
            {btnRect && (
              <rect
                x={btnRect.left - PAD} y={btnRect.top - PAD}
                width={btnRect.width + PAD * 2} height={btnRect.height + PAD * 2}
                fill="black" rx="6"
              />
            )}
            {iframeRect && (
              <rect
                x={iframeRect.left - PAD} y={iframeRect.top - PAD}
                width={iframeRect.width + PAD * 2} height={iframeRect.height + PAD * 2}
                fill="black" rx="10"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-ribbon-mask)" />
      </svg>

      {blockers.map((b, i) => (
        <div key={i} style={{ position: 'fixed', top: b.top, left: b.left, width: b.width, height: b.height, zIndex: 41, pointerEvents: 'all' }} />
      ))}

      {/* パルスリング（ボタン） */}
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

      {/* パルスリング（プレビュー） */}
      {iframeRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top: iframeRect.top - PAD, left: iframeRect.left - PAD,
            width: iframeRect.width + PAD * 2, height: iframeRect.height + PAD * 2,
            borderRadius: 10,
            border: '2px solid rgba(99,102,241,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      <DraggableTourPanel initialTop={tTop} initialLeft={tLeft} width={TW} stepLabel={`${RIBBON_STEP_DISPLAY} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 12 }}>
          {current.message}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
            {!current.waitForClick && (subIndex !== STOP_INDEX || previewDone) && (
              <button onClick={handleNext} style={{ fontSize: 12, background: '#2563eb', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', padding: '4px 12px' }}>
                次へ →
              </button>
            )}
          </div>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
