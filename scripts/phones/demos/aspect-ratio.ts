import { AspectRatio } from "../../../src/native/AspectRatio.ts"
import { themeOf } from "../../../src/native/Theme.ts"
import { screen } from "../demo.ts"

export default screen(...["16 / 9", "2 / 1"].map((ratio) => {
	const draw: import("../demo.ts").Draw = (h) => {
		const t = themeOf(h)
		return AspectRatio(h, { ratio, shape: "rounded", children: h.view.style({ flex: 1, backgroundColor: t.color.selected, alignItems: "center", justifyContent: "center" }).children(
			h.text.style({ ...t.type.section, color: t.color.fg }).children(ratio),
		) })
	}
	return draw
}))
