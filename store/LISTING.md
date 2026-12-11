# Chrome Web Store submission kit (English)

Everything below is ready to paste into the Developer Dashboard.

## Files

| Dashboard field                         | File                                                                                                      |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Package                                 | `store/command-palette-0.1.2.zip`                                                                         |
| Store icon (128×128)                    | `store/icon-128.png` (also `store/icon-512.png` for other uses)                                           |
| Screenshots (1280×800, max 5)           | `store/screenshots/1…5-*.png`, upload in this order                                                       |
| Small promo tile (440×280, required)    | `store/promo-small-440x280.png`                                                                           |
| Marquee promo tile (1400×560, optional) | `store/promo-marquee-1400x560.png`                                                                        |
| Privacy policy URL                      | https://github.com/onbezucha/chrome-command_palett/blob/main/PRIVACY.md (push first; repo must be public) |
| Homepage URL                            | https://ondrejbezucha.com                                                                                 |
| Support URL                             | https://github.com/onbezucha/chrome-command_palett/issues                                                 |

Screenshots are real renders of the built extension UI (fake demo data, generic "Acme Docs" page behind the overlay; no third-party branding).

## Store listing

- **Name:** Command Palette
- **Category:** Productivity → Workflow & Planning
- **Language:** English
- **Summary (≤132 chars):**
  Arc-style Command Bar: search tabs, bookmarks, history and commands, with a calculator and converters.

- **Description:**

```
Command Palette puts a fast, keyboard-driven Command Bar over any web page. Press Alt+K (Option+K on Mac), type, hit Enter.

SEARCH EVERYTHING AT ONCE
• Fuzzy-search open tabs, other windows, recently closed tabs, bookmarks and history in a single list
• Narrow the search with filters: @tabs, @windows, @bookmarks, @history, @closed, @actions
• Matching words are highlighted, and the full URL and last-used time are shown for the selected result
• Jump to another browser window by the titles and domains of its tabs

INSTANT RESULTS
• Calculator (own parser, no eval), unit and currency conversion, VAT, date and time
• Timers that survive the browser going idle
• Handy tools: UUID, encoding, JSON, color picker
• Emoji search: type ":" and a word

BUILT-IN COMMANDS
• New tab, copy the active tab's URL, close other or duplicate tabs, move the tab to a new window, open settings
• Custom search engines with @ prefixes (@g, @yt, @gh and your own)

PRIVATE BY DESIGN
• Everything runs locally on your device. No account, no backend, no analytics, no telemetry
• Your tabs, bookmarks and history never leave your browser
• The only optional network request is a daily exchange-rate download from the Czech National Bank (cnb.cz). It is off by default and needs your explicit permission
• No access to all websites: the Command Bar is injected only when you invoke it

Open source (MIT): https://github.com/onbezucha/chrome-command_palett
```

## Privacy practices tab

- **Single purpose:** Let users quickly search and switch between their open tabs, windows, bookmarks, history and browser commands from a keyboard-activated Command Bar, with built-in calculator and converters.
- **Permission justifications**
  - `tabs`: List, search, open and switch tabs and windows from the Command Bar.
  - `tabGroups`: Show the tab group name next to a tab result.
  - `sessions`: List and restore recently closed tabs.
  - `storage`: Store the user's settings and timers locally.
  - `bookmarks`: Search the user's bookmarks.
  - `history`: Search browsing history (default last 30 days) in the Command Bar.
  - `favicon`: Show site icons next to results.
  - `activeTab`: Inject the Command Bar into the current page only after the user invokes it with the keyboard shortcut or the "Open Command Bar now" button in the toolbar popup.
  - `scripting`: Inject the Command Bar script into the current page after the user invokes it.
  - `alarms`: Run user-created timers reliably while the service worker sleeps.
  - `notifications`: Notify the user when a timer finishes.
  - `clipboardWrite`: Copy results (calculation, emoji, color, page URL) when the user presses Enter.
  - `clipboardRead`: Offer the URL on the clipboard when the Command Bar is empty; can be switched off in settings.
  - Optional host permission `https://www.cnb.cz/*`: Download public exchange rates, only after the user enables live rates and grants it.
  - Web-accessible resources (http/https): The Command Bar script files must be loadable from the page it is injected into.
- **Remote code:** No, I am not using remote code. All code is in the package.
- **Data usage:** tick **Web history** (tabs, bookmarks and history are read locally to power search). Leave everything else unticked.
- **Certifications (tick all three):** data is not sold to third parties; not used or transferred for purposes unrelated to the single purpose; not used for creditworthiness or lending.

## Before submitting

1. Push `PRIVACY.md` and make the repo public.
2. Version is 0.1.2; bump `version` in `src/manifest.ts` and `package.json` before rebuilding.
3. Rebuild the zip: `npm run build && (cd dist && zip -qr ../store/command-palette-0.1.2.zip . -x "*.DS_Store")`
