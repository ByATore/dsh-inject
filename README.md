# dsh-inject

English | [中文](README.zh.md)

`dsh-inject` is an unofficial downstream build of DeepSeek Harness (`dsh`), maintained by the repository owner as a secondary-development fork. The 82 enhancement patches are embedded in the source tree and ship with the application image instead of a string-replacement patch layer.

## Disclaimer

**This repository is provided for learning, research, and technical exchange only.**

- It is not an official DeepSeek AI product and carries no endorsement, support, or warranty from DeepSeek AI.
- Upstream source code and all product names remain the property of their respective owners; upstream code is used under its MIT license.
- You are responsible for how you use this build and for complying with the law and the terms of any service you touch. The owner accepts no liability for loss, service interruption, account restriction, or legal consequence arising from its use.
- If you are a rights holder and believe content here infringes your rights, open an issue and the material will be removed.

## What this is

A working DSH source tree that keeps the native plugin loading path and adds two capability layers on top of the upstream baseline:

- `packages/extensions/dsh-redteam`: built-in red-team workspace with a preset, a skill library, a SQLite asset store, and the matching tools.
- `packages/bundle/web-app`: shared overlay for the Web and Desktop profiles, plus the native purge runtime that composes the model-facing tail sections.

## Repository layout

- `packages/`: DSH packages; this fork concentrates its changes in `packages/extensions/dsh-redteam` and `packages/bundle/web-app`.
- `apps/`: the CLI and the Electron desktop shell.
- `docs/`: documentation, including `docs/dsh-purge-native-embedding.md`, which records how the 82 patches were embedded natively.

## Build and run

Node.js 24.9 or newer and pnpm are required.

```sh
pnpm install
pnpm run build
pnpm dsh web
```

The Web UI starts at `http://127.0.0.1:3080`. Desktop installers are published on the Releases page.

## Relationship to upstream

This fork tracks no upstream remote. Changes live directly in the source tree and the runtime image is rebuilt locally; the in-app update channel keeps its version check, while installation is left to locally built images.

## License and attribution

DeepSeek Harness is MIT licensed and this fork keeps that license; see [LICENSE](LICENSE). The upstream project is [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness).
