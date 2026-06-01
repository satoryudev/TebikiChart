// シナリオデータモデルの単一ソース（single source of truth）。
// エディタ（src/）と埋め込みランタイム（embed/）の両方がここを再エクスポートして参照する。
// プラットフォーム固有の拡張は各 types.ts 側に置く（src: Tailwind クラスマップ / embed: DocumentPreviewBlock）。

export type BlockType = 'start' | 'end' | 'speech' | 'input-spotlight' | 'branch'

export type CharacterMood = 'normal' | 'happy' | 'thinking'

export interface StartBlock {
  id: string
  type: 'start'
  message?: string
  characterMood?: CharacterMood
  nextId: string | null
}

export interface EndBlock {
  id: string
  type: 'end'
  message?: string
  characterMood?: CharacterMood
}

export interface SpeechBlock {
  id: string
  type: 'speech'
  message: string
  characterMood?: CharacterMood
  nextId: string | null
}

/** 機能1: 画面暗転＋スポットライト（入力フォーム／ボタン／汎用要素を共用） */
export interface InputSpotlightBlock {
  id: string
  type: 'input-spotlight'
  message: string
  targetId: string
  targetLabel: string
  nextId: string | null
  /** 対象要素の種別: 'input'（入力フォーム強調）| 'button'（スポットライト強調）| 'element'（汎用要素強調）。省略時は 'input' */
  targetType?: 'input' | 'button' | 'element'
  validationPattern?: string
  errorMessage?: string
  /** 書類プレビュー設定（省略時はプレビューなし） */
  documentType?: string
  buttonLabel?: string
}

export type BranchOptionColor =
  | 'red' | 'orange' | 'amber' | 'yellow' | 'lime' | 'green'
  | 'cyan' | 'blue' | 'indigo' | 'purple' | 'pink' | 'white'

export interface BranchOption {
  id: string
  label: string
  color: BranchOptionColor
  nextId: string | null
}

export interface BranchBlock {
  id: string
  type: 'branch'
  question: string
  options: BranchOption[]
  /** 分岐後の合流先（どちらのパスも終わったら進むメインフローのブロック） */
  nextId: string | null
}

export type Block =
  | StartBlock
  | EndBlock
  | SpeechBlock
  | InputSpotlightBlock
  | BranchBlock

export interface Scenario {
  id: string
  title: string
  category: 'moving' | 'mynumber' | 'tax' | 'childcare'
  blocks: Block[]
  startBlockId: string | null
  totalSteps?: number
  previewUrl?: string
  completedAt?: string
  createdAt: string
  updatedAt: string
}
