/** Hosts without Intl.DisplayNames (notably Hermes) still offer the ISO code. */
const names = new Map<string, Intl.DisplayNames>()
export const countryName = (code: string, locale?: string): string => {
	if (typeof Intl.DisplayNames !== "function" || !/^[a-z]{2}$/iu.test(code)) return code
	const key = locale ?? ""
	let display = names.get(key)
	if (display === undefined) {
		display = new Intl.DisplayNames(locale === undefined ? undefined : [locale], { type: "region" })
		names.set(key, display)
	}
	return display.of(code) ?? code
}

export const flagOf = (code: string): string =>
	/^[a-z]{2}$/iu.test(code) ? String.fromCodePoint(...[...code.toUpperCase()].map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65)) : ""
