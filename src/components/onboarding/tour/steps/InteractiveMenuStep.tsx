'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEditorStore } from '@/store/editorStore';
import { MENU_STEP_INDEX, Rect4, TOTAL_STEPS, buildBlockers } from '../constants';
import { DraggableTourPanel } from '../DraggableTourPanel';

type MenuSubPhase = 'button' | 'panel';

export default function InteractiveMenuStep({
  onNext,
  onSkip,
}: {
  onNext: () => void;
  onSkip: () => void;
}) {
  const selectedBlockId    = useEditorStore((s) => s.selectedBlockId);
  const setSelectedBlockId = useEditorStore((s) => s.setSelectedBlockId);
  const [subPhase,   setSubPhase]   = useState<MenuSubPhase>('button');
  const [btnRect,     setBtnRect]    = useState<Rect4 | null>(null);
  const [panelRect,   setPanelRect]  = useState<Rect4 | null>(null);
  const [previewRect, setPreviewRect] = useState<Rect4 | null>(null);
  const targetBlockIdRef = useRef<string | null>(null);

  // マウント時に選択をリセット（reorder ステップ中に選択されていた場合に備えて）
  useEffect(() => {
    setSelectedBlockId(null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2番目のブロック全体の位置を計測
  const measureBtn = useCallback(() => {
    const blockEls    = document.querySelectorAll<HTMLElement>('[data-block-id]');
    const secondBlock = blockEls[1];
    if (!secondBlock) { setTimeout(measureBtn, 200); return; }
    targetBlockIdRef.current = secondBlock.dataset.blockId ?? null;
    const r = secondBlock.getBoundingClientRect();
    setBtnRect({ left: r.left, top: r.top, width: r.width, height: r.height });
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(measureBtn);
    window.addEventListener('resize', measureBtn);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measureBtn); };
  }, [measureBtn]);

  // ⋮ クリック検出 → panel フェーズへ
  useEffect(() => {
    if (subPhase !== 'button') return;
    if (!selectedBlockId) return;
    if (targetBlockIdRef.current && selectedBlockId !== targetBlockIdRef.current) return;
    setSubPhase('panel');
  }, [selectedBlockId, subPhase]);

  // block-editor パネルとプレビューペインの位置を計測（panel フェーズ遷移後）
  const measurePanel = useCallback(() => {
    const el = document.getElementById('block-editor');
    if (!el) { setTimeout(measurePanel, 100); return; }
    const r = el.getBoundingClientRect();
    setPanelRect({ left: r.left, top: r.top, width: r.width, height: r.height });
    const el2 = document.getElementById('preview-iframe');
    if (el2) {
      const r2 = el2.getBoundingClientRect();
      setPreviewRect({ left: r2.left, top: r2.top, width: r2.width, height: r2.height });
    }
  }, []);

  useEffect(() => {
    if (subPhase !== 'panel') return;
    // ダブル rAF: block-editor の React 再レンダリング完了を待つ
    let inner = 0;
    const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(measurePanel); });
    window.addEventListener('resize', measurePanel);
    return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); window.removeEventListener('resize', measurePanel); };
  }, [subPhase, measurePanel]);


  const vw = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;

  // ── phase: button ──────────────────────────────────────────────────────────
  if (subPhase === 'button') {
    const MASK_PAD = 6;
    const blockers  = btnRect ? buildBlockers(btnRect, btnRect, vw, vh) : [];

    return createPortal(
      <>
        {/* Overlay: 2番目のブロック全体を露出 */}
        <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 40, pointerEvents: 'none', overflow: 'visible' }}>
          <defs>
            <mask id="tour-menu-btn-mask">
              <rect width="100%" height="100%" fill="white" />
              {btnRect && (
                <rect
                  x={btnRect.left - MASK_PAD} y={btnRect.top - MASK_PAD}
                  width={btnRect.width + MASK_PAD * 2} height={btnRect.height + MASK_PAD * 2}
                  fill="black" rx="10"
                />
              )}
            </mask>
          </defs>
          <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-menu-btn-mask)" />
        </svg>

        {/* ブロック以外をブロック */}
        {blockers.map((b, i) => (
          <div key={i} style={{ position: 'fixed', top: b.top, left: b.left, width: b.width, height: b.height, zIndex: 41, pointerEvents: 'all' }} />
        ))}

        {/* パルスリング */}
        {btnRect && (
          <div
            className="animate-tour-pulse"
            style={{
              position: 'fixed',
              top:    btnRect.top    - MASK_PAD,
              left:   btnRect.left   - MASK_PAD,
              width:  btnRect.width  + MASK_PAD * 2,
              height: btnRect.height + MASK_PAD * 2,
              borderRadius: 10,
              border: '2px solid rgba(59,130,246,0.9)',
              zIndex: 42,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* 説明ツールチップ */}
        <DraggableTourPanel stepLabel={`${MENU_STEP_INDEX + 1} / ${TOTAL_STEPS}`}>
          <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 4 }}>
            右上の <span style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 16 }}>⋮</span> をクリック、またはブロックをダブルクリックして設定を開いてみましょう
          </p>
          <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>
            ブロックのテキストや表示設定を変更できます
          </p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
          </div>
        </DraggableTourPanel>
      </>,
      document.body
    );
  }

  // ── phase: panel ──────────────────────────────────────────────────────────
  const PANEL_PAD  = 8;
  const panelBlockers = (panelRect && previewRect)
    ? buildBlockers(panelRect, previewRect, vw, vh)
    : panelRect
    ? buildBlockers(panelRect, panelRect, vw, vh)
    : [];

  return createPortal(
    <>
      {/* Overlay: block-editor パネルとプレビューを露出 */}
      <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 40, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <mask id="tour-panel-mask">
            <rect width="100%" height="100%" fill="white" />
            {panelRect && (
              <rect
                x={panelRect.left - PANEL_PAD} y={panelRect.top - PANEL_PAD}
                width={panelRect.width + PANEL_PAD * 2} height={panelRect.height + PANEL_PAD * 2}
                fill="black" rx="10"
              />
            )}
            {previewRect && (
              <rect
                x={previewRect.left - PANEL_PAD} y={previewRect.top - PANEL_PAD}
                width={previewRect.width + PANEL_PAD * 2} height={previewRect.height + PANEL_PAD * 2}
                fill="black" rx="10"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.55)" mask="url(#tour-panel-mask)" />
      </svg>

      {/* パネル・プレビュー以外をブロック */}
      {panelBlockers.map((b, i) => (
        <div key={i} style={{ position: 'fixed', top: b.top, left: b.left, width: b.width, height: b.height, zIndex: 41, pointerEvents: 'all' }} />
      ))}

      {/* パルスリング（ブロック設定） */}
      {panelRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top:    panelRect.top    - PANEL_PAD,
            left:   panelRect.left   - PANEL_PAD,
            width:  panelRect.width  + PANEL_PAD * 2,
            height: panelRect.height + PANEL_PAD * 2,
            borderRadius: 10,
            border: '2px solid rgba(59,130,246,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* パルスリング（プレビュー） */}
      {previewRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top:    previewRect.top    - PANEL_PAD,
            left:   previewRect.left   - PANEL_PAD,
            width:  previewRect.width  + PANEL_PAD * 2,
            height: previewRect.height + PANEL_PAD * 2,
            borderRadius: 10,
            border: '2px solid rgba(99,102,241,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 説明ツールチップ */}
      <DraggableTourPanel stepLabel={`${MENU_STEP_INDEX + 1} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 4 }}>
          ブロックの<span style={{ fontWeight: 600 }}>テキストや設定</span>をここで編集できます
        </p>
        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>
          ブロックで設定した内容はプレビュー画面で確認できます
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
            <button onClick={onNext} style={{ fontSize: 12, background: '#2563eb', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', padding: '4px 12px' }}>次へ →</button>
          </div>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
