/** Stable ids keep the cursor on the same action when a filter, outcome or stream changes. */
export interface WorkspaceRow<M> {
	readonly id: string
	readonly label: string
	readonly press?: () => M
	readonly disabled?: boolean
	readonly input?: { value: string; change: (text: string) => M; submit?: () => M; error?: string | undefined }
}
