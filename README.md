# Markdown Vista

[Tiếng Việt](plugin/README.vi.md)

A Markdown reader and editor for [Orca](https://github.com/stablyai/orca). Split view, search, tickable checklists, Mermaid diagrams, KaTeX formulas and export. Everything runs offline, in English or Vietnamese.

![Markdown Vista in light preview and dark split view](plugin/media/cover.jpg)

## Install

Requires Orca Desktop 1.4.248 or later with isolated plugin frames turned on.

```sh
orca plugin install tinphancr7/markdown-vista
```

Orca shows what the plugin can access and prints the command to approve it. Then open a Markdown file and choose **Markdown Vista** in the view toggle beside Source.

See the [guide](plugin/README.md) for features, shortcuts, permissions and known limits.

## Development

```sh
npm ci
npm run build   # src/ → plugin/editor/
npm test        # browser tests
```

The tests run on Windows and need headless Chromium: `npx playwright-core install chromium-headless-shell`.

| Path | Contents |
| --- | --- |
| `src/` | Source |
| `plugin/` | The plugin as Orca loads it, including the built files |
| `tests/` | Browser tests |
| `media.mjs` | Draws the icon, cover and screenshots |
| `pack.ps1` | Packs `plugin/` into a ZIP |

Orca installs from the version tags. They point to the `release` branch, which holds only the contents of `plugin/`.

## License

[MIT](LICENSE). Bundled libraries and fonts are listed in [THIRD-PARTY.txt](plugin/THIRD-PARTY.txt).
