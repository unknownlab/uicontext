import { Button } from "../../../src/native/Button.ts"
import { InlineNotice } from "../../../src/native/InlineNotice.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => s.get("saved", false) ? InlineNotice(h, { text: "Saved", tone: "success" }) : InlineNotice(h, {
	text: "Could not save your draft", tone: "danger", action: Button(h, { label: "Retry", size: "sm", onPress: s.to("saved", true) }),
}))
