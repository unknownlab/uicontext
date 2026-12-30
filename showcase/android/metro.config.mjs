import { NativeMetro } from "@effect/ui-native/node"
import ExpoMetro from "expo/metro-config"
import { resolve } from "node:path"

const config = ExpoMetro.getDefaultConfig(import.meta.dirname)
config.watchFolders.push(resolve(import.meta.dirname, "../../src"), resolve(import.meta.dirname, "../shared"))
config.resolver.disableHierarchicalLookup = true
config.resolver.nodeModulesPaths = [resolve(import.meta.dirname, "node_modules")]
export default NativeMetro.withEffectUi(config)
