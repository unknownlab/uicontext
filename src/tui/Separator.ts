import type { OpenTui } from "@effect/ui-opentui"
import { tone } from "./tone.ts"

/** A border occupies one cell along its short axis. No assumptions about the width of labels. */
export const Separator = <M>(h: OpenTui.H<M>, orientation: "vertical" | "horizontal" = "horizontal") => orientation === "vertical"
	? h.box.style({ border: ["left"], borderColor: tone.line, alignSelf: "stretch", width: 1, flexShrink: 0 })
	: h.box.style({ border: ["top"], borderColor: tone.line, alignSelf: "stretch", height: 1, flexGrow: 1, minWidth: 1 })
