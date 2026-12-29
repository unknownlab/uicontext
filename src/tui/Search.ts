import type { OpenTui } from "@effect/ui-opentui"
import { searchCommands, SearchMessage, type SearchProps } from "../Search.core.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { TextField, type TextFieldOptions } from "./TextField.ts"
import { tone } from "./tone.ts"

export const searchCommandsFor = <M>(h: LabelOwner, props: SearchProps, draft: string, send: (message: typeof SearchMessage.Type) => M) => {
	const { commands, label, placeholder, status, answer } = searchCommands(h, props, draft)
	const field: TextFieldOptions<M> = { id: "query", control: true, x: 0, y: 0, value: draft, label, placeholder,
		onChange: (query) => send(SearchMessage.UpdatedQuery({ query })), activate: () => send(SearchMessage.SubmittedQuery({ query: draft })) }
	const rows = commands.map((command, i): Action<M> => ({ id: command.value, x: 0, y: i + 1,
		label: (command.selected ? "✓ " : "") + [command.label, command.description].filter(Boolean).join(" · "), activate: () => send(command.message) }))
	return { field, rows, status, answer, items: [field, ...rows] }
}

export const Search = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof searchCommandsFor<M>>, visible: number) => {
	const { field, rows, status, answer } = list
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(TextField(h, at, field),
		!!status && h.text.style({ fg: tone.muted }).children(status),
		answer && h.scrollbox.style({ maxHeight: Math.max(2, Math.floor(visible / 2)) }).children(
			h.text.children([answer.text, answer.notice, ...answer.citations.map((c) => `[${c.label}] ${c.title}`)].filter(Boolean).join("\n"))),
		actionStrip(h, at, rows, (item) => actionRow(h, at, item, item.label), visible))
}
