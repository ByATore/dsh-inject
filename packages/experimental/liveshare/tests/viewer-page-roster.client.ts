/**
 * Test-only client roster of the assembled viewer page.
 *
 * A served viewer page is the owner's own Web shell with the owner's client plugins; this roster is the
 * subset the viewer page specs need: the wire plugin, the Gateway, remote access, the Session/Workspace controllers,
 * the menu service, presentation plugins, and the Liveshare `./client` face, which mounts the viewer surfaces when the
 * carrier names a share. Every row is the package's own `/client` face registered as a module-table
 * factory. It must be imported only after {@link prepareViewerRemoteFaces} answered the generated
 * `/remote` faces these plugins import.
 *
 * @module @byatore/dsh-experimental-liveshare/tests/viewer-page-roster
 */

import * as apiGateway from '@byatore/dsh-api-gateway/client'
import * as apiRemoteAccess from '@byatore/dsh-api-remote-access/client'
import * as apiRemotes from '@byatore/dsh-api-remotes/client'
import * as apiSessionController from '@byatore/dsh-api-session-controller/client'
import * as apiWorkspaceController from '@byatore/dsh-api-workspace-controller/client'
import * as clientConnection from '@byatore/dsh-client-connection/client'
import * as clientFileUpload from '@byatore/dsh-client-file-upload/client'
import * as clientLocale from '@byatore/dsh-client-locale/client'
import * as clientModules from '@byatore/dsh-client-modules/client'
import * as clientResources from '@byatore/dsh-client-resources/client'
import * as clientShortcuts from '@byatore/dsh-client-shortcuts/client'
import * as uiAttachment from '@byatore/dsh-client-ui-attachment/client'
import * as uiChat from '@byatore/dsh-client-ui-chat/client'
import * as uiContextMenu from '@byatore/dsh-client-ui-context-menu/client'
import * as uiConversation from '@byatore/dsh-client-ui-conversation/client'
import * as uiDeliverables from '@byatore/dsh-client-ui-deliverables/client'
import * as uiFileDrag from '@byatore/dsh-client-ui-file-drag/client'
import * as uiLayout from '@byatore/dsh-client-ui-layout/client'
import * as uiRenderer from '@byatore/dsh-client-ui-renderer/client'
import * as uiSession from '@byatore/dsh-client-ui-session/client'
import * as uiSettings from '@byatore/dsh-client-ui-settings/client'
import * as uiSidebar from '@byatore/dsh-client-ui-sidebar/client'
import * as uiSidebarRight from '@byatore/dsh-client-ui-sidebar-right/client'
import * as uiTheme from '@byatore/dsh-client-ui-theme/client'
import * as uiTool from '@byatore/dsh-client-ui-tool/client'
import * as uiTrajectory from '@byatore/dsh-client-ui-trajectory/client'
import * as uiWorkspace from '@byatore/dsh-client-ui-workspace/client'
import * as typertRegistry from '@byatore/dsh-typert-registry/client'
import * as liveshare from '../src/client/index.ts'

/** One module-table row: the entry id the Loader creates, and that plugin's client exports. */
export interface ViewerPageRosterRow {
  readonly id: string
  readonly exports: Readonly<Record<string, unknown>>
}

/** Entry id of the module-system bootstrap whose exports the facade hands to the module system. */
export const VIEWER_PAGE_BOOTSTRAP_ID = '@byatore/dsh-client-modules'

/** The viewer page roster; Cordis composes these entries by service injection, so order is irrelevant. */
export const VIEWER_PAGE_ROSTER: readonly ViewerPageRosterRow[] = [
  { id: '@byatore/dsh-typert-registry', exports: typertRegistry },
  { id: '@byatore/dsh-experimental-liveshare', exports: liveshare },
  { id: VIEWER_PAGE_BOOTSTRAP_ID, exports: clientModules },
  { id: '@byatore/dsh-client-connection', exports: clientConnection },
  { id: '@byatore/dsh-api-gateway', exports: apiGateway },
  { id: '@byatore/dsh-api-remote-access', exports: apiRemoteAccess },
  { id: '@byatore/dsh-api-remotes', exports: apiRemotes },
  { id: '@byatore/dsh-api-session-controller', exports: apiSessionController },
  { id: '@byatore/dsh-api-workspace-controller', exports: apiWorkspaceController },
  { id: '@byatore/dsh-client-file-upload', exports: clientFileUpload },
  { id: '@byatore/dsh-client-locale', exports: clientLocale },
  { id: '@byatore/dsh-client-resources', exports: clientResources },
  { id: '@byatore/dsh-client-shortcuts', exports: clientShortcuts },
  { id: '@byatore/dsh-client-ui-renderer', exports: uiRenderer },
  { id: '@byatore/dsh-client-ui-theme', exports: uiTheme },
  { id: '@byatore/dsh-client-ui-settings', exports: uiSettings },
  { id: '@byatore/dsh-client-ui-layout', exports: uiLayout },
  { id: '@byatore/dsh-client-ui-session', exports: uiSession },
  { id: '@byatore/dsh-client-ui-sidebar', exports: uiSidebar },
  { id: '@byatore/dsh-client-ui-conversation', exports: uiConversation },
  { id: '@byatore/dsh-client-ui-chat', exports: uiChat },
  { id: '@byatore/dsh-client-ui-context-menu', exports: uiContextMenu },
  { id: '@byatore/dsh-client-ui-tool', exports: uiTool },
  { id: '@byatore/dsh-client-ui-attachment', exports: uiAttachment },
  { id: '@byatore/dsh-client-ui-file-drag', exports: uiFileDrag },
  { id: '@byatore/dsh-client-ui-sidebar-right', exports: uiSidebarRight },
  { id: '@byatore/dsh-client-ui-trajectory', exports: uiTrajectory },
  { id: '@byatore/dsh-client-ui-deliverables', exports: uiDeliverables },
  { id: '@byatore/dsh-client-ui-workspace', exports: uiWorkspace },
]
