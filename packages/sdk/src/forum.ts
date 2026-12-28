// Types the forum's services for a plugin: `import type {} from '@pluxum/sdk/forum'` once, and
// `inject: ['forum', 'api', 'ingress']` gives `this.forum`, `this.api` and `this.ingress` their
// types. It is a separate entry because `@pluxum/core` and the built-in plugins declare the same
// names with their full types.
import type { HttpIngress } from './index.ts'
import type { ApiService, ForumService } from './services.ts'

declare module '@pluxum/sdk' {
	interface Services {
		forum: ForumService
		api: ApiService
		ingress: HttpIngress
	}
}

export type * from './services.ts'
