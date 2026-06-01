import { describe, it, expect } from 'vitest'
import {
  getBranchChain,
  getBranchChainIds,
  collectBranchSubtreeIds,
  findBranchStackForBlock,
} from '@/lib/branchChain'
import { Block } from '@/types/scenario'

// start → branch ─┬ optA → a1 → a2 ─┐
//                 └ optB → b1 ──────┤
//                                merge → end
const branchScenario: Block[] = [
  { id: 'start', type: 'start', nextId: 'branch' },
  {
    id: 'branch', type: 'branch', question: 'q', nextId: 'merge',
    options: [
      { id: 'optA', label: 'A', color: 'green', nextId: 'a1' },
      { id: 'optB', label: 'B', color: 'red', nextId: 'b1' },
    ],
  },
  { id: 'a1', type: 'speech', message: 'a1', nextId: 'a2' },
  { id: 'a2', type: 'speech', message: 'a2', nextId: 'merge' },
  { id: 'b1', type: 'speech', message: 'b1', nextId: 'merge' },
  { id: 'merge', type: 'speech', message: 'm', nextId: 'end' },
  { id: 'end', type: 'end' },
]

describe('getBranchChain', () => {
  it('follows nextId until the merge target (exclusive)', () => {
    expect(getBranchChain(branchScenario, 'a1').map((b) => b.id)).toEqual(['a1', 'a2'])
  })

  it('returns a single-element chain that stops at the merge target', () => {
    expect(getBranchChain(branchScenario, 'b1').map((b) => b.id)).toEqual(['b1'])
  })

  it('returns empty when starting at a merge target', () => {
    expect(getBranchChain(branchScenario, 'merge')).toEqual([])
  })

  it('returns empty for null start', () => {
    expect(getBranchChain(branchScenario, null)).toEqual([])
  })

  it('terminates on a cyclic nextId graph (visited guard)', () => {
    const cyclic: Block[] = [
      { id: 'x', type: 'speech', message: 'x', nextId: 'y' },
      { id: 'y', type: 'speech', message: 'y', nextId: 'x' },
    ]
    expect(getBranchChain(cyclic, 'x').map((b) => b.id)).toEqual(['x', 'y'])
  })
})

describe('getBranchChainIds', () => {
  it('collects every block id that lives inside a branch option chain', () => {
    expect(getBranchChainIds(branchScenario)).toEqual(new Set(['a1', 'a2', 'b1']))
  })
})

describe('collectBranchSubtreeIds', () => {
  it('collects all option-chain ids of a branch (excluding the branch itself)', () => {
    const ids = collectBranchSubtreeIds(branchScenario, 'branch')
    expect(ids).toEqual(new Set(['a1', 'a2', 'b1']))
    expect(ids.has('branch')).toBe(false)
    expect(ids.has('merge')).toBe(false)
  })

  it('recurses into nested branches', () => {
    // start → b1 ─ x → n1 → b2 ─ p → q1
    const nested: Block[] = [
      { id: 'start', type: 'start', nextId: 'b1' },
      {
        id: 'b1', type: 'branch', question: 'q1', nextId: 'end',
        options: [
          { id: 'x', label: 'x', color: 'green', nextId: 'n1' },
          { id: 'y', label: 'y', color: 'red', nextId: 'end' },
        ],
      },
      { id: 'n1', type: 'speech', message: 'n1', nextId: 'b2' },
      {
        id: 'b2', type: 'branch', question: 'q2', nextId: 'end',
        options: [
          { id: 'p', label: 'p', color: 'green', nextId: 'q1' },
          { id: 'r', label: 'r', color: 'red', nextId: 'end' },
        ],
      },
      { id: 'q1', type: 'speech', message: 'q1', nextId: 'end' },
      { id: 'end', type: 'end' },
    ]
    expect(collectBranchSubtreeIds(nested, 'b1')).toEqual(new Set(['n1', 'b2', 'q1']))
  })
})

describe('findBranchStackForBlock', () => {
  it('returns the branch stack for a block inside an option chain', () => {
    expect(findBranchStackForBlock(branchScenario, 'a2')).toEqual([{ branchId: 'branch', side: 'optA' }])
    expect(findBranchStackForBlock(branchScenario, 'b1')).toEqual([{ branchId: 'branch', side: 'optB' }])
  })

  it('returns an empty stack for main-chain blocks', () => {
    expect(findBranchStackForBlock(branchScenario, 'start')).toEqual([])
    expect(findBranchStackForBlock(branchScenario, 'merge')).toEqual([])
  })
})
