import type * as Native from "@effect/ui-native/Native"
import type { RecordActionRow } from "../../RecordActionRow.ts"
import { GlyphView } from "../Glyph.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"

/** Keep the row's destructive command a separate tab stop, not part of the title target. */
export const recoveryList = <M>(h: Native.H<M>, label: string, rows: readonly RecordActionRow<M>[]) => {
	const { color, type, space, stroke } = themeOf(h)
	return h.view.prop("role", "list").prop("accessibilityLabel", label).style({ minWidth: 0 }).children(
		rows.map((row) => {
			const open = row.actions.find((action) => action.kind === "open")
			return h.view.key(row.id).prop("role", "listitem").style({ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: space.sm,
				paddingVertical: space.sm, borderBottomWidth: stroke.hairline, borderColor: color.line }).children(
				row.glyph !== undefined && GlyphView(h, row.glyph, 14),
				h.view.style({ flexGrow: 1, flexShrink: 1, flexBasis: 160, minWidth: 0, alignItems: "flex-start" }).children(
					open ? DesktopButton(h, { label: row.name, accessibilityLabel: open.name, emphasis: "ghost", onPress: open.activate(), testID: `open:${row.id}` })
						: h.text.style({ ...type.control, color: color.fg }).children(row.name),
					!!row.detail && h.text.prop("numberOfLines", 2).style({ ...type.meta, color: row.urgent ? color.danger : color.muted }).children(row.detail)),
				row.actions.filter((action) => action.kind !== "open").map(({ kind, label, name, activate }) => DesktopButton(h, {
					label, accessibilityLabel: name.includes(label) ? name : `${label}: ${row.name}`, size: "sm", emphasis: kind === "restore" ? "outline" : "ghost",
					tone: kind === "restore" ? "neutral" : "danger", onPress: activate(), testID: `${kind}:${row.id}`,
				}).key(kind)),
			)
		}),
	)
}
