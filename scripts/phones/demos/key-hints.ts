import { KeyHints } from "../../../src/native/KeyHints.ts"
import { screen } from "../demo.ts"

export default screen((h) => KeyHints(h, { touch: true, variant: "bar", hints: [
	{ keys: ["up", "down"], label: "Move" }, { keys: "enter", label: "Open" }, { keys: "esc", label: "Close" },
] }))
