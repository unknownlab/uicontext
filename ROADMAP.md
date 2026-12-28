# UiContext multiplatform roadmap

**Next milestone: Universal Base UI (01–04).** Audit the 131 base catalog entries, then close the largest gaps on Desktop and TUI while completing Native. Keep Web behavior and public imports stable. Deliver reusable components first; use existing templates to test integration, not to expand business logic.

## Baseline at `7039fd901`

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

## First deliverable: a capability matrix

The [first Base UI audit](BASE-UI.md) covers all 131 entries. It separates named views from tested interactions and lists the next checks for the form journey on each host.

For each base entry, record the user task, existing registry name or equivalent, missing behavior, host constraints and test evidence. Classify each host as **missing**, **partial**, **verified**, **equivalent** or **not applicable**. Explain alternatives and exclusions. Track unavailable runtimes as unverified, not as exclusions.

Start with a user journey: navigate to a form, edit and validate fields, open a picker, cancel without losing edits, submit, recover from an error and return focus. Exercise touch, pointer and keyboard where supported, including small windows and terminal resize. Use failures to order work within each phase.

## Delivery plan

Phases are work groups, not individual commits. Check a phase only after its applicable tasks meet the completion criteria below.

### Base UI — build an accessible application shell and forms

- [ ] **01 Foundations.** Layout, spacing, typography, themes, localization, accessible names and focus conventions.
- [ ] **02 Primitives.** Buttons, icons, avatars, badges, progress, skeletons, scrolling and split panes. Cover disabled, busy and empty states.
- [ ] **03 Forms.** Text and choice controls, groups, autocomplete, date/time, sliders, validation, error recovery and draft preservation.
- [ ] **04 Navigation and overlays.** Tabs, sidebars, breadcrumbs, pagination, menus, command palettes, dialogs, sheets, popovers and notifications. Verify dismissal and focus restoration.

### Application UI — work with files, records and documents

- [ ] **05 Files and clipboard.** Native FileField, picker-to-queue integration, drop alternatives, import, cancellation, retry and permission errors. Reuse the existing scoped transfer queue.
- [ ] **06 Records.** Lists, trees, tables, DataGrid, selection, editing, search, filters, sorting and virtualization. Preserve focus and drafts across updates.
- [ ] **07 Settings.** Preferences, account controls, notifications, loading, offline states and recovery.
- [ ] **08 Documents.** Markdown, JSON, diff, document blocks, editing, selection and undo.
- [ ] **09 Charts.** Responsive visualizations, keyboard inspection and accessible data alternatives.

### Full UI and platform coverage

- [ ] **10 Chat and agents.** Messaging, attachments, streaming, interruption, retry and action approval.
- [ ] **11 Canvas.** Selection, movement, zoom and keyboard or structured alternatives to direct manipulation.
- [ ] **12 CLI and extended TUI.** Prompts, commands, input, tables, progress, noninteractive output and cancellation. Base TUI work starts in 01, not here.
- [ ] **13 Adaptive layouts and PWA.** Validate offline behavior, iPadOS, Android tablets, foldables, rotation, window resizing and input changes.
- [ ] **14 TV and Watch.** Establish renderer and device feasibility first. Prototype remote focus and large targets for TV; compact lists, status and quick actions for watches. Document unsupported tasks.
- [ ] **15 Platform audit.** Repeat representative journeys on Web/PWA, iOS/iPadOS, Android, macOS, Windows, Linux, TUI, CLI, TV and Watch. Publish evidence and outstanding gaps separately for each target.

## Completion criteria

- Share host-independent state and rules through Effect and public Effect UI APIs. Keep DOM, styling and platform I/O out of cores. Applications own permissions, persistence and transport.
- Preserve existing Web APIs, registry names and dependencies. Update examples, documentation and generated registry data as applicable. Verify isolated installation.
- Test shared rules and real host interactions, including failure paths, accessibility, localization and relevant input methods. Validate each OS independently; a macOS run is not Windows or Linux evidence.
- Record source availability, installation, typecheck, bundle, first frame and interactive results separately. A screenshot or passing build alone does not establish parity.
- Follow `AGENTS.md` for checks. Record the tested revision, failures and remaining limitations before marking a phase complete.

## Planning estimates

These preliminary ranges are cumulative engineering effort, not deadlines. Do not add rows together. Re-estimate after the base audit and renderer feasibility checks, especially for TV, Watch, Windows and Linux.

| Scope | Person-days |
| --- | ---: |
| Base UI on primary renderers | 85–145 |
| Base UI across all applicable targets | 175–325 |
| Application UI across applicable targets | 300–550 |
| Full UI with deep interaction coverage | 550–1,000+ |
