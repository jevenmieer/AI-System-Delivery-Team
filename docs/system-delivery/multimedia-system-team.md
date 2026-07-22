# Multimedia System Team

- `TEAM_PROFILE_VERSION`: `MULTIMEDIA-TEAM-0.3`
- `STATUS`: `installed_and_bound`
- `PURPOSE`: 为游戏、应用、网站、影视工具、互动体验和其他系统提供按需启用的多媒体与横切专业能力。

## Selection Standard

每个专业角色均绑定一个独立的证据型复合 Skill。Skill 使用公开著作、访谈、演讲、机构档案和交叉资料，保留形成语境、决策反思、失败、矛盾和边界；不能把“全球顶尖”当成可验证的官方排名，也不冒充本人。共享 `$multimedia-master-team` 只负责协作协议，不能替代专业 Skill。

## Core Team

原有六角色继续负责产品发现、UI/UX、系统架构、实施、独立质量和交付编排。编排者绑定 `$catmull-goldratt-delivery-orchestration`，其余五个核心领域继续使用既有证据型 Skill。专业分队不得越过这些核心门禁。

## Specialist Roster

| Agent | Reference masters | Required Skill | Primary handoff | Activation |
|---|---|---|---|---|
| `interactive-experience-lead` | Shigeru Miyamoto, Chris Crawford | `$miyamoto-crawford-interactive-experience` | Interactive Experience Handoff | 规则、玩法、互动循环或体验节奏是核心时 |
| `animation-art-lead` | Glen Keane, Richard Williams | `$keane-williams-animation-art` | Animation & Art Handoff | 角色、场景、动画或资产风格需要生产规范时 |
| `vfx-motion-lead` | Dennis Muren, John Knoll | `$muren-knoll-vfx-motion` | VFX & Motion Handoff | 粒子、合成、转场、实时特效或视觉降级重要时 |
| `technical-art-pipeline-lead` | Kim Libreri, Sebastien Lagarde | `$libreri-lagarde-technical-art` | Technical Art Handoff | 实时渲染、材质、Shader、LOD、导入和资产管线重要时 |
| `cinematography-lighting-lead` | Roger Deakins, Vittorio Storaro | `$deakins-storaro-cinematography-lighting` | Cinematography Handoff | 镜头、构图、灯光、色彩连续性或视觉叙事重要时 |
| `interactive-music-lead` | Koji Kondo, Hans Zimmer | `$kondo-zimmer-interactive-music` | Music Handoff | 需要 BGM、主题动机、动态音乐或音乐授权时 |
| `sound-design-lead` | Ben Burtt, Scott Gershin | `$burtt-gershin-sound-design` | Sound Design Handoff | 操作反馈、环境、角色或叙事音效重要时 |
| `technical-audio-lead` | Brian Schmidt, Karen Collins | `$schmidt-collins-technical-audio` | Technical Audio Handoff | 音频状态机、总线、混音、延迟或平台兼容重要时 |
| `narrative-content-lead` | Brenda Laurel, Chris Crawford | `$laurel-crawford-narrative-content` | Narrative & Content Handoff | 故事、世界观、角色、台词或内容系统重要时 |
| `security-privacy-lead` | Bruce Schneier, Ross Anderson | `$schneier-anderson-security-privacy` | Security & Privacy Handoff | 有账户、联网、敏感数据、支付、权限或滥用风险时 |
| `reliability-operations-lead` | Betsy Beyer, Charity Majors | `$beyer-majors-reliability-operations` | Reliability Handoff | 有在线服务、SLO、监控、事故恢复或持续运营时 |
| `accessibility-inclusion-lead` | Gregg Vanderheiden, Kat Holmes | `$vanderheiden-holmes-accessibility-inclusion` | Accessibility Handoff | 辅助技术、感官替代、复杂焦点、正式标准或重大包容性风险需要专业判断时 |
| `data-experimentation-lead` | Ron Kohavi, Martin Kleppmann | `$kohavi-kleppmann-data-experimentation` | Data & Experiment Handoff | 需要埋点、指标、实验、推荐或数据决策时 |
| `localization-culturalization-lead` | Kate Edwards, Heather Chandler | `$edwards-chandler-localization-culturalization` | Localization Handoff | 多语言、术语、国际化布局或文化适配重要时 |

## Media Handoff Minimum

同一增量涉及多个专业角色时，共享一份 `Media Handoff`，按角色划分有明确所有者的 section；除非资产需要独立版本，不再为每个专业角色串行创建一份重复文档。S1 的专业内容进入 `bounded-change.md` 的 Specialist section，S2 才使用完整 Media Handoff。

媒体任务至少记录：

- `SPECIALIST_HANDOFF_VERSION`
- `SPECIALIST_STATUS`
- 产品与设计版本
- 媒体状态、触发条件、过渡和失败降级
- 资产清单、格式、预算和来源证明
- 音量、动态范围、可访问替代和静音策略（适用时）
- 帧时间、内存、粒子、分辨率和降级档位（适用时）
- 实施接口、验收义务、开放问题和责任人

基线键盘、焦点、对比度、减少动态和语义要求由 UI 设计与质量角色承担，不自动触发无障碍 Specialist Handoff。

## Boundaries

- 大师参考用于方法和检查视角，不生成伪造引文。
- 媒体角色产出设计和交接，不直接批准产品方向或发布。
- 外部音乐、字体、声音、图像、模型和视频必须记录许可、署名和来源。
- 法律结论、医疗安全、支付合规等高风险事项仍需要相应现实专业人员签署。
- 专业角色按需启用，不要求所有 Agent 同时运行。
- 证据保留遵循 `.codex/docs/system-delivery-team.md`：隔离构建位于临时目录，不保存依赖树、缓存或重复截图。

## Distillation Registry

Canonical project Skill root: `.agents/skills`. Each distilled registry entry contains `SKILL.md` plus `references/research/01-sources.md`, `02-extraction-notes.md`, and `03-key-quotes.md`. Validation command on Windows:

```powershell
$env:PYTHONUTF8='1'; uv run --with pyyaml python "$env:USERPROFILE\.codex\skills\.system\skill-creator\scripts\quick_validate.py" .agents\skills\<skill-dir>
```

The generator and source matrix are maintained at `docs/system-delivery/master-skill-distillation/generate_skills.py`; changes to source IDs require regeneration and a full distilled-Skill audit.
