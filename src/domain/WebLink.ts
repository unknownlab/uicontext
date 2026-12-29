/** Just the parts used by a link label or an address field. Some Fabric runtimes expose
 * a URL constructor whose hostname getter throws; others don't install URL at all. */
interface LinkAddress {
	readonly protocol: string
	readonly hostname: string
	readonly href: string
}

const platformParser = () => {
	try {
		return new URL("https://example.org/").hostname === "example.org"
	} catch {
		return false
	}
}

/** Prefer the platform's URL semantics, including its rejections. Without them accept only
 * unambiguous HTTP(S) addresses with DNS labels. Never reinterpret credentials or escapes as hosts. */
export const linkAddress = (text: string): LinkAddress | null => {
	try {
		const { protocol, hostname, href } = new URL(text)
		if (typeof hostname === "string" && typeof protocol === "string" && typeof href === "string") return { protocol, hostname, href }
	} catch {
		if (platformParser()) return null
	}
	if (/[\s\\]/u.test(text) || Array.from(text).some((char) => char.charCodeAt(0) < 32)) return null
	const match = /^(https?):\/\/([a-z0-9.-]+)(?::([0-9]{1,5}))?([/?#].*)?$/iu.exec(text)
	if (!match) return null
	const [, scheme = "", host = "", port, tail = ""] = match
	const hostname = host.toLowerCase()
	const parts = hostname.split(".")
	if (hostname.length > 253 || parts.some((part) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(part))) return null
	if (!/[a-z]/u.test(parts.at(-1) ?? "") || (port !== undefined && Number(port) > 65535)) return null
	const protocol = `${scheme.toLowerCase()}:`
	const standard = protocol === "https:" ? 443 : 80
	const suffix = port === undefined || Number(port) === standard ? "" : `:${Number(port)}`
	const path = tail.startsWith("/") ? tail : `/${tail}`
	return { protocol, hostname, href: `${protocol}//${hostname}${suffix}${path}` }
}
