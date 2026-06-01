import { describe, it, expect } from 'vitest'
import { getScenarioStatus, getCompletionStats } from '@/lib/scenarioUtils'
import { Scenario } from '@/types/scenario'

function scenario(partial: Partial<Scenario>): Scenario {
  return {
    id: 'id', title: 't', category: 'moving', blocks: [], startBlockId: null,
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
    ...partial,
  }
}

describe('getScenarioStatus', () => {
  it('is completed when completedAt is set', () => {
    expect(getScenarioStatus(scenario({ completedAt: '2026-01-02T00:00:00.000Z', blocks: [] }))).toBe('completed')
  })

  it('is in_progress when it has blocks but is not completed', () => {
    expect(getScenarioStatus(scenario({ blocks: [{ id: 'e', type: 'end' }] }))).toBe('in_progress')
  })

  it('is not_started when there are no blocks', () => {
    expect(getScenarioStatus(scenario({ blocks: [] }))).toBe('not_started')
  })
})

describe('getCompletionStats', () => {
  it('counts completed / in-progress and computes a percentage', () => {
    const list: Scenario[] = [
      scenario({ id: '1', completedAt: '2026-01-02T00:00:00.000Z' }),
      scenario({ id: '2', blocks: [{ id: 'e', type: 'end' }] }),
      scenario({ id: '3', blocks: [] }),
      scenario({ id: '4', completedAt: '2026-01-02T00:00:00.000Z' }),
    ]
    expect(getCompletionStats(list)).toEqual({ completed: 2, inProgress: 1, pct: 50 })
  })

  it('returns 0% for an empty list (no divide-by-zero)', () => {
    expect(getCompletionStats([])).toEqual({ completed: 0, inProgress: 0, pct: 0 })
  })
})
