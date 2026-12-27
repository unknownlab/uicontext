import { Schema } from "effect"
import { directionOf } from "./direction/key.ts"
import type { LocaleValue } from "./locale/key.ts"

export const LocaleProviderProps = /* @__PURE__ */ Schema.Struct({
	/** the BCP 47 tag: "de-DE", "ar-EG" */
	locale: Schema.String,
	/** the reading direction; the language's own by default */
	direction: Schema.optional(Schema.Literals(["ltr", "rtl"])),
	currency: Schema.optional(Schema.String),
	timeZone: Schema.optional(Schema.String),
	/** a translation such as `de`; English where it has no key */
	labels: Schema.optional(Schema.Record(Schema.String, Schema.String)),
})
export type LocaleProviderProps = typeof LocaleProviderProps.Type

export const localeValue = (props: LocaleProviderProps): LocaleValue => ({
	locale: props.locale,
	direction: props.direction ?? directionOf(props.locale),
	...(props.currency === undefined ? {} : { currency: props.currency }),
	...(props.timeZone === undefined ? {} : { timeZone: props.timeZone }),
	labels: props.labels ?? {},
})
