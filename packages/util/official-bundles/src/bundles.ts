/** The bundle package names the dsh installation selects, offers, installs on demand, or retires. */

/** Installation-owned defaults used when a shipped profile is first opened. */
export interface ProfileTemplate {
  /** Ordered bundle layer list. */
  bundles: readonly string[]
}

/** The shipped profile templates auto-initialized on first use, by name. */
export const PROFILE_TEMPLATES: Record<string, ProfileTemplate> = {
  acp: {
    bundles: ['@byatore/dsh-base', '@byatore/dsh-acp-app'],
  },
  web: {
    bundles: ['@byatore/dsh-base', '@byatore/dsh-web-app'],
  },
  headless: {
    bundles: ['@byatore/dsh-base', '@byatore/dsh-headless'],
  },
  sdk: {
    bundles: ['@byatore/dsh-base', '@byatore/dsh-sdk-app'],
  },
  'sdk-minimal': {
    bundles: ['@byatore/dsh-sdk-minimal'],
  },
}

/**
 * Installation-owned bundle tuples that an earlier release wrote into a shipped profile; app-boot replaces an exact
 * match with the {@link PROFILE_TEMPLATES} entry of the same name and leaves every other list untouched.
 */
export const INSTALLATION_OWNED_PROFILE_TUPLES: Readonly<Record<string, readonly string[]>> = {
  headless: ['@byatore/dsh-base', '@byatore/dsh-web-app', '@byatore/dsh-headless'],
}

/** Bundles an earlier release shipped and the installation no longer carries; app-boot removes them from profiles. */
export const RETIRED_BUNDLES: ReadonlySet<string> = new Set([
  // The Web composition mounts Schedule itself
  // ([upgrade guide](../../../../docs/upgrade-guide/v0.2.0-rc.2/schedule-bundle-retired/guide.md)).
  '@byatore/dsh-experimental-schedule-bundle',
  '@byatore/dsh-experimental-agent-team-profile',
])

/** The bundle list a `dsh plugin` init uses for a name with no shipped template. */
export const DEFAULT_PROFILE_BUNDLES: readonly string[] = ['@byatore/dsh-base']

/**
 * The bundles the dsh installation ships for a person to switch on: each a
 * runtime dependency of the installation that declares `dsh.bundle.patch`,
 * an `icon`, and `./locale/*.json` display metadata, selected by no shipped
 * template, and offered switched off by the plugin manager except persistent
 * terminals, which have no page switch
 * ([rationale](../../../../.agents/notes/implemented/process/2026-09-15-shipped-optional-bundles.md),
 * [admission](../../../../.agents/notes/implemented/architecture/2026-09-21-experimental-capabilities-as-optional-bundles.md)).
 */
export const OPTIONAL_BUNDLES: readonly string[] = [
  '@byatore/dsh-personalized-recommendations',
  '@byatore/dsh-cua-bundle',
  '@byatore/dsh-experimental-session-search',
  '@byatore/dsh-experimental-ralph-bundle',
  '@byatore/dsh-experimental-terminal-bundle',
  '@byatore/dsh-experimental-badge-skill-bundle',
  '@byatore/dsh-experimental-session-titles-bundle',
  '@byatore/dsh-experimental-voice-input-bundle',
  '@byatore/dsh-experimental-cot-translation-bundle',
  '@byatore/dsh-experimental-auto-review',
  '@byatore/dsh-experimental-inspector-profile',
  '@byatore/dsh-experimental-liveshare',
  '@byatore/dsh-experimental-plugin-market-bundle',
  '@byatore/dsh-experimental-tool-worktree',
  '@byatore/dsh-experimental-forge-bundle',
  '@byatore/dsh-deepseek-chat-import',
]

/** Public DSH release members available through the ordinary on-demand bundle installer. */
export const ON_DEMAND_BUNDLES: readonly string[] = [
  '@byatore/dsh-subagent-claude-code',
  '@byatore/dsh-subagent-codex',
]
