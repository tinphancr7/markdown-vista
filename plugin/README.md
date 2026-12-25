# Markdown Vista

[Tiếng Việt](README.vi.md)

Read, navigate and edit Markdown inside Orca. Everything runs offline, in English or Vietnamese.

![Preview with contents](media/light.png)

## Features

- **Preview** with GitHub-style headings, tables, callouts, footnotes, emoji codes, front matter, common README HTML, KaTeX formulas and Mermaid diagrams.
- **Split view** with a highlighted editor, linked scrolling and a resizable divider. If an agent changes the file while you type, your cursor and undo history stay in place. Double-click the preview to find its source.
- **Formatting toolbar** above the editor for headings, bold, lists, quotes, links, tables, code and diagrams. It shows the formatting at the cursor, and you can hide it.
- **Diagrams that stay put.** While you edit a Mermaid diagram, the last working drawing stays and the line with the problem is named. Enlarge a diagram to save it as PNG or SVG.
- **Checklists** you can tick in the preview, and undo with Ctrl+Z.
- **Find** in the preview or in the source. Plain letters also match accented ones.
- **Contents** with search, collapsible levels and the current section highlighted. Write `[TOC]` on its own line to insert a table of contents. After following a link, **Back** returns to where you were. Word count and reading time are shown at the end.
- **Focused reading**, six color themes including Nord and high contrast, or match Orca. Choose a sans serif, serif or monospace font, text size, line spacing and page width.
- **Code blocks** with copy, wrap, collapse and line numbers.
- **Export** to one HTML file with fonts, formulas and diagrams included, on a light or dark page. Online images are linked, so they load when the page is opened. Open it in a browser to print or save as PDF. You can also copy the document with its formatting for Word or Google Docs.

## Use

Open a `.md`, `.markdown`, `.mdown` or `.mdx` file and choose **Markdown Vista** in the view toggle beside Source. Markdown Vista remembers whether you use the split view and the contents.

| Keys | Action |
| --- | --- |
| Alt+1, Alt+2, Alt+3 | Preview, Split or Read |
| Ctrl+F | Find |
| Enter, Shift+Enter | Next or previous match |
| Ctrl+Z, Ctrl+Y | Undo or redo |
| Alt+← | Back to where you were before a jump |
| Ctrl+B, Ctrl+I, Ctrl+K | Bold, italic or link in the editor |
| Tab, Shift+Tab | Move list items in or out. Press Esc, then Tab, to leave the editor |
| Esc | Close a panel or leave focused reading |
| +, −, 0, arrow keys | Zoom and move an enlarged diagram |
| ? | Show all shortcuts |

On macOS, use ⌘ instead of Ctrl, ⌥ instead of Alt and ⇧⌘Z to redo.

The interface follows Orca's language. To choose one yourself, open **Aa** → **Language**. Languages other than Vietnamese use English. The toolbar, line numbers and layout of the editor are under **Aa** → **Editor**.

## Limits set by Orca

- Orca opens `.md` files in its own editor first. Plugins cannot become the default.
- Plugins cannot read other files or use the network, so local and online images appear as labels. Images embedded as PNG, JPEG, GIF or WebP data are shown.
- Links to other files cannot be opened, but you can copy their path. Web links open in your browser.

Code in documents is never run, and MDX components are shown as text.

## Permissions

The plugin receives the document you open with it and sends back your edits. It uses `storage:own` to remember your view and appearance settings. It has no background process and no access to your folders.

Requires Orca Desktop 1.4.248 or later with isolated plugin frames turned on.

## License

[MIT](LICENSE). Bundled libraries and fonts are listed in [THIRD-PARTY.txt](THIRD-PARTY.txt).
