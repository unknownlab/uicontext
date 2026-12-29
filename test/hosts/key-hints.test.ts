import * as Native from "@effect/ui-native/Native"
import { Effect, Schema } from "effect"
import { Locator, TestHost } from "effect/ui/testing"
import { expect, it } from "vitest"
import { DesktopKbd } from "../../src/native/desktop/Kbd.ts"
import { DesktopKeyHints } from "../../src/native/desktop/KeyHints.ts"
import { Kbd, type KbdOptions } from "../../src/native/Kbd.ts"
import { KeyHints, type KeyHintsOptions } from "../../src/native/KeyHints.ts"
import type { KbdOptions as WebKbd } from "../../src/Kbd.ts"
import type { KeyHintsOptions as WebHints } from "../../src/KeyHints.ts"
import { type Accepts, parity, role, run } from "./native.ts"

parity<Accepts<KbdOptions, Omit<WebKbd, "style">>>(true)
parity<Accepts<KeyHintsOptions, Omit<WebHints, "style">>>(true)

it("distinguishes alternatives from chords and leaves the touch strip hidden until requested", () => run(Effect.gen(function* () {
	const hints = [{ keys: ["up", "down"], label: "Move" }, { keys: "mod+enter", label: "Open" }]
	const Panel = Native.component({ name: "Hints", model: Schema.Struct({}), message: Schema.Never }).make({
		init: () => ({}), update: ($) => $.model,
		view: (h) => h.view.children(
			Kbd(h, ["mod", "shift", "p"], { mac: true }), DesktopKbd(h, "mod++", { mac: false }),
			KeyHints(h, { hints, label: "Touch" }), KeyHints(h, { hints, touch: true, mac: true }),
			DesktopKeyHints(h, { hints, label: "Desktop", mac: false }),
		),
	})
	const root = yield* TestHost.mount(Panel, {})
	yield* TestHost.settle
	const names = root.all(Locator.make("names", (node) => Locator.elements(node))).map((node) => node.props?.accessibilityLabel)
	expect(root.all(role("list"))).toHaveLength(2)
	expect(names).not.toContain("Touch")
	expect(names).toEqual(expect.arrayContaining(["Keyboard shortcuts", "Desktop", "Command Shift P", "Control Plus", "Up arrow or Down arrow: Move", "Command Return: Open", "Control Enter: Open"]))
})))
