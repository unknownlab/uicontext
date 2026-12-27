import { SwatchPicker } from "../../../src/native/SwatchPicker.ts"
import { screen } from "../demo.ts"

const swatches = [{ name: "Slate", value: "#5b6b7a" }, { name: "Clay", value: "#c77958" }, { name: "Chalk", value: "#f6efe0" }, { name: "Moss", value: "#60985c" }]
export default screen((h, s) => SwatchPicker(h, { label: "Finish", swatches, none: "No finish", value: s.get<string | null>("color", "#c77958"), onChange: s.set("color") }))
