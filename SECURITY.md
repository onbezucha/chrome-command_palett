# Security policy

## Supported versions

Only the latest version on the `main` branch is supported.

## Reporting a vulnerability

Please do **not** open a public issue for security problems. Use GitHub's private reporting instead: open the **Security** tab of the repository and choose **Report a vulnerability**.

Include what you found, how to reproduce it, and the Chrome and Command Palette versions. You can expect a first reply within a few days. Once a fix is released you are welcome to be credited in the changelog.

## Scope and design

Command Palette reads tabs, bookmarks, history and (optionally) the clipboard, so the following guarantees matter:

- **Local only.** No backend, no analytics and no telemetry. The single optional network request is the daily CNB exchange rate, and only after you turn it on and grant the optional `cnb.cz` host permission.
- **No broad host access.** There is no `<all_urls>` host permission. The Command Bar overlay is injected only after you invoke Command Palette (`activeTab`).
- **Overlay isolation.** The overlay lives in a _closed_ Shadow DOM, so scripts of the page cannot read the dialog's content, and key presses typed into it do not bubble into the page. A page that already runs before Command Palette opens can still observe raw keyboard events in the capture phase; do not type secrets into the Command Bar.
- **No remote code and no dynamic evaluation.** No `eval`, `new Function` or `innerHTML`; the calculator uses its own parser.
- **No external messaging.** The service worker accepts messages only from Command Palette's own contexts, and URLs it opens are limited to `http(s)`, `file`, `ftp`, `chrome`, `chrome-extension` and `about`.
- **Favicons** are fetched by the service worker and passed to the overlay as data URLs, so the `_favicon` endpoint is not exposed to websites.

Known limitation: to inject the overlay, Chrome requires the overlay's script chunks to be web-accessible on `http(s)` pages, so a website can detect that Command Palette is installed. It cannot read anything from it.

## Dependencies

Runtime dependencies are kept minimal (`preact`, `fuse.js`, `@fontsource/montserrat`). `.npmrc` enforces a 7-day minimum release age for new packages, and `npm audit` is expected to report no vulnerabilities before a release.
