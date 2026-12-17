import { beforeEach, describe, expect, it } from 'vitest'
import { installChromeMock, type ChromeMock } from '../test/chromeMock'
import {
  addToGroupActions,
  collapseGroups,
  GROUP_COLORS,
  groupItems,
  groupName,
  openGroup,
  runGroupAction,
} from './groups'

let chromeMock: ChromeMock

const group = (id: number, extra: Partial<chrome.tabGroups.TabGroup> = {}) =>
  ({
    id,
    title: `G${id}`,
    color: 'blue',
    collapsed: false,
    windowId: 1,
    ...extra,
  }) as chrome.tabGroups.TabGroup

beforeEach(() => {
  chromeMock = installChromeMock()
})

describe('groupName', () => {
  it('uses the title, or the colour for unnamed groups', () => {
    expect(groupName({ title: 'Work', color: 'red' })).toBe('Work')
    expect(groupName({ title: '  ', color: 'red' })).toBe('groupUnnamed(color_red)')
  })
})

describe('groupItems', () => {
  it('counts tabs and makes the group searchable by their titles and domains', () => {
    const [item] = groupItems(
      [group(7, { collapsed: true })],
      [
        { groupId: 7, title: 'Inbox', url: 'https://mail.example.com/', lastAccessed: 5 },
        { groupId: 7, title: 'Docs', url: 'https://docs.example.com/', lastAccessed: 9 },
        { groupId: -1, title: 'Other', url: 'https://other.example' },
      ],
    )
    expect(item).toMatchObject({
      id: 'group:7',
      kind: 'group',
      title: 'G7',
      subtitle: 'groupTabs(2) · groupCollapsed',
      groupId: 7,
      color: GROUP_COLORS.blue,
      collapsed: true,
      lastUsed: 9,
    })
    expect(item?.keywords).toEqual(['mail.example.com', 'docs.example.com', 'Inbox', 'Docs'])
  })
})

describe('addToGroupActions', () => {
  it('creates one command per group', () => {
    const actions = addToGroupActions([group(1), group(2, { title: '' })])
    expect(actions.map((a) => [a.actionId, a.groupId, a.title])).toEqual([
      ['add-to-group', 1, 'actAddToGroup(G1)'],
      ['add-to-group', 2, 'actAddToGroup(groupUnnamed(color_blue))'],
    ])
  })
})

describe('openGroup', () => {
  it('expands a collapsed group and activates its most recent tab', async () => {
    chromeMock.tabGroups.get.mockResolvedValue(group(3, { collapsed: true, windowId: 4 }))
    chromeMock.tabs.query.mockResolvedValue([
      { id: 10, lastAccessed: 1 },
      { id: 11, lastAccessed: 8 },
    ] as chrome.tabs.Tab[])
    await openGroup(3)
    expect(chromeMock.tabGroups.update).toHaveBeenCalledWith(3, { collapsed: false })
    expect(chromeMock.tabs.update).toHaveBeenCalledWith(11, { active: true })
    expect(chromeMock.windows.update).toHaveBeenCalledWith(4, { focused: true })
  })
})

describe('runGroupAction', () => {
  it('toggles collapse', async () => {
    chromeMock.tabGroups.get.mockResolvedValue(group(3, { collapsed: true }))
    await runGroupAction('collapse', 3)
    expect(chromeMock.tabGroups.update).toHaveBeenCalledWith(3, { collapsed: false })
  })

  it('ungroups all tabs of the group', async () => {
    chromeMock.tabs.query.mockResolvedValue([{ id: 1 }, { id: 2 }] as chrome.tabs.Tab[])
    await runGroupAction('ungroup', 3)
    expect(chromeMock.tabs.query).toHaveBeenCalledWith({ groupId: 3 })
    expect(chromeMock.tabs.ungroup).toHaveBeenCalledWith([1, 2])
  })
})

describe('collapseGroups', () => {
  it('collapses expanded groups except the one with the active tab', async () => {
    chromeMock.tabGroups.query.mockResolvedValue([
      group(1),
      group(2, { collapsed: true }),
      group(3),
    ])
    chromeMock.tabs.query.mockResolvedValue([{ id: 9, groupId: 3 }] as chrome.tabs.Tab[])
    await collapseGroups(1)
    expect(chromeMock.tabGroups.update).toHaveBeenCalledTimes(1)
    expect(chromeMock.tabGroups.update).toHaveBeenCalledWith(1, { collapsed: true })
  })
})
