export const splitName = (name: string): readonly [string, string] => {
	const dot = name.lastIndexOf(".")
	const keep = dot > 0 && name.length - dot <= 6 ? Math.max(0, dot - 3) : Math.max(0, name.length - 4)
	return name.length <= 12 ? [name, ""] : [name.slice(0, keep), name.slice(keep)]
}

export const extension = (name: string) => {
	const dot = name.lastIndexOf(".")
	return dot > 0 && name.length - dot <= 6 ? name.slice(dot + 1) : "File"
}
