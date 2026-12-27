import { Command, Component, Mount, UiSchema } from "effect/ui"
import type { View } from "effect/ui"
import { Html } from "effect/ui/html"
import * as stylex from "@stylexjs/stylex"
import { Effect, Option, Queue, Schema, Stream } from "effect"
import { type Style, sx } from "./Sx.ts"
import { color, corner, motion, stroke } from "./tokens.stylex.ts"
import { direction, inlineKey } from "./Direction.ts"
import { labels, localeSource } from "./Locale.ts"
import { resizableLabels } from "./locale/en/resizable.ts"
import { maxOf, minOf, moveHandle, ResizablePanel, toggle } from "./Resizable.core.ts"

export { moveHandle, ResizablePanel } from "./Resizable.core.ts"

const { t } = labels(resizableLabels)

// Resizable: panels side by side (or stacked) with a handle between each pair: a mail app's list and
// message, an editor and its preview, a chat and its thread. Drag a handle, or focus it and use the
// arrow keys (Shift for bigger steps, Home and End for the limits; keys never fold a panel). Enter or a double-click folds a
// collapsible panel away and brings it back at its last size. Sizes are kept per `storageKey` in this
// browser, so the layout comes back as it was left.
//
//   Resizable(h, { label: "Mail", storageKey: "mail-split", panels: [
//     { id: "list", label: "Messages", defaultSize: 35, min: 20, max: 60, collapsible: true, content: list },
//     { id: "message", label: "Message", defaultSize: 65, min: 30, content: message },
//   ] })
//
// Sizes are percentages of the group. The group owns them: they're what the person chose, not data.

const Sizes = /* @__PURE__ */ Schema.Array(Schema.Number)

const ResizableMessage = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** a drag moved handle `handle` to `at`, a percentage along the group */
	DraggedHandle: { handle: Schema.Number, at: Schema.Number, done: Schema.Boolean },
	PressedKey: { handle: Schema.Number, key: Schema.String, shift: Schema.Boolean },
	DoubleClickedHandle: { handle: Schema.Number },
	RestoredSizes: { sizes: Sizes },
})

export const ResizableEvents = /* @__PURE__ */ UiSchema.TaggedEnum({
	/** The sizes the person settled on, after a drag, a key or a fold: for an app that keeps them on its server. */
	RequestedResize: { sizes: Sizes },
})

const storageKey = (key: string) => `uicontext:resizable:${key}`

// stores the sizes; a browser that refuses storage (private mode, quota) just doesn't remember
const SaveSizes = /* @__PURE__ */ Command.make("Resizable.SaveSizes", { args: { key: Schema.String, sizes: Sizes } }, ({ key, sizes }) =>
	Effect.sync(() => {
		try {
			localStorage.setItem(storageKey(key), JSON.stringify(sizes))
		} catch {
			// nothing to keep them in
		}
	}).pipe(Effect.as(Component.noop)))

const decodeSizes = Schema.decodeUnknownOption(Schema.fromJsonString(Sizes))

/** Reads the sizes kept for `key` once the group is on the page, and drags each handle. */
const RestoreSizes = /* @__PURE__ */ Mount.makeStream("Resizable.RestoreSizes", { args: { key: Schema.String, count: Schema.Number } }, (_node: HTMLElement, args) =>
	Stream.callback<typeof ResizableMessage.Type>((queue) =>
		Effect.sync(() => {
			let stored: string | null = null
			try {
				stored = localStorage.getItem(storageKey(args.key))
			} catch {
				return
			}
			if (stored === null) return
			const sizes = decodeSizes(stored)
			if (Option.isSome(sizes) && sizes.value.length === args.count && Math.abs(sizes.value.reduce((s, n) => s + n, 0) - 100) < 1) {
				Queue.offerUnsafe(queue, ResizableMessage.RestoredSizes({ sizes: sizes.value }))
			}
		})))

const DragHandle = /* @__PURE__ */ Mount.makeStream("Resizable.DragHandle", { args: { handle: Schema.Number, vertical: Schema.Boolean } }, (node: HTMLElement, args) =>
	Stream.callback<typeof ResizableMessage.Type>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				let pointer = -1
				const at = (event: PointerEvent) => {
					const box = node.parentElement?.getBoundingClientRect()
					if (box === undefined) return 0
					if (args.vertical) return ((event.clientY - box.top) / box.height) * 100
					const rtl = getComputedStyle(node).direction === "rtl"
					return ((rtl ? box.right - event.clientX : event.clientX - box.left) / box.width) * 100
				}
				const move = (event: PointerEvent) => {
					if (event.pointerId !== pointer) return
					Queue.offerUnsafe(queue, ResizableMessage.DraggedHandle({ handle: args.handle, at: at(event), done: false }))
				}
				const up = (event: PointerEvent) => {
					if (event.pointerId !== pointer) return
					pointer = -1
					delete node.dataset["dragging"]
					Queue.offerUnsafe(queue, ResizableMessage.DraggedHandle({ handle: args.handle, at: at(event), done: true }))
				}
				const down = (event: PointerEvent) => {
					// one finger at a time, and only the main button
					if (pointer !== -1 || event.button !== 0) return
					event.preventDefault()
					pointer = event.pointerId
					node.setPointerCapture(event.pointerId)
					node.dataset["dragging"] = ""
					// focused for the keys, without a ring: the pointer already shows where it is
					node.focus({ preventScroll: true, focusVisible: false } as FocusOptions)
				}
				node.addEventListener("pointerdown", down)
				node.addEventListener("pointermove", move)
				node.addEventListener("pointerup", up)
				node.addEventListener("pointercancel", up)
				return () => {
					node.removeEventListener("pointerdown", down)
					node.removeEventListener("pointermove", move)
					node.removeEventListener("pointerup", up)
					node.removeEventListener("pointercancel", up)
				}
			}),
			(cleanup) => Effect.sync(cleanup),
		)))

/**
 * The headless group: it keeps the sizes and draws nothing. Apply `root`, then `panel(builder, i)` and
 * `handle(builder, i)` (the handle after panel `i`) to your own markup.
 */
export const ResizableParts = /* @__PURE__ */ Html.component({
	name: "Resizable",
	props: Schema.Struct({
		/** What the group is: "Mail". */
		label: Schema.String,
		panels: Schema.Array(ResizablePanel),
		direction: Schema.optional(Schema.Literals(["horizontal", "vertical"])),
		/** Keeps the sizes in this browser under this key. Without it they reset on reload. */
		storageKey: Schema.optional(Schema.String),
	}),
	model: Schema.Struct({ sizes: Schema.NullOr(Sizes), last: Sizes, dragging: Schema.Number }),
	message: ResizableMessage,
	reads: { locale: localeSource, direction },
	events: ResizableEvents,
}).make({
	init: () => ({ sizes: null, last: [], dragging: -1 }),
	update: {
		DraggedHandle: ($, { handle, at, done }) => {
			const panels = $.props.panels
			const current = $.model.sizes ?? panels.map((p) => p.defaultSize)
			const sizes = moveHandle(panels, current, handle, at)
			// a panel's last open size, for bringing it back after a fold
			const last = sizes.map((s, i) => (s > 0 ? s : $.model.last[i] ?? current[i] ?? 0))
			const next = $.evolve({ sizes, last, dragging: done ? -1 : handle })
			if (!done) return next
			const saved = $.props.storageKey === undefined ? next : next.run(SaveSizes.make({ key: $.props.storageKey, sizes }))
			return saved.emit(ResizableEvents.RequestedResize({ sizes }))
		},
		PressedKey: ($, { handle, key: pressed, shift }) => {
			const key = $.props.direction === "vertical" ? pressed : inlineKey(pressed, $.reads.direction)
			const panels = $.props.panels
			const current = $.model.sizes ?? panels.map((p) => p.defaultSize)
			const before = current.slice(0, handle).reduce((s, n) => s + n, 0)
			const here = before + (current[handle] ?? 0)
			const step = shift ? 10 : 2
			const vertical = $.props.direction === "vertical"
			const back = vertical ? "ArrowUp" : "ArrowLeft"
			const ahead = vertical ? "ArrowDown" : "ArrowRight"
			const sizes =
				key === "Enter"
					? toggle(panels, current, $.model.last.length > 0 ? $.model.last : current, handle)
					: key === back
						? moveHandle(panels, current, handle, here - step, false)
						: key === ahead
							? moveHandle(panels, current, handle, here + step, false)
							: key === "Home"
								? moveHandle(panels, current, handle, before, false)
								: key === "End"
									? moveHandle(panels, current, handle, before + (current[handle] ?? 0) + (current[handle + 1] ?? 0), false)
									: null
			if (sizes === null) return $.model
			const last = sizes.map((s, i) => (s > 0 ? s : $.model.last[i] ?? current[i] ?? 0))
			const next = $.evolve({ sizes, last })
			const saved = $.props.storageKey === undefined ? next : next.run(SaveSizes.make({ key: $.props.storageKey, sizes }))
			return saved.emit(ResizableEvents.RequestedResize({ sizes }))
		},
		DoubleClickedHandle: ($, { handle }) => {
			const panels = $.props.panels
			const current = $.model.sizes ?? panels.map((p) => p.defaultSize)
			const sizes = toggle(panels, current, $.model.last.length > 0 ? $.model.last : current, handle)
			if (sizes === null) return $.model
			const next = $.evolve({ sizes })
			const saved = $.props.storageKey === undefined ? next : next.run(SaveSizes.make({ key: $.props.storageKey, sizes }))
			return saved.emit(ResizableEvents.RequestedResize({ sizes }))
		},
		RestoredSizes: ($, { sizes }) => ($.model.sizes === null ? $.evolve({ sizes, last: sizes }) : $.model),
	},
	parts: (p, model) => {
		const panels = p.props.panels
		const sizes = model.sizes ?? panels.map((panel) => panel.defaultSize)
		const vertical = p.props.direction === "vertical"
		return {
			sizes,
			vertical,
			dragging: model.dragging,
			root: p.part("div", (b) => {
				const root = b.attrs({ role: "group", "aria-label": p.props.label, "data-orientation": vertical ? "vertical" : "horizontal" })
				return p.props.storageKey === undefined ? root : root.onMount(RestoreSizes({ key: p.props.storageKey, count: panels.length }))
			}),
			panel: p.part((b, index: number) =>
				b.attrs({
					id: p.id(`panel-${index}`),
					"data-collapsed": (sizes[index] ?? 0) === 0 ? "" : undefined,
					// a folded panel leaves the tab order and the accessibility tree
					inert: (sizes[index] ?? 0) === 0 ? "" : undefined,
				})),
			handle: p.part("div", (b, index: number) => {
				const panel = panels[index]
				const size = sizes[index] ?? 0
				return b
					.attrs({
						role: "separator",
						tabindex: "0",
						"aria-orientation": vertical ? "horizontal" : "vertical",
						"aria-label": t(p, "resizable.resizeValue", { value: (panel?.label ?? "") }),
						"aria-controls": p.id(`panel-${index}`),
						"aria-valuenow": String(Math.round(size)),
						"aria-valuemin": String(panel?.collapsible === true ? 0 : minOf(panel ?? { id: "", label: "", defaultSize: 0 })),
						"aria-valuemax": String(maxOf(panel ?? { id: "", label: "", defaultSize: 0 })),
						"data-dragging": model.dragging === index ? "" : undefined,
					})
					.on("keydown", ({ key, shift }) =>
						["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Enter"].includes(key) ? ResizableMessage.PressedKey({ handle: index, key, shift }) : undefined, { preventDefault: true })
					.on("dblclick", ResizableMessage.DoubleClickedHandle({ handle: index }))
					.onMount(DragHandle({ handle: index, vertical }))
			}),
		}
	},
})

const styles = stylex.create({
	root: { display: "flex", inlineSize: "100%", blockSize: "100%", minInlineSize: 0, minBlockSize: 0, overflow: "hidden" },
	vertical: { flexDirection: "column" },
	panel: { minInlineSize: 0, minBlockSize: 0, overflow: "auto", overscrollBehavior: "contain", flexShrink: 1, flexGrow: 0 },
	handle: {
		position: "relative",
		flexShrink: 0,
		inlineSize: 1,
		backgroundColor: { default: color.line, ":hover": { default: null, "@media (hover: hover) and (pointer: fine)": color.lineStrong }, ":is([data-dragging])": color.focusRing, ":focus-visible": color.focusRing },
		cursor: "col-resize",
		touchAction: "none",
		userSelect: "none",
		outline: { default: "none", ":focus-visible": "2px solid transparent" }, outlineOffset: `calc(-1 * ${stroke.focusGap})`,
		transitionProperty: "background-color",
		transitionDuration: motion.fast,
		// the line is a hairline; what you grab is wider, and wider still for a finger
		"::after": { content: '""', position: "absolute", insetBlock: 0, insetInline: -8, zIndex: 1 },
		// a grip shows where to hold, brighter while it's held or focused
		"::before": {
			content: '""',
			position: "absolute",
			insetBlockStart: "50%",
			insetInline: 0,
			marginInline: "auto",
			inlineSize: 4,
			blockSize: 24,
			transform: "translateY(-50%)",
			borderRadius: `calc(${corner.tag} - 4px)`,
			backgroundColor: color.lineStrong,
			zIndex: 2,
		},
	},
	handleVertical: {
		inlineSize: "auto",
		blockSize: 1,
		cursor: "row-resize",
		"::after": { content: '""', position: "absolute", insetInline: 0, insetBlock: -8, zIndex: 1 },
		"::before": {
			content: '""',
			position: "absolute",
			insetBlockStart: "50%",
			insetInline: 0,
			marginInline: "auto",
			inlineSize: 24,
			blockSize: 4,
			transform: "translateY(-50%)",
			borderRadius: `calc(${corner.tag} - 4px)`,
			backgroundColor: color.lineStrong,
			zIndex: 2,
		},
	},
	focusRing: { boxShadow: { default: "none", ":focus-visible": `0 0 0 ${stroke.focus} ${color.focusRing}` } },
})

const size = stylex.create({ basis: (percent: string) => ({ flexBasis: percent }) })

export interface ResizableOptions<M> {
	/** Names the group among others in the same view; needed for more than one. */
	readonly key?: string | undefined
	/** What the group is: "Mail". */
	readonly label: string
	readonly panels: ReadonlyArray<ResizablePanel & { readonly content: View.Content<M> }>
	/** Side by side, or stacked; `horizontal` by default. */
	readonly direction?: "horizontal" | "vertical" | undefined
	/** Keeps the sizes in this browser under this key, so the layout comes back after a reload. */
	readonly storageKey?: string | undefined
	/** The sizes the person settled on, for an app that keeps them on its server. */
	readonly onResize?: ((sizes: ReadonlyArray<number>) => M) | undefined
	/** StyleX styles applied after the group's own. */
	readonly style?: Style | undefined
}

export const Resizable = <M>(h: Html.H<M>, options: ResizableOptions<M>) => {
	const vertical = options.direction === "vertical"
	return ResizableParts(h, {
		...(options.key === undefined ? {} : { key: options.key }),
		props: {
			label: options.label,
			panels: options.panels.map(({ content: _, ...panel }) => panel),
			...(options.direction === undefined ? {} : { direction: options.direction }),
			...(options.storageKey === undefined ? {} : { storageKey: options.storageKey }),
		},
		onEmit: { RequestedResize: ({ sizes }) => (options.onResize === undefined ? undefined : options.onResize(sizes)) },
		view: (resizable) =>
			resizable.root(h.div).attrs(sx(styles.root, vertical && styles.vertical, options.style)).children(
				options.panels.flatMap((panel, index) => [
					resizable.panel(h.div.key(panel.id), index).attrs(sx(styles.panel, size.basis(`${resizable.sizes[index] ?? panel.defaultSize}%`))).children(panel.content),
					...(index < options.panels.length - 1
						? [resizable.handle(h.div.key(`handle-${panel.id}`), index).attrs(sx(styles.handle, vertical && styles.handleVertical, styles.focusRing))]
						: []),
				]),
			),
	})
}
