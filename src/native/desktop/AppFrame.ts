import type * as Native from "@effect/ui-native/Native"
import { frameSectionId, type FrameAccount, type FrameCreate, type FrameLink, type FrameSection } from "../../frame.ts"
import { themeOf } from "../Theme.ts"
import { DesktopAccountMenu } from "./AccountMenu.ts"
import { DesktopAppShell, type DesktopShellOptions } from "./AppShell.ts"
import { DesktopButton } from "./Button.ts"
import { DesktopNav } from "./Nav.ts"
import { DesktopPageHeader } from "./PageHeader.ts"

/** Resolve links through the owner. The frame neither changes routes nor drops pending drafts. */
export const DesktopAppFrame = <M, R = never>(h: Native.H<M>, options: Omit<DesktopShellOptions<M, R>, "navigation" | "header"> & {
	readonly title: string
	readonly label: string
	readonly sections: readonly FrameSection[]
	readonly current: string | null
	readonly open: boolean
	readonly onOpenChange: (open: boolean) => M
	readonly onNavigate: (link: FrameLink) => M
	readonly account?: FrameAccount<M>
	readonly create?: FrameCreate<M>
	readonly actions?: Native.NoTextInput<M, R>
	readonly back?: { readonly label: string; readonly onPress: M }
}) => {
	const { sections, account, create } = options
	const theme = themeOf(h)
	const links = new Map(sections.flatMap((section) => section.items.map((item) => [item.id, item] as const)))
	const content = h.view.style({ flex: 1, minHeight: 0, gap: theme.space.sm, backgroundColor: theme.color.sidebar }).children(
		create && DesktopButton(h, { label: create.label, onPress: create.pressed, tone: "primary" }),
		DesktopNav(h, { props: { label: options.label, current: options.current, sections: sections.map((section, index) => ({
			id: frameSectionId(section, index), title: section.label, items: section.items.map((item) => ({
				id: item.id, label: item.label, link: item.href, count: item.count, badge: item.value, attention: !!item.dot,
			})),
		})) }, onEmit: (event) => {
			const link = event._tag === "RequestedOpen" ? links.get(event.id) : undefined
			return link && options.onNavigate(link)
		} }),
		account && DesktopAccountMenu(h, { props: { person: { id: account.id ?? account.name, name: account.name, email: account.email, kind: "person" },
			meta: account.meta, items: account.items, signOut: account.signOut !== undefined, workspace: account.workspace, workspaces: account.workspaces },
			onEmit: { RequestedSignOut: () => account.signOut, RequestedItem: ({ id }) => account.picked?.(id), RequestedWorkspace: ({ id }) => account.switched?.(id) } }),
	)
	return DesktopAppShell(h, { ...options, header: DesktopPageHeader(h, { title: options.title, actions: options.actions, back: options.back }),
		navigation: { label: options.label, open: options.open, onOpenChange: options.onOpenChange, content } })
}
