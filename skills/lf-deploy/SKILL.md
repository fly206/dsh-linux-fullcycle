---
name: lf-deploy
description: Linux流程化编程阶段 7 落地部署。本机安装运行、aarch64 交叉编译与 QEMU 模拟运行验证、部署手册；真机验证结论由用户确认，agent 不替用户声明。Use at stage 7 of linux-fullcycle.
version: 1.0.0
last_modified: 2026-11-21
---

# lf-deploy（试跑验证版：从零新建 + 存量仓库两条分支均已实跑，2026-11-21）

## 入口判据
- 阶段 6 调优完成或挂账已接受。

## 路线一：本机安装运行
1. 安装脚本或包管理方式，写明依赖与卸载步骤。
2. 服务化（systemd）属于改系统配置，必须经用户审批。
3. 验证：安装后实际启动，记录命令输出。

## 路线二：交叉编译 + QEMU 模拟
- 默认目标 aarch64。Rust 使用 target triple 如 `aarch64-unknown-linux-gnu`（或 musl 变体）交叉编译（参考 RustHacks 交叉编译文章，2026-11 检索）。
- QEMU user-mode 或 system-mode 运行，记录模拟环境配置。
- 模拟结果只能报 L3 实跑通过（模拟环境），不得报为真机验证。
- 向 `/dev` 的任何访问须先申请（步骤 4 规则）；不挂载、不写入 `/dev`。

## 真机验证（由用户决定）
- 依据阶段 1 的真机回答，询问用户：真机是否已验证通过。
- agent 不替用户声明真机结论；用户未确认则标注"未验证挂账"。

## 部署手册（中英双份）
- 环境要求、安装步骤、启动与健康检查、日志位置、升级与回滚、已知限制、未验证挂账。

## 长期运行维护（源自阶段 1 需求）
- 日志轮转、健康检查（可用 dsh-tool-schedule 定时任务辅助）、升级回滚方案。

## 出口门禁
- 人工确认。用户批准部署结论与真机结论。

## 必问（步骤 1）
- 部署、git push、删除数据、改系统配置、force 操作均需审批。

## 外部参考（2026-11-21 检索，仅作借鉴，非规范）

- RustHacks, Cross Compiling With Cargo：target triple 结构与 aarch64 交叉编译 https://rusthacks.dev/library/cargo-cross-compile
- Rust Engineering Practices, Cross-Compilation：aarch64 交叉编译实践 https://microsoft.github.io/RustTraining/engineering-book/ch02-cross-compilation-one-source-many-target.html

## 试跑修正（2026-11-21，试跑项目① 实跑后追加）

1. **装完必须从「项目外目录」调用一次入口点**：在仓库里跑只能证明源码可跑，不能证明装好了（试跑用项目目录之外的临时安装目录（如 `/tmp/deploy-smoke`）验证）。
2. **healthcheck 脚本必须含错误路径**：断言「缺输入 → 退出码 2」，否则健康检查只能证明 happy path。
3. **卸载/重装往返必须实测**：手册写了卸载步骤，就得证明卸载后命令真的消失、重装后恢复。
4. **纯 Python / 无编译产物时不存在交叉编译**：产物是 `py3-none-any` wheel，同一份可直接装到 aarch64；不要为了走流程硬编一套 aarch64 编译步骤。
5. **模拟环境缺运行时就说「没条件做」**：不写通过，也不写失败。试跑里 `/usr/aarch64-linux-gnu` 只有 binutils + `ld.so`，没有 aarch64 CPython，因此「无法启动解释器 = 没条件验证」。
6. **一次性 CLI 不做 systemd**：写清理由（跑完就退出的进程被 systemd 当故障），并给出正确替代（调度器定时调起命令）。
7. **升级前留旧 wheel**：`dist/` 里的文件就是回滚实体；删除后只能回源码重打包。

## 试跑② 修正（2026-11-21，存量仓库实跑后追加）

1. **用户接管部署时只写手册**：安装、重载、真机验证全部归用户；手册里凡未验证的命令（本项目 `dbus-send … LookingGlass.ReloadExtension`）必须标「未验证」并给替代（重启 Cinnamon）。
2. **回滚粒度写到「目录/代际」**：已装版与仓库版可能是两代（750 行 + `lib/` + 不同 schema 字段 vs 655 行、无 `lib/`），只换 `applet.js` 会留下残留；手册必须给整目录备份 + 还原命令。
3. **升级会重置哪些配置要写清机制**：Cinnamon `_doUpgrade` + `_checkSanity` 对 radiogroup 只保留命中新 `options` 的旧值，否则回落默认（本项目用户自定义图源会被重置成内置 loliapi）→ 部署前先抄下旧值。
4. **界面语言 ≠ gettext 健康**：locale 未生成或缺该语 `.mo` 时显示英文是预期；用 `LANGUAGE=zh_TW gjs -c '…dgettext…'` 单独验证 `.mo` 可达（本项目实测输出「自動儲存桌布圖片」、`LANGUAGE=de` 输出德文）。
5. **验证清单要能分辨「改动前就坏了」与「改动没生效」**：本项目 V2 直接 grep `ReferenceError: _ is not defined`，这条能区分「旧病的正是它」和「新补丁没打进去」。
