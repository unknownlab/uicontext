import { readFileSync } from "node:fs"
import { strToU8, zipSync } from "fflate"
import type { Plugin } from "vite"
import type { RegistryItem } from "../scripts/registry-items.ts"
import { sourceExamples, sourceHosts, sourceHref, type SourceHost } from "./src/sourceExamples.ts"
import desktop from "../showcase/desktop/package.json" with { type: "json" }

const read = (file: string) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8")
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
const targets = sourceExamples.flatMap((app) => sourceHosts.flatMap((host) =>
	app.keyboard?.[host] ? [{ app, host, href: sourceHref(app.slug, host) }] : []))

const scripts = (host: SourceHost) => host === "desktop" ? {
	doctor: "react-native doctor-desktop",
	setup: "react-native init-desktop --skip-install",
	start: "react-native run-desktop --release --renderer fabric",
	build: "react-native run-desktop --release --renderer fabric --no-launch",
	package: "react-native package-desktop",
} : {
	start: "bun index.ts",
	build: "bun build --compile --no-compile-autoload-dotenv --no-compile-autoload-bunfig index.ts --outfile dist/local",
	"build:windows": "bun cross.mjs windows",
	"build:linux": "bun cross.mjs linux",
}

/** Only registry-owned sources and explicit build files. Never zip the working directory. */
export function sourceArchives() {
	const registry = JSON.parse(read("registry.json")) as { items: RegistryItem[] }
	return targets.map(({ app, host, href }) => {
		const name = `${app.slug}-${host}`
		const item = registry.items.find((entry) => entry.name === name)
		const main = `src/templates/${app.dir}/${host}/main.ts`
		if (!item?.files.some(({ path }) => path === main) || item.registryDependencies?.length) throw new Error(`Expected a standalone registry item for ${name}`)
		const files: Record<string, string> = {}
		for (const { path } of item.files) {
			if (path === "LICENSE" || path.startsWith("src/")) files[path] = read(path)
		}
		const dependencies = Object.fromEntries((item.dependencies ?? []).map((spec) => {
			const at = spec.lastIndexOf("@")
			if (at <= 0) throw new Error(`Missing version: ${spec}`)
			return [spec.slice(0, at), spec.slice(at + 1)]
		}))
		const gpui = host === "desktop"
		files["package.json"] = json({
			name: `uicontext-${name}`, version: "0.1.0", private: true, trustedDependencies: [], scripts: scripts(host),
			dependencies: gpui ? { ...desktop.dependencies, "@react-native-gpui/codegen": "0.87.0-alpha.3", ...dependencies } : dependencies,
			devDependencies: gpui ? { ...desktop.devDependencies, "@react-native-gpui/cli": desktop.dependencies["@react-native-gpui/core"] } : undefined,
		})
		files["bun.lock"] = read(`showcase/sources/${host}/bun.lock`).replace(/"name": "[^"]+"/u, `"name": "uicontext-${name}"`)
		files["index.ts"] = `import "./${main}"\n`
		files["README.md"] = read(`showcase/sources/${host}/README.md.tmpl`)
			.replace("{{title}}", () => app.title).replace("{{description}}", () => app.keyboard![host]!)
		files[".gitignore"] = "node_modules/\ndist/\ndesktop/build/\ndesktop/target/\ndesktop/autolink/\n"
		if (gpui) {
			files["app.json"] = json({ name: app.slug.replaceAll("-", ""), displayName: app.title })
			files["desktop/desktop.json"] = json({ renderer: "fabric", icon: "assets/icon.png", bundle: { targets: "all" } })
			files["desktop/metro.config.js"] = read("showcase/sources/desktop/metro.config.js")
			files[".github/workflows/desktop.yml"] = read("showcase/sources/desktop/desktop.yml")
			files["babel.config.js"] = read("showcase/desktop/babel.config.cjs")
			for (const file of ["registry.js", "metro.base.mjs"]) files[file] = read(`showcase/desktop/${file}`)
		} else files["cross.mjs"] = read("showcase/sources/tui/cross.mjs")
		const entries = Object.entries(files).map(([path, text]) => [`${name}/${path}`, strToU8(text)])
		return { href, source: zipSync(Object.fromEntries(entries), { mtime: new Date(2020, 0, 1) }) }
	})
}

export const exampleSources = (): Plugin => ({
	name: "uicontext-example-sources",
	applyToEnvironment: (environment) => environment.name === "client",
	generateBundle() {
		for (const { href, source } of sourceArchives()) this.emitFile({ type: "asset", fileName: href.slice(1), source })
	},
	configureServer(server) {
		server.middlewares.use((request, response, next) => {
			const href = request.url?.split("?")[0]
			if (!targets.some((target) => target.href === href)) return next()
			response.setHeader("Content-Type", "application/zip")
			response.end(sourceArchives().find((archive) => archive.href === href)!.source)
		})
	},
})
