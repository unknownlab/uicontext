import type * as Native from "@effect/ui-native/Native"
import { eventOf } from "../../Menu.core.ts"
import { commandMenuLabels } from "../../locale/en/commandMenu.ts"
import { labels } from "../../locale/labels.ts"
import { themeOf } from "../Theme.ts"
import type { ContextMenuOptions } from "../ContextMenu.ts"
import { MenuPanel } from "./MenuPanel.ts"

export { contextMenuClosed, ContextMenuState } from "../../Menu.core.ts"
const { t } = labels(commandMenuLabels)

/** Secondary click, or Control-click where a mouse has one button. A host shortcut can
 * open the same panel by setting the target from its selection. */
export const DesktopContextMenu = <M, R = never>(h: Native.H<M>, options: ContextMenuOptions<M, R>) => {
	const { state, onStateChange } = options
	const theme = themeOf(h)
	const open = !options.disabled && state.open
	return h.view.key(options.key ?? "context-menu").style(options.fill ? { flex: 1 } : {}).children(
		options.view((element, id) => {
			if (options.disabled) return element
			const target = id ?? null
			const area = element.on("pointerDown", ({ button, ctrlKey }: Native.PointerPayload) => button === 2 || (button === 0 && ctrlKey)
				? onStateChange({ open: true, target, submenu: null }) : undefined)
			return open && state.target === target ? area.style({ backgroundColor: theme.color.selected }) : area
		}),
		open && MenuPanel(h, { key: state.target ?? "context", props: { entries: options.entries, label: options.title ?? t(h, "commandMenu.commands"), submenu: state.submenu },
			onEmit: {
				Close: () => onStateChange({ ...state, open: false, submenu: null }),
				Submenu: ({ value }) => onStateChange({ ...state, submenu: value }),
				Pick: ({ value }) => {
					const event = eventOf(options.entries, value, undefined)
					return event && options.onSelect(event, state.target)
				},
				Change: () => undefined, Traverse: () => undefined,
			},
		}),
	)
}
