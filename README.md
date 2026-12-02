# DSH 工具箱

DSH PowerTools 是一个 DeepSeek Harness 插件。通过侧栏「工具箱」或「插件 → DSH 工具箱」管理会话、MCP 与凭据、Skill 与指令文件、后台任务与定时调度。发送按钮左边的增强图标可直接改写输入框里的草稿。DSH 可以直接加载本地源码目录。

![工具箱概览：会话统计、日期趋势与工作区 Token 分布](https://raw.githubusercontent.com/MistRipple/dsh-powertools/main/docs/screenshots/toolbox-overview.png)

## 安装

在源码目录安装依赖一次，再用 DSH 的插件命令链接此目录。`index.js` 和 `client.js` 可直接加载。

```sh
npm ci
dsh plugin --profile desktop add "link:$PWD"
```

- **Desktop** 先完成首次启动，再完全退出并执行上述命令，随后重开应用。Desktop 菜单可启用其自带的 `dsh` 命令。
- **Web Profile** 将命令里的 `desktop` 改为 `web`，然后用 `dsh web` 启动或重启。首次运行的预览版说明需要点击「继续」。
- **Windows 路径** 使用完整盘符路径，例如 `dsh plugin --profile desktop add "link:C:\code\dsh-powertools"`。
- **更新** 在 DSH 插件市场查看并安装工具箱更新。通过本地链接安装时，更新源码并重启对应 DSH 进程即可。移动源码目录后，需要用新路径重新链接。
- **卸载** 在「插件」移除工具箱，或运行 `dsh plugin --profile web remove dsh-powertools`。Desktop 命令将 `web` 改为 `desktop`，并在应用完全退出后执行。MCP 配置和 Skill 都由 DSH 持久化，可以继续在 DSH 中使用。

安装后，从侧栏打开「工具箱」。再切到一个可编辑会话，确认发送按钮左边有同尺寸的纯色圆形增强按钮。Desktop 安装命令及 Profile 隔离见 [DSH Desktop 文档](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.3-alpha.2/apps/desktop/README.zh.md)。

## 对话中的上下文

在已有消息的对话顶部选择「上下文」。标签折叠时，从同一行的「…」打开。

![上下文面板：窗口占用、请求占用趋势与累计构成](https://raw.githubusercontent.com/MistRipple/dsh-powertools/main/docs/screenshots/context-panel.png)

- **会话概况**汇总轮次、步骤、模型回复和工具调用次数。一次用户提问可以触发多步模型请求与工具调用。
- **窗口占用**用环图显示下次请求预计占用的窗口比例，旁边列出预计用量、剩余空间和总容量。仅有最近一次实报时会标明来源。窗口容量未知时，仅显示可用读数。
- **内容构成**按估算用量从高到低排列系统提示词、工具定义和对话消息。三条横条共用一个百分比刻度，可直接比较大小。
- **请求占用趋势**展示最近 16 次已结算请求的输入 Token。悬停、点击或用键盘聚焦数据点可查看请求编号、轮次和准确读数。重试单独计入，缺少读数的位置保留断点。
- **请求对比**列出最近读数、最低、峰值、平均值、区间和上报覆盖率。选择最大请求或相邻请求间的最大变化，可在趋势图定位对应读数。
- **累计 Token 和轮次耗时**按当前会话自身的请求用量和已计时轮次绘图。缓存、推理或模型响应阶段有足够记录时才拆分。累计覆盖整段会话，分叉前继承的记录不重复计入。
- **常用工具**列出调用最多的五种工具。**上下文事件**汇总压缩、剪枝、运行时上下文更新与模型切换，列出最近五条及其时间。

## 对话中的编队

在对话顶部选择「编队」，空间不足时从「…」打开。从子 Agent 会话进入也能看到同一编队。

![编队面板：成员关系、协作动态、成员详情与共享任务](https://raw.githubusercontent.com/MistRipple/dsh-powertools/main/docs/screenshots/team-panel.png)

- **编队概况**汇总成员数、运行状态、层级和协作事件数。
- **成员关系**支持搜索和仅查看运行中的成员。选中成员可查看分工、上下级关系、模型、轮次、步骤、已记录的 Token 和负责的任务，也可打开对应会话。
- **协作动态**按时间显示编队成员之间的消息、回报和委派，可按事件类型和参与成员筛选。选中事件可查看发送方、接收方及日志中保存的正文。列表最多展示最近 200 条，并标示已记录的总数。
- **成员 Token 分布**显示有用量记录的成员在已知总量中的占比。**共享任务**按待处理、进行中和已完成列出任务及负责人。

打开标签期间自动更新，也可以点「刷新编队」。会话打开后会在空闲时预读一次编队，首次切换通常无需等待。

## 会话徽章与右键删除

「工具箱 → 会话」在每行标题下显示工作区徽章，同一工作区使用一致的配色，最多六个工作区可分配不同颜色。「工作区未登记」徽章标记工作目录找不到对应工作区的记录。悬停可查看原工作目录，也可以用「工作区 → 工作区未登记」筛选。目录仍存在时，展开会话即可「重新添加原工作区」。没有工作区归属和工作目录的记录显示灰色「未分组」徽章。

右键点击 DSH 侧栏中的会话，或打开该行的「…」菜单，选择「删除会话」。确认框会显示目标名称、会话 ID 和关联的子 Agent 会话数。删除成功后，提示可复制恢复目录。运行中、仍被当前 DSH 进程持有或存储格式不支持回收的会话会显示原因。

## 数据概览

- **概览** 打开工具箱默认展示最近 30 天的会话数、Token 总量、平均轮次耗时和工具错误。日期趋势可切换这四项指标，选择日期查看数值。旁边的圆环按工作区拆分已记录的 Token 用量，图例显示前四个工作区的用量与占比，其余合并为「其他」。在「会话排行」选择「工具调用次数」，可比较各会话的调用量，包括零调用的会话。展开会话可查看每种工具的调用次数、成功返回数和错误返回数。默认展示前 12 个会话，支持查看当前筛选范围内的全部匹配项。时间范围和工作区位于工具栏，指定日期、Provider 和模型位于「筛选」。下方的分组明细用横条比较当前范围内的 Token 用量，默认列出用量最高的六组，可查看全部、展开单组，或按最新日期浏览。摘要、趋势和明细使用相同的筛选条件。统计覆盖最近创建的 200 个会话，每个会话最多读取 5,000 条自身事件。日期按会话首条可见事件在浏览器时区归组，缺少事件时间时取创建日期。较长范围按月或按年汇总。平均耗时按有计时的轮次加权，Token 按请求所用模型归属。日期未知的会话可在分组明细核对。Fork 继承的事件不重复计入。
- **Token 与耗时构成** 展开概览的「统计明细」可看当前筛选范围的累计双环。展开排行中的一个会话，或在其执行时间线选择「会话统计」，可看单会话双环。Token 采用请求上报的用量，覆盖缓存读写、输入和输出，能区分的推理 Token 单独列出。耗时采用起止时间均有记录的轮次，展示模型响应阶段、工具调用至返回和其余轮次时间。并行工具的重叠区间只计一次，有可靠流时间戳时可进一步区分推理内容、回复内容和工具参数的接收时间。
- **执行时间线** 从会话行详情或概览的会话排行打开。先显示事件类型、时间和序号，展开才读取正文片段与追溯信息。事件类型选「工具」可查看本会话的逐工具统计和调用事件，较早的会话也可从这里查看。关联会话中可跳转到 Fork 或子 Agent。
- **环境** 在「Agent 预设」和「工作区健康」间切换。展开预设可查看插件启用状态、组合故障和保留的组合。工作区行显示目录状态、会话数量和最近更新，展开可查看路径及存储占用，也可直接带着工作区筛选跳到会话列表。
- **调度日历** 在「任务与调度」打开日历，切换周/月并选择日期。下方可切换当日记录、即将触发和投递回执，日期与时间统一按浏览器时区显示。每项调度最多读取最近 20 条已保留回执。回执表示任务已投递到目标会话，执行结果由目标会话提供。
- **MCP 连接诊断** 展开服务器后查看连接、重试、授权和清理结果。按需打开「诊断历史」，查看详情展开期间本页面观察到的最近 32 条状态变化与探测结果。

## 验收步骤

1. **布局与无感大数据量浏览** 在侧栏与「插件 → DSH 工具箱」两处入口切换会话、MCP、Skill 和任务与调度。切换 DSH 亮色和暗色主题，缩窄 Web 窗口。界面不展示任何常驻诊断徽章或版本号噪音，而是由带实时计数的可点击分段标签、搜索框、精简筛选器与静默旋转刷新图标组成；桌面宽度下滚动长列表时顶栏吸顶，滚动触底前通过 `IntersectionObserver` 自动无感加载后续批次（无手动翻页按钮）；操作反馈采用右下角自动淡出的悬浮轻提示，不推挤列表布局。
2. **会话** 在隔离工作区发送一条测试消息，打开「工具箱 → 会话」。通过顶部 `未归档` / `已归档` / `子 Agent` 分段标签直接切换视图并查看对应数量，可按标题、ID 或正文搜索，并按工作区筛选。排序方式包括最近活跃、按工作区、最早创建、占用最大和子会话最多。按工作区排序时，沿用工作区列表顺序，组内保留置顶优先和最近活跃顺序，正文搜索时沿用命中顺序。未分组和工作区未登记的会话排在末尾。悬停任意会话行即可在行尾**一步打开、置顶、归档、恢复或删除**；展开抽屉支持一键复制 Markdown、下载 `.md` 或原生 `.zip` 归档。含子 Agent 的主会话在行上显示 `N 子会话` 角标，展开后可查看工作目录与限高折叠的子 Agent 清单。无需切换模式，直接在行首勾选复选框（支持 `Shift` 连选）即在底部浮现悬浮批量操作条，可一键全选、仅选可删项、批量归档恢复或批量关联清理（自动跳过运行中或当前进程持有的会话），将目标会话与所有递归关联子 Agent 一并移至 Profile 下的可恢复目录（含 `manifest.json`）。会话工具栏旁的回收站入口可以按批次恢复单个主会话及其子 Agent，或恢复整批记录。恢复会核对原 JSONL 存储位置，不覆盖现有目录，冲突时保留备份供重试。
3. **MCP 与凭据** 通过顶部 `全部` / `已连接` / `异常` / `已停用` 分段标签与来源筛选定位服务器，搜索框同时匹配服务器名与已探测工具名。用户配置的服务器可在**行尾开关一步启停**，悬停行尾也可一键触发连接测试。用「表单录入」新增本地 `stdio` 服务器，或用「JSON 录入」粘贴 `streamable-http` / `mcpServers` 配置片段并互相同步。探测工具较多时默认展示前 24 个并提供行内工具名过滤与展开滚动容器。正常和停用条目默认收起，启用后等待凭据等异常默认展开。点击「凭据管理」可维护仅写不读的 DSH 凭据（`$DSH_HOME/.credentials.yaml`，绝不回显明文，仅展示来源与脱敏预览），支持查询环境变量状态、新增/更新/移除、一键复制 `${credential:KEY}` 引用，并在 MCP 表单中直接下拉插入已有凭据。
4. **Skill 与指令文件** 可编辑的项目与个人 Skill 始终置顶展示，顶部通过 `全部` / `可编辑` / `项目` / `个人` / `只读` 分段标签及调用权限筛选。导入包含 `SKILL.md`、自定义 YAML 字段和随附文件的目录后，展开对应行即可**直接勾选切换「模型调用 / 手动调用」**，或点击预览/编辑修改正文与描述，自定义字段与随附文件完整保留。移除时确认名称并可在悬浮提示中复制恢复目录。打开「仓库管理」添加 GitHub 仓库，支持按安装状态（全部 / 仅未安装 / 已安装）和关键词筛选并无感滚动浏览大量仓库 Skill。通过工具箱从仓库安装的 Skill 会记录来源版本。刷新仓库后，检测到更新的 Skill 可以查看本地改动、上游改动和文件差异。旧安装可在仓库列表中选择同名 Skill，比较当前本地和上游内容。打开「指令文件」按当前工作区自动扫描个人与项目目录链上的 `AGENTS.md` / `CLAUDE.md` / `*.local.md`，支持预览、创建、带修订号校验的安全编辑与可恢复移除。
5. **任务与调度** 切换至「任务与调度」标签页，统一查看宿主中的后台异步任务（`jobs`）与定时调度（`schedule`）。通过 `全部` / `后台任务` / `定时调度` 分段标签与状态筛选快速定位；后台任务支持跳转所属会话、查看末尾 16 KiB 实时输出、停止运行中任务或清除已结束记录；定时调度支持行尾开关一键暂停/恢复、立即触发一次、查看投递历史、删除单条或一键清理全部已结束任务。
6. **增强** 在会话里输入多行纯文本草稿，点击发送键左边的增强图标。请求期间图标旋转，再点一次可取消。成功后在输入框中检查改写结果，点击撤销图标可恢复原文。分别在请求中继续编辑或切换会话，确认随后返回的结果没有覆盖草稿。确认内容后，手动发送。

## 版本与接口

2026-11-24 核对的两条官方渠道是 **Alpha `0.2.3-alpha.2`** 和 **Stable `0.2.2-rc.5`**。Stable 更新源、官网默认安装包和 npm `latest` 都指向 `0.2.2-rc.5`，其 GitHub Release 及 SemVer 仍为 RC。上游当时没有发现已发布的无预发布后缀版本。参见 [Alpha Release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.3-alpha.2)、[RC Release](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5)、[macOS Stable 更新源](https://download.deepseek.com/dsh-desk/feeds/mac-arm64/stable-mac.yml)、[Windows Stable 更新源](https://download.deepseek.com/dsh-desk/feeds/win-x64/stable.yml)。

`engines.dsh` 精确接受这两个版本。两条目标的 DSH 使用 SemVer `includePrerelease: true`，项目测试另外检查了默认语义，且验证相邻未验证版本被拒绝。未来版本需要重新核对接口后再扩大范围。参见 [Alpha 兼容检查](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.3-alpha.2/packages/boot/app-boot/src/plugin-compatibility.ts) 和 [RC 兼容检查](https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.2.2-rc.5/packages/boot/app-boot/src/plugin-compatibility.ts)。

| 功能 | 两条发行线共用接口 |
| --- | --- |
| 前端 | `main`、`sidebar.panellist`、`plugins.bundle.config`、`conversation.input.activity`、`shell.overlay`；原生会话菜单通过 `contextMenus` 扩展。 |
| 会话 | `sessionPersistence.list()` + `sessions` + `agents` 拉取全量会话（含 `origin: 'subagent'` 与 `parentSession` 关联树）；`sessionQuery` 提供正文全文检索（FTS5 优先，未开启时回退无锁 `readSession` 扫描）；`open(id, 'write')` 校验单写者租约后按 `location` 关联移入 Profile 恢复目录；Workspace Registry 提供置顶、归档、恢复和活动检查；原生 `/api/session.markdown` 与 `/api/session.export` 提供导出 |
| MCP 与凭据 | `mcpManager` 管理连接和探测；`settings.mutate` 按修订号更新 Profile 配置；`credentials` 提供仅写不读的 `describe` / `set` / `unset` 凭据管理 |
| Skill 与指令 | `skills` 的发现结果及调用策略（用活动会话或默认 preset scope 获取目录）；按 DSH 指令发现链安全读写 `AGENTS.md` / `CLAUDE.md` |
| 任务与调度 | `jobs` 跨会话汇总后台任务、读取末尾输出、停止与清理；`schedule` 列出/启停/手动触发/查看投递历史与删除定时调度 |
| 增强 | DSH 所选模型的 `llm.stream`。原生输入编辑器按草稿修订号应用替换和撤销 |

会话列表同时汇总前端 `sessionController` 与宿主 `sessionPersistence.list()`，因此可完整展示所有持久化会话及子 Agent 记录（`origin: 'subagent'`），并按 `parentSession` 递归建立多级关联。删除不写死存储路径：仅在 `location.kind === 'jsonl'`、通过单会话目录安全校验、且对目标及全部关联子 Agent 成功获取并释放 `sessionPersistence.open(id, 'write')` 单写者租约后，才将各会话目录整体移至 `<profileDir>/powertools-session-recovery/` 并写入 `manifest.json`；若会话正在运行、被当前进程打开持有或后端为 SQLite（未暴露单会话文件位置），则明确拒绝并提示原因。独立分支会话（`origin !== 'subagent'`）与工作区文件均受保护。

Magi Code 的会话导航、MCP 表单与 JSON 切换，以及 Skill 仓库与安装库流程用于交互参考。插件使用 DSH 宿主接口。工具箱与常用操作图标沿用 Magi Code 分发的 Lucide 图形，许可证见 `licenses/`。参见 [Magi 设置界面](https://github.com/MistRipple/magi-code/blob/4d5d1b176cbca16489e63e13be7718bb09793414/web/src/components/SettingsPanel.svelte)、[MCP 与 Skill](https://github.com/MistRipple/magi-code/blob/main/crates/magi-api/src/routes/mcp_skills_repos.rs) 和 [会话生命周期](https://github.com/MistRipple/magi-code/blob/main/crates/magi-api/src/routes/sessions.rs)。

## 运行记录

macOS 27.2.1 arm64 上实测两条渠道的官方签名 **Desktop**（内置 DSH 与 pnpm）和 **Web Profile**（官方 `@deepseek-ai/dsh`、Node 26.13.1、Chrome）。macOS 表中结果覆盖两个 Profile，均从 `link:` 加载工具箱 `0.2.0` 源码。测试使用临时 DSH Home、Agents Home 及工作区，使用真实 `stdio` 和 `streamable-http` 传输，模型使用 localhost 上的 Messages API 替身。模型替身用于验证实际发给模型的消息、草稿替换和撤销。改写措辞取决于所选模型。

| 平台 × 渠道 | 安装 | Host 和前端加载 | 会话 | MCP | Skill | 增强 |
| --- | --- | --- | --- | --- | --- | --- |
| macOS arm64 · Alpha `0.2.3-alpha.2` | 通过 | 通过 | 全量列表（含子 Agent）、分页、排序、打开、归档恢复、单条与批量关联回收及驻留拦截通过 | 两种传输、工具筛选与凭据脱敏通过 | 置顶排序、筛选、导入、预览、一键编辑、独立权限、仓库安装及回收通过 | 纯色圆形按钮、会话上下文注入、直接替换、撤销、失败和竞态通过 |
| macOS arm64 · Stable `0.2.2-rc.5` | 通过 | 通过 | 全量列表（含子 Agent）、分页、排序、打开、归档恢复、单条与批量关联回收及驻留拦截通过 | 两种传输、工具筛选与凭据脱敏通过 | 置顶排序、筛选、导入、预览、一键编辑、独立权限、仓库安装及回收通过 | 纯色圆形按钮、会话上下文注入、直接替换、撤销、失败和竞态通过 |
| Windows x64 · Alpha `0.2.3-alpha.2` | 未验证 | 未验证 | 未验证 | 未验证 | 未验证 | 未验证 |
| Windows x64 · Stable `0.2.2-rc.5` | 未验证 | 未验证 | 未验证 | 未验证 | 未验证 | 未验证 |

增强回归覆盖亮暗主题下的实心底色、与原生发送键相同的圆形轮廓和尺寸，以及悬停、禁用、加载动画、减少动态效果、直接替换、撤销、取消和过期响应保护。

十六项单元测试通过，包括 Windows 参数分隔、跨平台只读打开标志、MCP 传输切换与凭据响应清理、仅写不读凭据管理与缺失引用排序、后台任务与定时调度控制及冲突校验、工作区指令文件链发现与可恢复移除、跨会话正文全文检索与置顶、增强会话上下文提取与最低思考档位选择、全量会话含多级子 Agent 单条与批量关联删除及模型超时。带无预发布后缀的正式版、Windows 和 macOS Intel 实机均未验证。

## 已知限制

- 会话删除采用可恢复回收机制，仅支持 `location.kind === 'jsonl'` 的已落盘且未被占用的会话；正在运行、正被当前 DSH 进程打开持有写句柄、尚未落盘或使用 SQLite 后端的会话会被安全拒绝。删除主会话时会递归关联删除全部 `origin: 'subagent'` 子 Agent 记录，但不会误删独立分支会话或工作区文件。
- 继承和插件注册的 MCP 条目保留来源所有权，可按宿主能力探测和重连。其启停及移除由来源管理。宿主对插件注册项未公开传输方式，工具箱显示「传输方式未公开」。OAuth 授权仍在 DSH 的原生界面处理。新建条目从停用状态开始。
- Skill 写入支持 DSH 发现的标准项目和个人目录。内置、插件、自定义目录及符号链接条目按只读处理。可编辑的文件型 Skill 显示原始 Markdown。只读提供者的预览显示宿主返回的正文。导入只接受常规目录、普通文件及最多 500 项、32 MiB 的目录内容。权限独立保存在 `disable-model-invocation` 和 `user-invocable`，两项关闭的 Skill 仍可在工具箱管理。
- 仓库管理支持 GitHub HTTPS 仓库，需本机 Git 与网络。刷新更新的是仓库目录，已安装的 Skill 是独立副本。
- 增强复用当前会话正在使用的主对话模型（未初始化时回退到 DSH 默认模型），优先通过 `llm.prepareCall` 选择该路由的最低思考档位以降低延迟。支持 32 KiB 内的纯文本草稿；带原生内联引用、引用块或斜线指令的草稿不可增强。改写请求按原顺序带上当前会话最近四组用户发言和对应的最近助手回复，最后一条是待改写的草稿。只提取对话正文；较长消息保留首尾，用户发言最多 1600 个字符，助手回复最多 2400 个字符。模型请求上限 45 秒。自动替换前会核对会话及原生草稿修订号；撤销按钮提示实际使用的模型与参考上下文条数，用户继续编辑后可使用原生编辑器的撤销历史。

## 从源码重现

需要满足目标 DSH 的 Node 版本要求，测试通过的版本是 Node `26.13.1`。Web Profile 安装另需 `pnpm`。端到端测试使用本机 Chrome，可通过 `DSH_CHROME_CHANNEL` 改用已安装的其他 Chromium 渠道。

```sh
npm ci
npm test
npm run smoke -- /absolute/path/to/dsh/lib/bin.js 0.2.3-alpha.2
npm run smoke -- /absolute/path/to/dsh/lib/bin.js 0.2.2-rc.5
```

每个 `smoke` 参数中的路径应指向对应 npm 安装的 `@deepseek-ai/dsh` CLI，测试会核对声明的实际版本、把源码链接到新 Profile 并运行本地隔离夹具。可设 `DSH_KEEP_FIXTURES=1` 保留测试数据以定位问题。

设置 `DSH_SMOKE_ENHANCE_ONLY=1` 可单独运行增强回归。设置 `DSH_SMOKE_SESSIONS_ONLY=1` 可验证到会话回归结束。

macOS 的 Desktop 测试可指定官方 `.app` 路径和其中自带的 `dsh` 命令。测试单独创建 Electron 用户数据与 Desktop Profile。

```sh
DSH_DESKTOP_APP="/Applications/DeepSeek Harness.app" npm run smoke -- \
  "/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" 0.2.3-alpha.2
```
