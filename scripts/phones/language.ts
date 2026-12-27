import { LocaleProvider, type LocaleProviderProps } from "../../src/native/Locale.ts"
import { MultiSelect } from "../../src/native/MultiSelect.ts"
import { PhoneInput } from "../../src/native/PhoneInput.ts"
import { themeOf } from "../../src/native/Theme.ts"
import { screen } from "./demo.ts"

// Pass the dictionary into the provider, not to the children: their own labels and country
// names must follow the nearest locale even though the app supplies the field titles.
export const language = (props: LocaleProviderProps) => screen((h, s) => LocaleProvider(h, {
	props, view: ({ locale, direction }) => {
		const t = themeOf(h)
		return h.view.style({ direction, gap: t.space.lg }).children(
			h.text.style({ ...t.type.section, color: t.color.fg }).children(`${locale} · ${direction.toUpperCase()}`),
			MultiSelect(h, { props: { label: props.labels?.["members.members"] ?? "Members", options: ["Ada", "Alan", "Aki"].map((label) => ({ label, value: label })), selected: s.get("team", ["Ada"]) },
				onEmit: { RequestedChange: ({ selected }) => s.to("team", selected) } }),
			PhoneInput(h, { props: { label: props.labels?.["viewport.device.phone"] ?? "Phone", country: "GB", value: s.get("phone", "+447700900123") }, onEmit: { RequestedChange: ({ value }) => s.to("phone", value) } }),
		)
	},
}))
