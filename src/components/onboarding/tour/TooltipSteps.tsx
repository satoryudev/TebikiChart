'use client';

import { MouseEvent as ReactMouseEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  DOMRect2,
  MENU_STEP_INDEX,
  TOTAL_STEPS,
  TOUR_STEPS,
  buildBlockers,
  getTourPanelPos,
  setTourPanelPos,
} from './constants';

export function TooltipSteps({
  step, displayOffset = 0, onNext, onSkip, onComplete,
}: {
  step: number; displayOffset?: number; onNext: () => void; onSkip: () => void; onComplete: () => void;
}) {
  const [rect, setRect] = useState<DOMRect2 | null>(null);
  const [visible, setVisible] = useState(false);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const posAppliedRef = useRef(false); // 現ステップで位置を確定済みか
  const currentStep = TOUR_STEPS[step];
  const advance = step < TOUR_STEPS.length - 1 ? onNext : onComplete;

  const updateRect = useCallback(() => {
    const el = document.getElementById(currentStep.targetId);
    if (!el) return;
    const r = el.getBoundingClientRect();
    setRect({ top: r.top, left: r.left, width: r.width, height: r.height });
  }, [currentStep.targetId]);

  // ステップ変化時: フラグをリセット
  useEffect(() => {
    posAppliedRef.current = false;
    setVisible(false);
    dragOffsetRef.current = { x: 0, y: 0 };
    const t = setTimeout(() => { updateRect(); setVisible(true); }, 50);
    return () => clearTimeout(t);
  }, [step, updateRect]);

  useEffect(() => {
    window.addEventListener('resize', updateRect);
    // ResizeDivider はウィンドウリサイズを発火しないため ResizeObserver で補完
    // ターゲット要素自体 (内部 ResizeDivider によるリサイズ) と
    // preview-iframe (外部 ResizeDivider によるリサイズ) の両方を監視する
    const ro = new ResizeObserver(updateRect);
    const targetEl = document.getElementById(currentStep.targetId);
    const iframeEl = document.getElementById('preview-iframe');
    targetEl && ro.observe(targetEl);
    iframeEl && ro.observe(iframeEl);
    return () => { window.removeEventListener('resize', updateRect); ro.disconnect(); };
  }, [updateRect, currentStep.targetId]);

  // waitForClick: ターゲット要素のクリックで自動進行
  useEffect(() => {
    if (!currentStep.waitForClick) return;
    const el = document.getElementById(currentStep.targetId);
    if (!el) return;
    el.addEventListener('click', advance);
    return () => el.removeEventListener('click', advance);
  }, [currentStep.waitForClick, currentStep.targetId, advance]);

  // waitForClickIn: 指定コンテナ内の子クリックで自動進行
  useEffect(() => {
    if (!currentStep.waitForClickIn) return;
    const el = document.getElementById(currentStep.waitForClickIn);
    if (!el) return;
    el.addEventListener('click', advance);
    return () => el.removeEventListener('click', advance);
  }, [currentStep.waitForClickIn, advance]);

  // waitForClickIn: パルスリング用の rect を計測
  const [clickInRect, setClickInRect] = useState<DOMRect2 | null>(null);
  useEffect(() => {
    if (!currentStep.waitForClickIn) { setClickInRect(null); return; }
    const measure = () => {
      const el = document.getElementById(currentStep.waitForClickIn!);
      if (!el) return;
      const r = el.getBoundingClientRect();
      setClickInRect({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    // ResizeDivider はウィンドウリサイズを発火しないため ResizeObserver で補完
    const iframeEl = document.getElementById('preview-iframe');
    const ro = iframeEl ? new ResizeObserver(measure) : null;
    iframeEl && ro?.observe(iframeEl);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); ro?.disconnect(); };
  }, [step, currentStep.waitForClickIn]);

  // rect 確定後に位置を DOM に適用（_tourPanelPos 優先、なければターゲット相対位置）
  useLayoutEffect(() => {
    if (!rect || !tooltipRef.current || posAppliedRef.current) return;
    posAppliedRef.current = true;
    const el = tooltipRef.current;
    const TW2 = 256, TH2 = 140;
    const tourPanelPos = getTourPanelPos();
    if (tourPanelPos) {
      el.style.top  = `${tourPanelPos.top}px`;
      el.style.left = `${tourPanelPos.left}px`;
    } else {
      let tT: number, tL: number;
      if (currentStep.position === 'bottom') {
        tT = rect.top + rect.height + 16;
        tL = rect.left + rect.width / 2 - TW2 / 2;
      } else {
        tT = rect.top;
        tL = currentStep.position === 'right'
          ? rect.left + rect.width + 16
          : rect.left - TW2 - 16;
      }
      if (tT + TH2 > window.innerHeight - 16) tT = window.innerHeight - TH2 - 16;
      if (tT < 8) tT = 8;
      el.style.top  = `${tT}px`;
      el.style.left = `${tL}px`;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rect]);

  // Direct DOM drag — top/left を直接操作
  const handleDragStart = useCallback((e: ReactMouseEvent) => {
    e.preventDefault();
    const el = tooltipRef.current;
    if (!el) return;
    const baseLeft = parseFloat(el.style.left) || 0;
    const baseTop  = parseFloat(el.style.top)  || 0;
    const mouseStartX = e.clientX;
    const mouseStartY = e.clientY;
    el.style.transition = 'none';
    el.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';
    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - mouseStartX;
      const dy = ev.clientY - mouseStartY;
      el.style.left = `${baseLeft + dx}px`;
      el.style.top  = `${baseTop  + dy}px`;
    };
    const onUp = () => {
      // ドラッグ終了時に位置を保存 → 次ステップへ引き継ぐ
      setTourPanelPos({
        left: parseFloat(el.style.left),
        top:  parseFloat(el.style.top),
      });
      el.style.transition = '';
      el.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, []);

  if (!rect) return null;

  const PAD = 8, TW = 256;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const blockers = !currentStep.noSpotlight
    ? buildBlockers(
        { left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 },
        { left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2 },
        vw, vh,
      )
    : [];

  return createPortal(
    <>
      {!currentStep.noSpotlight && (
        <div
          className="fixed z-40 rounded-lg pointer-events-none transition-all duration-300"
          style={{
            top: rect.top - PAD, left: rect.left - PAD,
            width: rect.width + PAD * 2, height: rect.height + PAD * 2,
            boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)',
          }}
        />
      )}
      {/* ハイライト範囲外のポインターイベントをブロック */}
      {blockers.map((b, i) => (
        <div key={i} style={{ position: 'fixed', top: b.top, left: b.left, width: b.width, height: b.height, zIndex: 41, pointerEvents: 'all' }} />
      ))}
      {/* waitForClickIn: エラーリストなど子クリック待ちのパルスリング */}
      {clickInRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top:    clickInRect.top    - 4,
            left:   clickInRect.left   - 4,
            width:  clickInRect.width  + 8,
            height: clickInRect.height + 8,
            borderRadius: 8,
            border: '2px solid rgba(59,130,246,0.9)',
            zIndex: 55,
            pointerEvents: 'none',
          }}
        />
      )}
      <div
        ref={tooltipRef}
        onMouseDown={handleDragStart}
        className={`fixed z-50 bg-white dark:bg-gray-800 rounded-xl shadow-2xl p-4 cursor-grab select-none transition-opacity duration-200 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ width: TW }}
      >
        {/* ドラッグハンドルヘッダー */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-gray-300 dark:text-gray-600 text-xs leading-none">⠿</span>
          <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-2 py-0.5 rounded-full">
            ステップ {MENU_STEP_INDEX + 1 + step + 1 + displayOffset} / {TOTAL_STEPS}
          </span>
        </div>
        <p className="text-sm text-gray-700 dark:text-gray-200 mb-3 leading-relaxed">
          {currentStep.message}
        </p>
        <div
          className="flex justify-end items-center gap-2"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <button
            onClick={onSkip}
            className="text-xs text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-colors px-1 cursor-pointer select-auto"
          >
            スキップ
          </button>
          {!currentStep.waitForClick && !currentStep.waitForClickIn && (
            <button
              onClick={advance}
              className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded-lg transition-colors cursor-pointer select-auto"
            >
              {step < TOUR_STEPS.length - 1 ? '次へ →' : '完了'}
            </button>
          )}
        </div>
      </div>
    </>,
    document.body
  );
}
