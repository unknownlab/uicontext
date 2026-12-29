import { formLayoutLabels } from "../locale/en/formLayout.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import type { FormError } from "./Form.core.ts"

const { t } = labels(formLayoutLabels)
export interface SaveOptions<M> {
	readonly state: "dirty" | "saving" | "saved" | "failed" | "clean"
	readonly error?: string | undefined
	readonly onDiscard: M
	readonly onSave: M
	readonly saveLabel?: string | undefined
}
export interface ErrorOptions<M> {
	readonly errors: readonly FormError[]
	readonly formError?: string | undefined
	readonly onField: (path: string) => M
}
export interface LeaveOptions<M> {
	readonly open: boolean
	readonly subject?: string | undefined
	readonly onStay: M
	readonly onLeave: M
}

export const saveActions = <M>(options: SaveOptions<M>) => {
	const busy = options.state === "saving"
	const failed = options.state === "failed"
	const visible = busy || failed || options.state === "dirty"
	return { visible, busy, failed,
		status: (h: LabelOwner) => options.error ?? t(h, busy ? "formLayout.saving" : "formLayout.unsavedChanges"),
		buttons: visible ? [
			{ id: "discard", label: (h: LabelOwner) => t(h, "formLayout.discard"), message: options.onDiscard },
			{ id: "save", label: (h: LabelOwner) => busy ? t(h, "formLayout.saving") : failed ? t(h, "formLayout.tryAgain") : options.saveLabel ?? t(h, "formLayout.saveChanges"), message: options.onSave },
		] : [] }
}

export const leavePrompt = <M>(h: LabelOwner, options: LeaveOptions<M>) => ({
	title: t(h, "formLayout.discardUnsavedChanges"), description: options.subject ?? t(h, "formLayout.unsavedChanges"),
	confirmLabel: t(h, "formLayout.discardAndLeave"), cancelLabel: t(h, "formLayout.keepEditing"),
	onCancel: options.onStay, onConfirm: options.onLeave, open: options.open,
})
