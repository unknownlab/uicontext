import { Story } from "effect/ui/testing"
import { expect, it } from "vitest"
import { postToast } from "../../src/Toast.core.ts"
import { dismissToast, enqueueToast, holdToast } from "../../src/ToastQueue.ts"
import { TabStrip } from "../../src/native/TabStrip.ts"
import { DesktopAccountMenu } from "../../src/native/desktop/AccountMenu.ts"
import { accountItems } from "../../src/tui/AccountMenu.ts"
import { dialogFocus, dialogItems } from "../../src/tui/Dialog.ts"
import { tabStripItems } from "../../src/tui/TabStrip.ts"
import { toastItems } from "../../src/tui/Toast.ts"

it("does not dismiss a replacement on a delayed expiry, hover leave or stale close", () => {
	const first = postToast(null, { id: "file", title: "Saving", timeout: 500 })
	const second = postToast(first, { id: "file", title: "Saved", timeout: 0 })
	const paused = holdToast(enqueueToast([], first, 10), first, 210, true)
	expect(paused[0]?.remaining).toBe(300)
	const resumed = holdToast(paused, first, 500, false)
	expect(resumed[0]?.deadline).toBe(800)
	expect(dismissToast(resumed, first, 510)).toEqual(resumed)
	const replaced = enqueueToast(resumed, second, 600)
	expect(holdToast(replaced, first, 650, false)).toEqual(replaced)
	expect(dismissToast(replaced, first)).toEqual(replaced)
	expect(replaced[0]?.deadline).toBeNull()
	const list = toastItems(replaced, { onDismiss: (post) => post.n })
	expect(list.items[0]?.activate?.()).toBe(2)
	expect(dismissToast(replaced, second)).toEqual([])
})

it("starts on the non-destructive action and locks both buttons while confirming", () => {
	const dialog = dialogItems({ id: "remove", busy: true, title: "Remove?", onCancel: "stay", confirm: { label: "Remove", onPress: "remove" } })
	expect(dialogFocus(dialog.id).last.remove).toBe("cancel")
	expect(dialog.items.map((item) => item.disabled)).toEqual([true, true])
})

it("validates current tabs before close or reorder and exposes explicit terminal actions", () => {
	const props = { label: "Tabs", tabs: [{ id: "a", label: "A", closable: false }, { id: "b", label: "B", dirty: true }], current: "a" }
	const s = Story.start(TabStrip, props)
	s.send({ _tag: "RequestedClose", id: "a" }).send({ _tag: "RequestedMove", id: "gone", index: 0 })
	expect(s.current.emitted).toEqual([])
	s.send({ _tag: "RequestedMove", id: "a", index: 1 }).emitted({ _tag: "RequestedMove", id: "a", index: 1 })
	expect(tabStripItems(props, (event) => event).items.map((item) => item.id)).toEqual(["tab:a", "down:a", "tab:b"])
})

it("rejects stale workspace IDs on both keyboard hosts", () => {
	const props = { person: { id: "a", name: "Ada", kind: "person" as const }, workspace: { id: "old", name: "Old" }, workspaces: [{ id: "new", name: "New" }], signOut: false }
	const s = Story.start(DesktopAccountMenu, props)
	s.send({ _tag: "RequestedOpenMenu" }).send({ _tag: "PickedMenuEntry", value: "ws:old" })
	expect(s.current.emitted).toEqual([])
	s.send({ _tag: "PickedMenuEntry", value: "ws:new" }).emitted({ _tag: "RequestedWorkspace", id: "new" })
	const list = accountItems({}, props, (event) => event)
	expect(list.items[0]?.disabled).toBe(true)
	expect(list.items[1]?.activate?.()).toEqual({ _tag: "RequestedWorkspace", id: "new" })
})
