import { expect, it } from "vitest"
import { Locator, Scene } from "effect/ui/testing"
import { SignaturePadEvents } from "../../src/SignaturePad.core.ts"
import { inkPoint, SignaturePad } from "../../src/native/SignaturePad.ts"
import { DesktopSignaturePad } from "../../src/native/desktop/SignaturePad.ts"

it("normalizes resized handwriting to the same portable bounds", () => {
	expect(inkPoint(300, 75, 50)).toEqual(inkPoint(600, 150, 100))
	expect(inkPoint(300, -20, 200)).toEqual({ x: 0, y: 200 })
})
for (const [name, pad] of [["native", SignaturePad], ["desktop", DesktopSignaturePad]] as const) {
	it(`${name} emits the normalized stroke only at the end of the gesture`, () => {
		const s = Scene.start(pad, { label: "Signature" })
		const surface = Locator.testId("signature-surface")
		const p = { isPrimary: true, button: 0, offsetX: 10, offsetY: 10 }
		s.fire(surface, "pointerDown", p)
		s.fire(surface, "pointerMove", { ...p, offsetX: 20 })
		s.fire(surface, "pointerUp", p).emitted(SignaturePadEvents.Changed({ mode: "draw", path: "M20 20L40 20", text: "" }))
	})
}
