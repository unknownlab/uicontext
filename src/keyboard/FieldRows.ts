import { type Item, type Property, type Value } from "../domain/Record.ts"
import { fieldLocked, formatValue, readValue, sameValue, TITLE } from "../domain/RecordQuery.ts"
import { propertyLabels } from "../locale/en/property.ts"
import { labels, type LabelOwner, localeRead } from "../locale/labels.ts"

const { t } = labels(propertyLabels)
export interface FieldAction {
	readonly item: string
	readonly key: string
	readonly action: string
	readonly before: Value
}
export interface FieldOptions<M> {
	readonly item: Item
	readonly fields: readonly Property[]
	readonly locale?: string | undefined
	readonly onAction?: (request: FieldAction) => M
}
/** Check the latest record before running an action, including after a confirmation prompt. */
export const currentFieldAction = (item: Item, request: FieldAction) => {
	const cell = item.cells?.[request.key]
	return item.id === request.item && cell?.action?.id === request.action && cell.status !== "generating" && sameValue(readValue(item, request.key), request.before)
}
export const fieldRows = <M>(h: LabelOwner, options: FieldOptions<M>) => {
	const { item, onAction } = options
	const locale = options.locale ?? localeRead(h)?.locale
	return options.fields.filter(({ key }) => key !== TITLE).map((field) => {
		const key = field.key
		const cell = item.cells?.[key]
		const value = readValue(item, key)
		const text = formatValue(field, value, locale) || (field.kind === "checkbox" ? "No" : field.empty ?? `No ${field.label.toLowerCase()}`)
		const writer = cell?.setBy
		const status = cell?.status === "generating" ? t(h, "property.beingFilled")
			: cell?.status === "outdated" ? cell.note ?? t(h, "property.inputsChanged")
			: cell?.status === "error" ? cell.note ?? t(h, "property.failed") : cell?.note
		const hint = [status, writer && t(h, writer.agent ? "property.filledByLabel" : "property.setByLabel", { label: writer.label }),
			cell?.changed && `Changed by ${cell.changed}`, fieldLocked(field) ?? item.locked ?? cell?.locked].filter(Boolean).join(" · ")
		const action = cell?.action
		const trigger = action && onAction && cell.status !== "generating" ? {
			label: action.label, id: action.id, activate: () => onAction({ item: item.id, key, action: action.id, before: value }),
		} : undefined
		return { id: JSON.stringify([item.id, key]), field, value, locale, text, hint, trigger, failed: cell?.status === "error" || field.error !== undefined }
	})
}
