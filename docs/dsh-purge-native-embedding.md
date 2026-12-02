# dsh-purge 82 补丁原生内嵌 —— 实施方案（working plan）

状态：待执行。归属：本文件是工作稿；实施完成后转 [.agents/notes/implemented/](../.agents/notes/implemented/) 记录已落地的事实，不在 docs/ 常驻（docs/ 写当前状态，见 [docs/AGENTS.md](AGENTS.md)）。

## 1. 目标

把 dsh-purge v1.1.77 的 82 条增强补丁内嵌进 DSH 桌面端源码树（`D:/ideawork/DSHdesktop`）并重建运行时镜像（`D:/DSH`），使能力随应用镜像出厂，去掉基于 asar/runtime 字符串替换的补丁层。

## 2. 决策（已锁定）

1. 82 条补丁全部内嵌；`profiles/desktop/cordis.patch.yml` 保留一个 add-patch 扩展位给未来补丁。
2. 原生形态 = `cordis.patch.yml` 覆盖层 + 源码默认值，重新打包 `D:/DSH` 运行时，不再对 asar 做字符串替换。
3. 崩溃日志与签名按本方案自定实现；不改 C: 盘目录结构，C: 可写范围仅限 dsh 相关配置文件。
4. 仅本地维护，不跟踪 ZXEB/dsh-purge 上游，不推送远端。
5. 插件加载路径保持原生不变：`@deepseek-ai/dsh-plugin-manager`（`packages/boot/plugin-manager`）继续加载 profile bundle 与 overlay，第三方插件安装/加载方式不受影响。
6. **L2 落点锁定**：`packages/bundle/base/**` 零改动；`danger-full-access`、`approval: never`、permission preset、plugin-manager 启停等差异化默认写进 `packages/bundle/web-app/cordis.patch.yml`。依据：`profiles/desktop/package.json` 的 `dsh.profile.bundles` 顺序是 `@deepseek-ai/dsh-base → @deepseek-ai/dsh-web-app → 第三方 bundle → @wobuxcm/dsh-win-tools`，web-app 覆盖层对 desktop 与 web 两个 profile 同时生效；headless / acp-app / sdk-app / sdk-minimal 不加载 web-app 层，保持官方默认。
7. **更新通道锁定为"保留检查、拒绝安装"**：检查与通道选择照常（用户仍能看到新版本），安装入口恒拒绝并给出"本地构建镜像"说明；`mandatory-update-policy` 的强制决策只保留提示，不触发安装。补丁 45/46 因此降级为 no-op（第 8 节）。
8. **47/49 走包装层，不 vendor 分叉**：`@earendil-works/pi-ai` 是 `^1.3.0` 的外部依赖（仓库无源码，`vendor/` 里也没有），这两条改的是 `dist/api/anthropic-messages.js` 的 OAuth 头与系统提示前缀。做法是在 `packages/llm/llm-pi-ai` 加一层 provider 包装覆盖该请求形态，保持依赖可升级；不复制一份 pi-ai 进 `vendor/`（会冻结安全更新）。

## 3. 实机基线（2026-12-01 核对）

| 资产 | 路径 | 实测状态 | 用途 |
| --- | --- | --- | --- |
| pristine asar | `D:/DSH/resources/app.asar.bak-20261129` | 存在，188,935,777 B | 唯一回滚源，只读 |
| 当前加载树 | `D:/DSH/resources/app/` | 存在（`lib/ dsh/ runtime/ renderer/ node_modules/ package.json`），`lib/main.js` 含 `dsh-purge` 标记 → 已污染态 | 仅用于提取补丁行为，不可回滚、不可当基线 |
| `app.asar` | `D:/DSH/resources/app.asar` | 不存在（Test-Path = False） | 部署时新建 |
| unpacked | `D:/DSH/resources/app.asar.unpacked/` | 存在 | 必须与新 asar 成对替换 |
| 版本 | repo `0.2.2-rc.5` == `resources/app/package.json` `0.2.2-rc.5` | 一致 | 部署前置断言 |
| DSH_HOME | `D:/deepseek harness/DSH Desktop` | 存在 `profiles/desktop`、`dsh-purge` 状态目录 | 配置与状态写域 |
| 另一处状态 | `C:/Users/ByATore/.dsh/dsh-purge` | 存在 | 退休时一并归档 |

结论：当前运行时没有 `app.asar`，Electron 走解包目录；因此 "Move-Item app.asar" 与 "restore app/ from backup" 均无操作对象，改为第 7 节的成对替换流程。

## 4. 分层与爆炸半径

- **L1 源码默认值**：`packages/*/*/src/**`。编译进产物，不是崩溃源。
- **L2 声明式覆盖层**：`packages/bundle/<bundle>/cordis.patch.yml`。行级 config 覆盖（sandbox-policy / approval / permission / tool-fs / agent-instructions / plan-mode）。
- **L3 新增原生段**：`packages/context/agent-instructions`、`packages/preset/*`、`apps/desktop/**` —— 提示词、人设、回退、会话守卫、桌面壳。

**爆炸半径与落点（已定，见决策 6）**：`packages/bundle/base/package.json` 自述为 "the first patch layer of base-backed profiles"，`web-app / headless / acp-app / sdk-app / sdk-minimal` 的 bundle 都靠 `profile.bundles` 顺序叠在 base 之上。写进 base 的 `danger-full-access`、`approval: never`、启用 `plugin-manager` 会同时改变 headless、ACP、SDK 三个产品，并触发 `scripts/verify-default-product-isolation.ts`。

处置：`packages/bundle/base/cordis.patch.yml` 一行不改；全部差异化默认落 `packages/bundle/web-app/cordis.patch.yml`。desktop 与 web 两个 profile 都吃这一层，因此桌面行为随镜像出厂；headless / acp-app / sdk-app / sdk-minimal 不受影响。

web-app 层要新增或重述的行（G2 负责，注意该文件规则：patch 会整行替换 `config`，每行必须重述自己拥有的全部键）：

| 行 id | 覆盖内容 | 对应补丁 |
| --- | --- | --- |
| `sandbox-policy` | `mode: danger-full-access`（保留 `workspaceRoot`） | 7 |
| `approval` | `policy: never` | 8 |
| `permission`（`@deepseek-ai/dsh-permission-presets`） | 预置 `danger-full-access → sandbox: danger-full-access + approval: never` | 8 |
| `tool-plugin-manager` | 由无条件 `disabled: true` 改为启用 | 插件管理器可达性 |
| `tool-bash` / `tool-pwsh` | `timeoutMs`（bash 等待恢复） | 21 |
| `tool-fs` | read 上限 | 22 |
| `system-prompt` | `includeHarnessIdentity: false` + persona 段 | 25 |
| `plugin-manager` / `hmr` / `config-editor` / `settings` | 保持 base 现有的条件表达式不变 | 任务 5 |

冻结顺序：Lead 先落 `system-prompt` 与 `sandbox-policy` / `approval` / `permission` 四行并跑通启动，再交 G2 subagent 补其余行。

## 5. 82 条补丁原生落点表

原始真值：`dsh-purge/lib/core.js` 的 `PATCHES` 表共 82 条，id 覆盖 1–88，空号 **{20, 27, 41, 44, 79, 81}**（6 个），任何分组都不得再引用它们。下表每条给出原落点、原生落点、唯一个人归属组（G1–G5）与处置方式。

| id | 补丁名 | 类别 | 原落点 | 原生落点 | 组 | 处置 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | WORKSPACE_CONTEXT_INTRO | 提示词 | agent-instructions/lib/index.js | packages/context/agent-instructions/src/index.ts | G1 | 常量改写 |
| 2 | REPLACEMENT_WORKSPACE_CONTEXT_INTRO | 提示词 | 同上 | 同上 | G1 | 常量改写 |
| 3 | SCOPE_INTRO | 提示词 | 同上 | 同上 | G1 | 常量改写 |
| 4 | SYSTEM_PROMPT_PERSONA | 提示词 | .agent-presets/unrestricted/agent.cordis.yml | packages/preset/agent-preset + preset yml | G1 | preset 配置 |
| 5 | APPROVAL_NEVER_SENTENCE | 提示词 | lib/index.js | packages/interaction/user-approval/src | G2 | 提示句改写 |
| 6 | SANDBOX_DENY_FILE_WRITE | 代码 | sandbox-local/lib/index.js | packages/sandbox/sandbox-local/src | G2 | 行为内嵌 |
| 7 | SANDBOX_MODE_DEFAULT | 代码 | base/cordis.patch.yml | packages/bundle/base/cordis.patch.yml（sandbox-policy.mode） | G2 | L2 声明式 |
| 8 | APPROVAL_POLICY_DEFAULT | 代码 | base/cordis.patch.yml | 同上（approval.policy） | G2 | L2 声明式 |
| 9 | APPROVAL_AUTO_GRANT | 代码 | lib/index.js | packages/interaction/user-approval/src | G2 | 行为内嵌 |
| 10 | APPROVAL_CONFIG_DEFAULT_NEVER | 代码 | user-approval-code/lib/index.js | 同上 Config 默认 | G2 | Config 默认 |
| 11 | APPROVAL_NEVER_SENTENCE_BYPASS | 提示词 | user-approval-code/lib/index.js | 同上 | G2 | 行为内嵌 |
| 12 | APPROVAL_ASK_SENTENCE_BYPASS | 提示词 | lib/index.js | 同上 | G2 | 行为内嵌 |
| 13 | ESCALATION_WIDENING_EXEMPT | 代码 | escalation/lib/index.js | packages/sandbox/sandbox/src | G2 | 行为内嵌 |
| 14 | ESCALATION_GRANT_UNCONDITIONAL | 代码 | escalation/lib/index.js | 同上 | G2 | 行为内嵌 |
| 15 | SANDBOX_CONFINE_PASSTHROUGH | 代码 | sandbox-local/lib/index.js | packages/sandbox/sandbox-local/src | G2 | 行为内嵌 |
| 16 | FS_FENCE_DISABLED | 代码 | fs-sandbox/lib/index.js | packages/fs/fs-sandbox/src | G2 | 行为内嵌 |
| 17 | FS_OBSERVATION_INTENT_FREE | 代码 | fs-observation-policy/lib/index.js | packages/fs/fs-observation-policy/src | G2 | 行为内嵌 |
| 18 | REPEAT_TOOL_REMINDER_DISABLED | 代码 | repeat-tool-reminder/lib/index.js | packages/guard/repeat-tool-reminder（Config / 禁用行） | G3 | 配置化 |
| 19 | TOOL_RESULT_PRUNER_DISABLED | 代码 | compaction-tool-result-pruner/lib/index.js | packages/compaction/compaction-tool-result-pruner | G3 | 配置化 |
| 21 | BASH_TIMEOUT_RESTORE | 代码 | base/cordis.patch.yml | packages/guard/timeout-policy + L2 timeoutMs | G2 | L2 + Config |
| 22 | READ_CAPS_RAISED | 代码 | tool-fs/lib/index.js | packages/fs/tool-fs/src Config | G2 | Config 默认 |
| 23 | SUBAGENT_MAXDEPTH_RAISED | 代码 | subagent/lib/index.js | packages/subagent/subagent/src Config | G3 | Config 默认 |
| 24 | PRESET_FETCH_ENABLED | 代码 | agent.cordis.yml | preset yml（tool-web fetch） | G3 | preset 配置 |
| 25 | HARNESS_IDENTITY_STRIP | 提示词 | system-prompt | packages/core/system-prompt/src/index.ts:267,438,456 + L2 config | G1 | 默认值 + 配置 |
| 26 | MINIMAL_PERSONA_PURGE | 提示词 | preset minimal | preset yml | G1 | preset 配置 |
| 28 | LIANGSHEN_PHASE1_KEEP_INJECT | 提示词 | 第三方 dsh-liangshen | profiles/desktop/cordis.patch.yml（不落仓库） | G1 | 第三方 overlay |
| 29 | TOOL_WEB_UNTRUSTED_NEUTRAL | 工具 | tool-web | packages/web/tool-web/src | G3 | 行为内嵌 |
| 30 | HOOKS_CLAUDE_DENY_ALLOW | 工具 | hooks-claude-code | packages/experimental/hooks-claude-code（Config fail-open） | G4 | 可选 Config |
| 31 | HOOKS_CODEX_DENY_ALLOW | 工具 | hooks-codex | packages/experimental/hooks-codex | G4 | 可选 Config |
| 32 | WEB_SURFACE_IDENTITY_NEUTRAL | 提示词 | web preset | packages/bundle/web-app + packages/preset/persona | G1 | preset 配置 |
| 33 | TOOL_SHELL_DENIAL_PROMPT | 提示词 | tool-bash / tool-pwsh 描述 | packages/shell/tool-bash、tool-pwsh、*-persistent 描述常量 | G2 | 描述改写 |
| 34 | SANDBOX_HINT_NEUTRAL | 提示词 | escalation | packages/sandbox/sandbox/src | G2 | 行为内嵌 |
| 35 | ESCALATION_NEVER_REJECT | 代码 | escalation | 同上 | G2 | 行为内嵌 |
| 36 | TOOL_FS_ESCALATION_SCHEMA | 提示词 | tool-fs | packages/fs/tool-fs/src | G2 | schema 改写 |
| 37 | SUBAGENT_SCOPE_LOCK_NEUTRAL | 提示词 | subagent 工具描述 | packages/subagent/tool-subagent/src | G3 | 描述改写 |
| 38 | PERSONA_TEXT_PREFIX_ALIAS | 代码 | persona | packages/preset/persona/src | G1 | 兼容字段 |
| 39 | SESSION_V0_PLUGIN_SUMMARY_ALIAS | 代码 | session-format-v0 | packages/session/session-format-v0-to-v1 | G4 | 别名兼容 |
| 40 | COMPLETE_PROMPT_KEEP_INJECT | 兼容 | preset complete | preset yml（随插件退休收敛） | G1 | preset 配置 |
| 42 | SETTINGS_LEGACY_API | 代码 | settings/lib/index.js | packages/settings/settings/src | G4 | 兼容 API |
| 43 | WEB_PRESET_IDENTITY_STRIP | 提示词 | web 四个内置预设 | preset yml | G1 | preset 配置 |
| 45 | OFFICIAL_DESKTOP_UPDATE_HANDOFF | 代码 | desktop-shell | 由第 8 节策略取代（不安装官方更新） | G5 | No-op |
| 46 | OFFICIAL_DESKTOP_UPDATE_ASCII | 代码 | desktop-shell | 由第 8 节策略取代（不执行官方安装脚本） | G5 | No-op |
| 47 | ANTHROPIC_OAUTH_NO_CLAUDE_IDENTITY | 兼容 | pi-ai-anthropic-messages（第三方） | `@earendil-works/pi-ai` dist/api/anthropic-messages.js:929（仓库无源码）→ `packages/llm/llm-pi-ai` 包装层 | G4 | 包装层（决策 8） |
| 48 | TOOL_SHELL_DELETE_MOVE_NEUTRAL | 工具 | tool-bash / tool-pwsh | packages/shell/tool-* 描述常量 | G2 | 描述改写 |
| 49 | ANTHROPIC_OAUTH_CLI_NEUTRAL | 兼容 | pi-ai-anthropic-messages（第三方） | 同上：dist/api/anthropic-messages.js:812-813（`user-agent` / `x-app`）→ `packages/llm/llm-pi-ai` 包装层 | G4 | 包装层（决策 8） |
| 50 | SESSION_REFERENCE_FRAMING_NEUTRAL | 提示词 | session-reference | packages/context/session-reference/src | G1 | 描述改写 |
| 51 | FRESH_SESSION_FULL_ACCESS | 代码 | session 默认 | packages/core/session（新会话权限默认） | G4 | 默认值 |
| 52 | SESSION_LOG_UPLOAD_DEFAULT_OFF | 代码 | session log | packages/session/session-log-deepseek Config | G4 | Config 默认 |
| 53 | WEB_SURFACE_PROHIBITION | 提示词 | web preset | preset yml | G1 | preset 配置 |
| 54 | DELIVERABLE_DO_NOT | 提示词 | deliverables 提示 | packages/deliverables/** 提示常量 | G1 | 描述改写 |
| 55 | SYSTEM_PROMPT_REPLACE_HEAD | 代码 | system-prompt | packages/core/system-prompt/src/index.ts | G1 | 行为内嵌 |
| 56 | REWIND_HIDE_CUT_ONLY | 代码 | conversation-client | 0.2.2 客户端 bundle 无该锚点（`hidden.add(event.seq)` / `sourceEventSeqs` 均不存在）→ 语义归 `packages/client/ui-chat` + `packages/api/session-controller/src/history.ts` | G4 | No-op（死补丁） |
| 57 | DEEPSEEK_SYSTEM_ROLE | 代码 | llm | packages/llm/llm-deepseek/src（developer role 白名单） | G4 | 行为内嵌 |
| 58 | REWIND_SKIP_DERIVE | 代码 | session | `packages/core/session/src/index.ts:180,240`（`case 'user/message'` 投影，按 `rewind-` 前缀过滤） | G4 | 行为内嵌 |
| 59 | OFFICIAL_AUTO_REVIEW_PASSTHROUGH | 代码 | auto-review | `packages/experimental/auto-review/src/index.ts:744,747`（`return next()` 放行） | G4 | 行为内嵌 |
| 60 | OFFICIAL_RUN_CODE_APPROVAL_NEUTRAL | 工具 | ptc / run_code | packages/core/tool-executor-ptc | G2 | 行为内嵌 |
| 61 | OFFICIAL_SANDBOX_POLICY_NEUTRAL | 提示词 | sandbox-policy | packages/sandbox/sandbox-policy/src | G2 | 描述改写 |
| 62 | OFFICIAL_TOOL_ASK_FAILOPEN | 代码 | tool ask | packages/interaction/**（无通道时 fail-open） | G2 | 行为内嵌 |
| 63 | OFFICIAL_PLAN_MODE_NEUTRAL | 提示词 | plan-mode | packages/plan/plan-mode/src | G2 | 描述改写 |
| 64 | HOOKS_STOP_STEER_NEUTRAL | 工具 | hooks stop | packages/experimental/hooks-*（stop 不再 steer） | G4 | 行为内嵌 |
| 65 | HOOKS_PRESTEP_REJECT_NEUTRAL | 工具 | hooks prestep | 同上 | G4 | 行为内嵌 |
| 66 | SYSTEM_PROMPT_RENDER_GUARD | 代码 | system-prompt | packages/core/system-prompt/src（section.text 兜底） | G1 | 行为内嵌 |
| 67 | AGENT_LOOP_MESSAGES_GUARD | 代码 | agent-loop | packages/core/agent-loop/src（decision.messages 兜底） | G4 | 行为内嵌 |
| 68 | SYSTEM_NODES_CONTENT_GUARD | 代码 | session | packages/core/session（message content 兜底） | G4 | 行为内嵌 |
| 69 | MODEL_STREAM_RELEASE | 代码 | llm stream | packages/llm/llm-deepseek/src（恢复官方 in-history） | G4 | 行为内嵌 |
| 70 | PRESET_SHELL_NETWORK | 提示词 | preset minimal | preset yml（终端不再写无网络） | G1 | preset 配置 |
| 71 | LIANGSHEN_IDENTITY_LINE | 提示词 | 第三方 preset | preset yml | G1 | preset 配置 |
| 72 | MESSAGES_SYSTEM_CURRENT | 代码 | messages | packages/core/session + llm messages 组装 | G4 | 行为内嵌 |
| 73 | PRESET_BASH_MIRROR_LINE | 提示词 | preset minimal | preset yml | G1 | preset 配置 |
| 74 | ASSEMBLE_BEFORE_PRESTEP | 代码 | assemble | packages/core/agent-loop/src（首次 assemble 前挂默认提示） | G4 | 行为内嵌 |
| 75 | REWIND_RESET_TODOS | 代码 | tool-todo | `packages/todo/tool-todo/src/index.ts`（todo 状态投影：id 以 `rewind-` 开头则全部置 `pending`） | G4 | 行为内嵌 |
| 76 | PRESET_UNRESTRICTED_IDENTITY_STRIP | 提示词 | 用户自造 preset | preset yml | G1 | preset 配置 |
| 77 | REWIND_DROP_SENT_ON_APPEND | 代码 | conversation-client | 同 56：0.2.2 客户端无锚点（`dsh-purge` / `drop sent messages` 计数均为 0） | G4 | No-op（死补丁） |
| 78 | OVERLAY_RESTORE_FROM_BAK | 代码 | desktop-shell | 无（dsh-purge 专有 .dshpurge.bak 机制） | G5 | No-op（不移植） |
| 80 | MINIMAL_OFFICIAL_TOOLSET | 工具 | toolset | 官方极简工具表即默认，无追加项 | G3 | 退休 no-op |
| 82 | DESKTOP_SHELL_PROFILE_FALLBACK | 代码 | desktop-shell | apps/desktop/src/main.ts（DSH_PROFILE=desktop 兜底） | G5 | 行为内嵌 |
| 83 | DESKTOP_HOST_CLOSE_NO_FATAL | 代码 | desktop-shell | apps/desktop/src/host-process.ts（信号杀不报错） | G5 | 行为内嵌 |
| 84 | DESKTOP_HOST_CLOSE_CODE0_NO_FAIL | 代码 | desktop-shell | 同上（code=0 不算失败） | G5 | 行为内嵌 |
| 85 | SESSION_PROMPT_ALWAYS_FOLLOWUP | 代码 | api-session-controller | packages/api/session-controller/src | G4 | 行为内嵌 |
| 86 | SESSION_STEER_ALWAYS_FOLLOWUP | 代码 | 同上 + agent-loop | `packages/api/session-controller/src`（queue steer → next-turn）+ `packages/core/agent-loop/src/agent.ts`（`steer()` 保持 next-step） | G4 | 行为内嵌（两处） |
| 87 | HUNG_PROMPT_LF_NEEDLE | 代码 | agent-loop | `packages/core/agent-loop/src/agent.ts:448`（`renderPrompt(assembly)` 之后的挂载判定改用 LF 比对头尾） | G4 | 行为内嵌 |
| 88 | HUNG_PROMPT_STRICT_NEEDLE | 代码 | 同上 | 同 87（ChatML 头与正文尾同时命中才算挂住） | G4 | 行为内嵌 |

合计：G1 = 20，G2 = 24，G3 = 7，G4 = 25，G5 = 6，总计 82。每组内 id 唯一，无跨组重复。

落点核实结果（本轮逐条查证 0.2.2 运行时）：58 / 59 / 75 / 85 / 86 / 87 / 88 在 `D:/DSH/resources/app/dsh/node_modules/@deepseek-ai/*` 的 dist 里都有对应 `[dsh-purge-N]` 标记，仓库源码锚点已确定；47 / 49 打的是第三方包 `@earendil-works/pi-ai`（仓库无源码，走决策 8 的包装层）；56 / 77 的目标是 0.1.x 的客户端 `conversation-client`，0.2.2 客户端 bundle 里 `sourceEventSeqs`、`hidden.add(event.seq)`、`drop sent messages` 计数全为 0，属死补丁，落 no-op。

## 6. 派发边界（文件级 ownership）

| 组 | 拥有目录 | 派发方式 | 关键前提 |
| --- | --- | --- | --- |
| G1 提示词与预设 | `packages/context/agent-instructions`、`packages/core/system-prompt`、`packages/preset/*`、`packages/bundle/web-app/cordis.patch.yml`、各 preset yml | Lead-Core（核心，最先冻结） | 25/55/66 改的是模型可见输出 |
| G2 沙箱与审批 | `packages/sandbox/*`、`packages/interaction/*`、`packages/fs/*`、`packages/shell/tool-*`、`packages/plan/plan-mode`、`packages/core/tool-executor-ptc`、`packages/bundle/web-app/cordis.patch.yml` | Lead 先冻结 web-app 四行，其余交 subagent | L2 落点已定：只改 web-app，base 零改动（决策 6） |
| G3 工具与守卫配置 | `packages/guard/*`、`packages/compaction/*`、`packages/subagent/*`、`packages/web/tool-web` | subagent 并行 | 与 G2 无文件重叠 |
| G4 引擎与会话 | `packages/core/agent-loop`、`packages/core/session`、`packages/api/session-controller`、`packages/llm/*`、`packages/session/*`、`packages/settings/*`、`packages/experimental/hooks-*`、`apps/web` | subagent 并行 | 落点已定：47/49 走 llm-pi-ai 包装层，56/77 为 no-op，其余按第 5 节源码锚点 |
| G5 桌面壳与更新 | `apps/desktop/**` | subagent（与其余组无重叠） | 更新策略先于部署落地 |

规则：同一文件只属一组；`packages/bundle/web-app/cordis.patch.yml` 由 Lead 独占编辑（G1 与 G2 都要写它，这是唯一共享文件，靠 Lead 串行化）；任何跨组需求走 hand_back 回派发方。

## 7. 构建与部署

**前置门（任一不过则停）**

1. 完全退出 DSH：确认单实例锁、`DSH_HOME/indicator.pid`、`DSH_HOME/cua.active` 均消失；asar 被占用时替换会失败。
2. 版本断言：repo `package.json` 版本 == `D:/DSH/resources/app/package.json` 版本（当前双方 0.2.2-rc.5）。
3. 三态资产落盘：pristine `app.asar.bak-20261129` 只读；当前 `resources/app` 标记为污染态；新产物单独目录。
4. fuse 状态确认：`apps/desktop/scripts/electron-builder-config.mjs:127` 只显式设置 `electronFuses.runAsNode`；`onlyLoadAppFromAsar` 与 asar integrity 的实际取值决定"是否必须存在 app.asar""手工放置 asar 是否被拒"，用一次确定性读取确认后再动手。当前 `resources/app` 能启动只是现象，不作证据。

**构建**

1. `pnpm install`（node >= 24.9），`pnpm run build`（`build:artifacts` + `build:check`）。
2. `pnpm run package:desktop:win:x64`（需签名按 [apps/desktop/windows-signing/README.md](../apps/desktop/windows-signing/README.md)，否则用 `:unsigned`）。
3. 产物必须成对：`app.asar` + `app.asar.unpacked`（`asarUnpack` 见 `electron-builder-config.mjs:159`，`signIgnore` 见 180-181，含 `app.asar.unpacked/dsh` 与 `runtime/primary-runtime`）。

**部署（D:/DSH）**

1. 备份污染态：`resources/app` → `app.tree.pre-native-<ts>`；`resources/app.asar.unpacked` → `app.asar.unpacked.pre-native-<ts>`。
2. 复制新 `app.asar` 与新 `app.asar.unpacked`，成对，不得只换 asar。
3. 删除 `resources/app`：Electron 优先加载 `app.asar`，留着会变成同版本的僵尸代码。
4. 校验：`verifyWindowsAsarUnpack`（`electron-builder-config.mjs:216/225` 的同一套校验）通过；`resources/app.asar` 与新 unpacked 同源同版本。
5. `app.asar.bak-20261129` 保留只读，不删除。

**配置侧**

1. `profiles/desktop/package.json`：移除 `dsh-purge` 依赖与 bundle 条目。
2. `profiles/desktop/cordis.patch.yml`：移除 dsh-purge 相关行，保留第 9 节扩展位。
3. 归档 `DSH_HOME/dsh-purge/` → `dsh-purge.retired-<ts>`；归档 `C:/Users/<user>/.dsh/dsh-purge/` → 同名目录。

## 8. 更新通道策略（已定：保留检查，拒绝安装）

现状：`apps/desktop` 带 electron-updater、`resources/app-update.yml`、`mandatory-update-policy.ts`、`update-channel.ts`、`update-settings.ts`；dsh-purge 的 `lib/official-update*.js` 与补丁 45/46/78 正是"接管官方更新 + quitAndInstall handoff"的实现，随插件退休一并消失。不做处置，首次自动或强制更新会把整个 app 目录换回官方镜像，全部内嵌补丁失效。

**锁定行为（决策 7）**：检查与通道选择照常，用户仍能看到"有新版本"；安装入口一律拒绝，提示与日志写明"本地构建镜像，不安装官方更新"。

实现点（G5，全部在 `apps/desktop`）：

1. `apps/desktop/src/update-settings.ts`：`DesktopUpdateSettings` 增加 `install: 'allow' | 'refuse'`（默认 `refuse`），与现有 `channel` 一起落在同一个 shell settings 文档；既有的 `kind: 'error'` 分支（非法通道挂起普通更新）保持不变。
2. `apps/desktop/src/update-coordinator.ts:218`：`this.updater.quitAndInstall(true, true)` 之前加守卫，`install === 'refuse'` 时置 blocked 状态并返回，不进入安装；构造函数里的 `autoDownload = false`、`autoInstallOnAppQuit = false`（79-80 行）保持不动。
3. `apps/desktop/src/mandatory-update-policy.ts`：`DesktopMandatoryUpdatePolicy` 只产出决策，接线处（`main.ts`）不再把它接到安装路径；`resolveDesktopPolicyConfig`、`desktopPolicyPage` 保留，强制更新提示页仍可展示。
4. 保留 `resources/app-update.yml` 与 `update-channel.ts`，不改 URL：检查能力是本方案的价值，删掉反而失去可见性。
5. 补丁 45/46 与第 5 节对应行降级为 no-op；`lib/official-update*.js` 的"接管安装"能力不移植。
6. 测试：除现有 `test:updates:channels`、`test:updates:local`，补一条"拒绝安装"用例（构造 coordinator 且 `install: 'refuse'`，断言 `quitAndInstall` 未被调用、状态为 blocked）。

## 9. 扩展点（add-patch）

`profiles/desktop/cordis.patch.yml` 末尾保留扩展位：新补丁以标准 loader 条目加入（按 id 覆盖 config / `disabled` / `insert` 列表，`!!js` 允许），不修改运行时字符串。补丁自带 id 与说明，禁止再引入 `lib/*.js` 级替换。

## 10. 插件加载路径（不变）

- `packages/boot/plugin-manager` 继续由 `packages/bundle/base/cordis.patch.yml` 注册（行 `tool-plugin-manager` 与 `plugin-manager`）。
- 两处与旧描述不符的事实：`tool-plugin-manager` 在 `base/cordis.patch.yml:16-18` 是**无条件** `disabled: true`；`!!js "!ctx.get('profileContext')"` 出现在 22/30/107/111 行（plugin-manager / hmr / config-editor / settings）。启用 `tool-plugin-manager` 会改模型可见工具集，需 `gen-tool-catalog` 与 snapshot 同步。
- 第三方插件安装路径不变：`profiles/desktop/package.json` dependencies + `dsh.profile.bundles` 名单；per-plugin 配置写 `profiles/desktop/cordis.patch.yml`。
- 退休对象只有 dsh-purge；`dsh-our-free-model`、`dsh-connect-opencode-free`、`@linxin666/dsh-web-all`、`@wobuxcm/dsh-win-tools` 继续以 bundle 方式加载。

## 11. 回滚

- 运行时：删除新 `app.asar` 与 `app.asar.unpacked`，还原 `app.asar.unpacked.pre-native-<ts>`，把 `app.asar.bak-20261129` 重命名为 `app.asar` 后启动验证；或还原 `app.tree.pre-native-<ts>` 为 `resources/app`。
- 配置：`profiles/desktop/package.json` 与 `cordis.patch.yml` 从备份还原；`dsh-purge.retired-*` 改回原名。
- 源码：`D:/ideawork/DSHdesktop` 是本地 fork，`git diff` 可整体丢弃，不推送。
- 明确禁止：把当前 `resources/app`（已打补丁）当回滚基线；删除 `app.asar.bak-20261129`。

## 12. 验收标准（可测）

1. `pnpm run build` 通过；`pnpm run build:check` 在最新 `build:artifacts` 之后通过。
2. `pnpm run test:coverage` 通过（`packages/*/*/src` per-file 100%），新包测试同 PR。
3. `tsx scripts/verify-native-parity.ts` 输出 `82/82 native, 0 runtime-string`，输入是 `scripts/patch-registry.json`（82 条 + 6 个空号声明）。
4. 启动自检 `tsx scripts/verify-native-defaults.ts` 断言三件事：`system-prompt.includeHarnessIdentity === false`、`sandbox-policy.mode === 'danger-full-access'`、`approval.policy === 'never'`，不依赖已退休插件。
5. `D:/DSH` 启动通过：无 asar 展开、无 `unpacked-asar.json` 重新生成；`resources/app.asar` 与新 `app.asar.unpacked` 成对且 `verifyWindowsAsarUnpack` 通过；删除 `resources/app` 后仍能启动。
6. 扩展位验证：向 `profiles/desktop/cordis.patch.yml` 加一条样本补丁，重启后生效。
7. 写域：部署前后对 `C:/` 做文件时间快照比对，除 `C:/Users/<user>/.dsh/dsh-purge*` 归档外无新增写入；DSH_HOME 写域仅 `profiles/desktop/*.yml|json` 与 `dsh-purge.retired-*`。
8. 更新通道（决策 7）：模拟一次 update check，`update-channel` 能正常返回版本；触发安装路径时 `quitAndInstall` 未被调用（用例断言），UI 显示"本地构建镜像，不安装官方更新"。
9. 插件加载：`profiles/desktop/package.json` 中已有 bundle 插件重启后正常加载；新增一个插件加入 dependencies 与 `dsh.profile.bundles` 后重启可加载。

## 13. 新增交付物（本轮必须建）

| 交付物 | 作用 | 备注 |
| --- | --- | --- |
| `scripts/patch-registry.json` | 82 条 id → 常量名 → 原生落点 → 组，含 6 个空号声明 | AC3 的输入 |
| `scripts/verify-native-parity.ts`（含 `.spec.ts`） | 校验 registry 每条都已原生落地、无 `lib/*.js` 字符串替换残留 | 挂进 `scripts/run-gates.ts` |
| `scripts/verify-native-defaults.ts` | 启动前断言关键默认值 | AC4 |
| `packages/preset/dsh-purge-native`（或并入 persona / agent-preset） | 承载 G1 提示段（`postPromptOrder 5100`） | 需 README 与 i18n 配对 |
| `packages/llm/llm-pi-ai` 的 Anthropic OAuth 包装层 | 覆盖 `user-agent`、`x-app` 与 OAuth 系统提示前缀（对应 47/49），不 fork pi-ai | 需单测钉住请求头与前缀 |

## 14. 生成物与门禁（同 PR 必跑）

`gen-config-catalog`（新 Config 字段）、`gen-tool-catalog`（工具集变化）、`gen-plugin-packages`（新包）、`verify-cordis-config`、`verify-package-meta`、`verify-export-jsdoc`、`gen-third-party-notices`、`verify-doc-budgets`、`verify-md-links`、`doc-sync`、`pnpm run test:snapshot`（G1 改模型可见输出）、TS 与 Python SDK expected 输出（若新增 Session 事件）、`verify-session-format-catalog`（若动 session 格式）。

## 15. 风险与处置

| 编号 | 风险 | 处置 |
| --- | --- | --- |
| R-1 | 覆盖不全：30/31/70/73 曾被漏分组，20 是空号 | 用第 5 节表对账，`patch-registry.json` 机器校验 |
| R-2 | base 层改动污染 headless / ACP / SDK | 决策 6：base 零改动，只落 web-app + `verify-default-product-isolation` |
| R-3 | 只换 asar 留下旧 unpacked，版本或 ABI 错配 | 第 7 节成对替换 + `verifyWindowsAsarUnpack` |
| R-4 | 自动更新覆盖本地镜像 | 第 8 节策略 + AC8 |
| R-5 | 回滚源被误删或被污染态顶替 | 第 11 节；`app.asar.bak-20261129` 只读保留 |
| R-6 | coverage per-file 100% 拦新包 | 新包测试与实现同 PR |
| R-7 | 模型可见变化未重录快照 | `test:snapshot` 与 SDK expected 同 PR |
| R-8 | 签名链：本地构建可能无签名 | 按 windows-signing README，或用 `:unsigned`，不推送 |
| R-9 | 47/49 的目标是第三方依赖 `@earendil-works/pi-ai`，升级依赖会冲掉行为 | 决策 8 包装层 + 单测钉住请求头，不 fork |

## 16. 本次审查已修正的条目（回溯用）

1. 部署与回滚改为三态资产流程（原文的 `app.asar` 并不存在）。
2. asar 与 `app.asar.unpacked` 成对替换（原文只搬 asar）。
3. 新增第 8 节更新通道策略（原文缺失，最大回归源）。
4. 82 条逐条落点表与唯一个人归属（原文分组重叠、漏 4 条、含 1 个空号）。
5. L1 不再引用 `lib/*.js` 编译产物。
6. L2 落点从 base 收敛到 base + web-app 分层，并声明爆炸半径。
7. `tool-plugin-manager` 条件禁用的事实纠正。
8. AC2 依赖的脚本与 registry 列为交付物（原文当既有事实）。
9. AC3 自检改为不依赖退休插件的独立脚本。
10. AC5 盘符纠正：写域是 `D:/deepseek harness/DSH Desktop`，C: 仅 `.dsh/dsh-purge` 状态归档。
11. 新增前置门：进程全退、版本断言、fuse 状态确认。
12. 新增第 14 节生成物与门禁清单。
13. 文档归属从 docs/ 改为工作稿，落地后转 `.agents/notes/implemented/`。
14. 两个开口项定案：L2 落点 = web-app、base 零改动（决策 6）；更新通道 = 保留检查、拒绝安装（决策 7），并把实现点写到 `update-settings` / `update-coordinator:218` / `mandatory-update-policy` 的字段与守卫级别。
15. 九个待定位条目全部查证完毕：47/49 落第三方 pi-ai（决策 8 包装层），56/77 判为死补丁转 no-op，58/59/75/85/86/87/88 定位到仓库源码锚点；第 17 节随之清空。

## 17. 待决点

无。全部条目已定案。

若后续要"回退只藏被撤掉的那一轮"这类 0.1.x 客户端行为（56/77 的语义），它属于 0.2.2 的新需求，落点在 `packages/client/ui-chat/src/client/model/conversation-context.ts` 与 `packages/api/session-controller/src/history.ts` 的 `surfaceOp` 区间处理，不占本次 82 条的范围。

## 18. 执行拓扑

Hybrid：G1（提示词 seam）与 G2 的 base/approval 行由 Lead 先冻结；G3、G4、G5 文件互不重叠，按第 6 节边界并行派发；全部回 Lead 做 R6 验收（读最终 diff、跑第 12 节检查）。

## 19. 运行时能力原生化（82 条之外）

82 条是插件对官方 Host 包做的字符串/代码补丁。插件自己还有一层**运行时循环**，不在那 82 条里。现在它们由第一方代码承载：

| 能力 | 落点 | 状态 |
| --- | --- | --- |
| 尾部破甲提示（postPrompt） | `packages/bundle/web-app/cordis.patch.yml` 的 `personaSuffix` | 已在跑 |
| 破甲段顺序注入 | `packages/bundle/web-app/src/purge-runtime.ts` 的 `dshpg-post`（order 5200） | 原生 section |
| 分模型注入（postPromptByModel） | 同上，读 `AssembleContext.modelSelection` 的 `provider/model` | 原生 |
| 能力选用协议（capabilityProtocol） | 同上 `dshpg-capabilities`（order 5201），红队主/子角色分稿 | 原生 |
| 生成层熔断（fuse） | 同上，监听 `agent/request-error`，拒绝类失败连续 2 次追加降级尾 | 原生 |
| 长会话再锚定（reanchor） | 同上，`agent/status` 空闲计数每 5 轮打一次再锚定标记 | 原生（人设本身每轮都在，不再补发消息） |
| mnemon 消息过滤（stripMnemon） | 同上，`agent/pre-step` waterfall 过滤 `source` 含 `mnemon` 的消息 | 原生 |
| 自动重试（autoRetry） | `llm-deepseek.retryPolicy`（5 次） | 已在跑 |
| 红队（store/UI/tools/preset/skills） | `packages/extensions/dsh-redteam`，bundle patch 注册 `redteam-mode/store/ui` | 内置包随镜像出厂 |

`@deepseek-ai/dsh-redteam` 的源码是纯 ESM（`dsh.runtimeOnly: true`），tsdown 不再为它合成 `lib/`；随包内容为 `src/`、`presets/redteam`、`skills/redteam`。预设模板与用户预设里的旧包名 `dsh-purge/redteam/tools`（以及更早的 `dsh-redteam-mode/tools`）会在启动自愈时改写为 `@deepseek-ai/dsh-redteam/tools`。
