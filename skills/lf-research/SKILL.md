---
name: lf-research
description: Linux流程化编程阶段 2 预研选型。候选方案对比、性能瓶颈调研、ADR 决策记录、接口/架构评审（编码前门禁）。Use at stage 2 of linux-fullcycle.
version: 1.0.0
last_modified: 2026-11-21
---

# lf-research（试跑验证版：从零新建 + 存量仓库两条分支均已实跑，2026-11-21）

## 入口判据
- 阶段 1 需求已由用户批准。

## 操作步骤
1. 按需求列出候选方案（通常 2–4 个）。每个方案写明适用场景与不适用场景。
2. **性能瓶颈调研**：对每个候选，给出预期瓶颈（CPU、内存、IO、网络、启动时间），并尽量用小规模原型或公开基准验证，标注证据级别。
3. 对比表：维度包括需求匹配、性能、资源占用、交叉编译支持（aarch64 / QEMU）、维护成本、许可证。
4. 写 ADR（见下方模板），记录选定方案与被否决方案的原因。
5. **接口/架构评审**（编码前门禁）：列出模块边界、公开接口、数据流，逐条与需求对照，缺口记入挂账。
6. 用户确认选型。选型是人工门禁。

## 子代理（源自步骤 6 决定）
- 调研员：只读检索与对比，产出对比表。结论附证据来源（URL 与检索日期）。

## ADR 模板（MADR 风格，中英对照）
```
# ADR-NNN 标题 / Title
## Context and Problem Statement / 背景与问题
## Decision Drivers / 决策驱动因素
## Considered Options / 候选方案
## Decision Outcome / 决定
## Consequences / 影响
## Performance Bottlenecks Noted / 已知性能瓶颈
```

## 出口门禁
- 用户确认选型与接口/架构评审结论。人工门禁。

## 来源
- ADR 结构：参考 MADR 模板（adr.github.io，2026-11 检索）。
- 瓶颈调研方法：参考 Brendan Gregg 的 perf 与性能分析思路（brendangregg.com）。

## 外部参考（2026-11-21 检索，仅作借鉴，非规范）

- MADR 决策记录模板：选型结论的结构（Context / Decision Drivers / Options / Outcome） https://adr.github.io/madr/decisions/adr-template.html
- ADR 模板总览 https://adr.github.io/adr-templates/
- Microsoft Engineering Playbook：非功能需求采集指南，用于性能瓶颈与约束的梳理 https://microsoft.github.io/code-with-engineering-playbook/design/design-patterns/non-functional-requirements-capture-guide/

## 试跑修正（2026-11-21，试跑项目① 实跑后追加）

1. **ADR 可以被推翻，但不能改写历史**：修订时保留「原结论 → 谁要求改 → 为什么改 → 新结论」。试跑中 ADR-001 从「直调模型 API」改为「子代理审查为主」，必须能看出是用户要求改的，否则下个阶段会以为 agent 自己乱改架构。
2. **每个候选方案标注「本环境能否实测」**：不能实测的写清缺什么（缺运行时、缺账号、缺真机）。不要把「查了文档」当成「验证过」。
3. **放弃方案必须写具体理由**：写「A 方案在 X 条件下会 Y，代价是 Z」，不写「A 不够好」。
4. **接口/架构评审在编码前就锁定契约字段名**：试跑里 ground truth 的 `file` 字段含义（相对路径 vs 绝对）在编码阶段才定死，导致设计文档示例与实现漂移。

## 试跑② 修正（2026-11-21，存量仓库实跑后追加）

1. **单次计时不可信**：同一对比两次得出「−29%」与「−10%」，噪声可达 ±50%。规范：交替 N 轮、`taskset -c 2` 固定核、取最小值（中位数在负载抖动下会被抬高 ±40%）。
2. **内存类结论必须量 `VmHWM` 差值再下结论**：本项目「峰值降到 64 KiB」是错的——`read_bytes` 每块新建 `GLib.Bytes`、`get_data` 再给数组，分配总量仍 O(图大小)，实测约 3× 图大小。
3. **无法验证的主张要撤下并编号**：`ulimit -v` 与 cgroup 都不模拟碎片，`systemd-run --user` 在本环境连不上总线 → 记 UV-06「已尝试、无法验证、主张撤下」，不要让它在正文里当结论。
4. **每个数字标注证据级别**：tmpfs + 页缓存 = **下界**；真机磁盘要写「允许 +30% 余量」。
