import type { OpenTui } from "@effect/ui-opentui"
import { formatKeys } from "../Kbd.core.ts"
import { alternatives, type KeyHintsOptions } from "../KeyHints.core.ts"
import { hints, tone } from "./tone.ts"

/** One footer line. List only actions supported in the current focus level. */
export const KeyHints = <M>(h: OpenTui.H<M>, options: Pick<KeyHintsOptions, "hints" | "mac">) => {
	const mac = options.mac ?? false
	const pairs = options.hints.map((hint) => [alternatives(hint.keys).map((key) => formatKeys(key, { mac })).join("/"), hint.label] as const)
	return h.text.style({ fg: tone.muted, height: 1, wrapMode: "none", truncate: true }).children(hints(pairs))
}
