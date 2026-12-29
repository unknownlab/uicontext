import { ImageCrop } from "../../../src/native/ImageCrop.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => ImageCrop(h, { label: "Cover", src: "/atlas.jpg", natural: { width: 1200, height: 800 },
	frameWidth: 240, value: s.get("crop", null), onCrop: (area) => s.to("crop", area) }))
