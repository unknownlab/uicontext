import type * as Native from "@effect/ui-native/Native"
import { Tabs, type TabsOptions, TabRow, type TabRowOptions } from "../Tabs.ts"
import { pointerTarget, type PointerOptions } from "./Pointer.ts"

/** Selection and hover are independent: crossing a tab never mounts its panel. */
export const DesktopTabs = <M, V extends string, R = never>(h: Native.H<M>, options: TabsOptions<M, V, R> & PointerOptions<M>) =>
	Tabs(h, { ...options, variant: options.variant ?? "underline" }, pointerTarget(h, options))

export const DesktopTabRow = <M, V extends string, R = never>(h: Native.H<M>, options: TabRowOptions<M, V, R> & PointerOptions<M>) =>
	TabRow(h, { ...options, variant: options.variant ?? "underline" }, pointerTarget(h, options))
