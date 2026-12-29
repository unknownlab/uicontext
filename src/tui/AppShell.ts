import type { OpenTui } from "@effect/ui-opentui"
import { type ActionBlock, type Cursor, Frame, locate } from "./Actions.ts"

export interface ShellPane<M> extends ActionBlock<M> {
	readonly title: string
	readonly width?: number
}

/** A narrow terminal shows the focused pane, not necessarily the main one. Keep all pane
 * blocks in actionKeys so Escape and arrows can still reach off-screen panes. */
export const shellLayout = <M>(options: {
	readonly columns: number
	readonly rows: number
	readonly navigation?: ShellPane<M>
	readonly main: ShellPane<M>
	readonly panel?: ShellPane<M>
	readonly status?: string
}) => {
	const { navigation, main, panel, status } = options
	const width = Math.max(1, options.columns)
	const height = Math.max(1, options.rows - (status && options.rows > 1 ? 1 : 0))
	const side = navigation ? navigation.width ?? 24 : 0
	const detail = panel ? panel.width ?? 32 : 0
	const stacked = width < side + detail + 32
	const panes = [...(navigation ? [navigation] : []), main, ...(panel ? [panel] : [])]
	const blocks = panes.map((pane, x) => ({ ...pane, x, y: 0, w: 1, h: 1,
		width: stacked ? width : pane === main ? width - side - detail : pane === navigation ? side : detail }))
	return { blocks, stacked, height, main: main.id, status: options.rows > 1 ? status : undefined }
}

export const AppShell = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, layout: ReturnType<typeof shellLayout<M>>,
	draw: (at: Cursor<M>, width: number, height: number) => OpenTui.NoTextInput<M, R>) => {
	const focus = locate(layout.blocks, at.focus)?.focus ?? at.focus
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.box.style({ flexDirection: "row", height: layout.height }).children(layout.blocks.map((pane) => {
			const inside = { ...at, block: pane.id, focus }
			const hidden = layout.stacked && pane.id !== (layout.blocks.some((block) => block.id === focus.block) ? focus.block : layout.main)
			const frame = layout.height > 3 && pane.width > 4
			const content = draw(inside, Math.max(1, pane.width - (frame ? 2 : 0)), Math.max(1, layout.height - (frame ? 2 : 0)))
			return h.box.key(pane.id).style({ width: hidden ? 0 : pane.width, flexShrink: 0, overflow: "hidden", flexDirection: "column" })
				.children(frame ? Frame(h, inside, pane.title, content) : content)
		})),
		layout.status !== undefined && h.text.style({ height: 1, wrapMode: "none", truncate: true }).children(layout.status),
	)
}
