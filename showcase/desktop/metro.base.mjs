import { NativeMetro } from "@effect/ui-native/node"
import { makeMetroConfig } from "@react-native-gpui/core/metro.config.js"
import { resolve } from "node:path"

export function desktopMetro(projectRoot, watchFolders = []) {
	const base = makeMetroConfig({ projectRoot })
	const modules = resolve(projectRoot, "node_modules")
	const platform = resolve(modules, "@react-native-gpui/core/src-gpui/Libraries/Utilities/Platform.desktop.js")
	return NativeMetro.withEffectUi({
		...base,
		watchFolders,
		resolver: {
			...base.resolver,
			disableHierarchicalLookup: true,
			nodeModulesPaths: [modules],
			resolveRequest(ctx, name, target) {
				// Avoid installing React's competing AppRegistry from the RN barrel.
				if (ctx.originModulePath === platform && name === "react-native") {
					return { type: "sourceFile", filePath: resolve(projectRoot, "registry.js") }
				}
				return typeof ctx.fileSystemLookup === "function" ? base.resolver.resolveRequest(ctx, name, target) : ctx.resolveRequest(ctx, name, target)
			},
		},
	}, { platforms: ["desktop"] })
}
