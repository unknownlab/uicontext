import type { OpenTui } from "@effect/ui-opentui"
import { type AccountMenuProps, type AccountMenuEvents, accountRequest, entriesOf } from "../AccountMenu.core.ts"
import type { LabelOwner } from "../locale/labels.ts"
import { type Action, actionRow, actionStrip, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

/** Links and sign-out are requests to the owner, not terminal escape sequences. */
export const accountItems = <M>(owner: LabelOwner, props: AccountMenuProps, request: (event: typeof AccountMenuEvents.Type) => M) => {
	const items = entriesOf(owner, props).map(({ label, value, checked }, y): Action<M> => {
		const event = accountRequest(props, value)
		return { id: value, label: checked ? `✓ ${label}` : label, x: 0, y, disabled: !event, ...(event ? { activate: () => request(event) } : {}) }
	})
	return { items, title: [props.person.name, props.meta ?? props.person.email, props.workspace?.name].filter(Boolean).join(" · ") }
}

export const AccountMenu = <M>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof accountItems<M>>, visible: number) =>
	h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		h.text.style({ fg: tone.muted }).children(list.title),
		actionStrip(h, at, list.items, (item) => actionRow(h, at, item, item.label), visible))
