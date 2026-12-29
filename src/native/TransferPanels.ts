import * as Native from "@effect/ui-native/Native"
import { type Side, transferLabels, TransferListLogic, TransferListMessage as Msg, transferPanel } from "../TransferList.core.ts"
import type { Button } from "./Button.ts"
import type { Checkbox, CheckboxOptions } from "./Checkbox.ts"
import { themeOf } from "./Theme.ts"

type Message = typeof Msg.Type
interface Search {
	readonly id: string
	readonly label: string
	readonly value: string
	readonly placeholder: string
	readonly onChange: (value: string) => Message
}

/** Keep the move actions outside each scrolling list, including while a search is active. */
export const transferPanels = (compact: boolean, button: typeof Button, checkbox: (h: Native.H<Message>, options: CheckboxOptions<Message>) => ReturnType<typeof Checkbox<Message>>,
	search: (h: Native.H<Message>, field: Search) => Native.NoTextInput<Message>) => Native.component(TransferListLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const panel = (side: Side) => {
			const labels = transferLabels(h, props, side)
			const { all, shown, checked, selected, movable, allState } = transferPanel(props, side, model.queries[side], model.ticked[side])
			const id = `${props.id ?? "transfer"}-${side}`
			return h.view.key(side).prop("role", "group").prop("accessibilityLabel", labels.title)
				.style({ gap: theme.space.xs, flexGrow: 1, flexBasis: compact ? 240 : "100%", minWidth: 0 }).children(
					h.text.prop("role", "heading").style({ ...theme.type.control, color: theme.color.fg }).children(labels.title, " · ", labels.count(checked.size, all.length)),
					props.searchable !== false && search(h, { id, label: labels.search, placeholder: labels.placeholder, value: model.queries[side],
						onChange: (query) => Msg.UpdatedQuery({ side, query }) }),
					checkbox(h, { label: labels.select, checked: allState === "true", indeterminate: allState === "mixed", disabled: !movable.size,
						onToggle: () => Msg.ClickedSelectAll({ side }) }),
					h.scroll.keyboardShouldPersistTaps("handled").prop("role", "list").prop("accessibilityLabel", labels.title)
						.style({ maxHeight: compact ? 240 : 220, backgroundColor: theme.color.panel, borderRadius: theme.corner.control }).children(
							shown.length === 0 && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(labels.empty(all.length)),
							shown.map((item) => checkbox(h, { key: item.id, label: item.label, description: item.description, checked: checked.has(item.id), disabled: item.disabled,
								onToggle: () => Msg.ClickedItem({ side, id: item.id, shift: false }) })),
						),
					button(h, { label: labels.move, disabled: !selected.length, onPress: Msg.ClickedMove({ from: side, all: false }) }),
					button(h, { label: labels.moveAll, emphasis: "soft", disabled: !movable.size, onPress: Msg.ClickedMove({ from: side, all: true }) }),
				)
		}
		return h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.md }).children(panel("available"), panel("chosen"))
	},
})
