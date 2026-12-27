import type * as Native from "@effect/ui-native/Native"
import { Preview, type PreviewOptions } from "./Tip.ts"

/** A link preview, not a second focus scope. Use a popover for a form. */
export const DesktopHoverCard = <M, R = never>(h: Native.H<M>, options: PreviewOptions<M> & {
	readonly target: string
	readonly card: (target: string) => Native.NoTextInput<M, R>
}) => Preview(h, {
	key: options.id, props: { id: options.id, label: options.label, above: options.side === "top", autoFocus: !!options.autoFocus },
	slots: { content: options.card(options.target) }, onEmit: { Pressed: () => options.onPress },
})
