import { ButtonGroup, SplitButton } from "../../../src/native/ButtonGroup.ts"
import { rows, screen } from "../demo.ts"

export default screen((h, s) => {
	const zoom = s.get("zoom", 100)
	return ButtonGroup(h, { label: "Zoom", buttons: [
		{ label: "−", accessibilityLabel: "Zoom out", disabled: zoom <= 25, onPress: s.to("zoom", zoom - 25) },
		{ label: `${zoom}%`, accessibilityLabel: `${zoom}%, reset zoom`, onPress: s.to("zoom", 100) },
		{ label: "+", accessibilityLabel: "Zoom in", disabled: zoom >= 200, onPress: s.to("zoom", zoom + 25) },
	] })
}, (h, s) => SplitButton(h, { label: "Export", menuLabel: "Other formats", tone: "accent", onPress: s.to("format", "PDF"),
	entries: ["PNG", "SVG"].map((value) => ({ _tag: "Item", label: value, value })), onSelect: s.set("format"),
}), (h, s) => rows(h, `Selected format: ${s.get("format", "PDF")}`))
