import type * as Native from "@effect/ui-native/Native"
import { PersonLabel, type PersonLabelOptions } from "../PersonLabel.ts"
import { desktop } from "../tokens.ts"

export const DesktopPersonLabel = <M>(h: Native.H<M>, options: PersonLabelOptions<M>) => {
	const link = options.onPress !== undefined
	return PersonLabel(h, { ...options, size: options.size ?? "sm" }).prop("focusable", link)
		.style({ minWidth: 0, flexShrink: 1, minHeight: link ? desktop.control : undefined, cursor: link ? "pointer" : "auto" })
}
