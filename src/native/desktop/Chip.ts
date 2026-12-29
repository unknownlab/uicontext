import type * as Native from "@effect/ui-native/Native"
import { labels } from "../../locale/labels.ts"
import { chipLabels } from "../../locale/en/chip.ts"
import { Chip, type ChipOptions } from "../Chip.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

const { t } = labels(chipLabels)
export const DesktopChipLink = <M>(h: Native.H<M>, options: ChipOptions<M> & { readonly href: string }) =>
	options.disabled ? DesktopChip(h, { ...options, href: undefined }) : Chip(h, options)
export const DesktopChip = <M>(h: Native.H<M>, options: ChipOptions<M> & { readonly href?: undefined }) => {
	const theme = themeOf(h)
	const remove = options.onRemove !== undefined
	const label = options.label
	const inert = options.disabled || (!remove && options.onPress === undefined)
	return h.view.style({ flexDirection: "row", gap: theme.space.xs, alignItems: "center", borderRadius: theme.corner.tag,
		backgroundColor: options.selected ? theme.color.selected : theme.color.panel, paddingHorizontal: theme.space.xs, maxWidth: "100%" }).children(
		options.icon, (inert || remove) && h.text.style({ ...theme.type.meta, color: options.disabled ? theme.color.muted : theme.color.fg, flexShrink: 1 }).children(label),
		!inert && DesktopButton(h, { label: remove ? "×" : label, emphasis: "ghost", size: "sm", testID: options.testID,
			accessibilityLabel: remove ? options.removeLabel ?? t(h, "chip.removeLabel", { label }) : label,
			onPress: remove ? options.onRemove : options.onPress }, { selected: !!options.selected }))
}
