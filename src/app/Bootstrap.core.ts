import { Option } from "effect"
import { AsyncResult } from "effect/reactivity"
import { labels } from "../locale/labels.ts"
import { queryViewLabels } from "../locale/en/queryView.ts"

const { t } = labels(queryViewLabels)
export interface BootstrapOptions<Member extends { readonly id: string }, Route, M, Content> {
	readonly session: AsyncResult.AsyncResult<{ readonly member: Member | null }, unknown>
	/** The router keeps the destination while the sign-in flow owns the screen. */
	readonly requested: Route
	readonly home: Route
	readonly allowed: (member: Member, route: Route) => boolean
	readonly onRetry: M
	readonly signIn: (requested: Route) => Content
	readonly signedIn: (member: Member, route: Route) => Content
	readonly failure?: string | undefined
}

/** A failed session lookup must not expose the previous account's cached screen. */
export const bootstrapState = <Member extends { readonly id: string }, Route, M, Content>(options: BootstrapOptions<Member, Route, M, Content>) => {
	const { session, requested, home } = options
	if (AsyncResult.isFailure(session)) return { kind: "failed" as const, busy: session.waiting, retry: options.onRetry }
	const result = AsyncResult.value(session)
	if (Option.isNone(result)) return { kind: "loading" as const }
	const { member } = result.value
	if (!member) return { kind: "guest" as const, key: "guest", render: () => options.signIn(requested) }
	const route = options.allowed(member, requested) ? requested : home
	return { kind: "member" as const, key: `member:${member.id}`, render: () => options.signedIn(member, route) }
}

export const bootstrapWords = (h: Parameters<typeof t>[0], failure?: string) => ({
	loading: t(h, "queryView.loading"), failed: failure ?? t(h, "queryView.couldnTLoadThis"), retry: t(h, "queryView.tryAgain"),
})
