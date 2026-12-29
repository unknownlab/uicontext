import { expect, it } from "vitest"
import { avatarPick, avatarTransfer } from "../../src/upload/AvatarUpload.core.ts"
import { cropKey, currentArea } from "../../src/upload/ImageCrop.core.ts"

const image = { width: 1200, height: 800, src: "local:new" }
const props = { name: "Alex", label: "Avatar", src: "local:old" }
it("clamps the square avatar frame, even when the owner asks for another aspect", () => {
	const crop = { src: image.src, shape: "circle" as const, label: "Crop", value: null, aspect: 2, maxZoom: 1.1 }
	expect(currentArea(image, crop)).toEqual({ x: 200, y: 0, width: 800, height: 800 })
	const zoom = cropKey(image, crop, "+", true)
	expect(zoom?.width).toBeCloseTo(800 / 1.1)
	// Moving the image left exposes pixels farther right in the original.
	if (!zoom) throw new Error("Expected zoomed bounds")
	expect(cropKey(image, { ...crop, value: zoom }, "ArrowLeft")?.x).toBeCloseTo(zoom.x + 0.02 * zoom.width)
	expect(cropKey(image, { ...crop, disabled: true }, "+")).toBeNull()
})
it("sends oriented pixel bounds to the owner without replacing the accepted avatar", () => {
	const file = { name: "photo.png", type: "image/png", size: 800 }
	const draft = avatarPick({}, props, file, image)?.editing
	if (!draft) throw new Error("Expected a crop draft")
	expect(avatarTransfer({ ...props, output: 256 }, draft)).toEqual({ src: image.src, area: { x: 200, y: 0, width: 800, height: 800 }, output: 256 })
	expect(avatarTransfer({ ...props, outcome: { _tag: "Pending", request: "save" } }, draft)).toBeNull()
	expect(avatarPick({}, props, { ...file, type: "text/plain", name: "notes.txt" }, image)?.error).toBeTruthy()
	expect(avatarPick({}, { ...props, disabledReason: "Denied" }, file, image)).toBeNull()
	expect(props.src).toBe("local:old")
})
