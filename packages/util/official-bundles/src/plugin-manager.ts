/** The package names the plugin manager protects, hides, orders, or marks experimental. */

/**
 * Plugin packages the plugin manager refuses to disable or remove, because management itself needs them; a bundle that
 * contains one is read-only as well. Removing a name drops only this `management-required` refusal; the manager's own
 * entry, installation-carried bundles, and unaddressable rows stay protected by their own rules.
 */
export const PROTECTED_PLUGINS: ReadonlySet<string> = new Set([
  '@byatore/dsh-plugin-manager', '@deepseek-ai/cordis-plugin-loader',
  '@deepseek-ai/cordis-plugin-include', '@byatore/dsh-api-gateway',
  '@byatore/dsh-host-webserver', '@byatore/dsh-client-modules',
  '@byatore/dsh-client-ui-settings-plugin-inventory', '@byatore/dsh-client-ui-plugin-manager',
  '@byatore/dsh-host-plugin-inventory', '@byatore/dsh-typert-registry',
  '@byatore/dsh-api-remotes', '@byatore/dsh-api-remote-access',
  '@deepseek-ai/cordis-plugin-timer', '@byatore/dsh-client-connection',
  '@byatore/dsh-host-frontend-static', '@byatore/dsh-tools',
  '@byatore/dsh-hmr',
])

/**
 * Built-in profile bundles, persistent terminals, and the standalone worktree tool, which have no plugin manager page.
 * Their Host availability and activation stay intact.
 */
export const HIDDEN_BUNDLES: ReadonlySet<string> = new Set([
  '@byatore/dsh-base',
  '@byatore/dsh-web-app',
  '@byatore/dsh-headless',
  '@byatore/dsh-sdk-app',
  '@byatore/dsh-acp-app',
  '@byatore/dsh-sdk-minimal',
  '@byatore/dsh-experimental-terminal-bundle',
  '@byatore/dsh-experimental-tool-worktree',
])

/**
 * The optional bundles the plugin manager's main and More lists rank first, in this order. {@link MORE_BUNDLES}, not
 * this list, decides whether a bundle appears on the main list.
 */
export const EXTENSION_BUNDLES: readonly string[] = [
  '@byatore/dsh-experimental-voice-input-bundle',
  '@byatore/dsh-experimental-plugin-market-bundle',
  '@byatore/dsh-experimental-auto-review',
]

/**
 * The optional bundles the plugin manager's main list leaves out until the profile enables them; its More list,
 * which includes every eligible bundle, ranks them last in this order.
 */
export const MORE_BUNDLES: readonly string[] = [
  '@byatore/dsh-personalized-recommendations',
  '@byatore/dsh-experimental-inspector-profile',
  '@byatore/dsh-cua-bundle',
  '@byatore/dsh-experimental-cot-translation-bundle',
  '@byatore/dsh-experimental-session-search',
  '@byatore/dsh-experimental-session-titles-bundle',
  '@byatore/dsh-experimental-badge-skill-bundle',
  '@byatore/dsh-experimental-ralph-bundle',
  '@byatore/dsh-deepseek-chat-import',
  '@byatore/dsh-subagent-codex',
  '@byatore/dsh-subagent-claude-code',
]

/** Official bundles the plugin manager marks with the Experimental badge. */
export const EXPERIMENTAL_BUNDLES: ReadonlySet<string> = new Set([
  '@byatore/dsh-personalized-recommendations',
  '@byatore/dsh-cua-bundle',
  '@byatore/dsh-experimental-voice-input-bundle',
  '@byatore/dsh-experimental-auto-review',
  '@byatore/dsh-experimental-inspector-profile',
  '@byatore/dsh-experimental-forge-bundle',
  '@byatore/dsh-experimental-tool-worktree',
  '@byatore/dsh-experimental-cot-translation-bundle',
  '@byatore/dsh-experimental-session-search',
  '@byatore/dsh-experimental-session-titles-bundle',
  '@byatore/dsh-experimental-badge-skill-bundle',
  '@byatore/dsh-experimental-ralph-bundle',
  '@byatore/dsh-experimental-plugin-market-bundle',
  '@byatore/dsh-experimental-liveshare',
  '@byatore/dsh-deepseek-chat-import',
])
