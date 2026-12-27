import type { BoxRenderable } from "@opentui/core"
import { Effect, Queue, Stream } from "effect"
import { Mount } from "effect/ui"

/** Measure a pane, not the terminal. The surrounding controls can change height too. */
export const Measure = /* @__PURE__ */ Mount.makeStream("OpenTui.MeasurePane", {}, (node: BoxRenderable) =>
	Stream.callback<{ readonly width: number; readonly height: number }>((queue) =>
		Effect.acquireRelease(
			Effect.sync(() => {
				const report = () => Queue.offerUnsafe(queue, { width: node.width, height: node.height })
				report()
				node.onSizeChange = report
				return report
			}),
			(report) => Effect.sync(() => {
				if (node.onSizeChange === report) node.onSizeChange = undefined
			}),
		),
	),
)
