'use client'

import { useEditorStore } from '@/store/editorStore'
import { SpeechBlock } from '@/types/scenario'

export default function SpeechEditor({ block }: { block: SpeechBlock }) {
  const { updateBlock } = useEditorStore()
  return (
    <div className="space-y-3">
      <div>
        <label className="label">セリフ</label>
        <textarea
          id="speech-editor-message"
          className="input min-h-[80px] resize-y"
          value={block.message}
          onChange={(e) => updateBlock({ ...block, message: e.target.value })}
          placeholder="例：こんにちは！次のステップを案内します。"
        />
      </div>
      <div>
        <label className="label">気分</label>
        <select
          className="input"
          value={block.characterMood ?? 'normal'}
          onChange={(e) =>
            updateBlock({ ...block, characterMood: e.target.value as SpeechBlock['characterMood'] })
          }
        >
          <option value="normal">普通 😐</option>
          <option value="happy">うれしい 😊</option>
          <option value="thinking">考え中 🤔</option>
        </select>
      </div>
    </div>
  )
}
