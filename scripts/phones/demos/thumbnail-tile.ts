import { ThumbnailTile } from "../../../src/native/ThumbnailTile.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => {
	const selected = s.get("selected", false)
	return ThumbnailTile(h, { name: "Quarterly report.pdf", type: "PDF", meta: "2.5 MB", selected, onPress: s.to("selected", !selected) })
})
