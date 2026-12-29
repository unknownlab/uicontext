import * as Native from "@effect/ui-native/Native"
import { treeActions, TreeSelectLogic, TreeSelectMessage as Msg, treeSummary } from "../../TreeSelect.core.ts"
import { treeSelectLabels } from "../../locale/en/treeSelect.ts"
import { labels } from "../../locale/labels.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { Choices } from "./Choices.ts"

const { t } = labels(treeSelectLabels)
export const DesktopTreeSelect = Native.component(TreeSelectLogic).make({
	view: (h, model) => {
		const props = h.props
		const { summary, extra } = treeSummary(props)
		const actions = model.open ? treeActions(props, model) : []
		const current = summary ? summary + (extra > 0 ? ` +${extra}` : "") : props.placeholder ?? t(h, "treeSelect.choose")
		const id = props.id ?? "tree"
		const close = Msg.ChangedOpen({ open: false })
		return h.view.style({ gap: themeOf(h).space.xs }).children(
			DesktopButton(h, { label: `${props.label}: ${current}`, testID: id, onPress: Msg.ChangedOpen({ open: !model.open }) }, { expanded: model.open }),
			model.open && Choices(h, {
				props: { id: `${id}-search`, label: t(h, "treeSelect.searchLabel", { label: props.label }), open: true, autoFocus: true,
					text: model.query, selected: props.value.map((value) => `pick:${value}`), placeholder: t(h, "treeSelect.search"),
					empty: t(h, "treeSelect.nothingMatchesQuery", { query: model.query }), items: actions },
				onEmit: { Open: () => undefined, Close: () => close, Change: ({ text }) => Msg.TypedQuery({ query: text }),
					Choose: ({ value }) => actions.find((a) => a.value === value)?.message },
			}),
			model.open && !!props.multiple && props.value.length > 0 && DesktopButton(h, { label: t(h, "treeSelect.clear"), emphasis: "soft", onPress: Msg.ClickedClear() }),
			model.open && DesktopButton(h, { label: t(h, "treeSelect.done"), onPress: close }),
		)
	},
})
