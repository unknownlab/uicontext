import * as Native from "@effect/ui-native/Native"
import { Pressable } from "@effect/ui-native/kit/Pressable"
import {
	CommandMenuLogic,
	CommandMenuMessage as M,
	MOVE_KEYS,
	activeIn,
	hasChildren,
	shownFor,
	type ShownCommand,
} from "../../CommandMenu.core.ts"
import { Icon } from "../Icon.ts"
import { GlyphView } from "../Glyph.ts"
import { themeOf, mix, pressFeedback } from "../Theme.ts"
import { a11yState } from "../AccessibilityState.ts"
import { desktop } from "../tokens.ts"
import { labels } from "../../locale/labels.ts"
import { commandMenuLabels } from "../../locale/en/commandMenu.ts"
import { DesktopField } from "./TextField.ts"
import { commandKey, FocusQuery, List, Query, Reveal } from "./CommandKeys.ts"

const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const
const { t: labelOf } = labels(commandMenuLabels)
const rowHeight = desktop.row
const groupHeight = 26
// Keep positioning independent of command ids and the number of groups.
export const linesFor = (shown: readonly ShownCommand[]) => {
	let y = 0
	let last: string | null = null
	return shown.map((item) => {
		const heading = item.group !== last ? item.group : null
		last = item.group
		if (heading !== null) y += groupHeight
		const line = { ...item, heading, y }
		y += rowHeight
		return line
	})
}
const segments = (text: string, ranges: ShownCommand["ranges"]) => {
	const parts: { text: string; hit: boolean }[] = []
	let start = 0
	for (const [a, b] of ranges ?? []) {
		if (b <= start) continue
		if (a > start) parts.push({ text: text.slice(start, a), hit: false })
		parts.push({ text: text.slice(Math.max(start, a), b), hit: true })
		start = b
	}
	if (start < text.length) parts.push({ text: text.slice(start), hit: false })
	return parts
}

// Host-specific work only: keyboard, refs, hover, presentation. Selection,
// matching, navigation, disabled commands and events belong to the stock logic.
export const DesktopMenu = Native.component(CommandMenuLogic).make({
	// Installing a GPUI shortcut list replaces the whole window's list. Opt in only at the root.
	subscriptions: ($) => [$.props.shortcut === true && commandKey(true)],
	update: {
		PressedOpenShortcut: ($) => ($.model.open ? $.run(FocusQuery.make({})) : $.model),
		UpdatedQuery: ($) => $.run(Reveal.make({ y: 0 })),
		ClickedCommand: ($) => ($.model.open ? $.run(FocusQuery.make({})).run(Reveal.make({ y: 0 })) : $.model),
		ClickedBack: ($) => $.run(FocusQuery.make({})).run(Reveal.make({ y: 0 })),
		CancelledDialog: ($) => ($.model.open ? $.run(FocusQuery.make({})).run(Reveal.make({ y: 0 })) : $.model),
		PressedKey: ($, { key }) => {
			if (!$.model.open) return $.model
			if (key === "Enter" || key === "Backspace") return $.run(FocusQuery.make({})).run(Reveal.make({ y: 0 }))
			if (!MOVE_KEYS.has(key)) return $.model
			const lines = linesFor(shownFor($.props, $.model.page, $.model.query))
			const target = lines.find((line) => line.command.id === $.model.active)
			return target ? $.run(Reveal.make({ y: target.y - 2 * rowHeight })) : $.model
		},
	},
	view: (h, m) => {
		const p = h.props,
			t = themeOf(h),
			c = t.color
		const text = { color: c.fg, fontSize: t.font.base } as const
		const small = { color: c.muted, fontSize: t.font.meta } as const
		const close = M.CancelledDialog()
		const label = p.label ?? labelOf(h, "commandMenu.commandMenu")
		const trigger =
			p.trigger === undefined
				? null
				: Pressable(h, { onPress: M.PressedOpenShortcut(), props: pressFeedback({ backgroundColor: c.pressed }) })
						.key("button")
						.prop("testID", "open")
						.prop("role", "button")
						.prop("accessibilityLabel", p.trigger)
						.style({
							...row,
							position: "absolute",
							top: 18,
							end: 20,
							paddingHorizontal: t.space.lg,
							height: desktop.control,
							backgroundColor: c.panel,
							borderColor: c.line,
							borderWidth: 1,
							borderRadius: t.corner.control,
							cursor: "pointer",
						})
						.children(
							Icon(h, "search", { color: c.muted }),
							h.text.style(text).children(p.trigger),
							p.shortcut === true && h.text.style(small).children("⌘K"),
						)
		if (!m.open) return h.view.prop("pointerEvents", "box-none").style({ position: "absolute", inset: 0 }).children(trigger)
		const shown = shownFor(p, m.page, m.query)
		const active = activeIn(shown, m.active)
		const path = m.page.map((id) => (p.commands.find((c) => c.id === id)?.label ?? id).replace(/…$/u, ""))
		const page = path.length > 0
		const prompt = page ? `${path.at(-1)}…` : (p.placeholder ?? "Type a command or search…")
		const status = p.loading
			? labelOf(h, "commandMenu.searching")
			: m.query.trim() === "" ? labelOf(h, "commandMenu.nothingHereYet") : labelOf(h, "commandMenu.nothingMatchesQueryTry", { query: m.query.trim() })
		return h.view
			.style({ position: "absolute", inset: 0, alignItems: "center", paddingHorizontal: t.space.xl, zIndex: 3 })
			.prop("testID", "palette")
			.children(
				Pressable(h, { onPress: close })
					.style({ position: "absolute", inset: 0, backgroundColor: c.scrim })
					.prop("accessible", false)
					.prop("focusable", false),
				h.view.style({ height: "14%" }).prop("pointerEvents", "none"),
				h.view
					.prop("accessibilityViewIsModal", true)
					.prop("accessibilityLabel", label)
					.style({
						width: "100%",
						maxWidth: 550,
						maxHeight: "81%",
						backgroundColor: c.panel,
						borderColor: c.lineStrong,
						borderWidth: 1,
						borderRadius: t.corner.modal,
						overflow: "hidden",
						...t.shadow.modal,
					})
					.children(
						// GPUI focuses the first focusable descendant when syncing a modal
						// after resize. Keep the query first in tree order even on subpages.
						h.view
							.style({ ...row, paddingStart: 48, paddingEnd: t.space.xl, height: 54, borderBottomWidth: 1, borderColor: c.line })
							.children(
								DesktopField<M>(h, {
									id: "command-query",
									label: prompt,
									placeholder: prompt,
									value: m.query,
									onChange: (query) => M.UpdatedQuery({ query }),
									onSubmit: M.PressedKey({ key: "Enter" }),
									onKey: (key) =>
										key === "Escape"
											? close
											: MOVE_KEYS.has(key) || (key === "Backspace" && m.query === "" && page)
												? M.PressedKey({ key })
												: undefined,
								})
									.ref(Query)
									.style({ ...text, fontSize: t.font.prose, flex: 1, minWidth: 0, borderWidth: 0, paddingHorizontal: t.space.xs }),
								h.view
									.style({ position: "absolute", start: 14, width: 28, height: 54, alignItems: "center", justifyContent: "center" })
									.children(
										page
											? Pressable(h, { onPress: M.ClickedBack() })
													.style({ padding: t.space.xs, cursor: "pointer" })
													.prop("role", "button")
													.prop("testID", "menu-back")
													.prop("accessibilityLabel", labelOf(h, "commandMenu.back"))
													.children(Icon(h, "back", { size: 18, color: c.accent }))
											: Icon(h, "search", { color: c.accent, size: 18 }),
									),
								Pressable(h, { onPress: close })
									.prop("testID", "close")
									.prop("role", "button")
									.prop("accessibilityLabel", page ? labelOf(h, "commandMenu.escToGoBack") : labelOf(h, "commandMenu.escToClose"))
									.style({
										paddingHorizontal: 9,
										paddingVertical: 5,
										borderRadius: t.corner.tag,
										backgroundColor: c.app,
										cursor: "pointer",
									})
									.children(h.text.style(small).children("Esc")),
							),
						(page || p.context != null) &&
							h.text
								.style({ ...small, paddingHorizontal: 19, paddingTop: 10 })
								.prop("testID", "path")
								.prop("numberOfLines", 1)
								.children([p.context, ...path].filter(Boolean).join("   ›   ")),
						h.scroll
							.key("results")
							.ref(List)
							.prop("testID", "results")
							.style({ flexShrink: 1, flexGrow: 0, maxHeight: 355 })
							.keyboardShouldPersistTaps("handled")
							.contentContainerStyle({ padding: t.space.md })
							.children(
								!shown.length &&
									h.text
										.prop("testID", "empty")
										.style({ ...text, color: c.muted, padding: 22, textAlign: "center" })
										.children(status),
								...linesFor(shown).map(({ command: cmd, label, ranges, heading }) => {
									const selected = cmd.id === active,
										disabled = cmd.disabled !== undefined,
										opens = hasChildren(p.commands, cmd.id)
									const color = disabled ? c.faint : cmd.consequential ? c.danger : c.fg
									return h.view.key(cmd.id).children(
										heading !== null &&
											h.view
												.style({ height: groupHeight, paddingHorizontal: 11, justifyContent: "center" })
												.children(
													h.text
														.style({ ...small, fontWeight: t.weight.semibold })
														.children(heading),
												),
										Pressable(h, {
											props: { disabled, ...pressFeedback({ backgroundColor: c.pressed }) },
											...(!disabled ? { onPress: M.ClickedCommand({ id: cmd.id }), onHoverIn: M.HoveredCommand({ id: cmd.id }) } : {}),
										})
											.prop("testID", `command-${cmd.id}`)
											.prop("role", opens ? "menuitem" : "button")
											.prop("accessibilityState", a11yState({ selected, disabled }))
											.prop("accessibilityLabel", [label, cmd.hint, cmd.disabled].filter(Boolean).join(". "))
											.style({
												...row,
												height: rowHeight,
												paddingHorizontal: 11,
												borderRadius: t.corner.control,
												backgroundColor: selected ? mix(c.accent, c.panel, 0.14) : "transparent",
												cursor: disabled ? "auto" : "pointer",
											})
											.children(
												cmd.glyph
													? GlyphView(h, cmd.glyph)
													: Icon(h, opens ? "folder" : cmd.consequential ? "trash" : "check", {
															size: 15,
															color: selected ? c.accent : c.faint,
														}),
												h.text
													.style({ ...text, color, flex: 1 })
													.prop("numberOfLines", 1)
													.children(
														...segments(label, ranges).map((part) =>
															part.hit
																? h.text.style({ fontWeight: t.weight.bold, color: disabled ? c.muted : c.accent }).children(part.text)
																: part.text,
														),
													),
												(cmd.disabled ?? cmd.hint) !== undefined &&
													h.text
														.style({ ...small, maxWidth: "35%" })
														.prop("numberOfLines", 1)
														.children(cmd.disabled ?? cmd.hint ?? ""),
												cmd.shortcut !== undefined && h.text.style(small).children(cmd.shortcut.join(" ")),
												opens
													? Icon(h, "forward", { size: 15, color: c.muted })
													: selected && h.text.style({ ...text, color: c.accent }).children("↵"),
											),
									)
								}),
							),
						h.view.style({ ...row, height: 36, borderTopWidth: 1, borderColor: c.line, paddingHorizontal: 18 }).children(
							h.text
								.style({ ...small, flex: 1 })
								.prop("testID", "total")
								.prop("accessibilityLiveRegion", "polite")
								.children(p.loading ? labelOf(h, "commandMenu.searching") : shown.length === 1 ? labelOf(h, "commandMenu.command") : labelOf(h, "commandMenu.lengthCommands", { length: shown.length })),
							h.text.style(small).children(labelOf(h, "commandMenu.toMove"), "   ", labelOf(h, "commandMenu.toRun")),
						),
					),
			)
	},
})
