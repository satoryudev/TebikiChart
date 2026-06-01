// データモデルは common/scenario.ts を単一ソースとして再エクスポートする。
// このファイルには embed（埋め込みランタイム）固有の拡張のみを置く。
export * from '../common/scenario'

/** ランタイム専用: 書類プレビューモーダルの入力形（Block union には含めない） */
export interface DocumentPreviewBlock {
  id: string
  type: 'document-preview'
  message: string
  targetId: string
  targetLabel: string
  documentType: 'mynumber-card' | 'receipt' | 'residence-certificate' | 'custom' | (string & {})
  previewImageUrl?: string
  buttonLabel?: string
  nextId: string | null
}
