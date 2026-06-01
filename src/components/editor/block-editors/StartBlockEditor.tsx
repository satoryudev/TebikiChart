'use client'

import { useEditorStore } from '@/store/editorStore'
import { StartBlock } from '@/types/scenario'

export default function StartBlockEditor({ block }: { block: StartBlock }) {
  const { updateBlock } = useEditorStore()
  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 p-3 text-center">
        <div className="text-2xl mb-1">▶</div>
        <p className="text-xs font-semibold text-green-800 dark:text-green-300">チュートリアルはここから始まります</p>
      </div>
      <div>
        <label className="label">セリフ（省略可）</label>
        <textarea
          className="input min-h-[60px] resize-y"
          value={block.message ?? ''}
          onChange={(e) => updateBlock({ ...block, message: e.target.value || undefined })}
          placeholder="例：ようこそ！手続きをご案内します。"
        />
      </div>
      <div>
        <label className="label">気分</label>
        <select
          className="input"
          value={block.characterMood ?? 'normal'}
          onChange={(e) => updateBlock({ ...block, characterMood: e.target.value as StartBlock['characterMood'] })}
        >
          <option value="normal">普通 😐</option>
          <option value="happy">うれしい 😊</option>
          <option value="thinking">考え中 🤔</option>
        </select>
      </div>
    </div>
  )
}
