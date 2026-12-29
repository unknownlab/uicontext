import type { OpenTui } from "@effect/ui-opentui"
import { pressRow, type TreeViewEvents, type TreeViewProps, visibleRows } from "../TreeView.core.ts"
import { treeViewLabels } from "../locale/en/treeView.ts"
import { labels } from "../locale/labels.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

const { t } = labels(treeViewLabels)
/** Enter follows the same selection and lazy-expansion contract as a pointer press. */
export const treeItems = <M>(props: TreeViewProps, request: (events: readonly (typeof TreeViewEvents.Type)[]) => M) => {
	const items = visibleRows(props.nodes, props.expanded).map(({ node, open, loading, level }, i): Action<M> & { readonly loading: boolean } => {
		const prefix = "  ".repeat(Math.min(level - 1, 5)) + (open === null ? "  " : open ? "− " : "+ ")
		return { id: node.id, x: 0, y: i, disabled: !!node.disabled, loading, activate: () => request(pressRow(props, node.id)),
			label: prefix + (props.selected === node.id ? "✓ " : "") + (node.meta ? `${node.label} · ${node.meta}` : node.label) }
	})
	return { items, props }
}

export const TreeView = <M>(h: OpenTui.H<M>, at: Cursor<M>, tree: ReturnType<typeof treeItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted, height: 1, truncate: true }).children(tree.props.label),
		tree.items.length === 0 ? h.text.style({ fg: tone.muted }).children(t(h, "treeView.nothingHereYet"))
			: actionStrip(h, at, tree.items, (item) => actionRow(h, at, item, item.loading ? `${item.label} · ${t(h, "treeView.loading")}` : item.label), visible, tree.props.selected ?? undefined),
	)
