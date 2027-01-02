import { resolve } from "node:path"
import { desktopMetro } from "./metro.base.mjs"

const root = import.meta.dirname
export default desktopMetro(root, [resolve(root, "../../src"), resolve(root, "../shared"), resolve(root, "../../examples/terminal")])
