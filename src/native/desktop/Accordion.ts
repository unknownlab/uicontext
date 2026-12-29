import type * as Native from "@effect/ui-native/Native"
import { type AccordionItemData, sections } from "../../Accordion.core.ts"
import type { AccordionOptions } from "../Accordion.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

/** Headers keep their identity when a panel mounts or is removed. */
export const DesktopAccordion = <M, I extends AccordionItemData, R = never>(h: Native.H<M>, options: AccordionOptions<M, I, R>) => {
	const theme = themeOf(h)
	const root = h.view.prop("testID", options.testID).style({ gap: theme.space.xs, borderColor: theme.color.line,
		borderWidth: options.boxed ? theme.stroke.hairline : 0, borderRadius: theme.corner.control }).children(
		sections(options).map(({ item, label, expanded, toggle }) => h.view.key(item.value).children(
			DesktopButton(h, { label, disabled: item.disabled, onPress: item.disabled ? undefined : toggle(), emphasis: expanded ? "soft" : "ghost" }, { expanded }),
			expanded && h.view.prop("role", "group").prop("accessibilityLabel", item.title).style({ padding: theme.space.sm }).children(options.panel(item)),
		)),
	)
	return options.key === undefined ? root : root.key(options.key)
}
