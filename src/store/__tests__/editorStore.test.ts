import { describe, it, expect, beforeEach } from 'vitest'
import { useEditorStore } from '@/store/editorStore'
import { Block, Scenario } from '@/types/scenario'

const store = () => useEditorStore.getState()
const blocks = () => store().scenario!.blocks
const byId = (id: string) => blocks().find((b) => b.id === id)

function makeScenario(bs: Block[]): Scenario {
  return {
    id: 'sc', title: 't', category: 'moving', startBlockId: 's',
    blocks: bs,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

const linear: Block[] = [
  { id: 's', type: 'start', nextId: 'sp1' },
  { id: 'sp1', type: 'speech', message: 'one', nextId: 'e' },
  { id: 'e', type: 'end' },
]

const branchy: Block[] = [
  { id: 's', type: 'start', nextId: 'br' },
  {
    id: 'br', type: 'branch', question: 'q', nextId: 'e',
    options: [
      { id: 'o1', label: 'A', color: 'green', nextId: 'c1' },
      { id: 'o2', label: 'B', color: 'red', nextId: null },
    ],
  },
  { id: 'c1', type: 'speech', message: 'c1', nextId: 'e' },
  { id: 'e', type: 'end' },
]

beforeEach(() => {
  // node 環境のため localStorage は無く saveScenario は no-op。状態のみリセットする。
  useEditorStore.setState({
    scenario: null, selectedBlockId: null, editorOpenKey: 0,
    pickRequest: null, activeBlockId: null, undoStack: [], redoStack: [],
  })
})

describe('setScenario', () => {
  it('stores the scenario and clears the selection', () => {
    store().setSelectedBlockId('x')
    store().setScenario(makeScenario(linear))
    expect(store().scenario?.id).toBe('sc')
    expect(store().selectedBlockId).toBeNull()
  })
})

describe('updateBlock', () => {
  it('replaces the block without pushing undo history', () => {
    store().setScenario(makeScenario(linear))
    expect(store().undoStack).toHaveLength(0)
    store().updateBlock({ id: 'sp1', type: 'speech', message: 'edited', nextId: 'e' })
    expect((byId('sp1') as { message: string }).message).toBe('edited')
    expect(store().undoStack).toHaveLength(0)
  })
})

describe('insertBlockAt', () => {
  it('relinks nextId by array order (autoLink) and records undo history', () => {
    store().setScenario(makeScenario(linear))
    store().insertBlockAt({ id: 'sp2', type: 'speech', message: 'two', nextId: null }, 2)
    expect(blocks().map((b) => b.id)).toEqual(['s', 'sp1', 'sp2', 'e'])
    expect((byId('s') as { nextId: string }).nextId).toBe('sp1')
    expect((byId('sp1') as { nextId: string }).nextId).toBe('sp2')
    expect((byId('sp2') as { nextId: string }).nextId).toBe('e')
    expect(store().undoStack).toHaveLength(1)
  })
})

describe('removeBlock', () => {
  it('refuses to remove the fixed leading start and trailing end', () => {
    store().setScenario(makeScenario(linear))
    store().removeBlock('s')
    store().removeBlock('e')
    expect(blocks().map((b) => b.id)).toEqual(['s', 'sp1', 'e'])
  })

  it('removes a middle block and relinks the previous block to its successor', () => {
    store().setScenario(makeScenario(linear))
    store().removeBlock('sp1')
    expect(blocks().map((b) => b.id)).toEqual(['s', 'e'])
    expect((byId('s') as { nextId: string }).nextId).toBe('e')
    expect(store().undoStack).toHaveLength(1)
  })

  it('removes a branch together with its whole option subtree', () => {
    store().setScenario(makeScenario(branchy))
    store().removeBlock('br')
    const ids = blocks().map((b) => b.id)
    expect(ids).not.toContain('br')
    expect(ids).not.toContain('c1')
    expect(ids).toEqual(['s', 'e'])
  })
})

describe('reorderBlocks', () => {
  it('relinks nextId to follow the new order', () => {
    store().setScenario(makeScenario([
      { id: 's', type: 'start', nextId: 'a' },
      { id: 'a', type: 'speech', message: 'a', nextId: 'b' },
      { id: 'b', type: 'speech', message: 'b', nextId: 'e' },
      { id: 'e', type: 'end' },
    ]))
    store().reorderBlocks([
      { id: 's', type: 'start', nextId: 'a' },
      { id: 'b', type: 'speech', message: 'b', nextId: 'e' },
      { id: 'a', type: 'speech', message: 'a', nextId: 'e' },
      { id: 'e', type: 'end' },
    ])
    expect(blocks().map((b) => b.id)).toEqual(['s', 'b', 'a', 'e'])
    expect((byId('s') as { nextId: string }).nextId).toBe('b')
    expect((byId('b') as { nextId: string }).nextId).toBe('a')
    expect((byId('a') as { nextId: string }).nextId).toBe('e')
  })
})

describe('branch options', () => {
  it('adds an option and records history', () => {
    store().setScenario(makeScenario(branchy))
    store().addBranchOption('br', { id: 'o3', label: 'C', color: 'blue', nextId: null })
    const br = byId('br') as { options: { id: string }[] }
    expect(br.options.map((o) => o.id)).toEqual(['o1', 'o2', 'o3'])
    expect(store().undoStack).toHaveLength(1)
  })

  it('removes an option together with its chain, but never drops below 2 options', () => {
    store().setScenario(makeScenario(branchy))
    store().addBranchOption('br', { id: 'o3', label: 'C', color: 'blue', nextId: null })
    store().removeBranchOption('br', 'o1')
    let br = byId('br') as { options: { id: string }[] }
    expect(br.options.map((o) => o.id)).toEqual(['o2', 'o3'])
    expect(blocks().map((b) => b.id)).not.toContain('c1')

    // already at 2 options → guarded, no change
    store().removeBranchOption('br', 'o2')
    br = byId('br') as { options: { id: string }[] }
    expect(br.options.map((o) => o.id)).toEqual(['o2', 'o3'])
  })
})

describe('undo / redo', () => {
  it('reverts and reapplies a block insertion', () => {
    store().setScenario(makeScenario(linear))
    store().insertBlockAt({ id: 'sp2', type: 'speech', message: 'two', nextId: null }, 2)
    expect(blocks()).toHaveLength(4)

    store().undo()
    expect(blocks().map((b) => b.id)).toEqual(['s', 'sp1', 'e'])

    store().redo()
    expect(blocks().map((b) => b.id)).toEqual(['s', 'sp1', 'sp2', 'e'])
  })
})

describe('applyPick', () => {
  it('writes the picked value into the requested field without undo history', () => {
    store().setScenario(makeScenario([
      { id: 's', type: 'start', nextId: 'in' },
      { id: 'in', type: 'input-spotlight', message: 'm', targetId: '', targetLabel: 'l', nextId: 'e' },
      { id: 'e', type: 'end' },
    ]))
    store().startPick({ blockId: 'in', field: 'targetId', withHash: false })
    store().applyPick('picked-id')
    expect((byId('in') as { targetId: string }).targetId).toBe('picked-id')
    expect(store().pickRequest).toBeNull()
    expect(store().undoStack).toHaveLength(0)
  })
})
