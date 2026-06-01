const STORAGE_KEY = 'tq_custom_doc_types'

export interface CustomDocType {
  id: string         // 'cdoc-xxxxx'
  label: string      // エディタのセレクトに表示する名前
  imageBase64: string
}

function isCustomDocType(v: unknown): v is CustomDocType {
  if (!v || typeof v !== 'object') return false
  const d = v as Record<string, unknown>
  return (
    typeof d.id === 'string' &&
    typeof d.label === 'string' &&
    typeof d.imageBase64 === 'string' &&
    d.imageBase64.startsWith('data:image/')
  )
}

export function loadCustomDocTypes(): CustomDocType[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isCustomDocType)
  } catch {
    return []
  }
}

export function saveCustomDocType(doc: CustomDocType): void {
  const list = loadCustomDocTypes().filter((d) => d.id !== doc.id)
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...list, doc]))
  } catch (e) {
    if (e instanceof DOMException && e.name === 'QuotaExceededError') {
      alert('画像のサイズが大きすぎて保存できませんでした。より小さい画像を使用してください。')
    } else {
      throw e
    }
  }
}

export function deleteCustomDocType(id: string): void {
  const list = loadCustomDocTypes().filter((d) => d.id !== id)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
