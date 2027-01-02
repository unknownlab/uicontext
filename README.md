<p align="center">
  <img src="www/public/favicon.svg" width="56" height="56" alt="">
</p>

<h1 align="center">UiContext</h1>

<p align="center">Components and app templates for <a href="https://github.com/Effect-TS/effect/tree/main/packages/effect/src/ui">Effect UI</a> and StyleX.<br>Installing an item copies its source into your app.</p>

<p align="center">
  <a href="https://uicontext.com/launch.mp4"><img src="www/public/launch-poster.jpg" width="720" alt="A 40-second tour of UiContext: live app templates and the install command"></a>
  <br>
  <a href="https://uicontext.com/launch.mp4">Watch the 40-second tour</a>
</p>

<p align="center"><a href="https://uicontext.unknownlab.io/docs">Docs</a> · <a href="https://uicontext.unknownlab.io/docs/components">Components</a> · <a href="https://uicontext.unknownlab.io/blocks">Templates</a> · <a href="https://uicontext.unknownlab.io/downloads">Downloads</a></p>

Based on [UiContext](https://github.com/checkfu/uicontext), distributed under the [MIT license](LICENSE). The catalog covers Web, Android Native, GPUI Desktop and OpenTUI. Availability varies by component. Use the host filters at `/docs/components` or search for **Work records** to try `/docs/components/record-detail#example-work-records`. The browser example uses Data Grid, Detail and Property Pickers; the Code tab lists the extra packages and shows the file to copy.

## Try a desktop or terminal app

On the home page, **Desktop & terminal** opens screenshots from the GPUI renderer and OpenTUI frames. In **Blocks**, search by task, select a section and filter by host. **Web preview** opens the live browser app; **Docs & code** shows the source and install commands. A host label on an individual screen means there is an installable view, not a standalone app.

**Database** and **SaaS dashboard** have standalone source ZIPs in **Downloads**. The site build writes them to `www/dist/examples/` from registry files and the build scaffolds in `showcase/sources/`. Extract a ZIP and follow its README:

- **GPUI Desktop:** install Node 24, Bun, Rust, CMake, Ninja and Xcode tools on macOS. Run `bun install --ignore-scripts`, `npm run doctor`, `npm run setup`, then `npm start` (or `npm run build` without launching). GPUI builds for the current OS. The ZIP includes a manual GitHub Actions workflow for Windows x64 and Linux x64 builds on their own runners. It does not publish releases.
- **OpenTUI:** run `bun install --ignore-scripts` and `bun start`. On a Mac, `bun run build`, `bun run build:windows` and `bun run build:linux` compile local, Windows x64 and Linux x64 (glibc) executables into `dist/`.

These are source projects, separate from the verified Showcase binary release process.

## Install

Pin `effect`, which includes Effect UI, in your root `package.json`. Bun needs this before `add` works.

```json
{
  "overrides": {
    "effect": "4.2.2"
  }
}
```

Then add items from your app:

```sh
npx shadcn@latest add https://uicontext.unknownlab.io/r/app-setup.json
npx shadcn@latest add https://uicontext.unknownlab.io/r/data-grid.json
```

Start a whole app from a template:

```sh
npx shadcn@latest add https://uicontext.unknownlab.io/r/issue-tracker.json
```

Every template is listed in [Blocks](https://uicontext.unknownlab.io/blocks).

[Installation](https://uicontext.unknownlab.io/docs/installation) covers new apps, existing apps and monorepos. [Updating](https://uicontext.unknownlab.io/docs/updating) covers pinning and upgrades. [Testing](https://uicontext.unknownlab.io/docs/testing#kit-tests) covers the kit's own tests in your app, which tell what an edit or an update broke.

## Develop

```sh
bun install --frozen-lockfile
bun run dev       # the docs site
bun run verify    # everything CI runs
```

| Task | Command |
| --- | --- |
| Browser tests | `bun run test:browser` (needs Playwright Chromium, or set `CHROME_PATH`) |
| Install tests in fresh apps | `bun run test:consumer` |
| Strict budget | `bun run strict`: non-null assertions, `any`, casts and `Schema.Number` in `src/`, each family's count only goes down |
| Rebuild the registry | `bun run registry:generate` |
| Rebuild the API reference | `bun run api:generate` |
| Change theme values | edit `tokens/source.ts`, then `bun run tokens` |

## Deploy

`bun run verify` builds and checks `www/dist`. Run `node showcase/check-downloads.ts` after the build to check Downloads, search and Work records with Chromium in both themes at 320 and 1280 pixels. The upstream Cloudflare Pages workflow is not the deployment path for this catalog. For a separate Cloudflare Pages installation:

```sh
bun run verify
npx wrangler@4.169.1 pages deploy www/dist --project-name uicontext --branch main
```

MIT licensed.

## UiContext Showcase · internal builds

The offline gallery lists runnable scenarios, not every installable package. Search by task or component, or cycle categories. Each entry describes the demo, lists its hosts and shows the install command for this host. Install commands copy the library pieces, not the gallery's fixtures. Run `bun showcase/generate.ts` after changing renderer imports, fixture metadata or the registry. It discovers renderer imports and template entries and checks their files against the catalog and registry. Commit `showcase/shared/index.ts` with the change. The apps do not read the registry at runtime.

- **Navigation:** page through the release queue in Tabs, then use Breadcrumbs to go back. In Split View follow a related task and resize. In Menu change the sort order. Android and GPUI have a searchable Command Menu; OpenTUI has one in Inbox.
- **Forms:** try free text or a suggestion in Autocomplete. In Repeating Fields assign a priority, add and reorder reviewers, try duplicate names and reduce the budget below ten minutes per person. In Date Picker choose a time and a day outside the release window, then fix the date or change the range. The sample clock starts on June 15, 2026.
- **Overlays:** cancel a deletion in Dialog, then confirm and undo. On Android and GPUI use Context Menu to change priority and inspect the Popover. The explicit Change priority button works without a secondary click or long press.
- **Data Grid:** filter by title, sort and select tasks. **Database** opens the Tables template, with linked records and editing. **SaaS dashboard** opens the account workspace. Android also includes Shop, Issue tracker, Team chat and Chat. Templates have their own navigation and may follow system appearance. Reset remounts the workspace.
- **Messages:** on GPUI use Composer for a text-only Quick Reply about an issue. On OpenTUI open Inbox, press Enter to select an issue, Tab to compose, Enter to send and Ctrl+K to search commands. Scout replies from local data. On Android open Team chat for channels and threads.

Primitives includes Switch, Checkbox, Button, Rating, Radio Group and Segmented Control. Try selecting a score twice to clear it. Reset restores the sample data.

Open **Records → Work records** on Android, GPUI or OpenTUI. Find `keyboard`, open the row and edit its title in Record Detail. The field editor updates a draft, not the list. Open the status picker, cancel it and check that the title survives. Try a one-character title and **Save record**, then correct it and choose a status. The first valid save deliberately fails locally. **Retry** writes the draft and returns to the list. If the record no longer matches, the filter clears to reveal it. Back from the draft discards it. New record starts a separate draft. The text file is generated from the current draft; preview it without opening a system picker. Delete record asks for confirmation. Undo change restores the last list snapshot, including a removed row.

Fields displays values; Detail edits the title and Property Pickers edits the status. OpenTUI offers **Review fields** and returns keyboard focus to the saved row. GPUI shows the selected row rather than moving keyboard focus and uses the picker label for the status summary. Android uses the native list, detail, picker and field rows. Device interaction still needs an authorized build.

Use Node 24.21, Bun 1.4.2 and Python 3.11+. From the checkout root run `bun install --frozen-lockfile`, `bun x tsc -p showcase --noEmit` and `bun x vitest run test/showcase.test.ts`. Android and desktop have separate lockfiles. Refresh both with `bun install --ignore-scripts` in each directory after an Effect version change.

### Terminal

`python3 showcase/package.py` builds and checks a ZIP in `showcase/dist/` on macOS arm64, Linux x64 glibc or Windows x64. OpenTUI 0.9.12 includes a native library for each. The script reopens the archive, checks CRCs and runs `python3 showcase/smoke.py /absolute/path/to/unpacked/uicontext-showcase` on Unix. On Windows it checks the embedded DLL, not runtime loading. Run `./uicontext-showcase.exe` in Windows Terminal without Bun. A `--windows-probe` cross-build requires isolated win32-x64 dependencies and is not a release build.

Use Up/Down and Enter to open a demo, Left/Right for categories and `i` for the description and install command. In the scheduling and reviewer forms, use 1–3 outside text entry to change panes. In Inbox, Database and SaaS dashboard use Ctrl+B to return to the gallery and Ctrl+R to reset; those apps own their other shortcuts, including quit. Space activates switches, checkboxes and buttons. Use arrows and Enter for choices. In Work records use `/` to filter, Enter to open and edit, and Escape to cancel the active editor. Outside text entry, `r` resets and Escape returns. Resize to 32 columns and back. `/` starts search, Enter applies, Escape clears. Try `zzz`, then `digest`. `t` changes the background, `q` quits outside search. Check cursor and shell restoration.

### macOS desktop

Supply absolute paths to an audited arm64 Fabric host (`GPUI`), matching `JSI` and `HERMES` dylibs and `HERMESC` compiler. The host must load `Contents/Resources/index.bundle`, resolve `@executable_path/../Frameworks` and support smoke and test-driver modes. The JS packages alone do not supply this executable.

```sh
(cd showcase/desktop && bun install --ignore-scripts --frozen-lockfile)
bash showcase/desktop/bundle.sh && bash showcase/desktop/mac.sh
RN_GPUI_TEST_HEADED=1 bash showcase/desktop/smoke.sh
```

The DMG in `showcase/desktop/dist/` is ad hoc sealed, not Developer ID signed or notarized. The smoke mounts, copies out, ejects, checks the first frame from the embedded resource without a driver, then tests typing, empty results, theme, resize, clicks, reset and back. Without the headed flag the interaction phase is offscreen. Verify focus traversal and Finder launch separately. Do not disable OS security protections.

React Native 0.87.1, GPUI core 0.87.0-alpha.6 (Fabric, prebuilt dependencies 0.0.16), Hermes package 0.87.0-alpha.2 and testing 0.87.0-alpha.4. The current development host is not a pinned redistributable runtime. Windows and Linux x64 have upstream dependency entries, not verified executables. Obtain matching host builds and runtime dependencies on native runners, verify graphics backends, package the EXE plus DLLs or AppImage and exercise on clean systems before enabling those jobs. Do not ship test-driver binaries.

### Android

`bash showcase/android/build.sh` requires JDK 17, `ANDROID_HOME`, SDK 37, build-tools 37.0.0, NDK 27.1.12297006 and CMake. It uses Expo 58.1.5 / React Native 0.88.2 and the locked Expo template in a scratch directory. The release variant embeds Hermes bytecode; no Metro server or Internet permission. The build checks ZIP integrity, four ABIs and the Hermes bundle with `bun showcase/android/check.ts <apk>`. This does not test device interaction. The internal package `io.unknownlab.uicontext.showcase.internal` targets API 36, minimum 24. Output in `showcase/android/dist/` is unsigned and cannot be installed.

For an authorized test-signed APK, run `apksigner verify --verbose --print-certs "$APK"`, compare the expected fingerprint, then `adb install -r "$APK"` on a disposable emulator. Disconnect networking and stop Metro. Run `adb shell am start -W -n io.unknownlab.uicontext.showcase.internal/.MainActivity`. Check search, TalkBack labels, touch, theme, reset, hardware Back and all controls. Force-stop and relaunch offline. Public upgrades require a separate stable application ID, increasing version codes and an owner-controlled release key with an encrypted offline backup and tested recovery.

### Distribution gates

`.github/workflows/showcase.yml` is manual, read-only and internal only. `python3 showcase/report.py <artifact>` writes `SHA256SUMS`, `manifest.json` and `NOTES.md` beside one internal build. A dirty source, untested target or missing asset URL blocks publication. Before any authorized release require protected `showcase-vX.Y.Z` tags on trusted source, separate signing and protected publishing jobs, verified archives, exact URLs, notices and clean-machine smoke results. Review transitive notices including Bun, GPUI and native third-party dependencies. OpenTUI platform packages include LGPL-2.1-or-later FFmpeg obligations; preserve notices and verify source/relink provisions. Upstream attribution is in LICENSE.

The macOS 0.2.0 preview opens Database and SaaS dashboard as separate workspaces, with the smaller demos under Components. It is an ad hoc Apple Silicon build, not a Developer ID release. Apple has not notarized it and macOS may block it. Keep system protections enabled. `bash showcase/desktop/preview.sh` builds from `HEAD` with the pinned lockfiles, matching Fabric runtime, `JSI` pointing to its dylib and `NOTICES` pointing to the reviewed dependency notices. The manual `showcase-release.yml` workflow publishes only the reviewed draft for `showcase-v0.2.0` as a prerelease after verifying the DMG, manifest, checksum list and ad hoc signature.

`bun run build` then `bun showcase/check-downloads.ts` exercises the pre-release site from built files with external requests blocked. The `/downloads` guide and Markdown twin use only the reviewed snapshot in `www/src/downloads.ts`. Publish first, independently fetch and verify each URL and hash, then review the snapshot. Never link to internal CI archives. To withdraw, remove affected entries, rebuild and redeploy through the existing packaging overlay after approval. For site rollback restore the previous immutable release symlink, validate nginx, reload and restart the MCP service, then recheck home, downloads, registry and MCP. Do not deploy raw `www/dist`.

## Multiplatform roadmap

<details>
<summary>Milestones, baseline and completion criteria</summary>

**Next milestone: Universal Base UI (01–04).** Audit the 131 base catalog entries, then close the largest gaps on Desktop and TUI while completing Native. Keep Web behavior and public imports stable. Deliver reusable components first; use existing templates to test integration, not to expand business logic.

### Baseline at `7039fd901`

Counts describe separately installable catalog entries, not working features or tested operating systems. Shared cores overlap the views. The registry has 966 items, including 117 standalone cores.

| Base group | Web | Native | Desktop | TUI |
| --- | ---: | ---: | ---: | ---: |
| Foundations | 11 | 7 | 0 | 0 |
| Primitives | 64 | 52 | 19 | 14 |
| Forms | 20 | 13 | 8 | 2 |
| Navigation | 23 | 14 | 9 | 4 |
| Overlays | 13 | 9 | 9 | 3 |
| **Base UI** | **131** | **95** | **45** | **23** |
| **Full catalog** | **355** | **234** | **47** | **30** |

The 230 unmatched base entries (36 Native, 86 Desktop, 108 TUI) are audit candidates, not 230 required ports. An existing view may also lack important interactions.

### First deliverable: a capability matrix

The [first Base UI audit](#base-ui-capability-audit) covers all 131 entries. It separates named views from tested interactions and lists the next checks for the form journey on each host.

For each base entry, record the user task, existing registry name or equivalent, missing behavior, host constraints and test evidence. Classify each host as **missing**, **partial**, **verified**, **equivalent** or **not applicable**. Explain alternatives and exclusions. Track unavailable runtimes as unverified, not as exclusions.

Start with a user journey: navigate to a form, edit and validate fields, open a picker, cancel without losing edits, submit, recover from an error and return focus. Exercise touch, pointer and keyboard where supported, including small windows and terminal resize. Use failures to order work within each phase.

### Delivery plan

Phases are work groups, not individual commits. Check a phase only after its applicable tasks meet the completion criteria below.

#### Base UI — build an accessible application shell and forms

- [ ] **01 Foundations.** Layout, spacing, typography, themes, localization, accessible names and focus conventions.
- [ ] **02 Primitives.** Buttons, icons, avatars, badges, progress, skeletons, scrolling and split panes. Cover disabled, busy and empty states.
- [ ] **03 Forms.** Text and choice controls, groups, autocomplete, date/time, sliders, validation, error recovery and draft preservation.
- [ ] **04 Navigation and overlays.** Tabs, sidebars, breadcrumbs, pagination, menus, command palettes, dialogs, sheets, popovers and notifications. Verify dismissal and focus restoration.

#### Application UI — work with files, records and documents

- [ ] **05 Files and clipboard.** Native FileField, picker-to-queue integration, drop alternatives, import, cancellation, retry and permission errors. Reuse the existing scoped transfer queue.
- [ ] **06 Records.** Lists, trees, tables, DataGrid, selection, editing, search, filters, sorting and virtualization. Preserve focus and drafts across updates.
- [ ] **07 Settings.** Preferences, account controls, notifications, loading, offline states and recovery.
- [ ] **08 Documents.** Markdown, JSON, diff, document blocks, editing, selection and undo.
- [ ] **09 Charts.** Responsive visualizations, keyboard inspection and accessible data alternatives.

#### Full UI and platform coverage

- [ ] **10 Chat and agents.** Messaging, attachments, streaming, interruption, retry and action approval.
- [ ] **11 Canvas.** Selection, movement, zoom and keyboard or structured alternatives to direct manipulation.
- [ ] **12 CLI and extended TUI.** Prompts, commands, input, tables, progress, noninteractive output and cancellation. Base TUI work starts in 01, not here.
- [ ] **13 Adaptive layouts and PWA.** Validate offline behavior, iPadOS, Android tablets, foldables, rotation, window resizing and input changes.
- [ ] **14 TV and Watch.** Establish renderer and device feasibility first. Prototype remote focus and large targets for TV; compact lists, status and quick actions for watches. Document unsupported tasks.
- [ ] **15 Platform audit.** Repeat representative journeys on Web/PWA, iOS/iPadOS, Android, macOS, Windows, Linux, TUI, CLI, TV and Watch. Publish evidence and outstanding gaps separately for each target.

### Completion criteria

- Share host-independent state and rules through Effect and public Effect UI APIs. Keep DOM, styling and platform I/O out of cores. Applications own permissions, persistence and transport.
- Preserve existing Web APIs, registry names and dependencies. Update examples, documentation and generated registry data as applicable. Verify isolated installation.
- Test shared rules and real host interactions, including failure paths, accessibility, localization and relevant input methods. Validate each OS independently; a macOS run is not Windows or Linux evidence.
- Record source availability, installation, typecheck, bundle, first frame and interactive results separately. A screenshot or passing build alone does not establish parity.
- Follow `AGENTS.md` for checks. Record the tested revision, failures and remaining limitations before marking a phase complete.

### Planning estimates

These preliminary ranges are cumulative engineering effort, not deadlines. Do not add rows together. Re-estimate after the base audit and renderer feasibility checks, especially for TV, Watch, Windows and Linux.

| Scope | Person-days |
| --- | ---: |
| Base UI on primary renderers | 85–145 |
| Base UI across all applicable targets | 175–325 |
| Application UI across applicable targets | 300–550 |
| Full UI with deep interaction coverage | 550–1,000+ |

</details>

## Base UI capability audit

<details>
<summary>131 user tasks, host constraints and test evidence</summary>

Initial snapshot: `61e2a780c`, 966 registry items. The registry now has 1,210 items, including searchable choices, form navigation, feedback controls, keyboard overlays, application shells, ordered collections, date entry and file controls. The full catalog has 261 Native, 136 Desktop and 105 TUI component views. Issue workspace, automation runs, dashboard, agent workspace, assistant panel and notification settings also install with `-native`, `-desktop` or `-tui`. The SaaS dashboard has keyboard entries at `desktop/main.ts` and `tui/main.ts` over the same account service as the browser and phone. The baseline above is historical. This is the first pass for [phases 01–04](#multiplatform-roadmap), not a release checklist. The 131 tasks include file controls from the Forms catalog; live transfer and export checks belong to phase 05.

### Start with the form journey

| Host | Evidence from this pass | Next gap to test or implement |
| --- | --- | --- |
| Web | Chromium: validate an empty form, focus the first error, handle server refusal, resume a wizard draft, close a picker inside a dialog and return focus. | Combine these separate fixtures into one narrow-window journey with retry. |
| Native | TestHost: sign-up validation, refused draft and retry; calendar selection; control names and direction after switching dictionaries. | Drive the combined journey with the keyboard open on Android and iOS. Check spoken errors and focus after dismissing the sheet. |
| Desktop | TestHost: reject blocked dates, cancel calendar text with Escape, dismiss a popover, keep a rejected list open. | Use GPUI pointer and keyboard to check focus reveal and draft retention in a short pane after submission fails. |
| TUI | OpenTUI: cancel Team and resume Note at the same caret across 58→32 columns. Separately, validate two fields, resize to 24×4, return to a rejected ID and retry without losing the name. | Combine picker cancellation with a delayed save and cancellation during validation. Check long translated errors in short panes. |

Start with focus and labels (01), then busy and disabled actions and scroll reveal (02). Use those to test failed saves and draft recovery (03) before nested dismissal and navigation (04). No phase is complete.

### Reading the tables

Outside Base UI, `draft-list`, `trash-list`, `record-links` and `record-files` also have Desktop and TUI entries. The owner handles opening, persistence and confirmation of destructive actions. `keepDays: null` keeps archived records instead of expiring them. On the terminal, pass `draftItems`, `trashItems`, `recordLinkItems` or `recordFileItems` to the pane's `actionKeys` layout. Use `linkStep` for terminal link edits. For keyboard file views, keep `initialFiles()` per record, apply `recordFileStep`, run its `pick` command with `filePickerLayer` and answer its `event` by request ID. The picker returns URIs, not an uploaded file. The desktop link editor uses the same logic with a scoped Fabric input. On hosts without a working `URL` parser, address fields accept a narrower subset of HTTP(S) links with ASCII DNS names, not credentials or internationalized names. These entries do not establish OS picker, browser launch or transfer support.

For record summaries, pass the measured pane width to `DesktopFactGrid` and `DesktopDescriptionList`, including after a split view resizes. `DesktopGroupHeader` keeps the fold button separate from its trailing actions; the owning list pins a sticky header. For copyable values, supply `clipboardLayer` or handle `onCopy` and its feedback yourself. In `description-list-tui`, feed `descriptionItems` to both `actionKeys` and `DescriptionList`. Give repeated terms distinct stable IDs. Arrows or a click select a pair; Enter or the Copy target requests the original text, not the truncated display. The owner reports the clipboard result.

For read-only record fields, pass `item`, `fields` and the measured `width` to `DesktopFieldRows`. In OpenTUI, pass the same `fieldItems` result to `actionKeys` and `FieldRows`. Values and their cell actions are separate targets. Supply `onAction` for commands such as Retry. Check `currentFieldAction(latestItem, request)` after any confirmation and before dispatch. The check compares the record, field action and previous value; the application remains responsible for authorization.

For Record Detail, keep `detailState(record.id, mountNonce)` per record. Use a unique nonce for each mount. Pass `DesktopDetail(h, props, state, send)` a scrollable parent, or use `detailItems(h, props, state, send)` for both `actionKeys` and `Detail` in OpenTUI. Apply `detailStep(props, state, intent)` against the latest props. Store its state, dispatch its optional event, and return edit outcomes by request ID. A changed value blocks a stale save. Retry uses a new ID and requires the original value. Undo covers the last matching edit. Compose body, activity and footer alongside the pane.

For Property Pickers use `propertyState(formId)`, `propertyStep` and `DesktopPropertyPickers` or `propertyItems` with `PropertyPickers`. Return `RequestedChange` values in props, including between multi-select picks. The hosts export state and intent schemas for the parent model and messages. Route shortcuts through `detailShortcut` or `propertyShortcut` only in the active pane outside text input. On terminal editor entry, point focus at `input` (`typed` for dates) in control mode; on close restore `field:<key>` by ID. The owner handles scrolling, focus restoration and any system notifications.

For record intake, install `inline-create`, `similar-list` or `triage-actions` with `-desktop` or `-tui`. Keep a create model per parent and a triage model per issue. Enter in the title adds another with the same field choices; **Create** finishes the batch unless `open` pins the card. Return refusals by request ID. The owner ranks similar records, searches for the original and follows `RequestedPanel`; opening a match is separate from marking it as a duplicate. Apply decision events in order, including the final close request. Merge `triageBindings` into the active page's key table, not a global listener. In the terminal, use `inlineCreateItems`, `similarItems` and `triageItems` in the same pane layout as the view, with `createStep` and `triageStep` for edits. Move focus to the title on open or retry. Escape leaves text entry before navigating the actions.

**Task key** is the exact Web registry name. Append `-native`, `-desktop` or `-tui` for N, D or T when a view exists. W means Web. A core is not a view. Counts of named views in this audit are 131 / 121 / 119 / 85. The last column is an outstanding check or known constraint, not a list of reproduced defects.

- **P** partial: named source, but the task lacks full interaction evidence here. Without a reference the only evidence credited is the `registry.json` source listing, not a passing test.
- **M** missing: no matching installable view or established substitute. The task itself is the gap. This does not rule out application-specific compositions.
- **V** verified only for the cited interaction and renderer. Not all edge cases, platforms or accessibility modes.
- **E** equivalent for the indicated task through another entry, not a runtime certification. Native setup is `native-setup`. Desktop shares `src/native/Theme.ts` and tokens via `button-desktop` and other controls rather than a second provider.
- **X** not applicable only to the literal gesture or medium: a cell terminal has no handwriting surface. Use a separate capture device, not a typed signature presented as a drawing.

Constraints apply to every row: Web needs DOM focus and keyboard/pointer checks; Native needs touch, screen reader and software keyboard checks; Desktop uses Fabric pane focus, not browser key events; TUI needs cell-width, explicit focus and resize checks. Missing runtimes never imply X. No fresh isolated install, bundle, device first frame or OS input run is credited here. TestHost is not a device. No Windows, Linux, PWA, tablet or external keyboard extrapolation.

#### Evidence key

These are selected passing cases, not a complete test index. Browser references are under `test/browser/` (`.browser.ts`); host references under `test/hosts/` (`.test.ts`). The focused run passed 19 browser cases and 561 tests including host, registry, API, MCP, locale and import checks.

- **H** `key-hints`: Native and Desktop TestHost check spoken chord names and alternatives. `choice-terminal.ts` checks displayed modifier names and direction hints across a resize. These controls do not register shortcuts.
- **S** `transfer-list`: Chromium checks Enter after a lock change, refusal and focus recovery. Native and Desktop TestHost retain hidden ticks through refusal. `transfer-terminal.ts` filters by description, resizes and moves the visible selection on OpenTUI.
- **F** `forms`: validation focus, stale checks, repeating rows, unsaved changes and wizard restoration.
- **C** `choice-picker-focus` and `dialog-menu-escape`: return to the opener and nested Escape order.
- **D** `date-pickers`: localized segmented input, RTL calendar, range selection and typed time.
- **A** `account-setup`: validation, retry, paste and wizard drafts on TestHost.
- **N** `native-forms`: busy and disabled controls, number drafts, slider direction, calendar and clock sheets.
- **L** `catalog-forms`: required names and draft retention on Native and Desktop TestHost across five dictionaries, pending and checking states, choice limits, phone paste, password visibility and zone filtering. This does not certify every translated string.
- **K** `desktop-fields`: filtered choices, exact minutes and secret visibility. **R** `date-entry`: calendar cancellation, range and repeated wall time; terminal date rules only.
- **O** `desktop-overlays`: popover dismissal. **B** `desktop-navigation`: panel bounds, scroll offsets, tree focus, tab and sidebar rules.
- **G** `desktop-controls`: pointer targets, rating changes, bookmark action names and banner actions on TestHost. `coverage-batch4` in Chromium also checks that All cannot exceed the checkbox limit.
- **T** `catalog-terminal` runs `catalog-terminal.ts`, `form-terminal.ts`, `transfer-terminal.ts` and `choice-terminal.ts` on OpenTUI. Includes frame assertions as well as action tests; P with T may only mean the output was inspected.

### 01 Foundations

| Task key | User task | W | N | D | T | Gap or next check |
| --- | --- | --- | --- | --- | --- | --- |
| `app-setup` | Build and start an app | P | E | M | M | Check a clean host install, not just imports. Native uses Metro; Desktop needs a GPUI entry, TUI a renderer and teardown. |
| `app-bootstrap` | Gate routes on sign-in | P | P | P | P | Restore the requested page and focus after authentication; the host owns deep links. |
| `themes` | Change scheme and scale | P | P N | E | M | Check nested overrides, contrast and large text. TUI tone.ts is a palette, not a provider. |
| `locale` | Change language and direction | P | P L | M | M | Refresh mounted controls, formatters and navigation order. locale-core alone does not wire a renderer. |
| `german-labels` | Use German control names | P | P L | M | M | Check compound labels at narrow widths and spoken names. |
| `french-labels` | Use French control names | P | P L | M | M | Check punctuation spacing, plural counts and truncation. |
| `spanish-labels` | Use Spanish control names | P | P L | M | M | Check expanded action labels and disabled explanations. |
| `japanese-labels` | Use Japanese control names | P | P L | M | M | Check line breaks, cell widths and composition in filters. |
| `arabic-labels` | Use Arabic control names | P | P L | M | M | Check mixed digits, bidi text and mirrored arrows independently. |
| `theme-spec` | Inspect a token reference sheet | P | M | M | M | Compare rendered type, space and motion with actual host tokens; a web sheet cannot show terminal cell metrics. |
| `testing` | Exercise controls by role and name | P | M | M | M | TestHost and OpenTuiTest exist; compare queries, events and agent contracts before declaring substitutes. |

### 02 Primitives

| Task key | User task | W | N | D | T | Gap or next check |
| --- | --- | --- | --- | --- | --- | --- |
| `button` | Invoke an action once | P | P N | P | P T | Reject disabled and repeated busy presses; check the announced busy name. |
| `button-group` | Choose an adjacent action | P | P | P | P T | TUI skips busy buttons. Check long translated labels in a single row. |
| `toggle` | Flip a pressed state | P | P N | P | P T | Expose selection without color and respect owner refusal. |
| `favorite-button` | Bookmark an item | P | P | P G | P T | Undo a rejected change and update the action name. |
| `thumbs` | Rate an AI result | P | P | P G | P T | Change and clear work locally. Check pending and rejected writes. |
| `handoff` | Send context to another agent | P | P | P | P | Retain instructions when changing destination or cancelling. |
| `toggle-group` | Select one or several modes | P | P N | P | P T | TUI skips locked choices across a resize. Use a segmented control when one choice must stay selected. |
| `input` | Edit a draft | P | P | P | V T | Check caret after resize and picker exit; IME composition needs separate input tests. |
| `status` | Identify a record state | P | P | P | P | Keep the state readable without hue or icons. |
| `glyphs` | Distinguish compact markers | P | P | P | M | Provide text alternatives and check missing glyph fallback. |
| `action-toolbar` | Reach related commands | P | P | P | P T | Skip unavailable commands and keep overflow reachable after resize. |
| `alert` | Understand a warning | P | P | P | P | Expose severity and recovery without moving focus unexpectedly. |
| `banner` | Dismiss a page message | P | P | P G | P T | Keep actions reachable when text wraps and restore focus on close. |
| `empty-state` | Start from an empty collection | P | P | P | P | Distinguish no data from no matches and offer the right action. |
| `query-view` | Recover a failed query | P | P | P | P | Retain results on paging failure and prevent duplicate retries. |
| `empty-note` | Act on an empty section | P | P | P | M | Preserve the single action in a narrow pane. |
| `inline-notice` | Read a save result | P | P | P | P T | Check repeated announcements; a terminal line is not a live region. |
| `copy-button` | Copy one value | P | P | P | P | Handle denial without reporting success; host supplies clipboard access. |
| `copy-actions` | Choose a copy format | P | P | P | M | Retain selection and report a failed write for the right format. |
| `qr-code` | Scan a value | P | P | P | M | Check quiet zone and physical readability; offer plain text in small terminals. |
| `checkbox` | Mark a choice | P | P N | P | P T | Distinguish mixed, checked and disabled without color. |
| `switch` | Enable a preference | P | P | P | P T | Keep the name stable and roll back rejected changes. |
| `radio-group` | Pick exactly one option | P | P N | P | P T | Skip disabled rows and expose the group name and current choice. |
| `segmented-control` | Switch between modes | P | P N | P | P T | Keep long labels and counts distinct at narrow widths. |
| `kbd` | Read a key combination | P | P H | P H | P H | The caller supplies the modifier convention. Check spoken keys with a tablet keyboard. |
| `page-keys` | Invoke a page shortcut | P | M | P | P | Scope chords to the active pane; do not steal editor or modal keys. |
| `key-hints` | Discover active shortcuts | P | P H | P H | P H | Display only. The owner tracks supported actions and sets `touch` for an external keyboard on Native. |
| `badge` | Read a compact label | P | P | P | P T | Preserve text under truncation and low contrast. |
| `sla-badge` | Spot a deadline breach | P | P | P | M | Check expiry boundaries, time zone and non-color urgency. |
| `count-badge` | Read a total | P | P | P | M | Announce exact counts even when the visible value is capped. |
| `color-dot` | Identify a color | P | P | P | M | Supply a name for indistinguishable or unsupported colors. |
| `swatch-picker` | Choose a color | P | P | P | M | Separate preview from commit and name the current swatch. |
| `chip` | Remove a filter | P | P | P | M | Name the remove action and move focus to a surviving chip. |
| `tag-input` | Enter multiple tags | P | P N | P | P | Handle paste, duplicates, limits and IME delimiters. |
| `phone-input` | Enter a phone number | P | P L | P | P | Preserve the draft during country changes and formatting on blur. |
| `address-input` | Choose a suggested address | P | P | P | P | Reject stale results and preserve manual corrections. |
| `number-input` | Type or step a number | P | P N | P | P | Keep partial decimals until commit; test localized separators and bounds. |
| `input-group` | Use a field with an adjacent action | P | P | P | M | Keep prefix units readable and focus distinct from the embedded action. |
| `code-input` | Correct a short code snippet | P | P | P | P | Expose line errors and avoid stealing indentation keys. |
| `password-input` | Enter and reveal a secret | P | P L | P K | P | Keep selection on reveal and keep secrets out of logs and terminal scrollback. |
| `one-time-code` | Paste a verification code | P | P N | P | M | Normalize separators and emit completion once after a full paste. |
| `avatar` | Recognize a person | P | P | P | M | Check failed-image initials and duplicate announcements. TUI can use initials. |
| `avatar-group` | Inspect a group of people | P | P | P | M | Expose hidden members behind the overflow count. |
| `person-label` | Identify a person in a row | P | P | P | M | Retain a disambiguating detail when the name truncates. |
| `aspect-ratio` | Reserve proportional media space | P | P | P | M | Check resize before loading; terminal cells need a physical ratio assumption. |
| `thumbnail-tile` | Open a media preview | P | P | P | M | Keep title and action available on image failure; offer text in TUI. |
| `masonry` | Browse uneven tiles | P | P | P | M | Preserve reading order and scroll position on reflow. |
| `skeleton` | Recognize loading content | P | P | P | M | Avoid announcing placeholders; provide static reduced-motion feedback. |
| `slider` | Adjust a bounded value | P | P N | P | P | Check direction, commit versus preview and access to both range thumbs. |
| `rating` | Set or clear a score | P | P | P | P T | Expose selected value separately from hover and focus. |
| `review-summary` | Interpret a rating distribution | P | P | P | P | Provide counts for each bucket including zero reviews. |
| `feedback-survey` | Score and explain feedback | P | P | P | M | Keep comments through a failed submission and retry. |
| `accordion` | Reveal a section | P | P | P | P | Restore header focus when collapsing a focused child. |
| `tooltip` | Read a short hint | P | M | P | M | Support focus and dismissal; touch needs an explicit help action. |
| `carousel` | Browse slides | P | P | P | M | Offer previous and next without swiping and stop automatic motion on focus. |
| `progress` | Track work | P | P | P | P T | Distinguish unknown progress from zero and completion. |
| `meter` | Compare a reading to a limit | P | P | P | P T | Keep the out-of-range meaning when the bar is clamped. |
| `scroll-area` | Reach offscreen content | P | P | P B | M | Reveal a focused child after keyboard appearance or pane resize. |
| `inline-edit` | Correct a value in place | P | P | P | P | Cancel without committing on blur and keep rejected text editable. |
| `checkbox-group` | Choose several items | P G | P N | P G | P T | Locked choices count toward the cap. Check focus when a live update disables the current choice. |
| `separator` | Distinguish sections | P | P | P | P T | Avoid extra focus stops and check narrow cell rendering. |
| `date-divider` | Find a day boundary | P | P | P | P T | Check local midnight and reading order across time zones. |
| `autocomplete` | Accept or ignore a suggestion | P | P | P K | V T | Do not replace free text on highlight or accept stale matches. |
| `search-list` | Filter and choose in place | P | P | P | P | Keep the current result visible and recover from zero matches. |

### 03 Forms

| Task key | User task | W | N | D | T | Gap or next check |
| --- | --- | --- | --- | --- | --- | --- |
| `form` | Validate and submit fields | V F | P A L | P L | V T | `form-tui` binds string editors to `form-core`. Pass `formItems(...).items` to `actionKeys`, call `focusError` after refusal and pass the measured pane height to `Form`. Check mixed controls and delayed responses next. |
| `form-layout` | Review unsaved changes | V F | P | P | P | Keep save actions reachable above the keyboard and guard navigation. |
| `repeating-fields` | Add and reorder rows | V F | P | P | P | Preserve errors by row identity and transfer focus after removal. |
| `form-wizard` | Resume a multi-step draft | V F | P A | P | P | Keep an errored step editable and restore skipped steps correctly. |
| `date-field` | Type a calendar day | V D | P | P | P R | Distinguish invalid from clear. Fabric uses text drafts rather than DOM segments. |
| `date-picker` | Choose a calendar day | V D | P N | P R | P | Cancel typed search without overwriting the field. The terminal picker adds month navigation to date entry. |
| `recurrence-editor` | Schedule repeating events | P | P | P | P | Check end conditions and month boundaries through a clock change. |
| `snooze-picker` | Choose a reminder time | P | P | P | P | Resolve relative words against local time and reject past suggestions. |
| `date-range-picker` | Apply a period | V D | P N | P R | P | Check reversed endpoints and cancel a partially chosen range. |
| `time-picker` | Enter an exact time | V D | P N | P K | P T | Respect bounds without rounding valid off-grid minutes. |
| `date-time-picker` | Combine day and time | P | P | P R | P | Preserve half-filled drafts and distinguish DST gaps from repeated times. |
| `time-zone-picker` | Find a time zone | P | P L | P K | P | Identify regions with equal offsets and retain the selected zone after filtering. |
| `dropzone` | Add files | P | M | P | M | Provide a keyboard or picker alternative; do not assume drop events. |
| `upload-queue` | Retry or cancel transfers | P | P | P | P | Recheck stale actions against owner state; permission and live transport remain untested. |
| `file-browser` | Find and move files | P | P | P | P | Check stale destinations. Native and Desktop have Move, not browser drag and drop. |
| `image-crop` | Frame an image | P | P | P | M | Offer non-drag adjustment and verify orientation on export. |
| `avatar-upload` | Replace a profile image | P | P | P | M | Retain the previous image after permission denial or upload failure. |
| `csv-import` | Preview and import rows | P | P | P | P | Report malformed rows and cancel before owner writes. |
| `file-field` | Attach a file to a form | P | P | P | P | Preserve the prior value on picker cancel. The owner supplies handles to `checkFileField`; only accepted picks replace the value. |
| `signature-pad` | Draw a signature | P | P | P | X | Check clear and undo; terminal text confirmation is not handwriting. |

### 04 Overlays

| Task key | User task | W | N | D | T | Gap or next check |
| --- | --- | --- | --- | --- | --- | --- |
| `dialog` | Complete a modal action | V C | P | P | P | Check nested Escape and return to a surviving opener. Desktop is pane-local. |
| `menu` | Run a menu item | P | P | P | P T | Skip disabled entries and exit submenus in reading order. |
| `context-menu` | Act on a specific target | P | P | P | M | Offer a keyboard route alongside secondary click or long press. |
| `sheet` | Edit in a temporary panel | P | P | M | M | Prevent background activation and retain drafts during keyboard resize. |
| `toast` | Notice and undo a change | P | P | P | P | Check announcement order, expiry and access to Undo without pointer hover. |
| `popover` | Open contextual controls | P | P | P O | M | Reposition on resize and return focus after outside press or Escape. |
| `hover-card` | Preview linked information | P | M | P | M | Offer explicit open on touch and keyboard; hover alone is insufficient. |
| `combobox` | Choose a filtered value | P | P | P K | P | Separate query from committed selection on Escape or refusal. |
| `multi-select` | Choose several matches | P | P L | P K | V T | Recover from a limit error without dropping previous edits. |
| `transfer-list` | Move choices between lists | P S | P S | P S | P S | Check focus reveal on long lists and software keyboard dismissal. |
| `tree-select` | Choose a nested value | P | P | P | P | Restore expanded ancestors after filtering and distinguish expansion from selection. |
| `command-menu` | Search and run a command | P | P | P | P | Route keys only to the active palette and restore editor focus on dismissal. |
| `menubar` | Navigate command groups | P | M | P | M | Check direction and submenu return; Desktop is not an OS menu. |

### 04 Navigation

| Task key | User task | W | N | D | T | Gap or next check |
| --- | --- | --- | --- | --- | --- | --- |
| `app-shell` | Navigate between panes | P | P | P | P | Preserve active content and focus as the side panel collapses. |
| `app-frame` | Use a shared page frame | P | P | P | M | Keep page actions reachable when a sidebar becomes a drawer. |
| `tab-strip` | Reorder or close documents | P | P | P B | P | Protect pinned tabs and retain the active document after refused close. |
| `sidebar` | Follow a section link | P | P | P B | P | Restore folds after filtering. sidebar-desktop exports DesktopNav. |
| `tree-view` | Explore nested items | P | P | P B | P | Preserve focus independently of selection when collapsing branches. |
| `org-chart` | Explore reporting lines | P | P | P | M | Provide a linear path to managers and reports at small widths. |
| `page-header` | Return to the previous screen | P | P | P | P | Keep Back named and actions reachable beside long titles. |
| `tabs` | Switch panels | P | P | P | P T | Separate focus from activation and retain drafts in hidden panels. |
| `route-tabs` | Follow a tab route | P | M | M | M | Synchronize history and active tab without resetting page state. |
| `account-menu` | Switch account or sign out | P | P | P | P | Confirm the current account and restore focus after cancellation. |
| `sidebar-customizer` | Arrange navigation links | P | P | P | P | Offer non-drag ordering and preserve a route back to hidden links. |
| `search` | Reopen a recent result | P | P | P | P | Clear stale suggestions and keep history scoped to the current account. |
| `pagination` | Move between result pages | P | P | P | V T | Handle unknown totals and focus after the last page disappears. |
| `show-more` | Reveal additional rows | P | P | P | P T | Prevent duplicate requests and keep the first new row reachable. |
| `stepper` | Find the current setup step | P | P | P | P | Distinguish current, failed and complete without relying on color. |
| `navigation-menu` | Follow grouped links | P | M | P | M | Check nested dismissal and the current destination in RTL. |
| `split-view` | Read list and detail together | P | P | P | P | Return to the selected row when panes stack. |
| `resizable-panels` | Resize adjacent panes | P | P | P B | P | Clamp sizes and keep editors mounted during fold and restore. |
| `breadcrumbs` | Return to an ancestor | P | P | P | V T | Expose collapsed ancestors and distinguish the current page. |
| `table-of-contents` | Jump to a heading | P | P | P | P | Synchronize the current section after reflow and move reading focus. |
| `dashboard-grid` | Arrange dashboard panels | P | P | P | M | Preserve logical order and reachable controls after narrow reflow. |
| `sortable-list` | Reorder items | P | P | P | P | Offer keyboard moves, announce position and allow cancellation. |
| `status-timeline` | Inspect event history | P | P | P | P | Distinguish pending and failed steps and localize timestamps. |

</details>
