# Command Palette

**Arc-style Command Bar for Chrome.**

Command Palette is a Chrome extension (Manifest V3) that puts a keyboard-driven **Command Bar** over any page. Search open tabs, other windows, recently closed tabs, bookmarks, history and built-in commands — plus instant results (calculator, conversions, emoji search, tools) — without touching the mouse.

Everything runs locally. No backend, no telemetry. The only optional network call is the daily CNB exchange rate, off by default. The UI ships in English (default) and Czech.

---

## Screenshots

### Search everything

![Search across tabs, bookmarks, recently closed tabs and history](docs/screenshots/tab-search.png)

Type anything to fuzzy-search open tabs, bookmarks, recently closed tabs and history at once; matching words are highlighted. The first row opens or searches what you typed. Filter chips and `@` prefixes narrow the search to one source.

### Instant results

![Calculator](docs/screenshots/calculator.png)

Math is evaluated as you type (own parser, no `eval`), together with unit and currency conversion, VAT, date and time, and small tools. **Enter** copies the result.

![Emoji search](docs/screenshots/emoji-search.png)

Type `:` and a word to search about 380 emoji by Czech or English name. **Enter** copies the emoji.

### Windows and commands

![Window switcher](docs/screenshots/windows.png)

Every other browser window is a result, found by the titles and domains of its tabs. **Enter** focuses it.

![Built-in commands](docs/screenshots/commands.png)

`@actions` lists the built-in commands: new tab, copy the active tab's URL, close other or duplicate tabs, move the tab to a new window and open settings.

### Settings

![Settings page](docs/screenshots/settings.png)

Choose which sources are searched, set the history window, VAT and base currency, turn on live CNB exchange rates and manage search engines (`@g`, `@yt`, `@gh` and your own).

---

## Table of contents

- [Installation](#installation)
- [Usage guide](#usage-guide)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [Command Bar in detail](#command-bar-in-detail)
- [Permissions and why they are needed](#permissions-and-why-they-are-needed)
- [Known limitations](#known-limitations)
- [Development](#development)
- [Architecture at a glance](#architecture-at-a-glance)
- [Privacy](#privacy)
- [License](#license)

---

## Installation

### From source (development build)

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/onbezucha/chrome-command_palett.git
   cd chrome-command_palett
   npm install
   ```

2. Build the extension:

   ```bash
   npm run build
   ```

   The unpacked extension is written to `dist/`.

3. Load it in Chrome:
   - Open `chrome://extensions`
   - Turn on **Developer mode** (top right)
   - Click **Load unpacked**
   - Select the **`dist/`** folder (not the repository root)

4. Pin Command Palette: click the puzzle-piece icon in the toolbar and pin **Command Palette**. Clicking the toolbar icon shows your current shortcut, a button to open the Command Bar right away and a link to change the shortcut.

> You need Chrome **121 or newer** to run the extension and Node.js **22.12+** (or 24+) to build it (`.nvmrc` pins 24).

### Live development

```bash
npm run dev
```

Starts Vite on `http://localhost:5173` with hot module replacement. After changing the code, hit **Reload** on the extension card in `chrome://extensions`; changes are rebuilt into `dist/`.

---

## Usage guide

Press the Command Bar shortcut (default `Alt + K`, i.e. `Option + K` on a Mac) anywhere in a normal web page. A floating search dialog appears over the page, focused and ready to type.

- Type to fuzzy-search **open tabs**, **other windows**, **bookmarks**, **recently closed tabs**, **history** (last 30 days, up to 200 entries) and **commands**.
- Matching words are highlighted in the result titles, and a line above the footer shows the full URL and when the selected result was last used.
- Use **↑ / ↓** to move, **Enter** to open, **Esc** to close.
- Clicking the dimmed background (scrim) also closes it.
- The **„search / open what you typed“ row** (for example _Search Google: seznam_) sits at the top of the results, right below instant results such as the calculator. **Enter** on it opens the typed text as a URL or searches the web; the matching tabs, bookmarks and history are listed below it (press **↓** to reach them). When nothing matches, it is the only row.
- On `chrome://` pages, the Chrome Web Store, and the New Tab page, the Command Bar opens as a **separate popup window** instead of an overlay — the browser does not allow injecting scripts there.

Prefix filters let you restrict the search to one source:

| Prefix      | Aliases                         | Filters               |
| ----------- | ------------------------------- | --------------------- |
| `@panely`   | `@panel`, `@tabs`, `@tab`       | Open tabs             |
| `@skupiny`  | `@skupina`, `@groups`, `@group` | Tab groups            |
| `@okna`     | `@okno`, `@windows`, `@window`  | Other browser windows |
| `@záložky`  | `@bookmark`, `@bookmarks`       | Bookmarks             |
| `@historie` | `@history`                      | History               |
| `@zavřené`  | `@closed`, `@recent`            | Recently closed tabs  |
| `@příkazy`  | `@action`, `@actions`           | Commands              |

Typing a prefix switches to that filter automatically; the filter chips above the results can also be clicked directly, and **Tab** cycles through them.

---

## Keyboard shortcuts

Default binding: `Alt + K` (`Option + K` on a Mac) opens or closes the Command Bar. You can change it at `chrome://extensions/shortcuts` (the toolbar icon links there).

To use a different shortcut (for example `Cmd + K`), open `chrome://extensions/shortcuts` and set it for **Command Palette**. Chrome refuses combinations it reserves for itself, and the field stays empty if another extension already owns the shortcut.

While the Command Bar is open:

| Key                | Action                                                         |
| ------------------ | -------------------------------------------------------------- |
| `↑` / `↓`          | Move the selection                                             |
| `Enter`            | Open the selected result (copy it, for instant results)        |
| `Alt + Enter`      | Open in the background and keep the Command Bar open           |
| `Cmd/Ctrl + Enter` | Open or search the typed text right away, whatever is selected |
| `Esc`              | Close                                                          |
| `Tab`              | Cycle the source filter                                        |

---

## Command Bar in detail

Built-in commands (find them with `@příkazy` / `@actions`):

| Command                                 | What it does                                                  |
| --------------------------------------- | ------------------------------------------------------------- |
| New tab                                 | Opens a new tab in the window the Command Bar was opened from |
| Copy URL of active tab                  | Copies the active tab's URL to the clipboard                  |
| Close other tabs / Close duplicate tabs | Cleans up the window the Command Bar was opened from          |
| Move tab to new window                  | Detaches the active tab into its own window                   |
| Add tab to group / new group            | Moves the active tab into an existing or a new tab group      |
| Remove tab from group / Collapse groups | Ungroups the active tab / collapses all groups in the window  |
| Copy URLs of all tabs                   | Copies the URL of every tab in the window, one per line       |
| Reopen last closed window               | Restores the most recently closed window                      |
| Sort tabs by domain                     | Orders unpinned, ungrouped tabs by domain                     |
| Discard inactive tabs                   | Frees memory by unloading tabs that are not active or playing |
| Open settings                           | Opens the settings page                                       |

**Tab actions:** `Alt+W` close, `Alt+P` pin, `Alt+D` duplicate, `Alt+M` mute, `Alt+N` move to a new window — applied to the selected tab row.

**Tab groups:** groups are results (found by name or by their tabs; `@skupiny` / `@groups` lists only groups). **Enter** expands the group and switches to it, `Alt+C` collapses or expands it, `Alt+U` ungroups it.

**Search engines and quick links:** type a prefix to search a service directly — `@g`, `@yt`, `@gh`, `@m`, `@w`, `@npm` (plus your own, see settings). A custom entry whose URL has no `%s` is a quick link: `@jira` opens that URL. Recently closed tabs are searchable with `@zavřené` / `@closed`.

**Window switcher:** when more than one normal browser window is open, every _other_ window is a result (the active tab's title and the number of tabs; the window the Command Bar was opened from is left out). It is found by the titles and domains of its tabs; `@okna` / `@windows` lists only windows. **Enter** focuses the window and restores it if it is minimised. Windows follow the „Open tabs“ source in settings.

**Instant results:** calculator (own parser, no `eval`), unit and currency conversion (built-in approximate rates, optionally the daily CNB rate), VAT, date and time, emoji search and tools (UUID, URL/Base64, JSON, colours with eyedropper, timers via `chrome.alarms`). **Enter** on an instant result copies it (or runs it, e.g. a timer) and shows „✓ Copied“; if the browser refuses to write to the clipboard, a red „Copy failed“ is shown and the Command Bar stays open.

**Emoji search:** type `:` followed by a word — `:heart`, `:srdce`, `:usmev` — or `emoji thumb`. Up to 8 matches are listed (Czech and English names, diacritics ignored), and **Enter** copies the selected emoji. A bare `:` lists the first few. The built-in set has about 380 common emoji (no skin-tone variants and not the full Unicode set); it is a plain list in `src/commandbar/quick/emoji.ts`, so it is easy to extend.

**Settings page:** sources, history window and size, behaviour (selected text pre-fill, clipboard URL, switch to an already open tab), VAT and currency, live rates, custom search engines. Stored in `chrome.storage.local`.

**Ranking rules:** instant results come first, then the „search / open what you typed“ row, then the groups: tabs, windows, bookmarks, recently closed tabs, history, commands. Within a group they are scored by fuzzy match quality, with small bonuses for recent use (decays over about a week), for frequent visits (history) and for a match at the start of the title. Tabs from all open windows are searchable, and matching ignores diacritics (`@prikazy` works like `@příkazy`). History that is already open as a tab, bookmark or closed tab is not shown twice.

**Duplicates:** „Close duplicate tabs“ and „switch to the already open tab“ compare URLs ignoring a trailing slash only; the `#hash` counts, because single-page apps use it to tell pages apart.

**Performance:** bookmarks and history are cached in `chrome.storage.session`. A stale cache is shown immediately and refreshed in the background (it is also warmed on browser start), while tabs are always read live, so the dialog paints without waiting.

---

## Permissions and why they are needed

| Permission       | Why                                                                                                                                                             |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tabs`           | List, open and switch tabs from the Command Bar.                                                                                                                |
| `tabGroups`      | Show the tab group name next to a tab.                                                                                                                          |
| `storage`        | Persist settings and timers locally (`chrome.storage.local` / `chrome.storage.session`).                                                                        |
| `bookmarks`      | Search bookmarks from the Command Bar.                                                                                                                          |
| `history`        | Search browsing history (last 30 days) from the Command Bar.                                                                                                    |
| `favicon`        | Render tab/bookmark favicons in the Command Bar.                                                                                                                |
| `activeTab`      | Inject the Command Bar overlay into the current page **only after you invoke Command Palette** — granted by the shortcut, and it expires when you switch pages. |
| `scripting`      | Deliver the overlay script into the page for the Command Bar.                                                                                                   |
| `sessions`       | List recently closed tabs and restore them.                                                                                                                     |
| `alarms`         | Run timers from the Command Bar so they survive the service worker going to sleep.                                                                              |
| `notifications`  | Show the timer notification when it fires.                                                                                                                      |
| `clipboardWrite` | Copy results (calculator, emoji, colours, the page URL) to your clipboard.                                                                                      |
| `clipboardRead`  | Offer the URL from your clipboard when the Command Bar is empty (can be turned off in settings).                                                                |

**No `<all_urls>` host permission.** Command Palette never requests blanket access to all websites. The only optional host permission is `https://www.cnb.cz/*`, requested solely if you turn on live exchange rates.

---

## Known limitations

- The overlay cannot run on `chrome://` pages, the Chrome Web Store or the New Tab page. Command Palette falls back to a popup window there.
- Chrome grants `activeTab` only after a shortcut or a click on the extension icon, so the overlay is always opened that way.
- The service worker cannot read the clipboard; the Command Bar reads it from the page. Writing uses `navigator.clipboard` with a fallback to `document.execCommand('copy')`; some pages may still block both.
- Emoji search uses a curated list of about 380 emoji, not the full Unicode set.
- The window switcher needs at least two normal windows; popup and app windows are not listed.
- Enter on the first row searches the web, so opening a known page by a short name needs one **↓** (or `Cmd/Ctrl + Enter` to search straight away).
- Chrome remembers shortcuts it assigned earlier — after changing the default, set it manually in `chrome://extensions/shortcuts`.
- `Ctrl`/`Cmd` + `1…9` are reserved by Chrome and are never used as Command Palette shortcuts.

---

## Development

```bash
npm run dev      # Vite dev server with HMR (port 5173)
npm run build    # type-check (tsc --noEmit) + production build into dist/
npm run test     # Vitest unit tests
npm run lint     # ESLint
npm run format   # Prettier
```

**Stack:** TypeScript (strict), Preact, Vite with `@crxjs/vite-plugin`, `fuse.js`, Vitest, plain CSS (no CSS framework).

---

## Architecture at a glance

```
src/
  manifest.ts            # MV3 manifest, permissions, commands
  background/            # stateless service worker: messages, index cache, tab actions, timers, rates
  commandbar/            # overlay + popup fallback + CommandBar component, matcher, prefixes,
                         # match highlighting (highlight.ts), clipboard helper (clipboard.ts)
    quick/               # instant results: calculator, units, VAT, date/time, emoji, tools
  options/               # settings page
  shared/                # typed messages, settings, shared types
```

- The service worker is **stateless** — state lives in `chrome.storage.session` / `local`.
- Contexts communicate through typed messages (`shared/messages.ts`).
- The overlay lives in a closed Shadow DOM, so the page's stylesheet can neither break the dialog nor be broken by it, and the page's scripts cannot read its content.
- Favicons are fetched by the service worker and handed to the overlay as data URLs.

---

## Privacy

- All data stays in `chrome.storage` on your machine.
- No analytics, no telemetry, no remote servers. The CNB request happens only if you enable live rates and grant the optional permission.
- See [SECURITY.md](SECURITY.md) for the security design and how to report a vulnerability.

---

## License

[MIT](LICENSE)
