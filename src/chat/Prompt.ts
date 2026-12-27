import type { PromptSuggestion } from "../domain/Chat.ts"

/** The prompt a suggestion sends: its own, or its title and detail as one sentence. */
export const promptOf = (suggestion: PromptSuggestion) =>
	suggestion.prompt ?? (suggestion.detail === undefined ? suggestion.title : `${suggestion.title} ${suggestion.detail}`)
