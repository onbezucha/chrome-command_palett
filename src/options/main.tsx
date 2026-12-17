import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-500.css'
import '@fontsource/montserrat/latin-600.css'
import '@fontsource/montserrat/latin-ext-400.css'
import '@fontsource/montserrat/latin-ext-500.css'
import '@fontsource/montserrat/latin-ext-600.css'
import { render } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { DEFAULT_ENGINES } from '../commandbar/engines'
import { parseShortcut } from '../action/shortcut'
import { send, t } from '../shared/messages'
import {
  DEFAULT_SETTINGS,
  loadSettings,
  normalizeSettings,
  saveSettings,
  type Settings,
  type SourceKind,
} from '../shared/settings'

const CNB_ORIGIN = 'https://www.cnb.cz/*'

interface EngineRow {
  id: string
  name: string
  aliases: string
  url: string
}

const toRows = (s: Settings): EngineRow[] =>
  s.engines.map((e) => ({ id: e.id, name: e.name, aliases: e.aliases.join(', '), url: e.url }))

const rowValid = (r: EngineRow) =>
  r.name.trim() !== '' &&
  r.aliases.split(',').some((a) => a.trim() !== '') &&
  /^https?:\/\/\S+$/i.test(r.url.trim())

const ICONS = {
  check: 'm5 12.5 4.5 4.5L19 7.5',
  keyboard:
    'M4 6h16a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 18H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 6zM6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9',
  external: 'M7 17 17 7M8 7h9v9',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13',
  reset: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5',
}

function Icon({ d, size = 16 }: { d: string; size?: number }) {
  return (
    <svg class="ico" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <path d={d} />
    </svg>
  )
}

function Section({
  id,
  title,
  hint,
  children,
}: {
  id: string
  title: string
  hint?: string
  children: ComponentChildren
}) {
  return (
    <section class="sec" id={id}>
      <div>
        <h2>{title}</h2>
        {hint && <p class="hint">{hint}</p>}
      </div>
      <div>{children}</div>
    </section>
  )
}

function ToggleRow({
  title,
  desc,
  checked,
  onChange,
}: {
  title: string
  desc?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label class="rowitem">
      <div>
        <div class="rt">{title}</div>
        {desc && <div class="rd">{desc}</div>}
      </div>
      <input
        type="checkbox"
        role="switch"
        class="sw"
        checked={checked}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
    </label>
  )
}

function Chip({
  checked,
  onChange,
  children,
}: {
  checked: boolean
  onChange: (v: boolean) => void
  children: ComponentChildren
}) {
  return (
    <label class="chip">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
      <Icon d={ICONS.check} size={14} />
      {children}
    </label>
  )
}

function NumberField(props: {
  label: string
  unit?: string
  value: number
  min: number
  max: number
  onInput: (v: number) => void
}) {
  return (
    <label class="nf">
      {props.label}
      <span class="nf-box">
        <input
          type="number"
          min={props.min}
          max={props.max}
          value={props.value}
          onInput={(e) => props.onInput(Number(e.currentTarget.value))}
        />
        {props.unit && <span class="nf-u">{props.unit}</span>}
      </span>
    </label>
  )
}

const SOURCES: { key: SourceKind; label: string }[] = [
  { key: 'tab', label: 'srcTab' },
  { key: 'bookmark', label: 'srcBookmark' },
  { key: 'closed', label: 'srcClosed' },
  { key: 'history', label: 'srcHistory' },
  { key: 'action', label: 'srcAction' },
]

const NAV = [
  { id: 'shortcut', label: 'optNavShortcut' },
  { id: 'behavior', label: 'optBehavior' },
  { id: 'sources', label: 'optNavSources' },
  { id: 'engines', label: 'optNavEngines' },
  { id: 'calculator', label: 'optNavCalc' },
]

/** Shortcut assigned to the `open-command-bar` command; empty if not set. */
async function currentShortcut(): Promise<string> {
  try {
    const cmds = await chrome.commands.getAll()
    return cmds.find((c) => c.name === 'open-command-bar')?.shortcut ?? ''
  } catch {
    return ''
  }
}

function ShortcutCard({ shortcut }: { shortcut: string }) {
  const parts = parseShortcut(shortcut)
  const change = () => void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' })
  return (
    <div class="card shortcut">
      <div class="shortcut-main">
        {parts.length ? (
          <div class="keys" role="img" aria-label={parts.join(' ')}>
            {parts.map((p) => (
              <kbd key={p}>{p}</kbd>
            ))}
          </div>
        ) : (
          <span class="unset">{t('popupNoShortcut')}</span>
        )}
        <div>
          <div class="rt">{t('popupTitle')}</div>
          <div class="rd">{t('optShortcutDesc')}</div>
        </div>
      </div>
      <button
        type="button"
        class={parts.length ? 'pill' : 'primary pill'}
        title={t('popupChangeShortcutTitle')}
        onClick={change}
      >
        <Icon d={ICONS.keyboard} size={15} />
        {t(parts.length ? 'popupChangeShortcut' : 'popupSetShortcut')}
        <Icon d={ICONS.external} size={11} />
      </button>
    </div>
  )
}

function App() {
  const [s, setS] = useState<Settings | null>(null)
  const [rows, setRows] = useState<EngineRow[]>([])
  const [saved, setSaved] = useState(false)
  const [liveError, setLiveError] = useState(false)
  const [shortcut, setShortcut] = useState('')
  const [active, setActive] = useState('shortcut')
  const timer = useRef<number>()

  useEffect(() => {
    document.title = t('optTitle')
    void loadSettings().then((loaded) => {
      setS(loaded)
      setRows(toRows(loaded))
    })
    // The user may change the shortcut in another tab, so reload it when coming back.
    const refresh = () => void currentShortcut().then(setShortcut)
    refresh()
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [])

  // Highlight the section that is currently visible.
  useEffect(() => {
    if (!s) return
    const obs = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((e) => e.isIntersecting)
        if (hit) setActive(hit.target.id)
      },
      { rootMargin: '-20% 0px -70% 0px' },
    )
    NAV.forEach((n) => {
      const el = document.getElementById(n.id)
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [s !== null])

  if (!s) return null

  /** Saves settings with a debounce; invalid search engine rows never reach storage. */
  function commit(next: Settings, nextRows: EngineRow[] = rows) {
    const engines = nextRows.filter(rowValid).map((r) => ({
      id: r.id,
      name: r.name,
      aliases: r.aliases.split(','),
      url: r.url,
    }))
    const normalized = normalizeSettings({ ...next, engines })
    setS(next)
    setRows(nextRows)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      await saveSettings(normalized)
      setSaved(true)
      setTimeout(() => setSaved(false), 1500)
    }, 250)
  }

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    commit({ ...s, [key]: value })

  async function toggleLive(on: boolean) {
    setLiveError(false)
    if (on) {
      const granted = await chrome.permissions.request({ origins: [CNB_ORIGIN] })
      if (!granted) {
        setLiveError(true)
        return
      }
      set('liveRates', true)
      // saving is debounced; rates are downloaded right away
      setTimeout(() => void send({ type: 'refreshRates' }), 400)
    } else {
      set('liveRates', false)
      await chrome.permissions.remove({ origins: [CNB_ORIGIN] })
    }
  }

  const updateRow = (i: number, patch: Partial<EngineRow>) =>
    commit(
      s,
      rows.map((r, j) => (j === i ? { ...r, ...patch } : r)),
    )

  const hasInvalid = rows.some((r) => !rowValid(r))

  return (
    <main>
      <header class="top">
        <img src="/icons/icon-48.png" alt="" width="40" height="40" />
        <div>
          <h1>{t('optHeading')}</h1>
          <div class="sub">{t('optSubtitle')}</div>
        </div>
      </header>

      <nav class="anchors" aria-label={t('optHeading')}>
        <div class="anchor-list">
          {NAV.map((n) => (
            <a key={n.id} href={`#${n.id}`} aria-current={active === n.id ? 'true' : undefined}>
              {t(n.label)}
            </a>
          ))}
        </div>
        <span class={`status${saved ? ' on' : ''}`} role="status">
          {saved && (
            <>
              <Icon d={ICONS.check} size={13} />
              {t('optSaved')}
            </>
          )}
        </span>
      </nav>

      <Section id="shortcut" title={t('optNavShortcut')} hint={t('optShortcutHint')}>
        <ShortcutCard shortcut={shortcut} />
      </Section>

      <Section id="behavior" title={t('optBehavior')} hint={t('optBehaviorHint')}>
        <div class="card">
          <ToggleRow
            title={t('optPrefillT')}
            desc={t('optPrefillD')}
            checked={s.prefillSelection}
            onChange={(v) => set('prefillSelection', v)}
          />
          <ToggleRow
            title={t('optClipboardT')}
            desc={t('optClipboardD')}
            checked={s.clipboardUrl}
            onChange={(v) => set('clipboardUrl', v)}
          />
          <ToggleRow
            title={t('optSwitchT')}
            desc={t('optSwitchD')}
            checked={s.switchToExisting}
            onChange={(v) => set('switchToExisting', v)}
          />
        </div>
      </Section>

      <Section id="sources" title={t('optSources')} hint={t('optSourcesHint')}>
        <div class="stack">
          <div class="card pad">
            <div class="chips">
              {SOURCES.map((src) => (
                <Chip
                  key={src.key}
                  checked={s.sources[src.key]}
                  onChange={(v) => set('sources', { ...s.sources, [src.key]: v })}
                >
                  {t(src.label)}
                </Chip>
              ))}
            </div>
          </div>
          <div class="card pad">
            <div class="fields">
              <NumberField
                label={t('optHistoryDays')}
                unit={t('optUnitDays')}
                min={1}
                max={365}
                value={s.historyDays}
                onInput={(v) => set('historyDays', v)}
              />
              <NumberField
                label={t('optHistoryMax')}
                unit={t('optUnitItems')}
                min={10}
                max={1000}
                value={s.historyMax}
                onInput={(v) => set('historyMax', v)}
              />
            </div>
          </div>
        </div>
      </Section>

      <Section id="engines" title={t('optEngines')} hint={t('optEnginesHint')}>
        <div class="card">
          <div class="engine head" aria-hidden="true">
            <span>{t('optEngDefault')}</span>
            <span>{t('optEngName')}</span>
            <span>{t('optEngAliasesShort')}</span>
            <span>{t('optEngUrl')}</span>
            <span />
          </div>
          {rows.map((r, i) => (
            <div class={`engine${rowValid(r) ? '' : ' invalid'}`} key={r.id + i}>
              <input
                type="radio"
                name="default-engine"
                aria-label={`${t('optEngDefault')}: ${r.name}`}
                checked={s.defaultEngine === r.id}
                disabled={!rowValid(r) || !r.url.includes('%s')}
                onChange={() => set('defaultEngine', r.id)}
              />
              <input
                type="text"
                aria-label={t('optEngName')}
                value={r.name}
                onInput={(e) => updateRow(i, { name: e.currentTarget.value })}
              />
              <input
                type="text"
                aria-label={t('optEngAliases')}
                value={r.aliases}
                onInput={(e) => updateRow(i, { aliases: e.currentTarget.value })}
              />
              <input
                type="text"
                aria-label={t('optEngUrl')}
                value={r.url}
                onInput={(e) => updateRow(i, { url: e.currentTarget.value })}
              />
              <button
                type="button"
                class="icon"
                aria-label={`${t('optEngRemove')}: ${r.name}`}
                title={t('optEngRemove')}
                onClick={() =>
                  commit(
                    s,
                    rows.filter((_, j) => j !== i),
                  )
                }
              >
                <Icon d={ICONS.trash} />
              </button>
            </div>
          ))}
          {hasInvalid && <p class="error">{t('optEngInvalid')}</p>}
          <p class="caption">{t('optDefaultEngine')}</p>
          <div class="table-foot">
            <button
              type="button"
              onClick={() =>
                commit(s, [...rows, { id: `custom-${Date.now()}`, name: '', aliases: '', url: '' }])
              }
            >
              <Icon d={ICONS.plus} size={14} />
              {t('optEngAdd')}
            </button>
            <button
              type="button"
              class="quiet"
              onClick={() =>
                commit(
                  { ...s, defaultEngine: DEFAULT_SETTINGS.defaultEngine },
                  toRows({ ...DEFAULT_SETTINGS, engines: DEFAULT_ENGINES }),
                )
              }
            >
              {t('optEngReset')}
            </button>
          </div>
        </div>
      </Section>

      <Section id="calculator" title={t('optCalc')} hint={t('optCalcHint')}>
        <div class="card">
          <ToggleRow
            title={t('optQuickT')}
            desc={t('optQuick')}
            checked={s.quick}
            onChange={(v) => set('quick', v)}
          />
          <div class="rowitem">
            <div class="fields">
              <NumberField
                label={t('optVat')}
                unit="%"
                min={0}
                max={100}
                value={s.vatRate}
                onInput={(v) => set('vatRate', v)}
              />
              <label class="nf">
                {t('optBaseCur')}
                <span class="nf-box">
                  <input
                    type="text"
                    maxLength={3}
                    value={s.baseCurrency}
                    onInput={(e) => set('baseCurrency', e.currentTarget.value.toUpperCase())}
                  />
                </span>
              </label>
            </div>
          </div>
          <ToggleRow
            title={t('optLiveT')}
            desc={t('optLiveHint')}
            checked={s.liveRates}
            onChange={(v) => void toggleLive(v)}
          />
          {liveError && <p class="error">{t('optLiveDenied')}</p>}
        </div>
      </Section>

      <footer class="bottom">
        <span>{t('optAutoSave')}</span>
        <button
          type="button"
          class="danger"
          onClick={() => {
            commit(DEFAULT_SETTINGS, toRows(DEFAULT_SETTINGS))
          }}
        >
          <Icon d={ICONS.reset} size={15} />
          {t('optReset')}
        </button>
      </footer>
    </main>
  )
}

render(<App />, document.getElementById('app')!)
