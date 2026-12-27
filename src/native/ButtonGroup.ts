import type * as Native from "@effect/ui-native/Native"
import type { MenuAction, MenuLabel, MenuSeparator } from "../Menu.core.ts"
import { Button, type ButtonOptions } from "./Button.ts"
import { Menu } from "./Menu.ts"
import { themeOf } from "./Theme.ts"

type Look = Pick<ButtonOptions<never>, "size" | "tone" | "emphasis">
export interface ButtonGroupOptions<M> extends Look {
	readonly label: string
	readonly buttons: ReadonlyArray<Omit<ButtonOptions<M>, keyof Look>>
}

// Keep the full hit target for every action. Logical corner names join the inner edges in RTL too.
const start = { borderTopStartRadius: 0, borderBottomStartRadius: 0 }
const end = { borderTopEndRadius: 0, borderBottomEndRadius: 0 }
export const ButtonGroup = <M>(h: Native.H<M>, options: ButtonGroupOptions<M>, render: typeof Button = Button) => {
	const t = themeOf(h)
	return h.view.prop("role", "group").prop("accessibilityLabel", options.label).style({ flexDirection: "row", alignSelf: "flex-start" }).children(
		options.buttons.map((button, index) => render(h, { ...button, size: options.size, tone: options.tone, emphasis: options.emphasis })
			.key(button.testID ?? String(index)).style({ flexShrink: 1,
				...(index > 0 ? { ...start, borderStartWidth: t.stroke.hairline, borderStartColor: t.color.lineStrong } : {}),
				...(index === options.buttons.length - 1 ? {} : { ...end, borderEndWidth: 0 }),
			})),
	)
}

export interface SplitButtonOptions<M> extends Omit<Look, "size"> {
	readonly key?: string | undefined
	readonly label: string
	readonly menuLabel: string
	readonly onPress: M
	readonly entries: ReadonlyArray<typeof MenuAction.Type | typeof MenuSeparator.Type | typeof MenuLabel.Type>
	readonly onSelect: (value: string) => M
	readonly disabled?: boolean | undefined
	readonly size?: "sm" | "md" | undefined
}

/** The main action never opens the menu. Alternatives use the existing accessible Menu sheet. */
export const SplitButton = <M>(h: Native.H<M>, options: SplitButtonOptions<M>) => {
	const { label, size, disabled, tone = "neutral", emphasis = tone === "neutral" ? "outline" : "solid" } = options
	return h.view.prop("role", "group").prop("accessibilityLabel", label).style({ flexDirection: "row", alignSelf: "flex-start" }).children(
		Button(h, { label, size, tone, emphasis, disabled, onPress: options.onPress }).style({ ...end, borderEndWidth: 0, flexShrink: 1 }),
		Menu(h, { key: options.key ?? label, props: { label: options.menuLabel, size, disabled, split: { tone, emphasis }, icon: "chevron", iconOnly: true, entries: options.entries },
			onEmit: (event) => event._tag === "RequestedPick" && !disabled ? options.onSelect(event.value) : undefined }),
	)
}
