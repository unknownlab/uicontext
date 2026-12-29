export interface AccordionItemData {
	readonly value: string
	readonly title: string
	readonly meta?: string | undefined
	readonly disabled?: boolean | undefined
}

/** What `open` becomes when `value` is activated. */
export const toggled = (open: ReadonlyArray<string>, value: string, multiple: boolean): ReadonlyArray<string> =>
	open.includes(value) ? open.filter((v) => v !== value) : multiple ? [...open, value] : [value]

export const sections = <M, I extends AccordionItemData>(options: {
	readonly items: readonly I[]
	readonly open: readonly string[]
	readonly multiple?: boolean | undefined
	readonly onOpenChange: (open: readonly string[]) => M
}) => options.items.map((item) => {
	const expanded = options.open.includes(item.value)
	return { item, expanded, label: `${expanded ? "−" : "+"} ${item.title}${item.meta ? ` · ${item.meta}` : ""}`,
		toggle: () => options.onOpenChange(toggled(options.open, item.value, !!options.multiple)) }
})
