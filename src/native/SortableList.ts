import type * as Native from "@effect/ui-native/Native"
import { sortableRows, type SortOptions } from "../SortableList.core.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export { moveItem } from "../SortableList.core.ts"
export const sortControls = (button: typeof Button, dense: boolean) => <M>(h: Native.H<M>, options: SortOptions<M>) => {
	const theme = themeOf(h)
	return h.view.prop("role", "list").prop("accessibilityLabel", options.label).style({ gap: dense ? theme.space.xs : theme.space.md }).children(
		sortableRows(options).map(({ item, title, moves, position }) => h.view.key(item.id).style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.xs, alignItems: "center" }).children(
			h.view.style({ flexGrow: 1, flexShrink: 1, minWidth: 0 }).children(
				h.text.prop("accessibilityLabel", `${title}, ${position}`).prop("accessibilityLiveRegion", "polite").style({ ...theme.type.control, color: theme.color.fg }).children(title),
				item.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(item.description)),
			item.meta !== undefined && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(item.meta),
			moves.map((move) => button(h, { label: move.sign, accessibilityLabel: move.label(h), disabled: move.disabled,
				onPress: move.disabled ? undefined : move.activate(), emphasis: "ghost" }).key(move.id)),
		)))
}
export const SortableList = sortControls(Button, false)
