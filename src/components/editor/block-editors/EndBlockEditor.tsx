'use client'

import { useEditorStore } from '@/store/editorStore'
import { EndBlock } from '@/types/scenario'

export default function EndBlockEditor({ block }: { block: EndBlock }) {
  const { updateBlock } = useEditorStore()
  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 p-3 text-center">
        <div className="text-2xl mb-1">⏹</div>
        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">チュートリアルはここで終了します</p>
      </div>
      <div>
        <label className="label">セリフ（省略可）</label>
        <textarea
          className="input min-h-[60px] resize-y"
          value={block.message ?? ''}
          onChange={(e) => updateBlock({ ...block, message: e.target.value || undefined })}
          placeholder="例：お疲れさまでした！手続きが完了しました。"
        />
      </div>
      <div>
        <label className="label">気分</label>
        <select
          className="input"
          value={block.characterMood ?? 'normal'}
          onChange={(e) => updateBlock({ ...block, characterMood: e.target.value as EndBlock['characterMood'] })}
        >
          <option value="normal">普通 😐</option>
          <option value="happy">うれしい 😊</option>
          <option value="thinking">考え中 🤔</option>
        </select>
      </div>
    </div>
  )
}
