import { execFileSync } from "node:child_process"
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const target = process.argv[2]
if (target !== "windows" && target !== "linux") throw new Error("Use build:windows or build:linux")
const windows = target === "windows"
const platform = windows ? "win32" : "linux"
const output = join(import.meta.dirname, "dist", windows ? "windows-x64.exe" : "linux-x64")
const stage = mkdtempSync(join(tmpdir(), "opentui-"))
const bun = (...args) => execFileSync(process.execPath, args, { cwd: stage, stdio: "inherit" })
try {
	for (const name of ["src", "index.ts", "package.json", "bun.lock"]) {
		cpSync(join(import.meta.dirname, name), join(stage, name), { recursive: true })
	}
	bun("install", "--ignore-scripts", "--frozen-lockfile", "--os", platform, "--cpu", "x64")
	bun("build", "--compile", `--target=bun-${target}-x64`, "--no-compile-autoload-dotenv", "--no-compile-autoload-bunfig", "index.ts", "--outfile", output)
	const library = join(stage, "node_modules", "@opentui", `core-${platform}-x64`, windows ? "opentui.dll" : "libopentui.so")
	if (!readFileSync(output).includes(readFileSync(library))) throw new Error(`Missing embedded ${library}`)
} finally {
	rmSync(stage, { recursive: true, force: true })
}
