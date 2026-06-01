'use client'

import { useEditorStore } from '@/store/editorStore'

/** 🎯 ピックボタンのみ（テキスト入力欄なし） */
export default function PickOnlyInput({
  value,
  onChange,
  blockId,
  field,
  hint,
  withHash = false,
}: {
  value: string
  onChange: (v: string) => void
  blockId: string
  field: string
  hint?: string
  withHash?: boolean
}) {
  const { startPick, pickRequest } = useEditorStore()
  const isPicking = pickRequest?.blockId === blockId && pickRequest?.field === field
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        title="プレビューで要素をクリックして選択"
        onClick={() => startPick({ blockId, field, withHash })}
        className={`px-2 py-1 rounded border text-sm transition-colors ${
          isPicking
            ? 'bg-amber-400 border-amber-400 text-white'
            : 'border-gray-200 text-gray-400 hover:border-amber-400 hover:text-amber-500'
        }`}
      >
        🎯
      </button>
      {value && (
        <span className="text-xs font-mono text-gray-500 truncate">{value}</span>
      )}
      {!value && (
        <span className="text-xs text-gray-400">{hint ?? 'プレビューで input をクリック'}</span>
      )}
    </div>
  )
}
