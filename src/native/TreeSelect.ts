import * as Native from "@effect/ui-native/Native"
import { selectRows, TreeSelectLogic, TreeSelectMessage as Msg, treeSummary } from "../TreeSelect.core.ts"
import { treeSelectLabels } from "../locale/en/treeSelect.ts"
import { labels } from "../locale/labels.ts"
import { Button } from "./Button.ts"
import { Checkbox } from "./Checkbox.ts"
import { TextField } from "./TextField.ts"
import { themeOf } from "./Theme.ts"

export { TreeNode, TreeSelectEvents, TreeSelectProps } from "../TreeSelect.core.ts"
const { t } = labels(treeSelectLabels)

/** A disclosure and a checkbox have separate touch targets, including on mixed branches. */
export const TreeSelect = Native.component(TreeSelectLogic).make({
	view: (h, model) => {
		const props = h.props
		const theme = themeOf(h)
		const { summary, extra } = treeSummary(props)
		const rows = model.open ? selectRows(props, model) : []
		const current = summary ? summary + (extra > 0 ? ` +${extra}` : "") : props.placeholder ?? t(h, "treeSelect.choose")
		const close = Msg.ChangedOpen({ open: false })
		return h.view.style({ gap: theme.space.sm }).children(
			Button(h, { label: `${props.label}: ${current}`, emphasis: "soft", onPress: Msg.ChangedOpen({ open: !model.open }) }, { expanded: model.open }),
			model.open && TextField(h, { testID: `${props.id ?? "tree"}-search`, label: t(h, "treeSelect.searchLabel", { label: props.label }),
				placeholder: t(h, "treeSelect.search"), hideLabel: true, autoCorrect: false, autoCapitalize: "none", value: model.query, onChange: (query) => Msg.TypedQuery({ query }) }),
			model.open && h.scroll.keyboardShouldPersistTaps("handled").prop("role", "list").prop("accessibilityLabel", props.label).style({ maxHeight: 280 }).children(
				!rows.length && h.text.prop("role", "status").style({ color: theme.color.muted }).children(t(h, "treeSelect.nothingMatchesQuery", { query: model.query })),
				rows.map(({ node, level, toggle, open, mixed, checked, pickable }) => {
					const id = node.id
					const label = node.detail ? `${node.label} · ${node.detail}` : node.label
					return h.view.key(id).style({ flexDirection: "row", alignItems: "center", paddingStart: Math.min(4, level - 1) * theme.space.md, gap: theme.space.xs }).children(
						toggle && pickable && Button(h, { label: open ? "−" : "+", accessibilityLabel: `${open ? "−" : "+"} ${label}`, emphasis: "soft", onPress: Msg.ClickedToggle({ id }) }, { expanded: open }),
						h.view.style({ flexGrow: 1, flexShrink: 1 }).children(props.multiple
							? Checkbox(h, { label: node.label, description: node.detail, checked, indeterminate: mixed, onToggle: () => Msg.ClickedRow({ id }) })
							: Button(h, { label: pickable ? label : `${open ? "−" : "+"} ${label}`, emphasis: "soft", disabled: !pickable && !toggle,
								onPress: Msg.ClickedRow({ id }) }, pickable ? { selected: checked } : { expanded: open })),
					)
				}),
			),
			model.open && !!props.multiple && props.value.length > 0 && Button(h, { label: t(h, "treeSelect.clear"), emphasis: "soft", onPress: Msg.ClickedClear() }),
			model.open && Button(h, { label: t(h, "treeSelect.done"), onPress: close }),
		)
	},
})
