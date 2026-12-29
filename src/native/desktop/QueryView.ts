import type * as Native from "@effect/ui-native/Native"
import { Option } from "effect"
import type { AsyncResult } from "effect/reactivity"
import { queryState } from "../../QueryView.core.ts"
import type { QueryViewOptions } from "../QueryView.ts"
import { themeOf } from "../Theme.ts"
import { DesktopAlert } from "./Alert.ts"
import { DesktopSkeletonList } from "./Skeleton.ts"

export const DesktopQueryView = <M, A, E, R = never>(h: Native.H<M>, result: AsyncResult.AsyncResult<A, E>, options: QueryViewOptions<A, E, M, R>) => {
	const state = queryState(result, options)
	const words = state.words(h)
	const theme = themeOf(h)
	return h.view.style({ gap: theme.space.sm, flexGrow: options.fill ? 1 : 0, minHeight: 0 }).children(
		state.failed && (options.failure ? options.failure(state.error) : DesktopAlert(h, { tone: "danger", title: words.title,
			...(state.press === undefined ? {} : { action: { label: words.action, onPress: state.press, busy: state.waiting } }) }, words.hint)),
		Option.isSome(state.value) ? options.empty && options.isEmpty?.(state.value.value) ? options.empty() : options.ready(state.value.value, { refreshing: state.waiting })
			: !state.failed && (options.loading?.() ?? DesktopSkeletonList(h, { label: options.label })),
	)
}
