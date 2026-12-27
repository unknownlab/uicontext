import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { NavigationMenuProps } from "../../NavigationMenu.core.ts"
import { themeOf, themeSource } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { MenuPanel } from "./MenuPanel.ts"

const Msg = UiSchema.TaggedEnum({ Panel: { value: Schema.NullOr(Schema.String) }, Go: { href: Schema.String } })
const Events = UiSchema.TaggedEnum({ RequestedNavigate: { href: Schema.String } })

/** The application follows links. Entering a group gives its searchable link list the
 * keyboard. With the query empty, Left and Right cycle between groups. */
export const DesktopNavigationMenu = Native.component({
	name: "DesktopNavigationMenu", message: Msg, events: Events, props: NavigationMenuProps,
	model: Schema.Struct({ open: Schema.NullOr(Schema.String) }), reads: { theme: themeSource },
}).make({
	init: () => ({ open: null }),
	update: {
		Panel: ($, { value }) => $.evolve({ open: value }),
		Go: ($, { href }) => $.evolve({ open: null }).emit(Events.RequestedNavigate({ href })),
	},
	view: (h, model) => {
		const p = h.props
		const t = themeOf(h)
		const groups = p.items.filter((item) => item._tag === "Group")
		const panel = groups.find((item) => item.value === model.open)
		const show = (value: string | null) => Msg.Panel({ value })
		return h.view.prop("accessibilityLabel", p.label).children(
			h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: t.space.xs }).children(p.items.map((item) => {
				const group = item._tag === "Group"
				const selected = group ? item.links.some((link) => link.href === p.current) : item.href === p.current
				const open = group && panel === item
				const button = DesktopButton(h, { label: item.label, emphasis: "ghost", hovered: open,
					onPress: group ? show(open ? null : item.value) : Msg.Go({ href: item.href }) }, { selected, ...(group && { expanded: open }) })
					.key(group ? item.value : item.href).style(selected ? { borderBottomWidth: 2, borderColor: t.color.accent } : {})
				return panel && group && !open ? button.on("pointerEnter", show(item.value)) : button
			})),
			panel && MenuPanel(h, { key: panel.value, props: { label: panel.label, submenu: null,
				entries: panel.links.map(({ href, label, description }) => ({ _tag: "Item", label, value: href, description })) },
				onEmit: { Close: () => show(null), Change: () => undefined, Submenu: () => undefined,
					Pick: ({ value }) => Msg.Go({ href: value }), Traverse: ({ by }) => show(groups[(groups.indexOf(panel) + groups.length + by) % groups.length]?.value ?? null) } }),
		)
	},
})
