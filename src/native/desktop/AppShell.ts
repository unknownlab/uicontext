import type * as Native from "@effect/ui-native/Native"
import { labels } from "../../locale/labels.ts"
import { appShellLabels } from "../../locale/en/appShell.ts"
import { WithLayout } from "../Layout.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

const { t } = labels(appShellLabels)
export interface DesktopPane<M, R> {
	readonly label: string
	readonly open: boolean
	readonly onOpenChange: (open: boolean) => M
	readonly content: Native.NoTextInput<M, R>
	readonly width?: number
}
export interface DesktopShellOptions<M, R> {
	readonly main: Native.NoTextInput<M, R>
	readonly mainLabel?: string | undefined
	readonly header?: Native.NoTextInput<M, R>
	readonly status?: Native.NoTextInput<M, R>
	readonly navigation?: DesktopPane<M, R> | undefined
	readonly panel?: DesktopPane<M, R> | undefined
	readonly overlay?: Native.NoTextInput<M, R>
}

/** A short window keeps the toggle bar outside the scrollable panes. Never reparent the editors. */
export const DesktopAppShell = <M, R = never>(h: Native.H<M>, options: DesktopShellOptions<M, R>) => WithLayout<M, R>(h, {
	view: ({ width }) => {
		const theme = themeOf(h)
		const { navigation, panel } = options
		const navWidth = navigation?.open ? navigation.width ?? 240 : 0
		const panelWidth = panel?.open ? panel.width ?? 320 : 0
		const narrow = width < navWidth + panelWidth + 320
		const toggle = (pane: DesktopPane<M, R>) => DesktopButton(h, { label: pane.label, emphasis: "ghost",
			accessibilityLabel: pane.open ? t(h, "appShell.closePanellabel", { panelLabel: pane.label }) : t(h, "appShell.showLabel", { label: pane.label }),
			onPress: pane.onOpenChange(!pane.open) }, { expanded: pane.open })
		const region = (key: string, label: string, visible: boolean, content: Native.NoTextInput<M, R>, size?: number) =>
			h.view.key(key).prop("role", "group").prop("accessibilityLabel", label).prop("importantForAccessibility", visible ? "auto" : "no-hide-descendants")
				.style({ display: visible ? "flex" : "none", minWidth: 0, minHeight: 0, overflow: "hidden",
					...(size === undefined || narrow ? { flex: 1 } : { width: size, flexShrink: 0 }) }).children(content)
		return h.view.style({ flex: 1, backgroundColor: theme.color.app }).children(
			(navigation || panel) && h.view.style({ flexDirection: "row", flexWrap: "wrap", gap: theme.space.sm, backgroundColor: theme.color.panel }).children(
				navigation && toggle(navigation), panel && toggle(panel)),
			h.view.style({ flexDirection: "row", flex: 1, minHeight: 0 }).children(
				navigation && region("nav", navigation.label, navigation.open && !(narrow && panel?.open), navigation.content, navWidth),
				region("main", options.mainLabel ?? t(h, "appShell.page"), !narrow || !(navigation?.open || panel?.open),
					h.view.style({ flex: 1, minHeight: 0 }).children(options.header, options.main)),
				panel && region("panel", panel.label, panel.open, panel.content, panelWidth)),
			options.status, options.overlay,
		)
	},
})
