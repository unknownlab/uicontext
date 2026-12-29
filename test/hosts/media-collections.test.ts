import { expect, it } from "vitest"
import { slideWindow } from "../../src/Carousel.core.ts"
import { masonryFrame } from "../../src/Masonry.core.ts"
import { qrMatrix, qrPath } from "../../src/QrCode.core.ts"
import { splitName } from "../../src/ThumbnailTile.core.ts"
import { netPromoterScore, scoresOf } from "../../src/FeedbackSurvey.core.ts"

it("retains the active slide across insertion and clamps the last full page", () => {
	const items = ["new", "one", "two", "three"]
	expect(slideWindow(items, String, "two", 1)).toMatchObject({ start: 2, previous: "one", next: "three" })
	expect(slideWindow(items, String, "three", 2).visible).toEqual(["two", "three"])
	expect(slideWindow([], String, null, 2).pages).toEqual([])
})
it("stacks and reflows in the same source order, preserving each extra caption height", () => {
	const items = [{ key: "a", ratio: 1, extra: 20 }, { key: "b", ratio: 0.5 }, { key: "c", ratio: 1 }]
	expect(masonryFrame(items, 200).frames.map((p) => p.top)).toEqual([0, 232, 344])
	const wide = masonryFrame(items, 492)
	expect(wide.frames[2]).toMatchObject({ start: 252, top: 132, width: 240 })
	expect(wide.height).toBe(372)
})
it("keeps the file suffix and a quiet zone for machine reading", () => {
	const name = "presentation-final.pdf"
	const parts = splitName(name)
	expect(parts.join("")).toBe(name)
	expect(parts[1]).toMatch(/\.pdf$/u)
	const matrix = qrMatrix("UiContext")
	expect(matrix && qrPath(matrix, 4)).toMatch(/^M4[ ,]4/u)
})
it("keeps satisfaction and recommendation scales distinct", () => {
	expect(scoresOf("satisfied")).toEqual([1, 2, 3, 4, 5])
	expect(scoresOf("recommend")).toHaveLength(11)
	expect(netPromoterScore([10, 9, 8, 3])).toBe(25)
})
