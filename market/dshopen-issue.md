### 插件地址 / Plugin link

`dsh-powertools` · https://github.com/MistRipple/dsh-powertools

### 简短说明 / Summary

`dsh-powertools` v0.6.3 已发布并支持 DSH `0.3.0-rc.3`。请在现有条目的中英文简介中补充 Desktop 侧栏和项目弹窗拖拽文件夹的功能；已有截图可继续作为详情预览。

**中文**

在同一工作区打开多个工程目录并跨目录搜索文件；Desktop 版可把系统文件管理器中的文件夹直接拖入侧栏，或拖入「创建项目 / 管理工程目录」弹窗追加工程目录，单个文件夹直接创建工作区，多个文件夹会预填到「创建项目」面板中一次创建。侧栏还可查看会话用量、诊断 MCP、管理 Skill 和调度。回收与恢复会话需要 JSONL 存储。MCP 探测会连接已配置的服务器，导入 Skill 会访问指定的 GitHub 仓库。改写草稿时，草稿和近期对话会发送给所选模型。

**English**

Open multiple project folders in one workspace and search files across them. On Desktop, drag folders from the system file manager into the sidebar or into the Create project / Manage project folders dialog: one folder becomes a workspace directly, while multiple folders open the Create project panel prefilled as one multi-folder workspace. Explore session usage, diagnose MCP connections, and manage skills and schedules. Session trash and restore require JSONL storage. MCP probes contact configured servers, and skill imports access the selected GitHub repository. Rewriting sends the draft and recent conversation to the selected model.

### 插件实际效果 / Plugin screenshots

「山海商城」工作区在同一文件面板中展开前端、API 和组件库。三个目录各自保留独立仓库。

![多目录工作区文件面板](https://raw.githubusercontent.com/MistRipple/dsh-powertools/v0.6.0/docs/screenshots/multi-folder-workspace.png)

### 补充信息 / Additional details

- npm 软件包：https://www.npmjs.com/package/dsh-powertools/v/0.6.3
- `engines.dsh` 为 `^0.3.0-rc.1 || 0.2.3-alpha.2 || 0.2.2-rc.5`，已实测 DSH `0.3.0-rc.3`，并继续保留旧版兼容；许可证为 MIT。
- 侧栏和项目弹窗的文件夹拖拽仅 Desktop 可用（需要系统提供的文件夹路径桥接）；Web Profile 会提示改用「添加工作区」或「添加文件夹」。
- 原收录、简介与截图审查记录见 #788、#930、#1063。
