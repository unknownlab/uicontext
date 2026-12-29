import type * as Native from "@effect/ui-native/Native"
import type { DropOptions } from "../../upload/Dropzone.core.ts"
import { describeAccept } from "../../domain/Upload.ts"
import { uploadWords } from "../../upload/words.ts"
import { labels, localeRead } from "../../locale/labels.ts"
import { dropzoneLabels } from "../../locale/en/dropzone.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

export { checkDropzone, DropzoneProps } from "../../upload/Dropzone.core.ts"
const { t } = labels(dropzoneLabels)
/** GPUI delivers OS drops to the window. The owner supplies hit testing and feeds both dropped
 * and chosen handles to checkDropzone; a refused item never starts an upload. */
export const DesktopDropzone = <M>(h: Native.H<M>, options: DropOptions<M>) => {
	const theme = themeOf(h)
	const locale = options.locale ?? localeRead(h)?.locale
	const disabled = options.disabledReason != null
	const over = !disabled && options.over
	const multiple = options.multiple ?? options.accept?.maxFiles !== 1
	const hint = options.disabledReason ?? describeAccept(options.accept, locale, uploadWords(h, locale))
	return h.view.prop("role", "group").prop("accessibilityLabel", options.label).style({ alignItems: "center", gap: theme.space.sm,
		padding: options.size === "sm" ? theme.space.sm : theme.space.lg, borderRadius: theme.corner.control, borderWidth: 1,
		borderColor: over ? theme.color.accent : theme.color.lineStrong, backgroundColor: over ? theme.color.selected : theme.color.panel }).children(
		h.text.prop("role", "status").style({ ...theme.type.control, color: theme.color.fg }).children(over ? t(h, "dropzone.dropToUpload") : options.prompt ?? options.label),
		DesktopButton(h, { label: t(h, multiple ? "dropzone.chooseFiles" : "dropzone.chooseAFile"), disabled, onPress: options.onChoose }),
		!!hint && h.text.style({ ...theme.type.meta, color: theme.color.muted }).children(hint),
		options.refused?.map(({ message }, index) => h.text.key(String(index)).prop("role", "alert").style({ ...theme.type.meta, color: theme.color.danger }).children(message)))
}
