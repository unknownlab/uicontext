import { OpenTui, OpenTuiCommand } from "@effect/ui-opentui"
import { Schema } from "effect"
import { Component, Mount, UiSchema } from "effect/ui"
import { actionKeys, cursor, Focus, point, start } from "../../../tui/Actions.ts"
import { Contact } from "../../../tui/Contact.ts"
import { Measure } from "../../../tui/Measure.ts"
import { workspaceItems } from "../../../tui/WorkspaceRows.ts"
import { ConsoleMessage, type ConsoleModel, consoleRows, DashboardConsole, type Results, services } from "../keyboard/Console.ts"

const Terminal = UiSchema.TaggedEnum({ Measured: { width: Schema.Int, height: Schema.Int }, Moved: { focus: Focus }, Quit: {} })
type Message = typeof Terminal.Type | typeof ConsoleMessage.Type
const model = Schema.Struct({ width: Schema.Int, height: Schema.Int, focus: Focus })
const move = (focus: Focus): Message => Terminal.Moved({ focus })
const pane = "accounts"
const screen = (q: Results, m: ConsoleModel & typeof model.Type) => {
	const { title, rows } = consoleRows(q, m)
	const list = workspaceItems<Message>(title, rows, m.width)
	const current = m.focus.last[pane]
	const focus = list.items.some((i) => i.id === current && !i.disabled) ? m.focus : point(m.focus, pane, list.items.find((i) => !i.disabled)?.id)
	return { list, focus }
}
export const TerminalAccounts = OpenTui.component(DashboardConsole, { model, message: Terminal }).make({
	init: () => ({ width: 72, height: 24, focus: start(pane) }),
	update: {
		Measured: ($, { width, height }) => width === $.model.width && height === $.model.height ? $.model : $.evolve({ width, height }),
		Moved: ($, { focus }) => $.evolve({ focus }),
		Quit: ($) => $.run(OpenTuiCommand.quit()),
	},
	subscriptions: ({ model, queries }) => {
		const { list, focus } = screen(queries, model)
		return [actionKeys<Message>([{ id: pane, x: 0, y: 0, items: list.items }], focus, move, undefined,
			(event, editing) => !editing && event.key === "q" ? Terminal.Quit() : !editing && event.key === "escape" && model.confirm ? ConsoleMessage.Canceled() : undefined)]
	},
	view: (h, m) => {
		const { list, focus } = screen(h.queries, m)
		return h.box.style({ flexGrow: 1, flexDirection: "column", minHeight: 0 }).onMount(Measure({}).pipe(Mount.map(Terminal.Measured))).children(
			Contact(h, cursor(pane, focus, move), list, m.height - 1), h.text.style({ height: 1, truncate: true, wrapMode: "none" }).children("↑↓ Move · Enter Select · Esc Leave field · q Quit"))
	},
})
export const DashboardTerminal = TerminalAccounts.pipe(Component.provide(services))
