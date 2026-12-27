import type * as Native from "@effect/ui-native/Native"
import type { FormError } from "../forms/Form.core.ts"
import { labels } from "../locale/labels.ts"
import { formLayoutLabels } from "../locale/en/formLayout.ts"
import { Button } from "./Button.ts"
import { ConfirmDialog } from "./Dialog.ts"
import { themeOf } from "./Theme.ts"

const { t } = labels(formLayoutLabels)
export interface FormSectionOptions<M, R = never> {
	readonly title: string
	readonly description?: string | undefined
	readonly children: Native.NoTextInput<M, R>
}

export const FormBody = <M, R = never>(h: Native.H<M>, children: Native.NoTextInput<M, R>) =>
	h.scroll.keyboardShouldPersistTaps("handled").contentContainerStyle({ padding: themeOf(h).space.lg, gap: themeOf(h).space.xl }).children(children)

export const FormSection = <M, R = never>(h: Native.H<M>, options: FormSectionOptions<M, R>) => {
	const theme = themeOf(h)
	return h.view.style({ gap: theme.space.md }).children(
		h.text.prop("role", "heading").style({ ...theme.type.section, color: theme.color.fg }).children(options.title),
		options.description !== undefined && h.text.style({ ...theme.type.body, color: theme.color.muted }).children(options.description), options.children)
}

export const ErrorSummary = <M>(h: Native.H<M>, options: {
	readonly errors: ReadonlyArray<FormError>
	readonly formError?: string | undefined
	readonly onField: (path: string) => M
}) => {
	if (!options.errors.length && !options.formError) return null
	const theme = themeOf(h)
	return h.view.prop("accessibilityLiveRegion", "polite").style({ gap: theme.space.xs }).children(
		options.formError !== undefined && h.text.prop("role", "alert").style({ ...theme.type.body, color: theme.color.danger }).children(options.formError),
		options.errors.map(({ path, label, message }, i) => Button(h, { label: `${label}: ${message}`, tone: "danger", emphasis: "ghost",
			onPress: options.onField(path) }).key(`${path}:${i}`)),
	)
}

export const SaveBar = <M>(h: Native.H<M>, options: {
	readonly state: "dirty" | "saving" | "saved" | "failed" | "clean"
	readonly error?: string | undefined
	readonly onDiscard: M
	readonly onSave: M
	readonly saveLabel?: string | undefined
}) => {
	if (options.state === "clean" || options.state === "saved") return null
	const theme = themeOf(h)
	const busy = options.state === "saving"
	const failed = options.state === "failed"
	return h.view.style({ padding: theme.space.md, gap: theme.space.sm, backgroundColor: theme.color.panel }).children(
		h.text.prop("accessibilityLiveRegion", "polite").style({ ...theme.type.control, color: failed ? theme.color.danger : theme.color.fg })
			.children(options.error ?? t(h, busy ? "formLayout.saving" : "formLayout.unsavedChanges")),
		h.view.style({ flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: theme.space.sm }).children(
			Button(h, { label: t(h, "formLayout.discard"), disabled: busy, onPress: options.onDiscard }),
			Button(h, { label: failed ? t(h, "formLayout.tryAgain") : options.saveLabel ?? t(h, "formLayout.saveChanges"), tone: "primary",
				busy, disabled: busy, busyLabel: t(h, "formLayout.saving"), onPress: options.onSave })),
	)
}

/** The router owns the pending destination. Only continue after explicit consent. */
export const LeaveDialog = <M>(h: Native.H<M>, options: { readonly open: boolean; readonly subject?: string | undefined; readonly onStay: M; readonly onLeave: M }) =>
	ConfirmDialog(h, { open: options.open, title: t(h, "formLayout.discardUnsavedChanges"), description: options.subject ?? t(h, "formLayout.unsavedChanges"),
		confirmLabel: t(h, "formLayout.discardAndLeave"), onCancel: options.onStay, onConfirm: options.onLeave })
