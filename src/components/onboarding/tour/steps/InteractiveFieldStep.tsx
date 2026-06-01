'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useEditorStore } from '@/store/editorStore';
import { FIELD_CONFIG, FIELD_STEP_INDEX, Rect4, TOTAL_STEPS } from '../constants';
import { DraggableTourPanel } from '../DraggableTourPanel';

export default function InteractiveFieldStep({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const selectedBlockId = useEditorStore((s) => s.selectedBlockId);
  const blocks          = useEditorStore((s) => s.scenario?.blocks ?? []);
  const [fieldRect,  setFieldRect]  = useState<Rect4 | null>(null);
  const [secondRect, setSecondRect] = useState<Rect4 | null>(null);
  const retryRef = useRef(0);
  const onNextRef = useRef(onNext);
  const advancedRef = useRef(false);
  const initialTargetIdRef = useRef<string | null>(null);

  useEffect(() => { onNextRef.current = onNext; }, [onNext]);

  const block  = blocks.find((b) => b.id === selectedBlockId);
  const config = block ? FIELD_CONFIG[block.type] : null;

  // ブロックが切り替わったら状態リセット
  useEffect(() => {
    advancedRef.current = false;
    initialTargetIdRef.current = null;
  }, [block?.id]);

  // 吹き出し: blur / Enter で入力済みなら自動進行
  useEffect(() => {
    if (block?.type !== 'speech') return;
    let cleanup: (() => void) | null = null;

    const attach = (el: HTMLTextAreaElement): void => {
      const tryAdvance = () => {
        if (advancedRef.current) return;
        if (!el.value.trim()) return;
        advancedRef.current = true;
        onNextRef.current();
      };
      const onKeydown = (e: KeyboardEvent) => { if (e.key === 'Enter') tryAdvance(); };
      el.addEventListener('blur', tryAdvance);
      el.addEventListener('keydown', onKeydown);
      cleanup = () => {
        el.removeEventListener('blur', tryAdvance);
        el.removeEventListener('keydown', onKeydown);
      };
    };

    const el = document.getElementById('speech-editor-message') as HTMLTextAreaElement | null;
    if (el) {
      attach(el);
    } else {
      // 要素がまだ DOM にない場合は出現を待つ
      const observer = new MutationObserver(() => {
        const found = document.getElementById('speech-editor-message') as HTMLTextAreaElement | null;
        if (found) { observer.disconnect(); attach(found); }
      });
      observer.observe(document.body, { childList: true, subtree: true });
      cleanup = () => observer.disconnect();
    }

    return () => cleanup?.();
  }, [block?.type]);

  // スポットライト: 初期 targetId を記録
  useEffect(() => {
    if (block?.type !== 'input-spotlight') return;
    if (initialTargetIdRef.current === null) {
      initialTargetIdRef.current = (block as { targetId: string }).targetId ?? '';
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [block?.id]);

  // スポットライト: targetId が空 → 非空に変わったら自動進行
  useEffect(() => {
    if (block?.type !== 'input-spotlight') return;
    if (advancedRef.current) return;
    if (initialTargetIdRef.current === null) return;
    const currentTargetId = (block as { targetId: string }).targetId;
    if (!initialTargetIdRef.current && currentTargetId) {
      advancedRef.current = true;
      onNextRef.current();
    }
  }, [blocks, block?.type]);

  const measure = useCallback(() => {
    if (!config) return;
    const el = document.getElementById(config.targetId);
    if (!el) {
      if (retryRef.current < 20) { retryRef.current++; setTimeout(measure, 100); }
      return;
    }
    const r = el.getBoundingClientRect();
    setFieldRect({ left: r.left, top: r.top, width: r.width, height: r.height });

    if (config.secondTargetId) {
      const el2 = document.getElementById(config.secondTargetId);
      if (el2) {
        const r2 = el2.getBoundingClientRect();
        setSecondRect({ left: r2.left, top: r2.top, width: r2.width, height: r2.height });
      }
    }
  }, [config?.targetId, config?.secondTargetId]);

  useEffect(() => {
    retryRef.current = 0;
    setFieldRect(null);
    setSecondRect(null);
    const id = requestAnimationFrame(measure);
    window.addEventListener('resize', measure);
    // ResizeDivider はウィンドウリサイズを発火しないため ResizeObserver で補完
    // ターゲット要素 (内部 ResizeDivider) と preview-iframe (外部 ResizeDivider) の両方を監視
    const ro = new ResizeObserver(measure);
    const targetEl  = config?.targetId       ? document.getElementById(config.targetId)       : null;
    const secondEl  = config?.secondTargetId ? document.getElementById(config.secondTargetId) : null;
    const iframeEl  = document.getElementById('preview-iframe');
    targetEl  && ro.observe(targetEl);
    secondEl  && secondEl !== iframeEl && ro.observe(secondEl);
    iframeEl  && ro.observe(iframeEl);
    return () => { cancelAnimationFrame(id); window.removeEventListener('resize', measure); ro.disconnect(); };
  }, [measure, config?.targetId, config?.secondTargetId]);

  const PAD = 6;

  return createPortal(
    <>
      {/* Spotlight: フィールド（＋オプションでプレビュー）を露出 */}
      <svg style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', zIndex: 40, pointerEvents: 'none', overflow: 'visible' }}>
        <defs>
          <mask id="tour-field-mask">
            <rect width="100%" height="100%" fill="white" />
            {fieldRect && (
              <rect
                x={fieldRect.left - PAD} y={fieldRect.top - PAD}
                width={fieldRect.width + PAD * 2} height={fieldRect.height + PAD * 2}
                fill="black" rx="8"
              />
            )}
            {secondRect && (
              <rect
                x={secondRect.left - PAD} y={secondRect.top - PAD}
                width={secondRect.width + PAD * 2} height={secondRect.height + PAD * 2}
                fill="black" rx="10"
              />
            )}
          </mask>
        </defs>
        <rect width="100%" height="100%" fill="rgba(0,0,0,0.68)" mask="url(#tour-field-mask)" />
      </svg>

      {/* パルスリング（メイン） */}
      {fieldRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top:    fieldRect.top    - PAD,
            left:   fieldRect.left   - PAD,
            width:  fieldRect.width  + PAD * 2,
            height: fieldRect.height + PAD * 2,
            borderRadius: 8,
            border: '2px solid rgba(59,130,246,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* パルスリング（プレビュー） */}
      {secondRect && (
        <div
          className="animate-tour-pulse"
          style={{
            position: 'fixed',
            top:    secondRect.top    - PAD,
            left:   secondRect.left   - PAD,
            width:  secondRect.width  + PAD * 2,
            height: secondRect.height + PAD * 2,
            borderRadius: 10,
            border: '2px solid rgba(99,102,241,0.9)',
            zIndex: 42,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* 説明ツールチップ */}
      <DraggableTourPanel stepLabel={`${FIELD_STEP_INDEX + 1} / ${TOTAL_STEPS}`}>
        <p style={{ fontSize: 14, color: '#374151', lineHeight: 1.6, marginBottom: 4 }}>
          {config ? config.message : 'ブロックの設定を確認して入力してください。'}
        </p>
        <p style={{ fontSize: 12, color: '#9ca3af', marginBottom: 12 }}>
          {config ? config.sub : '各フィールドを埋めてエラーを修正しましょう。'}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button onClick={onSkip} style={{ fontSize: 12, color: '#9ca3af', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 4px' }}>スキップ</button>
        </div>
      </DraggableTourPanel>
    </>,
    document.body
  );
}
