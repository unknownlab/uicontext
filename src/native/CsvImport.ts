import type * as Native from "@effect/ui-native/Native"
import { importControls, type ImportOptions } from "../CsvImport.core.ts"
import { Button } from "./Button.ts"
import { themeOf } from "./Theme.ts"

export const csvEditor = (button: typeof Button) => <M>(h: Native.H<M>, props: ImportOptions<M>) => {
	const theme = themeOf(h)
	const { items, lines } = importControls(h, props)
	return h.view.prop("testID", props.id).prop("role", "group").style({ gap: theme.space.sm }).children(
		lines.map((line, i) => h.text.key(`preview:${i}`).style({ ...theme.type.body, color: theme.color.fg }).children(line)),
		items.map((item) => h.view.key(item.id).children(button(h, { label: item.label, onPress: item.onPress, emphasis: item.id === "submit" ? "solid" : "outline" }))))
}
export const CsvImport = csvEditor(Button)
