import type * as Native from "@effect/ui-native/Native"
import { type BootstrapOptions, bootstrapState, bootstrapWords } from "../app/Bootstrap.core.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

/** Mount inside the app's existing providers. Changing account remounts the whole route subtree. */
export const AppBootstrap = <Member extends { readonly id: string }, Route, M, R = never>(h: Native.H<M>, options: BootstrapOptions<Member, Route, M, Native.NoTextInput<M, R>>) => {
	const state = bootstrapState(options)
	const theme = themeOf(h)
	if (state.kind === "member" || state.kind === "guest") return h.view.key(state.key).style({ flex: 1 }).children(state.render())
	const words = bootstrapWords(h, options.failure)
	return h.view.style({ flex: 1, justifyContent: "center", gap: theme.space.md, padding: theme.space.lg, backgroundColor: theme.color.app }).children(
		h.text.prop("role", state.kind === "failed" ? "alert" : "status").prop("accessibilityLiveRegion", "polite")
			.style({ ...theme.type.body, textAlign: "center", color: theme.color.fg }).children(state.kind === "loading" ? words.loading : words.failed),
		state.kind === "failed" && Button(h, { label: words.retry, busyLabel: words.loading, busy: state.busy, onPress: state.retry }),
	)
}
