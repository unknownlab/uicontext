import type * as Native from "@effect/ui-native/Native"
import { sidebarControls } from "../../domain/SidebarLayout.ts"
import { labels } from "../../locale/labels.ts"
import { sidebarCustomizerLabels } from "../../locale/en/sidebarCustomizer.ts"
import type { SidebarCustomizerOptions } from "../SidebarCustomizer.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopDialog } from "./Dialog.ts"
import { DesktopSegmentedControl } from "./SegmentedControl.ts"

const { t } = labels(sidebarCustomizerLabels)
const visibility = ["always", "badged", "never"] as const
export const DesktopSidebarCustomizer = <M>(h: Native.H<M>, options: SidebarCustomizerOptions<M>) => {
	if (!options.open) return null
	const { layout, onChange } = options
	const theme = themeOf(h)
	return DesktopDialog(h, { key: options.key, title: options.title ?? t(h, "sidebarCustomizer.title"), open: true, onOpenChange: options.onOpenChange,
		children: h.scroll.style({ maxHeight: 420 }).contentContainerStyle({ gap: theme.space.sm }).children(
			DesktopSegmentedControl(h, { label: t(h, "sidebarCustomizer.countsAs"), value: layout.badge ?? "count",
				options: [{ value: "count", label: t(h, "sidebarCustomizer.number") }, { value: "dot", label: t(h, "sidebarCustomizer.dot") }],
				onChange: (value) => onChange({ ...layout, badge: value === "dot" ? "dot" : "count" }) }),
			sidebarControls(options.sections, layout).map((section) => h.view.key(section.key).style({ gap: theme.space.xs }).children(
				h.text.prop("role", "heading").style({ ...theme.type.control, color: theme.color.fg }).children(section.label ?? t(h, "sidebarCustomizer.top")),
				section.links.map(({ link, show, choose, up, down }) => h.view.key(link.id).style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: theme.space.xs }).children(
					h.text.style({ ...theme.type.body, flexGrow: 1, color: theme.color.fg }).children(link.label),
					DesktopButton(h, { label: "↑", accessibilityLabel: t(h, "sidebarCustomizer.moveUp", { label: link.label }), onPress: up && onChange(up()) }),
					DesktopButton(h, { label: "↓", accessibilityLabel: t(h, "sidebarCustomizer.moveDown", { label: link.label }), onPress: down && onChange(down()) }),
					DesktopSegmentedControl(h, { label: t(h, "sidebarCustomizer.showLabel", { label: link.label }), value: show,
						options: visibility.map((value) => ({ value, label: t(h, `sidebarCustomizer.${value}`) })),
						onChange: (value) => onChange(choose(visibility.find((v) => v === value) ?? show)) }))),
			)),
		),
	})
}
