'use client';

import React, { CSSProperties, MouseEvent as ReactMouseEvent, useCallback, useLayoutEffect, useRef } from 'react';
import { getTourPanelPos, setTourPanelPos } from './constants';

/**
 * チュートリアル全フェーズで共有するドラッグ移動可能な指示パネル。
 * ドラッグ後の位置は次のステップでも引き継がれる。
 */
export function DraggableTourPanel({
  children,
  initialBottom,
  initialLeft,
  initialTop,
  width = 300,
  stepLabel,
}: {
  children: React.ReactNode;
  initialBottom?: number;
  initialLeft?: number;
  initialTop?: number;
  width?: number;
  stepLabel?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  // props をマウント時の値として ref に保持（再レンダー後も初期値を参照できるようにする）
  const initTopRef    = useRef(initialTop);
  const initLeftRef   = useRef(initialLeft);
  const initBottomRef = useRef(initialBottom);

  // マウント直後（ペイント前）に位置を確定させる
  // React の style prop には top/left/bottom/transform を含めないことで
  // 親コンポーネントの再レンダーによる上書きを防ぐ
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!el) return;

    const tourPanelPos = getTourPanelPos();
    if (tourPanelPos && tourPanelPos.top > 8) {
      // 前ステップでドラッグ済みの位置を引き継ぐ
      el.style.top       = `${tourPanelPos.top}px`;
      el.style.left      = `${tourPanelPos.left}px`;
    } else if (initTopRef.current !== undefined && initTopRef.current > 8) {
      // 計算済み top/left で配置
      el.style.top  = `${initTopRef.current}px`;
      el.style.left = `${initLeftRef.current ?? 0}px`;
    } else {
      // 画面下部中央に配置
      const bottom = initBottomRef.current ?? 32;
      el.style.top  = `${window.innerHeight - bottom - el.offsetHeight}px`;
      el.style.left = `${window.innerWidth  / 2 - width / 2}px`;
    }
    el.style.bottom    = 'auto';
    el.style.transform = 'none';

    // アンマウント時に現在位置を保存 → 次ステップで引き継ぐ
    return () => {
      const left = parseFloat(el.style.left);
      const top  = parseFloat(el.style.top);
      if (!isNaN(left) && !isNaN(top)) {
        setTourPanelPos({ left, top });
      }
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMouseDown = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const el = panelRef.current;
    if (!el) return;

    // 現在の実際の位置を取得して top/left に固定
    const rect = el.getBoundingClientRect();
    el.style.top       = `${rect.top}px`;
    el.style.left      = `${rect.left}px`;
    el.style.bottom    = 'auto';
    el.style.transform = 'none';

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startLeft   = rect.left;
    const startTop    = rect.top;

    el.style.transition = 'none';
    el.style.cursor = 'grabbing';
    document.body.style.userSelect = 'none';

    const onMove = (ev: MouseEvent) => {
      el.style.left = `${startLeft + ev.clientX - startMouseX}px`;
      el.style.top  = `${startTop  + ev.clientY - startMouseY}px`;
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
      window.removeEventListener('mouseup',  onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',  onUp);
  }, []);

  // 位置プロパティ（top/left/bottom/transform）は useLayoutEffect で設定するため
  // style prop には含めない（含めると親の再レンダーで上書きされる）
  const baseStyle: CSSProperties = {
    position: 'fixed',
    zIndex: 44,
    width,
    pointerEvents: 'auto',
    background: 'white',
    borderRadius: 16,
    boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
    padding: 16,
    cursor: 'grab',
  };

  return (
    <div ref={panelRef} style={baseStyle} onMouseDown={handleMouseDown}>
      {/* ドラッグハンドル＋ステップ番号 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8, userSelect: 'none' }}>
        <span style={{ color: '#d1d5db', fontSize: 12 }}>⠿</span>
        {stepLabel && (
          <span style={{ fontSize: 11, fontWeight: 700, color: '#2563eb', background: '#eff6ff', padding: '2px 8px', borderRadius: 9999 }}>
            ステップ {stepLabel}
          </span>
        )}
      </div>
      {children}
    </div>
  );
}
