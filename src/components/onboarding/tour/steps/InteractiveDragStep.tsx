'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { DRAG_STAGES, DragPos, Rect4, TOTAL_STEPS, buildBlockers } from '../constants';
import { DragBlockCard } from '../AnimatedCards';
import { DraggableTourPanel } from '../DraggableTourPanel';

export default function InteractiveDragStep({
  stageIndex,
  onSkip,
}: {
  stageIndex: number;
  onSkip: () => void;
}) {
  const [dragPos, setDragPos] = useState<DragPos | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);
  const stage = DRAG_STAGES[stageIndex];

  const measure = useCallback((): boolean => {
    // data-block-type で各パレットアイテムを特定（dnd-kit の id は DOM id ではないため）
    const paletteItem     = document.querySelector(`[data-block-type="${stage.paletteType}"]`) as HTMLElement | null;
    const paletteContainer = document.getElementById('block-palette') as HTMLElement | null;
    const canvas           = document.getElementById('editor-canvas')  as HTMLElement | null;

    if (!paletteItem || !paletteContainer || !canvas) return false;

    const ir = paletteItem.getBoundingClientRect();
    const pr = paletteContainer.getBoundingClientRect();
    const cr = canvas.getBoundingClientRect();

    // 対象外パレットアイテムの rect を収集（個別ブロッカー用）
    const otherPaletteRects: Rect4[] = [];
    document.querySelectorAll<HTMLElement>('[data-block-type]').forEach((el) => {
      if (el.dataset.blockType === stage.paletteType) return;
      const r = el.getBoundingClientRect();
      otherPaletteRects.push({ left: r.left, top: r.top, width: r.width, height: r.height });
    });

    setDragPos({
      startX: ir.left + ir.width  / 2,
      startY: ir.top  + ir.height / 2,
      endX:   cr.left + cr.width  / 2,
      endY:   cr.top  + Math.min(160, cr.height * 0.3),
      paletteRect:          { left: ir.left, top: ir.top, width: ir.width, height: ir.height },
      paletteContainerRect: { left: pr.left, top: pr.top, width: pr.width, height: pr.height },
      canvasRect:           { left: cr.left, top: cr.top, width: cr.width, height: cr.height },
      otherPaletteRects,
    });
    return true;
  }, [stage.paletteType]);

  useEffect(() => {
    setDragPos(null);
    observerRef.current?.disconnect();

    const rafId = requestAnimationFrame(() => {
      if (measure()) return;
      // 要素がまだ DOM にない場合は MutationObserver で出現を待つ
      const observer = new MutationObserver(() => {
        if (measure()) observer.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      observerRef.current = observer;
    });

    window.addEventListener('resize', measure);
    return () => {
      cancelAnimationFrame(rafId);
      observerRef.current?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, stageIndex]);

  const vw = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;

  // パレットはコンテナ全体をドラッグ可能エリアとしてブロッカーから除外
  const blockers = dragPos
    ? buildBlockers(dragPos.paletteContainerRect, dragPos.canvasRect, vw, vh)
    : [];

  return createPortal(
    <>
      {/* Visual overlay – SVG mask with holes for palette + canvas */}
      <svg
        style={{
          position: 'fixed', top: 0, left: 0,
          width: '100vw', height: '100vh',
          zIndex: 40, pointerEvents: 'none',
          overflow: 'visible',
        }}
      >
        <defs>
          <mask id="tour-spotlight-mask">
            <rect width="100%" height="100%" fill="white" />
            {dragPos && (
              <>
                <rect
                  x={dragPos.paletteRect.left - 6} y={dragPos.paletteRect.top - 6}
                  width={dragPos.paletteRect.width + 12} height={dragPos.paletteRect.height + 12}
                  fill="black" rx="10"
                />
                <rect
                  x={dragPos.canvasRect.left - 6} y={dragPos.canvasRect.top - 6}
                  width={dragPos.canvasRect.width + 12} height={dragPos.canvasRect.height + 12}
                  fill="black" rx="10"
                />
              </>
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-spotlight-mask)" />

        {/* Dashed trajectory line */}
        {dragPos && (
          <line
            x1={dragPos.startX} y1={dragPos.startY}
            x2={dragPos.endX}   y2={dragPos.endY}
            style={{ stroke: 'var(--tour-drag-dash)' }}
            strokeWidth="2.5"
            strokeDasharray="9 6"
            strokeLinecap="round"
          />
        )}
      </svg>

      {/* Pointer-event blockers for dark areas */}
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

      {/* 対象外パレットアイテムの個別ブロッカー（ドラッグ不可にする） */}
      {dragPos && dragPos.otherPaletteRects.map((r, i) => (
        <div
          key={`other-${i}`}
          style={{
            position: 'fixed',
            top: r.top, left: r.left,
            width: r.width, height: r.height,
            zIndex: 42,
            pointerEvents: 'all',
            cursor: 'not-allowed',
          }}
        />
      ))}

      {/* Animated block card */}
      {dragPos && <DragBlockCard pos={dragPos} stage={stage} />}

      {/* Instruction tooltip */}
      <DraggableTourPanel key={stageIndex} stepLabel={`${stageIndex + 1} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 4 }}>
          <span style={{ fontWeight: 600 }}>{stage.emoji} {stage.label}</span>をキャンバスへドラッグして配置してみましょう
        </p>
        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>
          ブロックパレットからドラッグ＆ドロップで追加できます
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 12, color: '#9ca3af' }}>
          </span>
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
