'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTheme } from '@/hooks/useTheme';
import { Rect4, THEME_STEP_DISPLAY, TOTAL_STEPS, buildBlockers } from '../constants';
import { DraggableTourPanel } from '../DraggableTourPanel';

type ThemeSubPhase = 'first' | 'second';

export default function InteractiveThemeStep({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const [subPhase, setSubPhase] = useState<ThemeSubPhase>('first');
  const [btnRect, setBtnRect]   = useState<Rect4 | null>(null);
  const advancedRef = useRef(false);
  const { isDark } = useTheme();

  const measure = useCallback(() => {
    const el = document.getElementById('theme-toggle-btn');
    if (!el) return;
    const r = el.getBoundingClientRect();
    setBtnRect({ left: r.left, top: r.top, width: r.width, height: r.height });
  }, []);

  useEffect(() => {
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); };
  }, [measure]);

  useEffect(() => {
    const el = document.getElementById('theme-toggle-btn');
    if (!el) return;
    const handleClick = () => {
      if (subPhase === 'first') {
        setSubPhase('second');
        requestAnimationFrame(measure);
      } else {
        if (advancedRef.current) return;
        advancedRef.current = true;
        onNext();
      }
    };
    el.addEventListener('click', handleClick);
    return () => el.removeEventListener('click', handleClick);
  }, [subPhase, onNext, measure]);

  const vw = typeof window !== 'undefined' ? window.innerWidth  : 0;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 0;
  const PAD = 6;
  const TW  = 240;

  const blockers = btnRect
    ? buildBlockers(
        { left: btnRect.left - PAD, top: btnRect.top - PAD, width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2 },
        { left: btnRect.left - PAD, top: btnRect.top - PAD, width: btnRect.width + PAD * 2, height: btnRect.height + PAD * 2 },
        vw, vh,
      )
    : [];

  // ツールチップをボタンの真下・右揃えで表示
  const tTop  = btnRect ? btnRect.top + btnRect.height + 12 : undefined;
  const tLeft = btnRect ? Math.max(8, btnRect.left + btnRect.width - TW) : undefined;

  return createPortal(
    <>
      {/* step14: 画面全体の明度を保つためオーバーレイなし、ボタン以外のクリックのみブロック */}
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

      <DraggableTourPanel initialTop={tTop} initialLeft={tLeft} width={TW} stepLabel={`${THEME_STEP_DISPLAY} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 4 }}>
          {subPhase === 'first'
            ? isDark
              ? <>このボタンはライトモードに変更するボタンです。☀️ クリックして<span style={{ fontWeight: 600 }}>ライトモード</span>に切り替えてみましょう</>
              : <>このボタンはダークモードに変更するボタンです。🌙 クリックして<span style={{ fontWeight: 600 }}>ダークモード</span>に切り替えてみましょう</>
            : isDark
              ? <>☀️ もう一度クリックすると元の画面に戻ります</>
              : <>🌙 もう一度クリックすると元の画面に戻ります</>
          }
        </p>
        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>
          画面右上のボタンでいつでも切り替えられます
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
