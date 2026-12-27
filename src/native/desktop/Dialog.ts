import type * as Native from "@effect/ui-native/Native"
import { labels } from "../../locale/labels.ts"
import { dialogLabels } from "../../locale/en/dialog.ts"
import type { ConfirmDialogOptions, DialogOptions } from "../Dialog.ts"
import { overlay } from "./Overlay.ts"

export { DesktopTrigger } from "./Overlay.ts"
const { t } = labels(dialogLabels)
const widths = { sm: 360, md: 480, lg: 640 }

export interface DesktopDialogOptions<M, R = never> extends Omit<DialogOptions<M, R>, "footer" | "hideTitle" | "instant"> {
	readonly action?: { readonly label: string; readonly disabled?: boolean | undefined; readonly onPress: M } | undefined
}

/** A screen-owned layer. Start on Cancel even when the primary action is enabled. */
export const DesktopDialog = <M, R = never>(h: Native.H<M>, options: DesktopDialogOptions<M, R>) =>
	options.open ? overlay(h, { ...options, id: options.key ?? "dialog", width: widths[options.size ?? "md"],
		close: t(h, "dialog.cancel"), onClose: options.onOpenChange(false) }) : null

export const DesktopConfirmDialog = <M, R = never>(h: Native.H<M>, options: ConfirmDialogOptions<M, R>) =>
	DesktopDialog(h, { key: options.key ?? "confirm", open: options.open, title: options.title, description: options.description,
		size: "sm", alert: true, onOpenChange: () => options.onCancel, children: options.body,
		action: { label: options.confirmLabel, disabled: options.confirmDisabled, onPress: options.onConfirm } })
