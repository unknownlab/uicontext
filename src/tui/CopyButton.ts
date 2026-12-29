import { type OpenTui, OpenTuiCommand } from "@effect/ui-opentui"
import { CopyButtonMessage as Msg, type CopyButtonProps } from "../CopyButton.core.ts"
import { labels, type LabelOwner } from "../locale/labels.ts"
import { copyButtonLabels } from "../locale/en/copyButton.ts"
import type { Action, Cursor } from "./Actions.ts"
import { Button } from "./Button.ts"
import { tone } from "./tone.ts"

const { t } = labels(copyButtonLabels)
type Props = typeof CopyButtonProps.Type
export interface CopyState {
	readonly attempt: number
	readonly feedback: "idle" | "copied" | "failed" | "sent"
}

/** Run from the owner on ClickedCopy, incrementing attempt. OSC 52 delivery is not confirmation. */
export const terminalCopy = <M>(props: Props, attempt: number, done: (state: CopyState) => M) =>
	OpenTuiCommand.writeClipboardText(props.value, ({ status }) => done({ attempt,
		feedback: status === "written" ? "copied" : status === "sent" ? "sent" : "failed" }))
export const settleCopy = (state: CopyState, result: CopyState) => state.attempt === result.attempt ? result : state
export const copyItem = <M>(h: LabelOwner, props: Props, state: CopyState, send: (msg: typeof Msg.Type) => M): Action<M> => ({
	id: "copy", x: 0, y: 0, label: state.feedback === "copied" ? t(h, "copyButton.copied") : props.accessibleName ?? props.label,
	activate: () => send(Msg.ClickedCopy()),
})
export const CopyButton = <M>(h: OpenTui.H<M>, at: Cursor<M>, item: Action<M>, state: CopyState) =>
	h.box.style({ flexDirection: "column" }).children(Button(h, at, item),
		state.feedback === "failed" && h.text.style({ fg: tone.danger }).children(t(h, "copyButton.couldnTCopySelect")),
		state.feedback === "sent" && h.text.style({ fg: tone.muted }).children("Sent to terminal; clipboard not confirmed."))
