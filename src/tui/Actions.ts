import { type OpenTui, OpenTuiSubscription } from "@effect/ui-opentui"
import { type Block, type Focus, type Item, navigate, point } from "../layout/Focus.ts"
import { tone, windowAround } from "./tone.ts"

export { Focus, locate, navigate, point, start } from "../layout/Focus.ts"

/** An item's message comes from the current view, never from saved focus. Keep only the
 * serializable Focus in the Model. The same geometry drives keyboard and pointer actions. */
export interface Action<M> extends Item {
	readonly label: string
	readonly onPress?: M | undefined
	readonly onSubmit?: M | undefined
	/** Deferred when computing a message for every row would be quadratic. */
	readonly activate?: () => M
	/** Editors without a native renderable share the owner's single key subscription. */
	readonly onControlKey?: (event: OpenTui.KeyPayload) => M | undefined
}
export interface ActionBlock<M> extends Block {
	readonly items: readonly Action<M>[]
	readonly onPress?: M | undefined
}

/** Subscribe once at the owner of the layout. Editing arrows, modifiers and unhandled
 * keys pass through; no global bindings per button, list or field. */
export const actionKeys = <M>(layout: readonly ActionBlock<M>[], focus: Focus, move: (next: Focus) => M, back?: M,
	page?: (event: OpenTui.KeyPayload, editing: boolean) => M | undefined) =>
	OpenTuiSubscription.onKeyPress<M>((event) => {
		if (event.defaultPrevented) return
		if (focus.level === "control" && event.key !== "escape" && event.key !== "return") {
			const block = layout.find((b) => b.id === focus.block && !b.disabled)
			const item = block?.items.find((item) => item.id === focus.last[focus.block] && item.control && !item.disabled)
			if (item?.onControlKey) return item.onControlKey(event)
		}
		const shortcut = page?.(event, focus.level === "control")
		if (shortcut !== undefined) return shortcut
		if (event.meta || event.ctrl || event.option || event.shift) return
		const key = event.key
		if (key !== "up" && key !== "down" && key !== "left" && key !== "right" && key !== "return" && key !== "escape") return
		if (event.repeat && (key === "return" || key === "escape")) return
		const intent = navigate(layout, focus, key)
		if (intent?.kind === "focus") return move(intent.focus)
		if (intent?.kind === "back") return back
		if (intent?.kind === "activate") {
			const block = layout.find((b) => b.id === intent.block)
			if (intent.item === undefined) return block?.onPress
			const item = block?.items.find((item) => item.id === intent.item)
			return item?.activate?.() ?? item?.onPress
		}
		if (focus.level === "control" && key === "return") {
			const block = layout.find((b) => b.id === focus.block && !b.disabled)
			return block?.items.find((item) => item.id === focus.last[focus.block] && item.control && !item.disabled)?.onSubmit
		}
	}, { preventDefault: true })

export interface Cursor<M> {
	readonly block: string
	readonly focus: Focus
	readonly move: (next: Focus) => M
}
export const cursor = <M>(block: string, focus: Focus, move: Cursor<M>["move"]): Cursor<M> => ({ block, focus, move })
export const hot = <M>({ block, focus }: Cursor<M>, id: string) => focus.block === block && focus.level !== "block" && focus.last[block] === id

/** Block focus affects the frame only. Applied values are marked by glyphs, not focus colours. */
export const Frame = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, title: string, children: OpenTui.NoTextInput<M, R>) => {
	const active = at.focus.block === at.block
	const outside = active && at.focus.level === "block"
	return h.box.key(at.block).style({ border: true, flexDirection: "column", borderColor: active ? tone.accent : tone.line,
		borderStyle: outside ? "double" : "rounded", minWidth: 0, minHeight: 0, overflow: "hidden" })
		.title((outside ? "◆ " : "") + title).children(children)
}

export type Orientation = "horizontal" | "vertical"
export const position = (index: number, orientation?: Orientation) =>
	orientation === "vertical" ? { x: 0, y: index } : { x: index, y: 0 }

/** Window only the painted items. Keep the full set in actionKeys so arrows can reveal more. */
export const actionStrip = <M, A extends Action<M>>(h: OpenTui.H<M>, at: Cursor<M>, items: readonly A[],
	draw: (item: A) => OpenTui.NoTextInput<M>, visible = items.length, initial?: string) => {
	const saved = items.findIndex((item) => item.id === at.focus.last[at.block])
	const index = saved < 0 ? Math.max(0, items.findIndex((item) => item.id === initial)) : saved
	const { start, end } = windowAround(items.length, index, Math.max(1, visible))
	const vertical = items.some((item) => item.y > 0)
	return h.box.style({ flexDirection: vertical ? "column" : "row", minWidth: 0 }).children(
		...items.slice(start, end).map((item) => h.box.key(item.id).style(vertical ? item.control ? { flexShrink: 0 } : { height: 1 } : { flexGrow: 1, flexBasis: 0, minWidth: 0 }).children(draw(item))),
	)
}

export const actionRow = <M>(h: OpenTui.H<M>, at: Cursor<M>, item: Action<M>, text: string) => {
	const selected = !item.disabled && hot(at, item.id)
	return h.text.key(item.id).style({ height: 1, flexShrink: 0, wrapMode: "none", truncate: true, selectable: false,
		fg: item.disabled ? tone.muted : selected ? tone.selectedFg : tone.fg, bg: selected ? tone.accent : tone.background })
		.on("mousedown", ({ button }) => button !== 0 || item.disabled ? undefined : item.activate?.() ?? item.onPress ?? at.move(point(at.focus, at.block, item.id)))
		.children(`${selected ? "›" : " "} ${text}`)
}
