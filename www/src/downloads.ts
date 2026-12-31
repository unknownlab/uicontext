import type { Guide, GuideBlock } from "./guides.ts"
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
const reviewed: Release | undefined = undefined
export function downloadsPage(release?: Release): Guide {
	const valid = release?.schema === 1 && /^\d+\.\d+\.\d+$/u.test(release.version) && /^[a-f0-9]{40}$/u.test(release.source)
	return {
		...downloadsMeta,
		trail: [{ label: "Downloads" }],
		sections: [{ id: "showcase", title: "Try Showcase", blocks: [
			{ words: "Explore Work records in the browser without installing anything. Find a record, edit the draft and retry a failed save. The offline gallery also includes Switch, Checkbox, Button, Rating, Radio Group and Segmented Control." },
			{ links: [{ href: workRecordsHref, label: "Try Work records", primary: true }, { href: "/docs#hosts", label: "Compare hosts" }], pills: true },
		] }, ...targets.map(([id, title, suffix, requirements]) => {
			const blocks: GuideBlock[] = [{ words: requirements }]
			const asset = release?.assets[id]
			const tag = `showcase-v${release?.version}`
			if (valid && asset?.verified === true && asset.url === `${releases}/download/${tag}/uicontext-showcase-${release.version}-${suffix}` &&
				/^[a-f0-9]{64}$/u.test(asset.sha256) && Number.isSafeInteger(asset.bytes) && asset.bytes > 0 && asset.signing.trim() && asset.requirements.trim()) {
				blocks.push({ words: `${asset.requirements} Signing: ${asset.signing}. Source: \`${release.source}\`. SHA-256: \`${asset.sha256}\`.` },
					{ links: [{ href: asset.url, label: `Download ${title} ${release.version} (${asset.bytes} bytes)`, primary: true },
						{ href: `${releases}/tag/${tag}`, label: "Release notes" }], pills: true })
			} else blocks.push({ words: "No verified download available yet." })
			return { id, title, blocks }
		})],
	}
}
export const downloads = downloadsPage(reviewed)
