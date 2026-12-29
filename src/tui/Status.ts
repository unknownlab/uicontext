import type { OpenTui } from "@effect/ui-opentui"
import { badgeInk, type BadgeTone } from "./Badge.ts"

const sign = { neutral: "·", accent: "◆", success: "✓", warning: "!", danger: "×", info: "i" }
/** Keep the marker and the full owner-provided state, even in monochrome terminals. */
export const Status = <M>(h: OpenTui.H<M>, options: { readonly label: string; readonly tone: BadgeTone; readonly density?: "compact" | "comfortable" }) =>
	h.text.style({ fg: badgeInk(options.tone), minWidth: 0, ...(options.density === "compact" ? { wrapMode: "none" as const, truncate: true, height: 1 } : {}) })
		.children(`${sign[options.tone]} ${options.label}`)
