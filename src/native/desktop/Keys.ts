import type * as Native from "@effect/ui-native/Native"
import { editor } from "./Reveal.ts"

// Native routes keyPress to inputs, not to the view containing them. Keep one key receiver
// per composite control. The visible controls own the names, pointer targets and focus ring.
// Return is a submit, not a second activation from keyPress. Never observe window keys.
export const keyReceiver = <M>(h: Native.H<M>, id: string, key: (key: string) => M | undefined, focus: (inside: boolean) => M) =>
	h.input.ref(editor).prop("testID", id).prop("focusable", true).prop("accessible", false).prop("pointerEvents", "none")
		.prop("autoCorrect", false).prop("submitBehavior", "submit").value("")
		.style({ position: "absolute", width: 1, height: 1, opacity: 0 })
		.on("focus", focus(true)).on("blur", focus(false))
		.on("keyPress", ({ key: physical }) => physical === "Enter" ? undefined : key(physical))
		.on("submit", () => key("Enter"))
