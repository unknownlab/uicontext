import * as Native from "@effect/ui-native/Native"
import { inFlight, RecordLinksLogic, RecordLinksMessage as Msg, refusal, shownLinks, siteOf, titleOf } from "../../RecordLinks.core.ts"
import { labels } from "../../locale/labels.ts"
import { recordLinksLabels } from "../../locale/en/recordLinks.ts"
import { themeOf } from "../Theme.ts"
import { DesktopButton } from "./Button.ts"
import { editor, focusEditor } from "./Reveal.ts"
import { DesktopField } from "./TextField.ts"

export { RecordLinksEvents, RecordLinksProps } from "../../RecordLinks.core.ts"
const { t } = labels(recordLinksLabels)

/** Edit inline; the scoped ref is bound only while this record's address editor is mounted. */
export const DesktopRecordLinks = Native.component(RecordLinksLogic).make({
	update: {
		ClickedAdd: ($) => $.model.adding ? $.run(focusEditor.make({})) : $.model,
		ClickedEditAgain: ($) => $.model.adding ? $.run(focusEditor.make({})) : $.model,
		SubmittedLink: ($) => $.model.invalid ? $.run(focusEditor.make({})) : $.model,
	},
	view: (h, model) => {
		const props = h.props
		const { type, space, color } = themeOf(h)
		const busy = inFlight(props, model) !== null
		const links = shownLinks(props, model)
		const failure = refusal(props, model)
		const attach = props.can.includes("attach")
		const cancel = Msg.ClickedCancel()
		const submit = Msg.SubmittedLink()
		const onKey = (key: string) => key === "Escape" ? cancel : undefined
		const row = { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: space.sm } as const
		return h.view.prop("role", "group").prop("accessibilityLabel", t(h, "recordLinks.links")).style({ gap: space.sm, minWidth: 0 }).children(
			!links.length && h.text.style({ ...type.body, color: color.muted }).children(t(h, "recordLinks.none")),
			links.map((link) => {
				const title = titleOf(link)
				const site = siteOf(link.url)
				return h.view.key(`link:${link.id}`).style(row).children(
					DesktopButton(h, { label: title, accessibilityLabel: `${title}, ${site}`, testID: `link:${link.id}`, emphasis: "ghost",
						onPress: Msg.PressedLink({ url: link.url }) }).style({ flexShrink: 1 }),
					h.text.style({ ...type.meta, color: color.muted }).children(link.pending ? `… ${site}` : site),
					props.can.includes("detach") && !link.pending && DesktopButton(h, { label: t(h, "recordLinks.remove"), size: "sm", disabled: busy,
						accessibilityLabel: t(h, "recordLinks.removeTitle", { title }), onPress: Msg.ClickedRemove({ link: link.id }) }))
			}),
			failure !== null && h.text.prop("role", "alert").style({ ...type.body, color: color.danger }).children(failure),
			attach && !model.adding && h.view.style(row).children(
				failure !== null && model.sent?._tag === "Attach" && DesktopButton(h, { label: t(h, "recordLinks.editAgain"), onPress: Msg.ClickedEditAgain() }),
				DesktopButton(h, { label: t(h, "recordLinks.add"), onPress: Msg.ClickedAdd(), disabled: busy, testID: `add:${props.id}` })),
			attach && model.adding && h.view.style({ gap: space.sm }).children(
				DesktopField(h, { id: `address:${props.id}`, label: t(h, "recordLinks.address"), placeholder: t(h, "recordLinks.https"),
					value: model.url, invalid: model.invalid, hint: model.invalid ? t(h, "recordLinks.notAnAddress") : undefined,
					onChange: (url) => Msg.ChangedUrl({ url }), onSubmit: submit, onKey }).ref(editor),
				model.invalid && h.text.prop("role", "alert").style({ ...type.meta, color: color.danger }).children(t(h, "recordLinks.notAnAddress")),
				DesktopField(h, { id: `title:${props.id}`, label: t(h, "recordLinks.title"), placeholder: t(h, "recordLinks.title"),
					value: model.title, onChange: (title) => Msg.ChangedTitle({ title }), onSubmit: submit, onKey }),
				h.view.style(row).children(DesktopButton(h, { label: t(h, "recordLinks.attach"), onPress: submit, disabled: busy }),
					DesktopButton(h, { label: t(h, "recordLinks.cancel"), onPress: cancel, emphasis: "ghost" }))))
	},
})
