import { Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { type RejectionCopy, rejectionTag } from "./domain/Rejection.ts"
import { type LabelOwner, labels } from "./locale/labels.ts"
import { queryViewLabels } from "./locale/en/queryView.ts"

const { t } = labels(queryViewLabels)
export interface QueryActions<M> {
	readonly copy?: Readonly<Record<string, string | RejectionCopy>> | undefined
	readonly retry?: M | undefined
	readonly recover?: Readonly<Record<string, M>> | undefined
}

/** A permanent rejection can offer a different way out. Never dispatch a prototype property. */
export const queryRecovery = <M>(error: Option.Option<unknown>, options: QueryActions<M>) => {
	const tag = rejectionTag(Option.getOrUndefined(error))
	const found = tag !== undefined && options.copy !== undefined && Object.hasOwn(options.copy, tag) ? options.copy[tag] : undefined
	const copy = typeof found === "string" ? { sentence: found } : found
	const press = tag !== undefined && options.recover !== undefined && Object.hasOwn(options.recover, tag) ? options.recover[tag] : options.retry
	return { copy, press }
}

/** Retain the last successful page while its refresh fails. An initial failure has no page. */
export const queryState = <A, E, M>(result: AsyncResult.AsyncResult<A, E>, options: QueryActions<M>) => {
	const value = AsyncResult.value(result)
	const error = AsyncResult.error(result)
	const recovery = AsyncResult.isFailure(result) ? queryRecovery(error, options) : undefined
	const copy = recovery?.copy
	return { value, error, waiting: result.waiting, failed: recovery !== undefined, press: recovery?.press,
		words: (h: LabelOwner) => ({ title: copy?.sentence ?? t(h, "queryView.couldnTLoadThis"), hint: copy?.nextStep ?? t(h, "queryView.checkYourConnectionThen"),
			action: copy?.action ?? t(h, "queryView.tryAgain"), loading: t(h, "queryView.loading") }) }
}
