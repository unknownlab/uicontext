import type * as Native from "@effect/ui-native/Native"
import { only } from "../../Emit.ts"
import { choicesOf, chosenLabel, NONE } from "../../InlineCreate.core.ts"
import type { Property } from "../../domain/Record.ts"
import { labels } from "../../locale/labels.ts"
import { inlineCreateLabels } from "../../locale/en/inlineCreate.ts"
import { themeOf } from "../Theme.ts"
import { DesktopActionMenu } from "./Menu.ts"

const { t } = labels(inlineCreateLabels)

/** Each chip owns a searchable radio menu, not a row of focus stops per option. */
export const recordChips = <M>(h: Native.H<M>, label: string, fields: readonly Property[] | undefined,
	values: Readonly<Record<string, string | null>>, pick: (key: string, value: string) => M, disabled = false) => {
	if (!fields?.length) return null
	return h.view.prop("role", "group").prop("accessibilityLabel", label)
		.style({ flexDirection: "row", flexWrap: "wrap", gap: themeOf(h).space.sm }).children(fields.map((field) => {
			const value = values[field.key] ?? null
			return DesktopActionMenu(h, {
				key: field.key,
				props: { label: t(h, "inlineCreate.chip", { field: field.label, value: chosenLabel(field, value) }), disabled,
					title: field.label, entries: [{ _tag: "Radio", group: field.key, label: field.label, value: value ?? NONE, options: choicesOf(field) }] },
				onEmit: only({ RequestedPickRadio: ({ group, value }) => pick(group, value) }),
			})
		}))
}
