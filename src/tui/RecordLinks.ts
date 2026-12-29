import { inFlight, RecordLinksMessage as Msg, type RecordLinksModel, type RecordLinksProps, refusal, shownLinks, siteOf, titleOf } from "../RecordLinks.core.ts"
import { type LabelOwner, labels } from "../locale/labels.ts"
import { recordLinksLabels } from "../locale/en/recordLinks.ts"
import type { ContactRow } from "./Contact.ts"

export { Contact as RecordLinks } from "./Contact.ts"
export { initialLinks, linkStep, RecordLinksMessage, RecordLinksModel, RecordLinksProps } from "../RecordLinks.core.ts"
const { t } = labels(recordLinksLabels)

/** Put these items in the pane's actionKeys. Run linkStep on its messages; the owner opens URLs and handles writes. */
export const recordLinkItems = <M>(h: LabelOwner, props: RecordLinksProps, model: RecordLinksModel, send: (msg: Msg) => M) => {
	const items: ContactRow<M>[] = []
	const add = (id: string, label: string, message: Msg, disabled = false) =>
		items.push({ id, label, disabled, x: 0, y: items.length, activate: () => send(message) })
	const attach = props.can.includes("attach")
	const busy = inFlight(props, model) !== null
	const failure = refusal(props, model)
	if (attach && model.adding) {
		const onSubmit = busy ? undefined : send(Msg.SubmittedLink())
		items.push({ id: "address", x: 0, y: 0, label: t(h, "recordLinks.address"), control: true, value: model.url,
			onChange: (url: string) => send(Msg.ChangedUrl({ url })), onSubmit, placeholder: t(h, "recordLinks.https"),
			error: model.invalid ? t(h, "recordLinks.notAnAddress") : undefined })
		items.push({ id: "title", x: 0, y: 1, label: t(h, "recordLinks.title"), control: true, value: model.title,
			onChange: (title: string) => send(Msg.ChangedTitle({ title })), onSubmit })
		add("attach", t(h, "recordLinks.attach"), Msg.SubmittedLink(), busy)
		add("cancel", t(h, "recordLinks.cancel"), Msg.ClickedCancel())
		return { label: t(h, "recordLinks.add"), items }
	}
	if (attach) {
		if (failure !== null && model.sent?._tag === "Attach") add("retry", t(h, "recordLinks.editAgain"), Msg.ClickedEditAgain())
		add("add", t(h, "recordLinks.add"), Msg.ClickedAdd(), busy)
	}
	const links = shownLinks(props, model)
	for (const link of links) {
		const title = titleOf(link)
		add(`open:${link.id}`, `${link.pending ? "… " : ""}${title} · ${siteOf(link.url)}`, Msg.PressedLink({ url: link.url }))
		if (props.can.includes("detach") && !link.pending) add(`remove:${link.id}`, t(h, "recordLinks.removeTitle", { title }), Msg.ClickedRemove({ link: link.id }), busy)
	}
	return { label: t(h, "recordLinks.links"), items, preview: failure ?? (links.length ? "" : t(h, "recordLinks.none")) }
}
