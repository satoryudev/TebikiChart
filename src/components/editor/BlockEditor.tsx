'use client'

import { useEditorStore } from '@/store/editorStore'
import StartBlockEditor from './block-editors/StartBlockEditor'
import EndBlockEditor from './block-editors/EndBlockEditor'
import SpeechEditor from './block-editors/SpeechEditor'
import InputSpotlightEditor from './block-editors/InputSpotlightEditor'
import BranchEditor from './block-editors/BranchEditor'

export default function BlockEditor() {
  const { scenario, selectedBlockId } = useEditorStore()
  const block = scenario?.blocks.find((b) => b.id === selectedBlockId)

  if (!block) {
    return (
      <div className="bg-white dark:bg-gray-900 flex items-center justify-center h-full w-full">
        <p className="text-sm text-gray-400 dark:text-gray-500 text-center px-4">
          ブロックを選択すると<br />設定フォームが表示されます
        </p>
      </div>
    )
  }

  return (
    <div id="block-editor" className="bg-white dark:bg-gray-900 flex flex-col h-full w-full">
      <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-700">
        <p className="text-xs text-gray-400 dark:text-gray-500 font-mono truncate">{block.id}</p>
      </div>
      <div className="p-3 flex-1 overflow-y-auto">
        {block.type === 'start' && <StartBlockEditor block={block} />}
        {block.type === 'end' && <EndBlockEditor block={block} />}
        {block.type === 'speech' && <SpeechEditor block={block} />}
        {block.type === 'input-spotlight' && <InputSpotlightEditor block={block} />}
        {block.type === 'branch' && <BranchEditor block={block} />}
      </div>
    </div>
  )
}
