import type { Schema } from "effect"

const sameFields = (a: unknown, b: unknown) => {
	const x = a as Record<string, unknown>
	const y = b as Record<string, unknown>
	const keys = Object.keys(x)
	return keys.length === Object.keys(y).length && keys.every((key) => x[key] === y[key])
}

/**
 * The state a leave mount holds, compared field by field by reference on each render: it is only read
 * on leaving, and comparing a long page's body through the schema costs more than a frame a keystroke.
 */
export const leaveState = <S extends Schema.Struct<Schema.Struct.Fields>>(state: S): S =>
	state.annotate({ toEquivalence: () => sameFields }) as unknown as S
