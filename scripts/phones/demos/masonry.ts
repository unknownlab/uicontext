import { Masonry } from "../../../src/native/Masonry.ts"
import { themeOf } from "../../../src/native/Theme.ts"
import { screen } from "../demo.ts"

export default screen((h) => {
	const theme = themeOf(h)
	return Masonry(h, { width: 300, label: "Notes", items: [{ key: "Ideas", ratio: 0.4 }, { key: "Archive", ratio: 0.25 }],
		item: ({ key }) => h.view.style({ flex: 1, padding: theme.space.md, backgroundColor: theme.color.selected }).children(
			h.text.style({ ...theme.type.control, color: theme.color.fg }).children(key)) })
})
