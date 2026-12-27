import { type LabelOwner, localeRead } from "./labels.ts"

const filled = new WeakMap<object, { readonly key: string; readonly props: object }>()

/** Apply only missing provider defaults. Keep the same object on a redraw. */
export const withLocale = <P extends { readonly locale?: string | undefined; readonly timeZone?: string | undefined; readonly currency?: string | undefined }>(from: LabelOwner, props: P): P => {
	const shared = localeRead(from)
	if (shared === undefined) return props
	const fill = {
		...(props.locale === undefined ? { locale: shared.locale } : {}),
		...(props.timeZone === undefined && shared.timeZone !== undefined ? { timeZone: shared.timeZone } : {}),
		...(props.currency === undefined && shared.currency !== undefined ? { currency: shared.currency } : {}),
	}
	const key = JSON.stringify(fill)
	if (key === "{}") return props
	const cached = filled.get(props)
	if (cached?.key === key) return cached.props as P
	const out = { ...props, ...fill }
	filled.set(props, { key, props: out })
	return out
}
