import * as Native from "@effect/ui-native/Native"
import { searchCommands, SearchLogic, SearchMessage as Msg } from "../../Search.core.ts"
import { themeOf } from "../Theme.ts"
import { Choices } from "./Choices.ts"

export const DesktopSearch = Native.component(SearchLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const { commands, label, placeholder, status, answer } = searchCommands(h, props, model.draft)
		const submit = { value: "submit", label: `${label} ${model.draft}`, description: undefined }
		return h.view.style({ gap: theme.space.sm }).children(
			Choices(h, {
				props: { id: props.agentId ?? "search", label, text: model.draft, open: true, placeholder,
					selected: commands.filter((c) => c.selected).map((c) => c.value), empty: status ?? placeholder,
					items: [...commands.map(({ value, label, description }) => ({ value, label, description })), ...(model.draft ? [submit] : [])],
					typed: model.draft ? submit.value : null, autoFocus: props.autoFocus },
				onEmit: { Open: () => undefined, Close: () => undefined, Change: ({ text }) => Msg.UpdatedQuery({ query: text }),
					Choose: ({ value }) => value === submit.value ? Msg.SubmittedQuery({ query: model.draft }) : commands.find((c) => c.value === value)?.message },
			}),
			!!status && commands.length > 0 && h.text.prop("role", "status").style({ ...theme.type.meta, color: theme.color.muted }).children(status),
			answer && h.scroll.style({ maxHeight: 220 }).children(h.text.prop("selectable", true).prop("accessibilityLiveRegion", "polite")
				.style({ ...theme.type.body, color: theme.color.fg }).children([answer.text, answer.notice,
					...answer.citations.map((c) => `[${c.label}] ${c.title}`)].filter(Boolean).join("\n"))),
		)
	},
})
