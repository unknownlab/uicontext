import { afterEach, expect, it, vi } from "vitest"
import { askProblem } from "../src/Ask.core.ts"
import { linkHost } from "../src/domain/MessageCard.ts"
import { normalizeUrl, siteOf } from "../src/RecordLinks.core.ts"

afterEach(() => vi.unstubAllGlobals())

it("uses the browser's parser for international names and canonical paths", () => {
	expect(normalizeUrl("https://bücher.example/a/../b")).toBe("https://xn--bcher-kva.example/b")
	expect(normalizeUrl("https://code.example:65536")).toBeNull()
})

it.each(["absent", "partial"])("keeps ordinary HTTP links usable with an %s URL implementation", (kind) => {
	vi.stubGlobal("URL", kind === "absent" ? undefined : class {
		get hostname(): string { throw new Error("Not implemented") }
	})
	expect(normalizeUrl("code.example/PR")).toBe("https://code.example/PR")
	expect(normalizeUrl("HTTPS://Code.Example:443?q=1#pr")).toBe("https://code.example/?q=1#pr")
	expect(normalizeUrl("http://code.example:8080")).toBe("http://code.example:8080/")
	expect(siteOf("https://www.code.example/PR")).toBe("code.example")
	expect(linkHost("https://www.code.example/PR")).toBe("code.example")
	expect(askProblem({ kind: "url" }, "https://code.example/PR")).toBeUndefined()
	expect(askProblem({ kind: "url" }, "code.example/PR")).toBeDefined()
	for (const url of ["file:///bad.example", "javascript:alert(1)", "localhost", "a..b", "https://code.example:65536", "https://user@code.example", "https://bad.example\\x", "https://example.com/\u0000"]) {
		expect(normalizeUrl(url)).toBeNull()
	}
})
