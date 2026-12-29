import type { Glyph } from "./domain/Glyph.ts"

/** A record and its independent commands. Keep IDs rather than positions across live updates. */
export interface RecordActionRow<M, Kind extends string = "open" | "discard" | "restore" | "delete" | "mark"> {
	readonly id: string
	readonly name: string
	readonly glyph?: Glyph | undefined
	readonly detail: string
	readonly urgent?: boolean
	readonly actions: readonly {
		readonly kind: Kind
		readonly label: string
		readonly name: string
		readonly activate: () => M
	}[]
}
