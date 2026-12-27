# PanPhyMD

A Markdown and LaTeX editor with a live preview. Entry point: `tools/panphymd.html`. Its guide is
`sample_doc.md`, opened by Guide in the app. This file is for whoever changes the code.

HTML, CSS and ES modules, no build step.

| File | Holds |
| --- | --- |
| `js/main.js` | Start-up, rendering, scroll sync, toolbar actions, Present mode, HTML export, autosave |
| `js/rendering.js` | The `marked` math extension and Markdown source preparation |
| `js/utils.js` | Telling currency amounts from `$...$` math |
| `js/state.js` | Browser storage: draft, snapshots, preferences, unsaved changes |
| `js/ui.js` | Theme, text size, dialogs, image links and local images |
| `js/copy.js` | Copying equations and tables from the preview |
| `js/image-actions.js` | The alignment and width menu for a picture in the preview |
| `js/embedded-images.js` | Folding embedded image data in the editor; `#import=` and `#open=` links |
| `js/page-preview.js` | Page Preview and print layout with Paged.js |
| `templates/` | Snippets for Insert → Math and Insert → Table |

## When you change something

- **Math** is read by a `marked` extension, not escaped beforehand, and MathJax typesets only the elements it
  makes. A stray dollar sign therefore never becomes math. All output passes through DOMPurify.
- **Rendering is incremental.** Each top-level block of the document keeps its HTML and nodes; an edit parses the
  whole text but cleans, typesets and replaces only the blocks that changed (`groupHtmlBlocks` and `diffBlocks` in
  `js/rendering.js`). A document with `\newcommand`, `\label` or `\ref` is always rendered whole,
  after a pause in typing if that is slow.
- **Editing the text from code** goes through `replaceInputRange`; setting the editor's value empties Undo.
- **marked** stays at 4.x: the code highlighting callback needs it. Library versions are pinned in
  `tools/panphymd.html`, and Paged.js in `js/page-preview.js`.
- **Embedded images** are folded to short placeholders in the editor only. Saved documents, copies and exports
  hold the full data.
- **Links from other apps:** PanPhyMech and PanPhyCircuits send one image as `panphymd.html#import=<JSON>`, which
  is added to the draft. `#open=<JSON>` with `{"markdown": "..."}` opens a whole document, up to 500,000
  characters, after asking. The data is in the link because the new tab may have separate storage.
- **Storage keys** are the `markdown…` names in `js/state.js`. Renaming one loses people's drafts.
- **The 900px breakpoint,** below which Edit and Preview are tabs, is in both `js/main.js` and the CSS.
- **Any new file** goes in `ASSETS_TO_CACHE` in `sw.js` and in the app's offline requirements in `index.html`.
  Then bump `BUILD_ID`.

## Tests

```sh
node --test tools/panphymd/tests/*.test.cjs
```
