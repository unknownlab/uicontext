import type { OpenTui } from "@effect/ui-opentui"
import { Option } from "effect"
import type { AsyncResult } from "effect/reactivity"
import { type QueryActions, queryState } from "../QueryView.core.ts"
import { type Action, actionRow, type Cursor } from "./Actions.ts"
import { tone } from "./tone.ts"

export const queryItems = <M, A, E>(result: AsyncResult.AsyncResult<A, E>, options: QueryActions<M> & { readonly label: string }) => {
	const state = queryState(result, options)
	const items: Action<M>[] = state.press === undefined ? [] : [{ id: "retry", x: 0, y: 0, label: "", disabled: state.waiting, onPress: state.press }]
	return { ...state, items, label: options.label }
}

export const QueryView = <M, A, E, R = never>(h: OpenTui.H<M>, at: Cursor<M>, state: ReturnType<typeof queryItems<M, A, E>>,
	ready: (value: A, refreshing: boolean) => OpenTui.NoTextInput<M, R>) => {
	const words = state.words(h)
	return h.box.style({ flexDirection: "column", minHeight: 0 }).children(
		state.failed && h.text.style({ fg: tone.danger }).children(`${words.title} ${words.hint}`),
		state.items.map((item) => actionRow(h, at, item, state.waiting ? words.loading : words.action)),
		Option.isSome(state.value) ? ready(state.value.value, state.waiting) : !state.failed && h.text.style({ fg: tone.muted }).children(`${state.label} · ${words.loading}`),
	)
}
