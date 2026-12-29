import { SignaturePad } from "../../../src/native/SignaturePad.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => SignaturePad(h, { key: "sign", props: { label: "Signature", name: "Alex Lee", hint: "Draw or type your full name." },
	onEmit: { Changed: ({ path, text }) => s.to("signed", !!(path || text)) } }))
