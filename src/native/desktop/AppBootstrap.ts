import type * as Native from "@effect/ui-native/Native"
import { type BootstrapOptions, bootstrapState, bootstrapWords } from "../../app/Bootstrap.core.ts"
import { themeOf } from "../Theme.ts"
import { DesktopAlert } from "./Alert.ts"
import { DesktopSkeletonList } from "./Skeleton.ts"

/** Keep authentication and retry local to this window, not a process-wide modal. */
export const DesktopAppBootstrap = <Member extends { readonly id: string }, Route, M, R = never>(h: Native.H<M>, options: BootstrapOptions<Member, Route, M, Native.NoTextInput<M, R>>) => {
	const state = bootstrapState(options)
	const words = bootstrapWords(h, options.failure)
	const theme = themeOf(h)
	if (state.kind === "loading") return DesktopSkeletonList(h, { label: words.loading, count: 4 })
	if (state.kind === "failed") return DesktopAlert(h, { tone: "danger", action: { label: words.retry, onPress: state.retry, busy: state.busy } }, words.failed)
	return h.view.key(state.key).style({ flex: 1, minWidth: 0, minHeight: 0, backgroundColor: theme.color.app,
		...(state.kind === "guest" ? { justifyContent: "center" as const, padding: theme.space.lg } : {}) }).children(state.render())
}
