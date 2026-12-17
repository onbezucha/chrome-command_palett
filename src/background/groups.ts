import type { GroupAction, ResultItem } from '../shared/types'

const msg = (k: string, ...subs: string[]) => chrome.i18n.getMessage(k, subs) || k

/** Chrome tab group colours as shown in the tab strip (light theme). */
export const GROUP_COLORS: Record<string, string> = {
  grey: '#5f6368',
  blue: '#1a73e8',
  red: '#d93025',
  yellow: '#f9ab00',
  green: '#188038',
  pink: '#d01884',
  purple: '#a142f4',
  cyan: '#007b83',
  orange: '#fa903e',
}

function host(url?: string): string | undefined {
  try {
    return url ? new URL(url).hostname.replace(/^www\./, '') : undefined
  } catch {
    return undefined
  }
}

/** Display name of a group; unnamed groups are called by their colour, like in Chrome. */
export function groupName(group: Pick<chrome.tabGroups.TabGroup, 'title' | 'color'>): string {
  return group.title?.trim() || msg('groupUnnamed', msg(`color_${group.color}`))
}

interface GroupTab {
  groupId?: number
  title?: string
  url?: string
  lastAccessed?: number
}

/**
 * Result rows for tab groups. The group is searchable by its name and by the titles and
 * domains of its tabs.
 */
export function groupItems(groups: chrome.tabGroups.TabGroup[], tabs: GroupTab[]): ResultItem[] {
  return groups.map((g) => {
    const own = tabs.filter((t) => t.groupId === g.id)
    const hosts = [...new Set(own.map((t) => host(t.url)).filter((h): h is string => !!h))]
    const subtitle = [
      msg('groupTabs', String(own.length)),
      g.collapsed ? msg('groupCollapsed') : undefined,
    ]
      .filter(Boolean)
      .join(' · ')
    return {
      id: `group:${g.id}`,
      kind: 'group' as const,
      title: groupName(g),
      subtitle,
      groupId: g.id,
      windowId: g.windowId,
      color: GROUP_COLORS[g.color] ?? GROUP_COLORS.grey,
      collapsed: g.collapsed,
      lastUsed: Math.max(0, ...own.map((t) => t.lastAccessed ?? 0)) || undefined,
      keywords: [...hosts, ...own.map((t) => t.title ?? '')].filter(Boolean),
    }
  })
}

/** Commands for moving the current tab into each existing group. */
export function addToGroupActions(groups: chrome.tabGroups.TabGroup[]): ResultItem[] {
  return groups.map((g) => ({
    id: `a:add-to-group:${g.id}`,
    kind: 'action' as const,
    title: msg('actAddToGroup', groupName(g)),
    actionId: 'add-to-group' as const,
    groupId: g.id,
    color: GROUP_COLORS[g.color] ?? GROUP_COLORS.grey,
    keywords: ['add to group', 'move to group', 'přidat do skupiny', 'přesunout do skupiny'],
  }))
}

/** Switches to a group: expands it if collapsed and activates its most recently used tab. */
export async function openGroup(groupId: number): Promise<void> {
  const group = await chrome.tabGroups.get(groupId)
  if (group.collapsed) await chrome.tabGroups.update(groupId, { collapsed: false })
  const tabs = await chrome.tabs.query({ groupId })
  const target = [...tabs].sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0]
  if (target?.id !== undefined) await chrome.tabs.update(target.id, { active: true })
  await chrome.windows.update(group.windowId, { focused: true })
}

export async function runGroupAction(action: GroupAction, groupId: number): Promise<void> {
  switch (action) {
    case 'collapse': {
      const group = await chrome.tabGroups.get(groupId)
      await chrome.tabGroups.update(groupId, { collapsed: !group.collapsed })
      return
    }
    case 'ungroup': {
      const tabs = await chrome.tabs.query({ groupId })
      const ids = tabs.map((t) => t.id).filter((id): id is number => id !== undefined)
      if (ids.length) await chrome.tabs.ungroup(ids as [number, ...number[]])
      return
    }
  }
}

/** Collapses every group in the window except the one with the active tab (Chrome refuses it). */
export async function collapseGroups(windowId: number): Promise<void> {
  const [groups, [active]] = await Promise.all([
    chrome.tabGroups.query({ windowId }),
    chrome.tabs.query({ windowId, active: true }),
  ])
  await Promise.all(
    groups
      .filter((g) => !g.collapsed && g.id !== active?.groupId)
      .map((g) => chrome.tabGroups.update(g.id, { collapsed: true })),
  )
}
