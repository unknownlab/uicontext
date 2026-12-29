import type { OpenTui } from "@effect/ui-opentui"
import { formatKeys } from "../Kbd.core.ts"
import { tone } from "./tone.ts"

/** Terminal modifiers follow the application, not the operating system of a remote shell. */
export const Kbd = <M>(h: OpenTui.H<M>, keys: string | readonly string[], options: { readonly mac?: boolean } = {}) =>
	h.text.style({ fg: tone.muted, wrapMode: "none", truncate: true }).children(formatKeys(keys, { mac: options.mac ?? false }))
