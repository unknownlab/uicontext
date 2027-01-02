import type { Guide, GuideBlock } from "./guides.ts"
import { sourceExamples, sourceHosts, sourceHref } from "./sourceExamples.ts"
import { downloadsMeta, showcaseReleases as releases, workRecordsHref } from "./pages.ts"

export const targets = [
	["android", "Android", "native-android-universal.apk", "Universal APK for Android phones and tablets."],
	["macos", "macOS", "desktop-macos-arm64.dmg", "DMG for Apple Silicon (arm64). Requires Metal."],
	["windows", "Windows", "desktop-windows-x64.zip", "Portable EXE in a ZIP for x64 Windows."],
	["linux", "Linux", "desktop-linux-x64.AppImage", "AppImage for x86-64 Linux. Requires a graphical session."],
	["terminal-mac", "Terminal · macOS", "tui-macos-arm64.zip", "ZIP for Apple Silicon (arm64)."],
	["terminal-win", "Terminal · Windows", "tui-windows-x64.zip", "ZIP for x64 Windows Terminal."],
	["terminal-linux", "Terminal · Linux", "tui-linux-x64.zip", "ZIP for x86-64 Linux with glibc."],
] as const

type Target = typeof targets[number][0]
export interface Release {
	readonly schema: 1
	readonly version: string
	readonly source: string
	readonly assets: Partial<Record<Target, {
		readonly url: string
		readonly bytes: number
		readonly sha256: string
		readonly requirements: string
		readonly signing: string
		readonly verified: boolean
	}>>
}

// Only populate after downloading and hashing the published files. Remove revoked entries here.
export const reviewed: Release | undefined = {
	schema: 1,
	version: "0.1.0",
	source: "eec289e5416471ea1dceefbba506c89ab8303562",
	assets: {
		macos: {
			url: "https://github.com/unknownlab/uicontext/releases/download/showcase-v0.1.0/uicontext-showcase-0.1.0-desktop-macos-arm64.dmg",
			bytes: 19251174,
			sha256: "f59cb2cc8433926977bce66a774f80d893ba6344374557daa52a5e59331c2ab3",
			requirements: "macOS 15 or newer, Apple Silicon and Metal.",
			signing: "Ad hoc only. No Developer ID or Apple notarization. macOS may block this preview.",
			verified: true,
		},
	},
}

/** Use the same exact published asset and tag on the home page and in Downloads. */
export function verifiedDownload(release: Release | undefined, target: Target) {
	if (release?.schema !== 1 || !/^\d+\.\d+\.\d+$/u.test(release.version) || !/^[a-f0-9]{40}$/u.test(release.source)) return
	const asset = release.assets[target]
	const suffix = targets.find(([id]) => id === target)![2]
	const tag = `showcase-v${release.version}`
	if (asset?.verified !== true || asset.url !== `${releases}/download/${tag}/uicontext-showcase-${release.version}-${suffix}` ||
		!/^[a-f0-9]{64}$/u.test(asset.sha256) || !Number.isSafeInteger(asset.bytes) || asset.bytes <= 0 || !asset.signing.trim() || !asset.requirements.trim()) return
	return { ...asset, version: release.version, source: release.source, releaseUrl: `${releases}/tag/${tag}` }
}

export const macDownload = verifiedDownload(reviewed, "macos")

export function downloadsPage(release?: Release): Guide {
	return {
		...downloadsMeta,
		trail: [{ label: "Downloads" }],
		sections: [{ id: "showcase", title: "Try Showcase", blocks: [
			{ words: "Explore Work records in the browser without installing anything. Find a record, edit the draft and retry a failed save. The offline gallery also includes Switch, Checkbox, Button, Rating, Radio Group and Segmented Control." },
			{ links: [{ href: workRecordsHref, label: "Try Work records", primary: true }, { href: "/docs#hosts", label: "Compare hosts" }], pills: true },
		] }, { id: "source-projects", title: "Desktop and terminal source projects", blocks: [
			{ words: "These ZIPs contain editable apps, not Showcase installers. Each includes sample data, build commands and a README. GPUI builds on each target OS. OpenTUI can cross-compile from macOS to Windows and Linux x64." },
			...sourceExamples.map(({ slug, title, keyboard }) => ({
				links: sourceHosts.flatMap((host) => keyboard?.[host] ? [{
					href: sourceHref(slug, host), download: `${slug}-${host}.zip`, label: `${title} · ${host === "desktop" ? "GPUI" : "OpenTUI"} ZIP`,
				}] : []), pills: true as const,
			})),
		] }, ...targets.map(([id, title, , requirements]) => {
			const blocks: GuideBlock[] = [{ words: requirements }]
			const asset = verifiedDownload(release, id)
			if (asset) {
				blocks.push({ words: `${asset.requirements} Signing: ${asset.signing} Source: \`${asset.source}\`. SHA-256: \`${asset.sha256}\`.` },
					{ links: [{ href: asset.url, label: `Download ${title} ${asset.version} (${asset.bytes} bytes)`, primary: true },
						{ href: asset.releaseUrl, label: "View release on GitHub" }], pills: true })
			} else blocks.push({ words: "No verified download available yet." })
			return { id, title, blocks }
		})],
	}
}
export const downloads = downloadsPage(reviewed)
