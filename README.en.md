# Qingluan UI（青鸾UI框架）

**[中文](README.md)**

A UI foundation for Vue 3 projects: tokenized base styles plus a component
library, with icons and self-hosted Chinese/English fonts built in. Change one
primary-color setting and the entire color scale, dark scheme, and contrast
decisions are recalculated.

The rules were distilled from real projects. When you start a new project, you
change the color, not the rules.

## Documentation site

**Read online**: <https://fer-apong.github.io/qingluan-ui/> (GitHub Pages;
switch between Chinese and English from the toolbar).

Run it locally:

```bash
git clone https://gitee.com/D_apong/qingluan-ui.git
cd qingluan-ui && npm install
npm run dev
# → http://127.0.0.1:5189/docs/index.html
```

The docs site is itself the first consumer of this system: its typography,
components, and dark mode all come from the same tokens.

## Fit and non-fit

Decide before you install; it is cheaper than uninstalling.

| Fits | Does not fit |
|---|---|
| Admin panels, content sites, marketing pages mixing Chinese and English | Projects not using Vue (no React or framework-free version) |
| Teams that want one visual language without maintaining their own component library | Mini-programs, canvas apps, email templates |
| Changing one primary color and getting the whole palette swapped | Heavy components such as rich-text editors or virtual scrolling (not provided) |
| Accessibility taken seriously: label binding, keyboard, focus handled by components | A Bootstrap-scale kitchen sink (components are added when a real need shows up) |

## Requirements

| Item | Requirement |
|---|---|
| Front-end framework | Vue 3.5+ (peerDependency, minor versions not locked) |
| Build tool | Anything that compiles `.vue` and `.ts`: Vite / Webpack / Rollup |
| Node | ≥ 20.19, only for running generators and builds |
| Browsers | Baseline 2024 (Chromium 111 / Safari 16.4 / Firefox 121) |
| Backend | None required. Data can come from props, static JSON, REST, or template variables |
| SSR | Supported. Components follow hard rules: no `window` in setup, IDs via `useId`, overlays via Teleport |
| Component text | Built-in zh-CN / en; your business copy stays yours |

## Install

The package is not on the public npm registry; install from a git tag (explicit
versions, explicit upgrades). Installing from git runs a full build first, so
the first install is slow:

```bash
npm i ui-standards@"git+https://gitee.com/D_apong/qingluan-ui.git#v3.9.0"
npx ui-theme init      # writes the color config + wires the style entry
npx ui-theme build     # generates tokens into your project
```

```ts
// main.ts
import 'ui-standards/styles'   // brings in all base styles

import { UiModal } from 'ui-standards'
```

For a greenfield project, copy the [`starter/`](starter/) template
(Vite + Vue 3 + TS; `npm i` then `npm run dev`). On intranets where npm is not
an option, run `node scripts/build-package.mjs` at the repo root to produce a
zip of the whole package.

Full setup steps, acceptance checklist, and FAQ: the "Getting started" page of
the documentation site.

## Change the primary color

After `npx ui-theme init`, edit `primary` in `ui.config.json`, then run
`npx ui-theme build`. The generator computes the full color scale, all dark-mode
values, and contrast decisions such as "should text on the primary color be
white or dark", and writes them into your project's `tokens.generated.css`.
Component code stays untouched.

To try colors without writing files: open the "Colors" page of the docs site
and type a value; the whole site recalculates live.

## What's inside

- **Foundation CSS**: design tokens, container / grid / breakpoints, component
  styles, behavioral utilities, with `index.css` as the single entry. No
  visual utility classes such as `.p-4`.
- **60 Vue components**: form controls, overlays (modal / drawer / popover /
  toast), data table, calendar, carousel, tree, pagination, stepper, and more,
  plus composables (scroll lock, focus trap, dismiss-on-outside-click, ...),
  all with type declarations.
- **Structural classes**: HTML primitives like `.container` / `.grid-*` /
  `.card` / `.btn` / `.img-frame` already carry sizing and responsive behavior.
  Full index in `src/styles/classes.json` and the "Classes" page of the docs site.
- **Icons**: 330 UI icons (Tabler, MIT) plus 71 brand logos (Simple Icons, CC0),
  with typed names. Register your own via `registerIcons()` in your project;
  the dependency stays untouched.
- **Self-hosted Chinese/English fonts**: Source Han Sans split into subsets,
  plus Geist regular and italic. No third-party font requests.
- **Six full-page assemblies** (the "Blocks" section of the docs site): form
  page / login / list page / detail page / admin shell / landing hero. Each
  block is a live component demo with complete single-file copy-paste code,
  named by pattern, not by business domain.
- **Charts**: no chart component built in. The "Charts" page of the docs site
  covers Apache ECharts 6 setup, token-aligned palettes, and a list of
  verified pitfalls.
- **Dark mode**: every value is derived from the primary color; nothing to
  tune by hand.

## Built-in component text in two languages

Component-owned text (pagination, calendar, upload, empty states, ...) ships
as zh-CN and en. `setUiLocale("en")` switches it everywhere at once; use
`UiLocaleProvider` to scope a language to a subtree. Your business copy is
passed in as props and never enters the language packs.

## License

| Asset | License | Requirement |
|---|---|---|
| Code | [MIT](LICENSE) | Keep the copyright notice |
| Source Han Sans / Geist | SIL OFL | Commercial use and modification allowed; keep the license text |
| UI icons (Tabler) | MIT | Keep the copyright comment at the top of the sprite |
| Brand logos (Simple Icons) | CC0 | No attribution needed; trademark rights are not granted |

## Versioning

The single source of the version number is `package.json`; releases are
annotated tags. Semantic versioning: component names, props, events, and named
slots are a stable contract; breaking changes bump the major version. DOM
structure and class-name details inside components are not part of the contract.
