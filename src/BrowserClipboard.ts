import { Effect } from "effect"
import { ClipboardUnavailable, hostClipboard, writeWith, type ClipboardShape } from "./Clipboard.ts"

// The browser's clipboard, for pieces that copy: `Component.provide(browserClipboardLayer)`.

// Native previews use this fallback too. Only a browser has to supply it, and only at the press.
interface TextClipboard {
	writeText(text: string): Promise<void>
	readText(): Promise<string>
}

const clipboard = () => {
	const found = (globalThis as { readonly navigator?: { readonly clipboard?: TextClipboard } }).navigator?.clipboard
	if (found === undefined) throw new Error("No clipboard")
	return found
}

/** The browser's clipboard, which wants a press or key still being handled. */
export const browserClipboard: ClipboardShape = {
	.../* @__PURE__ */ writeWith((text) => clipboard().writeText(text)),
	// the browser asks the person first, or refuses outside a press
	read: () => Effect.tryPromise({
		try: () => clipboard().readText(),
		catch: (cause) => new ClipboardUnavailable({ cause }),
	}),
}

/** The browser's clipboard, unless a component above provides another. */
export const browserClipboardLayer = /* @__PURE__ */ hostClipboard(browserClipboard)
