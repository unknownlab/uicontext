import type { OpenTui } from "@effect/ui-opentui"
import { tone } from "./tone.ts"

export type BadgeTone = "neutral" | "accent" | "success" | "info" | "warning" | "danger"
export const badgeInk = (state: BadgeTone) => state === "neutral" ? tone.fg : state === "info" ? tone.accent : tone[state]
export const Badge = <M>(h: OpenTui.H<M>, options: { readonly label: string; readonly tone?: BadgeTone; readonly dot?: boolean }) =>
	h.text.style({ fg: badgeInk(options.tone ?? "neutral"), height: 1, wrapMode: "none", truncate: true })
		.children(options.dot ? `● ${options.label}` : `[${options.label}]`)
