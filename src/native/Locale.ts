import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import type { View } from "effect/ui"
import { LocaleProviderProps, localeValue } from "../Locale.core.ts"
import { LocaleKey, LocaleValue } from "../locale/key.ts"
import { ReadingDirectionProvider } from "./Direction.ts"

export { LocaleProviderProps } from "../Locale.core.ts"
export { LocaleKey, LocaleValue, localeSource } from "../locale/key.ts"
export { labels, localeRead, countLabel } from "../locale/labels.ts"
export { withLocale } from "../locale/defaults.ts"
export { directionOf } from "../direction/key.ts"

const LocaleOwner = Native.component({
	name: "Locale",
	props: LocaleProviderProps,
	model: Schema.Struct({}),
	message: Schema.Never,
	shares: { key: LocaleKey, value: ({ props }) => localeValue(props), schema: LocaleValue },
}).make({
	init: () => ({}),
	update: ($) => $.model,
	parts: (p) => localeValue(p.props),
})

export interface LocaleOptions<M, R = never> {
	readonly key?: string | undefined
	readonly props: LocaleProviderProps
	readonly view: (locale: LocaleValue) => View.Content<M, R>
}

/** The nearest provider wins, including inside a LayoutProvider. Set `direction` on your surface
 * from the callback for mirrored layout. This never changes the device's global settings. */
export const LocaleProvider = <M, R = never>(h: Native.H<M>, options: LocaleOptions<M, R>): View.Child<M, R> =>
	LocaleOwner(h, {
		...(options.key === undefined ? {} : { key: options.key }),
		props: options.props,
		view: (locale) => ReadingDirectionProvider(h, { props: { direction: locale.direction }, view: () => options.view(locale) }),
	}) as View.Child<M, R>
