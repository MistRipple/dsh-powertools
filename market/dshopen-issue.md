**插件地址 / Plugin link**

`dsh-powertools` — https://github.com/MistRipple/dsh-powertools

**简短说明 / Summary**

查看会话用量，恢复已归档或已回收的会话，诊断 MCP 连接，管理 Skill 与调度，并结合近期对话改写草稿。

Explore session usage, recover archived or deleted sessions, diagnose MCP connections, manage skills and schedules, and rewrite drafts using recent conversation history.

**补充信息 / Additional details**

- Logo: https://github.com/MistRipple/dsh-powertools/blob/main/icon.svg
- 已验证 DSH：0.2.3-alpha.2 与 0.2.2-rc.5（macOS Desktop 与 Web Profile）
- 许可证：MIT
- npm：`dsh-powertools`
- `engines.dsh`：`0.2.3-alpha.2 || 0.2.2-rc.5`
- 插件本身不主动联网。只有用户在界面里操作时才会访问网络或读写文件：MCP 连接测试与工具探测走用户已配置的服务器；Skill 仓库管理会拉取用户添加的 GitHub 仓库；草稿增强调用 DSH 当前所选模型。
- 会话删除只在后端为 `jsonl` 且成功取得单写者租约时，把会话目录移到 Profile 下的 `powertools-session-recovery/` 并写 `manifest.json`，可恢复；运行中或当前进程持有的会话会被拒绝。
- MCP 配置中的凭据通过 DSH 的 `${credential:KEY}` 引用，列表接口不会返回密钥原文。
