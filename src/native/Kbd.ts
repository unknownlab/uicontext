import type * as Native from "@effect/ui-native/Native"
import { type KbdOptions, keysOf } from "../Kbd.core.ts"
import { themeOf } from "./Theme.ts"

export { formatKeys, type KbdOptions, spokenKeys } from "../Kbd.core.ts"

/** A display hint only. The owner supplies the connected keyboard's modifier convention. */
export const Kbd = <M>(h: Native.H<M>, keys: string | readonly string[], options: KbdOptions = {}) => {
	const t = themeOf(h)
	const caps = keysOf(keys, options)
	return h.view.prop("accessible", true).prop("accessibilityLabel", caps.map((key) => key.spoken).join(" "))
		.style({ direction: "ltr", flexDirection: "row", flexWrap: "wrap", gap: t.space.xxs, alignItems: "center", flexShrink: 1 }).children(
			caps.map(({ cap }, i) => h.text.key(String(i)).prop("accessible", false).style({
				...t.type.meta, fontSize: options.size === "sm" ? t.font.xs : t.font.sm, fontWeight: t.weight.medium,
				color: options.tone === "inherit" ? t.color.fg : t.color.muted, paddingHorizontal: t.space.xs,
				borderWidth: t.stroke.hairline, borderRadius: t.corner.tag, borderColor: t.color.lineStrong,
			}).children(cap)),
		)
}
