'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

export function CompletionOverlay({ onDismiss }: { onDismiss: () => void }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisible(true), 30); return () => clearTimeout(t); }, []);

  return createPortal(
    <div
      style={{
        position: 'fixed', inset: 0, zIndex: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.55)',
        transition: 'opacity 0.3s',
        opacity: visible ? 1 : 0,
      }}
    >
      <div
        style={{
          background: 'white',
          borderRadius: 24,
          boxShadow: '0 24px 64px rgba(0,0,0,0.25)',
          padding: '36px 32px',
          width: 340,
          textAlign: 'center',
          transform: visible ? 'scale(1)' : 'scale(0.92)',
          transition: 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1), opacity 0.3s',
          opacity: visible ? 1 : 0,
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 12 }}>🎉</div>
        <p style={{ fontSize: 18, fontWeight: 700, color: '#111827', marginBottom: 8 }}>
          チュートリアル完了！
        </p>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.7, marginBottom: 8 }}>
          すべてのステップをお疲れ様でした。<br />
          基本操作はバッチリです！
        </p>
        <p style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.7, marginBottom: 24 }}>
          あとは自由にブロックを組み合わせて、<br />
          あなただけのチュートリアルを作ってみましょう。<br />
          応援しています 🚀
        </p>
        <button
          onClick={onDismiss}
          style={{
            background: '#2563eb',
            color: 'white',
            border: 'none',
            borderRadius: 12,
            padding: '10px 32px',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            width: '100%',
          }}
        >
          はじめる
        </button>
      </div>
    </div>,
    document.body
  );
}
