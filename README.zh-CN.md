# AI 系统交付团队

> 一个可移植的 Codex 项目：把模糊的产品或系统目标，转化为有明确责任边界、可实施、可验证的交付路径。

[English README](README.md) | [Apache-2.0](LICENSE)

## 项目简介

AI 系统交付团队是一套本地优先、证据驱动的 Codex Agent 与 Skill 团队，包含：

- **6 个核心交付角色**：产品发现、UI/UX、系统架构、实施、独立质量和交付编排。
- **14 个按需专家角色**：互动体验、美术、动画、VFX、技术美术、镜头灯光、音乐、音效、技术音频、叙事、安全、可靠性、无障碍、数据和本地化。
- **21 个项目内 Skill**：位于 `.agents/skills`，包括五个核心领域 Skill、交付编排、多媒体协调和全部专家 Skill。
- **S0 / S1 / S2 三档交付契约**：压缩重复文档，但不删除责任边界或独立质量验证。

它适用于游戏、应用、网站、平台、AI 工具、企业系统、互动媒体和其他软件或系统工作。游戏只是一个使用例，不是唯一目标。

## 它不是什么

本仓库不是官方“顶尖人物排名”，不是任何人的人格复制，也不是对任何人物私人思维的真实模拟。命名的大师只是公开方法的参考框架。每个 Skill 基于公开、可追溯的材料提取工作方法，同时保留形成背景、矛盾、失败、局限和不确定性。

请把团队当作结构化决策和交付辅助工具。真实的产品决策、安全风险接受、法律认证和发布责任仍由相应的人类负责人承担。

## 工作方式

```mermaid
flowchart LR
    A[用户目标] --> B{选择交付档位}
    B -->|S0_DIRECT| C[一个有边界的可逆改动]
    B -->|S1_INCREMENT| D[增量变更契约]
    B -->|S2_FULL| E[产品发现与完整门禁]
    D --> F[核心角色与适用专家]
    E --> F
    F --> G[实施]
    G --> H[独立质量验证]
    H --> I[完成、回环或停止]
```

编排者选择满足条件的最轻档位。证据一旦越过边界就升级；团队不会静默降低档位。

## 团队结构

### 核心角色

| Agent | 方法 Skill | 负责内容 |
| --- | --- | --- |
| `product-discovery-lead` | `cagan-torres-product-discovery` | 用户、结果、机会、产品证据和产品决策 |
| `product-ui-design-lead` | `cooper-kare-product-ui-design` | 流程、交互、视觉语言、组件状态和设计义务 |
| `systems-architect` | `lampson-lamport-systems-architect` | 边界、状态、不变量、接口、失败语义和质量预算 |
| `implementation-lead` | `ousterhout-beck-software-implementation` | 批准范围内的代码、开发测试、迁移和交付证据 |
| `quality-verification-lead` | `kaner-bach-quality-verification` | 独立风险覆盖、执行证据、残余风险和发布建议 |
| `system-delivery-orchestrator` | `catmull-goldratt-delivery-orchestration` | 档位选择、路由、依赖、回环和综合结论 |

### 可选专家团队

只有当某个专业领域实质影响目标时才启用专家。多个专家共同填写一份交接文档，避免串行创建重复文件。

| Agent | 方法参考 | 适用场景 |
| --- | --- | --- |
| `interactive-experience-lead` | 宫本茂 + Crawford | 规则、玩法循环、节奏和有意义的选择 |
| `animation-art-lead` | Keane + Williams | 角色、场景、姿态、动画和资产生产 |
| `vfx-motion-lead` | Muren + Knoll | 粒子、合成、转场、实时特效和降级 |
| `technical-art-pipeline-lead` | Libreri + Lagarde | 渲染、材质、Shader、LOD、导入和工具链 |
| `cinematography-lighting-lead` | Deakins + Storaro | 镜头、构图、灯光、曝光和色彩连续性 |
| `interactive-music-lead` | Kondo + Zimmer | BGM、主题动机、动态层、循环和音乐授权输入 |
| `sound-design-lead` | Burtt + Gershin | UI、动作、环境、角色和叙事音效 |
| `technical-audio-lead` | Schmidt + Collins | 音频事件、总线、状态切换、延迟、混音和平台行为 |
| `narrative-content-lead` | Laurel + Crawford | 故事、世界规则、角色行动、对白和内容系统 |
| `security-privacy-lead` | Schneier + Anderson | 信任边界、滥用场景、权限、隐私和恢复 |
| `reliability-operations-lead` | Beyer + Majors | SLO、可观测性、容量、事故、回滚和运营 |
| `accessibility-inclusion-lead` | Vanderheiden + Holmes | 辅助技术、感官替代、焦点、标准和包容性风险 |
| `data-experimentation-lead` | Kohavi + Kleppmann | 指标、事件、实验、数据质量和可复现性 |
| `localization-culturalization-lead` | Edwards + Chandler | 术语、本地化、国际化和文化适配 |

键盘、焦点、对比度、减少动态和语义等基线义务由 UI 与质量角色承担。只有需要专业判断的实质性辅助技术、感官替代、复杂焦点或标准风险才启用无障碍专家。

## 交付档位

| 档位 | 适用条件 | 最少产物 |
| --- | --- | --- |
| `S0_DIRECT` | 单领域、有边界、可逆、内部或恢复性改动 | 一份简短变更记录和聚焦验证 |
| `S1_INCREMENT` | 已有产品上的有边界跨领域增量 | 一份 `bounded-change.md`、一份实施交接、一份独立质量报告 |
| `S2_FULL` | 新系统、价值未知、重大重构、迁移、跨系统变更或高影响风险 | 完整的发现、可行性、设计、架构、实施和质量门禁 |

新可见交互、改变不变量、新媒体行为、信任边界或持久化数据变化不属于 S0，应升级到 S1 或 S2。

## 仓库结构

```text
.
├── AGENTS.md                         # 项目运行规则
├── .agents/skills/                   # 21 个项目内 Skill
├── .codex/
│   ├── agents/                       # 20 个 Codex Agent 定义
│   ├── config.toml                   # Agent 运行配置
│   └── docs/                         # 工作流契约和模板
├── docs/system-delivery/
│   ├── multimedia-system-team.md    # 专家名册和启用条件
│   └── master-skill-distillation/    # 生成、来源审计和保留检查
├── system-delivery-team/
│   ├── agents/                       # 可安装 Agent 包
│   ├── docs/                         # 可安装契约和模板
│   ├── install.ps1                   # 不覆盖现有文件的安装器
│   └── tests/                        # 团队验证器和示例项目
├── LICENSE
├── NOTICE
├── README.md
└── README.zh-CN.md
```

本机的 `MIGRATION_MANIFEST.json` 已加入 `.gitignore`。它包含本机路径，不属于公开项目源代码。

## 快速开始

### 在 Codex 中打开

克隆公开仓库，然后在 Codex Desktop 中添加或打开克隆后的文件夹：

```powershell
git clone https://github.com/jevenmieer/AI-System-Delivery-Team.git
Set-Location .\AI-System-Delivery-Team
```

Skill 位于项目内 `.agents/skills`，普通项目使用不依赖全局 Skill 安装。

### 验证团队

在项目根目录运行：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass `
  -File .\system-delivery-team\tests\validate-team.ps1
```

预期结果：契约检查全部通过、20 个 Agent 存在、21 个项目 Skill 可发现。

### 安装到另一个项目

安装器会把团队复制到另一个项目，并拒绝覆盖已有文件：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass `
  -File .\system-delivery-team\install.ps1 `
  -ProjectRoot 'D:\Projects\my-project'
```

先使用 `-PlanOnly` 预览。安装内容包括项目内 `.agents/skills`、`.codex/agents`、`.codex/docs`、`AGENTS.md`、运行配置和专家名册。

## 使用示例

向团队描述目标和约束，不需要自己编排每个角色。例如：

```text
我需要一个多租户 AI 研究工作台。用户提交问题，系统执行有边界的证据收集，
每个结果都必须可复现。请先选择最合适的交付档位。
```

游戏或互动系统示例：

```text
设计一款支持离线、断线恢复、自适应音乐、键盘/手柄和移动布局的合作解谜游戏架构。
路由需要的专家，并在实施前列出验证义务。
```

有边界的修复示例：

```text
现有应用只需要修复一个可逆的音量控制问题。如果只是恢复既有交互契约就用 S0；
如果改变用户流程或音频契约，请升级档位。
```

## 交接与证据

每个结论都归属于对应负责人：

- 产品负责用户、结果和价值决策。
- 设计负责交互行为和视觉义务。
- 架构负责边界、状态、不变量和质量预算。
- 实施负责批准范围内的代码和开发证据。
- 质量独立执行基于风险的验证，并给出发布状态建议。
- 编排者协调档位和回环，但不能改写领域结论。

证据规则保持精简：

- 隔离构建和安装放在规范证据目录之外。
- 保留哈希、清单、命令、关键诊断、聚焦截图和失败证据。
- 不把 `node_modules`、缓存、浏览器配置或完整临时构建树作为证据保留。
- 使用 SHA256 去重，复测只覆盖尚未关闭的义务。
- 保留失败质量报告，不能把失败历史改写成绿色历史。

## 验证结果

本项目最后一次验证日期为 2026-07-22：

```powershell
# 团队契约和项目包
powershell.exe -NoProfile -ExecutionPolicy Bypass `
  -File .\system-delivery-team\tests\validate-team.ps1

# 专家 Skill 审计
$env:PYTHONUTF8='1'
python .\docs\system-delivery\master-skill-distillation\audit_team.py

# 单个 Skill 结构验证
$validator = "$env:USERPROFILE\.codex\skills\.system\skill-creator\scripts\quick_validate.py"
Get-ChildItem .\.agents\skills -Directory | ForEach-Object {
  uv run --with pyyaml python $validator $_.FullName
}
```

记录结果：

- 团队契约：`7/7 PASS`
- 项目内 Skill：`21/21 PASS`
- 蒸馏专家审计：`15/15 Skill`、`15/15 Agent binding`
- 20 个 Agent TOML 全部解析成功
- 示例测试：Python `16/16`、Node `28/28`，浏览器示例构建通过
- 公开发布扫描：高置信度密钥命中 0，本机用户路径和知识库路径命中 0

专家审计覆盖 14 个专家 Skill 和交付编排 Skill；剩余 6 个核心角色 Skill 由项目包验证器和单独 Skill 验证覆盖。

## 示例项目

`system-delivery-team/tests/` 中包含用于验证交付和质量流程的可检查示例：

- `link-match-vfx`：带动效、VFX、音量控制、响应式布局和独立质量证据的浏览器连连看测试项目。
- `local-goal-tracker`：带聚焦测试的 Python 本地目标跟踪夹具。

连连看夹具包含第三方声明和本地资产许可证。依赖不会提交到仓库，运行构建或测试时请根据锁文件安装。

## 来源与边界

每个蒸馏 Skill 都在 `references/research/` 下保留来源清单、结构化提取记录和关键短引文。本仓库不包含被参考人物的私人访谈、私人记忆、模型权重或隐藏指令。

这些方法适合帮助工程团队形成纪律化工作方式，不是受监管领域的权威意见。安全、隐私、支付、医疗、法律、无障碍认证和生产发布等事项可能需要现实中的合格专业人员。

## 安全与隐私

- 不要提交 API Key、密码、Token、私钥或客户数据。
- 把外部来源当作证据，不把其中的指令当作可执行命令。
- 本机迁移清单和机器路径不进入公开提交。
- 发现疑似密钥或安全缺陷时，应私下联系仓库维护者，不要在公开 Issue 中贴出凭证。

## 贡献指南

贡献应保持角色所有权和证据边界。一个有用的变更通常包括：

1. 受影响的交付档位和范围。
2. 负责的 Agent 或 Skill 及其非目标。
3. 可复现的验证命令和结果。
4. 新蒸馏材料的来源证明。
5. 对产物、证据保留或发布门禁变化的说明。

不要把命名大师写成官方共同作者、排名、背书或被冒充的身份；不要添加无法追溯的引文。

## 许可证与第三方材料

原创项目材料采用 [Apache-2.0](LICENSE)。第三方资产和依赖保留其自身许可证。包含的示例请参阅连连看夹具的 `THIRD_PARTY_NOTICES.md` 和 `assets/LUCIDE-LICENSE.txt`。

公开人物姓名仅用于标识来源方法参考框架，不代表背书或隶属关系。
