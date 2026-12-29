import { Carousel } from "../../../src/native/Carousel.ts"
import { themeOf } from "../../../src/native/Theme.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => {
	const theme = themeOf(h)
	return Carousel(h, { label: "Collections", items: ["Coast", "Valley", "Forest"], itemKey: String, current: s.get("slide", "Coast"), onSelect: s.set("slide"),
		slide: (title) => h.view.style({ padding: theme.space.lg, backgroundColor: theme.color.selected }).children(
			h.text.style({ ...theme.type.section, color: theme.color.fg }).children(title)) })
})
