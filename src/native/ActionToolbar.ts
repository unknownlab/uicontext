import type * as Native from "@effect/ui-native/Native"
import { Button, type ButtonOptions } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export type ActionToolbarItem<M> =
	| { readonly kind?: "button" | undefined; readonly value: string; readonly label: string; readonly icon?: ButtonOptions<M>["icon"]; readonly iconOnly?: boolean | undefined;
		readonly pressed?: boolean | undefined; readonly disabled?: boolean | undefined; readonly shortcut?: string | undefined; readonly tone?: "danger" | undefined }
	| { readonly kind: "separator" | "spacer" }
	| { readonly kind: "text"; readonly text: string }

export interface ActionToolbarOptions<M> {
	readonly key?: string | undefined
	readonly label: string
	readonly items: ReadonlyArray<ActionToolbarItem<M>>
	readonly onPress: (value: string, pressed: boolean | undefined) => M
	readonly orientation?: "horizontal" | "vertical" | undefined
	readonly framed?: boolean | undefined
	readonly disabled?: boolean | undefined
}

/** Each action remains an individual target. On compact widths actions wrap, never shrink below
 * a finger. `shortcut` is a hint for hardware keyboard users; the application owns its binding. */
export const ActionToolbar = <M>(h: Native.H<M>, options: ActionToolbarOptions<M>, pointerButton?: typeof Button) => {
	const t = themeOf(h)
	const vertical = options.orientation === "vertical"
	return h.view.key(options.key ?? options.label).prop("role", "toolbar").prop("accessibilityLabel", options.label)
		.style({ flexDirection: vertical ? "column" : "row", flexWrap: vertical ? "nowrap" : "wrap", alignItems: vertical ? "stretch" : "center", gap: t.space.xxs,
			...(options.framed ? { backgroundColor: t.color.panel, padding: t.space.xs, borderWidth: t.stroke.hairline, borderColor: t.color.line, borderRadius: t.corner.control } : {}) })
		.children(options.items.map((item, index) => {
			switch (item.kind) {
				case "separator": return h.view.key(`line:${index}`).style({ backgroundColor: t.color.line, ...(vertical ? { height: t.stroke.hairline } : { width: t.stroke.hairline, height: t.font.lg }) })
				case "spacer": return h.view.key(`gap:${index}`).style({ flexGrow: 1, minWidth: t.space.sm, minHeight: t.space.sm })
				case "text": return h.text.key(`text:${index}`).style({ ...t.type.meta, color: t.color.muted }).children(item.text)
				default: return (pointerButton ?? Button)(h, { label: pointerButton && item.shortcut && !(item.iconOnly && item.icon) ? `${item.label}  ${item.shortcut}` : item.label, size: "sm", icon: item.icon, iconOnly: !!item.icon && item.iconOnly, disabled: options.disabled || item.disabled,
					tone: item.tone ?? (item.pressed ? "accent" : "neutral"), emphasis: item.pressed ? "soft" : "ghost",
					onPress: options.onPress(item.value, item.pressed === undefined ? undefined : !item.pressed),
				}, item.pressed === undefined ? undefined : { selected: item.pressed }).key(item.value).prop("accessibilityHint", item.shortcut)
			}
		}))
}
