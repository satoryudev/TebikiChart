import { describe, it, expect } from 'vitest'
import { validateScenario } from '@/lib/scenarioValidation'
import { Block } from '@/types/scenario'

describe('validateScenario', () => {
  it('reports no issues for an empty block list', () => {
    expect(validateScenario([])).toEqual([])
  })

  it('flags a missing end block as an error', () => {
    const blocks: Block[] = [{ id: 's', type: 'start', nextId: null }]
    const issues = validateScenario(blocks)
    expect(issues).toContainEqual({ severity: 'error', message: '終了ブロックがありません' })
  })

  it('warns on an empty speech message', () => {
    const blocks: Block[] = [
      { id: 's', type: 'start', nextId: 'sp' },
      { id: 'sp', type: 'speech', message: '   ', nextId: 'e' },
      { id: 'e', type: 'end' },
    ]
    expect(validateScenario(blocks)).toContainEqual(
      { severity: 'warning', message: 'セリフブロックのメッセージが空です', blockId: 'sp' },
    )
  })

  it('warns when an input-spotlight has no target', () => {
    const blocks: Block[] = [
      { id: 's', type: 'start', nextId: 'in' },
      { id: 'in', type: 'input-spotlight', message: 'm', targetId: '', targetLabel: 'l', nextId: 'e' },
      { id: 'e', type: 'end' },
    ]
    expect(validateScenario(blocks)).toContainEqual(
      { severity: 'warning', message: 'スポットライトブロックの対象要素が未設定です', blockId: 'in' },
    )
  })

  it('errors when a branch has fewer than 2 options', () => {
    const blocks: Block[] = [
      { id: 's', type: 'start', nextId: 'br' },
      {
        id: 'br', type: 'branch', question: 'q', nextId: 'e',
        options: [{ id: 'o1', label: 'only', color: 'green', nextId: 'e' }],
      },
      { id: 'e', type: 'end' },
    ]
    expect(validateScenario(blocks)).toContainEqual(
      { severity: 'error', message: '条件分岐ブロックの選択肢が1個以下です', blockId: 'br' },
    )
  })

  it('warns on a dangling / empty option branch', () => {
    const blocks: Block[] = [
      { id: 's', type: 'start', nextId: 'br' },
      {
        id: 'br', type: 'branch', question: 'q', nextId: 'e',
        options: [
          { id: 'o1', label: 'unset', color: 'green', nextId: null },
          { id: 'o2', label: 'ghost', color: 'red', nextId: 'missing' },
        ],
      },
      { id: 'e', type: 'end' },
    ]
    const issues = validateScenario(blocks)
    expect(issues).toContainEqual(
      { severity: 'warning', message: '条件分岐の選択肢「unset」の分岐先が未設定です', blockId: 'br' },
    )
    expect(issues).toContainEqual(
      { severity: 'warning', message: '条件分岐の選択肢「ghost」の分岐先ブロックが存在しません', blockId: 'br' },
    )
  })

  it('returns no issues for a well-formed linear scenario', () => {
    const blocks: Block[] = [
      { id: 's', type: 'start', nextId: 'sp' },
      { id: 'sp', type: 'speech', message: 'hello', nextId: 'e' },
      { id: 'e', type: 'end' },
    ]
    expect(validateScenario(blocks)).toEqual([])
  })
})
