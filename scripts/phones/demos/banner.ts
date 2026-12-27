import { Banner } from "../../../src/native/Banner.ts"
import { Button } from "../../../src/native/Button.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => s.get("hidden", false) ? Button(h, { label: "Show banner", onPress: s.to("hidden", false) }) : Banner(h, {
	title: "Storage is almost full", body: "Free up space to keep uploading files.", tone: "warning", inset: true, onDismiss: s.to("hidden", true),
}))
