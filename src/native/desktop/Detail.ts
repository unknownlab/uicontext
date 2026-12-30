import type * as Native from "@effect/ui-native/Native"
import { detailPane, type DetailIntent, type DetailState } from "../../keyboard/DetailControls.ts"
import type { DetailProps } from "../../Detail.core.ts"
import { scoped } from "../../keyboard/PropertyControls.ts"
import { desktopPane } from "./PropertyPickers.ts"

export { detailState, detailStep, detailShortcut, DetailIntent, DetailState } from "../../keyboard/DetailControls.ts"
export const DesktopDetail = <M>(h: Native.H<M>, props: DetailProps, state: DetailState, send: (intent: DetailIntent) => M) =>
	desktopPane(h, detailPane(props, state), state, (command) => send(scoped(state, command)))
