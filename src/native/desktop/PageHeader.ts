import type * as Native from "@effect/ui-native/Native"
import type { PageHeaderOptions } from "../PageHeader.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export const DesktopPageHeader = <M, R = never>(h: Native.H<M>, options: PageHeaderOptions<M, R>) => {
	const theme = themeOf(h)
	const gap = options.density === "comfortable" ? theme.space.md : theme.space.sm
	return h.view.prop("testID", options.testID).style({ gap, paddingVertical: gap }).children(
		options.breadcrumb,
		h.view.style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap }).children(
			options.back && DesktopButton(h, { ...options.back, emphasis: "ghost" }),
			h.view.style({ flexBasis: 200, flexGrow: 1, flexShrink: 1, minWidth: 0, gap: theme.space.xs }).children(
				h.text.prop("role", "heading").prop("testID", options.titleId).style({ ...theme.type.section, color: theme.color.fg }).children(options.title),
				options.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(options.description)),
			options.accessory, options.actions),
		options.metadata,
	)
}
