import { QrCode } from "../../../src/native/QrCode.ts"
import { screen } from "../demo.ts"

export default screen((h) => QrCode(h, { value: "https://uicontext.com", label: "UiContext", caption: true }))
