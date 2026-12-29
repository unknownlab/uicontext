import { FeedbackSurvey } from "../../../src/native/FeedbackSurvey.ts"
import { Button } from "../../../src/native/Button.ts"
import { screen } from "../demo.ts"

export default screen((h, s) => s.get("closed", false) ? Button(h, { label: "Give feedback", onPress: s.to("closed", false) }) : FeedbackSurvey(h, {
	props: { open: true, scale: "satisfied", sent: s.get("sent", false) },
	onEmit: { RequestedSubmit: () => s.to("sent", true), RequestedDismiss: () => s.to("closed", true) },
}))
