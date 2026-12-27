import { Schema } from "effect"

// A block and its items each have their own coordinate space. Coordinates can
// be cells or logical grid tracks. Inactive, empty and hidden blocks are not stops.
export type Direction = "left" | "right" | "up" | "down"
export const arrows = ["left", "up", "down", "right"] as const
export type Box = {
	readonly id: string
	readonly x: number
	readonly y: number
	readonly w?: number
	readonly h?: number
	readonly disabled?: boolean
	// Optional links for irregular layouts. Null intentionally ends an axis.
	readonly neighbors?: Partial<Record<Direction, string | null>>
}
export type Item = Box & { readonly control?: boolean }
export type Block = Box & {
	readonly items: readonly Item[]
	readonly initial?: string
	// A standalone button (e.g. a toolbar trigger) doesn't need an extra Enter.
	readonly button?: boolean
}
export const Focus = /* @__PURE__ */ Schema.Struct({
	level: Schema.Literals(["block", "item", "control"]),
	block: Schema.String,
	last: Schema.Record(Schema.String, Schema.String),
})
export type Focus = typeof Focus.Type
export const start = (block: string): Focus => ({ level: "block", block, last: {} })
export const point = (f: Focus, block: string, item?: string, control = false): Focus =>
	item === undefined ? { ...f, block, level: "block" } : { block, level: control ? "control" : "item", last: { ...f.last, [block]: item } }

const enabled = (b: Box) => !b.disabled && (b.w ?? 1) > 0 && (b.h ?? 1) > 0
const available = (b: Block) => enabled(b) && (b.button || b.items.some(enabled))

// Prefer the nearest edge on the requested axis, then the closest centre
// across that axis. Never jump diagonally through a gap or wrap at an edge.
export function neighbor<T extends Box>(boxes: readonly T[], from: T, direction: Direction): T | undefined {
	const link = from.neighbors?.[direction]
	if (link === null) return undefined
	if (link !== undefined) {
		const target = boxes.find((b) => b.id === link && enabled(b))
		if (target) return target
	}
	const vertical = direction === "up" || direction === "down"
	const forward = direction === "down" || direction === "right"
	const rect = (b: Box) => {
		const x = vertical ? b.y : b.x,
			y = vertical ? b.x : b.y
		return { x, y, end: x + ((vertical ? b.h : b.w) ?? 1), bottom: y + ((vertical ? b.w : b.h) ?? 1) }
	}
	const a = rect(from)
	let best: T | undefined,
		gap = Infinity,
		offset = Infinity
	for (const box of boxes) {
		if (!enabled(box) || box.id === from.id) continue
		const b = rect(box)
		const distance = forward ? b.x - a.end : a.x - b.end
		if (distance < 0 || a.bottom <= b.y || b.bottom <= a.y) continue
		const shift = Math.abs(a.y + a.bottom - b.y - b.bottom)
		if (distance < gap || (distance === gap && shift < offset)) {
			best = box
			gap = distance
			offset = shift
		}
	}
	return best
}

// Resolve on every layout change by stable id. A disappeared control must
// never turn into an active editor (or click) on the replacement item.
export function locate(blocks: readonly Block[], saved: Focus) {
	const visible = blocks.filter(available)
	const block = visible.find((b) => b.id === saved.block) ?? visible[0]
	if (!block) return undefined
	const items = block.items.filter(enabled)
	const previous = items.find((i) => i.id === saved.last[block.id])
	const item = previous ?? items.find((i) => i.id === block.initial) ?? items[0]
	const level =
		block.id !== saved.block || !item || block.button ? "block" : saved.level === "control" && !previous?.control ? "item" : saved.level
	const focus: Focus = level === "block" || !item ? point(saved, block.id) : point(saved, block.id, item.id, level === "control")
	return { visible, block, items, item, focus }
}

export type Key = Direction | "return" | "escape" | "next" | "previous"
export type Intent =
	| { readonly kind: "focus"; readonly focus: Focus }
	| { readonly kind: "activate"; readonly block: string; readonly item?: string }
	| { readonly kind: "back" }

// No host shortcuts and no domain actions here. Only Enter can activate.
// A control owns its native editing/scroll keys until it yields focus.
export function navigate(blocks: readonly Block[], saved: Focus, key: Key): Intent | undefined {
	const at = locate(blocks, saved)
	if (!at) return undefined
	const { visible, block, item, items, focus: f } = at
	const change = (focus: Focus): Intent => ({ kind: "focus", focus })
	if (key === "escape") {
		if (f.level === "block") return { kind: "back" }
		return change(point(f, block.id, f.level === "control" ? item?.id : undefined))
	}
	if (f.level === "control") return undefined
	if (key === "return") {
		// Reconcile an out-of-date focus before accepting a new activation.
		if (saved.block !== block.id || f.level !== saved.level || (f.level === "item" && saved.last[block.id] !== item?.id)) return change(f)
		if (block.button) return { kind: "activate", block: block.id }
		if (!item) return undefined
		if (f.level === "block") return change(point(f, block.id, item.id))
		if (item.control) return change(point(f, block.id, item.id, true))
		return { kind: "activate", block: block.id, item: item.id }
	}
	const root = f.level === "block"
	const stops: readonly Box[] = root ? visible : items
	const here = root ? block : item
	if (!here) return undefined
	const next =
		key === "next" || key === "previous"
			? stops[(stops.indexOf(here) + (key === "next" ? 1 : -1) + stops.length) % stops.length]
			: neighbor(stops, here, key)
	if (!next || next === here) return undefined
	return change(root ? point(f, next.id) : point(f, block.id, next.id))
}
