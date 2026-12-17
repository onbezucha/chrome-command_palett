# Changelog

All notable changes to Command Palette are documented here.

## [Unreleased]

### Added

- Tab groups are results: search them by name or by the titles and domains of their tabs, or list only groups with `@groups` / `@skupiny`. **Enter** expands the group and switches to its most recent tab, `Alt+C` collapses or expands it and `Alt+U` ungroups it.
- New commands: add the tab to an existing or a new group, remove the tab from its group, collapse all tab groups, copy the URLs of all tabs in the window, reopen the last closed window, sort tabs by domain (pinned and grouped tabs stay in place) and discard inactive tabs to free memory.
- Quick links: a custom search engine whose URL has no `%s` opens that URL directly (`@jira`). Engines with a `%s` URL typed without text now open the site's home page.
- GitHub Actions workflow (format check, lint, tests and build), `npm run format:check` and `npm run coverage`.
- Unit tests for the service worker (`chrome.*` mock in `src/test/chromeMock.ts`).

### Changed

- The emoji data is a separate chunk loaded the first time you type an emoji query, which makes the injected overlay about 11 kB smaller.
- Code comments, test names and console messages are now in English.

## [0.1.4]

### Changed

- Redesigned the settings page: a shortcut card with a "Change shortcut" button, sections with descriptions, toggle switches, source chips and a search engine table with a default-engine selector.

## [0.1.3]

### Changed

- Redesigned the toolbar popup: the shortcut is shown as keys with a "Change shortcut" button below it, Settings is a full-width button, and a missing shortcut now offers "Set shortcut" as the main action.

## [0.1.2]

### Added

- The toolbar icon now opens a small popup with the current shortcut, an "open now" button and a link to change the shortcut.

### Fixed

- Repeated clicks or shortcuts no longer open several Command Bar windows.

## [0.1.1]

### Changed

- New extension icon and English-first store listing (default locale is now English).

### Added

- MIT license, README screenshots, `CONTRIBUTING.md` and GitHub issue templates for the public repository.
- Command Bar features ported from the `chrome-arc` project: recently closed tabs (`@zavřené`), search-engine prefixes (`@g`, `@yt`, `@gh`, `@m`, `@w`, `@npm`), per-tab actions (`Alt+W/P/D/M/N`), close-others / close-duplicates / move-to-new-window commands, frecency ranking, background open (`Alt+↵`), selected-text and clipboard pre-fill.
- Instant results: calculator, unit and currency conversion, VAT, date and time, UUID / URL / Base64 / JSON / colour tools and timers.
- Match highlighting in result titles and a detail line for the selected result (full URL, last used time).
- Window switcher: other browser windows appear as results (`@okna` / `@windows` filter, searchable by tab titles and domains); Enter focuses the window and restores it if minimized.
- Emoji search as an instant result: `:heart`, `:srdce` or `emoji palec` lists matching emoji (Czech and English names, diacritics ignored); Enter copies the emoji. Built-in set of ~380 common emoji, no new dependency.
- Settings page (`options_ui`) with optional live CNB exchange rates.
- New permissions: `sessions`, `alarms`, `notifications`; optional host permission `https://www.cnb.cz/*`.

### Security

- The overlay now uses a closed Shadow DOM and stops keyboard events from bubbling into the page, so websites cannot read the dialog's content.
- Favicons are fetched by the service worker and passed to the overlay as data URLs; the `_favicon` web-accessible resource (readable by every website) was removed.
- Only `http(s)`, `file`, `ftp`, `chrome`, `chrome-extension` and `about` URLs are opened from results.
- Dev dependencies updated with `npm audit fix` (`cross-spawn`, `minimatch`); added `SECURITY.md`.

### Changed

- Extension renamed from „Trail“ to „Command Palette“ (UI, manifest, docs, package name).
- Naming unified: the UI, manifest description and settings page now say „Command Bar“ and „Trail“ instead of „Command panel“ and „Chrome: Command panel“.
- The „search / open what you typed“ row is now first (right after instant results such as the calculator), so Enter searches by default and matching tabs, bookmarks and history are below it.
- Command Bar index now reads tabs live and caches bookmarks and history in `storage.session` (replaces the `indexUpdated` streaming).
- The single shortcut is `Alt+K`; the toolbar icon opens the Command Bar.
- The manifest and the popup use localized strings from `public/_locales`.

### Fixed

- Command Bar opened late after a pause (the whole history was reloaded first) and sometimes did not take focus until a click: stale cache is now served immediately, the cache is warmed on startup, and the input retries focusing.
- Concurrent session writes (opening × cache refresh) could overwrite each other; `invoker` and `cache` now use separate keys, and a storage quota error no longer breaks the index.
- „Close duplicate tabs“ treated different `#hash` routes as duplicates.
- Calculator: `-2^2` now gives −4; `1,000.50` and `1.000,50` are accepted.
- File names such as `README.md` are searched instead of opened as URLs; words like `facade` are no longer shown as colours.
- Selection could point past the end of the list after closing a tab; `Alt+↵` on a recently closed tab now opens it in the background.

### Removed

- Internal `SPEC.md` (the design notes are no longer part of the public repository).
- Sidebar (`sidePanel`), favorites, pinned tabs, JSON export/import, Quick Window and their shortcuts and permission (`sidePanel`).

## [0.1.0] — 2026-09-21

### Added

- Chrome MV3 extension skeleton: manifest with `tabs`, `tabGroups`, `sidePanel`, `storage`, `bookmarks`, `history`, `favicon`, `activeTab`, `scripting` and `clipboardRead` permissions — no blanket host permissions.
- **Sidebar** (`chrome.sidePanel`): live list of the current window's tabs, native tab groups as collapsible sections, favorites grid (max 8), persistent pinned tabs, drag & drop reordering, export/import of the dataset as JSON.
- **Command Bar**: fuzzy search over tabs, bookmarks, history (30 days) and built-in commands; overlay injected via `activeTab`, popup-window fallback on `chrome://`, the Web Store and the New Tab page; prefix filters (`@panely`, `@záložky`, `@historie`, `@příkazy`) and filter chips.
- **Quick Window**: 480×600 popup opened beside the current window, URL pre-filled from the clipboard, and a “Move to this window” action.
- Three rebindable shortcuts: `Alt+K` (Command Bar), `Alt+Shift+N` (Quick Window), `Alt+Shift+S` (sidebar).
- Localization: Czech (default) and English.
- Unit tests for the store migration, the prefix parser, the matcher ranking and the fallback resolver.
