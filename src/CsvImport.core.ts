import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { type ParsedCsv, parseCsv } from "./domain/Csv.ts"
import { countLabel, labels, type LabelOwner, localeRead } from "./locale/labels.ts"
import { csvImportLabels } from "./locale/en/csvImport.ts"
import { formatCount, formatNumber } from "./domain/Format.ts"
export const ImportField = /* @__PURE__ */ Schema.Struct({
	key: Schema.String,
	label: Schema.String,
	/** A row without it is skipped. */
	required: Schema.optional(Schema.Boolean),
	/** What its value must be; `text` takes anything. */
	kind: Schema.optional(Schema.Literals(["text", "email", "number", "date"])),
	/** Other names a column might have: ["E-mail", "Mail"]. */
	aliases: Schema.optional(Schema.Array(Schema.String)),
})
export type ImportField = typeof ImportField.Type

export { detectDelimiter, type ParsedCsv, parseCsv } from "./domain/Csv.ts"

const normal = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]/g, "")

/** Each field's column, guessed from the headers: an exact name first, then a name that contains it; -1 for none. */
export const guessMapping = (fields: ReadonlyArray<ImportField>, headers: ReadonlyArray<string>): Record<string, number> => {
	const taken = new Set<number>()
	const names = headers.map(normal)
	const out: Record<string, number> = {}
	const pass = (match: (header: string, name: string) => boolean) => {
		for (const field of fields) {
			if (out[field.key] !== undefined && out[field.key] !== -1) continue
			const wanted = [field.key, field.label, ...(field.aliases ?? [])].map(normal).filter((n) => n !== "")
			const at = names.findIndex((header, i) => !taken.has(i) && header !== "" && wanted.some((name) => match(header, name)))
			out[field.key] = at
			if (at !== -1) taken.add(at)
		}
	}
	pass((header, name) => header === name)
	pass((header, name) => header.includes(name) || name.includes(header))
	return out
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Why a value doesn't fit its field, or null when it does. */
export const checkValue = (field: ImportField, value: string): string | null => {
	const v = value.trim()
	if (v === "") return field.required === true ? `no ${field.label}` : null
	switch (field.kind) {
		case "email":
			return EMAIL.test(v) ? null : `${field.label} isn't an email`
		case "number":
			return Number.isFinite(Number(v.replace(/[\s,]/g, ""))) ? null : `${field.label} isn't a number`
		case "date":
			return Number.isNaN(Date.parse(v)) ? `${field.label} isn't a date` : null
		default:
			return null
	}
}

export interface ImportResult {
	readonly rows: ReadonlyArray<Record<string, string>>
	/** The skipped rows, by their line in the file (the header is line 1), with why. */
	readonly skipped: ReadonlyArray<{ readonly line: number; readonly reason: string }>
}

/** The rows as records of the mapped fields, and the rows skipped with their reasons. */
export const importRows = (csv: ParsedCsv, fields: ReadonlyArray<ImportField>, mapping: Record<string, number>): ImportResult => {
	const rows: Array<Record<string, string>> = []
	const skipped: Array<{ line: number; reason: string }> = []
	csv.rows.forEach((cells, i) => {
		const record: Record<string, string> = {}
		let reason: string | null = null
		for (const field of fields) {
			const at = mapping[field.key] ?? -1
			const value = at === -1 ? "" : (cells[at] ?? "").trim()
			reason ??= checkValue(field, value)
			if (at !== -1) record[field.key] = value
		}
		if (reason === null) rows.push(record)
		else skipped.push({ line: i + 2, reason })
	})
	return { rows, skipped }
}

/** "12 with no Email, 2 where Amount isn't a number": the reasons, most common first. */
export const skipSummary = (skipped: ImportResult["skipped"]): string => {
	const counts = new Map<string, number>()
	for (const s of skipped) counts.set(s.reason, (counts.get(s.reason) ?? 0) + 1)
	return [...counts].sort((a, b) => b[1] - a[1]).map(([reason, n]) => `${formatNumber(n)} ${reason.startsWith("no ") ? "with" : "where"} ${reason}`).join(", ")
}

export const CsvImportProps = /* @__PURE__ */ Schema.Struct({
	/** What a row becomes, singular: "contact". The plural adds an s; give `nouns` otherwise. */
	noun: Schema.String,
	nouns: Schema.optional(Schema.String),
	/** The app's fields, in the order they're matched and shown. */
	fields: Schema.Array(ImportField),
	/** How many rows the preview shows; 5 by default. */
	preview: Schema.optional(Schema.Number),
	/** The largest file taken, in bytes; 20 MB by default. */
	maxSize: Schema.optional(Schema.Number),
	/** A file to try it with, offered under the drop zone: a template with the app's columns. */
	sample: Schema.optional(Schema.Struct({ name: Schema.String, text: Schema.String })),
	/** Starts the ids inside it, unique on the page; "csv" by default. */
	id: Schema.optional(Schema.String),
	/** For the counts; the browser's by default. */
	locale: Schema.optional(Schema.String),
})
export type CsvImportProps = typeof CsvImportProps.Type

export const CsvImportEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** Import was pressed: the rows that passed, keyed by field, and how many were skipped. */
	RequestedImport: { rows: Schema.Array(Schema.Record(Schema.String, Schema.String)), skipped: Schema.Number },
})

export type ImportState = { stage: "pick"; error?: string } | { stage: "map"; name: string; csv: ParsedCsv; mapping: Record<string, number> } | { stage: "done"; imported: number; skipped: number }
export type ImportAction = { type: "read"; name: string; text: string; size: number } | { type: "failed"; reason: string } | { type: "sample" | "reset" | "submit" } | { type: "match"; field: string; column: number }
export const importStep = (props: CsvImportProps, state: ImportState, action: ImportAction): { state: ImportState; event?: typeof CsvImportEvents.Type } => {
	if (action.type === "reset") return { state: { stage: "pick" } }
	if (state.stage === "pick") {
		if (action.type === "failed") return { state: { stage: "pick", error: action.reason } }
		const file = action.type === "sample" ? props.sample : action.type === "read" ? action : undefined
		if (!file) return { state }
		if (action.type === "read" && action.size > (props.maxSize ?? 20 * 1024 * 1024)) return { state: { stage: "pick", error: `${file.name} is too large.` } }
		const csv = parseCsv(file.text)
		if (!csv.headers.length || !csv.rows.length) return { state: { stage: "pick", error: `${file.name} has no rows under its header.` } }
		return { state: { stage: "map", csv, name: file.name, mapping: guessMapping(props.fields, csv.headers) } }
	}
	if (state.stage === "map") {
		if (action.type === "match" && Number.isInteger(action.column) && action.column >= -1 && action.column < state.csv.headers.length && props.fields.some((f) => f.key === action.field)) {
			return { state: { ...state, mapping: { ...state.mapping, [action.field]: action.column } } }
		}
		if (action.type === "submit" && !props.fields.some((f) => f.required && (state.mapping[f.key] ?? -1) < 0)) {
			const { rows, skipped } = importRows(state.csv, props.fields, state.mapping)
			if (rows.length) return { state: { stage: "done", imported: rows.length, skipped: skipped.length }, event: CsvImportEvents.RequestedImport({ rows, skipped: skipped.length }) }
		}
	}
	return { state }
}

const { t } = labels(csvImportLabels)
export interface ImportOptions<M> extends CsvImportProps {
	readonly state: ImportState
	readonly choose: M
	readonly send: (action: ImportAction) => M
}
export const importControls = <M>(h: LabelOwner, props: ImportOptions<M>) => {
	const { state, send } = props
	const locale = props.locale ?? localeRead(h)?.locale
	const nouns = (n: number) => formatCount(n, props.noun, props.nouns, locale)
	const items: Array<{ id: string; label: string; onPress: M }> = []
	const lines: string[] = []
	if (state.stage === "pick") {
		items.push({ id: "choose", label: t(h, "csvImport.dropACsvFile"), onPress: props.choose })
		if (props.sample) items.push({ id: "sample", label: t(h, "csvImport.tryName", { name: props.sample.name }), onPress: send({ type: "sample" }) })
		if (state.error) lines.push(state.error)
	} else if (state.stage === "done") {
		lines.push(t(h, "csvImport.importedNouns", { nouns: nouns(state.imported) }))
		if (state.skipped) lines.push(t(h, "csvImport.formatcountSkipped", { formatCount: countLabel(h, state.skipped, "row", locale) }))
		items.push({ id: "reset", label: t(h, "csvImport.importAnotherFile"), onPress: send({ type: "reset" }) })
	} else {
		const { csv, mapping } = state
		lines.push(state.name)
		for (const field of props.fields) {
			const index = mapping[field.key] ?? -1
			const label = csv.headers[index] ?? t(h, field.required ? "csvImport.requiredPickItsColumn" : "csvImport.donTImport")
			items.push({ id: `column:${field.key}`, label: `${field.label}: ${label} ↻`, onPress: send({ type: "match", field: field.key, column: index + 1 === csv.headers.length ? -1 : index + 1 }) })
		}
		const result = importRows(csv, props.fields, mapping)
		for (const [i, row] of csv.rows.slice(0, Math.max(0, props.preview ?? 5)).entries()) {
			lines.push(`${i + 2}: ${props.fields.map((f) => row[mapping[f.key] ?? -1] ?? "—").join(" · ")}`)
		}
		if (result.skipped.length) lines.push(t(h, "csvImport.formatcountWillBeSkipped", { formatCount: countLabel(h, result.skipped.length, "row", locale), skipSummary: skipSummary(result.skipped) }))
		if (result.rows.length) items.push({ id: "submit", label: t(h, "csvImport.importNouns", { nouns: nouns(result.rows.length) }), onPress: send({ type: "submit" }) })
		items.push({ id: "reset", label: t(h, "csvImport.chooseAnotherFile"), onPress: send({ type: "reset" }) })
	}
	return { lines, items }
}
