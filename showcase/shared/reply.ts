import * as Native from "@effect/ui-native/Native"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { answerFor, issues } from "../../examples/terminal/issues.ts"
import { QuickReply } from "../../src/native/desktop/Composer.ts"
import { DesktopTabs } from "../../src/native/desktop/Tabs.ts"
import { themeOf, themeSource } from "../../src/native/Theme.ts"

const threads = issues.slice(0, 3)
const Msg = UiSchema.TaggedEnum({ Switch: { id: Schema.String }, Send: { text: Schema.String } })
export const Reply = Native.component({
	name: "ShowcaseReply", reads: { theme: themeSource }, message: Msg,
	model: Schema.Struct({ id: Schema.String, posts: Schema.Array(Schema.Struct({ id: Schema.String, question: Schema.String, answer: Schema.String })) }),
}).make({
	init: () => ({ id: threads[0]?.id ?? "", posts: [] }),
	update: {
		Switch: ($, { id }) => $.evolve({ id }),
		Send: ($, { text }) => {
			const { id, posts } = $.model
			const answer = answerFor(threads.find((issue) => issue.id === id) ?? null)
			return $.evolve({ posts: [...posts, { id, question: text, answer }] })
		},
	},
	view: (h, m) => {
		const t = themeOf(h)
		const line = (text: string) => h.text.style({ ...t.type.body, color: t.color.fg }).children(text)
		return DesktopTabs(h, { label: "Issues", value: m.id, items: threads.map(({ id, key }) => ({ value: id, label: key, keepMounted: true })), onChange: (id) => Msg.Switch({ id }),
			panel: (id) => h.view.style({ gap: t.space.md }).children(line(threads.find((issue) => issue.id === id)?.title ?? ""),
				...m.posts.filter((post) => post.id === id).map((post) => line(`You: ${post.question}\nScout: ${post.answer}`)),
				QuickReply(h, { key: id, props: { label: "Send", placeholder: "Ask Scout for status" }, onEmit: (e) => e._tag === "RequestedSend" ? Msg.Send({ text: e.text }) : undefined })) })
	},
})
