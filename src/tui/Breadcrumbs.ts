import type { OpenTui } from "@effect/ui-opentui"
import { foldTrail, type BreadcrumbsProps } from "../Breadcrumbs.core.ts"
import { actionRow, type Action, type Cursor } from "./Actions.ts"

export interface BreadcrumbsOptions<M> extends BreadcrumbsProps {
	readonly onOpen: (id: string) => M
	/** If no message can unfold the trail, keep every ancestor in reach. */
	readonly onExpand?: M | undefined
	readonly expanded?: boolean | undefined
}

export const breadcrumbActions = <M>(options: BreadcrumbsOptions<M>): Action<M>[] => {
	const shown = options.expanded || options.onExpand === undefined ? options.trail : foldTrail(options.trail, options.max ?? 4)
	return shown.map((step, x) => step === null ? { x, y: 0, id: "fold", label: "…", onPress: options.onExpand } : {
		x, y: 0, id: `step:${step.id}`, label: step.icon ? `${step.icon} ${step.label}` : step.label,
		disabled: x === shown.length - 1, activate: () => options.onOpen(step.id),
	})
}

export const Breadcrumbs = <M>(h: OpenTui.H<M>, at: Cursor<M>, options: BreadcrumbsOptions<M>) =>
	h.box.style({ flexDirection: "row" }).children(...breadcrumbActions(options).map((item) => actionRow(h, at, item, `${item.x ? "/ " : ""}${item.label}`)))
