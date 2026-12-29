import { Kbd } from "../../../src/native/Kbd.ts"
import { screen } from "../demo.ts"

export default screen((h) => Kbd(h, "mod+shift+p", { mac: true }))
