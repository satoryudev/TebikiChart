'use client';

import { CSSProperties, useEffect, useRef } from 'react';
import { DRAG_STAGES, DragPos, DragStage, Rect4, easeInOutCubic } from './constants';

// ─── Animated block card (requestAnimationFrame) ──────────────────────────

export function DragBlockCard({ pos, stage }: { pos: DragPos; stage: DragStage }) {
  const cardRef  = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);

  // カードサイズ（パレットアイテムと同じ幅感）
  const W = 140;
  const H = 52;

  useEffect(() => {
    const CYCLE      = 2800;
    const PAUSE_FRAC = 0.15;
    const MOVE_FRAC  = 0.80;
    let startTime: number | null = null;

    const animate = (now: number) => {
      if (startTime === null) startTime = now;
      const t = ((now - startTime) % CYCLE) / CYCLE;

      let p: number;
      if (t < PAUSE_FRAC) {
        p = 0;
      } else if (t < MOVE_FRAC) {
        p = easeInOutCubic((t - PAUSE_FRAC) / (MOVE_FRAC - PAUSE_FRAC));
      } else {
        p = 1;
      }

      const x = pos.startX + (pos.endX - pos.startX) * p - W / 2;
      const y = pos.startY + (pos.endY - pos.startY) * p - H / 2;

      if (cardRef.current) {
        cardRef.current.style.left    = `${x}px`;
        cardRef.current.style.top     = `${y}px`;
        // ドラッグ中は少し傾ける
        const rotate = p > 0 && p < 1 ? 4 : 0;
        cardRef.current.style.transform = `rotate(${rotate}deg)`;
        cardRef.current.style.opacity = p === 1 ? '0.5' : '1';
      }

      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [pos.startX, pos.startY, pos.endX, pos.endY]);

  return (
    <div
      ref={cardRef}
      style={{
        position: 'fixed',
        left: pos.startX - W / 2,
        top:  pos.startY - H / 2,
        width: W,
        height: H,
        zIndex: 43,
        borderRadius: 10,
        background: stage.color.bg,
        border: `2px solid ${stage.color.border}`,
        boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '0 12px',
        transformOrigin: 'center center',
        transition: 'transform 0.15s, opacity 0.2s',
      }}
    >
      <span style={{ fontSize: 20 }}>{stage.emoji}</span>
      <span style={{ fontSize: 13, fontWeight: 600, color: stage.color.text }}>
        {stage.label}
      </span>
    </div>
  );
}

// ─── Animated swap cards (for reorder step) ──────────────────────────────────

export function AnimatedSwapCards({
  speechRect,
  spotlightRect,
}: {
  speechRect: Rect4;
  spotlightRect: Rect4;
}) {
  const speechRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);

  const W = 140, H = 52;
  const speechColor  = DRAG_STAGES[0].color;
  const spotColor    = DRAG_STAGES[1].color;

  useEffect(() => {
    const CYCLE          = 3200;
    const FADE_IN_END    = 0.08;
    const PAUSE_END      = 0.18;
    const MOVE_END       = 0.72;
    const FADE_OUT_START = 0.82;
    const FADE_OUT_END   = 0.95;

    let startTime: number | null = null;

    const sX  = speechRect.left   + speechRect.width   / 2;
    const sY  = speechRect.top    + speechRect.height  / 2;
    const spX = spotlightRect.left + spotlightRect.width  / 2;
    const spY = spotlightRect.top  + spotlightRect.height / 2;

    const animate = (now: number) => {
      if (startTime === null) startTime = now;
      const t = ((now - startTime) % CYCLE) / CYCLE;

      // Position progress 0→1
      let p: number;
      if (t < PAUSE_END) {
        p = 0;
      } else if (t < MOVE_END) {
        p = easeInOutCubic((t - PAUSE_END) / (MOVE_END - PAUSE_END));
      } else {
        p = 1;
      }

      // Opacity
      let opacity: number;
      if (t < FADE_IN_END) {
        opacity = t / FADE_IN_END;
      } else if (t < FADE_OUT_START) {
        opacity = 1;
      } else if (t < FADE_OUT_END) {
        opacity = 1 - (t - FADE_OUT_START) / (FADE_OUT_END - FADE_OUT_START);
      } else {
        opacity = 0;
      }

      const rotate = p > 0 && p < 1 ? 4 : 0;

      if (speechRef.current) {
        const x = sX + (spX - sX) * p - W / 2;
        const y = sY + (spY - sY) * p - H / 2;
        speechRef.current.style.left      = `${x}px`;
        speechRef.current.style.top       = `${y}px`;
        speechRef.current.style.transform = `rotate(${rotate}deg)`;
        speechRef.current.style.opacity   = `${opacity}`;
      }

      if (spotlightRef.current) {
        const x = spX + (sX - spX) * p - W / 2;
        const y = spY + (sY - spY) * p - H / 2;
        spotlightRef.current.style.left      = `${x}px`;
        spotlightRef.current.style.top       = `${y}px`;
        spotlightRef.current.style.transform = `rotate(${-rotate}deg)`;
        spotlightRef.current.style.opacity   = `${opacity}`;
      }

      frameRef.current = requestAnimationFrame(animate);
    };

    frameRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frameRef.current);
  }, [speechRect.left, speechRect.top, speechRect.width, speechRect.height,
      spotlightRect.left, spotlightRect.top, spotlightRect.width, spotlightRect.height]);

  const baseStyle = (color: { bg: string; border: string; text: string }): CSSProperties => ({
    position: 'fixed',
    width: W,
    height: H,
    zIndex: 43,
    borderRadius: 10,
    background: color.bg,
    border: `2px solid ${color.border}`,
    boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '0 12px',
    transformOrigin: 'center center',
    opacity: 0,
  });

  return (
    <>
      <div
        ref={speechRef}
        style={{
          ...baseStyle(speechColor),
          left: speechRect.left + speechRect.width  / 2 - W / 2,
          top:  speechRect.top  + speechRect.height / 2 - H / 2,
        }}
      >
        <span style={{ fontSize: 20 }}>💬</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: speechColor.text }}>吹き出し</span>
      </div>
      <div
        ref={spotlightRef}
        style={{
          ...baseStyle(spotColor),
          left: spotlightRect.left + spotlightRect.width  / 2 - W / 2,
          top:  spotlightRect.top  + spotlightRect.height / 2 - H / 2,
        }}
      >
        <span style={{ fontSize: 20 }}>✏️</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: spotColor.text }}>スポットライト</span>
      </div>
    </>
  );
}
