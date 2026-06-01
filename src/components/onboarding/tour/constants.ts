// ─── Tour steps (tooltip phase) ────────────────────────────────────────────

export interface TourStep {
  targetId: string;
  message: string;
  position: 'left' | 'right' | 'bottom';
  waitForClick?: boolean;       // ターゲット要素クリックで自動進行（"次へ" ボタン非表示）
  waitForClickIn?: string;      // 指定 id の子要素クリックで自動進行（パルスリング付き）
  noSpotlight?: boolean;        // スポットライトオーバーレイを省略（要素自身がモーダルの場合など）
  transitionToField?: boolean;  // このステップ後に 'field' フェーズへ遷移
  transitionToTheme?: boolean;  // このステップ後に 'theme' フェーズへ遷移
}

export const TOUR_STEPS: TourStep[] = [
  {
    targetId: 'validation-dialog',
    message: 'ブロックの設定が未完了の場合、実行できません。エラー項目をクリックして該当ブロックへジャンプしてみましょう。',
    position: 'right',
    noSpotlight: true,
    waitForClickIn: 'validation-issues-list',
    transitionToField: true,
  },
  {
    targetId: 'validation-badge-btn',
    message: 'シナリオチェックボタンでエラーや警告を常に確認できます。「✓ 問題なし」になると実行可能です。修正後は再度実行してみましょう。',
    position: 'bottom',
    transitionToTheme: true,
  },
  {
    targetId: 'preview-toolbar',
    message: '完成したらここからHTMLへの書き出しや埋め込みコードの取得、JSONの保存・インポートができます。',
    position: 'bottom',
  },
];

// ─── Drag stages ───────────────────────────────────────────────────────────

export const DRAG_STAGES = [
  {
    paletteType: 'speech',
    emoji: '💬',
    label: '吹き出し',
    color: { bg: '#eff6ff', border: '#93c5fd', text: '#1e40af' },
  },
  {
    paletteType: 'input-spotlight',
    emoji: '✏️',
    label: 'スポットライト',
    color: { bg: '#eef2ff', border: '#a5b4fc', text: '#3730a3' },
  },
] as const;

export const REORDER_STEP_INDEX  = DRAG_STAGES.length;                                // display: 3
export const MENU_STEP_INDEX     = DRAG_STAGES.length + 1;                            // display: 4
// fill 2nd=5, hint 3rd=6, fill 3rd=7
export const RIBBON_STEP_DISPLAY       = DRAG_STAGES.length + 1 + 3 + 1;                       // display: 8
export const SPEECH_CLEAR_STEP_DISPLAY  = RIBBON_STEP_DISPLAY + 1;                               // display: 9
export const RUN_PREVIEW_STEP_DISPLAY   = SPEECH_CLEAR_STEP_DISPLAY + 1;                         // display: 10
export const FIELD_STEP_INDEX           = DRAG_STAGES.length + 1 + 3 + 1 + 1 + 1 + 2;           // display: 13
export const TOTAL_STEPS                = DRAG_STAGES.length + 1 + 1 + 2 + 1 + 1 + 1 + 1 + TOUR_STEPS.length + 1 + 1; // 2+1+1+2+1+1+1+1+3+1+1 = 15
export const THEME_STEP_DISPLAY        = TOTAL_STEPS - 1; // 13

// ─── easing ────────────────────────────────────────────────────────────────

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// ─── Types ─────────────────────────────────────────────────────────────────

export interface Rect4 { left: number; top: number; width: number; height: number }
export interface DragPos {
  startX: number; startY: number;
  endX: number;   endY: number;
  paletteRect: Rect4;          // 対象ブロックのみ（ハイライト用）
  paletteContainerRect: Rect4; // パレット全体（ブロッカー除外用）
  canvasRect: Rect4;
  otherPaletteRects: Rect4[];  // 対象外パレットアイテム（個別ブロック用）
}

// ─── Animated block card (requestAnimationFrame) ──────────────────────────

export type DragStage = typeof DRAG_STAGES[number];

// ─── Interactive ribbon step (step 8) ────────────────────────────────────────

export const RIBBON_ITEMS = [
  {
    targetId: 'preview-run-btn',
    message: '▶ 実行ボタンを押すとシナリオが起動します。クリックしてプレビューで動作を確認してみましょう。',
    waitForClick: true,
    clickAdvances: false,
  },
  {
    targetId: 'preview-stop-btn',
    message: '実行中のシナリオを停止します。シナリオの確認が終わったら停止してみましょう。',
    waitForClick: false,
    clickAdvances: true,
  },
  {
    targetId: 'preview-open-btn',
    message: 'ローカルの HTML ファイルを開いてプレビューに表示できます。',
    waitForClick: false,
    clickAdvances: false,
  },
] as const;

// ─── Interactive field step (step 7) ──────────────────────────────────────────

export const FIELD_CONFIG: Record<string, { targetId: string; secondTargetId?: string; message: string; fillMessage?: string; sub: string }> = {
  speech: {
    targetId: 'speech-editor-message',
    message: '再びセリフを入力してみましょう。',
    fillMessage: 'セリフを入力してみましょう。',
    sub: 'メッセージはプレビューで吹き出しとして表示されます。',
  },
  'input-spotlight': {
    targetId: 'spotlight-editor-target',
    secondTargetId: 'preview-iframe',
    message: 'プレビューから対象要素を選択してください。',
    sub: '選択した要素がスポットライトで強調表示されます。',
  },
};

/** Build blocking divs that cover everything OUTSIDE the two highlight rects */
export function buildBlockers(
  pr: { left: number; top: number; width: number; height: number },
  cr: { left: number; top: number; width: number; height: number },
  vw: number,
  vh: number,
) {
  const minTop    = Math.min(pr.top, cr.top);
  const maxBottom = Math.max(pr.top + pr.height, cr.top + cr.height);
  const minLeft   = Math.min(pr.left, cr.left);
  const maxRight  = Math.max(pr.left + pr.width, cr.left + cr.width);

  return [
    { top: 0,          left: 0,       width: vw,            height: minTop            }, // top
    { top: maxBottom,  left: 0,       width: vw,            height: vh - maxBottom    }, // bottom
    { top: minTop,     left: 0,       width: minLeft,       height: maxBottom - minTop }, // left
    { top: minTop,     left: maxRight, width: vw - maxRight, height: maxBottom - minTop }, // right
    // gap between palette-right and canvas-left (horizontal between panels)
    ...(pr.left + pr.width < cr.left
      ? [{
          top: minTop,
          left: pr.left + pr.width,
          width: cr.left - (pr.left + pr.width),
          height: maxBottom - minTop,
        }]
      : []),
  ].filter(b => b.width > 0 && b.height > 0);
}

// ─── Tooltip steps (2 onward) ──────────────────────────────────────────────

export interface DOMRect2 { top: number; left: number; width: number; height: number }

// ─── Orchestrator ──────────────────────────────────────────────────────────

export type Phase = 'drag' | 'reorder' | 'menu' | 'fill' | 'block-hint' | 'ribbon' | 'speech-clear' | 'run-preview' | 'tooltip' | 'field' | 'theme';

// ─── Tour state persistence ────────────────────────────────────────────────

export const TOUR_STATE_KEY = 'tebiki-chart_tour_state';

export type TourPersistedState = {
  phase: Phase;
  dragStageIndex: number;
  tooltipStep: number;
  fillPhaseIndex: number;
  fillDoneCount: number;
  hintStepDone: boolean;
  fieldDone: boolean;
  ribbonStepDone: boolean;
  speechClearDone: boolean;
  runPreviewDone: boolean;
  themeStepDone: boolean;
  showCompletion: boolean;
};

export function loadTourState(): Partial<TourPersistedState> | null {
  try {
    const raw = localStorage.getItem(TOUR_STATE_KEY);
    return raw ? (JSON.parse(raw) as TourPersistedState) : null;
  } catch {
    return null;
  }
}

export function saveTourState(s: TourPersistedState): void {
  try {
    localStorage.setItem(TOUR_STATE_KEY, JSON.stringify(s));
  } catch { /* quota exceeded などを無視 */ }
}

// ─── Draggable tour panel ──────────────────────────────────────────────────

// ステップをまたいで位置を引き継ぐためのモジュールレベル変数
let _tourPanelPos: { left: number; top: number } | null = null;

export function getTourPanelPos(): { left: number; top: number } | null {
  return _tourPanelPos;
}

export function setTourPanelPos(pos: { left: number; top: number } | null): void {
  _tourPanelPos = pos;
}
