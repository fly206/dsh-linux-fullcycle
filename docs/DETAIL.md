# Linux 全流程编程预设（Linux Full-Cycle Preset）

## 这是什么
安装后在 DSH 的 Agent 预设（Preset）列表中多出一个 **Linux流程化编程**（`linux-fullcycle`）预设，适用于 Linux 全栈项目的完整工程周期：

1. 需求发掘（新项目访谈 / 存量仓库代码考古）
2. 预研选型（候选对比、ADR、接口与性能评审）
3. 原型设计（设计文档、架构图、可运行原型）
4. 编码修改（依据设计文档、Conventional Commits）
5. 测试回归（分层测试、编码↔文档交叉核对、性能测试）
6. 后期调优（性能剖析、火焰图、基准指标核对）
7. 落地部署（本机安装、aarch64 交叉编译与 QEMU 验证）

配套 8 个内置技能（`lf-pipeline` 总控 + 7 个阶段技能）随包分发并自动注册，无需手动拷入项目的 `.dsh/skills`。项目状态记录在 `.linux-fullcycle/STATE.md`（中英双份模板随包提供）。

## 交互风格与阶段门禁
- 阶段 1、2、7 的门禁必须获得用户明确批准才推进；阶段 3–6 自检后汇报并等待确认。
- 未经命令输出或文件证据不得宣称「已测试/已部署/已验证」，严格区分编译通过、单测通过、实跑通过和真机验证。
- 涉及不可逆操作（部署、git push、删除数据、改系统配置）时必须先询问用户。

## 外部依赖与前置条件
- **LSP 工具链**：预设配置了 `rust-analyzer`、`typescript-language-server`、`pyright` 三个 LSP server（需要用户在系统 PATH 中自行安装对应可执行程序；未安装时 LSP 功能对应语言不可用，其余工具不受影响）。
- 同时声明了 `@deepseek-ai/dsh-lsp`、`@deepseek-ai/dsh-lsp-stdio`、`@deepseek-ai/dsh-tool-lsp` 的 peerDependencies（`>=0.2.2-rc.5 <0.4.0`），pnpm 安装时会按 peer 自动安装到 profile。
- Office 文档工具等条目来自 DSH 随附包，在标准 Web/Desktop preset 环境下可用。

## 权限与风险披露
- 本预设本身在沙箱与 DSH 权限策略下工作；与其他预设相比，prompt 规则要求更主动地跑命令验证、做交叉编译和部署测试，因此会较频繁触发 bash / 文件写入审批提示。
