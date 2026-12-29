import type * as Native from "@effect/ui-native/Native"
import { EmptyState, type EmptyStateOptions } from "../EmptyState.ts"

/** Side panes use compact art and spacing; full pages keep the larger illustration. */
export const DesktopEmptyState = <M, C extends Native.NoTextInput<M> = never, A extends Native.NoTextInput<M> = never>(h: Native.H<M>, options: EmptyStateOptions<C, A>) =>
	EmptyState(h, { ...options, density: options.density ?? (options.variant === "page" ? "comfortable" : "compact") }).style({ minWidth: 0, flexShrink: 1 })
