# @fly206/dsh-linux-fullcycle

面向 Linux 全栈工程的 **七阶段流程化编程 Agent 预设**（`linux-fullcycle`），内置 8 个阶段技能与中英状态模板，强调**阶段门禁用户确认**和**证据驱动的验证结论**。

流程：需求（含存量代码考古）→ 预研选型（ADR / 评审）→ 原型 → 编码 → 测试回归 → 性能调优 → 部署（含 aarch64 / QEMU 交叉验证）。

> 兼容性：在 DSH `0.4.0-alpha.1` 上验证。

## 安装

```bash
# 从 GitHub 安装
dsh plugin --profile web add github:fly206/dsh-linux-fullcycle

# 或从 npm 安装（发布到 npm 后）
dsh plugin --profile web add @fly206/dsh-linux-fullcycle
```

安装后打开 **新会话 / 切换 Agent 预设**，选择 **Linux流程化编程**（`linux-fullcycle`）。

## 内置技能
`lf-pipeline`（总控）、`lf-requirements`、`lf-research`、`lf-prototype`、`lf-coding`、`lf-testing`、`lf-tuning`、`lf-deploy`。

这些技能由插件自带并通过 `ctx.skills.registerProvider` 注册，**不依赖也不污染**你工作区里的 `.dsh/skills` 目录；卸载插件后自动移除。

## 外部依赖说明
- **LSP 二进制**：预设默认配置了 `rust-analyzer`、`typescript-language-server`、`pyright` 三个 language server 命令。若你系统中没有这些可执行文件，对应的 LSP 调用会提示不可用，可提前安装或在插件配置中调整。
- **LSP 包**：`@deepseek-ai/dsh-lsp`、`dsh-lsp-stdio`、`dsh-tool-lsp` 以 `peerDependencies` 声明（兼容 `>=0.2.2-rc.5 <0.4.0`，已在本机 `0.2.3-alpha.4` 上运行验证）。

## 权限与风险披露
- 预设提示词鼓励模型运行构建、测试、交叉编译和部署脚本，但所有操作仍受当前会话的沙箱与审批策略约束。
- 默认规则要求模型在部署、推送 git、删数据等不可逆操作前询问用户，但这属于提示词约束，不能替代系统级审批控制；请保持 DSH 的文件/命令审批开启。

## 测试

```bash
npm test
```

## License
MIT

[![](https://img.shields.io/badge/powered_by-dsh-4D6BFE?style=flat-square&logo=deepseek&logoColor=white)](https://github.com/deepseek-ai/deepseek-harness)
