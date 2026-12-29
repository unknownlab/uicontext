import type * as Native from "@effect/ui-native/Native"
import { themed, themeOf } from "./Theme.ts"

// A few numbers about one thing, as small tiles that wrap: a customer's plan, seats and lifetime
// value; an agent's runs and cost. Each tile reads as one "label: value" to a screen reader.
//
//   FactGrid(h, { label: "Account", facts: [{ label: "Plan", value: "Business" }, { label: "Seats", value: "48 of 50", tone: "warning" }] })

export interface Fact<Value = string> {
	/** Stable across reordering; supply one when labels repeat. */
	readonly id?: string | undefined
	readonly label: string
	/** The value as people read it: "$48,200", "48 of 50", "2 hours ago". */
	readonly value: Value
	/** A quieter line under the value: "+12% this month", "Renews 1 March". */
	readonly hint?: string | undefined
	/** Colors the value: `success`, `warning` or `danger`. */
	readonly tone?: "success" | "warning" | "danger" | undefined
}

export interface FactGridOptions<Value = string> {
	/** What the facts are about: "Account", "This agent". */
	readonly label?: string | undefined
	/** The tiles, in order. */
	readonly facts: ReadonlyArray<Fact<Value>>
	/** The most tiles in a row; 2 by default on a phone. */
	readonly columns?: number | undefined
	/** `tiles` (the default) on a bordered surface, or `plain` with no border, for inside a card. */
	readonly variant?: "tiles" | "plain" | undefined
	/** A larger value, for the facts at the top of a screen. */
	readonly size?: "md" | "lg" | undefined
}

const styles = themed((t) => ({
	grid: { flexDirection: "row", flexWrap: "wrap", gap: t.space.sm },
	plainGrid: { gap: t.space.lg },
	tile: {
		flexGrow: 1,
		gap: t.space.xxs,
		minWidth: 0,
		paddingVertical: t.space.sm,
		paddingHorizontal: t.space.md,
		borderWidth: t.stroke.hairline,
		borderColor: t.color.line,
		borderRadius: t.corner.control,
		backgroundColor: t.color.panel,
	},
	plain: { paddingVertical: 0, paddingHorizontal: 0, borderWidth: 0, backgroundColor: "transparent" },
	label: { ...t.type.meta, color: t.color.muted },
	value: { ...t.type.body, fontWeight: t.weight.semibold, color: t.color.fg, fontVariant: ["tabular-nums"] },
	large: { fontSize: t.font.lg },
	hint: { ...t.type.meta, color: t.color.muted },
} as const))

/** Label and value tiles in rows that wrap. */
export const FactGrid = <M>(h: Native.H<M>, options: FactGridOptions) => factGrid(h, options)

/** Measured desktop tracks can also hold a badge, link or other native view. */
export const factGrid = <M, R = never>(h: Native.H<M>, options: FactGridOptions<string | Native.NoTextInput<M, R>>, track?: number) => {
	const theme = themeOf(h)
	const s = styles(theme)
	const plain = options.variant === "plain"
	const columns = Math.max(1, Math.floor(options.columns ?? 2) || 1)
	// each tile takes its share of the row less the gaps, so `columns` fit and a short last row grows
	const basis = `${Math.max(0, Math.floor(100 / columns) - (columns > 1 ? 4 : 0))}%` as const
	const tones = { success: theme.color.success, warning: theme.color.warning, danger: theme.color.danger }
	return h.view
		.style({ ...s.grid, ...(plain ? s.plainGrid : {}) })
		.prop("role", "list")
		.prop("accessibilityLabel", options.label)
		.children(
			options.facts.map((fact) => {
				const name = typeof fact.value === "string" ? `${fact.label}: ${fact.value}${fact.hint === undefined ? "" : `, ${fact.hint}`}` : undefined
				return h.view
					.key(fact.id ?? fact.label)
					.style({ ...s.tile, ...(plain ? s.plain : {}), ...(track === undefined ? { flexBasis: basis } : { width: track, flexGrow: 0 }) })
					.prop("role", "listitem").prop("accessible", name === undefined ? undefined : true)
					.prop("accessibilityLabel", name)
					.children(
						h.text.style(s.label).prop("numberOfLines", 1).children(fact.label),
						typeof fact.value === "string" ? h.text
							.style({ ...s.value, ...(options.size === "lg" ? s.large : {}), ...(fact.tone === undefined ? {} : { color: tones[fact.tone] }) })
							.prop("numberOfLines", 1)
							.children(fact.value) : fact.value,
						fact.hint === undefined ? null : h.text.style(s.hint).prop("numberOfLines", 1).children(fact.hint),
					)
			}),
		)
}
