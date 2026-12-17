import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import type { JSX } from 'preact'
import type {
  GroupAction,
  IndexData,
  ResultFilter,
  ResultItem,
  ResultKind,
  TabAction,
} from '../shared/types'
import { send, t } from '../shared/messages'
import { engineTarget, engineUrl, isQuickLink } from './engines'
import { rank } from './matcher'
import { nextFilter, parseQuery } from './prefix'
import { resolveFallback } from './fallback'
import { copyText } from './clipboard'
import { relativeTime, splitMatches } from './highlight'
import {
  emojiQuery,
  emojiReady,
  loadEmoji,
  needsClipboard,
  quickResults,
  type QuickCtx,
} from './quick'
import { isHttpUrl } from '../shared/url'

interface Props {
  index: IndexData
  mode: 'overlay' | 'popup'
  onClose: () => void
  onReady?: () => void
  /** selected text from the page; put into the search (per settings) */
  initialQuery?: string
}

const UI_LOCALE = chrome.i18n.getUILanguage()
const IS_MAC = /Mac|iPhone|iPad/.test(navigator.platform)
const ALT = IS_MAC ? '⌥' : 'Alt'

const FILTERS: { value: ResultFilter | null; label: string }[] = [
  { value: null, label: 'filterAll' },
  { value: 'tab', label: 'filterTab' },
  { value: 'group', label: 'filterGroup' },
  { value: 'window', label: 'filterWindow' },
  { value: 'bookmark', label: 'filterBookmark' },
  { value: 'history', label: 'filterHistory' },
  { value: 'closed', label: 'filterClosed' },
  { value: 'action', label: 'filterAction' },
]

const GROUP_LABEL: Record<ResultKind, string> = {
  tab: 'groupTab',
  group: 'groupGroup',
  window: 'groupWindow',
  bookmark: 'groupBookmark',
  closed: 'groupClosed',
  history: 'groupHistory',
  action: 'groupAction',
  calc: 'groupCalc',
}

/** Alt + physical key (e.code, because Option on Mac changes the character) → tab action. */
const TAB_KEYS: Record<string, TabAction> = {
  KeyW: 'close',
  KeyP: 'pin',
  KeyD: 'duplicate',
  KeyM: 'mute',
  KeyN: 'new-window',
}

/** Alt + physical key on a tab group row. */
const GROUP_KEYS: Record<string, GroupAction> = {
  KeyC: 'collapse',
  KeyU: 'ungroup',
}

interface Typed {
  url: string
  label: string
}

const faviconCache = new Map<string, Promise<string | undefined>>()

function loadFavicon(pageUrl: string): Promise<string | undefined> {
  let p = faviconCache.get(pageUrl)
  if (!p) {
    p = send({ type: 'getFavicon', url: pageUrl }).catch(() => undefined)
    faviconCache.set(pageUrl, p)
  }
  return p
}

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 1.5,
  'stroke-linecap': 'round' as const,
  'stroke-linejoin': 'round' as const,
  'aria-hidden': true,
}

function ActionIcon({ id }: { id?: string }) {
  if (id === 'copy-url')
    return (
      <svg width="16" height="16" {...svgProps}>
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M5 15V6a2 2 0 0 1 2-2h9" />
      </svg>
    )
  if (id === 'close-others' || id === 'close-duplicates')
    return (
      <svg width="16" height="16" {...svgProps}>
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    )
  if (id === 'to-new-window')
    return (
      <svg width="16" height="16" {...svgProps}>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 9h18" />
      </svg>
    )
  return (
    <svg width="16" height="16" {...svgProps}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function Fav({ item }: { item: ResultItem }) {
  const [src, setSrc] = useState<string>()
  useEffect(() => {
    setSrc(undefined)
    if (!item.url || item.kind === 'calc' || item.kind === 'window' || item.kind === 'action')
      return
    let live = true
    void loadFavicon(item.url).then((s) => {
      if (live) setSrc(s)
    })
    return () => {
      live = false
    }
  }, [item.url, item.kind])
  if (item.kind === 'calc') {
    return <span class="fav">{item.run?.type === 'open-url' ? '↗' : item.run ? '▶' : '='}</span>
  }
  if (item.kind === 'window') {
    return (
      <span class="fav">
        <svg width="16" height="16" {...svgProps}>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 9h18" />
        </svg>
      </span>
    )
  }
  if (item.kind === 'group' || (item.kind === 'action' && item.color)) {
    return (
      <span class="fav">
        <span
          class={item.collapsed ? 'gdot collapsed' : 'gdot'}
          style={{ '--gcolor': item.color }}
        />
      </span>
    )
  }
  if (item.kind === 'action') {
    return (
      <span class="fav">
        <ActionIcon id={item.actionId} />
      </span>
    )
  }
  if (src) {
    return (
      <span class="fav">
        <img src={src} alt="" />
      </span>
    )
  }
  return <span class="fav">{(item.title[0] ?? '?').toUpperCase()}</span>
}

/** Tab state: playing audio, muted, discarded, pinned. */
function Flags({ item }: { item: ResultItem }) {
  if (item.kind !== 'tab') return null
  return (
    <>
      {item.audible && !item.muted && (
        <span class="ico" title={t('flagAudible')} aria-label={t('flagAudible')}>
          <svg width="12" height="12" {...svgProps}>
            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
            <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          </svg>
        </span>
      )}
      {item.muted && (
        <span class="ico" title={t('flagMuted')} aria-label={t('flagMuted')}>
          <svg width="12" height="12" {...svgProps}>
            <path d="M11 5 6 9H3v6h3l5 4V5Z" />
            <path d="m16 9 5 6M21 9l-5 6" />
          </svg>
        </span>
      )}
      {item.pinned && (
        <span class="ico" title={t('flagPinned')} aria-label={t('flagPinned')}>
          <svg width="12" height="12" {...svgProps}>
            <path d="M12 17v5M9 3h6l-1 7 3 3H7l3-3-1-7Z" />
          </svg>
        </span>
      )}
      {item.discarded && <span class="sub">{t('flagSleeping')}</span>}
    </>
  )
}

export function CommandBar({ index, mode, onClose, onReady, initialQuery }: Props) {
  const [idx, setIdx] = useState(index)
  const [query, setQuery] = useState(index.settings.prefillSelection ? (initialQuery ?? '') : '')
  // clipboard content: undefined = not read yet, null = unavailable
  const [clip, setClip] = useState<string | null | undefined>(undefined)
  const [chip, setChip] = useState<ResultFilter | null>(null)
  const [sel, setSel] = useState(0)
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null)
  const [opened, setOpened] = useState<Set<string>>(new Set())
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const settings = idx.settings
  const parsed = useMemo(() => parseQuery(query, settings.engines), [query, settings.engines])
  const engine = parsed.engine
  const filter = parsed.filter ?? chip
  const defaultEngine =
    settings.engines.find((e) => e.id === settings.defaultEngine) ?? settings.engines[0]

  // The clipboard is read only on demand: on open (clipboard URL) and for commands that need it.
  const wantClip =
    (settings.clipboardUrl && !query.trim()) || (settings.quick && needsClipboard(query))
  useEffect(() => {
    if (!wantClip || clip !== undefined) return
    navigator.clipboard
      .readText()
      .then(setClip)
      .catch(() => setClip(null))
  }, [wantClip, clip])

  // Emoji data is a separate chunk, loaded the first time an emoji query is typed.
  const [emojiLoaded, setEmojiLoaded] = useState(emojiReady)
  const wantEmoji = settings.quick && !emojiLoaded && emojiQuery(query) !== null
  useEffect(() => {
    if (!wantEmoji) return
    loadEmoji().then(
      () => setEmojiLoaded(true),
      (err: unknown) => console.debug('[command-palette] failed to load emoji', err),
    )
  }, [wantEmoji])

  const quick = useMemo(() => {
    if (!settings.quick) return []
    const ctx: QuickCtx = {
      now: new Date(),
      locale: chrome.i18n.getUILanguage(),
      t,
      vatRate: settings.vatRate,
      baseCurrency: settings.baseCurrency,
      rates: idx.rates,
      rateNote: idx.rateNote,
      clipboard: clip,
      timers: idx.timers,
    }
    return quickResults(query, ctx).map<ResultItem>((r, i) => ({
      id: `calc:${i}`,
      kind: 'calc',
      title: r.title,
      subtitle: r.subtitle,
      copy: r.copy,
      run: r.run,
    }))
  }, [query, settings, idx.rates, idx.rateNote, idx.timers, clip, emojiLoaded])

  // clipboard URL (only for an empty query and only http/https)
  const clipUrl = useMemo<ResultItem[]>(() => {
    const c = clip?.trim()
    if (!settings.clipboardUrl || query.trim() || !c || !isHttpUrl(c)) return []
    return [
      {
        id: 'calc:clipboard',
        kind: 'calc',
        title: c,
        subtitle: t('clipOpen'),
        run: { type: 'open-url', url: c },
      },
    ]
  }, [clip, query, settings.clipboardUrl])

  // In search engine mode (@yt …) no results are shown, only the "search on …" row.
  const results = useMemo(
    () => [
      ...clipUrl,
      ...(engine ? [] : quick),
      ...(engine ? [] : rank(idx.items, parsed.text, filter)),
    ],
    [idx, parsed.text, filter, engine, quick, clipUrl],
  )
  // The "search/open what you typed" row is always last once there is something to search.
  const typed = useMemo<Typed | null>(() => {
    const text = parsed.text.trim()
    if (engine) {
      const target = engineTarget(engine, text)
      return {
        url: target.url,
        label:
          target.kind === 'search' ? t('searchOn', engine.name, text) : t('openSite', engine.name),
      }
    }
    if (!text) return null
    const fb = resolveFallback(text)
    return fb.kind === 'url'
      ? { url: fb.url, label: t('openUrlFor', fb.url) }
      : {
          url: engineUrl(defaultEngine!, fb.text),
          label: t('searchOn', defaultEngine!.name, fb.text),
        }
  }, [parsed.text, engine, defaultEngine])
  const total = results.length + (typed ? 1 : 0)
  // The "search/open what you typed" row comes right after instant results (calculator, emoji…), before tabs and the rest.
  const typedAt = typed ? results.filter((r) => r.kind === 'calc').length : -1
  /** Result on row `gi` (index among all rows); `undefined` is the "typed" row. */
  const itemAt = (gi: number): ResultItem | undefined =>
    typed && gi === typedAt ? undefined : results[typed && gi > typedAt ? gi - 1 : gi]
  const selected = itemAt(sel)

  useEffect(() => {
    const input = inputRef.current
    input?.focus()
    // prefilled text: cursor at the start so a prefix (@yt …) can be typed before it
    if (input && input.value) input.setSelectionRange(0, 0)
    // two animation frames = first real paint
    requestAnimationFrame(() => requestAnimationFrame(() => onReady?.()))

    // The page may hold focus or take it back after the overlay is injected:
    // several focus attempts until the field really has focus.
    let tries = 0
    const timer = window.setInterval(() => {
      const el = inputRef.current
      const root = el?.getRootNode() as ShadowRoot | Document | undefined
      if (!el || ++tries > 10 || root?.activeElement === el) {
        window.clearInterval(timer)
        return
      }
      window.focus()
      el.focus({ preventScroll: true })
    }, 50)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => setSel(0), [parsed.text, filter, engine])
  useEffect(() => setNotice(null), [query])
  // after a tab action (close) the selection may point past the end of the list
  useEffect(() => setSel((s) => Math.min(s, Math.max(0, total - 1))), [total])

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [sel, results])

  /** Root where the helper field for copying is inserted (the overlay's Shadow DOM). */
  const rootNode = () => inputRef.current?.getRootNode()

  /** Copies text and shows the result; on failure the panel stays open so it is visible. */
  async function copyWithNotice(text: string): Promise<boolean> {
    const ok = await copyText(text, rootNode())
    setNotice({ text: t(ok ? 'copied' : 'copyFailed'), ok })
    if (ok) await new Promise((r) => setTimeout(r, 400))
    return ok
  }

  async function activate(i: number) {
    const item = itemAt(i)
    let keepOpen = false
    try {
      if (item?.kind === 'calc') {
        keepOpen = (await runCalc(item)) === false
        return
      }
      if (item?.kind === 'action' && item.actionId === 'copy-url') {
        // the clipboard needs page focus, so the overlay closes only after writing
        keepOpen = !(await copyWithNotice(idx.activeUrl ?? ''))
        return
      }
      if (item?.kind === 'action' && item.actionId === 'copy-all-urls') {
        keepOpen = !(await copyWithNotice(await send({ type: 'getWindowUrls' })))
        return
      }
      // The overlay closes immediately: the page may freeze after switching tabs and the reply would not arrive.
      // The popup closes only after sending, otherwise the message could be cancelled.
      if (mode === 'overlay') onClose()
      if (item?.kind === 'action') {
        if (item.actionId) {
          await send({ type: 'runAction', id: item.actionId, groupId: item.groupId })
        }
      } else if (item) {
        await send({ type: 'openItem', item })
      } else {
        await openTyped()
      }
    } finally {
      if (!keepOpen) onClose()
    }
  }

  /** `calc` row: runs the action (timer, eyedropper, open URL), otherwise copies the result. */
  async function runCalc(item: ResultItem): Promise<boolean | void> {
    const run = item.run
    if (!run) {
      if (item.copy) return copyWithNotice(item.copy)
      return
    }
    if (run.type === 'timer') {
      await send({ type: 'startTimer', ms: run.ms, label: run.label })
    } else if (run.type === 'cancel-timer') {
      await send({ type: 'cancelTimer', id: run.id })
    } else if (run.type === 'open-url') {
      if (mode === 'overlay') onClose()
      await send({
        type: 'openItem',
        item: { id: 'clip', kind: 'history', title: run.url, url: run.url },
      })
    } else if (run.type === 'color-pick') {
      const Picker = (
        window as unknown as {
          EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> }
        }
      ).EyeDropper
      if (!Picker) return
      try {
        const { sRGBHex } = await new Picker().open()
        await copyWithNotice(sRGBHex)
      } catch {
        /* cancelled by the user */
      }
    }
  }

  /** Opens exactly what was typed: a URL, a web search or a search on the chosen service. */
  async function openTyped(background = false) {
    if (!typed) return
    await send({
      type: 'openItem',
      item: { id: 'typed', kind: 'history', title: typed.url, url: typed.url },
      background,
    })
  }

  /** Alt+Enter: opens in the background and keeps the Command Bar open (several things in a row). */
  async function openBackground(i: number) {
    const item = itemAt(i)
    const id = item ? item.id : 'typed'
    if (item) {
      if (!item.url || item.kind === 'tab' || item.kind === 'action' || item.kind === 'calc') {
        void activate(i) // a tab and a command behave like a plain Enter
        return
      }
      await send({ type: 'openItem', item, background: true })
    } else {
      await openTyped(true)
    }
    setOpened((s) => new Set(s).add(id))
  }

  async function tabAction(action: TabAction, item: ResultItem) {
    if (item.tabId === undefined) return
    await send({ type: 'tabAction', action, tabId: item.tabId })
    if (action === 'new-window') {
      onClose()
      return
    }
    // the list reloads after the action (a closed tab disappears, a pinned one gets an icon)
    setIdx(await send({ type: 'getIndex' }))
  }

  async function groupAction(action: GroupAction, item: ResultItem) {
    if (item.groupId === undefined) return
    await send({ type: 'groupAction', action, groupId: item.groupId })
    // the list reloads after the action (collapsed state, an ungrouped group disappears)
    setIdx(await send({ type: 'getIndex' }))
  }

  function setChipAndClearPrefix(next: ResultFilter | null) {
    setChip(next)
    if (parsed.filter || parsed.engine) setQuery(parsed.text)
  }

  function onKeyDown(e: JSX.TargetedKeyboardEvent<HTMLDivElement>) {
    // Keys must not leak into the page (Gmail, GitHub… have their own shortcuts).
    e.stopPropagation()

    if (e.altKey && !e.metaKey && !e.ctrlKey && TAB_KEYS[e.code]) {
      if (selected?.kind === 'tab') {
        e.preventDefault()
        void tabAction(TAB_KEYS[e.code] as TabAction, selected)
      }
      return
    }
    if (e.altKey && !e.metaKey && !e.ctrlKey && GROUP_KEYS[e.code]) {
      if (selected?.kind === 'group') {
        e.preventDefault()
        void groupAction(GROUP_KEYS[e.code] as GroupAction, selected)
      }
      return
    }

    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        onClose()
        break
      case 'ArrowDown':
        e.preventDefault()
        if (total) setSel((s) => (s + 1) % total)
        break
      case 'ArrowUp':
        e.preventDefault()
        if (total) setSel((s) => (s - 1 + total) % total)
        break
      case 'Enter':
        e.preventDefault()
        if ((e.metaKey || e.ctrlKey) && typed) {
          // Cmd/Ctrl+Enter: search/open what was typed directly, regardless of results
          if (mode === 'overlay') onClose()
          void openTyped().finally(onClose)
        } else if (e.altKey && total) {
          void openBackground(sel)
        } else if (total) {
          void activate(sel)
        }
        break
      case 'Tab':
        e.preventDefault()
        setChipAndClearPrefix(nextFilter(filter))
        break
    }
  }

  let lastKind: ResultKind | null = null
  const rows = results.map((item, ri) => {
    const i = typed && ri >= typedAt ? ri + 1 : ri
    const header = item.kind !== lastKind ? item.kind : null
    lastKind = item.kind
    return (
      <div key={item.id}>
        {header && <div class="eyebrow">{t(GROUP_LABEL[header])}</div>}
        <div
          class="row"
          id={`opt-${i}`}
          role="option"
          aria-selected={i === sel}
          onMouseMove={() => i !== sel && setSel(i)}
          onClick={() => void activate(i)}
        >
          <Fav item={item} />
          <span class="t">
            {item.kind === 'calc' || engine
              ? item.title
              : splitMatches(item.title, parsed.text).map((p) =>
                  p.hit ? <b class="hl">{p.text}</b> : p.text,
                )}
          </span>
          <Flags item={item} />
          {opened.has(item.id) && <span class="sub">✓ {t('openedBg')}</span>}
          <span class="sub">{item.kind === 'action' ? t('tagAction') : item.subtitle}</span>
          {item.kind === 'tab' && (
            <button
              class="rowx"
              tabIndex={-1}
              aria-label={t('tabCloseLabel')}
              title={`${t('tabCloseLabel')} (${ALT}+W)`}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation()
                void tabAction('close', item)
              }}
            >
              <svg width="12" height="12" {...svgProps}>
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          )}
          {i === sel &&
            (item.kind === 'tab' || item.kind === 'window' || item.kind === 'group') && (
              <kbd>↵ {t('badgeSwitch')}</kbd>
            )}
        </div>
      </div>
    )
  })

  return (
    <div class={mode === 'popup' ? 'popup' : undefined}>
      <div
        class="scrim"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
      >
        <div
          class="dlg"
          role="dialog"
          aria-modal="true"
          aria-label={t('dialogLabel')}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => e.stopPropagation()}
          onKeyPress={(e) => e.stopPropagation()}
        >
          <div class="inp">
            <svg width="18" height="18" {...svgProps}>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            {engine && <span class="badge">{engine.name}</span>}
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="trail-results"
              aria-activedescendant={total ? `opt-${sel}` : undefined}
              aria-label={t('searchPlaceholder')}
              placeholder={
                engine
                  ? t(isQuickLink(engine) ? 'engineLinkHint' : 'engineHint', engine.name)
                  : t('searchPlaceholder')
              }
              autocomplete="off"
              spellcheck={false}
              value={query}
              onInput={(e) => setQuery(e.currentTarget.value)}
            />
            <kbd>Esc</kbd>
          </div>

          <div class="chips" role="group" aria-label={t('filtersLabel')}>
            {FILTERS.map((f) => (
              <button
                key={f.label}
                class="chip"
                tabIndex={-1}
                aria-pressed={filter === f.value}
                onClick={() => {
                  setChipAndClearPrefix(f.value)
                  inputRef.current?.focus()
                }}
              >
                {t(f.label)}
              </button>
            ))}
            <span class="spacer" />
            <span class="muted">
              <kbd>Tab</kbd> {t('footFilter')}
            </span>
          </div>

          <div
            class="res"
            id="trail-results"
            role="listbox"
            aria-label={t('resultsLabel')}
            ref={listRef}
          >
            {typed && rows.slice(0, typedAt)}
            {typed && (
              <div
                class="row"
                id={`opt-${typedAt}`}
                role="option"
                aria-selected={sel === typedAt}
                onMouseMove={() => setSel(typedAt)}
                onClick={() => void activate(typedAt)}
              >
                <span class="fav">
                  <svg width="14" height="14" {...svgProps}>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
                <span class="t">{typed.label}</span>
                {opened.has('typed') && <span class="sub">✓ {t('openedBg')}</span>}
              </div>
            )}
            {typed ? rows.slice(typedAt) : rows}
            {total === 0 && !query && <div class="empty">{t('searchPlaceholder')}</div>}
          </div>

          {selected && selected.kind !== 'calc' && (selected.url || selected.lastUsed) && (
            <div class="detail" title={selected.url}>
              {selected.url && <span class="url">{selected.url}</span>}
              {selected.lastUsed ? (
                <span class="when">
                  {t(
                    'lastUsed',
                    relativeTime(selected.lastUsed, Date.now(), UI_LOCALE, t('justNow')),
                  )}
                </span>
              ) : null}
            </div>
          )}

          <div class="foot">
            {selected?.kind === 'calc' ? (
              <span>
                <kbd>↵</kbd> {selected.run ? t('footRun') : t('footCopy')}
              </span>
            ) : selected?.kind === 'group' ? (
              <>
                <span>
                  <kbd>↵</kbd> {t('badgeSwitch')}
                </span>
                <span>
                  <kbd>{ALT} C</kbd> {selected.collapsed ? t('hintExpand') : t('hintCollapse')}
                </span>
                <span>
                  <kbd>{ALT} U</kbd> {t('hintUngroup')}
                </span>
              </>
            ) : selected?.kind === 'tab' ? (
              <>
                <span>
                  <kbd>{ALT} W</kbd> {t('hintClose')}
                </span>
                <span>
                  <kbd>{ALT} P</kbd> {t('hintPin')}
                </span>
                <span>
                  <kbd>{ALT} D</kbd> {t('hintDuplicate')}
                </span>
                <span>
                  <kbd>{ALT} M</kbd> {t('hintMute')}
                </span>
              </>
            ) : (
              <>
                <span>
                  <kbd>↑↓</kbd> {t('footMove')}
                </span>
                <span>
                  <kbd>↵</kbd> {t('footOpen')}
                </span>
                <span>
                  <kbd>{ALT} ↵</kbd> {t('hintBackground')}
                </span>
              </>
            )}
            <span class="spacer" />
            {notice && (
              <span class={notice.ok ? 'notice' : 'notice err'} role="status">
                {notice.ok ? '✓ ' : ''}
                {notice.text}
              </span>
            )}
            <span>
              <kbd>{IS_MAC ? '⌘ ↵' : 'Ctrl ↵'}</kbd> {t('footTyped')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
