# Contributing to Command Palette

Thanks for your interest! Bug reports, ideas and pull requests are welcome.

## Setup

```bash
git clone https://github.com/onbezucha/chrome-command_palett.git
cd chrome-command_palett
npm install
npm run dev
```

Load the `dist/` folder via `chrome://extensions` → **Developer mode** → **Load unpacked**. See the [README](README.md#installation) for details (Node.js 22.12+ or 24+, Chrome 121+).

## Before you open a pull request

```bash
npm run lint
npm run test        # npm run coverage for a coverage report
npm run build
```

- Code is formatted with Prettier (`npm run format`).
- Add or update unit tests next to the code you change (`*.test.ts`). Service worker code can use the `chrome.*` mock in `src/test/chromeMock.ts`.
- Add a line to the `[Unreleased]` section of [CHANGELOG.md](CHANGELOG.md).
- Keep UI strings in `public/_locales` (Czech and English).

## Scope and privacy

Command Palette runs fully locally. Pull requests that add telemetry, remote servers or broad host permissions (such as `<all_urls>`) will not be accepted. Any new permission needs a justification in the README table.

## License

By contributing you agree that your contribution is licensed under the [MIT License](LICENSE).
