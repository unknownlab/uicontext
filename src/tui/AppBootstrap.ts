import type { OpenTui } from "@effect/ui-opentui"
import { type BootstrapOptions, bootstrapState, bootstrapWords } from "../app/Bootstrap.core.ts"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

/** Use only the active screen's actions. While resolving a session, no route receives input. */
export const bootstrapItems = <Member extends { readonly id: string }, Route, M, Content>(options: BootstrapOptions<Member, Route, M, Content>) => {
	const state = bootstrapState(options)
	const items: Action<M>[] = state.kind === "failed" ? [{ id: "retry", x: 0, y: 0, label: "", onPress: state.retry, disabled: state.busy }] : []
	return { state, items, failure: options.failure }
}

export const AppBootstrap = <M, R = never>(h: OpenTui.H<M>, at: Cursor<M>, list: ReturnType<typeof bootstrapItems<{ readonly id: string }, unknown, M, OpenTui.NoTextInput<M, R>>>) => {
	const { state } = list
	if (state.kind === "member" || state.kind === "guest") return h.box.key(state.key).style({ flexGrow: 1, minHeight: 0 }).children(state.render())
	const words = bootstrapWords(h, list.failure)
	return h.box.style({ flexDirection: "column", minWidth: 0 }).children(
		h.text.style({ fg: state.kind === "failed" ? tone.danger : tone.muted }).children(state.kind === "loading" ? words.loading : words.failed),
		list.items.map((item) => actionRow(h, at, item, item.disabled ? words.loading : words.retry)))
}
