window.__ModuleLoader__.load({
  id: 'dsh-powertools',
  factory(require) {
    const React = require('react')
    const { Button, FileTypeIcon, GuideArtworkFiles, IconChevronRightOutlineRegular, writeClipboard } = require('@deepseek-ai/dsh-client-ui-primitives')
    const { createElement: h, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } = React
    const PANEL = 'dsh-powertools'
    const SESSION_LOCALE = `${PANEL}.sessions`
    const PROJECT_LOCALE = `${PANEL}.projects`
    const projectLocales = {
      zh: {
        create: '创建项目', manage: '管理工程目录', name: '项目名称', folders: '工程目录', add: '添加文件夹',
        namePlaceholderDefault: '留空默认使用「{name}」', namePlaceholderMulti: '多个工程目录须填写项目名称',
        namePlaceholderEmpty: '输入项目名称（单目录可留空）', multiNameRequired: '包含多个工程目录时，请输入项目名称。',
        nativeRoot: '原生根目录', remove: '移除 {name}', duplicate: '此文件夹已经添加。',
        writable: '允许此项目的会话写入工程目录', accessNote: '写入权限的更改适用于之后启动的操作。',
        browse: '选择工程目录', useFolder: '勾选当前目录', addSelected: '添加已选（{count}）',
        selectFolder: '勾选 {name}', alreadyAdded: '已添加', selectedCount: '已选 {count} 个目录',
        clearSelected: '清空', filterFolders: '筛选当前目录…', noMatchFolders: '当前目录没有匹配的文件夹。',
        parentDir: '上一级目录', editPath: '输入路径', path: '文件夹路径',
        go: '前往', back: '返回项目', closePicker: '关闭目录选择器', home: '个人目录', showHidden: '显示隐藏文件夹',
        emptyFolder: '此处没有可显示的子文件夹。', truncated: '仅显示部分目录。可以输入完整路径前往。',
        loading: '正在读取目录…', choosing: '正在打开文件夹选择器…', reading: '正在读取项目…', saving: '正在保存…', saved: '工程目录已保存。',
        cancel: '取消', close: '关闭', save: '保存', retry: '重试', openFailed: '项目已创建，请从侧栏打开。',
        dropTitle: '松开以添加工作区', dropHint: '拖入一个文件夹直接创建；拖入多个文件夹会预填到创建项目面板。',
        dropFoldersOnly: '仅支持将文件夹拖入左侧栏作为工作区。', dropUnsupported: '当前环境无法读取拖入文件夹的本地路径，请改用「添加工作区」。',
        dropFailed: '创建项目失败。',
        dropFolderTitle: '松开以添加文件夹', dropFolderHint: '支持一次拖入多个文件夹',
        dropFolderTip: '也可以把文件夹直接拖到此处。',
        dropFolderOnly: '仅支持将文件夹拖入工程目录列表。',
        dropFolderUnsupported: '当前环境无法读取拖入文件夹的本地路径，请改用「添加文件夹」。',
        filesTitle: '文件', filesGuideTitle: '浏览文件', filesGuideDesc: '查看和搜索当前项目下全部工程目录的文件',
        filesSearch: '搜索文件名或路径…', filesToggleSearch: '搜索文件', filesRefresh: '刷新文件树',
        filesShowHidden: '显示隐藏文件', filesEmpty: '当前目录为空', filesNoRoots: '当前会话没有关联的工程目录。',
        filesMissing: '目录不存在或不可访问', filesSearching: '正在搜索文件…', filesNoMatches: '没有匹配的文件。',
        filesTruncated: '仅显示部分结果，请输入更精确的关键词。', filesCopyPath: '复制路径', filesCopied: '已复制路径',
      },
      en: {
        create: 'Create project', manage: 'Manage project folders', name: 'Project name', folders: 'Project folders', add: 'Add folder',
        namePlaceholderDefault: 'Defaults to "{name}" if left blank', namePlaceholderMulti: 'Project name is required for multiple folders',
        namePlaceholderEmpty: 'Enter project name (optional for a single folder)', multiNameRequired: 'Enter a project name when linking multiple folders.',
        nativeRoot: 'Native root', remove: 'Remove {name}', duplicate: 'This folder is already in the project.',
        writable: 'Allow sessions in this project to write to these folders', accessNote: 'Changes to write access apply to new operations.',
        browse: 'Select project folders', useFolder: 'Select current folder', addSelected: 'Add selected ({count})',
        selectFolder: 'Select {name}', alreadyAdded: 'Added', selectedCount: '{count} selected',
        clearSelected: 'Clear', filterFolders: 'Filter folders here…', noMatchFolders: 'No matching folders here.',
        parentDir: 'Parent folder', editPath: 'Enter path', path: 'Folder path',
        go: 'Go', back: 'Back to project', closePicker: 'Close folder picker', home: 'Home folder', showHidden: 'Show hidden folders',
        emptyFolder: 'There are no visible subfolders here.', truncated: 'Only some folders are listed. Enter a full path to go there directly.',
        loading: 'Loading folders…', choosing: 'Opening folder picker…', reading: 'Loading project…', saving: 'Saving…', saved: 'Project folders saved.',
        cancel: 'Cancel', close: 'Close', save: 'Save', retry: 'Retry', openFailed: 'The project was created. Open it from the sidebar.',
        dropTitle: 'Drop to add a workspace', dropHint: 'One folder is added directly; multiple folders open in Create project.',
        dropFoldersOnly: 'Only folders can be dropped in the sidebar to create a workspace.', dropUnsupported: 'Folder paths are unavailable in this environment. Use Add workspace instead.',
        dropFailed: 'Could not create the project.',
        dropFolderTitle: 'Drop to add folders', dropFolderHint: 'You can drop multiple folders at once',
        dropFolderTip: 'You can also drag folders here.',
        dropFolderOnly: 'Only folders can be dropped into the project folder list.',
        dropFolderUnsupported: 'Folder paths are unavailable in this environment. Use Add folder instead.',
        filesTitle: 'Files', filesGuideTitle: 'Browse files', filesGuideDesc: 'Explore and search across all folders in this project',
        filesSearch: 'Search files by name or path…', filesToggleSearch: 'Search files', filesRefresh: 'Refresh file tree',
        filesShowHidden: 'Show hidden files', filesEmpty: 'Folder is empty', filesNoRoots: 'No project folders are linked to this session.',
        filesMissing: 'Folder is missing or inaccessible', filesSearching: 'Searching files…', filesNoMatches: 'No matching files.',
        filesTruncated: 'Showing partial results. Refine your search for more.', filesCopyPath: 'Copy path', filesCopied: 'Path copied',
      },
    }
    const sessionLocales = {
      en: {
        teamActivity: 'Collaboration activity', teamActivityDetail: 'Event details', teamAll: 'All', teamMessage: 'Message', teamReport: 'Report', teamDelegation: 'Delegation',
        teamFrom: 'Sender', teamTo: 'Recipient', teamFilterMember: 'Only this member', teamClearMember: 'Clear member filter', teamRunningOnly: 'Running only',
        teamEventCoverage: '{shown} shown · {total} recorded', teamEventPartial: 'Some collaboration logs are unavailable.', teamNoEvents: 'No matching events in the records shown.',
        teamEventLoading: 'Loading event…', teamEventExcerpt: 'Excerpt', teamEventNoText: 'This event has no recorded text.', teamEventSource: 'Open source conversation',
        teamEventStep: '{count} steps', teamEventCount: '{count} events', teamMemberEvents: 'Participation', teamLastModel: 'Last model', teamSteps: 'Steps',
        teamUsage: 'Token usage by member', teamUsageNoData: 'No verifiable member token usage yet.', teamCoverage: '{known} of {total} members reported · {tokens} tokens', teamOthers: 'Other members',
        teamTab: 'Agent team', teamOverview: 'Team overview', teamTree: 'Member hierarchy', teamDetail: 'Member details', teamTasks: 'Shared tasks',
        trajectoryTab: 'Trajectory', trajectoryMode: 'Trajectory view', trajectoryReadable: 'Readable view', trajectoryOriginal: 'Original DSH view',
        trajectoryLoading: 'Loading trajectory…', trajectoryUnavailable: 'Trajectory data is unavailable.', trajectoryEmpty: 'There are no recorded steps yet.',
        trajectoryTurn: 'Turn {n}', trajectoryOther: 'Activity outside a turn', trajectorySteps: '{count} steps', trajectoryCalls: '{count} tool calls',
        trajectoryQuestion: 'User message', trajectorySteering: 'Follow-up instruction', trajectoryStep: 'Step {n}', trajectoryReply: 'Model reply',
        trajectoryWorking: 'In progress', trajectoryDone: 'Completed', trajectoryFailed: 'Failed', trajectoryStopped: 'Stopped', trajectoryBlocked: 'Blocked',
        trajectoryIncomplete: 'Partial record', trajectoryMaxTokens: 'Output limit reached', trajectoryReasoning: 'Reasoning details',
        trajectoryTool: 'Tool call', trajectoryRequestDetail: 'Model request details', trajectorySubcalls: 'Nested calls ({count})',
        trajectoryAssistantDetail: 'Assistant step details', trajectoryPromptDetail: 'Prompt and tools', trajectoryInspectError: 'Could not open this record’s details.',
        trajectoryCompactionDetail: 'Compaction details',
        trajectoryRead: 'Read file', trajectoryGlob: 'Find files', trajectoryGrep: 'Search text', trajectoryWrite: 'Write file', trajectoryEdit: 'Edit file',
        trajectoryAttachments: 'Attachments: {count}', trajectoryContext: 'Context update', trajectoryCompaction: 'Context compaction',
        trajectoryShowOlder: 'Show earlier records', trajectoryLoadOlder: 'Load earlier records', trajectoryLoadingOlder: 'Loading earlier records…',
        trajectoryLoadError: 'Could not load earlier records.', trajectoryFocusMissing: 'This call is outside the records shown.',
        teamMembers: 'Members', teamLevels: 'Levels', teamStatus: 'Member status', teamRunning: 'Running', teamInactive: 'Inactive', teamUnknown: 'Unknown',
        teamUnavailable: 'Unavailable', teamCorrupt: 'Invalid record', teamUnsupported: 'Unsupported', teamLead: 'Lead agent', teamChild: 'Subagent', teamCurrent: 'This session',
        teamTitle: 'Conversation', teamParent: 'Parent agent', teamChildren: 'Direct reports', teamRole: 'Role', teamOpen: 'Open conversation', teamRefresh: 'Refresh team', teamLoad: 'Loading team…',
        teamEmpty: 'This agent has no recorded subagents yet.', teamPartial: 'Some team records are unavailable. Counts reflect the members shown.', teamPartialTop: 'Parent record unavailable',
        teamSearch: 'Find a member', teamNoMatch: 'No members match this search.', teamDescription: 'Assignment', teamAssigned: 'Assigned tasks',
        teamPending: 'Pending', teamInProgress: 'In progress', teamCompleted: 'Completed', teamUnassigned: 'Unassigned', teamBoardPartial: 'Some shared tasks could not be loaded.', teamTaskEmpty: 'No shared tasks yet.', teamBlocked: 'Blocked',
        contextCostsTitle: 'Session totals', contextCostsSubtitle: 'Usage across requests and time across measured turns',
        contextCostTokenTitle: 'Total tokens', contextCostTimeTitle: 'Total time',
        contextCostTokenComposition: 'Token breakdown', contextCostTimeComposition: 'Time breakdown',
        contextCostTimeUnit: 'turn time', contextCostRefresh: 'Refresh session statistics',
        contextCostLoading: 'Loading session statistics…', contextCostRefreshing: 'Updating session statistics…',
        contextCostReadFailed: 'Could not load session statistics.', contextCostUncachedInput: 'Uncached input',
        contextCostCacheRead: 'Cache reads', contextCostCacheWrite: 'Cache writes',
        contextCostUnspecifiedInput: 'Unspecified input', contextCostReasoningOutput: 'Reasoning output',
        contextCostOtherOutput: 'Other output', contextCostUnspecifiedOutput: 'Unspecified output',
        contextCostUnattributed: 'Unattributed', contextCostToolTime: 'Tool execution',
        contextCostModelTime: 'Model response', contextCostModelOtherTime: 'Other model time',
        contextCostReasoningTime: 'Reasoning stream', contextCostTextTime: 'Reply stream',
        contextCostToolArgsTime: 'Tool argument stream', contextCostOtherTime: 'Other turn time',
        contextCostCacheHitRate: 'Input cache hit rate', contextCostCoverageLimit: 'Totals cover the first 5,000 events belonging to this session.',
        contextCostMissingTokenTotals: '{count} requests lack a verifiable total.', contextCostTimedCoverage: 'Measured {timed} of {total} turns.',
        contextCostMissingStreamTimes: 'Stream phase timings unavailable. Model time is shown as a whole.', contextCostNoTiming: 'No complete turn timings yet.',
        contextCostZeroTokens: 'Recorded usage is zero.', contextCostNoTokenTotal: 'No verifiable token total yet.',
        insightsOverview: 'Session overview', insightsTurns: 'Turns', insightsSteps: 'Steps', insightsReplies: 'Model replies', insightsCalls: 'Tool calls',
        insightsTools: 'Top tools', insightsToolCount: '{count} calls', insightsToolsEmpty: 'This conversation has no tool calls yet.',
        insightsEvents: 'Context events', insightsEventsEmpty: 'No context changes recorded yet.',
        insightsRecent: 'Latest {count} events', insightsModel: 'Model switch notice', insightsCompact: 'Compaction', insightsPrune: 'Pruning', insightsInject: 'Runtime context update',
        insightsToolsScope: 'Top {count} · {total} total calls', insightsUnavailable: 'Session statistics unavailable.',
        contextTab: 'Context usage', contextEstimate: 'Next request · estimated', contextReported: 'Last reported prompt',
        contextWindow: 'Window usage', contextRemaining: 'Available', contextLimit: 'Window capacity', contextUnknownLimit: 'Window size unavailable',
        contextUsed: 'of window used', contextExcess: 'Over capacity', contextEmpty: 'No prompt size has been recorded for this conversation yet.',
        contextHistory: 'Request usage trend', contextHistoryInfo: 'Provider-reported input · recent requests', contextRequest: 'Request {n}', contextTurn: 'Turn {n}',
        contextComparison: 'Request comparison', contextComparisonInfo: 'Latest {count} requests · input tokens', contextLatestValue: 'Latest reported', contextMinimum: 'Minimum', contextMaximum: 'Peak', contextAverage: 'Average', contextVariation: 'Peak minus minimum', contextCoverage: 'Reports', contextReportedCount: '{reported}/{total}', contextLargest: 'Largest request', contextLargestChange: 'Largest adjacent change', contextChangeBetween: '{from} → {to}', contextNoComparison: 'No reported input readings yet.', contextNoChange: 'No adjacent reported readings to compare.', contextSelectRequest: 'View {request}',
        contextLatest: 'Latest', contextPrevious: 'Previous request', contextNext: 'Next request', contextHistoryEmpty: 'The chart appears when a request reports input usage.', contextSingle: 'One reading so far. The next will show the change.', contextMissingSample: 'No reading',
        contextComposition: 'Composition', contextPartsTotal: 'Shares of the three estimates · ≈{count} tokens in total', contextSystem: 'System prompt', contextTools: 'Tool definitions', contextMessages: 'Conversation messages',
        contextShare: 'Share of estimated total', contextEstimatedTokens: 'Est. tokens', contextNoParts: 'No composition estimate is available yet.',
        defaultWorkspace: 'Default workspace', ungrouped: 'Ungrouped', untitled: 'Untitled session', sessionId: 'Session ID',
        workspaceUnregistered: 'Workspace unregistered', workspaceMissing: 'No registered workspace matches the working directory.',
        workspaceReadd: 'Re-add original workspace', workspaceReadded: 'Workspace added: {title}',
        recycleBin: 'Session recycle bin', recycleLoading: 'Loading deleted sessions…', recycleEmpty: 'No deleted sessions.',
        recycleBatch: 'Deletion batch · {time}', recycleUnknownBatch: 'Deletion batch {id}', recycleCount: '{count} session records',
        recycleRestore: 'Restore', recycleRestoreSession: 'Restore {title}', recycleRestoreBatch: 'Restore batch',
        recycleRestored: 'Restored {count} session records.', recycleRestoring: 'Restoring deleted sessions…', recycleSubagents: 'Includes {count} linked subagent sessions.',
        recycleRefreshFailed: 'Sessions restored. Refresh the session list to show them.', retry: 'Retry',
        skillUpdate: 'Update available', skillDiff: 'View update differences', skillCompare: 'Compare with installed Skill',
        skillDiffTitle: 'Skill differences · {name}', skillDiffLoading: 'Comparing Skill files…',
        skillUnknownProvenance: 'The installed version is unknown. This compares the current local files with the selected repository version.',
        skillLocalChanges: 'Local changes since installation', skillUpstreamChanges: 'Upstream changes since installation',
        skillCompareFiles: 'Changes from local to upstream', skillNoFileChanges: 'The files match.',
        skillAdded: 'Added', skillModified: 'Modified', skillRemoved: 'Removed', skillLocal: 'Local', skillUpstream: 'Upstream',
        skillDiffTruncated: 'The SKILL.md preview is truncated.', skillDiffUnavailable: 'The SKILL.md text preview is unavailable.',
        skillFilesTruncated: 'Only the first part of this file list is shown.',
        delete: 'Delete session', deleteTitle: 'Delete “{title}”?', confirm: 'Confirm deletion',
        cancel: 'Cancel', close: 'Close', checking: 'Checking session status…', deleting: 'Deleting session…',
        missing: 'This session is no longer available.', blocked: 'This session cannot be deleted.',
        running: 'Stop the running session before deleting it.', childRunning: 'Stop the linked subagent before deleting this session.',
        resident: 'DSH is holding this session open. Restart DSH to release it before deleting.',
        childResident: 'DSH is holding a linked subagent session open. Restart DSH to release it before deleting.',
        storage: 'The session or a linked subagent is stored in a format that cannot be moved to recovery.',
        recovery: 'The session and its linked subagent sessions will move to the recovery folder. Workspace files are kept.',
        subagents: 'Linked subagent sessions: {count}',
        deleted: 'Session moved to the recovery folder.', copyRecovery: 'Copy recovery path',
        copyFailed: 'Could not copy the recovery path.',
        refreshFailed: 'Session moved to the recovery folder. Reopen the app to refresh the list.',
      },
      zh: {
        teamActivity: '协作动态', teamActivityDetail: '事件详情', teamAll: '全部', teamMessage: '消息', teamReport: '回报', teamDelegation: '委派',
        teamFrom: '发送方', teamTo: '接收方', teamFilterMember: '只看此成员', teamClearMember: '清除成员筛选', teamRunningOnly: '仅运行中',
        teamEventCoverage: '显示 {shown} 条 · 共记录 {total} 条', teamEventPartial: '部分协作日志不可用。', teamNoEvents: '显示范围内暂无匹配事件。',
        teamEventLoading: '正在读取事件…', teamEventExcerpt: '正文摘录', teamEventNoText: '此事件没有记录正文。', teamEventSource: '打开来源会话',
        teamEventStep: '{count} 步', teamEventCount: '{count} 条事件', teamMemberEvents: '参与协作', teamLastModel: '最近使用模型', teamSteps: '步骤',
        teamUsage: '成员 Token 分布', teamUsageNoData: '暂无可核对的成员 Token 用量。', teamCoverage: '{known}/{total} 位成员有用量记录 · 合计 {tokens} Token', teamOthers: '其他成员',
        teamTab: '编队', teamOverview: '编队概况', teamTree: '成员关系', teamDetail: '成员详情', teamTasks: '共享任务',
        trajectoryTab: '轨迹', trajectoryMode: '轨迹视图', trajectoryReadable: '易读视图', trajectoryOriginal: 'DSH 原始视图',
        trajectoryLoading: '正在读取轨迹…', trajectoryUnavailable: '轨迹数据暂时无法读取。', trajectoryEmpty: '还没有执行记录。',
        trajectoryTurn: '第 {n} 轮', trajectoryOther: '轮次外的活动', trajectorySteps: '{count} 步', trajectoryCalls: '{count} 次工具调用',
        trajectoryQuestion: '用户消息', trajectorySteering: '补充指令', trajectoryStep: '步骤 {n}', trajectoryReply: '模型回复',
        trajectoryWorking: '进行中', trajectoryDone: '已完成', trajectoryFailed: '失败', trajectoryStopped: '已停止', trajectoryBlocked: '受阻',
        trajectoryIncomplete: '部分记录', trajectoryMaxTokens: '达到输出上限', trajectoryReasoning: '推理详情',
        trajectoryTool: '工具调用', trajectoryRequestDetail: '模型请求详情', trajectorySubcalls: '子调用（{count}）',
        trajectoryAssistantDetail: '助手步骤详情', trajectoryPromptDetail: '提示词与工具', trajectoryInspectError: '无法打开这条记录的详情。',
        trajectoryCompactionDetail: '压缩详情',
        trajectoryRead: '读取文件', trajectoryGlob: '查找文件', trajectoryGrep: '搜索文本', trajectoryWrite: '写入文件', trajectoryEdit: '编辑文件',
        trajectoryAttachments: '{count} 个附件', trajectoryContext: '上下文更新', trajectoryCompaction: '上下文压缩',
        trajectoryShowOlder: '显示更早记录', trajectoryLoadOlder: '加载更早记录', trajectoryLoadingOlder: '正在加载更早记录…',
        trajectoryLoadError: '无法加载更早记录。', trajectoryFocusMissing: '当前记录范围内未找到此调用。',
        teamMembers: '成员数', teamLevels: '编队层级', teamStatus: '成员状态', teamRunning: '运行中', teamInactive: '未运行', teamUnknown: '状态未知',
        teamUnavailable: '不可用', teamCorrupt: '记录异常', teamUnsupported: '暂不支持', teamLead: '主 Agent', teamChild: '子 Agent', teamCurrent: '当前会话',
        teamTitle: '会话名称', teamParent: '上级 Agent', teamChildren: '直属成员', teamRole: '角色', teamOpen: '打开成员会话', teamRefresh: '刷新编队', teamLoad: '正在读取编队…',
        teamEmpty: '当前 Agent 还没有子 Agent 记录。', teamPartial: '部分编队记录不可用，统计按已显示成员计算。', teamPartialTop: '上级记录不可用',
        teamSearch: '查找成员', teamNoMatch: '没有找到匹配的成员。', teamDescription: '分工', teamAssigned: '负责的任务',
        teamPending: '待处理', teamInProgress: '进行中', teamCompleted: '已完成', teamUnassigned: '待认领', teamBoardPartial: '部分共享任务记录不可用。', teamTaskEmpty: '暂无共享任务。', teamBlocked: '依赖未就绪',
        contextCostsTitle: '当前会话累计', contextCostsSubtitle: '按请求累计用量 · 按已计时轮次统计耗时',
        contextCostTokenTitle: '累计 Token', contextCostTimeTitle: '累计耗时',
        contextCostTokenComposition: 'Token 构成', contextCostTimeComposition: '耗时构成',
        contextCostTimeUnit: '轮次耗时', contextCostRefresh: '刷新会话统计',
        contextCostLoading: '正在读取会话统计…', contextCostRefreshing: '正在更新会话统计…',
        contextCostReadFailed: '无法读取会话统计。', contextCostUncachedInput: '未缓存输入',
        contextCostCacheRead: '缓存读取', contextCostCacheWrite: '缓存写入',
        contextCostUnspecifiedInput: '未细分输入', contextCostReasoningOutput: '推理输出',
        contextCostOtherOutput: '其他输出', contextCostUnspecifiedOutput: '未细分输出',
        contextCostUnattributed: '未归类用量', contextCostToolTime: '工具执行',
        contextCostModelTime: '模型响应', contextCostModelOtherTime: '其余模型阶段',
        contextCostReasoningTime: '接收推理内容', contextCostTextTime: '接收回复',
        contextCostToolArgsTime: '接收工具参数', contextCostOtherTime: '轮次内其余时间',
        contextCostCacheHitRate: '输入缓存命中率', contextCostCoverageLimit: '累计图仅覆盖本会话最早的 5,000 条自身事件。',
        contextCostMissingTokenTotals: '{count} 次请求缺少可核对的总量。', contextCostTimedCoverage: '已计时 {timed}/{total} 轮。',
        contextCostMissingStreamTimes: '缺少流式分段时间，模型响应按整体计时。', contextCostNoTiming: '暂无完整的轮次计时。',
        contextCostZeroTokens: '已记录用量为 0 Token。', contextCostNoTokenTotal: '暂无可核对的 Token 总量。',
        insightsOverview: '会话概况', insightsTurns: '轮次', insightsSteps: '步骤', insightsReplies: '模型回复', insightsCalls: '工具调用',
        insightsTools: '常用工具', insightsToolCount: '{count} 次调用', insightsToolsEmpty: '这段对话还没有调用工具。',
        insightsEvents: '上下文事件', insightsEventsEmpty: '尚未记录上下文变更。',
        insightsRecent: '最近 {count} 条', insightsModel: '模型切换', insightsCompact: '压缩', insightsPrune: '剪枝', insightsInject: '运行时上下文更新',
        insightsToolsScope: '前 {count} 种工具 · 共 {total} 次调用', insightsUnavailable: '暂无会话统计数据。',
        contextTab: '上下文', contextEstimate: '下次请求预计占用', contextReported: '最近一次请求占用',
        contextWindow: '窗口占用', contextRemaining: '剩余空间', contextLimit: '窗口容量', contextUnknownLimit: '窗口容量未知',
        contextUsed: '已用比例', contextExcess: '超出容量', contextEmpty: '这段对话还没有可用的上下文用量记录。',
        contextHistory: '请求占用趋势', contextHistoryInfo: '最近请求 · 模型实报输入 Token', contextRequest: '请求 {n}', contextTurn: '第 {n} 轮',
        contextComparison: '请求对比', contextComparisonInfo: '近期 {count} 次请求 · 输入 Token', contextLatestValue: '最近一次', contextMinimum: '最低', contextMaximum: '峰值', contextAverage: '平均', contextVariation: '峰值减最低', contextCoverage: '覆盖率', contextReportedCount: '已上报 {reported}/{total}', contextLargest: '最大请求', contextLargestChange: '变化最大', contextChangeBetween: '{from} → {to}', contextNoComparison: '暂无已上报的输入用量。', contextNoChange: '暂无可比较的连续已上报读数。', contextSelectRequest: '查看请求 {request}',
        contextLatest: '最近一次', contextPrevious: '上一个请求', contextNext: '下一个请求', contextHistoryEmpty: '请求上报输入用量后，这里会显示历史读数。', contextSingle: '已有一个读数，下次请求后可查看变化。', contextMissingSample: '未上报',
        contextComposition: '内容构成', contextPartsTotal: '按三项估算量计算占比 · 合计 ≈{count} Token', contextSystem: '系统提示词', contextTools: '工具定义', contextMessages: '对话消息',
        contextShare: '占估算总量', contextEstimatedTokens: '估算 Token', contextNoParts: '暂无上下文构成估算。',
        defaultWorkspace: '默认工作区', ungrouped: '未分组', untitled: '未命名会话', sessionId: '会话 ID',
        workspaceUnregistered: '工作区未登记', workspaceMissing: '工作目录没有对应的已登记工作区。',
        workspaceReadd: '重新添加原工作区', workspaceReadded: '已添加工作区「{title}」',
        recycleBin: '会话回收站', recycleLoading: '正在读取已删除的会话…', recycleEmpty: '回收站里没有会话。',
        recycleBatch: '删除批次 · {time}', recycleUnknownBatch: '删除批次 {id}', recycleCount: '{count} 条会话记录',
        recycleRestore: '恢复', recycleRestoreSession: '恢复 {title}', recycleRestoreBatch: '恢复整批',
        recycleRestored: '已恢复 {count} 条会话记录。', recycleRestoring: '正在恢复已删除的会话…', recycleSubagents: '包含 {count} 条关联子 Agent 会话。',
        recycleRefreshFailed: '会话已恢复。请刷新会话列表查看。', retry: '重试',
        skillUpdate: '有上游更新', skillDiff: '查看更新差异', skillCompare: '与已安装版本比较',
        skillDiffTitle: 'Skill 差异 · {name}', skillDiffLoading: '正在比较 Skill 文件…',
        skillUnknownProvenance: '已安装版本的来源版本未知。这里比较当前本地文件和选定的仓库版本。',
        skillLocalChanges: '安装后的本地改动', skillUpstreamChanges: '安装后的上游改动',
        skillCompareFiles: '从本地到上游的文件差异', skillNoFileChanges: '文件内容一致。',
        skillAdded: '新增', skillModified: '修改', skillRemoved: '移除', skillLocal: '本地', skillUpstream: '上游',
        skillDiffTruncated: 'SKILL.md 预览只显示部分内容。', skillDiffUnavailable: '无法预览 SKILL.md 文本。',
        skillFilesTruncated: '文件列表只显示前一部分。',
        delete: '删除会话', deleteTitle: '删除「{title}」？', confirm: '确认删除会话',
        cancel: '取消', close: '关闭', checking: '正在核对会话状态…', deleting: '正在删除会话…',
        missing: '目标会话不存在或已被移除。', blocked: '当前会话无法删除。',
        running: '会话正在运行中，请先停止后再删除。', childRunning: '关联子 Agent 正在运行中，请先停止后再删除。',
        resident: '会话正由当前 DSH 进程打开持有，请重启 DSH 释放后再删除。',
        childResident: '关联子 Agent 会话仍由 DSH 持有，请重启 DSH 释放后再删除。',
        storage: '会话或关联子 Agent 的存储格式不支持移至恢复目录。',
        recovery: '会话及其关联的子 Agent 会话将移至恢复目录，工作区文件会保留。',
        subagents: '关联的子 Agent 会话：{count} 条',
        deleted: '会话已移至恢复目录。', copyRecovery: '复制恢复目录',
        copyFailed: '无法复制恢复目录。',
        refreshFailed: '会话已移至恢复目录。重新打开应用可刷新列表。',
      },
    }

    // Lucide 1.61.0 icon geometry from Magi Code (web/src/lib/icons.ts), license in licenses/lucide.txt.
    const ICONS = {
      'layout-grid': [
        ['rect', { width: 7, height: 7, x: 3, y: 3, rx: 1 }],
        ['rect', { width: 7, height: 7, x: 14, y: 3, rx: 1 }],
        ['rect', { width: 7, height: 7, x: 14, y: 14, rx: 1 }],
        ['rect', { width: 7, height: 7, x: 3, y: 14, rx: 1 }],
      ],
      'message-square': [
        ['path', { d: 'M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z' }],
      ],
      plug: [
        ['path', { d: 'M12 22v-5' }],
        ['path', { d: 'M15 8V2' }],
        ['path', { d: 'M17 8a1 1 0 0 1 1 1v4a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1z' }],
        ['path', { d: 'M9 8V2' }],
      ],
      'wand-sparkles': [
        ['path', { d: 'm21.64 3.64-1.28-1.28a1.21 1.21 0 0 0-1.72 0L2.36 18.64a1.21 1.21 0 0 0 0 1.72l1.28 1.28a1.21 1.21 0 0 0 1.72 0L21.64 5.36a1.21 1.21 0 0 0 0-1.72' }],
        ['path', { d: 'm14 7 3 3' }],
        ['path', { d: 'M5 6v4' }],
        ['path', { d: 'M19 14v4' }],
        ['path', { d: 'M10 2v2' }],
        ['path', { d: 'M7 8H3' }],
        ['path', { d: 'M21 16h-4' }],
        ['path', { d: 'M11 3H9' }],
      ],
      enhance: [
        ['path', { d: 'M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z' }],
        ['path', { d: 'M20 2v4' }],
        ['path', { d: 'M22 4h-4' }],
        ['circle', { cx: 4, cy: 20, r: 2 }],
      ],
      loader: [
        ['path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }],
      ],
      undo: [
        ['path', { d: 'M9 14 4 9l5-5' }],
        ['path', { d: 'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11' }],
      ],
      plus: [
        ['path', { d: 'M5 12h14' }],
        ['path', { d: 'M12 5v14' }],
      ],
      'refresh-cw': [
        ['path', { d: 'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8' }],
        ['path', { d: 'M21 3v5h-5' }],
        ['path', { d: 'M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16' }],
        ['path', { d: 'M8 16H3v5' }],
      ],
      'rotate-cw': [
        ['path', { d: 'M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8' }],
        ['path', { d: 'M21 3v5h-5' }],
      ],
      play: [
        ['path', { d: 'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z' }],
      ],
      'square-pen': [
        ['path', { d: 'M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7' }],
        ['path', { d: 'M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z' }],
      ],
      trash: [
        ['path', { d: 'M10 11v6' }],
        ['path', { d: 'M14 11v6' }],
        ['path', { d: 'M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' }],
        ['path', { d: 'M3 6h18' }],
        ['path', { d: 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' }],
      ],
      archive: [
        ['rect', { width: 20, height: 5, x: 2, y: 3, rx: 1 }],
        ['path', { d: 'M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8' }],
        ['path', { d: 'M10 12h4' }],
      ],
      'archive-restore': [
        ['rect', { width: 20, height: 5, x: 2, y: 3, rx: 1 }],
        ['path', { d: 'M4 8v11a2 2 0 0 0 2 2h2' }],
        ['path', { d: 'M20 8v11a2 2 0 0 1-2 2h-2' }],
        ['path', { d: 'm9 15 3-3 3 3' }],
        ['path', { d: 'M12 12v9' }],
      ],
      eye: [
        ['path', { d: 'M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0' }],
        ['circle', { cx: 12, cy: 12, r: 3 }],
      ],
      'folder-plus': [
        ['path', { d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z' }],
        ['path', { d: 'M12 10v6' }],
        ['path', { d: 'M9 13h6' }],
      ],
      folder: [
        ['path', { d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z' }],
      ],
      'external-link': [
        ['path', { d: 'M15 3h6v6' }],
        ['path', { d: 'M10 14 21 3' }],
        ['path', { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' }],
      ],
      copy: [
        ['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }],
        ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }],
      ],
      check: [
        ['path', { d: 'M20 6 9 17l-5-5' }],
      ],
      x: [
        ['path', { d: 'M18 6 6 18' }],
        ['path', { d: 'm6 6 12 12' }],
      ],
      'git-branch': [
        ['line', { x1: 6, x2: 6, y1: 3, y2: 15 }],
        ['circle', { cx: 18, cy: 6, r: 3 }],
        ['circle', { cx: 6, cy: 18, r: 3 }],
        ['path', { d: 'M18 9a9 9 0 0 1-9 9' }],
      ],
      download: [
        ['path', { d: 'M12 15V3' }],
        ['path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }],
        ['path', { d: 'm7 10 5 5 5-5' }],
      ],
      'chevron-left': [['path', { d: 'm15 18-6-6 6-6' }]],
      'chevron-right': [['path', { d: 'm9 18 6-6-6-6' }]],
      'chevrons-down-up': [
        ['path', { d: 'm7 20 5-5 5 5' }],
        ['path', { d: 'm7 4 5 5 5-5' }],
      ],
      'key-round': [
        ['path', { d: 'M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z' }],
        ['circle', { cx: 16.5, cy: 7.5, r: 0.5, fill: 'currentColor' }],
      ],
      clock: [
        ['circle', { cx: 12, cy: 12, r: 10 }],
        ['polyline', { points: '12 6 12 12 16 14' }],
      ],
      terminal: [
        ['polyline', { points: '4 17 10 11 4 5' }],
        ['line', { x1: 12, x2: 20, y1: 19, y2: 19 }],
      ],
      'file-text': [
        ['path', { d: 'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z' }],
        ['path', { d: 'M14 2v4a2 2 0 0 0 2 2h4' }],
        ['path', { d: 'M10 9H8' }],
        ['path', { d: 'M16 13H8' }],
        ['path', { d: 'M16 17H8' }],
      ],
      pause: [
        ['rect', { x: 14, y: 4, width: 4, height: 16, rx: 1 }],
        ['rect', { x: 6, y: 4, width: 4, height: 16, rx: 1 }],
      ],
      square: [
        ['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2 }],
      ],
      pin: [
        ['path', { d: 'M12 17v5' }],
        ['path', { d: 'M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z' }],
      ],
      search: [
        ['circle', { cx: 11, cy: 11, r: 8 }],
        ['path', { d: 'm21 21-4.3-4.3' }],
      ],
      'arrow-up': [
        ['path', { d: 'm5 12 7-7 7 7' }],
        ['path', { d: 'M12 19V5' }],
      ],
    }

    function Icon({ name, size = 14, className = '' }) {
      const shapes = ICONS[name]
      if (!shapes) return null
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true, 'data-icon': name, className: `dpt-icon${className ? ` ${className}` : ''}`,
      }, ...shapes.map(([tag, attrs], index) => h(tag, { key: index, ...attrs })))
    }

    const css = `
.dpt {
  --dpt-line: var(--dsw-alias-border-l2);
  --dpt-module: var(--dsw-alias-bg-module-platform, var(--dsw-alias-bg-layer-2));
  --dpt-entry: var(--dsw-alias-bg-base, var(--dsw-alias-bg-layer-1));
  --dpt-muted: var(--dsw-alias-label-secondary);
  --dpt-accent: var(--dsw-alias-brand-primary, var(--dsw-alias-state-success-primary));
  --dpt-danger: var(--dsw-alias-state-error-primary);
  /* Categorical marks reuse DSH's chart and status tokens; the two blends keep
     adjacent categories apart without introducing colors outside that palette. */
  --dpt-chart-blue: var(--dsw-alias-chart-messages, var(--dsw-static-blue-450));
  --dpt-chart-violet: var(--dsw-alias-chart-tools, var(--dsw-static-violet-400));
  --dpt-chart-neutral: var(--dsw-alias-chart-system, var(--dsw-static-neutral-bluish-400));
  --dpt-chart-green: var(--dsw-alias-state-success-primary, var(--dsw-static-green-500));
  --dpt-chart-amber: var(--dsw-alias-state-warn-primary, var(--dsw-static-amber-500));
  --dpt-chart-coral: var(--dsw-alias-state-error-primary, var(--dsw-static-red-600));
  --dpt-chart-teal: color-mix(in oklch, var(--dpt-chart-blue), var(--dpt-chart-green) 55%);
  --dpt-chart-rose: color-mix(in oklch, var(--dpt-chart-violet), var(--dpt-chart-coral) 45%);
  --dpt-ease: 140ms var(--ds-ease-in-out, cubic-bezier(.4, 0, .2, 1));
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  min-width: 0;
  container-type: inline-size;
}
.dpt *, .dpt *::before { box-sizing: border-box; }
.dpt-icon { display: block; flex: 0 0 auto; }
@keyframes dpt-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.dpt-spin { animation: dpt-spin 900ms linear infinite; }
.dpt .dpt-enhance-spinner { animation: dpt-spin 900ms linear infinite; }
.dpt h1, .dpt h2, .dpt h3, .dpt p, .dpt ul, .dpt dl, .dpt dd { margin: 0; }
.dpt h1 { font-size: 20px; line-height: 28px; font-weight: 500; }
.dpt h2 { font-size: 16px; line-height: 24px; font-weight: 500; overflow-wrap: anywhere; }
.dpt h3 { font-size: 14px; line-height: 20px; font-weight: 500; }
.dpt a, .dpt button, .dpt input, .dpt select, .dpt textarea { font: inherit; }
.dpt-page {
  width: 100%; height: 100%; min-height: 0; overflow-x: hidden; overflow-y: auto;
  scrollbar-gutter: stable; background: var(--dsw-alias-bg-base);
  --dsh-scrollbar-width: 9px; --dsh-scrollbar-thumb-border: 2px;
}
.dpt-page-inner { width: 100%; max-width: 960px; margin: 0 auto; padding: 0 clamp(24px, 4vw, 48px) 48px; }
@media (max-width: 767px) { .dpt-page-inner { padding-inline: 20px; } }
.dpt-inline { width: 100%; padding: 0; }
.dpt-page-head { display: flex; align-items: center; gap: 12px; padding-top: 28px; margin-bottom: 14px; }
[data-platform='darwin'] .dpt-page .dpt-page-head { padding-top: calc(28px + var(--dsh-frame-top-clearance, 0px)); }
.dpt-page-icon { display: grid; place-items: center; width: 32px; height: 32px; border-radius: var(--dsw-radius-sm, 8px); background: var(--dpt-module); color: var(--dsw-alias-label-primary); }
.dpt-controls { display: grid; gap: 14px; }
.dpt-panel { display: grid; gap: 12px; min-width: 0; }
.dpt-bar, .dpt-actions, .dpt-nav, .dpt-form-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.dpt-nav { gap: 4px; border-bottom: .5px solid var(--dpt-line); }
.dpt-nav .dpt-tab {
  position: relative; min-height: 34px; padding: 0 12px; border-radius: 6px 6px 0 0;
  color: var(--dpt-muted); background: transparent;
}
.dpt-nav .dpt-tab[aria-pressed='true'] { color: var(--dsw-alias-label-primary); font-weight: 500; background: transparent; }
.dpt-nav .dpt-tab[aria-pressed='true']::after {
  content: ''; position: absolute; left: 8px; right: 8px; bottom: -1px; height: 2px;
  border-radius: 2px; background: var(--dpt-accent);
}
.dpt-toolbar {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; min-width: 0;
}
@container (min-width: 561px) {
  .dpt-page .dpt-toolbar {
    position: sticky; top: 0; z-index: 10; padding-block: 6px; margin-block: -6px -2px;
    background: var(--dsw-alias-bg-base);
  }
}
.dpt-toolbar-right {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 6px; flex: 1 1 auto; min-width: 0;
}
.dpt-session-toolbar {
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: 'views filters actions';
}
.dpt-session-toolbar .dpt-seg { grid-area: views; justify-self: start; }
.dpt-session-toolbar .dpt-toolbar-right { grid-area: filters; flex-wrap: nowrap; }
.dpt .dpt-session-toolbar .dpt-search { width: auto; flex: 1 1 130px; }
.dpt-session-actions { grid-area: actions; display: flex; gap: 4px; justify-self: end; }
.dpt-session-actions [data-idle] { visibility: hidden; }
.dpt-session-toolbar select { text-overflow: ellipsis; }
.dpt-session-toolbar select[aria-label='工作区'] { flex: 0 1 120px; }
@container (max-width: 820px) {
  .dpt-session-toolbar { grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: 'views actions' 'filters filters'; }
  .dpt-session-toolbar .dpt-toolbar-right { justify-content: flex-start; }
}
@container (max-width: 470px) {
  .dpt-session-toolbar .dpt-toolbar-right { flex-wrap: wrap; }
  .dpt .dpt-session-toolbar .dpt-search { flex: 1 0 100%; max-width: none; }
}
.dpt-seg {
  display: inline-flex; flex-wrap: wrap; align-items: center; gap: 2px; padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px); background: var(--dpt-module); border: .5px solid var(--dpt-line);
}
.dpt-seg-btn {
  display: inline-flex; align-items: center; gap: 5px; min-height: 26px; padding: 0 9px;
  border: 0; border-radius: 6px; background: transparent; color: var(--dpt-muted);
  font-size: 12.5px; line-height: 18px; cursor: pointer; white-space: nowrap;
  transition: background var(--dpt-ease), color var(--dpt-ease);
}
.dpt-seg-btn[aria-pressed='true'] {
  background: var(--dpt-entry); color: var(--dsw-alias-label-primary); font-weight: 500;
  box-shadow: 0 1px 2px rgb(0 0 0 / 7%);
}
.dpt-seg-count { font-size: 11px; color: var(--dpt-muted); font-weight: 400; }
.dpt-seg-btn[aria-pressed='true'] .dpt-seg-count { color: var(--dsw-alias-label-secondary); }
.dpt-seg-btn[data-alert='true'] .dpt-seg-count { color: var(--dsw-alias-state-warn-primary); font-weight: 500; }
.dpt .dpt-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 5px;
  max-width: 100%; min-height: 30px; height: auto; padding: 0 10px; font-size: 13px; line-height: 20px;
  white-space: nowrap;
  transition: background var(--dpt-ease), box-shadow var(--dpt-ease), color var(--dpt-ease);
}
.dpt .dpt-icon-btn { width: 30px; min-width: 30px; min-height: 30px; padding: 0; color: var(--dsw-alias-label-secondary); }
.dpt .dpt-row-btn { min-height: 26px; padding: 0 8px; font-size: 12px; line-height: 18px; }
.dpt .dpt-row-icon-btn { width: 26px; min-width: 26px; min-height: 26px; padding: 0; color: var(--dsw-alias-label-secondary); }
.dpt .dpt-button:disabled { cursor: default; }
.dpt .dpt-primary { background: var(--dsw-alias-button-primary-fill); color: var(--dsw-alias-label-primary-foreground); font-weight: 500; }
.dpt .dpt-danger { color: var(--dpt-danger); }
.dpt :is(button, input, select, textarea):focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dpt-accent));
  outline-offset: 1px;
}
.dpt :is(input:not([type='checkbox'], [type='radio']), select, textarea) {
  min-width: 0; max-width: 100%; height: 30px; padding: 0 10px; color: inherit;
  border: .5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-3);
}
.dpt .dpt-form :is(input:not([type='checkbox']), select) { height: 32px; }
.dpt .dpt-search { width: auto; flex: 1 1 130px; max-width: 220px; font-size: 12.5px; }
.dpt .dpt-toolbar-right select { font-size: 12.5px; padding-inline: 8px; }
.dpt :is(input, select, textarea):focus { border-color: var(--dpt-accent); }
.dpt textarea { height: auto; padding-block: 6px; }
.dpt textarea.dpt-fixed-editor { height: 180px; resize: none; overflow-y: auto; }
.dpt input.dpt-inline-filter { height: 28px; padding: 0 8px; font-size: 12px; width: 180px; max-width: 100%; }
@media (hover: hover) {
  .dpt .dpt-button:hover:not(:disabled), .dpt .dpt-row-main:hover { background: var(--dsw-alias-interactive-bg-hover); }
  .dpt .dpt-seg-btn:hover:not([aria-pressed='true']) { color: var(--dsw-alias-label-primary); }
  .dpt .dpt-nav .dpt-tab:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
  .dpt .dpt-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-fill); box-shadow: inset 0 0 0 1000px var(--dsw-alias-interactive-bg-hover); }
  .dpt .dpt-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); color: var(--dpt-danger); }
  .dpt .dpt-icon-btn:hover:not(:disabled), .dpt .dpt-row-icon-btn:hover:not(:disabled) { color: var(--dsw-alias-label-primary); }
}
.dpt-card {
  min-width: 0; overflow: hidden; border: .5px solid var(--dsw-alias-settings-card-stroke, var(--dpt-line));
  border-radius: var(--dsw-radius-md, 10px);
  background: var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1));
}
.dpt ul.dpt-card { padding: 0; list-style: none; }
.dpt-row + .dpt-row { border-top: .5px solid var(--dpt-line); }
.dpt-sentinel { height: 1px; border: 0; padding: 0; margin: 0; pointer-events: none; }
.dpt-subhead {
  padding: 5px 16px; background: color-mix(in srgb, var(--dpt-module) 55%, transparent);
  color: var(--dpt-muted); font-size: 11.5px; line-height: 18px; font-weight: 500;
}
.dpt-subhead:not(:first-child) { border-top: .5px solid var(--dpt-line); }
.dpt-subhead + .dpt-row { border-top: .5px solid var(--dpt-line); }
.dpt-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 8px 16px; flex-wrap: wrap; margin-bottom: 8px; }
.dpt-section-body { display: grid; gap: 8px; min-width: 0; }
/* High-density row with hover-swap checkbox and 1-click trailing actions */
.dpt-row-main {
  display: flex; align-items: center; min-width: 0;
  transition: background var(--dpt-ease);
}
.dpt-row[data-selected='true'] > .dpt-row-main {
  background: color-mix(in srgb, var(--dpt-accent) 7%, transparent);
}
.dpt-lead-cell {
  position: relative; display: grid; place-items: center; width: 36px; align-self: stretch;
  flex: 0 0 36px; cursor: pointer; user-select: none;
}
.dpt-lead-cell .dpt-indicator { transition: opacity 120ms ease; }
.dpt-row-checkbox {
  position: absolute; width: 15px; height: 15px; margin: 0; cursor: pointer;
  accent-color: var(--dpt-accent); opacity: 0; transition: opacity 120ms ease;
}
@media (pointer: coarse) {
  .dpt-lead-cell .dpt-indicator { opacity: 0; }
  .dpt-row-checkbox { opacity: .65; }
}
.dpt-row-main:hover .dpt-lead-cell .dpt-indicator,
.dpt-lead-cell:focus-within .dpt-indicator,
.dpt-card[data-selecting='true'] .dpt-lead-cell .dpt-indicator { opacity: 0; }
.dpt-row-main:hover .dpt-row-checkbox,
.dpt-lead-cell:focus-within .dpt-row-checkbox,
.dpt-card[data-selecting='true'] .dpt-row-checkbox { opacity: 1; }
.dpt .dpt-disclosure {
  display: flex; align-items: center; gap: 10px; text-align: start; cursor: pointer;
  flex: 1; min-width: 0; padding: 9px 10px 9px 16px; border: 0; border-radius: 0; background: transparent; color: inherit;
}
.dpt-lead-cell + .dpt-disclosure { padding-inline-start: 0; }
.dpt .dpt-disclosure:focus-visible { outline-offset: -2px; }
.dpt .dpt-row-static { cursor: default; }
.dpt-row-value { color: var(--dsw-alias-label-primary); font-size: 12px; font-weight: 500; white-space: nowrap; }
.dpt-row-end {
  display: flex; align-items: center; gap: 8px; padding-inline-end: 16px; flex: 0 0 auto;
}
.dpt-row-toggle-tail {
  display: inline-flex; align-items: center; gap: 8px; cursor: pointer; align-self: stretch;
}
.dpt-quick-actions {
  display: inline-flex; align-items: center; gap: 3px;
}
@media (hover: hover) {
  .dpt-quick-actions--hover { opacity: 0; transition: opacity 120ms ease; }
  .dpt-row-main:hover .dpt-quick-actions--hover,
  .dpt-row-main:focus-within .dpt-quick-actions--hover,
  .dpt-row[data-open='true'] .dpt-quick-actions--hover { opacity: 1; }
}
.dpt-switch {
  width: 32px; height: 18px; padding: 2px; border: 0; border-radius: 999px;
  background: var(--dsw-alias-border-l4, var(--dpt-line)); cursor: pointer;
  display: inline-flex; align-items: center; flex: 0 0 32px;
  transition: background var(--dpt-ease);
}
.dpt-switch[aria-checked='true'] { background: var(--dpt-accent); }
.dpt-switch:disabled { opacity: .45; cursor: default; }
.dpt-switch-thumb {
  width: 14px; height: 14px; border-radius: 50%; background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 22%);
  transition: transform var(--dpt-ease);
}
.dpt-switch[aria-checked='true'] .dpt-switch-thumb { transform: translateX(14px); }
.dpt-row-label { display: grid; gap: 1px; flex: 1; min-width: 0; }
.dpt-row-meta { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 6px; min-width: 0; }
.dpt-row-meta .dpt-row-summary { flex: 1 1 10ch; }
.dpt-workspace-badges { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 4px; min-width: 0; max-inline-size: 100%; }
.dpt-workspace-badge {
  display: inline-block; max-inline-size: 100%; min-inline-size: 0;
  padding: 0 6px; border: 1px solid color-mix(in srgb, var(--dpt-workspace-color) 48%, transparent);
  border-radius: 999px; background: color-mix(in srgb, var(--dpt-workspace-color) 19%, transparent);
  color: var(--dsw-alias-label-primary); font-size: 11px; line-height: 15px;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.dpt-workspace-badge[data-workspace-missing] { color: var(--dpt-workspace-color); }
.dpt-row-title { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dpt-row-title strong { font-size: 13px; line-height: 20px; font-weight: 500; color: var(--dsw-alias-label-primary); }
.dpt-row-tag { min-width: 0; color: var(--dpt-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dpt-ellipsis { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
.dpt-indicator { width: 6px; height: 6px; border-radius: 50%; flex: 0 0 auto; background: var(--dpt-tone, var(--dpt-muted)); }
.dpt[data-tone='ready'], .dpt [data-tone='ready'] { --dpt-tone: var(--dsw-alias-state-success-primary); }
.dpt[data-tone='attention'], .dpt [data-tone='attention'] { --dpt-tone: var(--dsw-alias-state-warn-primary); }
.dpt[data-tone='info'], .dpt [data-tone='info'] { --dpt-tone: var(--dpt-accent); }
.dpt-pill {
  flex: 0 0 auto; padding: 1px 7px; border-radius: 999px; font-size: 11px; line-height: 17px;
  color: var(--dsw-alias-label-secondary); background: var(--dpt-module); border: .5px solid transparent;
}
.dpt-pill:not([data-tone='idle']) {
  color: var(--dpt-tone); background: color-mix(in srgb, var(--dpt-tone) 12%, transparent);
  border-color: color-mix(in srgb, var(--dpt-tone) 24%, transparent);
}
.dpt-chevron {
  display: grid; place-items: center; flex: 0 0 20px; width: 20px; height: 20px; color: var(--dpt-muted);
  transition: transform var(--dpt-ease);
}
.dpt-row[data-open='true'] > .dpt-row-main > .dpt-row-end > .dpt-row-toggle-tail > .dpt-chevron { transform: rotate(90deg); }
/* Flat full-bleed disclosure drawer: max 2 visual layers */
.dpt-drawer {
  margin: 0; padding: 10px 16px 12px 36px; min-width: 0; display: grid; gap: 10px;
  border-top: 1px dashed var(--dpt-line);
  background: color-mix(in srgb, var(--dpt-module) 68%, var(--dsw-alias-bg-base));
}
.dpt-drawer[hidden] { display: none; }
.dpt-drawer-bar {
  display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px 16px; min-width: 0;
}
.dpt-drawer-facts {
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px 14px; font-size: 12px; color: var(--dpt-muted); min-width: 0;
}
.dpt-drawer-facts > span { display: inline-flex; align-items: baseline; gap: 5px; min-width: 0; }
.dpt-drawer-facts strong { font-weight: 500; color: var(--dsw-alias-label-primary); }
.dpt-drawer-split {
  padding-top: 10px; border-top: .5px solid var(--dpt-line); min-width: 0; display: grid; gap: 8px;
}
/* Floating bottom multi-select action bar (zero layout shift) */
.dpt-floating-batch {
  position: sticky; bottom: 14px; z-index: 25; justify-self: center;
  display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px;
  max-width: 100%; padding: 6px 10px 6px 14px; border-radius: 999px;
  border: .5px solid var(--dsw-alias-border-l3, var(--dpt-line));
  background: color-mix(in srgb, var(--dsw-alias-bg-layer-1) 92%, var(--dpt-module));
  backdrop-filter: blur(12px);
  box-shadow: 0 8px 28px rgb(0 0 0 / 18%);
}
.dpt-batch-sep { width: 1px; height: 16px; background: var(--dpt-line); flex: 0 0 1px; }
/* Non-shifting floating toast for transient feedback & recovery paths */
.dpt-toast {
  position: fixed; right: 20px; bottom: 20px; z-index: 45;
  width: max-content; max-width: min(440px, calc(100vw - 32px));
  display: flex; align-items: start; gap: 10px; padding: 8px 10px 8px 14px;
  border-radius: var(--dsw-radius-md, 10px);
  border: .5px solid var(--dsw-alias-border-l3, var(--dpt-line));
  background: var(--dsw-alias-bg-layer-1);
  box-shadow: 0 8px 28px rgb(0 0 0 / 18%);
  transition: bottom var(--dpt-ease);
}
.dpt-controls:has(> .dpt-tab-panel:not([hidden]) .dpt-floating-batch) > .dpt-toast { bottom: 68px; }
.dpt-tab-panel { min-width: 0; }
.dpt-tab-panel[hidden] { display: none; }
.dpt-toast[data-error='true'] { border-color: color-mix(in srgb, var(--dpt-danger) 45%, var(--dpt-line)); }
.dpt-toast-body { flex: 1; min-width: 0; display: grid; gap: 4px; padding-block: 2px; font-size: 12.5px; line-height: 18px; }
.dpt-toast[data-error='true'] .dpt-toast-body { color: var(--dpt-danger); }
.dpt-field > span, .dpt-label { color: var(--dpt-muted); font-size: 12px; line-height: 18px; font-weight: 500; }
.dpt-message-text, .dpt-muted { min-width: 0; overflow-wrap: anywhere; }
.dpt-muted, .dpt-summary { color: var(--dpt-muted); font-size: 12px; line-height: 18px; }
.dpt, .dpt-modal { font-variant-numeric: tabular-nums; }
.dpt .dpt-mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12px; line-height: 18px; }
@media (pointer: coarse) { .dpt :is(input, select, textarea), .dpt :is(input, textarea).dpt-mono { font-size: 16px; } }
.dpt-empty { padding: 14px 16px; }
.dpt-sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
.dpt-skeleton { display: grid; gap: 10px; padding: 2px 0; }
.dpt-skeleton-row { height: 46px; border-radius: 10px; background: linear-gradient(90deg, var(--dpt-module) 25%, color-mix(in srgb, var(--dpt-module), var(--dsw-alias-label-primary) 7%) 37%, var(--dpt-module) 63%); background-size: 400% 100%; animation: dpt-shimmer 1.6s ease infinite; }
.dpt-skeleton-row[data-short] { height: 30px; }
@keyframes dpt-shimmer { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .dpt-skeleton-row { animation: none; } }
.dpt-empty-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
.dpt-scroll-box { max-height: 220px; overflow-y: auto; padding-inline-end: 4px; }
.dpt-repo-scroll { max-height: 420px; overflow-y: auto; padding-inline-end: 4px; }
.dpt-message {
  display: flex; align-items: start; gap: 8px; padding: 5px 10px; min-width: 0;
  border-radius: var(--dsw-radius-sm, 7px);
  background: color-mix(in srgb, var(--dpt-entry) 70%, var(--dpt-module));
}
.dpt-message-text { flex: 1; padding-block: 2px; font-size: 12px; line-height: 18px; }
.dpt-message [role='alert'] { color: var(--dpt-danger); }
.dpt .dpt-close { width: 22px; min-height: 22px; padding: 0; flex: 0 0 auto; color: var(--dpt-muted); }
.dpt-actions { justify-content: flex-end; gap: 6px; }
.dpt-path { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; }
.dpt-path code { flex: 1 1 220px; min-width: 0; overflow-wrap: anywhere; }
.dpt .dpt-copy { width: 76px; min-width: 76px; min-height: 26px; font-size: 12px; }
.dpt .dpt-copy[data-copied] { color: var(--dsw-alias-state-success-primary); }
.dpt-form { display: grid; gap: 10px; }
.dpt-edit { display: grid; gap: 10px; min-width: 0; }
.dpt-field { display: grid; gap: 4px; min-width: 0; }
.dpt-field textarea { width: 100%; resize: vertical; }
.dpt-field textarea.dpt-fixed-editor { height: 180px; resize: none; overflow-y: auto; }
.dpt-form-row .dpt-field { flex: 1 1 180px; }
.dpt ul.dpt-repo-skills { list-style: none; display: grid; gap: 0; padding: 0; border-top: .5px solid var(--dpt-line); }
.dpt-repo-skill { padding: 10px 0; display: grid; gap: 6px; min-width: 0; }
.dpt-repo-skill + .dpt-repo-skill { border-top: .5px solid var(--dpt-line); }
.dpt-argument-row { display: flex; gap: 6px; min-width: 0; }
.dpt-argument-row input { flex: 1 1 0; }
.dpt-check { display: inline-flex; gap: 6px; align-items: center; cursor: pointer; user-select: none; }
.dpt-check input[type='checkbox'] { accent-color: var(--dpt-accent); cursor: pointer; }
.dpt-tool-list { display: flex; flex-wrap: wrap; gap: 6px; }
.dpt-mcp-history { min-width: 0; border-top: .5px solid var(--dpt-line); }
.dpt-mcp-history-summary { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; min-width: 0; padding: 6px 0; color: var(--dsw-alias-label-primary); cursor: pointer; list-style: none; }
.dpt-mcp-history-summary::-webkit-details-marker { display: none; }
.dpt-mcp-history-summary::before { content: '›'; flex: 0 0 auto; width: 12px; color: var(--dpt-muted); font-size: 18px; line-height: 16px; transform: rotate(0deg); transition: transform var(--dpt-ease); }
.dpt-mcp-history-summary > :first-child { flex: 1 1 auto; min-width: 0; }
.dpt-mcp-history[open] .dpt-mcp-history-summary::before { transform: rotate(90deg); }
.dpt-mcp-history-list { list-style: none; display: grid; gap: 0; max-height: 184px; overflow-y: auto; margin: 0; padding: 0; min-width: 0; }
.dpt-mcp-history-row { display: grid; grid-template-columns: max-content minmax(0, 1fr); align-items: baseline; gap: 10px; min-width: 0; padding: 5px 0; border-top: .5px solid var(--dpt-line); font-size: 12px; line-height: 18px; }
.dpt-mcp-history-time { color: var(--dpt-muted); white-space: nowrap; }
.dpt-mcp-history-detail, .dpt-mcp-history-empty { min-width: 0; overflow-wrap: anywhere; }
.dpt-mcp-history-empty { padding: 5px 0; color: var(--dpt-muted); font-size: 12px; line-height: 18px; }
.dpt-tool-chip {
  padding: 1px 7px; border-radius: 5px; border: .5px solid var(--dpt-line);
  background: var(--dpt-entry); color: var(--dsw-alias-label-primary);
}
.dpt-file-list { list-style: none; display: grid; gap: 4px; padding: 0; margin: 0; }
.dpt-analysis-tools { display: grid; gap: 8px; }
.dpt-page .dpt-analysis-tools .dpt-toolbar, .dpt .dpt-detail-toolbar { position: static; margin: 0; padding: 0; background: transparent; }
.dpt .dpt-dashboard-filters select { flex: 0 1 auto; max-inline-size: min(160px, 100%); text-overflow: ellipsis; font-size: 12.5px; }
.dpt-dashboard-filters[hidden] { display: none; }
.dpt-data-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(128px, 100%), 1fr)); gap: 8px 16px; margin: 0; min-width: 0; }
.dpt-data-facts > div, .dpt-data-section { display: grid; gap: 3px; min-width: 0; }
.dpt-data-facts dt { color: var(--dpt-muted); font-size: 12px; line-height: 18px; }
.dpt-data-facts dd { margin: 0; font-size: 13px; font-weight: 500; line-height: 20px; overflow-wrap: anywhere; }
.dpt-data-overview { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.dpt-data-overview > div { align-content: start; gap: 5px; padding: 12px 14px; background: var(--dpt-entry); border: 1px solid var(--dpt-line); border-radius: 9px; }
.dpt-data-overview dd { font-size: clamp(19px, 3cqi, 25px); font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; }
.dpt-overview-charts { display: grid; gap: 12px; min-width: 0; }
.dpt-overview-charts > section { min-width: 0; }
@container (min-width: 720px) {
  .dpt-overview-charts { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); }
  .dpt-overview-charts > section { display: flex; flex-direction: column; }
  .dpt-overview-charts .dpt-heading { align-items: center; min-height: 32px; }
  .dpt-overview-charts .dpt-section-body, .dpt-overview-charts .dpt-section-body > .dpt-card { flex: 1; }
}
.dpt-share-card { container-type: inline-size; display: grid; align-content: center; padding: 16px; }
.dpt-share-layout { display: grid; grid-template-columns: minmax(90px, .7fr) minmax(0, 1fr); align-items: center; gap: 16px; }
.dpt-workspace-ring { position: relative; display: grid; place-content: center; justify-self: center; width: min(100%, 136px); aspect-ratio: 1; border-radius: 50%; text-align: center; }
.dpt-workspace-ring::before { content: ''; position: absolute; inset: 0; border-radius: inherit; background: var(--dpt-shares); mask: radial-gradient(circle closest-side, transparent 74%, black 76% 98%, transparent 100%); }
.dpt-workspace-ring > span { position: relative; }
.dpt-share-total { font-size: clamp(16px, 6cqi, 24px); line-height: 1.15; font-weight: 600; font-variant-numeric: tabular-nums; }
.dpt-share-legend { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
.dpt-share-legend li { display: grid; grid-template-columns: 8px minmax(0, 1fr) auto; align-items: baseline; gap: 1px 7px; font-size: 13px; font-variant-numeric: tabular-nums; }
.dpt-share-dot { align-self: center; width: 8px; height: 8px; border-radius: 2px; }
.dpt-share-amount { grid-column: 2 / -1; }
@container (max-width: 280px) { .dpt-share-layout { grid-template-columns: 1fr; } .dpt-workspace-ring { width: 100px; } }
.dpt-session-charts { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(330px, 100%), 1fr)); gap: 10px; min-width: 0; }
.dpt-session-chart { display: flex; flex-direction: column; align-items: stretch; justify-content: flex-start; gap: 12px; padding: 14px; }
.dpt-session-chart h4 { margin: 0; font-size: 14px; font-weight: 600; }
.dpt-session-chart .dpt-share-layout { flex: 1; grid-template-columns: minmax(74px, .65fr) minmax(0, 1fr); gap: 12px; }
.dpt-session-chart .dpt-workspace-ring { max-width: 116px; }
.dpt-session-chart .dpt-share-total { font-size: clamp(13px, 4.4cqi, 21px); }
.dpt-session-chart .dpt-share-legend { gap: 6px; }
.dpt-session-chart .dpt-share-note { font-size: 11px; line-height: 1.45; }
@container (min-width: 350px) {
  .dpt-session-chart .dpt-share-layout { grid-template-columns: minmax(82px, .36fr) minmax(0, 1fr); }
  .dpt-session-chart .dpt-share-legend { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
  .dpt-session-chart .dpt-share-legend li { grid-template-columns: 7px minmax(0, 1fr) auto; gap: 2px 5px; }
  .dpt-session-chart .dpt-share-legend .dpt-ellipsis { grid-column: 2 / -1; }
  .dpt-session-chart .dpt-share-legend strong { grid-column: 3; grid-row: 2; font-size: 11px; }
  .dpt-session-chart .dpt-share-amount { grid-column: 1 / 3; grid-row: 2; font-size: 11px; }
}
@container (max-width: 245px) { .dpt-session-chart .dpt-share-layout { grid-template-columns: 1fr; } }
.dpt-rank-value { display: grid; justify-items: end; gap: 3px; }
.dpt-rank-track { display: block; width: 64px; height: 4px; border-radius: 3px; background: var(--dpt-module); overflow: hidden; }
.dpt-rank-track > span { display: block; height: 100%; background: var(--dpt-chart-blue); border-radius: inherit; }
.dpt-trend { margin: 0; display: grid; gap: 10px; padding: 12px 16px; }
.dpt-trend-heading { display: flex; align-items: center; justify-content: space-between; gap: 6px 12px; flex-wrap: wrap; }
.dpt-trend-unit, .dpt-trend-axis, .dpt-trend-dates { color: var(--dpt-muted); font-size: 11px; line-height: 16px; }
.dpt-trend-grid { display: grid; grid-template-columns: max-content minmax(0, 1fr); column-gap: 8px; min-width: 0; padding-block: 7px; }
.dpt-trend-axis, .dpt-trend-plot { position: relative; block-size: 130px; }
.dpt-trend-axis { display: grid; text-align: end; font-variant-numeric: tabular-nums; }
.dpt-trend-axis span { position: relative; grid-area: 1 / 1; align-self: end; transform: translateY(50%); }
.dpt-trend-guide { position: absolute; inset-inline: 0; border-top: 1px solid var(--dpt-line); }
.dpt-trend-points { position: absolute; inset: 0; display: grid; grid-template-columns: repeat(var(--dpt-trend-count), minmax(0, 1fr)); }
.dpt-trend-point {
  position: relative; display: grid; justify-items: center; min-width: 0; border: 0; padding: 0;
  background: transparent; color: var(--dpt-chart-blue); cursor: pointer;
}
.dpt-trend-point[aria-pressed='true'], .dpt-trend-point:hover { background: color-mix(in srgb, var(--dpt-chart-blue) 12%, transparent); }
.dpt .dpt-trend-point:focus-visible { z-index: 1; outline-offset: -2px; }
.dpt-trend-bar {
  position: absolute; bottom: 0; inline-size: min(64%, 24px); block-size: var(--dpt-trend-height);
  background: currentColor; opacity: .94; border-radius: 2px 2px 0 0;
}
.dpt-trend-point[aria-pressed='true'] .dpt-trend-bar { opacity: 1; }
.dpt-trend-bar[data-zero] { block-size: 2px; }
.dpt-trend-dot { position: absolute; bottom: var(--dpt-trend-height); width: min(100%, 7px); aspect-ratio: 1; border-radius: 50%; transform: translateY(50%); background: currentColor; }
.dpt-trend-dates { grid-column: 2; display: flex; align-items: baseline; justify-content: space-between; gap: 4px; padding-block-start: 6px; }
.dpt-trend-reading { padding-block-start: 8px; border-top: .5px solid var(--dpt-line); }
.dpt-trend-reading strong { font-size: 13px; font-weight: 500; font-variant-numeric: tabular-nums; }
.dpt-overview-breakdown { display: grid; min-width: 0; gap: 10px; }
.dpt-overview-detail-tools { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
.dpt-breakdown-controls { display: flex; flex-wrap: wrap; gap: 6px; }
.dpt-breakdown-body { min-width: 0; display: grid; gap: 8px; }
.dpt-compare-list { --dpt-compare-columns: minmax(98px, 1fr) minmax(0, 1.5fr) 96px 12px; }
.dpt-compare-header, .dpt .dpt-compare-button { display: grid; grid-template-columns: var(--dpt-compare-columns); gap: 12px; align-items: center; padding: 8px 14px; }
.dpt-compare-header { color: var(--dpt-muted); font-size: 11px; background: var(--dpt-module); }
.dpt-compare-header > :nth-child(2) { grid-column: 2 / 4; text-align: end; }
.dpt .dpt-compare-items { list-style: none; margin: 0; padding: 0; }
.dpt-compare-row { border-top: .5px solid var(--dpt-line); }
.dpt .dpt-compare-button { width: 100%; border: 0; border-radius: 0; color: inherit; background: transparent; text-align: start; font: inherit; cursor: pointer; }
.dpt-compare-button:is(:hover, [aria-expanded='true']) { background: var(--dsw-alias-interactive-bg-hover); }
.dpt .dpt-compare-button:focus-visible { outline-offset: -2px; }
.dpt-compare-label { min-width: 0; display: grid; gap: 2px; }
.dpt-compare-label > strong, .dpt-compare-value { font-size: 13px; font-weight: 500; }
.dpt-compare-label small { font-size: 11px; color: var(--dpt-muted); }
.dpt-compare-track { height: 6px; border-radius: 4px; overflow: hidden; background: var(--dpt-module); }
.dpt-compare-track > span { display: block; height: 100%; border-radius: inherit; background: var(--dpt-chart-blue); }
.dpt-compare-value { grid-column: 3; text-align: end; font-variant-numeric: tabular-nums; }
.dpt-compare-arrow { display: flex; color: var(--dpt-muted); }
.dpt-compare-button[aria-expanded='true'] .dpt-compare-arrow { transform: rotate(90deg); }
.dpt-compare-footer { padding: 5px 12px; border-top: .5px solid var(--dpt-line); text-align: center; }
@container (max-width: 440px) {
  .dpt-compare-list { --dpt-compare-columns: minmax(0, 1.3fr) minmax(0, 1fr) 82px 12px; }
  .dpt-compare-header, .dpt .dpt-compare-button { gap: 7px; padding-inline: 10px; }
}
@container (max-width: 400px) {
  .dpt-trend { padding-inline: 12px; }
  .dpt-trend-axis, .dpt-trend-plot { block-size: 108px; }
}

.dpt-data-overview-details { list-style: none; margin: 0; padding: 0; border-top: .5px solid var(--dpt-line); }
.dpt .dpt-data-overview-details .dpt-disclosure { padding-block: 6px; }
.dpt-data-section > h4 { margin: 0; }
.dpt-calendar { padding-block: 10px; border-top: .5px solid var(--dpt-line); }
.dpt-calendar-nav strong { min-inline-size: 9ch; text-align: center; font-weight: 500; }
.dpt-calendar-grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
.dpt-calendar-weekday { padding: 4px; text-align: center; color: var(--dpt-muted); font-size: 12px; background: var(--dpt-module); }
.dpt-calendar-grid > :not(:nth-child(7n)) { border-inline-end: .5px solid var(--dpt-line); }
.dpt-calendar-day {
  display: grid; align-content: start; gap: 2px; min-width: 0; min-height: 54px;
  border: 0; border-top: .5px solid var(--dpt-line); padding: 5px 7px; cursor: pointer;
  color: inherit; background: var(--dpt-entry); text-align: start; font-size: 12px;
}
.dpt-calendar-day[data-outside='true'] { color: var(--dpt-muted); background: var(--dpt-module); }
.dpt-calendar-day:hover, .dpt-calendar-day[aria-pressed='true'] { background: var(--dsw-alias-interactive-bg-hover); }
.dpt .dpt-calendar-day:focus-visible { outline-offset: -2px; }
.dpt-calendar-day[aria-pressed='true'] .dpt-calendar-date { color: var(--dpt-accent); }
.dpt-calendar-day[data-today='true'] .dpt-calendar-date { font-weight: 700; }
.dpt-calendar-day[data-today='true'] .dpt-calendar-date::after { content: '今天'; color: var(--dpt-accent); font-size: 10px; font-weight: 500; }
.dpt-calendar-date { display: flex; align-items: center; justify-content: space-between; font-weight: 500; }
.dpt-calendar-dot { width: 4px; height: 4px; border-radius: 50%; background: var(--dpt-accent); }
.dpt-calendar-event { font-size: 11px; line-height: 14px; min-width: 0; }
.dpt-calendar-event[data-observed='true'] { color: var(--dpt-muted); }
@container (max-width: 460px) {
  .dpt-calendar-day { min-height: 34px; padding-inline: 5px; }
  .dpt-calendar-event { display: none; }
}

.dpt-tool-counts { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 12px; font-variant-numeric: tabular-nums; }
.dpt-tool-counts :is(th, td) { text-align: end; padding: 5px 4px; border-bottom: .5px solid var(--dpt-line); }
.dpt-tool-counts th { font-weight: 500; }
.dpt-tool-counts thead { color: var(--dpt-muted); }
.dpt-tool-counts th:first-child { width: 50%; text-align: start; overflow-wrap: anywhere; }
.dpt-tool-counts td[data-error] { color: var(--dpt-danger); font-weight: 600; }
.dpt-data-list { list-style: none; margin: 0; padding: 0; min-width: 0; }
.dpt-data-list > li { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 3px 14px; padding-block: 5px; min-width: 0; }
.dpt-data-list > li + li { border-top: .5px solid var(--dpt-line); }
.dpt-data-list > li > :first-child { min-width: 0; overflow-wrap: anywhere; }
@container (max-width: 460px) {
  .dpt-data-overview { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .dpt-analysis-tools .dpt-toolbar-right { justify-content: flex-start; }
}
.dpt-file-list li { display: flex; justify-content: space-between; gap: 8px; font-size: 12px; color: var(--dpt-muted); }
.dpt-modal {
  width: min(480px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); overflow: auto;
  border: .5px solid var(--dpt-line); border-radius: var(--dsw-radius-lg, 14px);
  color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-1); padding: 20px;
}
.dpt-modal::backdrop { background: var(--dsw-alias-bg-mask-1, rgb(0 0 0 / 24%)); }
.dpt-review { width: min(700px, calc(100vw - 32px)); }
.dpt-recovery-batch { display: grid; gap: 6px; min-width: 0; padding: 10px 0; border-top: .5px solid var(--dpt-line); }
.dpt-recovery-batch h3 { margin: 0; font-size: 14px; overflow-wrap: anywhere; }
.dpt-recovery-items li { align-items: center; padding-block: 4px; }
.dpt-recovery-title { display: grid; gap: 2px; min-width: 0; overflow-wrap: anywhere; }
.dpt-skill-diff-files { padding-block: 4px; overflow-wrap: anywhere; }
.dpt-skill-diff { max-height: 280px; }
.dpt-skill-diff span { display: block; white-space: pre-wrap; overflow-wrap: anywhere; }
.dpt-skill-diff [data-diff='+'] { background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 18%, transparent); }
.dpt-skill-diff [data-diff='-'] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 18%, transparent); }
.dpt-skill-diff-sides { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(250px, 100%), 1fr)); gap: 10px; }
.dpt-skill-diff-sides > section { min-width: 0; }
.dpt-modal-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
.dpt-modal-head h2 { min-width: 0; overflow-wrap: anywhere; }
.dpt-modal-head > button { flex-shrink: 0; }
.dpt-project-dialog { box-sizing: border-box; width: min(540px, calc(100vw - 32px)); }
.dpt-project-dialog .dpt-modal-head { margin-bottom: 18px; }
.dpt-project-dialog .dpt-modal-head > button { flex: none; padding: 0; width: 32px; height: 32px; }
.dpt-project-fields { display: grid; gap: 16px; min-width: 0; margin: 0; padding: 0; border: 0; }
.dpt-project-name > input, .dpt-project-path > input { width: 100%; min-width: 0; }
.dpt-project-sources { display: grid; gap: 8px; min-width: 0; }
.dpt-project-sources h3 { color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; margin: 0; }
.dpt-project-folders {
  position: relative; display: grid; gap: 8px; border: 1px solid var(--dpt-line); border-radius: var(--dsw-radius-md, 10px);
  background: var(--dpt-entry); padding: 8px; min-width: 0;
}
.dpt-project-folders[data-empty] { min-height: 100px; place-content: center; }
.dpt-project-folders > span { justify-self: start; }
.dpt-project-dropzone {
  position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: 4px; min-width: 0; padding: 12px; border-radius: inherit;
  text-align: center; pointer-events: none; color: var(--dsw-alias-label-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, var(--dpt-entry) 88%);
  box-shadow: inset 0 0 0 1.5px dashed var(--dsw-alias-brand-primary);
  animation: dpt-project-drop-in .12s ease-out;
}
.dpt-project-dropzone > svg { flex: none; color: var(--dsw-alias-brand-primary); }
.dpt-project-dropzone strong { max-width: 100%; font-size: 13px; font-weight: 600; line-height: 18px; overflow-wrap: anywhere; }
.dpt-project-dropzone span { max-width: 100%; font-size: 11.5px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
.dpt-project-dropzone[data-kind='unsupported'] {
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 8%, var(--dpt-entry) 88%);
  box-shadow: inset 0 0 0 1.5px dashed var(--dsw-alias-label-tertiary);
}
.dpt-project-dropzone[data-kind='unsupported'] > svg { color: var(--dsw-alias-label-tertiary); }
.dpt-project-dropzone[data-kind='unsupported'] strong { font-weight: 500; }
@keyframes dpt-project-drop-in { from { opacity: .5; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .dpt-project-dropzone { animation: none; } }
.dpt-project-rows { list-style: none; padding: 0; margin: 0; max-height: min(230px, 33dvh); overflow: auto; }
.dpt-project-row { display: flex; align-items: center; gap: 8px; padding: 6px 4px; }
.dpt-project-row + .dpt-project-row { border-top: 1px solid var(--dpt-line); }
.dpt-project-row > svg { flex: none; color: var(--dsw-alias-label-secondary); }
.dpt-project-row-name { display: grid; flex: 1; min-width: 0; }
.dpt-project-row-name > .dpt-mono { font-size: 11px; }
.dpt-project-primary, .dpt-project-write { display: flex; align-items: center; gap: 6px; }
.dpt-project-primary { flex: none; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dpt-project-primary > span:not([data-selected]) { visibility: hidden; }
.dpt-project-write { font-size: 12px; }
.dpt-project-primary input, .dpt-project-write input { margin: 0; accent-color: var(--dsw-alias-brand-primary); }
.dpt-project-help { margin-block-start: 4px; font-size: 11px; }
.dpt-project-actions { padding-top: 16px; }
.dpt-project-path { display: flex; align-items: center; gap: 6px; min-width: 0; }
.dpt-project-dialog.dpt :is(.dpt-project-name, .dpt-project-path) > input:focus-visible {
  outline-offset: -1px; border-color: transparent;
}
.dpt-project-browser { display: grid; grid-template-columns: minmax(0, 1fr); min-width: 0; gap: 8px; }
.dpt-project-browser:focus { outline: 0; }
.dpt-project-location { display: flex; min-width: 0; align-items: center; gap: 6px; }
.dpt-project-crumbs {
  display: flex; flex: 1 1 0; align-items: center; min-width: 0; gap: 3px;
  overflow-x: auto; scrollbar-width: none;
}
.dpt-project-location > *, .dpt-project-crumbs > * { flex-shrink: 0; }
.dpt-project-location > .dpt-project-crumbs { flex-shrink: 1; }
.dpt-project-crumbs svg, .dpt-project-directory > svg:last-child { color: var(--dsw-alias-label-tertiary); }
.dpt .dpt-project-crumbs button, .dpt-project-current-crumb {
  max-width: 14ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding-inline: 5px;
}
.dpt .dpt-project-crumbs button { padding-inline: 5px; color: var(--dsw-alias-label-secondary); }
.dpt .dpt-project-crumbs button:focus-visible { outline-offset: -2px; }
.dpt-project-current-crumb { font-weight: 600; }
.dpt-project-browser-pane {
  block-size: min(280px, 39dvh); min-block-size: 90px; overflow: auto; overscroll-behavior: contain;
  scrollbar-gutter: stable; border: 1px solid var(--dpt-line); border-radius: var(--dsw-radius-md, 10px);
  background: var(--dpt-entry);
}
.dpt-project-browser-pane > ul { list-style: none; padding: 4px; display: grid; gap: 1px; }
.dpt-project-dir-row {
  display: flex; align-items: center; gap: 4px; min-width: 0; border-radius: 6px; padding-inline-start: 6px;
}
.dpt-project-dir-row:hover { background: var(--dpt-hover); }
.dpt-project-dir-row[data-selected] { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); }
.dpt-project-dir-check {
  display: inline-flex; align-items: center; justify-content: center; flex: none;
  width: 24px; height: 28px; cursor: pointer;
}
.dpt-project-dir-check input { margin: 0; accent-color: var(--dsw-alias-brand-primary); cursor: pointer; }
.dpt-project-dir-check input:disabled { cursor: default; }
.dpt .dpt-project-directory {
  display: flex; justify-content: flex-start; flex: 1 1 0; min-width: 0; min-height: 32px;
  text-align: start; background: transparent; border: 0; box-shadow: none;
}
.dpt .dpt-project-directory:hover { background: transparent; }
.dpt .dpt-project-directory:focus-visible { outline-offset: -2px; }
.dpt-project-directory > span:first-of-type { flex: 1; min-width: 0; }
.dpt-project-dir-added {
  flex: none; font-size: 11px; color: var(--dsw-alias-label-tertiary); padding-inline: 4px;
}
.dpt-project-browser-filter { display: flex; align-items: center; gap: 6px; }
.dpt-project-browser-filter > input { flex: 1 1 0; min-width: 0; height: 30px; font-size: 12.5px; }
.dpt-project-browser-filter > label { flex: none; }
.dpt-project-selected-tray {
  display: flex; flex-direction: column; gap: 6px; padding: 8px 10px;
  border: 1px solid var(--dpt-line); border-radius: var(--dsw-radius-md, 10px);
  background: var(--dpt-entry); font-size: 12px;
}
.dpt-project-selected-head {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  color: var(--dsw-alias-label-secondary);
}
.dpt-project-selected-chips {
  display: flex; flex-wrap: wrap; gap: 5px; max-height: 68px; overflow-y: auto;
}
.dpt-project-chip {
  display: inline-flex; box-sizing: border-box; align-items: center; gap: 4px; max-width: 100%; min-width: 0;
  padding: 2px 6px 2px 8px; border-radius: 999px; font-size: 11.5px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-label-primary);
}
.dpt-project-chip > button {
  display: inline-flex; align-items: center; justify-content: center;
  flex: none; width: 16px; height: 16px; padding: 0; border: 0; border-radius: 50%;
  background: transparent; color: var(--dsw-alias-label-secondary); cursor: pointer;
}
.dpt-project-chip > button:hover { background: var(--dpt-hover); color: var(--dsw-alias-label-primary); }
.dpt-project-browser-status { padding: 12px; }
.dpt-project-browser-footer {
  display: flex; justify-content: space-between; flex-wrap: wrap; align-items: center;
  gap: 8px; padding-top: 10px; border-top: 1px solid var(--dpt-line);
}
.dpt-project-browser-footer .dpt-actions { margin-inline-start: auto; }
@container (max-width: 400px) {
  .dpt-project-dialog .dpt-project-name > input, .dpt-project-dialog .dpt-project-path > input { font-size: 16px; }
}
.dpt-files-tab {
  display: flex; flex-direction: column; height: 100%; min-height: 0; min-width: 0;
  background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary);
}
.dpt-files-head {
  display: flex; align-items: center; gap: 6px; padding: 8px 10px;
  border-bottom: .5px solid var(--dpt-line); flex: none; min-width: 0;
}
.dpt-files-head-title {
  flex: 1 1 0; min-width: 0; display: flex; align-items: center; gap: 6px;
  font-size: 13px; font-weight: 500;
}
.dpt-files-head-actions { display: flex; align-items: center; gap: 2px; flex: none; }
.dpt-files-search-bar {
  display: flex; align-items: center; gap: 6px; padding: 6px 10px;
  border-bottom: .5px solid var(--dpt-line); flex: none;
}
.dpt-files-search-bar > input { flex: 1 1 0; height: 28px; font-size: 12.5px; }
.dpt-files-body {
  flex: 1 1 0; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 6px 4px 16px;
}
.dpt-files-tree, .dpt-files-tree ul { list-style: none; margin: 0; padding: 0; }
.dpt-files-root + .dpt-files-root { margin-top: 6px; padding-top: 6px; border-top: .5px solid var(--dpt-line); }
.dpt-files-item { display: flex; align-items: center; min-width: 0; border-radius: 6px; transition: background var(--dpt-ease); }
.dpt-files-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dpt-files-row {
  display: flex; align-items: center; flex: 1 1 0; min-width: 0; gap: 6px;
  padding: 4px 8px; border: 0; border-radius: 6px; background: transparent; color: inherit;
  cursor: pointer; text-align: start; font-size: 12.5px; line-height: 20px;
}
.dpt-files-row-copy {
  flex: none; opacity: 0; margin-inline-end: 4px;
  transition: opacity var(--dpt-ease);
}
.dpt-files-item:hover .dpt-files-row-copy,
.dpt-files-item:focus-within .dpt-files-row-copy { opacity: 1; }
.dpt-files-row-root { font-weight: 600; color: var(--dsw-alias-label-primary); }
.dpt-files-row-label { flex: 1 1 0; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dpt-files-row-sub { color: var(--dpt-muted); font-size: 11px; flex: 0 1 auto; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dpt-files-caret {
  display: inline-grid; place-items: center; width: 14px; height: 14px; flex: none; color: var(--dpt-muted);
  transition: transform var(--dpt-ease);
}
.dpt-files-caret[data-open='true'] { transform: rotate(90deg); }
.dpt-files-status { padding: 8px 12px; color: var(--dpt-muted); font-size: 12px; }
.dpt-files-title-chip { display: inline-flex; align-items: center; gap: 6px; min-width: 0; }
.dpt-confirm-list { display: grid; gap: 8px; }
.dpt-confirm-list > section { padding: 8px 10px; border-radius: var(--dsw-radius-sm, 8px); background: var(--dpt-module); }
.dpt-confirm-list ul { padding-inline-start: 18px; overflow-wrap: anywhere; }
.dpt pre { margin: 0; font: inherit; border: .5px solid var(--dpt-line); border-radius: var(--dsw-radius-sm, 8px); background: var(--dpt-entry); padding: 10px; max-height: 38dvh; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
.dpt-composer { display: inline-flex; gap: 6px; align-items: center; container-type: normal; }
.dpt-composer-action--fallback {
  display: grid; place-items: center; flex: none; width: 32px; height: 32px; padding: 0;
  border: 0; border-radius: 50%; corner-shape: round;
  cursor: pointer; transition: background-color 100ms ease;
}
.dpt .dpt-composer-action {
  background: var(--dsw-specific-selector);
  color: var(--dsw-alias-label-primary);
}
.dpt .dpt-composer-action:disabled { opacity: 1; cursor: default; }
.dpt-composer-action:disabled svg { opacity: .4; }
.dpt-composer-action.dpt-composer-undo {
  background: var(--dsw-alias-button-tool-bar-fill);
  color: var(--dsw-alias-label-secondary);
}
@media (hover: hover) {
  .dpt .dpt-composer-action:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-solid); }
  .dpt .dpt-composer-action.dpt-composer-undo:hover {
    background: var(--dsw-alias-button-tool-bar-hover);
    color: var(--dsw-alias-label-primary);
  }
}
.dpt-composer .dpt-message { font-size: 11px; max-width: 180px; padding: 2px 6px; }
@container (max-width: 560px) {
  .dpt .dpt-search, .dpt-bar > input[type='search'] { flex: 1 1 100%; width: 100%; }
  .dpt-toolbar-right { justify-content: flex-start; width: 100%; }
  .dpt-quick-actions--hover { display: none; }
  .dpt-summary { white-space: normal; overflow-wrap: anywhere; }
  .dpt-row-summary { white-space: normal; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .dpt-actions { row-gap: 4px; }
  .dpt-drawer { padding: 10px 12px 12px 12px; }
  .dpt-floating-batch { border-radius: var(--dsw-radius-md, 10px); }
}
@media (prefers-reduced-motion: reduce) {
  .dpt button, .dpt-chevron, .dpt-composer-action, .dpt-switch, .dpt-switch-thumb { transition: none; }
  .dpt-spin { animation: none; }
}
`

    const contextStyles = `
.dpt-context-view { box-sizing: border-box; width: 100%; max-width: 1000px; margin-inline: auto; padding: 22px clamp(12px, 2.6vw, 32px) 28px; font-variant-numeric: tabular-nums; }
.dpt-context-grid { display: grid; gap: 14px; }
.dpt-context-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.dpt-context-pair[data-stack] { grid-template-columns: minmax(0, 1fr); }
.dpt-context-card { min-width: 0; padding: 17px 20px; border: 1px solid var(--dpt-line); border-radius: 14px; background: var(--dsw-alias-bg-base); }
.dpt-context-card h2 { font-weight: 600; }
.dpt-context-caption { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.dpt-context-view .dpt-context-card dl { margin-top: 15px; }
.dpt-context-occupancy { display: flex; align-items: center; gap: clamp(12px, 2.4cqi, 28px); margin-top: 17px; }
.dpt-context-occupancy > dl { flex: 1; min-width: 0; }
.dpt-context-overview dl { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 8px; }
.dpt-context-overview dl > div { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap-reverse; padding: 9px 12px; background: var(--dpt-module); border-radius: 8px; }
.dpt-context-overview dt { color: var(--dsw-alias-label-secondary); }
.dpt-context-overview dd { order: -1; font-size: 22px; font-weight: 600; line-height: 1.2; }
.dpt-context-event-counts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-block: 12px; }
.dpt-context-event-counts span { display: flex; align-items: center; gap: 5px; padding: 5px 8px; border-radius: 6px; background: var(--dpt-module); }
.dpt-context-event-counts strong { margin-inline-start: auto; }
@container (min-width: 661px) {
  .dpt-context-pair[data-stack] .dpt-context-event-counts { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  .dpt-context-pair[data-stack] .dpt-context-tool-list { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 18px; }
}
.dpt-context-event-dot { flex: 0 0 7px; height: 7px; border-radius: 50%; width: 7px; background: var(--part); }
.dpt-context-event-list, .dpt-context-tool-list { list-style: none; padding: 0; }
.dpt-context-event-list li { display: flex; align-items: center; gap: 7px; padding-block: 5px; border-top: 1px solid var(--dpt-line); }
.dpt-context-event-list time { margin-inline-start: auto; }
.dpt-context-tool-list { display: grid; gap: 8px; margin-top: 12px !important; }
.dpt-context-tool-line { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 8px; align-items: baseline; }
.dpt-context-tool-name { overflow-wrap: anywhere; }
@container (max-width: 550px) { .dpt-context-overview dl { grid-template-columns: repeat(2, minmax(0,1fr)); } }
.dpt-context-gauge { position: relative; display: grid; place-content: center; justify-items: center; flex: 0 0 clamp(100px, 14cqi, 144px); aspect-ratio: 1; }
.dpt-context-gauge svg { position: absolute; inset: 0; width: 100%; height: 100%; }
.dpt-context-gauge strong { font-size: clamp(20px, 3.2cqi, 32px); line-height: 1.2; letter-spacing: -.04em; }
.dpt-context-gauge span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dpt-context-view .dpt-context-metrics { display: grid; gap: 6px; margin: 0; }
.dpt-context-metrics > div { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 2px 10px; padding: 6px 9px; border-radius: 6px; background: var(--dpt-module); }
.dpt-context-metrics dt { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 16px; }
.dpt-context-metrics dd, .dpt-context-sample strong { font-weight: 600; }
.dpt-context-metrics dd { line-height: 19px; }
.dpt-context-metrics dd small { font-size: 11px; font-weight: 400; }
.dpt-context-ranks { display: grid; gap: 11px; }
.dpt-context-rank { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: baseline; gap: 4px 7px; }
.dpt-context-rank dt { font-weight: 500; }
.dpt-context-rank dd { text-align: end; }
.dpt-context-rank dd:nth-child(3) { min-width: 41px; font-weight: 600; }
.dpt-context-rank-track { grid-column: 1 / -1; height: 7px; border-radius: 4px; background: var(--dpt-module); overflow: hidden; }
.dpt-context-rank-track span { display: block; height: 100%; background: var(--part); border-radius: inherit; }
.dpt-context-series-head, .dpt-context-comparison { display: grid; align-content: start; gap: 10px; }
.dpt-context-sample { display: flex; align-items: center; justify-content: space-between; gap: 6px 10px; }
.dpt-context-sample-value { display: grid; min-width: 0; grid-template-columns: minmax(0, 1fr); gap: 2px; }
.dpt-context-sample-value > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dpt-context-series { display: flex; flex-direction: column; }
.dpt-context-comparison { container-type: inline-size; }
.dpt-context-series .dpt-context-chart { flex: 1; grid-template-rows: minmax(112px, 1fr) auto; max-block-size: 240px; }
.dpt-context-series .dpt-context-plot { height: auto; }
.dpt-context-comparison-metrics { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin: 0 !important; }
@container (max-width: 340px) { .dpt-context-comparison-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.dpt-context-comparison-metrics > div { min-width: 0; padding: 7px 9px; border-radius: 6px; background: var(--dpt-module); }
.dpt-context-comparison-metrics dt { color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 16px; }
.dpt-context-comparison-metrics dd { margin-top: 2px; font-size: 14px; font-weight: 600; line-height: 18px; overflow-wrap: anywhere; }
.dpt-context-comparison-metrics dd small { display: block; color: var(--dsw-alias-label-secondary); font-size: 11px; font-weight: 400; }
.dpt-context-comparison-links { display: grid; gap: 6px; padding: 0; margin: 0; list-style: none; }
.dpt-context-comparison-links li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 3px 8px; padding-top: 7px; border-top: 1px solid var(--dpt-line); }
.dpt-context-comparison-links button { min-width: 0; padding: 0; border: 0; color: var(--dpt-accent); background: transparent; text-align: start; cursor: pointer; font: inherit; }
.dpt-context-comparison-links button:hover { text-decoration: underline; }
.dpt-context-comparison-links button[aria-pressed=true] { font-weight: 700; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
.dpt-context-comparison-links button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; border-radius: 3px; }
.dpt-context-comparison-links strong { text-align: end; font-size: 12px; }
.dpt-context-comparison-links small { grid-column: 1 / -1; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.dpt-context-sample strong { color: var(--dpt-accent); font-size: 16px; }
.dpt-context-stepper { display: none; }
.dpt-context-stepper button { width: 32px; height: 32px; background: var(--dpt-module); border: 0; border-radius: 6px; font-size: 20px; cursor: pointer; color: inherit; }
.dpt-context-stepper button:disabled { opacity: .4; cursor: default; }
@container (max-width: 450px) { .dpt-context-stepper { display: inline-flex; flex: none; gap: 3px; } }
.dpt-context-chart { display: grid; grid-template-columns: max-content minmax(0, 1fr); column-gap: 8px; margin: 17px 4px 0 0; }
.dpt-context-yaxis { position: relative; width: 4.5ch; }
.dpt-context-yaxis span { position: absolute; right: 0; transform: translateY(-50%); font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dpt-context-plot { position: relative; height: 104px; min-width: 0; }
.dpt-context-plot svg { display: block; width: 100%; height: 100%; overflow: visible; }
.dpt-context-plot button { position: absolute; top: 0; bottom: 0; border: 0; background: transparent; color: var(--dpt-accent); padding: 0; cursor: pointer; }
.dpt-context-plot button:focus-visible { outline: 2px solid currentColor; outline-offset: -2px; border-radius: 4px; }
.dpt-context-dot { position: absolute; width: 7px; height: 7px; border: 1.5px solid var(--dsw-alias-bg-base); background: var(--dpt-chart-blue); border-radius: 50%; transform: translate(-50%, -50%); pointer-events: none; }
.dpt-context-dot[data-selected] { width: 11px; height: 11px; box-shadow: 0 0 0 3px color-mix(in srgb, var(--dpt-chart-blue) 22%, transparent); }
.dpt-context-xaxis { grid-column: 2; position: relative; height: 18px; margin-top: 7px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.dpt-context-xaxis span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.dpt-context-note { margin-top: 12px !important; color: var(--dsw-alias-label-secondary); }
@container (max-width: 660px) { .dpt-context-grid { gap: 10px; } .dpt-context-pair { grid-template-columns: minmax(0, 1fr); gap: 10px; } .dpt-context-card { padding: 14px 16px; } .dpt-context-occupancy { gap: 24px; } .dpt-context-gauge { flex-basis: 104px; } }
`

    const projectDropCss = `
.dpt-sidebar-drop {
  position: fixed; box-sizing: border-box; z-index: 50; display: flex; align-items: center; justify-content: center;
  padding: 12px; pointer-events: none; border-radius: 12px;
  border: 1.5px dashed var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent);
  box-shadow: inset 0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);
  animation: dpt-sidebar-drop-in .12s ease-out;
}
.dpt-sidebar-drop[data-kind='unsupported'] {
  border-color: var(--dsw-alias-label-tertiary);
  background: color-mix(in srgb, var(--dsw-alias-label-tertiary) 8%, transparent);
}
.dpt-sidebar-drop-card {
  display: grid; justify-items: center; gap: 4px; box-sizing: border-box; width: max-content;
  max-width: min(260px, calc(100vw - 40px)); padding: 12px 14px; border-radius: 10px;
  text-align: center; color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-layer-1);
  border: .5px solid var(--dsw-alias-border-l3, var(--dpt-line, rgb(128 128 128 / 25%)));
  box-shadow: 0 10px 30px rgb(0 0 0 / 18%);
}
.dpt-sidebar-drop-card > svg { color: var(--dsw-alias-brand-primary); }
.dpt-sidebar-drop[data-kind='unsupported'] .dpt-sidebar-drop-card > svg { color: var(--dsw-alias-label-tertiary); }
.dpt-sidebar-drop-card strong { font-size: 13px; font-weight: 600; line-height: 18px; }
.dpt-sidebar-drop-card span { font-size: 11.5px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
@keyframes dpt-sidebar-drop-in { from { opacity: .5; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .dpt-sidebar-drop { animation: none; } }
`

    async function request(feature, payload = {}, signal) {
      const response = await fetch('api/dsh-powertools', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ feature, ...payload }), signal,
      })
      const value = await response.json().catch(() => null)
      if (!response.ok || !value) throw Object.assign(new Error(value?.error ?? '无法连接 DSH 工具箱。'), { status: response.status })
      return value
    }

    const button = (text, click, { className = '', icon, iconSize = 14, iconClass = '', ...props } = {}) => h(Button, {
      size: 'sm', onClick: click, ...props, className: `dpt-button ${className}`,
    }, icon && h(Icon, { name: icon, size: iconSize, className: iconClass }), text)
    const primary = (text, click, props) => button(text, click, { variant: 'primary', className: 'dpt-primary', ...props })
    const iconButton = (label, icon, click, { className = '', iconSize = 14, iconClass = '', ...props } = {}) => button('', click, {
      icon, iconSize, iconClass, className: `dpt-icon-btn ${className}`, 'aria-label': label, title: props.title ?? label, ...props,
    })
    const option = (value, text) => h('option', { key: value, value }, text)
    const field = (label, control) => h('label', { className: 'dpt-field' }, h('span', null, label), control)
    const muted = (text, props) => h('p', { className: 'dpt-muted', ...props }, text)
    const code = text => h('code', { className: 'dpt-mono', dir: 'ltr' }, text)
    const filterInput = (label, value, set, className = 'dpt-search') => h('input', {
      type: 'search', className, 'aria-label': label, placeholder: label, value,
      onChange: e => set(e.target.value),
      onKeyDown: e => { if (e.key === 'Escape' && value) { e.preventDefault(); set('') } },
    })
    const pick = (label, value, set, options) => h('select', { 'aria-label': label, value, onChange: e => set(e.target.value) }, options)
    const feedback = (message, error, dismiss) => message && h('div', { className: 'dpt-message' },
      h('div', { className: 'dpt-message-text', role: error ? 'alert' : 'status' }, message),
      dismiss && button('', dismiss, { icon: 'x', iconSize: 13, className: 'dpt-close', 'aria-label': '关闭反馈' }))
    const matches = (query, ...values) => values.some(value => value?.toLowerCase().includes(query.trim().toLowerCase()))
    const formatBytes = bytes => {
      if (!Number.isFinite(bytes)) return ''
      if (bytes < 1024) return `${bytes} B`
      if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`
      return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`
    }
    const localTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    const asDate = value => {
      if (value instanceof Date) return Number.isFinite(value.getTime()) ? value : null
      const timestamp = typeof value === 'number' ? value : Date.parse(value ?? '')
      return Number.isFinite(timestamp) ? new Date(timestamp) : null
    }
    const formatLocalDateTime = (value, { seconds = false } = {}) => {
      const date = asDate(value)
      if (!date) return ''
      try {
        return new Intl.DateTimeFormat(undefined, {
          year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
          ...(seconds ? { second: '2-digit' } : {}),
        }).format(date)
      } catch { return date.toLocaleString() }
    }
    const formatTimestampDetails = value => {
      const formatted = formatLocalDateTime(value, { seconds: true })
      return formatted ? `${formatted} · ${localTimeZone}` : ''
    }
    const formatLocalDate = value => {
      const date = asDate(value)
      if (!date) return ''
      try { return new Intl.DateTimeFormat(undefined, { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date) }
      catch { return date.toLocaleDateString() }
    }
    const formatShortTime = ts => {
      const date = asDate(ts)
      if (!date || date.getTime() <= 0) return ''
      const now = new Date()
      const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
      const hm = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
      if (sameDay) return `今天 ${hm}`
      const md = `${date.getMonth() + 1}/${date.getDate()}`
      return date.getFullYear() === now.getFullYear() ? `${md} ${hm}` : `${date.getFullYear()}/${md}`
    }
    const identity = value => value
    const workspaceTitle = (workspace, t) => workspace.title === 'default-workspace'
      ? (t ? t('defaultWorkspace') : '默认工作区') : workspace.title
    const chartColor = {
      blue: 'var(--dpt-chart-blue)', amber: 'var(--dpt-chart-amber)', teal: 'var(--dpt-chart-teal)', violet: 'var(--dpt-chart-violet)',
      rose: 'var(--dpt-chart-rose)', green: 'var(--dpt-chart-green)', coral: 'var(--dpt-chart-coral)', neutral: 'var(--dpt-chart-neutral)',
    }
    const rankedChartColors = [chartColor.blue, chartColor.teal, chartColor.violet, chartColor.amber, chartColor.rose]
    // Workspace identity uses the same categorical tokens as the charts, so no two badges share a hue.
    const workspaceBadgeColors = [chartColor.blue, chartColor.teal, chartColor.violet, chartColor.amber, chartColor.rose, chartColor.green]

    function assignWorkspaceBadgeColors(workspaces) {
      // The oldest workspace takes the first color, so adding one later never repaints the others.
      const ordered = [...workspaces].sort((a, b) =>
        (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.workspaceId.localeCompare(b.workspaceId))
      const colors = new Map()
      for (const [index, workspace] of ordered.entries()) {
        colors.set(workspace.workspaceId, workspaceBadgeColors[index % workspaceBadgeColors.length])
      }
      return colors
    }

    function WorkspaceBadge({ workspace, workspaceColors, orphanedCwd, t }) {
      const label = workspace ? workspaceTitle(workspace, t) : t(orphanedCwd ? 'workspaceUnregistered' : 'ungrouped')
      let accent = 'var(--dsw-alias-label-secondary)'
      let title = label
      if (workspace) {
        accent = workspaceColors.get(workspace.workspaceId) ?? workspaceBadgeColors[0]
        if (workspace.path) title = `${label}\n${workspace.path}`
      } else if (orphanedCwd) {
        accent = 'var(--dsw-alias-state-warn-primary)'
        title = `${t('workspaceMissing')}\n${orphanedCwd}`
      }
      return h('span', {
        className: 'dpt-workspace-badge', title, dir: 'auto',
        'data-workspace-badge': workspace?.workspaceId ?? '', 'data-workspace-missing': orphanedCwd ? true : undefined,
        style: { '--dpt-workspace-color': accent },
      }, label)
    }

    function Segmented({ label, value, onChange, items }) {
      return h('div', { className: 'dpt-seg', role: 'group', 'aria-label': label }, items.map(item =>
        h('button', {
          key: item.value, type: 'button', className: 'dpt-seg-btn',
          'aria-pressed': value === item.value,
          'data-alert': item.alert || undefined,
          disabled: item.disabled,
          onClick: () => { if (!item.disabled) onChange(item.value) },
        },
        h('span', null, item.label),
        item.count !== undefined && item.count !== null && h('span', { className: 'dpt-seg-count' }, item.count))))
    }

    function Switch({ checked, onChange, label, disabled }) {
      return h('button', {
        type: 'button', role: 'switch', className: 'dpt-switch',
        'aria-checked': Boolean(checked), 'aria-label': label, title: label, disabled,
        onClick: e => { e.stopPropagation(); onChange(!checked) },
      }, h('span', { className: 'dpt-switch-thumb', 'aria-hidden': true }))
    }

    function useToast() {
      const [toast, setToast] = useState(null)
      const [hovered, setHovered] = useState(false)
      useEffect(() => {
        if (!toast || toast.error || hovered) return
        const duration = toast.sticky ? 8000 : 2600
        const timer = setTimeout(() => setToast(null), duration)
        return () => clearTimeout(timer)
      }, [toast, hovered])
      const show = (content, { error = false, sticky = false } = {}) => {
        if (!content) { setToast(null); return }
        setToast({ id: Date.now() + Math.random(), content, error, sticky })
      }
      const node = toast && h('div', {
        className: 'dpt-toast', 'data-error': toast.error || undefined,
        onMouseEnter: () => setHovered(true), onMouseLeave: () => setHovered(false),
      },
      h('div', { className: 'dpt-toast-body', role: toast.error ? 'alert' : 'status' }, toast.content),
      button('', () => setToast(null), { icon: 'x', iconSize: 13, className: 'dpt-close', 'aria-label': '关闭提示' }))
      return { show, dismiss: () => setToast(null), node }
    }

    function scrollContainerFor(node) {
      let current = node
      while (current) {
        const style = getComputedStyle(current)
        const scrollable = /^(auto|scroll|overlay)$/.test(style.overflowY)
        if (scrollable && current.scrollHeight > current.clientHeight) return current
        current = current.parentElement
      }
      return document.scrollingElement
    }

    function useInfiniteScroll(total, resetKey, step = 50) {
      const [state, setState] = useState({ key: resetKey, limit: step })
      const sentinelRef = useRef(null)
      const limit = state.key === resetKey ? state.limit : step
      const hasMore = total > limit
      useEffect(() => {
        if (state.key !== resetKey) setState({ key: resetKey, limit: step })
      }, [resetKey, step, state.key])
      useEffect(() => {
        const node = sentinelRef.current
        if (!node || !hasMore || typeof IntersectionObserver === 'undefined') return
        const observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) {
            setState(previous => ({
              key: resetKey,
              limit: Math.min(total, (previous.key === resetKey ? previous.limit : step) + step),
            }))
          }
        }, { rootMargin: '360px 0px' })
        observer.observe(node)
        return () => observer.disconnect()
      }, [hasMore, limit, resetKey, step, total])
      return {
        limit,
        hasMore,
        sentinel: hasMore && h('li', { ref: sentinelRef, className: 'dpt-sentinel', 'aria-hidden': true }),
      }
    }

    function PanelSection({ title, summary, toolbar, headingActions, children }) {
      return h('section', { 'aria-label': title },
        h('header', { className: 'dpt-heading' }, h('h3', null, title),
          summary && h('p', { className: 'dpt-summary' }, summary), headingActions),
        h('div', { className: 'dpt-section-body' }, toolbar, children))
    }

    const empty = (message, onReset) => h('div', { className: `dpt-card dpt-empty${onReset ? ' dpt-empty-row' : ''}` },
      muted(message, { role: 'status' }),
      onReset && button('重置筛选', onReset, { icon: 'x', iconSize: 13 }))
    // Placeholder rows keep a panel's shape while its first read is still in flight.
    const skeleton = (label, rows = 4) => h('div', { className: 'dpt-skeleton', role: 'status' },
      h('span', { className: 'dpt-sr' }, label),
      Array.from({ length: rows }, (_, index) => h('div', { key: index, className: 'dpt-skeleton-row' })))
    const pill = (text, tone = 'idle', id) => h('span', { id, className: 'dpt-pill', 'data-tone': tone }, text)

    function useHostStatus() {
      const [state, setState] = useState({ loading: true })
      const active = useRef(null)
      async function check() {
        active.current?.abort()
        const controller = new AbortController()
        active.current = controller
        setState(previous => ({ ...previous, loading: true, error: '' }))
        try {
          const info = await request('capabilities', {}, controller.signal)
          if (!controller.signal.aborted) setState({ info })
        } catch (error) {
          if (!controller.signal.aborted) setState(previous => ({ ...previous, loading: false, error: error.message, failed: true }))
        }
      }
      useEffect(() => {
        void check()
        return () => active.current?.abort()
      }, [])
      return { ...state, check, dismiss: () => setState(previous => ({ ...previous, error: '' })) }
    }

    function PathLine({ value, label = '路径' }) {
      const [copied, setCopied] = useState(false)
      const [error, setError] = useState('')
      const timer = useRef(null)
      useEffect(() => () => clearTimeout(timer.current), [])
      async function copy() {
        clearTimeout(timer.current)
        setError('')
        try {
          if (!await writeClipboard(value)) throw new Error('clipboard unavailable')
          setCopied(true)
          timer.current = setTimeout(() => setCopied(false), 1800)
        } catch {
          setCopied(false)
          setError('无法访问剪贴板。可以选择并复制路径。')
        }
      }
      return h(React.Fragment, null, h('div', { className: 'dpt-path' }, code(value),
        button(copied ? '已复制' : '复制', copy, {
          icon: copied ? 'check' : 'copy', iconSize: 12,
          className: 'dpt-copy', 'data-copied': copied || undefined,
          'aria-label': copied ? `已复制${label}` : `复制${label}`,
        })),
      feedback(error, true, () => setError('')))
    }

    function DisclosureRow({
      title, tag, chips, detail, workspaceBadges, badge, tone = 'idle', expanded, onToggle,
      selectable, quickActions, alwaysActions, trailing, children, ...props
    }) {
      const id = React.useId()
      const descriptions = [tag && `${id}-tag`, workspaceBadges && `${id}-workspaces`, detail && `${id}-detail`, badge && `${id}-status`, trailing != null && `${id}-value`].filter(Boolean).join(' ')
      const summary = detail && h('span', { id: `${id}-detail`, className: 'dpt-muted dpt-ellipsis dpt-row-summary', dir: 'auto' }, detail)
      return h('li', {
        className: 'dpt-row', 'data-open': expanded || undefined,
        'data-selected': selectable?.checked || undefined, ...props,
      },
      h('div', { className: 'dpt-row-main' },
        selectable && h('label', {
          className: 'dpt-lead-cell',
          onClick: e => e.stopPropagation(),
        },
        h('span', { className: 'dpt-indicator', 'data-tone': tone, 'aria-hidden': true }),
        h('input', {
          type: 'checkbox', className: 'dpt-row-checkbox',
          checked: selectable.checked, 'aria-label': selectable.label,
          onChange: e => selectable.onChange(e.target.checked, Boolean(e.nativeEvent?.shiftKey)),
        })),
        h(onToggle ? 'button' : 'div', onToggle ? {
          type: 'button', className: 'dpt-disclosure', onClick: onToggle,
          'aria-label': title, 'aria-expanded': expanded, 'aria-controls': id,
          'aria-describedby': descriptions || undefined,
        } : { className: 'dpt-disclosure dpt-row-static' },
        !selectable && h('span', { className: 'dpt-indicator', 'data-tone': tone, 'aria-hidden': true }),
        h('span', { className: 'dpt-row-label' },
          h('span', { className: 'dpt-row-title' },
            h('strong', { className: 'dpt-ellipsis', dir: 'auto' }, title),
            tag && h('span', { id: `${id}-tag`, className: 'dpt-row-tag dpt-mono', dir: 'ltr' }, tag),
            chips),
          workspaceBadges
            ? h('span', { className: 'dpt-row-meta' }, h('span', { id: `${id}-workspaces`, className: 'dpt-workspace-badges' }, workspaceBadges), summary)
            : summary)),
        h('div', { className: 'dpt-row-end' },
          quickActions && h('div', { className: 'dpt-quick-actions dpt-quick-actions--hover' }, quickActions),
          alwaysActions && h('div', { className: 'dpt-quick-actions' }, alwaysActions),
          trailing != null && h('span', { id: `${id}-value`, className: 'dpt-row-value' }, trailing),
          (badge || onToggle) && h('span', { className: onToggle ? 'dpt-row-toggle-tail' : '', onClick: onToggle, 'aria-hidden': onToggle ? true : undefined },
            badge && pill(badge, tone, `${id}-status`),
            onToggle && h('span', { className: 'dpt-chevron' }, h(IconChevronRightOutlineRegular, { size: 16 }))))),
      onToggle && h('div', { id, hidden: !expanded, className: 'dpt-drawer' }, expanded && children))
    }

    function useDisclosure() {
      const [choices, setChoices] = useState(() => new Map())
      const bind = (key, initial = false) => {
        const expanded = choices.get(key) ?? initial
        return {
          expanded,
          open: () => setChoices(previous => new Map(previous).set(key, true)),
          onToggle: () => setChoices(previous => new Map(previous).set(key, !expanded)),
        }
      }
      bind.isOpen = (key, initial = false) => choices.get(key) ?? initial
      bind.collapseAll = keys => setChoices(previous => {
        const next = new Map(previous)
        for (const key of keys) next.set(key, false)
        return next
      })
      return bind
    }

    function Modal({ title, close, closeLabel = '关闭', busy = false, review = false, className = '', iconOnlyClose = false, trapTab = false, dialogRef, children }) {
      const dialog = useRef(null)
      const heading = React.useId()
      React.useImperativeHandle(dialogRef, () => dialog.current, [])
      useLayoutEffect(() => {
        const node = dialog.current
        node.showModal()
        node.querySelector('[data-dpt-initial-focus]')?.focus()
        return () => node.close()
      }, [])
      return h('dialog', {
        ref: dialog, className: `dpt dpt-modal${review ? ' dpt-review' : ''}${className ? ` ${className}` : ''}`, 'aria-labelledby': heading,
        onCancel: e => { e.preventDefault(); if (!busy) close() },
        onKeyDown: trapTab ? event => {
          if (event.key !== 'Tab' || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
          const focusable = [...event.currentTarget.querySelectorAll('button, input, [tabindex]')].filter(control =>
            control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length > 0)
          const first = focusable[0]
          const last = focusable.at(-1)
          if (first && event.target === (event.shiftKey ? first : last)) {
            event.preventDefault()
            const next = event.shiftKey ? last : first
            next.focus()
          }
        } : undefined,
      },
      h('style', null, css),
      h('header', { className: 'dpt-modal-head' }, h('h2', { id: heading }, title),
        iconOnlyClose ? iconButton(closeLabel, 'x', close, { disabled: busy })
          : button(closeLabel, close, { icon: 'x', iconSize: 13, disabled: busy })), children)
    }

    const projectFolderName = path => path.split(/[\\/]/).filter(Boolean).at(-1) || path
    const projectParentFolder = value => {
      if (!value) return undefined
      const trimmed = value.replace(/[\\/]+$/, '')
      const sep = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
      if (sep < 0) return undefined
      if (sep === 0) return '/'
      if (sep === 2 && /^[A-Za-z]:/.test(trimmed)) return `${trimmed.slice(0, 3)}`
      return trimmed.slice(0, sep)
    }

    const hostPathFor = () => {
      const bridge = typeof window === 'undefined' ? undefined : window.__DSH_HOST_PATHS__
      return bridge && typeof bridge.pathFor === 'function' ? file => bridge.pathFor(file) : null
    }

    function setDropEffect(event, effect) {
      try { event.dataTransfer.dropEffect = effect } catch { /* Read-only in some synthetic events. */ }
    }

    let lastHandledFileDropAt = 0
    const markHandledFileDrop = () => { lastHandledFileDropAt = Date.now() }

    function isFileDrag(dataTransfer) {
      if (!dataTransfer) return false
      let types = []
      try { types = Array.from(dataTransfer.types ?? []) } catch { return false }
      if (types.some(type => type.startsWith('application/x-dsh'))) return false
      return types.includes('Files')
    }

    function droppedDirectoryPaths(dataTransfer) {
      const files = dataTransfer?.files ? Array.from(dataTransfer.files) : []
      const items = dataTransfer?.items ? Array.from(dataTransfer.items) : []
      const pathFor = hostPathFor()
      const seen = new Set()
      const directories = []
      if (items.length) {
        let fileIndex = 0
        for (const item of items) {
          if (item.kind !== 'file') continue
          const file = files[fileIndex++]
          if (!file) continue
          let directory = false
          try {
            directory = typeof item.webkitGetAsEntry === 'function' && item.webkitGetAsEntry()?.isDirectory === true
          } catch { directory = false }
          if (!directory || !pathFor) continue
          let path = ''
          try { path = pathFor(file) } catch { path = '' }
          if (typeof path === 'string' && path && !seen.has(path)) {
            seen.add(path)
            directories.push(path)
          }
        }
      }
      return { directories, sawFile: files.length > 0 }
    }

    function ProjectFolderBrowser({ startPath, existingPaths = [], t, back, onPick }) {
      const [location, setLocation] = useState({ path: startPath })
      const [state, setState] = useState({})
      const [pathDraft, setPathDraft] = useState(null)
      const [showHidden, setShowHidden] = useState(false)
      const [filter, setFilter] = useState('')
      const [selected, setSelected] = useState([])
      const section = useRef(null)
      const trail = useRef(null)
      const pane = useRef(null)
      const input = useRef(null)
      const edit = useRef(null)
      const restoreEditFocus = useRef(false)
      const listedLocation = useRef(null)
      const existingSet = new Set(existingPaths)
      const selectedSet = new Set(selected)
      const { listing } = state
      const pending = state.location !== location || state.showHidden !== showHidden
      const error = pending ? '' : state.error
      const editing = pathDraft !== null
      const focusSection = () => section.current?.focus({ preventScroll: true })

      useLayoutEffect(() => { section.current.focus({ preventScroll: true }) }, [])
      useLayoutEffect(() => {
        if (editing) input.current?.focus({ preventScroll: true })
        else if (restoreEditFocus.current) {
          restoreEditFocus.current = false
          edit.current?.querySelector('button')?.focus({ preventScroll: true })
        }
      }, [editing])
      useLayoutEffect(() => {
        if (trail.current) trail.current.scrollLeft = trail.current.scrollWidth
      }, [listing?.path, editing])
      useLayoutEffect(() => { if (pane.current) pane.current.scrollTop = 0 }, [listing?.path])
      useEffect(() => {
        const controller = new AbortController()
        request('projects', { action: 'browse', path: location.path, showHidden }, controller.signal).then(nextListing => {
          if (controller.signal.aborted) return
          setState({ location, showHidden, listing: nextListing })
          if (location.submittedDraft !== undefined && listedLocation.current !== location) {
            setFilter('')
            restoreEditFocus.current = true
            setPathDraft(draft => draft === location.submittedDraft ? null : draft)
          }
          listedLocation.current = location
        }).catch(err => {
          if (!controller.signal.aborted) setState(previous => ({
            location, showHidden, listing: previous.listing, error: err.message,
          }))
        })
        return () => controller.abort()
      }, [location, showHidden])

      function navigate(nextPath) {
        setPathDraft(null)
        setFilter('')
        setLocation({ path: nextPath })
        focusSection()
      }

      function cancelPath() {
        if (location.submittedDraft !== undefined && (pending || error)) {
          if (listing) {
            const restored = { path: listing.path }
            setLocation(restored)
            setState({ location: restored, showHidden, listing })
          } else setLocation({ path: startPath })
        }
        restoreEditFocus.current = true
        setPathDraft(null)
      }

      function go(event) {
        event.preventDefault()
        if (pathDraft?.trim() && !pending) setLocation({ path: pathDraft.trim(), submittedDraft: pathDraft })
      }

      function toggleSelect(targetPath) {
        if (existingSet.has(targetPath)) return
        setSelected(prev => prev.includes(targetPath) ? prev.filter(item => item !== targetPath) : [...prev, targetPath])
      }

      const needle = filter.trim().toLowerCase()
      const allEntries = listing?.entries ?? []
      const entries = needle ? allEntries.filter(entry => entry.name.toLowerCase().includes(needle)) : allEntries
      const canUseCurrent = Boolean(listing && !pending && !error && !editing && !existingSet.has(listing.path))
      const nextBrowsePath = selected.length === 1 && selected[0] === listing?.path
        ? listing.parent ?? listing.path : listing?.path ?? startPath

      return h('section', { ref: section, tabIndex: -1, className: 'dpt-project-browser', 'aria-label': t('browse') },
        editing ? h('form', { className: 'dpt-project-path', onSubmit: go }, h('input', {
          type: 'text', ref: input, 'aria-label': t('path'), placeholder: t('path'), value: pathDraft, dir: 'ltr', spellCheck: false,
          onChange: event => setPathDraft(event.target.value),
          onKeyDown: event => {
            if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault()
            if (event.key === 'Escape' && !event.nativeEvent.isComposing) { event.preventDefault(); cancelPath() }
          },
        }), button(t('go'), undefined, { type: 'submit', disabled: pending || !pathDraft.trim() }),
        iconButton(t('cancel'), 'x', cancelPath, { type: 'button' }))
          : h('nav', { className: 'dpt-project-location', 'aria-label': t('path') },
            iconButton(t('home'), 'folder', () => navigate(undefined)),
            listing?.parent && iconButton(t('parentDir'), 'arrow-up', () => navigate(listing.parent), { type: 'button' }),
            h('div', { ref: trail, dir: 'ltr', className: 'dpt-project-crumbs' },
              listing?.crumbs.map((crumb, index) => h(React.Fragment, { key: crumb.path },
                index > 0 && h(IconChevronRightOutlineRegular, { size: 12, 'aria-hidden': true }),
                crumb.path === listing.path
                  ? h('span', { className: 'dpt-project-current-crumb', 'aria-current': 'location', title: crumb.path }, crumb.name)
                  : button(crumb.name, () => navigate(crumb.path), { type: 'button', title: crumb.path })))),
            h('span', { ref: edit }, button(t('editPath'), () => setPathDraft(listing?.path ?? location.path ?? ''), { type: 'button' }))),
        h('div', { className: 'dpt-project-browser-filter' },
          h('input', {
            type: 'search', value: filter, placeholder: t('filterFolders'), 'aria-label': t('filterFolders'),
            onChange: event => setFilter(event.target.value),
            onKeyDown: event => { if (event.key === 'Escape' && filter) { event.stopPropagation(); setFilter('') } },
          }),
          h('label', { className: 'dpt-project-write', title: listing?.path }, h('input', {
            type: 'checkbox', checked: Boolean(listing && (existingSet.has(listing.path) || selectedSet.has(listing.path))),
            disabled: !canUseCurrent, onChange: () => toggleSelect(listing.path),
          }), t('useFolder'))),
        h('div', { ref: pane, className: 'dpt-project-browser-pane', 'aria-busy': pending || undefined },
          pending && muted(t('loading'), { role: 'status', className: 'dpt-muted dpt-project-browser-status' }),
          error && h('div', { className: 'dpt-project-browser-status' }, feedback(error, true),
            button(t('retry'), () => setLocation({ ...location }), { type: 'button' })),
          listing && (entries.length ? h('ul', null, entries.map(entry => {
            const isExisting = existingSet.has(entry.path)
            const isSelected = selectedSet.has(entry.path)
            return h('li', { key: entry.path, className: 'dpt-project-dir-row', 'data-selected': (isSelected || isExisting) || undefined },
              h('label', { className: 'dpt-project-dir-check', title: isExisting ? t('alreadyAdded') : t('selectFolder', { name: entry.name }) },
                h('input', {
                  type: 'checkbox', checked: isExisting || isSelected, disabled: isExisting,
                  'aria-label': t('selectFolder', { name: entry.name }),
                  onChange: () => toggleSelect(entry.path),
                })),
              button(h(React.Fragment, null,
                h('span', { className: 'dpt-ellipsis' }, entry.name),
                isExisting && h('span', { className: 'dpt-project-dir-added' }, t('alreadyAdded')),
                h(IconChevronRightOutlineRegular, { size: 13, 'aria-hidden': true })),
              () => navigate(entry.path),
              { type: 'button', icon: 'folder', className: 'dpt-project-directory', title: entry.path }))
          })) : !pending && !error && muted(t(needle ? 'noMatchFolders' : 'emptyFolder'), { role: 'status', className: 'dpt-muted dpt-project-browser-status' }))),
        listing?.truncated && muted(t('truncated')),
        selected.length > 0 && h('div', { className: 'dpt-project-selected-tray' },
          h('div', { className: 'dpt-project-selected-head' },
            h('span', null, t('selectedCount', { count: selected.length })),
            button(t('clearSelected'), () => setSelected([]), { type: 'button' })),
          h('div', { className: 'dpt-project-selected-chips' }, selected.map(item => h('span', { key: item, className: 'dpt-project-chip', title: item },
            h('span', { className: 'dpt-ellipsis', dir: 'auto' }, projectFolderName(item)),
            h('button', {
              type: 'button', 'aria-label': t('remove', { name: projectFolderName(item) }),
              onClick: () => toggleSelect(item),
            }, h(Icon, { name: 'x', size: 11 })))))),
        h('div', { className: 'dpt-project-browser-footer' },
          h('label', { className: 'dpt-project-write' }, h('input', { type: 'checkbox', checked: showHidden,
            onChange: event => setShowHidden(event.target.checked) }), t('showHidden')),
          h('div', { className: 'dpt-actions' }, button(t('back'), back, { type: 'button' }),
            primary(t('addSelected', { count: selected.length }), () => onPick(selected, nextBrowsePath), {
              type: 'button', disabled: selected.length === 0,
            }))))
    }

    function ProjectDialog({ initial, draft, close, onSaved, t }) {
      const [name, setName] = useState(initial?.name ?? '')
      const [paths, setPaths] = useState(initial?.paths ?? draft?.paths ?? [])
      const [writable, setWritable] = useState(initial ? Boolean(initial.writable) : draft?.writable ?? true)
      const [activity, setActivity] = useState('')
      const [error, setError] = useState('')
      const [dropKind, setDropKind] = useState(null)
      const dialogRef = useRef(null)
      const nextBrowsePath = useRef(undefined)
      const addButton = useRef(null)
      const restoreAddFocus = useRef(false)
      const active = useRef(false)
      const lifetime = useRef(null)
      const legacyNative = Boolean(initial && !initial.managed && initial.primaryPath)
      const singleDefaultName = paths.length === 1 ? projectFolderName(paths[0]) : ''
      const effectiveName = name.trim() || singleDefaultName
      const needsExplicitName = paths.length > 1 && !name.trim()
      const busy = activity === 'saving'
      const browsing = activity === 'browse'
      useEffect(() => {
        const controller = new AbortController()
        lifetime.current = controller
        return () => controller.abort()
      }, [])
      useLayoutEffect(() => {
        if (!activity && restoreAddFocus.current) {
          restoreAddFocus.current = false
          addButton.current?.querySelector('button')?.focus()
        }
      }, [activity, paths])

      function addPaths(incoming) {
        const additions = incoming.filter(item => item && !paths.includes(item))
        if (!additions.length) { setError(t('duplicate')); return }
        setPaths([...paths, ...additions])
        setError('')
      }

      useEffect(() => {
        const node = dialogRef.current
        if (!node) return
        let kind = null
        let clearTimer = null
        const cancelClear = () => {
          if (clearTimer === null) return
          clearTimeout(clearTimer)
          clearTimer = null
        }
        const applyKind = next => {
          if (kind === next) return
          kind = next
          setDropKind(next)
        }
        const clearDrop = () => { cancelClear(); applyKind(null) }
        const scheduleClear = (delay = 120) => {
          cancelClear()
          clearTimer = setTimeout(() => { clearTimer = null; applyKind(null) }, delay)
        }
        const overDialog = event => {
          const rect = node.getBoundingClientRect()
          return event.clientX >= rect.left && event.clientX <= rect.right
            && event.clientY >= rect.top && event.clientY <= rect.bottom
        }
        const canAccept = () => !browsing && !busy
        const takeDragEvent = event => {
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation?.()
        }
        const onDialogDragOver = event => {
          if (!isFileDrag(event.dataTransfer)) return
          // Keep file drags away from the host's attachment listener while this modal is open.
          takeDragEvent(event)
          if (!overDialog(event) || !canAccept()) {
            setDropEffect(event, 'none')
            clearDrop()
            return
          }
          setDropEffect(event, 'copy')
          applyKind(hostPathFor() ? 'ready' : 'unsupported')
          scheduleClear(1200)
        }
        const onDialogDragLeave = event => {
          if (!kind || !isFileDrag(event.dataTransfer)) return
          if (!overDialog(event) || (event.clientX === 0 && event.clientY === 0)) clearDrop()
          else scheduleClear(120)
        }
        const onDialogDrop = event => {
          if (!isFileDrag(event.dataTransfer)) return
          const accepted = overDialog(event) && canAccept()
          // Windows/Chromium otherwise defaults an external drop to MOVE when dropEffect is unset here.
          setDropEffect(event, accepted ? 'copy' : 'none')
          takeDragEvent(event)
          markHandledFileDrop()
          clearDrop()
          if (!accepted) return
          if (!hostPathFor()) { setError(t('dropFolderUnsupported')); return }
          const { directories, sawFile } = droppedDirectoryPaths(event.dataTransfer)
          if (!directories.length) {
            if (sawFile) setError(t('dropFolderOnly'))
            return
          }
          addPaths(directories)
        }
        const onDialogKeyDown = event => {
          if (event.key !== 'Escape' || !kind) return
          takeDragEvent(event)
          clearDrop()
        }
        const clearIfNeeded = () => { if (kind) clearDrop() }
        window.addEventListener('dragenter', onDialogDragOver, true)
        window.addEventListener('dragover', onDialogDragOver, true)
        window.addEventListener('dragleave', onDialogDragLeave, true)
        window.addEventListener('drop', onDialogDrop, true)
        window.addEventListener('dragend', clearIfNeeded, true)
        window.addEventListener('keydown', onDialogKeyDown, true)
        window.addEventListener('mouseup', clearIfNeeded, true)
        window.addEventListener('blur', clearIfNeeded)
        document.addEventListener('visibilitychange', clearIfNeeded)
        return () => {
          cancelClear()
          window.removeEventListener('dragenter', onDialogDragOver, true)
          window.removeEventListener('dragover', onDialogDragOver, true)
          window.removeEventListener('dragleave', onDialogDragLeave, true)
          window.removeEventListener('drop', onDialogDrop, true)
          window.removeEventListener('dragend', clearIfNeeded, true)
          window.removeEventListener('keydown', onDialogKeyDown, true)
          window.removeEventListener('mouseup', clearIfNeeded, true)
          window.removeEventListener('blur', clearIfNeeded)
          document.removeEventListener('visibilitychange', clearIfNeeded)
        }
      }, [browsing, busy, paths, t])

      function remove(path) {
        const next = paths.filter(item => item !== path)
        restoreAddFocus.current = true
        setPaths(next)
        setError('')
      }

      function closeBrowser() {
        restoreAddFocus.current = true
        setActivity('')
      }

      function addFolder() {
        if (active.current) return
        setError('')
        setActivity('browse')
      }

      async function save(event) {
        event.preventDefault()
        if (active.current || !paths.length || !effectiveName) return
        active.current = true
        setActivity('saving')
        setError('')
        const signal = lifetime.current.signal
        try {
          const data = await request('projects', {
            action: initial ? 'update' : 'create', workspaceId: initial?.workspaceId, revision: initial?.revision,
            name: effectiveName, paths, writable,
          }, signal)
          if (!signal.aborted) onSaved(data)
        } catch (reason) {
          if (!signal.aborted) setError(reason.message)
        } finally {
          active.current = false
          if (!signal.aborted) setActivity('')
        }
      }

      const namePlaceholder = paths.length === 1
        ? t('namePlaceholderDefault', { name: singleDefaultName })
        : paths.length > 1
          ? t('namePlaceholderMulti')
          : t('namePlaceholderEmpty')

      return h(Modal, { title: t(browsing ? 'browse' : initial ? 'manage' : 'create'), closeLabel: t(browsing ? 'closePicker' : 'close'),
        close: browsing ? closeBrowser : close, busy, className: 'dpt-project-dialog', iconOnlyClose: true, trapTab: true, dialogRef,
      }, browsing ? h(ProjectFolderBrowser, {
        startPath: nextBrowsePath.current ?? projectParentFolder(paths.at(-1)),
        existingPaths: paths, t, back: closeBrowser,
        onPick: (picked, nextLocation) => {
          nextBrowsePath.current = nextLocation
          addPaths(picked)
          closeBrowser()
        },
      }) : h('form', { onSubmit: save },
        h('fieldset', { className: 'dpt-project-fields', disabled: busy },
          h('div', null,
            h('label', { className: 'dpt-field dpt-project-name' }, h('span', null, t('name')),
              h('input', { type: 'text', value: name, placeholder: namePlaceholder, autoComplete: 'off', 'data-dpt-initial-focus': true,
                onChange: event => { setName(event.target.value); setError('') } })),
            needsExplicitName && muted(t('multiNameRequired'), { className: 'dpt-muted dpt-project-help' })),
          h('section', { className: 'dpt-project-sources', 'aria-label': t('folders') }, h('h3', null, t('folders')),
            h('div', { className: 'dpt-project-folders', 'data-empty': !paths.length || undefined, 'data-drop': dropKind || undefined },
              paths.length > 0 && h('ul', { className: 'dpt-project-rows' }, paths.map(path => {
                const folder = projectFolderName(path)
                const label = paths.some(other => other !== path && projectFolderName(other) === folder) ? path : folder
                const lockedNativeRoot = legacyNative && path === initial.primaryPath
                return h('li', { className: 'dpt-project-row', key: path }, h(Icon, { name: 'folder', size: 16 }),
                  h('span', { className: 'dpt-project-row-name', title: path }, h('strong', { className: 'dpt-ellipsis', dir: 'auto' }, folder),
                    h('span', { className: 'dpt-mono dpt-muted dpt-ellipsis', dir: 'ltr' }, path)),
                  lockedNativeRoot
                    ? h('span', { className: 'dpt-project-primary' }, t('nativeRoot'))
                    : iconButton(t('remove', { name: label }), 'x', () => remove(path), { type: 'button' }))
              })),
              h('span', { ref: addButton, tabIndex: -1 }, button(t('add'), addFolder, { type: 'button', icon: 'folder-plus' })),
              dropKind && h('div', { className: 'dpt-project-dropzone', 'data-kind': dropKind, role: 'status', 'aria-live': 'polite' },
                h(Icon, { name: 'folder-plus', size: 20 }),
                h('strong', null, t(dropKind === 'unsupported' ? 'dropFolderUnsupported' : 'dropFolderTitle')),
                dropKind === 'ready' && h('span', null, t('dropFolderHint')))),
            hostPathFor() && muted(t('dropFolderTip'), { className: 'dpt-muted dpt-project-help' })),
          paths.length > 0 && (!legacyNative || paths.length > 1) && h('div', null, h('label', { className: 'dpt-project-write' }, h('input', {
            type: 'checkbox', checked: writable, onChange: event => setWritable(event.target.checked),
          }), t('writable')), initial && muted(t('accessNote'), { className: 'dpt-muted dpt-project-help' }))),
        error && feedback(error, true),
        h('div', { className: 'dpt-actions dpt-project-actions' }, button(t('cancel'), close, { type: 'button', disabled: busy }),
          primary(t(activity === 'saving' ? 'saving' : initial ? 'save' : 'create'), undefined, {
            type: 'submit', disabled: busy || !paths.length || !effectiveName, 'aria-busy': activity === 'saving' || undefined,
          }))))
    }

    function ManageProjectDialog({ workspaceId, close, onSaved, t }) {
      const [state, setState] = useState({})
      const [revision, setRevision] = useState(0)
      useEffect(() => {
        const controller = new AbortController()
        request('projects', { action: 'read', workspaceId }, controller.signal).then(data => {
          if (!controller.signal.aborted) setState({ data })
        }).catch(error => {
          if (!controller.signal.aborted) setState({ error: error.message })
        })
        return () => controller.abort()
      }, [workspaceId, revision])
      return state.data
        ? h(ProjectDialog, { initial: state.data, close, onSaved, t })
        : h(Modal, { title: t('manage'), closeLabel: t('close'), close, className: 'dpt-project-dialog', iconOnlyClose: true, trapTab: true },
          state.error ? feedback(state.error, true) : muted(t('reading'), { role: 'status' }),
          h('div', { className: 'dpt-actions dpt-project-actions' }, button(t('cancel'), close),
            state.error && primary(t('retry'), () => { setState({}); setRevision(revision + 1) })))
    }

    function useAction() {
      const [status, setStatus] = useState({ busy: false })
      const active = useRef(false)
      async function run(operation) {
        if (active.current) return
        active.current = true
        setStatus({ busy: true })
        try {
          const message = await operation()
          setStatus({ busy: false, message })
          return message
        } catch (error) {
          setStatus({ busy: false, message: error.message || '操作未完成。', error: true })
          return undefined
        } finally { active.current = false }
      }
      const dismiss = () => setStatus(previous => ({ busy: previous.busy }))
      return [status, run, dismiss]
    }

    function useHostSessions(sessionVersion, hostInfo) {
      const [items, setItems] = useState(null)
      const [error, setError] = useState('')
      const [reloading, setReloading] = useState(false)
      const generation = useRef(0)
      async function reload(signal) {
        const current = ++generation.current
        setReloading(true)
        try {
          const { sessions } = await request('sessions', { action: 'list' }, signal)
          if (current === generation.current && !signal?.aborted) { setItems(sessions); setError('') }
        } catch (err) {
          if (current === generation.current && !signal?.aborted) {
            const staleHost = hostInfo && hostInfo.sessionDelete === false
            setError(staleHost ? 'DSH 宿主仍在运行旧版插件代码，请完全退出并重启 DSH 后生效。' : err.message)
          }
        } finally {
          if (current === generation.current) setReloading(false)
        }
      }
      useEffect(() => {
        const abort = new AbortController()
        void reload(abort.signal)
        return () => { abort.abort(); generation.current++ }
      }, [sessionVersion, hostInfo?.sessionDelete])
      return { items, error, reloading, reload, dismissError: () => setError('') }
    }

    function subagentLabel(item) {
      const parts = ['子 Agent']
      if (item.agentPreset) parts.push(item.agentPreset)
      if (item.delegationDepth) parts.push(`L${item.delegationDepth}`)
      return parts.join(' · ')
    }

    function safeFilename(title, fallback) {
      const cleaned = (title || '').replace(/[\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)
      return cleaned || fallback
    }

    function triggerDownload(url, filename) {
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = filename
      anchor.rel = 'noopener'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    }

    function SessionRow({
      row, id, title, workspaces, isArchived, isPinned, matchSnippet, subagents, totalBytes, navigation, sessionsById,
      onArchived, onPinned, onDeleted, onWorkspaceReadded, notify, disclosure, selectable, workspaceColors, t,
    }) {
      const [status, run, dismiss] = useAction()
      const [removal, setRemoval] = useState(false)
      const [showAllSubagents, setShowAllSubagents] = useState(false)
      const [timelineOpen, setTimelineOpen] = useState(false)
      async function archive() {
        await run(async () => {
          try {
            if (isArchived) await navigation.unarchiveSession(id)
            else await navigation.archiveSession(id, { stopActivity: false })
          } catch (error) {
            if (error.rpcError?.code === 'workspace/session-active') throw new Error('会话仍有运行中的工作。停止后可归档。')
            throw error
          }
          onArchived(isArchived ? '会话已恢复' : '会话已归档')
        })
      }
      async function togglePin() {
        await run(async () => {
          await request('sessions', { action: isPinned ? 'unpin' : 'pin', sessionId: id })
          onPinned(isPinned ? '已取消置顶' : '会话已置顶')
        })
      }
      async function exportMarkdown(mode) {
        await run(async () => {
          const response = await fetch(`api/session.markdown?sessionId=${encodeURIComponent(id)}`)
          if (!response.ok) throw new Error('无法导出会话 Markdown，请确认会话已包含内容。')
          const markdown = await response.text()
          if (mode === 'copy') {
            if (!await writeClipboard(markdown)) throw new Error('无法访问剪贴板，请改用下载 Markdown。')
            notify('已复制会话 Markdown')
            return
          }
          const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
          const objectUrl = URL.createObjectURL(blob)
          try {
            triggerDownload(objectUrl, `${safeFilename(title, id)}.md`)
          } finally {
            setTimeout(() => URL.revokeObjectURL(objectUrl), 4000)
          }
          notify('已开始下载会话 Markdown')
        })
      }
      function exportZip() {
        triggerDownload(`api/session.export?sessionId=${encodeURIComponent(id)}`, `${safeFilename(title, id)}.zip`)
        notify('已开始下载会话 ZIP 归档')
      }
      const timeSummary = formatShortTime(row.updatedAt || row.createdAt)
      const sizeSummary = totalBytes !== null ? formatBytes(totalBytes) : ''
      const lineageSummary = row.isSubagent && (row.orphanSubagent ? '孤儿子会话（父会话已移除）' : `隶属 ${row.parentSessionId}`)
      const detailParts = matchSnippet
        ? [row.orphanSubagent && lineageSummary, `命中：${matchSnippet}`]
        : [lineageSummary, sizeSummary, timeSummary]
      const badge = row.running ? '运行中' : row.isSubagent ? '子 Agent' : isArchived ? '已归档' : undefined
      const tone = row.running ? 'info' : row.isSubagent ? 'attention' : 'idle'
      const removedItems = [
        `${row.isSubagent ? '子 Agent 会话' : '会话'}「${title}」（${id}）`,
        ...(subagents.length > 0 ? [
          `关联的 ${subagents.length} 条子 Agent 会话记录：` + subagents.slice(0, 6).map(item => item.id).join('、') + (subagents.length > 6 ? ` 等共 ${subagents.length} 条` : ''),
        ] : []),
      ]
      const visibleSubagents = showAllSubagents ? subagents : subagents.slice(0, 6)
      const activeTime = row.updatedAt || row.createdAt
      const deleteHint = row.deletable
        ? (subagents.length > 0 ? `关联删除（含 ${subagents.length} 条子会话）` : '删除会话')
        : (row.deleteReason || '当前不可删除')

      const chips = (isPinned || subagents.length > 0) && h(React.Fragment, null,
        isPinned && pill('已置顶', 'info'),
        subagents.length > 0 && pill(`${subagents.length} 子会话`))

      const quickActions = h(React.Fragment, null,
        !row.isSubagent && button('打开', () => run(() => navigation.openSession(id)), {
          icon: 'external-link', iconSize: 13, className: 'dpt-row-btn', disabled: status.busy,
          'aria-label': `打开 ${title}`,
        }),
        !row.isSubagent && !isArchived && iconButton(
          `${isPinned ? '取消置顶' : '置顶'} ${title}`,
          'pin',
          togglePin,
          { className: 'dpt-row-icon-btn', iconSize: 13, title: isPinned ? '取消置顶' : '置顶会话', disabled: status.busy },
        ),
        !row.isSubagent && iconButton(
          `${isArchived ? '恢复' : '归档'} ${title}`,
          isArchived ? 'archive-restore' : 'archive',
          archive,
          { className: 'dpt-row-icon-btn', iconSize: 13, title: isArchived ? '恢复会话' : '归档会话', disabled: status.busy || (!isArchived && row.running) },
        ),
        iconButton(
          `删除 ${title}`,
          'trash',
          () => setRemoval(true),
          { className: 'dpt-row-icon-btn dpt-danger', iconSize: 13, title: deleteHint, disabled: status.busy || !row.deletable },
        ))

      return h(DisclosureRow, {
        'data-session-id': id, 'data-session-kind': row.isSubagent ? 'subagent' : 'session',
        title,
        tag: row.isSubagent ? (row.agentPreset || (row.delegationDepth ? `L${row.delegationDepth}` : undefined)) : undefined,
        chips,
        workspaceBadges: workspaces.length
          ? workspaces.map(workspace => h(WorkspaceBadge, { key: workspace.workspaceId, workspace, workspaceColors, t }))
          : h(WorkspaceBadge, { orphanedCwd: row.orphanWorkspace ? row.cwd : undefined, t }),
        detail: detailParts.filter(Boolean).join(' · '),
        badge, tone, selectable, quickActions, ...disclosure,
      },
      matchSnippet && muted(`正文命中摘录：${matchSnippet}`),
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '会话 ID', code(id)),
          row.isSubagent && row.parentSessionId && h('span', null, '父会话', code(row.parentSessionId)),
          activeTime > 0 && h('span', null, row.updatedAt > 0 ? '更新' : '创建', h('strong', null, formatTimestampDetails(activeTime))),
          totalBytes !== null && h('span', null, '大小', h('strong', null,
            subagents.length > 0 && Number.isFinite(row.sizeBytes) && totalBytes > row.sizeBytes
              ? `${formatBytes(totalBytes)}（主会话 ${formatBytes(row.sizeBytes)}）`
              : formatBytes(totalBytes)))),
        h('div', { className: 'dpt-actions' },
          !row.isSubagent && button('打开', () => run(() => navigation.openSession(id)), { icon: 'external-link', disabled: status.busy }),
          !row.isSubagent && !isArchived && button(isPinned ? '取消置顶' : '置顶', togglePin, { icon: 'pin', disabled: status.busy }),
          !row.isSubagent && button(isArchived ? '恢复' : '归档', archive, { icon: isArchived ? 'archive-restore' : 'archive', disabled: status.busy || (!isArchived && row.running) }),
          button('复制 Markdown', () => exportMarkdown('copy'), { icon: 'copy', disabled: status.busy }),
          button('下载 .md', () => exportMarkdown('download'), { icon: 'download', disabled: status.busy }),
          button('ZIP', exportZip, { icon: 'download', disabled: status.busy, title: '下载 DSH 原始会话 ZIP 归档' }),
          button('执行时间线', () => setTimelineOpen(true), { icon: 'clock', disabled: status.busy }),
          button(subagents.length > 0 ? `关联删除（${subagents.length + 1}）` : '删除', () => setRemoval(true), {
            icon: 'trash', className: 'dpt-danger', disabled: status.busy || !row.deletable, title: deleteHint,
          }))),
      row.orphanWorkspace && h('div', { className: 'dpt-drawer-bar' },
        muted(t('workspaceMissing')),
        button(t('workspaceReadd'), () => run(async () => {
          const result = await request('workspaces', { action: 'readd', sessionId: id })
          await onWorkspaceReadded(result.title)
        }), { icon: 'folder-plus', disabled: status.busy, 'aria-busy': status.busy })),
      row.cwd && h(PathLine, { value: row.cwd }),
      subagents.length > 0 && h('div', { className: 'dpt-drawer-split' },
        h('div', { className: 'dpt-drawer-bar' },
          h('span', { className: 'dpt-label' }, `关联子 Agent 会话（${subagents.length}）· 删除主会话时自动一并清理`),
          subagents.length > 6 && button(showAllSubagents ? '收起列表' : `展开全部 ${subagents.length} 条`, () => setShowAllSubagents(!showAllSubagents))),
        h('ul', { className: `dpt-file-list${showAllSubagents && subagents.length > 8 ? ' dpt-scroll-box' : ''}` }, visibleSubagents.map(child =>
          h('li', { key: child.id, 'data-subagent-id': child.id },
            h('span', null, subagentLabel(child), ' ', code(child.id), child.orphanWorkspace && h(React.Fragment, null,
              ' ', h(WorkspaceBadge, { orphanedCwd: child.cwd, t }))),
            h('span', null, [
              child.running ? '运行中' : child.resident ? '打开中' : '',
              Number.isFinite(child.sizeBytes) ? formatBytes(child.sizeBytes) : '',
            ].filter(Boolean).join(' · ') || '已落盘'))))),
      !row.deletable && row.deleteReason && muted(row.deleteReason),
      feedback(status.error ? status.message : '', true, dismiss),
      timelineOpen && h(SessionExecutionTimeline, { sessionId: id, title, navigation, sessionsById, close: () => setTimelineOpen(false) }),
      removal && h(Confirm, {
        title: `删除 ${title}`,
        label: subagents.length > 0 ? `确认关联删除（${subagents.length + 1} 条）` : '确认删除会话',
        removed: removedItems,
        preserved: ['工作区目录及所有项目文件', '其他无关会话与独立分支会话', 'Profile 恢复目录中的会话备份（含 manifest.json）'],
        close: () => setRemoval(false),
        confirm: async () => {
          const result = await request('sessions', { action: 'delete', sessionId: id, confirm: id })
          setRemoval(false)
          await onDeleted(result)
        },
      }))
    }

    function analysisNumber(value) {
      return Number.isFinite(value) ? value.toLocaleString() : '—'
    }

    const tokenNumberFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2, useGrouping: false })
    const tokenUnits = [[1_000_000_000, 'b'], [1_000_000, 'm'], [1_000, 'k']]

    function formatTokens(value) {
      if (!Number.isFinite(value)) return '—'
      const magnitude = Math.abs(value)
      // Promote values that round to 1000 in the smaller unit.
      const unit = tokenUnits.find(([divisor]) => magnitude >= divisor || (divisor > 1000 && magnitude >= divisor * 0.999995))
      if (!unit) return analysisNumber(value)
      const [divisor, suffix] = unit
      return `${tokenNumberFormat.format(value / divisor)}${suffix}`
    }

    function analysisDuration(value) {
      if (!Number.isFinite(value)) return '—'
      if (value < 1000) return `${Math.round(value)} 毫秒`
      if (value < 60_000) return `${(value / 1000).toFixed(1)} 秒`
      const seconds = Math.round(value / 1000)
      const days = Math.floor(seconds / 86400)
      const hours = Math.floor(seconds / 3600) % 24
      const minutes = Math.floor(seconds / 60) % 60
      if (days) return `${days} 天 ${hours} 小时`
      if (hours) return `${hours} 小时 ${minutes} 分`
      return `${minutes} 分 ${seconds % 60} 秒`
    }

    function DataFacts({ items, className = '' }) {
      return h('dl', { className: `dpt-data-facts ${className}` }, items.map(([label, value]) =>
        h('div', { key: label }, h('dt', null, label), h('dd', null, value))))
    }

    function AnalysisDetails({ total }) {
      const returned = total.toolSuccesses + total.toolErrors
      return h(React.Fragment, null,
        h('div', { className: 'dpt-data-section' },
          h('h4', { className: 'dpt-label' }, 'Token 用量'),
          h(DataFacts, { items: [
            ['输入 Token', formatTokens(total.inputTokens)], ['输出 Token', formatTokens(total.outputTokens)],
            ['推理 Token', formatTokens(total.reasoningTokens)], ['缓存读取', formatTokens(total.cacheReadTokens)],
            ['缓存写入', formatTokens(total.cacheWriteTokens)], ['记录的总量', formatTokens(total.totalTokens)],
          ] })),
        h('div', { className: 'dpt-drawer-split dpt-data-section' },
          h('h4', { className: 'dpt-label' }, '会话运行'),
          h(DataFacts, { items: [
            ['轮次', analysisNumber(total.turns)], ['步骤', analysisNumber(total.steps)],
            ['计时轮次', analysisNumber(total.timedTurns)], ['轮次耗时合计', total.timedTurns > 0 ? analysisDuration(total.turnDurationMs) : '—'],
            ['平均轮次耗时', analysisDuration(total.averageTurnMs)], ['最长步骤', analysisDuration(total.longestStepMs)],
            ['会话跨度合计', analysisDuration(total.elapsedMs)], ['平均会话跨度', analysisDuration(total.averageElapsedMs)],
            ['异常轮次', analysisNumber(total.turnErrors)], ['未提交的模型尝试', analysisNumber(total.retries)],
          ] })),
        h('div', { className: 'dpt-drawer-split dpt-data-section' },
          h('h4', { className: 'dpt-label' }, '工具调用'),
          h(DataFacts, { items: [
            ['调用', analysisNumber(total.toolCalls)], ['成功', analysisNumber(total.toolSuccesses)],
            ['错误', analysisNumber(total.toolErrors)], ['已返回调用成功率', returned > 0 ? `${(total.toolSuccesses / returned * 100).toFixed(1)}%` : '—'],
          ] })))
    }

    const executionLabels = {
      'permission/preset': '权限预设', 'sandbox/mode': '沙箱模式', 'approval/policy': '审批策略', 'agent/inbox/spliced': '接收消息', 'session/end-seed': '继承记录结束',
      'user/message': '用户消息', 'assistant/message': '模型回复', 'developer/message': '开发者指令',
      'system/message': '系统指令', 'tool/call': '调用工具', 'tool/result': '工具结果',
      'turn/start': '轮次开始', 'turn/end': '轮次结束', 'step/start': '步骤开始', 'step/end': '步骤结束',
      'request/context': '模型与上下文', 'request/header': '请求设置', 'assistant/attempt': '未提交的模型尝试',
      'session/fork': '创建分支', 'subagent/start': '启动子 Agent', 'subagent/end': '子 Agent 完成',
    }
    const turnReasons = { completed: '完成', success: '完成', stop: '完成', error: '错误', cancelled: '取消', aborted: '中断', rejected: '拒绝', empty: '无输入' }

    function SessionExecutionTimeline({ sessionId, title, navigation, close, sessionsById }) {
      const [state, setState] = useState({ loading: true, events: [] })
      const [details, setDetails] = useState(new Map())
      const [view, setView] = useState('events')
      const [category, setCategory] = useState('all')
      const [limit, setLimit] = useState(30)
      const [timelineAttempt, setTimelineAttempt] = useState(0)
      const disclose = useDisclosure()
      const controllerRef = useRef(null)
      const pending = useRef(new Set())
      useEffect(() => {
        const controller = new AbortController()
        controllerRef.current = controller
        setState(previous => ({ ...previous, loading: true, error: undefined }))
        request('session-analysis', { action: 'timeline', sessionId }, controller.signal).then(result => {
          if (!controller.signal.aborted) setState({ loading: false, ...result })
        }).catch(error => {
          if (!controller.signal.aborted) setState({ loading: false, error: error.message, events: [] })
        })
        return () => controller.abort()
      }, [sessionId, timelineAttempt])
      function retryTimeline() {
        controllerRef.current?.abort()
        setTimelineAttempt(attempt => attempt + 1)
      }
      async function loadDetail(seq) {
        if (pending.current.has(seq) || (details.has(seq) && !details.get(seq)?.error)) return
        pending.current.add(seq)
        setDetails(previous => new Map(previous).set(seq, null))
        const signal = controllerRef.current?.signal
        try {
          const result = await request('session-analysis', { action: 'event', sessionId, seq }, signal)
          if (!signal?.aborted) setDetails(previous => new Map(previous).set(seq, result))
        } catch (error) {
          if (!signal?.aborted) setDetails(previous => new Map(previous).set(seq, { error: error.message }))
        } finally { pending.current.delete(seq) }
      }
      function eventRow(event) {
        const row = disclose(event.seq)
        const detail = details.get(event.seq)
        const label = executionLabels[event.type] ?? '会话事件'
        const named = event.tool?.name ? `${label} · ${event.tool.name}` : label
        const route = event.request ?? event
        const reason = event.reason && (turnReasons[event.reason] ?? event.reason)
        const metadata = [ ['事件类型', code(event.type)], ['序号', `#${event.seq}`] ]
        if (event.time != null) metadata.push(['本地时间', formatTimestampDetails(event.time)])
        if (route.provider) metadata.push(['Provider', route.provider])
        if (route.model) metadata.push(['模型', route.model])
        if (event.tool?.callId) metadata.push(['调用 ID', code(event.tool.callId)])
        if (reason) metadata.push(['结束原因', reason])
        const refs = [
          ['替换为', detail?.trace?.replacedBy == null ? [] : [detail.trace.replacedBy]],
          ['替换的事件', detail?.trace?.replacedEventSeqs], ['来源事件', detail?.trace?.sourceEventSeqs], ['衍生事件', detail?.trace?.derivedEventSeqs],
        ].filter(([, values]) => values?.length).map(([name, values]) => [name, values.map(seq => `#${seq}`).join('、')])
        return h(DisclosureRow, {
          key: event.seq, title: named, detail: [event.time == null ? '时间未知' : formatShortTime(event.time), route.model || (label === '会话事件' ? event.type : '')].filter(Boolean).join(' · '),
          trailing: `#${event.seq}`, badge: event.tool?.error || reason === '错误' ? '错误' : event.interrupted ? '中断' : event.seq < state.inheritedEventCount ? '继承' : undefined,
          tone: event.tool?.error || reason === '错误' || event.retry ? 'attention' : 'idle',
          expanded: row.expanded, onToggle: () => { row.onToggle(); if (!row.expanded) void loadDetail(event.seq) },
          'data-event-type': event.type,
        },
        h(DataFacts, { items: metadata }),
        event.usage && h(DataFacts, { items: [['输入 Token', formatTokens(event.usage.inputTokens)], ['输出 Token', formatTokens(event.usage.outputTokens)], ['推理 Token', formatTokens(event.usage.reasoningTokens)]] }),
        detail === null && muted('正在读取事件详情…', { role: 'status' }),
        detail?.error && h('div', { className: 'dpt-drawer-bar' }, feedback(detail.error, true), button('重试读取', () => loadDetail(event.seq), { icon: 'refresh-cw' })),
        detail?.target?.message?.blocks?.map((block, index) => h('div', { key: index, className: 'dpt-data-section' },
          block.type === 'reasoning' && h('span', { className: 'dpt-label' }, '推理'), h('pre', { dir: 'auto' }, block.text))),
        refs.length > 0 && h(DataFacts, { items: refs }))
      }
      const ancestors = state.lineage?.ancestors ?? []
      const descendants = state.lineage?.descendants ?? []
      function lineageRows(items) {
        return items.map(item => {
          const title = sessionsById?.[item.sessionId]?.displayTitle || sessionsById?.[item.sessionId]?.title || item.sessionId
          const kind = item.origin === 'subagent' ? '子 Agent' : item.parentSessionId ? 'Fork' : '会话'
          return h(DisclosureRow, { key: item.sessionId, title, detail: [kind, item.agentPreset].filter(Boolean).join(' · '),
            trailing: Number.isFinite(item.elapsedMs) ? analysisDuration(item.elapsedMs) : undefined,
            alwaysActions: iconButton(`打开会话 ${title}`, 'external-link', () => { close(); navigation.openSession(item.sessionId) }) })
        })
      }
      const events = state.events.filter(event => {
        if (category === 'all') return true
        if (category === 'messages') return event.type.endsWith('/message')
        if (category === 'tools') return event.type.startsWith('tool/')
        return !event.type.endsWith('/message') && !event.type.startsWith('tool/')
      })
      let previousDay
      const visible = events.slice(-limit).flatMap(event => {
        const day = event.time == null ? '日期未知' : formatLocalDate(event.time)
        const row = eventRow(event)
        if (day === previousDay) return [row]
        previousDay = day
        return [h('li', { key: `day-${event.seq}`, className: 'dpt-subhead' }, day), row]
      })
      const hasLineage = ancestors.length > 0 || descendants.length > 0 || state.lineage?.complete === false
      return h(Modal, { title: '执行时间线', close, review: true },
        h('div', { className: 'dpt-panel' },
          h('p', { className: 'dpt-summary dpt-ellipsis', title: title || sessionId, dir: 'auto' }, title || sessionId),
          state.error && h('div', { className: 'dpt-drawer-bar' }, feedback(state.error, true), button('重试读取', retryTimeline, { icon: 'refresh-cw' })),
          state.loading && skeleton('正在读取执行时间线…', 6),
          !state.loading && !state.error && h(React.Fragment, null,
            h('div', { className: 'dpt-toolbar dpt-detail-toolbar' },
              h(Segmented, { label: '时间线视图', value: view, onChange: setView, items: [
                { value: 'events', label: '事件', count: state.events.length }, { value: 'stats', label: '会话统计' },
                ...(hasLineage ? [{ value: 'lineage', label: '关联会话', count: ancestors.length + descendants.length }] : []),
              ] }),
              view === 'events' && h('div', { className: 'dpt-toolbar-right' }, pick('事件类型', category, value => { setCategory(value); setLimit(30) }, [
                option('all', '全部事件'), option('messages', '消息'), option('tools', '工具'), option('execution', '执行过程'),
              ]))),
            view === 'events' && h(React.Fragment, null,
              state.truncated && muted('当前仅显示最近 5,000 条事件。'),
              state.inheritedEventCount > 0 && muted('标记为继承的事件提供分支上下文，统计时排除。'),
              category === 'tools' && h(SessionToolBreakdown, { session: state }),
              limit < events.length && h('div', { className: 'dpt-actions' }, button('加载更早的事件', () => setLimit(count => count + 30), { className: 'dpt-row-btn' })),
              visible.length ? h('ul', { className: 'dpt-card', 'aria-label': '执行事件' }, visible) : empty('没有符合条件的事件。')),
            view === 'stats' && h(React.Fragment, null, h(SessionCharts, { session: state }), h(SessionToolBreakdown, { session: state })),
            view === 'lineage' && h(React.Fragment, null,
              state.lineage?.complete === false && muted('部分上游会话已不可用。'),
              state.lineage?.truncated && muted('当前仅显示前 128 条下游会话。'),
              h('ul', { className: 'dpt-card', 'aria-label': '关联会话' },
                ancestors.length > 0 && h('li', { className: 'dpt-subhead' }, '上游会话'), lineageRows(ancestors),
                descendants.length > 0 && h('li', { className: 'dpt-subhead' }, '下游会话'), lineageRows(descendants))))))
    }

    const trendMetrics = {
      sessions: { label: '会话数', unit: '个' },
      totalTokens: { label: 'Token 总量', unit: 'Token' },
      averageTurnMs: { label: '平均轮次耗时', unit: '毫秒' },
      toolErrors: { label: '工具错误', unit: '次' },
    }

    function trendAxis(max, integer) {
      const target = max / 4
      const power = target > 0 ? 10 ** Math.floor(Math.log10(target)) : 1
      const step = Math.max(integer ? 1 : 0.001, ([1, 2, 5, 10].find(value => value * power >= target) ?? 10) * power)
      const count = Math.max(1, Math.ceil(max / step))
      return Array.from({ length: count + 1 }, (_, index) => Number((index * step).toPrecision(12)))
    }

    function trendPeriod(point) {
      return point.from === point.to ? point.from : `${point.from} 至 ${point.to}`
    }

    function OverviewTrend({ trend, metric, setMetric, routeFiltered }) {
      const [selection, select] = useState('')
      const pointRefs = useRef([])
      const points = trend?.points ?? []
      const granularity = { day: '按日', month: '按月', year: '按年' }[trend?.granularity]
      const dated = points.some(point => point.sessions > 0)
      const delay = metric === 'averageTurnMs'
      const tokens = metric === 'totalTokens'
      const largest = Math.max(0, ...points.map(point => point[metric] ?? 0))
      const scale = delay && largest >= 1000 ? 1000 : 1
      const unit = scale === 1000 ? '秒' : trendMetrics[metric].unit
      const ticks = trendAxis(largest / scale, !delay || scale === 1)
      const ceiling = ticks.at(-1)
      const axisFormat = new Intl.NumberFormat(undefined, ceiling >= 10000 ? { notation: 'compact', maximumFractionDigits: 1 } : { maximumFractionDigits: 3 })
      const exactFormat = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 })
      const formatPoint = point => {
        const value = point[metric]
        if (!Number.isFinite(value)) return '无记录'
        return `${tokens ? formatTokens(value) : exactFormat.format(value / scale)} ${unit}`
      }
      const hasValues = points.some(point => Number.isFinite(point[metric]) && point.sessions > 0)
      const selectedIndex = points.findIndex(point => point.key === selection)
      const active = selectedIndex >= 0 ? selectedIndex : Math.max(0, points.findLastIndex(point => point.sessions > 0 && Number.isFinite(point[metric])))
      const current = points[active]
      const dateMark = point => trend.granularity === 'day' ? point.from.slice(5).replace('-', '/') : point.key
      function move(event, index) {
        const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: points.length - 1 }[event.key]
        if (next === undefined) return
        event.preventDefault()
        const position = Math.min(points.length - 1, Math.max(0, next))
        select(points[position].key)
        pointRefs.current[position]?.focus()
      }
      return h(PanelSection, { title: '日期趋势', headingActions: h('div', { className: 'dpt-toolbar-right dpt-dashboard-filters' },
        pick('趋势指标', metric, setMetric, Object.entries(trendMetrics).map(([key, item]) => option(key, item.label)))) },
      h('figure', { className: 'dpt-card dpt-trend', 'aria-label': `${trendMetrics[metric].label}趋势` },
        h('figcaption', { className: 'dpt-trend-heading' },
          muted(trend?.from ? `${trend.from} 至 ${trend.to} · ${granularity}` : '无可绘制的日期'),
          h('span', { className: 'dpt-trend-unit' }, `单位：${unit}`)),
        routeFiltered && muted(tokens ? '仅计入符合筛选的模型请求用量。' : '按匹配会话的完整记录统计。'),
        !dated || !hasValues ? muted(dated ? '所选范围内没有这一指标的记录。' : '所选范围内没有可按日期展示的会话。', { role: 'status' })
          : h(React.Fragment, null,
            h('div', { className: 'dpt-trend-grid' },
              h('div', { className: 'dpt-trend-axis', 'aria-hidden': true }, ticks.map(tick => h('span', { key: tick, style: { bottom: `${tick / ceiling * 100}%` } }, tokens ? formatTokens(tick) : axisFormat.format(tick)))),
              h('div', { className: 'dpt-trend-plot' },
                ticks.map(tick => h('span', { key: tick, 'aria-hidden': true, className: 'dpt-trend-guide', style: { bottom: `${tick / ceiling * 100}%` } })),
                h('div', { role: 'group', 'aria-label': '趋势数据点，使用方向键查看', className: 'dpt-trend-points', style: { '--dpt-trend-count': points.length } },
                  points.map((point, index) => h('button', {
                    key: point.key, type: 'button', className: 'dpt-trend-point', ref: node => { pointRefs.current[index] = node },
                    tabIndex: index === active ? 0 : -1, 'aria-pressed': index === active,
                    'aria-label': `${trendPeriod(point)}，${formatPoint(point)}`, title: `${trendPeriod(point)} · ${formatPoint(point)}`,
                    onClick: () => select(point.key), onKeyDown: event => move(event, index),
                  }, Number.isFinite(point[metric]) && h('span', {
                    className: delay ? 'dpt-trend-dot' : 'dpt-trend-bar', 'data-zero': point[metric] === 0 || undefined,
                    style: { '--dpt-trend-height': `${point[metric] / scale / ceiling * 100}%` }, 'aria-hidden': true,
                  }))))),
              h('div', { className: 'dpt-trend-dates', 'aria-hidden': true }, h('span', null, dateMark(points[0])),
                points.length >= 5 && h('span', null, dateMark(points[Math.floor((points.length - 1) / 2)])),
                points.length > 1 && h('span', null, dateMark(points.at(-1))))),
            h('div', { className: 'dpt-drawer-bar dpt-trend-reading' },
              h('div', { className: 'dpt-actions', role: 'status' }, muted(trendPeriod(current)),
                h('strong', null, formatPoint(current)), delay && muted(`${analysisNumber(current.timedTurns)} 个计时轮次`)),
              points.length > 1 && h('div', { className: 'dpt-actions' },
                iconButton('上一个时间点', 'chevron-left', () => select(points[active - 1].key), { className: 'dpt-row-icon-btn', disabled: active === 0 }),
                iconButton('下一个时间点', 'chevron-right', () => select(points[active + 1].key), { className: 'dpt-row-icon-btn', disabled: active === points.length - 1 })))),
        muted([
          '按会话首条可见事件的日期归组，缺少事件时间时取创建日期',
          delay && '按有计时的轮次计算平均值',
          metric === 'totalTokens' && '空白表示无 Token 记录',
          trend?.sparse && '仅展示有会话记录的年份',
          trend?.undated?.sessions > 0 && `${analysisNumber(trend.undated.sessions)} 个日期未知的会话计入摘要，可在按日期分组核对`,
        ].filter(Boolean).join(' · '))))
    }

    function WorkspaceUsageChart({ workspaces }) {
      const sorted = workspaces.filter(item => Number.isFinite(item.totalTokens) && item.totalTokens > 0)
        .sort((a, b) => b.totalTokens - a.totalTokens || a.key.localeCompare(b.key))
      const total = sorted.reduce((sum, item) => sum + item.totalTokens, 0)
      if (!total) return h(PanelSection, { title: '工作区 Token 分布' }, empty('没有可绘制的 Token 用量。'))
      const segments = sorted.slice(0, 4).map((item, index) => ({
        label: item.key === 'unknown' ? '未分组' : workspaceTitle({ title: item.label ?? item.key }),
        value: item.totalTokens, color: rankedChartColors[index],
      }))
      if (sorted.length > segments.length) segments.push({ label: '其他', color: chartColor.neutral,
        value: sorted.slice(segments.length).reduce((sum, item) => sum + item.totalTokens, 0) })
      return h(PanelSection, { title: '工作区 Token 分布' }, h('div', { className: 'dpt-card dpt-share-card' },
        h(ShareChart, { segments, total, label: '工作区 Token 占比', center: formatTokens(total), unit: 'Token',
          format: value => `${formatTokens(value)} Token`, exact: value => `${analysisNumber(value)} Token` })))
    }

    function ShareChart({ segments, total, label, center, unit, format, exact }) {
      let cumulative = 0
      const stops = segments.map(({ value, color }) => {
        const start = cumulative / total * 100
        cumulative += value
        return `${color} ${start}% ${cumulative / total * 100}%`
      })
      const percent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
      return h('div', { className: 'dpt-share-layout' },
        h('div', { className: 'dpt-workspace-ring', role: 'img', 'aria-label': `${unit} ${center}`, style: { '--dpt-shares': `conic-gradient(${stops.join(', ')})` } },
          h('span', { className: 'dpt-share-total' }, center), h('span', { className: 'dpt-muted' }, unit)),
        h('ul', { className: 'dpt-share-legend', 'aria-label': label }, segments.map(({ label, value, color }, index) =>
          h('li', { key: index }, h('span', { className: 'dpt-share-dot', style: { background: color }, 'aria-hidden': true }),
            h('span', { className: 'dpt-ellipsis', title: label }, label), h('strong', null, value > 0 && value / total < 0.001 ? '<0.1%' : percent.format(value / total)),
            h('span', { className: 'dpt-muted dpt-share-amount', title: exact?.(value) }, format(value))))))
    }

    function rankValue(label, value, maximum) {
      return h('span', { className: 'dpt-rank-value' }, label,
        h('span', { className: 'dpt-rank-track', 'aria-hidden': true }, h('span', { style: { width: `${maximum > 0 ? value / maximum * 100 : 0}%` } })))
    }

    const groupDimensions = { Date: '日期', Workspace: '工作区', Provider: 'Provider', Model: '模型' }
    const groupPreviewSize = 6

    function GroupComparisonRow({ item, dimension, maximum, expanded, onToggle }) {
      const id = React.useId()
      const name = item.key === 'unknown' ? '未知' : dimension === 'Workspace' ? workspaceTitle({ title: item.label ?? item.key }) : item.label ?? item.key
      const recorded = Number.isFinite(item.totalTokens)
      return h('li', { className: 'dpt-compare-row' },
        h('button', { type: 'button', className: 'dpt-compare-button', 'aria-label': name, 'aria-expanded': expanded,
          'aria-controls': id, 'aria-describedby': `${id}-count ${id}-value`, onClick: onToggle },
          h('span', { className: 'dpt-compare-label' }, h('strong', { className: 'dpt-ellipsis', title: name, dir: 'auto' }, name),
            h('small', { id: `${id}-count` }, `${analysisNumber(item.sessions)} 个会话 · ${analysisNumber(item.turns)} 轮`)),
          recorded && h('span', { className: 'dpt-compare-track', 'aria-hidden': true }, h('span', { style: { width: `${maximum > 0 ? item.totalTokens / maximum * 100 : 0}%` } })),
          h('span', { id: `${id}-value`, className: 'dpt-compare-value', title: recorded ? `${analysisNumber(item.totalTokens)} Token` : '未记录 Token 用量' },
            recorded ? `${formatTokens(item.totalTokens)} Token` : '—'),
          h('span', { className: 'dpt-compare-arrow', 'aria-hidden': true }, h(IconChevronRightOutlineRegular, { size: 12 }))),
        h('div', { id, hidden: !expanded, className: 'dpt-drawer' }, expanded && h(AnalysisDetails, { total: item })))
    }

    const tokenCategories = [
      ['uncachedInput', '未缓存输入', 'contextCostUncachedInput', chartColor.blue],
      ['cacheRead', '缓存读取', 'contextCostCacheRead', chartColor.teal],
      ['cacheWrite', '缓存写入', 'contextCostCacheWrite', chartColor.amber],
      ['unspecifiedInput', '未细分输入', 'contextCostUnspecifiedInput', chartColor.rose],
      ['reasoningOutput', '推理输出', 'contextCostReasoningOutput', chartColor.violet],
      ['otherOutput', '其他输出', 'contextCostOtherOutput', chartColor.green],
      ['unspecifiedOutput', '未细分输出', 'contextCostUnspecifiedOutput', chartColor.coral],
      ['unattributed', '未归类用量', 'contextCostUnattributed', chartColor.neutral],
    ]
    function chartSegments(values, categories, translate) {
      return categories.map(([key, label, localeKey, color]) => ({ label: translate ? translate(localeKey) : label, value: values?.[key], color }))
        .filter(item => Number.isFinite(item.value) && item.value > 0)
    }

    function timingSegments(timing, translate) {
      const phases = timing?.modelPhases
      const detailed = phases && (phases.reasoningMs > 0 || phases.textMs > 0 || phases.toolArgsMs > 0)
      const values = { ...timing, ...phases, modelOtherMs: phases?.otherMs, otherMs: timing?.otherMs }
      return chartSegments(values, [
        ['toolMs', '工具调用至返回', 'contextCostToolTime', chartColor.amber],
        detailed ? ['modelOtherMs', '模型阶段其余时间', 'contextCostModelOtherTime', chartColor.blue]
          : ['modelMs', '模型响应阶段', 'contextCostModelTime', chartColor.blue],
        ['reasoningMs', '推理内容接收', 'contextCostReasoningTime', chartColor.violet],
        ['textMs', '回复内容接收', 'contextCostTextTime', chartColor.teal],
        ['toolArgsMs', '工具参数接收', 'contextCostToolArgsTime', chartColor.rose],
        ['otherMs', '其余轮次时间', 'contextCostOtherTime', chartColor.neutral],
      ], translate)
    }

    function compactDuration(ms) {
      if (ms < 1000) return `${Math.round(ms)}ms`
      if (ms < 60_000) return `${tokenNumberFormat.format(ms / 1000)}s`
      const seconds = Math.floor(ms / 1000)
      const minutes = Math.floor(seconds / 60)
      return minutes < 60 ? `${minutes}m${seconds % 60}s` : `${Math.floor(minutes / 60)}h${minutes % 60}m`
    }

    function SessionCharts({ session, aggregate = false, routeFiltered = false }) {
      const tokens = session.tokenBreakdown
      const timing = session.timingBreakdown
      function card(title, content, note) {
        return h('section', { className: 'dpt-card dpt-share-card dpt-session-chart', 'aria-label': title },
          h('h4', null, title), content, note && muted(note, { className: 'dpt-muted dpt-share-note' }))
      }
      const tokenNotes = [routeFiltered && '仅统计匹配的模型请求。', tokens?.missingTotal > 0 && `${tokens.missingTotal} 次请求缺少可核对的总量。`,
        tokens?.conflicting > 0 && `${tokens.conflicting} 条记录的用量字段不一致。`].filter(Boolean).join('')
      const timeNote = `${aggregate ? '各会话已计时轮次累计' : '已计时轮次合计'}，并行区间只计一次。`
      return h('div', { className: 'dpt-session-charts' },
        card('Token 统计', tokens?.totalTokens > 0 ? h(ShareChart, { segments: chartSegments(tokens.buckets, tokenCategories), total: tokens.totalTokens,
          label: 'Token 构成', center: formatTokens(tokens.totalTokens), unit: '已知总量', format: value => `${formatTokens(value)} Token`, exact: value => `${analysisNumber(value)} Token` })
          : muted(tokens?.totalTokens === 0 ? '已记录用量为 0 Token。' : '缺少可核对的 Token 总量。'), tokenNotes),
        card('耗时统计', timing?.totalMs > 0 ? h(ShareChart, { segments: timingSegments(timing), total: timing.totalMs,
          label: '轮次耗时构成', center: compactDuration(timing.totalMs), unit: '轮次耗时', format: analysisDuration, exact: value => `${analysisNumber(value)} 毫秒` })
          : muted('没有完整的轮次计时记录。'), timing?.totalMs > 0 && timeNote))
    }

    function SessionToolBreakdown({ session }) {
      const tools = session.toolRanking
      return h('div', { className: 'dpt-drawer-split dpt-data-section' },
        h('h4', { className: 'dpt-label' }, '本会话工具调用'),
        session.partial && muted('统计范围为本会话最早的 5,000 条自身事件。'),
        !Array.isArray(tools) ? muted('当前报告未提供逐工具明细。')
          : !tools.length ? muted('本会话没有工具调用记录。')
          : h('table', { className: 'dpt-tool-counts', 'aria-label': '本会话工具调用' },
            h('thead', null, h('tr', null, ['工具', '调用', '成功', '错误'].map(label => h('th', { key: label, scope: 'col' }, label)))),
            h('tbody', null, tools.map(tool => h('tr', { key: tool.name },
              h('th', { scope: 'row', dir: 'auto' }, tool.name === 'unknown' ? '未知工具' : tool.name),
              h('td', null, analysisNumber(tool.calls)), h('td', null, analysisNumber(tool.successes)),
              h('td', { 'data-error': tool.errors > 0 || undefined }, analysisNumber(tool.errors)))))))
    }

    function OverviewPanel({ sessionList, navigation, dataVersion, overviewCache }) {
      const [state, setState] = useState({ loading: true })
      const [selected, setSelected] = useState(null)
      const [view, setView] = useState('groups')
      const [filters, setFilters] = useState({})
      const [showFilters, setShowFilters] = useState(false)
      const [timeRange, setTimeRange] = useState('30')
      const [revision, setRevision] = useState(0)
      const [trendMetric, setTrendMetric] = useState('sessions')
      const [rankBy, setRankBy] = useState('tokens')
      const [allSessions, setAllSessions] = useState(false)
      const [groupBy, setGroupBy] = useState('Date')
      const [groupSort, setGroupSort] = useState('tokens')
      const [allGroups, setAllGroups] = useState(false)
      const groups = useDisclosure()
      const ranks = useDisclosure()
      const overview = useDisclosure()
      const filterId = React.useId()
      useEffect(() => {
        const controller = new AbortController()
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
        const today = new Date()
        const start = new Date(today)
        if (timeRange !== 'all') start.setDate(start.getDate() - (Number(timeRange) - 1))
        const range = timeRange === 'all' ? {} : { dateFrom: dashboardDateKey(start.toISOString(), timeZone), dateTo: dashboardDateKey(today.toISOString(), timeZone) }
        const cacheKey = JSON.stringify([timeZone, range, filters])
        const cached = overviewCache?.get(cacheKey)
        // Reopening the overview paints the last scan at once, then refreshes it in the background.
        if (cached) setState({ loading: false, filters, timeRange, ...cached.result })
        else setState(previous => ({ ...previous, loading: true, error: '' }))
        request('session-analysis', { action: 'summary', limit: 200, timeZone, ...range, ...filters }, controller.signal).then(result => {
          if (controller.signal.aborted) return
          if (overviewCache) {
            overviewCache.delete(cacheKey)
            overviewCache.set(cacheKey, { at: Date.now(), result })
            while (overviewCache.size > 12) overviewCache.delete(overviewCache.keys().next().value)
          }
          setState({ loading: false, filters, timeRange, ...result })
        }).catch(error => {
          if (!controller.signal.aborted) setState(previous => ({ ...previous, loading: false, error: error.message }))
        })
        return () => controller.abort()
      }, [filters, revision, timeRange, dataVersion])
      const hasResult = Boolean(state.totals)
      const filtersChanged = hasResult && (state.filters !== filters || state.timeRange !== timeRange)
      const filter = (label, key, choices) => pick(label, filters[key] ?? '', value => setFilters(previous => ({ ...previous, [key]: value })), [
        option('', label), ...(choices ?? []).map(item => option(item.key, item.key === 'unknown' ? '未知' : key === 'workspaceId' ? workspaceTitle({ title: item.label }) : item.label)),
      ])
      const total = state.totals ?? {}
      function rankedValue(item) {
        switch (rankBy) {
          case 'toolCalls': return item.toolCalls ?? -1
          case 'duration': return item.elapsedMs ?? -1
          case 'errors': return item.toolErrors + item.turnErrors
          default: return item.usage.totalTokens ?? -1
        }
      }
      function rankedLabel(value) {
        switch (rankBy) {
          case 'toolCalls': return `${analysisNumber(value)} 次调用`
          case 'duration': return analysisDuration(value)
          case 'errors': return analysisNumber(value)
          default: return `${formatTokens(value)} Token`
        }
      }
      const sessionTitle = item => sessionList.byId?.[item.sessionId]?.displayTitle || sessionList.byId?.[item.sessionId]?.title || item.sessionId
      const ranked = [...(state.sessions ?? [])].filter(item => rankedValue(item) > (rankBy === 'errors' ? 0 : -1))
        .sort((a, b) => rankedValue(b) - rankedValue(a))
      const visibleSessions = allSessions ? ranked : ranked.slice(0, 12)
      const items = [...(state[`by${groupBy}`] ?? [])]
      const recentDates = groupBy === 'Date' && groupSort === 'date'
      items.sort((a, b) => {
        if (!recentDates) {
          const difference = (b.totalTokens ?? -1) - (a.totalTokens ?? -1)
          if (difference) return difference
        }
        if (groupBy !== 'Date') return (a.label ?? a.key).localeCompare(b.label ?? b.key)
        return Number(a.key === 'unknown') - Number(b.key === 'unknown') || b.key.localeCompare(a.key)
      })
      const maxGroupTokens = items.reduce((maximum, item) => Math.max(maximum, item.totalTokens ?? 0), 0)
      const visibleGroups = allGroups ? items : items.slice(0, groupPreviewSize)
      const filtersApplied = ['date', 'provider', 'model'].filter(key => filters[key]).length
      const routeFiltered = Boolean(state.filters?.provider || state.filters?.model)
      const scope = [
        state.truncated && '从最近创建的 200 个会话取样', state.partialCount > 0 && `${state.partialCount} 个会话的事件已截断`,
        state.unavailableCount > 0 && `${state.unavailableCount} 个会话的日志不可用`,
      ].filter(Boolean)
      return h('div', { className: 'dpt-panel', 'aria-busy': state.loading },
        h('div', { className: 'dpt-analysis-tools' },
          h('div', { className: 'dpt-toolbar' },
            muted(filtersChanged && !state.error ? '正在更新筛选结果…' : `浏览器时区 · ${Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'}`),
            h('div', { className: 'dpt-toolbar-right dpt-dashboard-filters' },
              pick('时间范围', timeRange, value => { setTimeRange(value); setFilters(previous => ({ ...previous, date: '' })) }, [
                option('all', '不限时间'), option('7', '最近 7 天'), option('30', '最近 30 天'), option('90', '最近 90 天'),
              ]),
              filter('全部工作区', 'workspaceId', state.options?.workspaces),
              button(filtersApplied ? `筛选 (${filtersApplied})` : '筛选', () => setShowFilters(value => !value), { 'aria-expanded': showFilters, 'aria-controls': filterId }),
              iconButton('刷新概览', 'refresh-cw', () => setRevision(value => value + 1), { disabled: state.loading, iconClass: state.loading ? 'dpt-spin' : '' }))),
          h('div', { id: filterId, hidden: !showFilters, className: 'dpt-actions dpt-dashboard-filters' },
            filter('全部日期', 'date', [...(state.options?.dates ?? [])].sort((a, b) => a.key === 'unknown' ? 1 : b.key === 'unknown' ? -1 : b.key.localeCompare(a.key))), filter('全部 Provider', 'provider', state.options?.providers), filter('全部模型', 'model', state.options?.models))),
        state.error && feedback(hasResult ? `更新失败，仍显示上次结果。${state.error} 可点击「刷新概览」重试。` : state.error, true),
        state.loading && !hasResult && skeleton('正在读取概览数据…', 5),
        hasResult && h(React.Fragment, null,
          h(PanelSection, { title: '会话统计', summary: scope.join(' · ') },
            routeFiltered && muted('Token 统计符合筛选的模型请求，其余指标按匹配会话统计。'),
            h(DataFacts, { className: 'dpt-data-overview', items: [
              ['会话数', analysisNumber(state.sessionCount)], ['Token 总量', formatTokens(total.totalTokens)],
              ['平均轮次耗时', analysisDuration(total.averageTurnMs)], ['工具错误', analysisNumber(total.toolErrors)],
            ] }),
            h('ul', { className: 'dpt-card dpt-data-overview-details' },
              h(DisclosureRow, { title: '统计明细', ...overview('details') }, h(SessionCharts, { session: state, aggregate: true, routeFiltered }), h(AnalysisDetails, { total }),
                muted('按会话首条可见事件的日期归组。Token 取已记录的模型请求，平均耗时按有计时的轮次加权，工具错误计入匹配会话。')))),
          h('div', { className: 'dpt-overview-charts' },
            h(OverviewTrend, { trend: state.trend, metric: trendMetric, setMetric: setTrendMetric, routeFiltered }),
            h(WorkspaceUsageChart, { workspaces: state.byWorkspace ?? [] })),
          h('div', { className: 'dpt-overview-breakdown' },
            h('div', { className: 'dpt-overview-detail-tools' },
              h(Segmented, { label: '概览明细', value: view, onChange: setView, items: [
                { value: 'groups', label: '分组明细' }, { value: 'sessions', label: '会话排行' }, { value: 'tools', label: '工具排行' },
              ] }),
              view === 'groups' && h('div', { className: 'dpt-breakdown-controls dpt-dashboard-filters' },
                pick('统计分组', groupBy, value => { setGroupBy(value); setAllGroups(false) },
                  Object.entries(groupDimensions).map(([key, label]) => option(key, `按${label}`))),
                groupBy === 'Date' && pick('分组排序', groupSort, setGroupSort, [option('tokens', '用量最高'), option('date', '日期最新')])),
              view === 'sessions' && h('div', { className: 'dpt-dashboard-filters' }, pick('排行指标', rankBy, setRankBy, [
                option('tokens', 'Token 总量'), option('toolCalls', '工具调用次数'), option('duration', '会话跨度'), option('errors', '工具错误与异常轮次'),
              ]))),
            view === 'groups' && h('section', { className: 'dpt-breakdown-body', 'aria-label': '分组明细' },
              (groupBy === 'Provider' || groupBy === 'Model') && muted('Token 按模型请求归属。轮次、时长与工具调用按会话统计，跨模型会话可出现在多个分组。'),
              items.length ? h('div', { className: 'dpt-card dpt-compare-list' },
                h('div', { className: 'dpt-compare-header', 'aria-hidden': true }, h('span', null, groupDimensions[groupBy]), h('span', null, 'Token 用量')),
                h('ul', { className: 'dpt-compare-items' }, visibleGroups.map(item => h(GroupComparisonRow, {
                  key: `${groupBy}:${item.key}`, item, dimension: groupBy, maximum: maxGroupTokens, ...groups(`${groupBy}:${item.key}`),
                }))),
                items.length > groupPreviewSize && h('div', { className: 'dpt-compare-footer' },
                  button(allGroups ? '收起分组' : `查看全部 ${items.length} 组`, () => setAllGroups(!allGroups), { 'aria-expanded': allGroups })))
                : empty('没有符合条件的会话。')),
            view === 'sessions' && h('section', { className: 'dpt-breakdown-body', 'aria-label': '会话排行' },
              routeFiltered && muted(rankBy === 'tokens' ? '按符合筛选的请求用量排列会话。' : '按匹配会话的完整记录排行。'),
              ranked.length ? h('ul', { className: 'dpt-card' }, visibleSessions.map(item => h(DisclosureRow, {
                key: item.sessionId, title: sessionTitle(item),
                detail: [workspaceTitle({ title: item.workspace }), !routeFiltered && item.model !== 'unknown' && item.model,
                  `${item.turns} 轮`, rankBy !== 'toolCalls' && `${analysisNumber(item.toolCalls)} 次工具调用`].filter(Boolean).join(' · '),
                trailing: rankValue(rankedLabel(rankedValue(item)), rankedValue(item), rankedValue(ranked[0])),
                alwaysActions: button('执行时间线', () => setSelected(item), { className: 'dpt-row-btn', icon: 'clock' }), ...ranks(item.sessionId),
              },
              h(SessionCharts, { session: item, routeFiltered }),
              h(DataFacts, { items: [['会话跨度', analysisDuration(item.elapsedMs)],
                ...(!item.tokenBreakdown?.withTotal || item.tokenBreakdown.missingTotal ? [['已记录输入 Token', formatTokens(item.usage.inputTokens)], ['已记录输出 Token', formatTokens(item.usage.outputTokens)]] : []),
                ['工具调用', analysisNumber(item.toolCalls)], ['工具错误', analysisNumber(item.toolErrors)],
                ['异常轮次', analysisNumber(item.turnErrors)]] }), h(SessionToolBreakdown, { session: item })))) : empty('当前指标没有可排行的记录。'),
              ranked.length > 12 && h('div', { className: 'dpt-compare-footer' }, button(allSessions ? '收起会话' : `查看全部 ${ranked.length} 个会话`,
                () => setAllSessions(!allSessions), { 'aria-expanded': allSessions }))),
            view === 'tools' && h('section', { className: 'dpt-breakdown-body', 'aria-label': '工具调用排行' },
              state.toolRanking?.length === 12 && muted('按调用量显示前 12 项'),
              routeFiltered && muted('包含匹配会话中的全部工具调用。'),
              state.toolRanking?.length ? h('ul', { className: 'dpt-card' }, state.toolRanking.map(tool => h(DisclosureRow, {
                key: tool.name, title: tool.name === 'unknown' ? '未知工具' : tool.name,
                detail: `成功 ${analysisNumber(tool.successes)} · 错误 ${analysisNumber(tool.errors)}`,
                trailing: rankValue(`${analysisNumber(tool.calls)} 次调用`, tool.calls, state.toolRanking[0].calls), tone: tool.errors > 0 ? 'attention' : 'idle',
              }))) : empty('没有符合条件的工具调用。')))),
        selected && h(SessionExecutionTimeline, { sessionId: selected.sessionId, title: sessionTitle(selected), navigation, sessionsById: sessionList.byId, close: () => setSelected(null) }))
    }

    function SessionRecycleBin({ t, close, refresh, notify }) {
      const [batches, setBatches] = useState(null)
      const [loadError, setLoadError] = useState('')
      const [result, setResult] = useState(null)
      const [status, run, dismiss] = useAction()

      async function load(signal) {
        setLoadError('')
        try {
          const data = await request('sessions', { action: 'recovery-list' }, signal)
          if (!signal?.aborted) setBatches(data.batches)
        } catch (error) {
          if (!signal?.aborted) setLoadError(error.message)
        }
      }
      useEffect(() => {
        const controller = new AbortController()
        void load(controller.signal)
        return () => controller.abort()
      }, [])

      function restore(batchId, sessionId) {
        return run(async () => {
          setResult(null)
          const restored = await request('sessions', sessionId
            ? { action: 'restore', batchId, sessionId, confirm: sessionId }
            : { action: 'batch-restore', batchId, confirm: true })
          const message = t('recycleRestored', { count: restored.restoredIds.length })
          setResult({ message, warnings: restored.metadataWarnings?.map(item => item.message) ?? [] })
          notify(message)
          await load()
          try { await refresh() } catch {
            setResult(previous => ({ ...previous, warnings: [...previous.warnings, t('recycleRefreshFailed')] }))
          }
        })
      }

      return h(Modal, { title: t('recycleBin'), close, closeLabel: t('close'), busy: status.busy, review: true },
        h('div', { className: 'dpt-edit' },
          feedback(status.error ? status.message : '', true, dismiss),
          status.busy && h('div', { role: 'status', 'aria-live': 'polite' }, t('recycleRestoring')),
          result && h('div', { role: 'status' }, result.message, [...new Set(result.warnings)].map(warning =>
            h('div', { key: warning }, muted(warning)))),
          loadError && h('div', { className: 'dpt-drawer-bar' }, h('span', { role: 'alert' }, loadError),
            button(t('retry'), () => load(), { icon: 'refresh-cw', disabled: status.busy })),
          !loadError && !batches && skeleton(t('recycleLoading'), 4),
          !loadError && batches && !batches.length && muted(t('recycleEmpty')),
          batches?.map(batch => {
            const { batchId, deletedAt, rootSessionIds, items, restoreReason, batchRestoreReason } = batch
            const children = new Map()
            for (const item of items) {
              if (!item.parentSessionId) continue
              const list = children.get(item.parentSessionId) ?? []
              list.push(item.id)
              children.set(item.parentSessionId, list)
            }
            const groupItems = rootId => {
              const ids = new Set([rootId])
              for (const id of ids) for (const childId of children.get(id) ?? []) ids.add(childId)
              return items.filter(item => ids.has(item.id))
            }
            const roots = rootSessionIds.map(rootSessionId => ({
              item: items.find(item => item.id === rootSessionId),
              group: { rootSessionId, items: groupItems(rootSessionId) },
            })).filter(entry => entry.item)
            const disabled = status.busy || !!restoreReason || !!loadError
            const batchInvalid = !!batchRestoreReason || roots.some(({ item }) => item.restoreReason)
            return h('section', { className: 'dpt-recovery-batch', key: batchId },
              h('div', { className: 'dpt-drawer-bar' },
                h('div', null, h('h3', null, deletedAt ? t('recycleBatch', { time: formatTimestampDetails(deletedAt) })
                  : t('recycleUnknownBatch', { id: batchId })), items.length > 0 && muted(t('recycleCount', { count: items.length }))),
                roots.length > 1 && button(t('recycleRestoreBatch'), () => restore(batchId), { icon: 'archive-restore', disabled: disabled || batchInvalid })),
              (restoreReason || batchRestoreReason) && muted(restoreReason || batchRestoreReason),
              h('ul', { className: 'dpt-file-list dpt-recovery-items' }, roots.map(({ item, group }) => {
                const count = Math.max(0, group.items.length - 1)
                const groupReason = item.restoreReason
                const groupDisabled = disabled || !!groupReason
                return h('li', { key: item.id }, h('div', { className: 'dpt-recovery-title' },
                  h('strong', null, item.title || item.id), item.title && code(item.id),
                  item.cwd && muted(item.cwd), count > 0 && muted(t('recycleSubagents', { count })),
                  groupReason && h('span', { role: 'alert' }, groupReason)),
                button(t('recycleRestore'), () => restore(batchId, item.id), {
                  icon: 'archive-restore', disabled: groupDisabled, 'aria-label': t('recycleRestoreSession', { title: item.title || item.id }),
                }))
              })))
          })))
    }

    function SessionPanel({ sessionList, workspaceList, navigation, refresh, host, toast, t, workspaceRequest, active, onDataChanged }) {
      const [query, search] = useState('')
      const [searchScope, setSearchScope] = useState('title')
      const [contentSearch, setContentSearch] = useState({ loading: false, query: '', hits: null, error: '' })
      const [workspace, selectWorkspace] = useState(workspaceRequest?.id ?? 'all')
      const [viewMode, setViewMode] = useState('active')
      const [sortBy, setSortBy] = useState('recent')
      const [selectedIds, setSelectedIds] = useState(() => new Set())
      const [batchRemoval, setBatchRemoval] = useState(false)
      const [recycleOpen, setRecycleOpen] = useState(false)
      const [refreshing, setRefreshing] = useState(false)
      const [status, run, dismiss] = useAction()
      const lastClickedIndex = useRef(-1)
      useLayoutEffect(() => {
        if (!workspaceRequest) return
        selectWorkspace(workspaceRequest.id)
        search('')
        setViewMode(workspaceRequest.view ?? 'active')
        setSelectedIds(new Set())
        lastClickedIndex.current = -1
      }, [workspaceRequest])
      const disclosure = useDisclosure()
      const hostSessions = useHostSessions(`${sessionList.ids.length}:${workspaceList.archivedSessionIds.length}:${workspaceList.pinnedSessionIds?.length ?? 0}`, host.info)
      const archived = new Set(workspaceList.archivedSessionIds)
      const clientPinned = Array.isArray(workspaceList.pinnedSessionIds) ? workspaceList.pinnedSessionIds : []
      const clientPinnedOrder = new Map(clientPinned.map((id, index) => [id, index]))
      const groups = new Map()
      const workspacesByPath = new Map()
      const workspaceColors = React.useMemo(() => assignWorkspaceBadgeColors(workspaceList.items), [workspaceList.items])
      const workspacesReady = workspaceList.phase === 'ready'
      for (const item of workspaceList.items) {
        if (item.path) workspacesByPath.set(item.path, item)
        for (const id of item.sessionIds) groups.set(id, [...(groups.get(id) ?? []), item])
      }

      useEffect(() => {
        if (workspacesReady && !['all', 'none', 'orphan'].includes(workspace)
          && !workspaceList.items.some(item => item.workspaceId === workspace)) selectWorkspace('all')
      }, [workspace, workspacesReady, workspaceList.items])

      const trimmedQuery = query.trim()
      const hasContentResults = !contentSearch.error && contentSearch.hits !== null && contentSearch.query === trimmedQuery
      useEffect(() => {
        if (searchScope !== 'content' || !trimmedQuery) {
          setContentSearch({ loading: false, query: '', hits: null, error: '' })
          return
        }
        if (!active || hasContentResults) return
        const abort = new AbortController()
        setContentSearch({ loading: true, query: trimmedQuery, hits: null, error: '' })
        const timer = setTimeout(async () => {
          try {
            const result = await request('sessions', { action: 'search', query: trimmedQuery, limit: 50 }, abort.signal)
            if (!abort.signal.aborted) {
              setContentSearch({ loading: false, query: trimmedQuery, hits: result.hits ?? [], error: '' })
            }
          } catch (err) {
            if (!abort.signal.aborted) {
              setContentSearch({ loading: false, query: trimmedQuery, hits: [], error: err.message })
            }
          }
        }, 220)
        return () => { clearTimeout(timer); abort.abort() }
      }, [active, hasContentResults, searchScope, trimmedQuery])

      const contentHitBySession = new Map()
      if (searchScope === 'content' && trimmedQuery && contentSearch.hits) {
        contentSearch.hits.forEach((hit, index) => {
          if (!contentHitBySession.has(hit.sessionId)) contentHitBySession.set(hit.sessionId, { ...hit, rank: index })
        })
      }

      const mergedById = new Map()
      for (const id of sessionList.ids) {
        const clientRow = sessionList.byId[id]
        mergedById.set(id, {
          id,
          title: clientRow.title || (clientRow.displayTitle !== id && clientRow.displayTitle) || '未命名会话',
          cwd: clientRow.cwd ?? '',
          updatedAt: clientRow.updatedAt ?? 0,
          createdAt: 0,
          running: Boolean(clientRow.running),
          pinned: clientPinnedOrder.has(id),
          pinnedRank: clientPinnedOrder.get(id) ?? -1,
          isSubagent: false,
          orphanSubagent: false,
          parentSessionId: null,
          descendantSubagentIds: [],
          sizeBytes: null,
          deletable: false,
          deleteReason: '正在核对会话持久化状态…',
          workspaces: [],
        })
      }
      for (const hRow of hostSessions.items ?? []) {
        const existing = mergedById.get(hRow.id)
        const fallbackTitle = hRow.isSubagent ? subagentLabel(hRow) : '未命名会话'
        const pinned = Boolean(hRow.pinned || clientPinnedOrder.has(hRow.id))
        const pinnedRank = hRow.pinnedRank >= 0 ? hRow.pinnedRank : (clientPinnedOrder.get(hRow.id) ?? -1)
        mergedById.set(hRow.id, {
          ...(existing ?? {}),
          ...hRow,
          title: existing?.title && existing.title !== '未命名会话' ? existing.title : fallbackTitle,
          cwd: existing?.cwd || hRow.cwd || '',
          updatedAt: existing?.updatedAt || hRow.createdAt || 0,
          running: Boolean(existing?.running || hRow.running),
          pinned,
          pinnedRank,
        })
      }

      const allMerged = [...mergedById.values()]
      for (const row of allMerged) {
        const root = !row.cwd && mergedById.get(row.rootSessionId)
        const pathMatch = workspacesByPath.get(row.cwd || root?.cwd)
        // Explicit membership wins over cwd, including when a child inherits its root's workspace.
        row.workspaces = groups.get(row.id) ?? (root ? groups.get(root.id) : undefined) ?? (pathMatch ? [pathMatch] : undefined)
          ?? (workspacesReady ? [] : row.workspaces ?? [])
        row.orphanWorkspace = workspacesReady && Boolean(row.cwd) && row.workspaces.length === 0
      }
      const inSelectedWorkspace = row => {
        if (workspace === 'all') return true
        if (workspace === 'orphan') return row.orphanWorkspace
        if (workspace === 'none') return row.workspaces.length === 0 && !row.orphanWorkspace
        return row.workspaces.some(item => item.workspaceId === workspace)
      }

      // Counts on the segmented tabs reflect workspace filter so numbers always match what you click into.
      const wsScoped = allMerged.filter(inSelectedWorkspace)
      const activeCount = wsScoped.filter(item => (!item.isSubagent || item.orphanSubagent) && !archived.has(item.id)).length
      const archivedCount = wsScoped.filter(item => !item.isSubagent && archived.has(item.id)).length
      const subagentCount = wsScoped.filter(item => item.isSubagent).length

      const usingContentSearch = searchScope === 'content' && Boolean(trimmedQuery)
      const workspaceOrder = new Map(workspaceList.items.map((item, index) => [item.workspaceId, index]))
      const ungroupedRank = workspaceOrder.size
      const rows = wsScoped.flatMap(row => {
        const isArchived = archived.has(row.id)
        const isPinned = Boolean(row.pinned) && !isArchived
        if (viewMode === 'active') {
          if ((row.isSubagent && !row.orphanSubagent) || isArchived) return []
        } else if (viewMode === 'archived') {
          if (row.isSubagent || !isArchived) return []
        } else if (viewMode === 'subagent') {
          if (!row.isSubagent) return []
        }
        const subagents = (row.descendantSubagentIds ?? []).map(subId => mergedById.get(subId)).filter(Boolean)
        let matchSnippet = ''
        let matchRank = -1
        if (usingContentSearch) {
          const directHit = contentHitBySession.get(row.id)
          const subHit = !directHit && subagents.map(sub => contentHitBySession.get(sub.id)).find(Boolean)
          const hit = directHit || subHit
          if (!hit) return []
          matchSnippet = hit.snippet || ''
          matchRank = hit.rank
        } else {
          const subagentText = subagents.map(sub => `${sub.id} ${sub.agentPreset ?? ''}`).join(' ')
          if (!matches(query, row.title, row.id, row.agentPreset ?? '', subagentText)) return []
        }
        const ownBytes = Number.isFinite(row.sizeBytes) ? row.sizeBytes : 0
        const subBytes = subagents.reduce((sum, sub) => sum + (Number.isFinite(sub.sizeBytes) ? sub.sizeBytes : 0), 0)
        const totalBytes = Number.isFinite(row.sizeBytes) || subagents.some(sub => Number.isFinite(sub.sizeBytes))
          ? ownBytes + subBytes : null
        const workspaceRank = row.orphanWorkspace ? ungroupedRank + 1
          : row.workspaces.reduce((rank, item) => Math.min(rank, workspaceOrder.get(item.workspaceId) ?? ungroupedRank), ungroupedRank)
        return [{ row, id: row.id, title: row.title, workspaces: row.workspaces, workspaceRank, isArchived, isPinned, matchSnippet, matchRank, subagents, totalBytes }]
      }).sort((a, b) => {
        if (sortBy === 'workspace' && workspace === 'all') {
          const groupDiff = a.workspaceRank - b.workspaceRank
          if (groupDiff) return groupDiff
        }
        if (usingContentSearch) return a.matchRank - b.matchRank
        const recentDiff = (b.row.updatedAt || b.row.createdAt) - (a.row.updatedAt || a.row.createdAt)
        if (sortBy === 'oldest') return ((a.row.createdAt || a.row.updatedAt) - (b.row.createdAt || b.row.updatedAt)) || -recentDiff
        if (sortBy === 'size') return ((b.totalBytes ?? -1) - (a.totalBytes ?? -1)) || recentDiff
        if (sortBy === 'subagents') return (b.subagents.length - a.subagents.length) || recentDiff
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1
        if (a.isPinned && b.isPinned && a.row.pinnedRank !== b.row.pinnedRank) return a.row.pinnedRank - b.row.pinnedRank
        return recentDiff
      })

      const scroller = useInfiniteScroll(rows.length, `${viewMode}\n${searchScope}\n${query}\n${workspace}\n${sortBy}`, 50)
      const visibleRows = rows.slice(0, scroller.limit)
      const openKeys = visibleRows.filter(item => disclosure.isOpen(item.id)).map(item => item.id)

      const selectedRows = rows.filter(item => selectedIds.has(item.id))
      const deletableRows = rows.filter(item => item.row.deletable)
      const deletableSelected = selectedRows.filter(item => item.row.deletable)
      const lockedSelectedCount = selectedRows.length - deletableSelected.length
      const archivableSelected = selectedRows.filter(item => !item.row.isSubagent && !item.isArchived && !item.row.running)
      const restorableSelected = selectedRows.filter(item => !item.row.isSubagent && item.isArchived)
      const allFilteredSelected = rows.length > 0 && selectedRows.length === rows.length

      const cascadeTargetIds = new Set()
      const directDeleteSet = new Set(deletableSelected.map(item => item.id))
      for (const item of deletableSelected) {
        cascadeTargetIds.add(item.id)
        for (const sub of item.subagents) cascadeTargetIds.add(sub.id)
      }
      const cascadedExtraCount = [...cascadeTargetIds].filter(id => !directDeleteSet.has(id)).length

      useEffect(() => {
        if (!active || !selectedRows.length) return
        const onKey = e => {
          if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
            setSelectedIds(new Set())
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [active, selectedRows.length])

      function toggleSelect(index, id, checked, shiftKey) {
        if (checked) toast.dismiss()
        setSelectedIds(previous => {
          const next = new Set(previous)
          if (shiftKey && lastClickedIndex.current >= 0 && lastClickedIndex.current < rows.length) {
            const [start, end] = [Math.min(lastClickedIndex.current, index), Math.max(lastClickedIndex.current, index)]
            for (let i = start; i <= end; i++) {
              if (checked) next.add(rows[i].id)
              else next.delete(rows[i].id)
            }
          } else if (checked) next.add(id)
          else next.delete(id)
          lastClickedIndex.current = index
          return next
        })
      }

      const hasSessionFilters = Boolean(trimmedQuery || workspace !== 'all' || viewMode !== 'active' || searchScope !== 'title' || sortBy !== 'recent')
      function resetSessionFilters() {
        search('')
        setSearchScope('title')
        selectWorkspace('all')
        setViewMode('active')
        setSortBy('recent')
        setSelectedIds(new Set())
        lastClickedIndex.current = -1
      }

      async function silentRefresh() {
        if (refreshing) return
        setRefreshing(true)
        try { await Promise.all([refresh(), hostSessions.reload()]) }
        finally { setRefreshing(false) }
      }

      async function handleDeleted(result) {
        onDataChanged()
        await Promise.all([refresh(), hostSessions.reload()])
        setSelectedIds(previous => {
          const next = new Set(previous)
          for (const id of result.deletedIds ?? []) next.delete(id)
          return next
        })
        const total = result.deletedIds?.length ?? 1
        const sub = result.subagentCount ?? 0
        const isBatch = (result.requestedCount ?? 1) > 1
        toast.show(h(React.Fragment, null,
          h('p', null, isBatch
            ? `已批量清理 ${total} 条会话${sub > 0 ? `（含 ${sub} 条子 Agent）` : ''}`
            : (sub > 0 ? `已关联删除 ${total} 条会话（含 ${sub} 条子 Agent）` : '会话已移至恢复目录')),
          h(PathLine, { value: result.recovery, label: '恢复目录' })), { sticky: true })
      }

      function batchArchive(restore) {
        const targets = restore ? restorableSelected : archivableSelected
        if (!targets.length) return
        return run(async () => {
          let completed = 0
          for (const item of targets) {
            try {
              if (restore) await navigation.unarchiveSession(item.id)
              else await navigation.archiveSession(item.id, { stopActivity: false })
              completed++
              if (completed === 1) onDataChanged()
            } catch (error) {
              if (error.rpcError?.code !== 'workspace/session-active') throw error
            }
          }
          setSelectedIds(previous => {
            const next = new Set(previous)
            for (const item of targets) next.delete(item.id)
            return next
          })
          await hostSessions.reload()
          toast.show(restore ? `已恢复 ${completed} 个会话` : `已归档 ${completed} 个会话`)
        })
      }

      return h('div', { className: 'dpt-panel' },
        feedback(host.error, true, host.dismiss),
        feedback(hostSessions.error, true, hostSessions.dismissError),
        feedback(contentSearch.error, true, () => setContentSearch(previous => ({ ...previous, error: '' }))),
        feedback(status.error ? status.message : '', true, dismiss),
        h('div', { className: 'dpt-toolbar dpt-session-toolbar' },
          h(Segmented, {
            label: '会话视图', value: viewMode,
            onChange: next => { setViewMode(next); setSelectedIds(new Set()); lastClickedIndex.current = -1 },
            items: [
              { value: 'active', label: '未归档', count: sessionList.phase === 'ready' ? activeCount : null },
              { value: 'archived', label: '已归档', count: sessionList.phase === 'ready' ? archivedCount : null },
              { value: 'subagent', label: '子 Agent', count: hostSessions.items ? subagentCount : null },
            ],
          }),
          h('div', { className: 'dpt-toolbar-right' },
            filterInput(searchScope === 'content' ? '搜索会话正文' : '搜索会话标题', query, search),
            host.info?.sessionSearch !== false && pick('搜索范围', searchScope, setSearchScope, [
              option('title', '搜标题'),
              option('content', '搜正文'),
            ]),
            pick('工作区', workspace, selectWorkspace, [
              option('all', '全部工作区'),
              option('none', t('ungrouped')),
              option('orphan', t('workspaceUnregistered')),
              ...workspaceList.items.map(item => option(item.workspaceId, workspaceTitle(item, t))),
            ]),
            pick('排序方式', sortBy, next => { setSortBy(next); lastClickedIndex.current = -1 }, [
              option('recent', '最近活跃'),
              option('workspace', '按工作区'),
              option('oldest', '最早创建'),
              option('size', '占用最大'),
              option('subagents', '子会话最多'),
            ])),
          h('div', { className: 'dpt-session-actions' },
            iconButton('收起全部', 'chevrons-down-up', () => disclosure.collapseAll(openKeys), { iconSize: 13, 'data-idle': openKeys.length < 2 || undefined }),
            iconButton('刷新会话', 'refresh-cw', silentRefresh, {
              iconClass: (refreshing || hostSessions.reloading || contentSearch.loading) ? 'dpt-spin' : '',
              disabled: refreshing, 'aria-busy': refreshing,
            }),
            iconButton(t('recycleBin'), 'trash', () => setRecycleOpen(true), { disabled: host.info?.sessionDelete === false }))),
        recycleOpen && h(SessionRecycleBin, { t, close: () => setRecycleOpen(false), refresh: () => { onDataChanged(); return silentRefresh() }, notify: toast.show }),
        rows.length === 0
          ? usingContentSearch && contentSearch.loading ? skeleton('正在检索会话正文…', 6)
            : sessionList.phase !== 'ready' ? skeleton('正在读取会话…', 6)
              : empty('没有符合条件的会话。', hasSessionFilters ? resetSessionFilters : undefined)
          : h('ul', { className: 'dpt-card', 'data-selecting': selectedRows.length > 0 || undefined },
            visibleRows.map((item, index) => h(SessionRow, {
               sessionsById: sessionList.byId,
              ...item, key: item.id, navigation, notify: toast.show, workspaceColors, t,
              disclosure: disclosure(item.id),
              selectable: {
                checked: selectedIds.has(item.id),
                label: `选择会话 ${item.title}`,
                onChange: (checked, shiftKey) => toggleSelect(index, item.id, checked, shiftKey),
              },
              onArchived: message => { onDataChanged(); toast.show(message); void hostSessions.reload() },
              onPinned: message => { toast.show(message); void silentRefresh() },
              onDeleted: handleDeleted,
              onWorkspaceReadded: title => {
                onDataChanged()
                toast.show(t('workspaceReadded', { title }))
                return silentRefresh()
              },
            })),
            scroller.sentinel),
        selectedRows.length > 0 && h('div', { className: 'dpt-floating-batch', role: 'region', 'aria-label': '会话批量操作' },
          h('span', { className: 'dpt-summary' }, `已选 ${selectedRows.length} 项${cascadedExtraCount > 0 ? `（+${cascadedExtraCount} 子会话）` : ''}`),
          button(allFilteredSelected ? '取消全选' : `全选 (${rows.length})`, () => {
            setSelectedIds(allFilteredSelected ? new Set() : new Set(rows.map(item => item.id)))
          }, { className: 'dpt-row-btn' }),
          deletableRows.length > 0 && deletableRows.length < rows.length && button(`仅选可删 (${deletableRows.length})`, () => {
            setSelectedIds(new Set(deletableRows.map(item => item.id)))
          }, { className: 'dpt-row-btn' }),
          h('span', { className: 'dpt-batch-sep', 'aria-hidden': true }),
          archivableSelected.length > 0 && button(`归档 (${archivableSelected.length})`, () => batchArchive(false), { icon: 'archive', iconSize: 13, className: 'dpt-row-btn', disabled: status.busy }),
          restorableSelected.length > 0 && button(`恢复 (${restorableSelected.length})`, () => batchArchive(true), { icon: 'archive-restore', iconSize: 13, className: 'dpt-row-btn', disabled: status.busy }),
          button(`删除 (${deletableSelected.length})`, () => setBatchRemoval(true), {
            icon: 'trash', iconSize: 13, className: 'dpt-row-btn dpt-danger',
            disabled: status.busy || deletableSelected.length === 0,
            title: deletableSelected.length === 0 ? '所选会话正在运行或由当前进程持有，暂不可删除' : undefined,
          }),
          iconButton('取消选择', 'x', () => setSelectedIds(new Set()), { className: 'dpt-row-icon-btn', iconSize: 13 })),
        batchRemoval && deletableSelected.length > 0 && h(Confirm, {
          title: `批量删除 ${deletableSelected.length} 条会话`,
          label: `确认批量删除（共 ${cascadeTargetIds.size} 条）`,
          removed: [
            ...deletableSelected.slice(0, 6).map(item => `${item.row.isSubagent ? '子 Agent 会话' : '会话'}「${item.title}」（${item.id}）`),
            ...(deletableSelected.length > 6 ? [`其余 ${deletableSelected.length - 6} 条已选会话（合计 ${deletableSelected.length} 条）`] : []),
            ...(cascadedExtraCount > 0 ? [`自动关联的 ${cascadedExtraCount} 条子 Agent 会话记录`] : []),
          ],
          preserved: [
            ...(lockedSelectedCount > 0 ? [`已自动跳过的 ${lockedSelectedCount} 条运行中或当前进程打开的会话`] : []),
            '工作区目录及所有项目文件',
            '其他未选中会话与独立分支会话',
            'Profile 恢复目录中的会话备份（含 manifest.json）',
          ],
          close: () => setBatchRemoval(false),
          confirm: async () => {
            const result = await request('sessions', {
              action: 'batch-delete',
              sessionIds: deletableSelected.map(item => item.id),
              confirm: true,
            })
            setBatchRemoval(false)
            await handleDeleted(result)
          },
        }))
    }

    const mcpSources = { user: '用户配置', inherited: '继承配置', plugin: '插件注册', retired: '已移除' }
    const mcpSourceOrder = { user: 1, inherited: 2, plugin: 3, retired: 4 }
    const mcpStates = { disabled: '已停用', connected: '已连接', connecting: '连接中', reconnecting: '重连中', failed: '连接失败', closed: '已断开', 'waiting-credentials': '等待凭据', 'waiting-authorization': '等待授权' }
    const mcpIssues = {
      failed: '连接未建立。可以测试连接或重新连接。',
      'waiting-credentials': '请在 DSH 中检查此服务器引用的凭据。',
      'waiting-authorization': '请在 DSH 的连接账号界面完成授权。',
      closed: '服务器连接已关闭。可以尝试重新连接。',
    }
    const mcpAuthPhases = {
      starting: '授权启动中', 'waiting-browser': '等待浏览器授权', exchanging: '交换授权信息中',
      committing: '保存授权中', authorized: '已授权', cancelled: '授权已取消', failed: '授权失败',
    }
    const mcpAuthReasons = { missing: '缺少授权', expired: '授权已过期', binding: '授权绑定失效', rejected: '授权被拒绝', scope: '授权范围不足' }
    const mcpFailureReasons = { 'gave-up': '重试次数已用尽', 'reconnect-disabled': '自动重连已停用', 'unclosed-generation': '旧连接未完成清理', load: '加载失败', cleanup: '清理失败' }
    const mcpProbeStages = { connect: '连接阶段', list: '工具列表阶段' }

    const mcpFields = ['command', 'args', 'cwd', 'env', 'url', 'headers']
    const mcpObject = value => value && typeof value === 'object' && !Array.isArray(value)

    function mcpDraft(text) {
      let data
      try { data = JSON.parse(text) } catch { throw new Error('JSON 格式无效，请检查括号和引号。') }
      if (!mcpObject(data)) throw new Error('请提供一个 MCP 服务器对象。')
      let name = data.name
      let config = data
      if (Object.hasOwn(data, 'mcpServers')) {
        if (!mcpObject(data.mcpServers) || Object.keys(data.mcpServers).length !== 1) {
          throw new Error('每次保存一个服务器。请在 mcpServers 中保留一项。')
        }
        const [entry] = Object.entries(data.mcpServers)
        name = entry[0]
        config = entry[1]
      }
      if (!mcpObject(config) || name !== undefined && typeof name !== 'string') throw new Error('服务器配置或名称无效。')
      const type = config.transport ?? config.type ?? (config.url !== undefined ? 'streamable-http' : 'stdio')
      const transport = type === 'http' ? 'streamable-http' : type
      if (!['stdio', 'streamable-http'].includes(transport)) throw new Error('传输方式须为 stdio 或 streamable-http。')
      const allowed = transport === 'stdio' ? ['command', 'args', 'cwd', 'env'] : ['url', 'headers']
      const values = {}
      for (const [key, value] of Object.entries(config)) {
        if (['name', 'type', 'transport'].includes(key)) continue
        if (!allowed.includes(key)) throw new Error('JSON 包含当前传输方式无法录入的字段。')
        if (key === 'args') {
          if (!Array.isArray(value) || value.some(arg => typeof arg !== 'string')) throw new Error('args 须为字符串数组。')
        } else if (['env', 'headers'].includes(key)) {
          if (!mcpObject(value) || Object.values(value).some(item => typeof item !== 'string')) throw new Error(`${key} 须为字符串映射。`)
        } else if (typeof value !== 'string') throw new Error(`${key} 须为字符串。`)
        values[key] = value
      }
      return { name: name?.trim() ?? '', transport, values }
    }

    function McpListFields({ fieldName, label, values, update, pairs, credentialNames = [], bearerHint = false }) {
      const rows = values ?? []
      function change(index, column, value) {
        update(rows.map((row, i) => i === index ? row.map((part, j) => j === column ? value : part) : row))
      }
      function addFromCredential(credName) {
        if (!credName) return
        const ref = bearerHint ? `Bearer \${credential:${credName}}` : `\${credential:${credName}}`
        const defaultKey = bearerHint ? 'Authorization' : credName
        update([...rows, [defaultKey, ref]])
      }
      return h('div', { className: 'dpt-edit' },
        h('span', { className: 'dpt-label' }, label),
        rows.map((row, index) => h('div', { key: index, className: 'dpt-argument-row' },
          row.map((part, column) => h('input', {
            key: column, className: 'dpt-mono', dir: 'ltr', spellCheck: false,
            'aria-label': pairs ? `${fieldName} ${index + 1} ${column ? '值' : '名称'}` : `参数 ${index + 1}`,
            placeholder: pairs ? column ? (bearerHint ? 'Bearer ${credential:MCP_TOKEN}' : '${credential:MCP_TOKEN}') : '名称' : '参数',
            value: part, onChange: e => change(index, column, e.target.value),
          })),
          button('', () => update(rows.filter((_, i) => i !== index)), { icon: 'x', iconSize: 13, className: 'dpt-danger', 'aria-label': `移除${fieldName} ${index + 1}` }))),
        h('div', { className: 'dpt-actions' },
          pairs && credentialNames.length > 0 && h('select', {
            'aria-label': `插入已有凭据到${fieldName}`,
            value: '',
            onChange: e => { addFromCredential(e.target.value); e.target.value = '' },
          },
          option('', '插入已有凭据…'),
          ...credentialNames.map(cred => option(cred, cred))),
          button(`添加${fieldName}`, () => update([...rows, pairs ? ['', ''] : ['']]), { icon: 'plus', iconSize: 13 })))
    }

    function McpEditor({ row, revision, credentialNames = [], close, saved }) {
      const [status, run, dismiss] = useAction()
      const [mode, setMode] = useState('form')
      const [name, setName] = useState(row?.name ?? '')
      const [transport, setTransport] = useState(row?.transport ?? 'stdio')
      const [values, setValues] = useState({})
      const [json, setJson] = useState('')
      const [modeError, setModeError] = useState('')
      const set = (key, value) => setValues(previous => ({ ...previous, [key]: value }))
      const switching = row && transport !== row.transport
      const existing = row && !switching

      function input(key, label, placeholder, type = 'text') {
        return field(label, h('input', {
          type, dir: 'ltr', className: 'dpt-mono', spellCheck: false,
          value: values[key] ?? '', placeholder, onChange: e => set(key, e.target.value), autoComplete: 'off',
        }))
      }
      function formValues() {
        const result = {}
        const listFields = transport === 'stdio' ? ['command', 'args', 'cwd', 'env'] : ['url', 'headers']
        for (const key of listFields) {
          if (!Object.hasOwn(values, key)) continue
          const value = values[key]
          if (key === 'args') result.args = value.map(([argument]) => argument)
          else if (['env', 'headers'].includes(key)) {
            const seen = new Set()
            for (const [entryName, item] of value) {
              if (!entryName.trim() || !item.trim() || seen.has(entryName.trim())) throw new Error('请填写非空且唯一的环境变量或请求头。')
              seen.add(entryName.trim())
            }
            result[key] = Object.fromEntries(value.map(([entryName, item]) => [entryName.trim(), item]))
          } else result[key] = value
        }
        return result
      }
      function readJson() {
        const draft = mcpDraft(json)
        if (row && draft.name && row.name !== draft.name) throw new Error('编辑时请保留原服务器名称。')
        return { ...draft, name: row?.name ?? draft.name }
      }
      function changeMode(next) {
        if (mode === next) return
        try {
          if (next === 'json') {
            const config = { transport, ...formValues() }
            setJson(JSON.stringify(name.trim() ? { mcpServers: { [name.trim()]: config } } : { name: '', ...config }, null, 2))
          } else {
            const draft = readJson()
            setName(draft.name); setTransport(draft.transport)
            setValues(Object.fromEntries(mcpFields.filter(key => Object.hasOwn(draft.values, key)).map(key => {
              const value = draft.values[key]
              return [key, key === 'args' ? value.map(argument => [argument]) : ['env', 'headers'].includes(key) ? Object.entries(value) : value]
            })))
          }
          dismiss(); setModeError(''); setMode(next)
        } catch (error) { setModeError(error.message) }
      }
      async function save() {
        const draft = mode === 'json' ? readJson() : { name: name.trim(), transport, values: formValues() }
        await request('mcp', { action: row ? 'edit' : 'create', revision, name: draft.name, transport: draft.transport, ...draft.values })
        saved(row ? '服务器配置已更新' : '服务器已添加（默认停用，可先测试连接再启用）')
      }
      const modeNav = h('nav', { className: 'dpt-nav', 'aria-label': 'MCP 录入方式' },
        button('表单录入', () => changeMode('form'), { 'aria-pressed': mode === 'form', disabled: status.busy }),
        button('JSON 录入', () => changeMode('json'), { 'aria-pressed': mode === 'json', disabled: status.busy }))
      return h('div', { className: 'dpt-edit' },
        h('h3', null, row ? '编辑服务器' : '新增 MCP 服务器'), modeNav,
        h('form', { className: 'dpt-form', onSubmit: e => { e.preventDefault(); void run(save) } },
          mode === 'json' ? h(React.Fragment, null,
            field('MCP JSON', h('textarea', {
              rows: 10, value: json, spellCheck: false, dir: 'ltr', className: 'dpt-mono dpt-fixed-editor',
              onChange: e => { setJson(e.target.value); setModeError('') },
            })),
            muted(h(React.Fragment, null, '支持单个服务器对象或 ', code('mcpServers'), ' 中的单项。编辑时省略的字段沿用现有值。')))
            : h(React.Fragment, null,
              h('div', { className: 'dpt-form-row' },
                field('服务器名称', h('input', { value: name, onChange: e => setName(e.target.value), disabled: Boolean(row), required: true, dir: 'ltr', className: 'dpt-mono' })),
                field('传输方式', pick('传输方式', transport, value => { setTransport(value); setValues({}) }, [option('stdio', 'stdio'), option('streamable-http', 'streamable-http')]))),
              existing && muted('未填写的字段沿用现有值。要清空现有列表，可用 JSON 提交空数组或对象。'),
              switching && muted('切换传输方式会清空原传输配置。'),
              transport === 'stdio' ? h(React.Fragment, null,
                input('command', '可执行文件', 'node 或 node.exe'), input('cwd', '启动目录（绝对路径，可选）', ''),
                h(McpListFields, { fieldName: '参数', label: '进程参数', values: values.args, update: value => set('args', value) }),
                h(McpListFields, { fieldName: '环境变量', label: '环境变量 · DSH 凭据引用', values: values.env, pairs: true, credentialNames, update: value => set('env', value) }))
                : h(React.Fragment, null,
                  input('url', 'MCP 地址', 'https://example.com/mcp', 'url'),
                  h(McpListFields, { fieldName: '请求头', label: '请求头 · DSH 凭据引用', values: values.headers, pairs: true, bearerHint: true, credentialNames, update: value => set('headers', value) }))),
          feedback(modeError, true, () => setModeError('')), feedback(status.message, status.error, dismiss),
          h('div', { className: 'dpt-actions' },
            button('取消编辑', close, { disabled: status.busy }),
            primary('保存', undefined, { type: 'submit', icon: 'check', disabled: status.busy, 'aria-busy': status.busy }))))
    }

    function Confirm({ title, removed, preserved, label, close, confirm }) {
      const [status, run, dismiss] = useAction()
      return h(Modal, { title, close },
        h('div', { className: 'dpt-form' },
          h('div', { className: 'dpt-confirm-list' }, [['将移除', removed], ['将保留', preserved]].map(([heading, items]) =>
            h('section', { key: heading }, h('h3', null, heading), h('ul', null, items.map(item => h('li', { key: item }, item)))))),
          feedback(status.message, status.error, dismiss),
          h('div', { className: 'dpt-actions' }, button('取消', close, { autoFocus: true, disabled: status.busy }),
            button(label, () => run(confirm), { icon: 'trash', className: 'dpt-danger', disabled: status.busy, 'aria-busy': status.busy }))))
    }

    // Allow an initial read to finish across tab switches. Only the visible tab schedules further reads.
    function useListPolling(active, refresh, version = '') {
      const latest = useRef(refresh)
      const run = useRef(null)
      useLayoutEffect(() => { latest.current = refresh })
      useEffect(() => {
        const controller = new AbortController()
        let pending = false
        const read = async () => {
          if (pending) return
          pending = true
          try { await latest.current(controller.signal) } finally { pending = false }
        }
        run.current = read
        return () => { controller.abort(); run.current = null }
      }, [version])
      useEffect(() => {
        if (!active) return
        void run.current?.()
        const timer = setInterval(() => run.current?.(), 2500)
        return () => clearInterval(timer)
      }, [active, version])
    }

    function useMcpList(active, enabled, cache) {
      const [view, setView] = useState(() => enabled ? (cache?.get('mcp') ?? null) : null)
      const [error, setError] = useState('')
      const [reloading, setReloading] = useState(false)
      const generation = useRef(0)
      async function refresh(signal, manual = false) {
        if (!enabled) return
        const current = ++generation.current
        if (manual) setReloading(true)
        try {
          const next = await request('mcp', { action: 'list' }, signal)
          if (current === generation.current && !signal?.aborted) { cache?.set('mcp', next); setView(next); setError('') }
        } catch (error) {
          if (current === generation.current && !signal?.aborted) setError(error.message)
        } finally {
          if (current === generation.current) setReloading(false)
        }
      }
      useEffect(() => {
        if (!enabled) {
          generation.current++
          setView(null)
          setError('')
          setReloading(false)
          return
        }
        const cached = cache?.get('mcp')
        if (cached) setView(previous => previous ?? cached)
      }, [enabled])
      useListPolling(active && enabled, refresh, enabled)
      return { view, error, reloading, refresh: () => refresh(undefined, true) }
    }

    const credentialSources = { file: '凭据文件', env: '环境变量', 'project-env': '项目 .env', 'user-env': '用户 .env' }

    function CredentialRow({ row, disclosure, onUpdated, notify }) {
      const [editing, setEditing] = useState(false)
      const [value, setValue] = useState('')
      const [removal, setRemoval] = useState(false)
      const [status, run, dismiss] = useAction()

      async function copyRef() {
        const ref = `\${credential:${row.name}}`
        try {
          if (!await writeClipboard(ref)) throw new Error('clipboard unavailable')
          notify(`已复制 ${ref}`)
        } catch {
          notify('无法访问剪贴板，请手动复制凭据引用。', { error: true })
        }
      }

      const missing = !row.configured
      const detailParts = [
        row.source ? credentialSources[row.source] ?? row.source : '尚未配置值',
        row.referencedBy?.length > 0 ? `被 ${row.referencedBy.join('、')} 引用` : '',
      ].filter(Boolean)

      const quickActions = h(React.Fragment, null,
        iconButton(`复制 ${row.name} 引用`, 'copy', copyRef, {
          className: 'dpt-row-icon-btn', iconSize: 13, title: `复制 \${credential:${row.name}}`,
        }),
        row.writable && iconButton(`更新 ${row.name}`, 'square-pen', () => { setEditing(true); disclosure.open() }, {
          className: 'dpt-row-icon-btn', iconSize: 13, title: missing ? '设置凭据值' : '更新凭据值', disabled: status.busy,
        }))

      return h(DisclosureRow, {
        'data-credential-name': row.name,
        title: row.name,
        tag: row.masked || (missing ? '未设置' : undefined),
        detail: detailParts.join(' · '),
        badge: missing ? '缺失' : '已配置',
        tone: missing ? 'attention' : 'ready',
        quickActions,
        ...disclosure,
      },
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '引用模板', code(`\${credential:${row.name}}`)),
          row.source && h('span', null, '当前来源', h('strong', null, credentialSources[row.source] ?? row.source)),
          row.masked && h('span', null, '脱敏预览', code(row.masked))),
        h('div', { className: 'dpt-actions' },
          button('复制引用', copyRef, { icon: 'copy', iconSize: 13 }),
          row.writable && !editing && button(missing ? '设置值' : '更新值', () => setEditing(true), { icon: 'square-pen', disabled: status.busy }),
          row.source === 'file' && row.writable && button('移除', () => setRemoval(true), { icon: 'trash', className: 'dpt-danger', disabled: status.busy }))),
      row.referencedBy?.length > 0 && muted(`引用的 MCP 服务器：${row.referencedBy.join('、')}`),
      editing && h('form', {
        className: 'dpt-form dpt-drawer-split',
        onSubmit: e => {
          e.preventDefault()
          void run(async () => {
            await request('credentials', { action: 'set', name: row.name, value })
            setValue(''); setEditing(false)
            notify(`凭据 ${row.name} 已更新`)
            await onUpdated()
          })
        },
      },
      field('新凭据值（仅写入 DSH 凭据文件，不回显原文）', h('input', {
        type: 'password', autoComplete: 'new-password', required: true, autoFocus: true,
        dir: 'ltr', className: 'dpt-mono', value, onChange: e => setValue(e.target.value),
      })),
      h('div', { className: 'dpt-actions' },
        button('取消', () => { setEditing(false); setValue(''); dismiss() }, { disabled: status.busy }),
        primary('保存凭据', undefined, { type: 'submit', icon: 'check', disabled: status.busy, 'aria-busy': status.busy }))),
      feedback(status.error ? status.message : '', true, dismiss),
      removal && h(Confirm, {
        title: `移除凭据 ${row.name}`,
        label: '确认移除凭据',
        removed: [`DSH 托管凭据文件中的 ${row.name}`],
        preserved: ['进程环境变量与 .env 文件中的同名项（若存在将自动回退生效）', '引用该凭据的 MCP 配置条目'],
        close: () => setRemoval(false),
        confirm: async () => {
          const result = await request('credentials', { action: 'unset', name: row.name, confirm: row.name })
          setRemoval(false)
          notify(result.credential?.configured
            ? `已从凭据文件移除 ${row.name}（当前由${credentialSources[result.credential.source] ?? result.credential.source}继续提供）`
            : `已移除凭据 ${row.name}`)
          await onUpdated()
        },
      }))
    }

    function CredentialsPanel({ rows, error, onRefresh, onUpdated, notify }) {
      const [name, setName] = useState('')
      const [value, setValue] = useState('')
      const [lookupResult, setLookupResult] = useState(null)
      const [status, run, dismiss] = useAction()
      const disclosure = useDisclosure()
      const items = rows ?? []
      const missingCount = items.filter(item => !item.configured).length

      async function saveNew() {
        const cleanName = name.trim()
        await request('credentials', { action: 'set', name: cleanName, value })
        setName(''); setValue(''); setLookupResult(null)
        notify(`凭据 ${cleanName} 已保存`)
        await onUpdated()
      }

      async function checkName() {
        const cleanName = name.trim()
        if (!cleanName) return
        await run(async () => {
          const result = await request('credentials', { action: 'describe', name: cleanName })
          setLookupResult(result.credential)
        })
      }

      return h(PanelSection, {
        title: 'DSH 凭据',
        summary: rows ? `${items.length} 项${missingCount > 0 ? ` · ${missingCount} 项缺失` : ''} · 仅写不读` : undefined,
      },
      h('div', { className: 'dpt-card dpt-empty dpt-edit' },
        h('form', { className: 'dpt-form', onSubmit: e => { e.preventDefault(); void run(saveNew) } },
          h('div', { className: 'dpt-form-row' },
            field('凭据名称（环境变量标识符）', h('input', {
              value: name, required: true, dir: 'ltr', className: 'dpt-mono', spellCheck: false, autoComplete: 'off',
              placeholder: '例如 MCP_GITHUB_TOKEN',
              onChange: e => { setName(e.target.value); setLookupResult(null) },
            })),
            field('凭据值（不回显原文）', h('input', {
              type: 'password', autoComplete: 'new-password', required: true, dir: 'ltr', className: 'dpt-mono',
              placeholder: '输入密钥或令牌', value, onChange: e => setValue(e.target.value),
            }))),
          h('div', { className: 'dpt-actions' },
            button('查询环境变量状态', checkName, { icon: 'eye', disabled: status.busy || !name.trim() }),
            primary('保存凭据', undefined, { type: 'submit', icon: 'check', disabled: status.busy, 'aria-busy': status.busy }))),
        lookupResult && muted(lookupResult.configured
          ? `${lookupResult.name} 已配置（来源：${credentialSources[lookupResult.source] ?? lookupResult.source}${lookupResult.masked ? ` · ${lookupResult.masked}` : ''}）`
          : `${lookupResult.name} 尚未配置，可直接填写上方凭据值保存。`),
        feedback(error, true, onRefresh),
        feedback(status.error ? status.message : '', true, dismiss)),
      items.length > 0
        ? h('ul', { className: 'dpt-card' }, items.map(row => h(CredentialRow, {
          key: row.name, row, notify, onUpdated,
          disclosure: disclosure(row.name, !row.configured),
        })))
        : rows ? empty('尚未在 DSH 凭据文件中保存凭据，也没有待配置的 MCP 凭据引用。')
          : error ? empty('凭据列表暂不可用。') : skeleton('正在读取凭据状态…', 3))
    }

    function McpRow({ row, revision, credentialNames, refresh, removed, disclosure, onProbed, notify }) {
      const [editing, setEditing] = useState(null)
      const [removal, setRemoval] = useState(null)
      const [probedTools, setProbedTools] = useState(null)
      const [toolQuery, setToolQuery] = useState('')
      const [showAllTools, setShowAllTools] = useState(false)
      const [timeline, setTimeline] = useState([])
      const expandedRef = useRef(disclosure.expanded)
      expandedRef.current = disclosure.expanded
      const [optimisticEnabled, setOptimisticEnabled] = useState(null)
      const [status, run, dismiss] = useAction()
      useEffect(() => { setOptimisticEnabled(null) }, [row.enabled, row.status])
      useEffect(() => {
        if (!disclosure.expanded) { setTimeline([]); return }
        const diagnostics = row.diagnostics ?? { state: row.status }
        const key = JSON.stringify({ status: row.status, diagnostics })
        setTimeline(previous => previous.findLast(entry => entry.kind === 'status')?.key === key
          ? previous
          : [...previous, { key, kind: 'status', at: Date.now(), status: row.status, diagnostics }].slice(-32))
      }, [disclosure.expanded, row.status, row.diagnostics])
      const effectiveEnabled = optimisticEnabled ?? row.enabled
      const issue = row.enabled && mcpIssues[row.status]
      const tone = issue ? 'attention' : row.status === 'connected' ? 'ready' : effectiveEnabled ? 'info' : 'idle'

      function addTimeline(event, opening = false) {
        if (!expandedRef.current && !opening) return
        setTimeline(previous => [...previous, { ...event, at: Date.now() }].slice(-32))
      }

      function operation(action, success, expandOnDone = false) {
        if (action === 'enable' || action === 'disable') setOptimisticEnabled(action === 'enable')
        return run(async () => {
          try {
            const result = await request('mcp', { action, name: row.name, revision })
            await refresh()
            if (action === 'probe') {
              const opening = expandOnDone && (!result.ok || !result.closed || result.toolNames?.length > 0)
              if (opening) disclosure.open()
              addTimeline({ kind: 'probe', outcome: result.ok && result.closed ? '通过' : '失败', stage: result.stage, durationMs: result.durationMs, cleanupFailed: Boolean(result.cleanup?.failed || !result.closed) }, opening)
              if (!result.closed) throw new Error(`${row.name} 的探测进程未确认清理。`)
              if (!result.ok) throw new Error(`${row.name} ${result.stage === 'list' ? '工具列表读取失败' : '连接测试失败'}。`)
              const names = result.toolNames ?? []
              setProbedTools({ names, truncated: Boolean(result.truncated) })
              setToolQuery('')
              setShowAllTools(false)
              onProbed?.(row.name, names)
              const msg = `${row.name} 测试通过 · ${result.toolCount}${result.truncated ? '+' : ''} 个工具 · ${result.durationMs} ms`
              notify(msg)
              return msg
            }
            if (success) notify(`${row.name} ${success}`)
            return `${row.name} ${success}`
          } catch (err) {
            setOptimisticEnabled(null)
            if (action === 'probe' && expandOnDone && !expandedRef.current) {
              disclosure.open()
              notify(err.message, { error: true })
            }
            throw err
          }
        })
      }

      const allTools = probedTools?.names ?? []
      const filteredTools = toolQuery.trim() ? allTools.filter(tool => matches(toolQuery, tool)) : allTools
      const visibleTools = showAllTools ? filteredTools : filteredTools.slice(0, 24)
      const diagnostics = row.diagnostics ?? { state: row.status }
      const authText = diagnostics.authorization?.phase
        ? mcpAuthPhases[diagnostics.authorization.phase] ?? diagnostics.authorization.phase
        : diagnostics.authReason ? mcpAuthReasons[diagnostics.authReason] ?? diagnostics.authReason : ''
      const timelineRows = [...timeline].reverse()
      const diagnosticFacts = [
        Number.isInteger(diagnostics.attempt) && ['当前尝试', diagnostics.maxAttempts ? `${diagnostics.attempt} / ${diagnostics.maxAttempts}` : diagnostics.attempt],
        Number.isFinite(diagnostics.nextRetryAtMs) && ['下次重试', formatShortTime(diagnostics.nextRetryAtMs)],
        authText && ['授权状态', authText],
        diagnostics.cleanupFailed && ['清理结果', '失败'],
        diagnostics.failureReason && ['失败原因', mcpFailureReasons[diagnostics.failureReason] ?? '未知原因'],
      ].filter(Boolean)

      const quickActions = row.testable && iconButton(
        `测试 ${row.name}`, 'play', () => operation('probe', '', true),
        { className: 'dpt-row-icon-btn', iconSize: 13, title: '测试连接', disabled: status.busy },
      )
      const alwaysActions = row.editable && h(Switch, {
        checked: effectiveEnabled,
        disabled: status.busy,
        label: `${effectiveEnabled ? '停用' : '启用'} ${row.name}`,
        onChange: next => operation(next ? 'enable' : 'disable', next ? '已启用' : '已停用'),
      })

      return h(DisclosureRow, {
        title: row.name, tag: row.transport,
        detail: [
          mcpSources[row.source],
          row.transport === 'stdio' ? '本地进程' : row.transport === 'streamable-http' ? 'HTTP 服务' : '传输未公开',
          Number.isInteger(row.toolCount) ? `${row.toolCount} 个工具` : '',
        ].filter(Boolean).join(' · '),
        badge: mcpStates[row.status] ?? '状态未知', tone,
        quickActions, alwaysActions, ...disclosure,
      },
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '来源', h('strong', null, mcpSources[row.source])),
          h('span', null, '传输', row.transport ? code(row.transport) : h('strong', null, '未公开')),
          h('span', null, '配置', h('strong', null, row.enabled ? '启用' : '停用')),
          Number.isInteger(row.toolCount) && h('span', null, '工具', h('strong', null, row.toolCount))),
        h('div', { className: 'dpt-actions' },
          row.testable && button('测试连接', () => operation('probe'), { icon: 'play', disabled: status.busy, 'aria-busy': status.busy }),
          row.reconnectable && button('重连', () => operation('restart', '已请求重连'), { icon: 'rotate-cw', disabled: status.busy }),
          row.editable && button(row.enabled ? '停用' : '启用', () => operation(row.enabled ? 'disable' : 'enable', row.enabled ? '已停用' : '已启用'), { disabled: status.busy }),
          row.editable && !editing && button('编辑', () => setEditing({ revision }), { icon: 'square-pen', disabled: status.busy }),
          row.editable && button('移除', () => setRemoval({ revision }), { icon: 'trash', className: 'dpt-danger', disabled: status.busy }))),
      diagnosticFacts.length > 0 && h('div', { className: 'dpt-drawer-split dpt-data-section' },
         h('h4', { className: 'dpt-label' }, '连接诊断'),
         h(DataFacts, { items: diagnosticFacts })),
      h('details', { className: 'dpt-mcp-history' },
        h('summary', { className: 'dpt-mcp-history-summary' },
          h('span', null, '诊断历史'),
          h('span', { className: 'dpt-summary' }, `${timeline.length} 条记录`)),
        muted('仅保留服务器详情展开期间观察到的状态和连接测试。'),
        h('ol', { className: 'dpt-mcp-history-list', 'aria-label': 'MCP 诊断时间线' },
          timelineRows.length > 0
            ? timelineRows.map((entry, index) => {
              const detail = entry.kind === 'probe'
                ? `${entry.outcome} · ${mcpProbeStages[entry.stage] ?? '未知阶段'}${Number.isFinite(entry.durationMs) ? ` · ${entry.durationMs} ms` : ''}${entry.cleanupFailed ? ' · 清理失败' : ''}`
                : `${mcpStates[entry.status] ?? '未知状态'}${Number.isInteger(entry.diagnostics?.attempt) ? ` · 尝试 ${entry.diagnostics.attempt}` : ''}`
              return h('li', { key: `${entry.at}-${index}`, className: 'dpt-mcp-history-row' },
                h('time', { className: 'dpt-mcp-history-time', dateTime: new Date(entry.at).toISOString() }, formatShortTime(entry.at)),
                h('span', { className: 'dpt-mcp-history-detail' }, detail))
            })
            : h('li', { className: 'dpt-mcp-history-empty' }, '暂无诊断记录。'))),
       allTools.length > 0 && h('div', { className: 'dpt-edit' },
        h('div', { className: 'dpt-drawer-bar' },
          h('span', { className: 'dpt-label' }, `探测工具（${filteredTools.length}${filteredTools.length !== allTools.length ? ` / ${allTools.length}` : ''}${probedTools.truncated ? '+' : ''}）`),
          allTools.length > 12 && h('div', { className: 'dpt-actions' },
            h('input', {
              type: 'search', className: 'dpt-inline-filter',
              'aria-label': `筛选 ${row.name} 工具`, placeholder: '筛选工具名…',
              value: toolQuery, onChange: e => setToolQuery(e.target.value),
              onKeyDown: e => { if (e.key === 'Escape' && toolQuery) { e.preventDefault(); setToolQuery('') } },
            }),
            filteredTools.length > 24 && button(showAllTools ? '收起列表' : `展开全部 ${filteredTools.length} 个`, () => setShowAllTools(!showAllTools)))),
        filteredTools.length > 0
          ? h('div', { className: `dpt-tool-list${showAllTools && filteredTools.length > 24 ? ' dpt-scroll-box' : ''}`, 'aria-label': '探测到的工具' },
            visibleTools.map(tool => h('code', { key: tool, className: 'dpt-mono dpt-tool-chip', dir: 'ltr' }, tool)),
            (!showAllTools && filteredTools.length > 24)
              ? h('span', { className: 'dpt-muted' }, `…其余 ${filteredTools.length - 24} 个`)
              : (probedTools.truncated && !toolQuery.trim() && h('span', { className: 'dpt-muted' }, '…')))
          : muted('没有匹配的探测工具。')),
      issue && muted(issue),
      feedback(status.error ? status.message : '', true, dismiss),
      editing && h('div', { className: 'dpt-drawer-split' }, h(McpEditor, {
        row, ...editing, credentialNames, close: () => setEditing(null), saved: message => {
          dismiss(); notify(message); setEditing(null); void refresh()
        },
      })),
      removal && h(Confirm, {
        title: `移除 ${row.name}`, label: '移除服务器',
        removed: [`服务器「${row.name}」的用户配置`, '此服务器的连接与会话中的工具注册'],
        preserved: ['本机可执行文件及资源', 'DSH 凭据和其他 MCP 服务器配置'],
        close: () => setRemoval(null), confirm: async () => {
          await request('mcp', { action: 'remove', name: row.name, revision: removal.revision })
          setRemoval(null); removed(row.name); await refresh()
        },
      }))
    }

    function McpPanel({ host, toast, active, panelCache }) {
      const mcpAvailable = host.info?.mcp === true
      const credentialsAvailable = host.info?.credentials === true
      const { view, error, reloading, refresh } = useMcpList(active, mcpAvailable, panelCache)
      const [query, search] = useState('')
      const [sourceFilter, setSourceFilter] = useState('all')
      const [statusFilter, setStatusFilter] = useState('all')
      const [probedByServer, setProbedByServer] = useState({})
      const [editor, setEditor] = useState(null)
      const [credentialsOpen, setCredentialsOpen] = useState(false)
      const [credentials, setCredentials] = useState(null)
      const [credentialsError, setCredentialsError] = useState('')
      const disclosure = useDisclosure()
      const rows = mcpAvailable ? (view?.servers ?? []).filter(row => row.source !== 'retired') : []
      const mcpWritable = mcpAvailable && Boolean(view?.writable)
      const connectedCount = rows.filter(row => row.status === 'connected').length
      const issueCount = rows.filter(row => row.enabled && mcpIssues[row.status]).length
      const disabledCount = rows.filter(row => !row.enabled).length

      async function reloadCredentials(signal) {
        if (!credentialsAvailable) return
        try {
          const result = await request('credentials', { action: 'list' }, signal)
          if (!signal?.aborted) { setCredentials(result.credentials); setCredentialsError('') }
        } catch (err) {
          if (!signal?.aborted) setCredentialsError(err.message)
        }
      }

      useEffect(() => {
        if (!credentialsAvailable) return
        const abort = new AbortController()
        void reloadCredentials(abort.signal)
        return () => abort.abort()
      }, [host.info?.credentials, view?.revision])

      const credentialNames = (credentials ?? []).map(item => item.name)
      const missingCredentials = (credentials ?? []).filter(item => !item.configured).length

      const filtered = rows.filter(row => {
        if (sourceFilter !== 'all' && row.source !== sourceFilter) return false
        if (statusFilter === 'connected' && row.status !== 'connected') return false
        if (statusFilter === 'issue' && !(row.enabled && mcpIssues[row.status])) return false
        if (statusFilter === 'disabled' && row.enabled) return false
        return matches(query, row.name, row.transport ?? '', mcpSources[row.source], ...(probedByServer[row.name] ?? []))
      }).sort((a, b) => (mcpSourceOrder[a.source] ?? 9) - (mcpSourceOrder[b.source] ?? 9))

      const hasActiveFilter = Boolean(query.trim()) || sourceFilter !== 'all' || statusFilter !== 'all'
      const resetFilters = () => { search(''); setSourceFilter('all'); setStatusFilter('all') }
      const scroller = useInfiniteScroll(filtered.length, `${query}\n${sourceFilter}\n${statusFilter}`, 50)
      const visibleRows = filtered.slice(0, scroller.limit)
      const openKeys = visibleRows.filter(row => disclosure.isOpen(row.name, Boolean(row.enabled && mcpIssues[row.status]))).map(row => row.name)

      if (!host.info) {
        if (host.loading) return skeleton('正在检查 MCP 与凭据服务…', 4)
        return h('div', { className: 'dpt-message' },
          h('div', { className: 'dpt-message-text', role: 'alert' }, host.error || '无法读取 MCP 与凭据服务状态。'),
          button('重新检查服务', host.check, { icon: 'refresh-cw' }))
      }
      if (!mcpAvailable && !credentialsAvailable) return empty('当前 DSH 配置未加载 MCP 与凭据服务。')

      return h('div', { className: 'dpt-panel' },
        error && feedback(`MCP 服务器列表读取失败：${error}`, true),
        rows.length > 0 && !mcpWritable && muted('MCP 配置为只读。'),
        h('div', { className: 'dpt-toolbar' },
          mcpAvailable && h(Segmented, {
            label: 'MCP 状态筛选', value: statusFilter, onChange: setStatusFilter,
            items: [
              { value: 'all', label: '全部', count: view ? rows.length : null },
              { value: 'connected', label: '已连接', count: view ? connectedCount : null },
              { value: 'issue', label: '异常', count: view ? issueCount : null, alert: issueCount > 0 },
              { value: 'disabled', label: '已停用', count: view ? disabledCount : null },
            ],
          }),
          h('div', { className: 'dpt-toolbar-right' },
            rows.length > 0 && filterInput('搜索 MCP 服务器', query, search),
            rows.length > 0 && pick('MCP 来源筛选', sourceFilter, setSourceFilter, [
              option('all', '全部来源'),
              option('user', '用户配置'),
              option('inherited', '继承配置'),
              option('plugin', '插件注册'),
            ]),
            hasActiveFilter && filtered.length > 0 && button('重置筛选', resetFilters, { icon: 'x', iconSize: 13 }),
            openKeys.length >= 2 && button('收起全部', () => disclosure.collapseAll(openKeys), { icon: 'chevrons-down-up', iconSize: 13 }),
            mcpAvailable && iconButton('刷新 MCP', 'refresh-cw', () => { void refresh(); void reloadCredentials() }, { iconClass: reloading ? 'dpt-spin' : '', disabled: reloading, 'aria-busy': reloading }),
            credentialsAvailable && button(missingCredentials > 0 ? `凭据管理 (${missingCredentials})` : '凭据管理', () => setCredentialsOpen(!credentialsOpen), { icon: 'key-round', 'aria-expanded': credentialsOpen }),
            mcpWritable && primary('新增服务器', () => setEditor({ revision: view.revision }), { icon: 'plus', disabled: Boolean(editor) }))),
        credentialsAvailable && credentialsOpen && h(CredentialsPanel, {
          rows: credentials, error: credentialsError, notify: toast.show,
          onRefresh: () => void reloadCredentials(),
          onUpdated: async () => { await Promise.all([reloadCredentials(), refresh()]) },
        }),
        mcpWritable && editor && h('div', { className: 'dpt-card dpt-empty' }, h(McpEditor, {
          ...editor, credentialNames, close: () => setEditor(null), saved: message => {
            toast.show(message); setEditor(null); void refresh(); void reloadCredentials()
          },
        })),
        filtered.length ? h('ul', { className: 'dpt-card' }, (() => {
          const groups = Object.entries(mcpSources).map(([source, title]) => [source, title, visibleRows.filter(row => row.source === source)]).filter(([, , items]) => items.length > 0)
          return groups.map(([source, title, group]) => h(React.Fragment, { key: source },
            groups.length > 1 && h('li', { className: 'dpt-subhead' }, title),
            group.map(row => h(McpRow, {
              key: row.name, row, revision: view.revision, credentialNames, refresh, notify: toast.show,
              disclosure: disclosure(row.name, Boolean(row.enabled && mcpIssues[row.status])),
              onProbed: (serverName, names) => setProbedByServer(previous => ({ ...previous, [serverName]: names })),
              removed: name => { toast.show(`已移除服务器 · ${name}`); void reloadCredentials() },
            }))))
        })(), scroller.sentinel)
          : !view && !error && mcpAvailable ? skeleton('正在读取 MCP 服务器…', 5)
            : empty(rows.length
              ? '没有符合条件的 MCP 服务器。'
              : !mcpAvailable ? 'MCP 服务不可用。可从「凭据管理」查看或更新 DSH 凭据。'
                : error ? 'MCP 服务器列表读取失败。请点击「刷新 MCP」重试。'
                  : mcpWritable ? '暂无 MCP 服务器，点击右上角「新增服务器」添加。' : '暂无 MCP 服务器。当前配置为只读，无法新增服务器。',
              rows.length && hasActiveFilter ? resetFilters : undefined))
    }

    const skillSources = { 'project-dsh': '项目 · DSH', 'project-agents': '项目 · Agents', 'user-dsh': '个人 · DSH', 'user-agents': '个人 · Agents', bundled: '内置', runtime: '插件', custom: '自定义目录' }
    const skillSourceOrder = { 'project-dsh': 1, 'project-agents': 2, 'user-dsh': 3, 'user-agents': 4, custom: 5, runtime: 6, bundled: 7 }

    function skillCatalogLabel(catalogScope, session) {
      if (catalogScope?.kind === 'session') {
        const title = session?.title || session?.displayTitle || catalogScope.sessionId || '当前会话'
        return `Skill 目录作用域：继承当前会话「${title}」`
      }
      if (catalogScope?.kind === 'default' && catalogScope.fallback) {
        return 'Skill 目录作用域：默认组合（当前会话不可用，已回退）'
      }
      if (catalogScope?.kind === 'default') return 'Skill 目录作用域：默认组合'
      return 'Skill 目录作用域：全局'
    }

    function SkillPreview({ preview, initialEditing = false, close, update }) {
      const [editing, setEditing] = useState(initialEditing)
      const [showAllFiles, setShowAllFiles] = useState(false)
      const [description, setDescription] = useState(preview.description)
      const [body, setBody] = useState(preview.body)
      const [modelInvocable, model] = useState(preview.modelInvocable)
      const [userInvocable, user] = useState(preview.userInvocable)
      const [status, run, dismiss] = useAction()
      const files = preview.files ?? []
      const visibleFiles = showAllFiles ? files : files.slice(0, 8)
      return h('div', { className: 'dpt-edit' }, editing
        ? h('form', { className: 'dpt-form', onSubmit: e => { e.preventDefault(); void run(() => update({ description, body, modelInvocable, userInvocable })) } },
          field('描述', h('input', { required: true, value: description, onChange: e => setDescription(e.target.value) })),
          field('正文', h('textarea', { rows: 11, className: 'dpt-mono dpt-fixed-editor', value: body, onChange: e => setBody(e.target.value) })),
          h('div', { className: 'dpt-actions' },
            h('label', { className: 'dpt-check' }, h('input', { type: 'checkbox', checked: modelInvocable, onChange: e => model(e.target.checked) }), '允许模型调用'),
            h('label', { className: 'dpt-check' }, h('input', { type: 'checkbox', checked: userInvocable, onChange: e => user(e.target.checked) }), '允许用户手动调用')),
          feedback(status.message, status.error, dismiss),
          h('div', { className: 'dpt-actions' }, primary('保存 Skill', undefined, { type: 'submit', icon: 'check', disabled: status.busy, 'aria-busy': status.busy }),
            button('取消编辑', () => {
              setDescription(preview.description); setBody(preview.body); model(preview.modelInvocable); user(preview.userInvocable)
              dismiss()
              if (initialEditing) close()
              else setEditing(false)
            }, { disabled: status.busy })))
        : h(React.Fragment, null,
          h('div', { className: 'dpt-drawer-bar' },
            muted(h(React.Fragment, null, preview.raw ? code('SKILL.md') : 'DSH 提供的 Skill 正文',
              preview.bytes ? ` · ${formatBytes(preview.bytes)}` : '')),
            h('div', { className: 'dpt-actions' },
              preview.editable && button('编辑内容与权限', () => setEditing(true), { icon: 'square-pen' }),
              button('关闭预览', close, { icon: 'x', iconSize: 13 }))),
          preview.meta?.length > 0 && h('div', { className: 'dpt-drawer-facts' },
            preview.meta.map(entry => h('span', { key: entry.key }, entry.key, code(entry.value)))),
          h('pre', { className: 'dpt-mono', dir: 'ltr' }, preview.markdown),
          files.length > 0 && h('div', { className: 'dpt-edit' },
            h('div', { className: 'dpt-drawer-bar' },
              h('span', { className: 'dpt-label' }, `随附文件（${files.length}）`),
              files.length > 8 && button(showAllFiles ? '收起文件列表' : `展开全部 ${files.length} 个文件`, () => setShowAllFiles(!showAllFiles))),
            h('ul', { className: `dpt-file-list${showAllFiles && files.length > 8 ? ' dpt-scroll-box' : ''}` }, visibleFiles.map(file =>
              h('li', { key: file.path }, code(file.path), h('span', null, formatBytes(file.size))))))))
    }

    function SkillImport({ workspace, navigation, close, save }) {
      const [directory, setDirectory] = useState('')
      const [destination, setDestination] = useState(workspace ? 'project' : 'personal')
      const [status, run, dismiss] = useAction()
      return h('div', { className: 'dpt-edit' }, h('h3', null, '导入本地 Skill'),
        h('form', { className: 'dpt-form', onSubmit: e => { e.preventDefault(); void run(() => save({ directory: directory.trim(), destination })) } },
          field('来源目录（包含 SKILL.md）', h('input', { required: true, autoFocus: true, value: directory, onChange: e => setDirectory(e.target.value), dir: 'ltr', className: 'dpt-mono' })),
          h('div', { className: 'dpt-actions' },
            button('选择本地目录', () => run(async () => { const dir = await navigation.pickDirectory(); if (dir) setDirectory(dir) }), { icon: 'folder', disabled: status.busy })),
          field('导入位置', pick('导入位置', destination, setDestination, [workspace && option('project', '当前项目'), option('personal', '个人 DSH')].filter(Boolean))),
          feedback(status.message, status.error, dismiss),
          h('div', { className: 'dpt-actions' }, button('取消', close, { disabled: status.busy }),
            primary('导入', undefined, { type: 'submit', icon: 'folder-plus', disabled: status.busy, 'aria-busy': status.busy }))))
    }

    function skillTextDiff(local, upstream) {
      const before = local.split('\n')
      const after = upstream.split('\n')
      const columns = after.length + 1
      if (before.length + after.length > 2000 || (before.length + 1) * columns > 250_000) return null
      const lengths = new Uint16Array((before.length + 1) * columns)
      for (let i = before.length - 1; i >= 0; i--) {
        for (let j = after.length - 1; j >= 0; j--) {
          const offset = i * columns + j
          lengths[offset] = before[i] === after[j] ? lengths[offset + columns + 1] + 1
            : Math.max(lengths[offset + columns], lengths[offset + 1])
        }
      }
      const lines = []
      let i = 0
      let j = 0
      while (i < before.length || j < after.length) {
        if (i < before.length && j < after.length && before[i] === after[j]) {
          lines.push({ prefix: ' ', text: before[i++] })
          j++
        } else if (i < before.length && (j === after.length || lengths[(i + 1) * columns + j] >= lengths[i * columns + j + 1])) {
          lines.push({ prefix: '-', text: before[i++] })
        } else {
          lines.push({ prefix: '+', text: after[j++] })
        }
      }
      return lines
    }

    function SkillComparison({ t, name, scope, candidate, close }) {
      const [result, setResult] = useState(null)
      const [error, setError] = useState('')
      useEffect(() => {
        const controller = new AbortController()
        request('skills', { ...scope, ...candidate, action: 'repository-update-preview', name }, controller.signal).then(
          value => { if (!controller.signal.aborted) setResult(value) },
          failure => { if (!controller.signal.aborted) setError(failure.message) },
        )
        return () => controller.abort()
      }, [])
      const markdown = result?.markdown
      const lines = React.useMemo(() => markdown?.local != null && markdown.upstream != null && markdown.local !== markdown.upstream
        ? skillTextDiff(markdown.local, markdown.upstream) : null, [markdown])
      const changeLabels = { added: t('skillAdded'), modified: t('skillModified'), removed: t('skillRemoved') }
      const files = changes => changes.length ? h('ul', { className: 'dpt-file-list dpt-scroll-box dpt-skill-diff-files' }, changes.map(change =>
        h('li', { key: change.path }, code(change.path), h('span', null, changeLabels[change.kind])))) : muted(t('skillNoFileChanges'))
      return h(Modal, { title: t('skillDiffTitle', { name }), close, closeLabel: t('close'), review: true },
        h('div', { className: 'dpt-edit' },
          error ? h('div', { role: 'alert' }, error) : !result ? h('div', { role: 'status' }, muted(t('skillDiffLoading'))) : h(React.Fragment, null,
            result.repository.provenance === 'unknown' ? muted(t('skillUnknownProvenance')) : h('div', { className: 'dpt-drawer-facts' },
              h('span', null, t('skillLocal'), code(result.repository.installedCommit?.slice(0, 12))),
              h('span', null, t('skillUpstream'), code(result.repository.upstreamCommit?.slice(0, 12)))),
            h('strong', null, t('skillCompareFiles')),
            files(result.changes),
            result.changesTruncated?.changes && muted(t('skillFilesTruncated')),
            [[t('skillLocalChanges'), result.localChanges, result.changesTruncated?.localChanges], [t('skillUpstreamChanges'), result.upstreamChanges, result.changesTruncated?.upstreamChanges]]
              .map(([label, changes, truncated]) => changes?.length > 0 && h('details', { key: label },
                h('summary', null, `${label} (${changes.length})`), files(changes), truncated && muted(t('skillFilesTruncated')))),
            markdown?.truncated && muted(t('skillDiffTruncated')),
            (markdown?.local == null || markdown.upstream == null) && muted(t('skillDiffUnavailable')),
            lines ? h('pre', { className: 'dpt-mono dpt-skill-diff', dir: 'ltr', 'aria-label': 'SKILL.md' }, lines.map(({ prefix, text }, index) =>
              h('span', { key: index, 'data-diff': prefix }, `${prefix} ${text}\n`)))
              : markdown?.local != null && markdown.upstream != null && markdown.local !== markdown.upstream && h('div', { className: 'dpt-skill-diff-sides' },
                [[t('skillLocal'), markdown.local], [t('skillUpstream'), markdown.upstream]].map(([label, text]) =>
                  h('section', { key: label }, h('strong', null, `SKILL.md · ${label}`), h('pre', { className: 'dpt-mono', dir: 'ltr' }, text)))))))
    }

    function SkillRow({ row, scope, disclosure, refresh, removed, notify, t }) {
      const [preview, setPreview] = useState(null)
      const [comparing, setComparing] = useState(false)
      const updateAvailable = row.repository?.status === 'update-available'
      const [startInEdit, setStartInEdit] = useState(false)
      const [removal, setRemoval] = useState(false)
      const [optimisticPerm, setOptimisticPerm] = useState(null)
      const [status, run, dismiss] = useAction()
      useEffect(() => { setOptimisticPerm(null) }, [row.modelInvocable, row.userInvocable])
      const modelChecked = optimisticPerm ? optimisticPerm.model : row.modelInvocable
      const userChecked = optimisticPerm ? optimisticPerm.user : row.userInvocable

      async function load() {
        return request('skills', { ...scope, action: 'preview', name: row.name })
      }

      async function openMode(editMode) {
        await run(async () => {
          const current = await load()
          setStartInEdit(editMode)
          setPreview(current)
          disclosure.open()
        })
      }

      async function quickTogglePermission(nextModel, nextUser) {
        setOptimisticPerm({ model: nextModel, user: nextUser })
        await run(async () => {
          try {
            const current = await load()
            await request('skills', {
              ...scope, action: 'edit', name: row.name, revision: current.revision,
              description: current.description, body: current.body,
              modelInvocable: nextModel, userInvocable: nextUser,
            })
            if (preview) setPreview(await load())
            notify(`${row.name} 调用权限已更新`)
            await refresh()
          } catch (err) {
            setOptimisticPerm(null)
            throw err
          }
        })
      }

      const chips = h(React.Fragment, null,
        updateAvailable && pill(t('skillUpdate'), 'info'),
        !modelChecked && pill('模型停用', 'attention'),
        !userChecked && pill('手动停用'))

      const quickActions = h(React.Fragment, null,
        iconButton(`快速预览 ${row.name}`, 'eye', () => openMode(false), { className: 'dpt-row-icon-btn', iconSize: 13, title: '预览 SKILL.md', disabled: status.busy }),
        row.editable && iconButton(`快速编辑 ${row.name}`, 'square-pen', () => openMode(true), { className: 'dpt-row-icon-btn', iconSize: 13, title: '编辑内容与权限', disabled: status.busy }))

      return h(DisclosureRow, {
        title: row.name, chips, detail: row.description,
        badge: row.editable ? '可编辑' : '只读', tone: row.editable ? 'ready' : 'idle',
        quickActions, ...disclosure,
      },
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '来源', h('strong', null, skillSources[row.source] ?? `插件 · ${row.source}`)),
          row.editable
            ? h(React.Fragment, null,
              h('label', { className: 'dpt-check' },
                h('input', {
                  type: 'checkbox', checked: modelChecked, disabled: status.busy,
                  onChange: e => quickTogglePermission(e.target.checked, userChecked),
                }), '模型调用'),
              h('label', { className: 'dpt-check' },
                h('input', {
                  type: 'checkbox', checked: userChecked, disabled: status.busy,
                  onChange: e => quickTogglePermission(modelChecked, e.target.checked),
                }), '手动调用'))
            : h('span', null, '权限', h('strong', null, `模型${row.modelInvocable ? '可调用' : '停用'} · 手动${row.userInvocable ? '可调用' : '停用'}`))),
        h('div', { className: 'dpt-actions' },
          !preview && button('预览', () => openMode(false), { icon: 'eye', disabled: status.busy, 'aria-label': `预览 ${row.name}` }),
          !preview && row.editable && button('编辑', () => openMode(true), { icon: 'square-pen', disabled: status.busy }),
          updateAvailable && button(t('skillDiff'), () => setComparing(true), { icon: 'git-branch', disabled: status.busy }),
          row.editable && button('移除', () => run(async () => {
            const current = await load()
            setStartInEdit(false); setPreview(current); setRemoval(true)
          }), { icon: 'trash', className: 'dpt-danger', disabled: status.busy }))),
      feedback(status.error ? status.message : '', true, dismiss),
      preview && h('div', { className: 'dpt-drawer-split' }, h(SkillPreview, {
        key: `${preview.revision ?? preview.name}:${startInEdit}`, preview, initialEditing: startInEdit,
        close: () => { setPreview(null); setStartInEdit(false) },
        update: async fields => {
          await request('skills', { ...scope, action: 'edit', ...fields, name: row.name, revision: preview.revision })
          setPreview(null); setStartInEdit(false); notify('Skill 已更新'); await refresh()
        },
      })),
      comparing && h(SkillComparison, { t, name: row.name, scope, close: () => setComparing(false) }),
      preview && removal && h(Confirm, {
        title: `移除 ${row.name}`, label: '移除 Skill',
        removed: [`DSH 扫描目录中的 ${row.name}`],
        preserved: ['恢复目录中的 SKILL.md 和随附文件', '导入来源中的原始文件以及其他 Skill'],
        close: () => setRemoval(false), confirm: async () => {
          const result = await request('skills', { ...scope, action: 'remove', name: row.name, revision: preview.revision, confirm: row.name })
          setRemoval(false); removed(result.recovery); await refresh()
        },
      }))
    }

    function RepositorySkill({ repository, skill, scope, destination, installed, catalogReady, onInstall, t }) {
      const [preview, setPreview] = useState('')
      const [comparing, setComparing] = useState(false)
      const [status, run, dismiss] = useAction()
      const selection = { ...scope, repositoryId: repository.id, commit: repository.commit, skillId: skill.id }
      return h('li', { className: 'dpt-repo-skill' },
        h('div', { className: 'dpt-drawer-bar' },
          h('div', { className: 'dpt-row-title' }, h('strong', { className: 'dpt-ellipsis' }, skill.name),
            installed && pill('已安装')),
          h('div', { className: 'dpt-actions' },
            button(preview ? '关闭预览' : '预览 Skill', () => preview ? setPreview('') : run(async () => {
              const result = await request('skills', { ...selection, action: 'repository-preview' })
              setPreview(result.markdown)
            }), { icon: preview ? 'x' : 'eye', disabled: status.busy, 'aria-label': preview ? '关闭预览' : `预览 Skill ${skill.name}` }),
            installed && button(t('skillCompare'), () => setComparing(true), { icon: 'git-branch', disabled: status.busy }),
            button('安装', () => run(async () => {
              const result = await request('skills', { ...selection, action: 'repository-install', destination })
              await onInstall(result.name)
            }), { icon: 'download', disabled: !catalogReady || Boolean(installed) || status.busy, 'aria-busy': status.busy, 'aria-label': `安装 ${skill.name}` }))),
        muted(skill.description),
        preview && h('pre', { className: 'dpt-mono', dir: 'ltr' }, preview),
        feedback(status.error ? status.message : '', true, dismiss),
        comparing && h(SkillComparison, { t, name: skill.name, scope, candidate: selection, close: () => setComparing(false) }))
    }

    function RepositoryRow({ repository, scope, destination, installed, disclosure, query, installFilter = 'all', update, remove, onInstall, notify, t }) {
      const [removal, setRemoval] = useState(false)
      const [status, run, dismiss] = useAction()
      const skills = repository.skills.filter(skill => {
        const isInstalled = installed?.has(skill.name)
        if (installFilter === 'available' && isInstalled) return false
        if (installFilter === 'installed' && !isInstalled) return false
        return matches(query, skill.name, skill.description)
      })
      const hasRepoFilter = Boolean(query.trim()) || installFilter !== 'all'
      const scroller = useInfiniteScroll(skills.length, `${query}\n${installFilter}`, 35)
      const visibleSkills = skills.slice(0, scroller.limit)
      return h(DisclosureRow, {
        title: repository.name,
        detail: hasRepoFilter
          ? `匹配 ${skills.length} / ${repository.skills.length} 个 Skill`
          : `${repository.skills.length} 个 Skill`,
        badge: '已同步', tone: 'ready', ...disclosure,
      },
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '来源', h('a', { href: repository.url, target: '_blank', rel: 'noreferrer' }, 'GitHub ↗')),
          h('span', null, '同步时间', h('strong', null, formatTimestampDetails(repository.checkedAt)))),
        h('div', { className: 'dpt-actions' },
          button('刷新仓库', () => run(async () => {
            const result = await request('skills', { action: 'repository-refresh', repositoryId: repository.id })
            await update(result.repository)
            notify('仓库已同步更新')
          }), { icon: 'refresh-cw', disabled: status.busy, 'aria-busy': status.busy }),
          button('移除仓库', () => setRemoval(true), { icon: 'trash', className: 'dpt-danger', disabled: status.busy }))),
      h(PathLine, { value: repository.commit, label: '提交哈希' }),
      feedback(status.error ? status.message : '', true, dismiss),
      skills.length ? h('ul', { className: `dpt-repo-skills${visibleSkills.length > 10 ? ' dpt-repo-scroll' : ''}`, 'aria-label': '仓库 Skill' },
        visibleSkills.map(skill => h(RepositorySkill, {
          key: `${repository.commit}:${skill.id}:${destination}`, repository,
          skill, scope, destination, installed: installed?.get(skill.name), catalogReady: Boolean(installed), onInstall, t,
        })),
        scroller.sentinel) :
        muted(hasRepoFilter ? '仓库中没有符合筛选条件的 Skill。' : '仓库中未发现 Skill。'),
      removal && h(Confirm, {
        title: `移除仓库 ${repository.name}`, label: '确认移除仓库',
        removed: ['工具箱中的来源记录与下载缓存'], preserved: ['已安装的 Skill 和 GitHub 仓库'],
        close: () => setRemoval(false), confirm: async () => {
          await request('skills', { action: 'repository-remove', repositoryId: repository.id, confirm: repository.id })
          await remove(repository.id)
        },
      }))
    }

    function SkillRepositoryPanel({ scope, installedRows, onInstall, onRemove, refreshInstalled, notify, t }) {
      const [repositories, setRepositories] = useState(null)
      const [url, setUrl] = useState('')
      const [query, search] = useState('')
      const [installFilter, setInstallFilter] = useState('all')
      const [destination, setDestination] = useState(scope.workspaceId ? 'project' : 'personal')
      const [status, run, dismiss] = useAction()
      const [failure, setFailure] = useState('')
      const [added, setAdded] = useState(null)
      const disclosure = useDisclosure()
      useEffect(() => {
        const abort = new AbortController()
        request('skills', { action: 'repository-list' }, abort.signal).then(
          value => { if (!abort.signal.aborted) setRepositories(value.repositories) },
          error => { if (!abort.signal.aborted) setFailure(error.message) },
        )
        return () => abort.abort()
      }, [])
      const installed = installedRows && new Map(installedRows.map(skill => [skill.name, skill]))
      const hasRepoFilter = Boolean(query.trim()) || installFilter !== 'all'
      async function add() {
        const { repository } = await request('skills', { action: 'repository-add', url: url.trim() })
        setRepositories(previous => [...(previous ?? []), repository])
        setAdded(repository.id); setUrl(''); setFailure('')
        notify(`已添加仓库 ${repository.name}`)
      }
      return h(PanelSection, { title: 'Skill 仓库', summary: repositories && `${repositories.length} 个仓库` },
        h('div', { className: 'dpt-card dpt-empty dpt-edit' },
          h('form', { className: 'dpt-form', onSubmit: e => { e.preventDefault(); void run(add) } },
            field('GitHub 仓库地址', h('input', {
              type: 'url', value: url, dir: 'ltr', className: 'dpt-mono',
              placeholder: 'https://github.com/owner/repo', required: true, onChange: e => setUrl(e.target.value),
            })),
            h('div', { className: 'dpt-actions' },
              button('添加仓库', undefined, { type: 'submit', icon: 'plus', disabled: status.busy, 'aria-busy': status.busy }))),
          feedback(failure, true, () => setFailure('')), feedback(status.error ? status.message : '', true, dismiss)),
        repositories?.length > 0 && h(React.Fragment, null,
          h('div', { className: 'dpt-bar' }, filterInput('搜索仓库 Skill', query, search),
            installed && pick('仓库安装状态', installFilter, setInstallFilter, [
              option('all', '全部状态'),
              option('available', '仅未安装'),
              option('installed', '已安装'),
            ]),
            installed && pick('仓库 Skill 安装位置', destination, setDestination, [scope.workspaceId && option('project', '当前项目'), option('personal', '个人 DSH')].filter(Boolean)),
            hasRepoFilter && button('重置筛选', () => { search(''); setInstallFilter('all') }, { icon: 'x', iconSize: 13 })),
          h('ul', { className: 'dpt-card' }, repositories.map(repository => h(RepositoryRow, {
            key: repository.id,
            repository, query, installFilter: installed ? installFilter : 'all', scope, destination, installed, notify, t,
            disclosure: disclosure(repository.id, added === repository.id),
            update: async refreshed => {
              setRepositories(previous => previous.map(item => item.id === refreshed.id ? refreshed : item))
              await refreshInstalled()
            },
            remove: async id => {
              setRepositories(previous => previous.filter(item => item.id !== id))
              onRemove()
              await refreshInstalled()
            },
            onInstall,
          })))),
        (!repositories || !repositories.length) && (repositories ? empty('尚未添加 Skill 仓库。')
          : failure ? empty('仓库列表暂不可用。') : skeleton('正在读取 Skill 仓库…', 3)))
    }

    function InstructionRow({ row, workspaceId, disclosure, refresh, notify }) {
      const [preview, setPreview] = useState(null)
      const [editing, setEditing] = useState(false)
      const [content, setContent] = useState('')
      const [removal, setRemoval] = useState(false)
      const [status, run, dismiss] = useAction()

      async function openMode(startEditing) {
        await run(async () => {
          const data = await request('instructions', { action: 'preview', workspaceId, id: row.id })
          setPreview(data)
          setContent(data.content ?? '')
          setEditing(startEditing)
          disclosure.open()
        })
      }

      const detailParts = [
        row.scopeLabel,
        row.exists ? formatBytes(row.bytes) : '尚未创建，可一键新建',
        row.exists && row.mtimeMs > 0 ? formatShortTime(row.mtimeMs) : '',
      ].filter(Boolean)

      const badge = !row.exists ? '未创建' : row.symlink ? '符号链接' : row.editable ? '可编辑' : '只读'
      const tone = !row.exists ? 'idle' : row.editable ? 'ready' : 'idle'

      const quickActions = h(React.Fragment, null,
        row.exists && !row.symlink && iconButton(`预览 ${row.displayPath}`, 'eye', () => openMode(false), {
          className: 'dpt-row-icon-btn', iconSize: 13, title: '预览内容', disabled: status.busy,
        }),
        row.editable && iconButton(`${row.exists ? '编辑' : '创建'} ${row.displayPath}`, row.exists ? 'square-pen' : 'plus', () => openMode(true), {
          className: 'dpt-row-icon-btn', iconSize: 13, title: row.exists ? '编辑指令文件' : '创建指令文件', disabled: status.busy,
        }))

      return h(DisclosureRow, {
        'data-instruction-id': row.id,
        title: row.displayPath,
        tag: row.localOverlay ? '本地覆盖' : undefined,
        detail: detailParts.join(' · '),
        badge,
        tone,
        quickActions,
        ...disclosure,
      },
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '作用域', h('strong', null, row.scopeLabel)),
          row.exists && h('span', null, '大小', h('strong', null, formatBytes(row.bytes)))),
        h('div', { className: 'dpt-actions' },
          row.exists && !row.symlink && !preview && button('预览', () => openMode(false), { icon: 'eye', disabled: status.busy }),
          row.editable && !editing && button(row.exists ? '编辑' : '创建', () => openMode(true), { icon: row.exists ? 'square-pen' : 'plus', disabled: status.busy }),
          row.exists && row.editable && button('移除', () => run(async () => {
            const current = await request('instructions', { action: 'preview', workspaceId, id: row.id })
            setPreview(current); setEditing(false); setRemoval(true)
          }), { icon: 'trash', className: 'dpt-danger', disabled: status.busy }))),
      h(PathLine, { value: row.path, label: '文件路径' }),
      feedback(status.error ? status.message : '', true, dismiss),
      preview && h('div', { className: 'dpt-drawer-split' }, editing
        ? h('form', {
          className: 'dpt-form',
          onSubmit: e => {
            e.preventDefault()
            void run(async () => {
              await request('instructions', { action: 'save', workspaceId, id: row.id, revision: preview.revision, content })
              setPreview(null); setEditing(false)
              notify(`${row.displayPath} 已保存`)
              await refresh()
            })
          },
        },
        field(`${row.displayPath} 内容`, h('textarea', {
          rows: 11, className: 'dpt-mono dpt-fixed-editor', value: content,
          onChange: e => setContent(e.target.value),
        })),
        h('div', { className: 'dpt-actions' },
          button('取消', () => { setEditing(false); if (!row.exists) setPreview(null); dismiss() }, { disabled: status.busy }),
          primary(row.exists ? '保存修改' : '创建文件', undefined, { type: 'submit', icon: 'check', disabled: status.busy, 'aria-busy': status.busy })))
        : h(React.Fragment, null,
          h('div', { className: 'dpt-drawer-bar' },
            muted(`${row.displayPath} · ${formatBytes(preview.bytes)}`),
            h('div', { className: 'dpt-actions' },
              row.editable && button('编辑', () => setEditing(true), { icon: 'square-pen' }),
              button('关闭预览', () => setPreview(null), { icon: 'x', iconSize: 13 }))),
          h('pre', { className: 'dpt-mono', dir: 'ltr' }, preview.content || '（空文件）'))),
      preview && removal && h(Confirm, {
        title: `移除 ${preview.name}（${preview.scopeLabel}）`,
        label: '确认移除',
        removed: [preview.path],
        preserved: ['Profile 恢复目录中的原始文件备份'],
        close: () => setRemoval(false),
        confirm: async () => {
          const result = await request('instructions', { action: 'remove', workspaceId, id: row.id, revision: preview.revision, confirm: row.id })
          setRemoval(false); setPreview(null)
          notify(h(React.Fragment, null,
            h('p', null, `已移除 ${row.displayPath} 至恢复目录`),
            h(PathLine, { value: result.recovery, label: '恢复目录' })), { sticky: true })
          await refresh()
        },
      }))
    }

    function InstructionsPanel({ workspaceId, notify }) {
      const [rows, setRows] = useState(null)
      const [error, setError] = useState('')
      const disclosure = useDisclosure()
      const generation = useRef(0)

      async function refresh(signal) {
        const current = ++generation.current
        try {
          const result = await request('instructions', { action: 'list', workspaceId }, signal)
          if (current === generation.current && !signal?.aborted) { setRows(result.instructions); setError('') }
        } catch (err) {
          if (current === generation.current && !signal?.aborted) setError(err.message)
        }
      }

      useEffect(() => {
        const abort = new AbortController()
        setRows(null); setError('')
        void refresh(abort.signal)
        return () => { generation.current++; abort.abort() }
      }, [workspaceId])

      const activeRows = (rows ?? []).filter(item => item.exists)
      const totalBytes = activeRows.reduce((sum, item) => sum + (item.bytes ?? 0), 0)

      return h(PanelSection, {
        title: '指令文件',
        summary: rows ? `已有 ${activeRows.length} 个文件${totalBytes > 0 ? ` · 共 ${formatBytes(totalBytes)}` : ''}` : undefined,
      },
      feedback(error, true, () => setError('')),
      rows?.length > 0
        ? h('ul', { className: 'dpt-card' }, rows.map(row => h(InstructionRow, {
          key: `${workspaceId}:${row.id}`, row, workspaceId, notify,
          disclosure: disclosure(row.id),
          refresh: () => refresh(),
        })))
        : empty(rows ? '当前作用域没有可管理的指令文件。' : error ? '指令文件暂不可用。' : '正在扫描指令文件…'))
    }

    function SkillsPanel({ workspaceList, sessionList, navigation, host, toast, t, panelCache }) {
      const main = Object.values(sessionList.byId).find(item => item.retainedBy?.mainView > 0)
      const current = workspaceList.items.find(item => item.sessionIds.includes(main?.id) || item.path === main?.cwd)
      const [override, setWorkspace] = useState(null)
      const workspace = override ?? current?.workspaceId ?? ''
      const [query, search] = useState('')
      const [sourceFilter, setSourceFilter] = useState('all')
      const [permFilter, setPermFilter] = useState('all')
      const catalogKey = `skills:${workspace}:${main?.id ?? ''}`
      const [catalog, setCatalog] = useState(() => panelCache?.get(catalogKey) ?? null)
      const skillsUnavailable = host.info?.skills === false
      const rows = skillsUnavailable ? null : catalog?.skills ?? null
      const catalogScope = catalog?.catalogScope
      const [error, setError] = useState('')
      const [reloading, setReloading] = useState(false)
      const [importing, setImporting] = useState(false)
      const [library, setLibrary] = useState(false)
      const [instructionsOpen, setInstructionsOpen] = useState(false)
      const disclosure = useDisclosure()
      const scope = { workspaceId: workspace, sessionId: main?.id }
      const generation = useRef(0)
      async function refresh(signal, manual = false) {
        const currentGen = ++generation.current
        if (manual) setReloading(true)
        try {
          const result = await request('skills', { ...scope, action: 'list' }, signal)
          if (generation.current === currentGen && !signal?.aborted) {
            if (panelCache) {
              panelCache.set(catalogKey, result)
              while (panelCache.size > 32) panelCache.delete(panelCache.keys().next().value)
            }
            setCatalog(result)
            setError('')
          }
        } catch (error) {
          if (generation.current === currentGen && !signal?.aborted) { setCatalog(null); setError(error.message) }
        } finally {
          if (generation.current === currentGen) setReloading(false)
        }
      }
      useEffect(() => {
        const abort = new AbortController()
        setCatalog(panelCache?.get(catalogKey) ?? null)
        setImporting(false)
        setError('')
        if (!skillsUnavailable) void refresh(abort.signal)
        return () => { generation.current++; abort.abort() }
      }, [workspace, main?.id, skillsUnavailable])

      const allRows = rows ?? []
      const editableCount = allRows.filter(row => row.editable).length
      const projectCount = allRows.filter(row => row.source?.startsWith('project-')).length
      const personalCount = allRows.filter(row => row.source?.startsWith('user-')).length
      const readonlyCount = allRows.filter(row => !row.editable).length

      const shown = allRows.filter(row => {
        if (sourceFilter === 'editable' && !row.editable) return false
        if (sourceFilter === 'project' && !row.source?.startsWith('project-')) return false
        if (sourceFilter === 'personal' && !row.source?.startsWith('user-')) return false
        if (sourceFilter === 'readonly' && row.editable) return false
        if (permFilter === 'model' && !row.modelInvocable) return false
        if (permFilter === 'user' && !row.userInvocable) return false
        if (permFilter === 'restricted' && row.modelInvocable && row.userInvocable) return false
        return matches(query, row.name, row.description, skillSources[row.source] ?? '')
      }).sort((a, b) => (skillSourceOrder[a.source] ?? 6) - (skillSourceOrder[b.source] ?? 6))

      const hasActiveFilter = Boolean(query.trim()) || sourceFilter !== 'all' || permFilter !== 'all'
      const resetFilters = () => { search(''); setSourceFilter('all'); setPermFilter('all') }
      const scroller = useInfiniteScroll(shown.length, `${workspace}\n${query}\n${sourceFilter}\n${permFilter}`, 50)
      const visibleRows = shown.slice(0, scroller.limit)
      const openKeys = visibleRows.filter(row => disclosure.isOpen(row.name)).map(row => row.name)

      const groups = new Map()
      for (const row of visibleRows) {
        const title = skillSources[row.source] ?? '插件'
        if (!groups.has(title)) groups.set(title, [])
        groups.get(title).push(row)
      }

      return h('div', { className: 'dpt-panel' },
        feedback(host.error, true, host.dismiss),
        !skillsUnavailable && feedback(error, true),
        !skillsUnavailable && catalogScope && muted(skillCatalogLabel(catalogScope, sessionList.byId[catalogScope.sessionId])),
        h('div', { className: 'dpt-toolbar' },
          rows && h(Segmented, {
            label: 'Skill 来源筛选', value: sourceFilter, onChange: setSourceFilter,
            items: [
              { value: 'all', label: '全部', count: rows ? allRows.length : null },
              { value: 'editable', label: '可编辑', count: rows ? editableCount : null },
              ...(projectCount > 0 ? [{ value: 'project', label: '项目', count: projectCount }] : []),
              ...(personalCount > 0 ? [{ value: 'personal', label: '个人', count: personalCount }] : []),
              { value: 'readonly', label: '只读', count: rows ? readonlyCount : null },
            ],
          }),
          h('div', { className: 'dpt-toolbar-right' },
            rows && filterInput('搜索 Skill', query, search),
            rows && pick('调用权限', permFilter, setPermFilter, [
              option('all', '全部权限'),
              option('model', '模型可调用'),
              option('user', '手动可调用'),
              option('restricted', '含停用限制'),
            ]),
            pick('Skill 工作区', workspace, setWorkspace, [
              option('', '个人与全局'),
              ...workspaceList.items.map(item => option(item.workspaceId, workspaceTitle(item))),
            ]),
            hasActiveFilter && shown.length > 0 && button('重置筛选', resetFilters, { icon: 'x', iconSize: 13 }),
            openKeys.length >= 2 && button('收起全部', () => disclosure.collapseAll(openKeys), { icon: 'chevrons-down-up', iconSize: 13 }),
            !skillsUnavailable && iconButton('刷新 Skill', 'refresh-cw', () => refresh(undefined, true), { iconClass: reloading ? 'dpt-spin' : '', disabled: reloading, 'aria-busy': reloading }),
            host.info?.instructions !== false && button('指令文件', () => setInstructionsOpen(!instructionsOpen), { icon: 'file-text', 'aria-expanded': instructionsOpen }),
            !skillsUnavailable && button('仓库管理', () => setLibrary(!library), { icon: 'git-branch', 'aria-expanded': library }),
            !skillsUnavailable && primary('导入 Skill', () => setImporting(true), { icon: 'folder-plus', disabled: !rows || importing }))),
        instructionsOpen && host.info?.instructions !== false && h(InstructionsPanel, { key: workspace, workspaceId: workspace, notify: toast.show }),
        library && !skillsUnavailable && h(SkillRepositoryPanel, {
          key: workspace, scope, installedRows: rows, notify: toast.show, t,
          refreshInstalled: () => refresh(),
          onInstall: async name => { toast.show(`已从仓库安装 ${name}`); await refresh() },
          onRemove: () => toast.show('仓库已移除，已安装的 Skill 已保留'),
        }),
        importing && rows && !skillsUnavailable && h('div', { className: 'dpt-card dpt-empty' }, h(SkillImport, {
          workspace, navigation, close: () => setImporting(false), save: async payload => {
            const result = await request('skills', { ...scope, action: 'import', ...payload })
            setImporting(false); toast.show(`已导入 ${result.name}`); await refresh()
          },
        })),
        shown.length ? h('ul', { className: 'dpt-card' }, [...groups].map(([title, group]) =>
          h(React.Fragment, { key: title }, groups.size > 1 && h('li', { className: 'dpt-subhead' }, title),
            group.map(row => h(SkillRow, {
              key: `${workspace}:${main?.id}:${row.name}`, row, scope, notify: toast.show, t,
              refresh: () => refresh(),
              disclosure: disclosure(row.name),
              removed: value => toast.show(h(React.Fragment, null,
                h('p', null, `已移除 ${row.name} 至恢复目录`),
                h(PathLine, { value, label: '恢复目录' })), { sticky: true }),
            })))), scroller.sentinel)
          : !rows && !skillsUnavailable && !error ? skeleton('正在发现 Skill…', 6)
            : empty(rows
              ? allRows.length ? '没有符合条件的 Skill。' : '当前范围没有 Skill。'
              : skillsUnavailable ? '当前 DSH 配置未加载 Skill 服务。' : 'Skill 列表暂不可用。',
              allRows.length > 0 && hasActiveFilter ? resetFilters : undefined))
    }

    const jobStates = { running: '运行中', stopping: '停止中', completed: '已完成', killed: '已停止', failed: '已失败' }
    const scheduleStates = { active: '活跃', paused: '已暂停', ended: '已结束' }
    const weekdayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

    function formatDurationSeconds(seconds) {
      if (!Number.isFinite(seconds) || seconds <= 0) return ''
      if (seconds % 3600 === 0) return `${seconds / 3600} 小时`
      if (seconds % 60 === 0) return `${seconds / 60} 分钟`
      return `${seconds} 秒`
    }

    function scheduleRuleLabel(item) {
      if (item.kind === 'after') return item.afterSeconds ? `${formatDurationSeconds(item.afterSeconds)}后单次` : '延时单次'
      if (item.kind === 'at') return '定时单次'
      if (item.kind === 'every') return item.everySeconds ? `每 ${formatDurationSeconds(item.everySeconds)}` : '循环间隔'
      if (item.kind === 'daily') return `每天 ${item.time ?? ''}`.trim()
      if (item.kind === 'weekly') {
        const days = (item.weekdays ?? []).map(day => weekdayNames[day] ?? day).join('、')
        return `每周 ${days} ${item.time ?? ''}`.trim()
      }
      if (item.kind === 'cron') return `Cron ${item.expression ?? ''}`.trim()
      if (item.kind === 'rrule') return 'RRule'
      return item.kind
    }

    function formatIsoShort(iso) {
      if (!iso) return ''
      const ts = Date.parse(iso)
      return Number.isFinite(ts) ? formatShortTime(ts) : iso
    }

    function dashboardDateKey(value, timeZone) {
      const ts = Date.parse(value ?? '')
      if (!Number.isFinite(ts)) return null
      try {
        const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
          timeZone: timeZone || undefined, year: 'numeric', month: '2-digit', day: '2-digit',
        }).formatToParts(new Date(ts)).map(part => [part.type, part.value]))
        return `${parts.year}-${parts.month}-${parts.day}`
      } catch { return new Date(ts).toISOString().slice(0, 10) }
    }

    function dashboardDateLabel(iso, timeZone, options = {}) {
      try {
        return new Intl.DateTimeFormat(undefined, { dateStyle: 'short', timeStyle: 'short', timeZone: timeZone || undefined, ...options }).format(new Date(iso))
      } catch { return formatIsoShort(iso) }
    }

    function dashboardDayLabel(value, timeZone) {
      try {
        return new Intl.DateTimeFormat(undefined, { month: 'numeric', day: 'numeric', timeZone: timeZone || undefined }).format(new Date(value))
      } catch { return formatIsoShort(value).split(' ')[0] }
    }

    function ScheduleCalendar({ schedules, sessionTitleById, navigation }) {
      const [mode, setMode] = useState('month')
      const [anchor, setAnchor] = useState(() => new Date())
      const [detailMode, setDetailMode] = useState('day')
      const [selected, select] = useState('')
      const [snapshot, setSnapshot] = useState(null)
      const [loading, setLoading] = useState(true)
      const [error, setError] = useState('')
      const [revision, setRevision] = useState(0)
      const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
      const periodKey = `${mode}:${dashboardDateKey(anchor.toISOString(), timeZone) ?? anchor.toISOString()}:${timeZone}`
      const dashboard = snapshot?.period === periodKey ? snapshot.data : null
      const catalogRevision = JSON.stringify(schedules.map(item => [item.id, item.updatedAt, item.status, item.executionActive, item.scheduledAt, item.lastDelivery?.deliveredAt, item.rrule]))
      useEffect(() => {
        const abort = new AbortController()
        setLoading(true)
        setError('')
        request('schedule', { action: 'dashboard', mode, anchor: anchor.toISOString(), timeZone }, abort.signal).then(result => {
          if (!abort.signal.aborted) {
            setSnapshot({ period: periodKey, data: result })
            setLoading(false)
          }
        }).catch(err => { if (!abort.signal.aborted) { setError(err.message); setLoading(false) } })
        return () => abort.abort()
      }, [catalogRevision, mode, anchor, timeZone, revision, periodKey])
      const days = dashboard?.days ?? []
      const anchorDay = dashboardDateKey(anchor.toISOString(), timeZone)
      const todayKey = dashboardDateKey(new Date().toISOString(), timeZone)
      const todayInView = days.some(day => day.key === todayKey && day.inRange)
      const selectedDay = days.some(day => day.key === selected) ? selected : anchorDay
      const todayActive = todayInView && selectedDay === todayKey && detailMode === 'day'
      const occurrencesByDay = new Map(days.map(day => [day.key, []]))
      for (const occurrence of dashboard?.occurrences ?? []) {
        const key = dashboardDateKey(occurrence.at, timeZone)
        occurrencesByDay.get(key)?.push(occurrence)
      }
      for (const occurrences of occurrencesByDay.values()) occurrences.sort((a, b) => a.at.localeCompare(b.at))
      const dayItems = occurrencesByDay.get(selectedDay) ?? []
      const upcoming = (dashboard?.upcoming ?? []).filter(item => !item.unknown)
      const unknownUpcoming = (dashboard?.upcoming ?? []).filter(item => item.unknown)
      const history = Object.values(dashboard?.historyById ?? {})
      const historyPartial = history.some(item => !item.available || item.earlierRecordsPruned || item.earlierRecordsUnavailable)
      const retention = history.find(item => item.retention)?.retention
      const historyItems = (dashboard?.occurrences ?? []).filter(item => item.observed).sort((a, b) => b.at.localeCompare(a.at))
      const counts = dashboard?.stateCounts
      const weekStart = new Date(anchor)
      weekStart.setDate(anchor.getDate() - anchor.getDay())
      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekStart.getDate() + 6)
      const rangeLabel = mode === 'week'
        ? days.length
          ? `${days[0].month}/${days[0].day} – ${days.at(-1).month}/${days.at(-1).day}`
          : `${dashboardDayLabel(weekStart, timeZone)} – ${dashboardDayLabel(weekEnd, timeZone)}`
        : `${anchor.getFullYear()} 年 ${anchor.getMonth() + 1} 月`
      function shift(direction) {
        select('')
        setAnchor(value => {
          const next = new Date(value)
          if (mode === 'week') next.setDate(next.getDate() + direction * 7)
          else next.setMonth(next.getMonth() + direction, 1)
          return next
        })
      }
      function changeMode(value) {
        if (selectedDay) {
          const day = days.find(day => day.key === selectedDay)
          if (day) setAnchor(new Date(day.year, day.month - 1, day.day, 12))
        }
        setMode(value)
      }
      function goToday() {
        const now = new Date()
        select(todayKey ?? '')
        setDetailMode('day')
        setAnchor(now)
      }
      const discloseRule = useDisclosure()
      function scheduleRow(item) {
        const target = item.targetSessionId
        const title = target && (sessionTitleById(target) || '目标会话')
        const timing = item.observed ? (item.delaySeconds == null ? '延迟未知' : `延迟 ${item.delaySeconds.toFixed(1)} 秒`) : ''
        const zoneLabel = item.timeZone ? `规则时区 ${item.timeZone}` : ''
        return h(DisclosureRow, { key: item.id, title: item.title,
          ...(item.rrule ? discloseRule(item.id) : {}),
          detail: [dashboardDateLabel(item.at, timeZone), timing, zoneLabel].filter(Boolean).join(' · '),
          badge: item.observed ? '已投递' : '下一次触发', tone: item.observed ? 'ready' : 'info',
          alwaysActions: target && iconButton(`打开会话 ${title}`, 'external-link', () => navigation.openSession(target), { className: 'dpt-row-icon-btn' }),
        },
        item.rrule && h('pre', { className: 'dpt-mono', 'aria-label': '重复规则（原文）' }, item.rrule))
      }
      const detail = detailMode === 'history' ? historyItems.slice(0, 10) : detailMode === 'upcoming' ? upcoming.slice(0, 8) : dayItems
      const detailRows = detail.map(scheduleRow)
      if (detailMode === 'upcoming') {
        for (let index = detail.length - 1; index >= 0; index--) {
          const item = detail[index]
          if (detail[index - 1]?.at === item.at || detail[index + 1]?.at !== item.at) continue
          const count = upcoming.filter(entry => entry.at === item.at).length
          detailRows.splice(index, 0, h('li', { key: `group-${item.at}`, className: 'dpt-subhead' }, `${dashboardDateLabel(item.at, timeZone)} · ${count} 项同刻触发`))
        }
      }
      const detailEmpty = detailMode === 'history' ? (historyPartial ? '当前没有可读取的投递回执。' : '暂无投递回执。')
        : detailMode === 'upcoming' ? '没有已知的后续触发。' : '当天没有触发或投递记录。'
      return h('section', { className: 'dpt-panel dpt-calendar', 'aria-label': '调度日历' },
        h('div', { className: 'dpt-calendar-toolbar dpt-drawer-bar' },
          h(Segmented, { label: '日历视图', value: mode, onChange: changeMode, items: [{ value: 'week', label: '周' }, { value: 'month', label: '月' }] }),
          h('div', { className: 'dpt-calendar-nav dpt-actions' },
            button('上一个', () => shift(-1), { className: 'dpt-row-btn' }),
            h('strong', { 'aria-live': 'polite' }, rangeLabel),
            button('下一个', () => shift(1), { className: 'dpt-row-btn' }),
            button('今天', goToday, { className: 'dpt-row-btn', disabled: todayActive, 'aria-current': todayActive ? 'date' : undefined }))),
        error && h('div', { className: 'dpt-actions dpt-calendar-feedback' }, feedback(error, true), button('重试', () => setRevision(value => value + 1), { icon: 'refresh-cw' })),
        !dashboard && loading && !error && skeleton('正在读取调度数据…', 5),
        dashboard && h(React.Fragment, null,
          h('div', { className: 'dpt-drawer-bar' },
            muted(`活跃 ${counts.active} · 暂停 ${counts.paused} · 结束 ${counts.ended}${counts.executing > 0 ? ` · 执行中 ${counts.executing}` : ''}`),
            muted(`${timeZone} · ✓ 已投递`)),
          h('div', { className: 'dpt-card dpt-calendar-grid' },
            ['日', '一', '二', '三', '四', '五', '六'].map(day => h('span', { key: day, className: 'dpt-calendar-weekday' }, day)),
            days.map(day => {
              const events = occurrencesByDay.get(day.key) ?? []
              return h('button', { type: 'button', key: day.key, className: 'dpt-calendar-day',
                'aria-label': `${day.year} 年 ${day.month} 月 ${day.day} 日${day.key === todayKey ? '，今天' : ''}${events.length ? `，${events.length} 条记录` : ''}`,
                'aria-pressed': selectedDay === day.key, 'aria-current': day.key === todayKey ? 'date' : undefined,
                'data-outside': !day.inRange || undefined, 'data-today': day.key === todayKey || undefined,
                onClick: () => { select(day.key); setDetailMode('day') },
              },
              h('span', { className: 'dpt-calendar-date' }, day.day, events.length > 0 && h('span', { className: 'dpt-calendar-dot', 'aria-hidden': true })),
              events.slice(0, 2).map(event => h('span', { key: event.id, className: 'dpt-calendar-event dpt-ellipsis', 'data-observed': event.observed || undefined }, `${event.observed ? '✓ ' : ''}${event.title}`)),
              events.length > 2 && h('span', { className: 'dpt-calendar-event' }, `还有 ${events.length - 2} 条`))
            })),
          h('div', { className: 'dpt-drawer-bar' },
            h(Segmented, { label: '调度详情', value: detailMode, onChange: setDetailMode, items: [
              { value: 'day', label: '当日', count: dayItems.length }, { value: 'upcoming', label: '即将触发', count: upcoming.length }, { value: 'history', label: '投递回执' },
            ] }),
            detailMode === 'day' && muted(selectedDay?.replaceAll('-', '/')),
            detailMode === 'history' && historyItems.length > 10 && muted('最近 10 条'),
            detailMode === 'upcoming' && upcoming.length > 8 && muted('最近的 8 项')),
          detail.length ? h('ul', { className: 'dpt-card', 'aria-label': '调度记录' }, detailRows) : empty(detailEmpty),
          detailMode === 'upcoming' && unknownUpcoming.length > 0 && muted(`${unknownUpcoming.length} 条活跃调度的下一次触发时间未知。`),
          detailMode === 'history' && muted([historyPartial && '部分历史不可用', retention && `每项保留 ${retention.records} 条 / ${retention.days} 天`].filter(Boolean).join(' · '))))
    }

    function useTaskList(feature, resultKey, enabled, active, cache) {
      const key = `task:${feature}`
      const [state, setState] = useState(() => enabled && cache?.has(key)
        ? { rows: cache.get(key), error: '', reloading: false }
        : { rows: null, error: '', reloading: false })
      const generation = useRef(0)
      useEffect(() => {
        if (!enabled) setState({ rows: null, error: '', reloading: false })
        else if (cache?.has(key)) setState(previous => previous.rows ? previous : { rows: cache.get(key), error: '', reloading: false })
        return () => { generation.current++ }
      }, [enabled])
      async function refresh(signal, manual = false) {
        if (!enabled) return
        const current = ++generation.current
        if (manual) setState(previous => ({ ...previous, reloading: true }))
        try {
          const result = await request(feature, { action: 'list' }, signal)
          const rows = result[resultKey]
          if (!Array.isArray(rows)) throw new Error('服务返回的列表格式无效。')
          if (current === generation.current && !signal?.aborted) {
            cache?.set(key, rows)
            setState({ rows, error: '', reloading: false })
          }
        } catch (error) {
          if (current === generation.current && !signal?.aborted) setState(previous => ({ ...previous, error: error.message, reloading: false }))
        }
      }
      useListPolling(active && enabled, refresh)
      return { ...state, rows: enabled ? state.rows : null, refresh: () => refresh(undefined, true) }
    }

    function JobRow({ job, sessionTitle, navigation, disclosure, refresh, notify }) {
      const [output, setOutput] = useState(null)
      const [killing, setKilling] = useState(false)
      const [status, run, dismiss] = useAction()
      const live = job.status === 'running' || job.status === 'stopping'
      const tone = job.status === 'running' ? 'info' : job.status === 'completed' ? 'ready' : job.status === 'stopping' || job.status === 'failed' ? 'attention' : 'idle'

      const detailParts = [
        job.owner ? `会话 ${sessionTitle || job.owner}` : '全局任务',
        job.progress || job.detail || '',
        job.output?.total > 0 ? `输出 ${formatBytes(job.output.total)}` : '',
        job.startedAt > 0 ? formatShortTime(job.startedAt) : '',
      ].filter(Boolean)

      async function loadOutput() {
        await run(async () => {
          const result = await request('jobs', { action: 'output', id: job.id })
          setOutput(result)
          disclosure.open()
        })
      }

      const quickActions = h(React.Fragment, null,
        job.owner && iconButton(`打开所属会话 ${job.label}`, 'external-link', () => run(() => navigation.openSession(job.owner)), {
          className: 'dpt-row-icon-btn', iconSize: 13, title: '打开所属会话', disabled: status.busy,
        }),
        live
          ? iconButton(`停止任务 ${job.label}`, 'square', () => setKilling(true), {
            className: 'dpt-row-icon-btn dpt-danger', iconSize: 13, title: '停止后台任务', disabled: status.busy,
          })
          : iconButton(`清除记录 ${job.label}`, 'trash', () => run(async () => {
            await request('jobs', { action: 'remove', id: job.id })
            notify('已清除后台任务记录')
            await refresh()
          }), {
            className: 'dpt-row-icon-btn', iconSize: 13, title: '清除已结束记录', disabled: status.busy,
          }))

      return h(DisclosureRow, {
        'data-job-id': job.id,
        title: job.label,
        tag: job.kind,
        detail: detailParts.join(' · '),
        badge: jobStates[job.status] ?? job.status,
        tone,
        quickActions,
        ...disclosure,
      },
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '任务 ID', code(job.id)),
          job.owner && h('span', null, '所属会话', code(job.owner)),
          job.startedAt > 0 && h('span', null, '启动', h('strong', null, formatTimestampDetails(job.startedAt))),
          job.finishedAt > 0 && h('span', null, '结束', h('strong', null, formatTimestampDetails(job.finishedAt))),
          Number.isInteger(job.exitCode) && h('span', null, '退出码', code(String(job.exitCode)))),
        h('div', { className: 'dpt-actions' },
          job.owner && button('打开会话', () => run(() => navigation.openSession(job.owner)), { icon: 'external-link', disabled: status.busy }),
          button(output ? '刷新输出' : '查看输出', loadOutput, { icon: 'terminal', disabled: status.busy }),
          live
            ? button('停止任务', () => setKilling(true), { icon: 'square', className: 'dpt-danger', disabled: status.busy })
            : button('清除记录', () => run(async () => {
              await request('jobs', { action: 'remove', id: job.id })
              notify('已清除后台任务记录')
              await refresh()
            }), { icon: 'trash', disabled: status.busy }))),
      job.detail && muted(`详情：${job.detail}`),
      feedback(status.error ? status.message : '', true, dismiss),
      output && h('div', { className: 'dpt-drawer-split' },
        h('div', { className: 'dpt-drawer-bar' },
          muted(`最近输出${output.truncated ? '（仅展示末尾 16 KiB）' : ''} · 总计 ${formatBytes(output.total)}`),
          button('关闭输出', () => setOutput(null), { icon: 'x', iconSize: 13 })),
        h('pre', { className: 'dpt-mono', dir: 'ltr' }, output.text || '（暂无输出）')),
      killing && h(Confirm, {
        title: `停止任务 ${job.label}`,
        label: '确认停止任务',
        removed: [`正在运行的后台任务「${job.label}」（${job.id}）`],
        preserved: ['所属会话的历史记录与工作区文件'],
        close: () => setKilling(false),
        confirm: async () => {
          const result = await request('jobs', { action: 'kill', id: job.id, confirm: job.id })
          setKilling(false)
          notify(result.outcome === 'already-finished' ? '任务已自行结束' : '已请求停止任务')
          await refresh()
        },
      }))
    }

    function ScheduleRow({ item, sessionTitle, navigation, disclosure, refresh, notify }) {
      const [history, setHistory] = useState(null)
      const [removal, setRemoval] = useState(false)
      const [optimisticActive, setOptimisticActive] = useState(null)
      const [status, run, dismiss] = useAction()
      useEffect(() => { setOptimisticActive(null) }, [item.status, item.updatedAt])

      const isEnded = item.status === 'ended'
      const effectiveActive = optimisticActive ?? (item.status === 'active')
      const targetSessionId = item.target?.sessionId || item.lastDelivery?.targetSessionId || item.involvedSessionIds?.[0] || null
      const tone = item.executionActive ? 'info' : effectiveActive ? 'ready' : item.status === 'paused' ? 'attention' : 'idle'
      const badge = item.executionActive ? '执行中' : scheduleStates[effectiveActive ? 'active' : isEnded ? 'ended' : 'paused'] ?? item.status

      const detailParts = [
        item.target?.kind === 'new' ? '每次新建会话' : item.target?.kind === 'new_once' ? '首次新建会话' : (targetSessionId ? `会话 ${sessionTitle || targetSessionId}` : '目标会话'),
        !isEnded && item.scheduledAt ? `下次 ${formatIsoShort(item.scheduledAt)}` : '',
        item.lastDelivery?.deliveredAt ? `上次 ${formatIsoShort(item.lastDelivery.deliveredAt)}` : '',
      ].filter(Boolean)

      function toggleActive(nextActive) {
        if (isEnded) return
        setOptimisticActive(nextActive)
        void run(async () => {
          try {
            await request('schedule', { action: 'toggle', id: item.id, active: nextActive, expectedUpdatedAt: item.updatedAt })
            notify(`${item.title} ${nextActive ? '已恢复调度' : '已暂停'}`)
            await refresh()
          } catch (err) {
            setOptimisticActive(null)
            throw err
          }
        })
      }

      async function runNow() {
        await run(async () => {
          await request('schedule', { action: 'run', id: item.id })
          notify(`已触发定时任务：${item.title}`)
          await refresh()
        })
      }

      async function loadHistory() {
        await run(async () => {
          const result = await request('schedule', { action: 'history', id: item.id })
          setHistory(result)
          disclosure.open()
        })
      }

      const quickActions = h(React.Fragment, null,
        !isEnded && iconButton(`立即运行 ${item.title}`, 'play', runNow, {
          className: 'dpt-row-icon-btn', iconSize: 13, title: '立即触发一次', disabled: status.busy || item.executionActive,
        }),
        targetSessionId && iconButton(`打开目标会话 ${item.title}`, 'external-link', () => run(() => navigation.openSession(targetSessionId)), {
          className: 'dpt-row-icon-btn', iconSize: 13, title: '打开目标会话', disabled: status.busy,
        }))

      const alwaysActions = !isEnded && h(Switch, {
        checked: effectiveActive,
        disabled: status.busy,
        label: `${effectiveActive ? '暂停' : '恢复'} ${item.title}`,
        onChange: toggleActive,
      })

      return h(DisclosureRow, {
        'data-schedule-id': item.id,
        title: item.title,
        tag: scheduleRuleLabel(item),
        detail: detailParts.join(' · '),
        badge,
        tone,
        quickActions,
        alwaysActions,
        ...disclosure,
      },
      h('div', { className: 'dpt-drawer-bar' },
        h('div', { className: 'dpt-drawer-facts' },
          h('span', null, '任务 ID', code(item.id)),
          item.scheduledAt && !isEnded && h('span', null, '下次触发（本地）', h('strong', null, formatTimestampDetails(item.scheduledAt))),
          item.timeZone && h('span', null, '时区', code(item.timeZone)),
          item.rrule && h('span', null, '重复规则（原文）', code(item.rrule)),
          targetSessionId && h('span', null, '目标会话', code(targetSessionId))),
        h('div', { className: 'dpt-actions' },
          !isEnded && button('立即运行', runNow, { icon: 'play', disabled: status.busy || item.executionActive }),
          !isEnded && button(effectiveActive ? '暂停' : '恢复', () => toggleActive(!effectiveActive), { icon: effectiveActive ? 'pause' : 'play', disabled: status.busy }),
          targetSessionId && button('打开会话', () => run(() => navigation.openSession(targetSessionId)), { icon: 'external-link', disabled: status.busy }),
          button(history ? '刷新历史' : '投递历史', loadHistory, { icon: 'clock', disabled: status.busy }),
          button('删除', () => setRemoval(true), { icon: 'trash', className: 'dpt-danger', disabled: status.busy }))),
      item.prompt && h('pre', { className: 'dpt-mono', dir: 'auto' }, item.prompt),
      feedback(status.error ? status.message : '', true, dismiss),
      history && h('div', { className: 'dpt-drawer-split' },
        h('div', { className: 'dpt-drawer-bar' },
          h('span', { className: 'dpt-label' }, `最近投递记录（${history.records.length}）${history.earlierRecordsPruned ? ' · 更早记录已按保留窗口清理' : ''}`),
          button('关闭历史', () => setHistory(null), { icon: 'x', iconSize: 13 })),
        history.records.length > 0
          ? h('ul', { className: 'dpt-file-list dpt-scroll-box' }, history.records.map(rec => h('li', { key: rec.messageId || rec.deliveredAt },
            h('span', null, formatTimestampDetails(rec.deliveredAt), ' · ', code(rec.targetSessionId)),
            h('span', null, `计划 ${formatIsoShort(rec.scheduledAt)}`))))
          : muted('尚无投递记录。')),
      removal && h(Confirm, {
        title: `删除定时任务 ${item.title}`,
        label: '确认删除定时任务',
        removed: [`定时任务「${item.title}」（${item.id}）及未执行的后续触发计划`],
        preserved: ['目标会话与历史已投递的消息记录'],
        close: () => setRemoval(false),
        confirm: async () => {
          await request('schedule', { action: 'delete', id: item.id, confirm: item.id, expectedUpdatedAt: item.updatedAt })
          setRemoval(false)
          notify(`已删除定时任务 ${item.title}`)
          await refresh()
        },
      }))
    }

    function TasksPanel({ sessionList, navigation, host, toast, active, panelCache }) {
      const jobsAvailable = Boolean(host.info && host.info.jobs !== false)
      const scheduleAvailable = Boolean(host.info && host.info.schedule !== false)
      const jobsState = useTaskList('jobs', 'jobs', jobsAvailable, active, panelCache)
      const scheduleState = useTaskList('schedule', 'schedules', scheduleAvailable, active, panelCache)
      const jobs = jobsState.rows
      const schedules = scheduleState.rows
      const refresh = () => Promise.all([jobsState.refresh(), scheduleState.refresh()])
      const reloading = jobsState.reloading || scheduleState.reloading
      const [kindFilter, setKindFilter] = useState('all')
      const [stateFilter, setStateFilter] = useState('all')
      const [query, search] = useState('')
      const [clearingEnded, setClearingEnded] = useState(false)
      const [calendarOpen, setCalendarOpen] = useState(false)
      const disclosure = useDisclosure()

      const jobItems = jobs ?? []
      const scheduleItems = schedules ?? []
      const liveJobCount = jobItems.filter(item => item.status === 'running' || item.status === 'stopping').length
      const activeScheduleCount = scheduleItems.filter(item => item.status === 'active').length
      const endedScheduleCount = scheduleItems.filter(item => item.status === 'ended').length

      const sessionTitleById = id => {
        if (!id) return ''
        const row = sessionList.byId?.[id]
        return row?.title || (row?.displayTitle !== id && row?.displayTitle) || ''
      }

      const filteredJobs = kindFilter === 'schedule' || !jobsAvailable ? [] : jobItems.filter(job => {
        const live = job.status === 'running' || job.status === 'stopping'
        if (stateFilter === 'active' && !live) return false
        if (stateFilter === 'paused') return false
        if (stateFilter === 'ended' && live) return false
        return matches(query, job.label, job.id, job.kind, job.owner ?? '', sessionTitleById(job.owner), job.detail ?? '')
      })

      const filteredSchedules = kindFilter === 'jobs' || !scheduleAvailable ? [] : scheduleItems.filter(item => {
        if (stateFilter === 'active' && item.status !== 'active') return false
        if (stateFilter === 'paused' && item.status !== 'paused') return false
        if (stateFilter === 'ended' && item.status !== 'ended') return false
        const targetId = item.target?.sessionId ?? ''
        return matches(query, item.title, item.id, item.prompt, scheduleRuleLabel(item), targetId, sessionTitleById(targetId))
      })

      const totalShown = filteredJobs.length + filteredSchedules.length
      const hasActiveFilter = Boolean(query.trim()) || stateFilter !== 'all'
      const resetFilters = () => { search(''); setStateFilter('all') }
      const showingCalendar = calendarOpen && kindFilter !== 'jobs' && scheduleAvailable && schedules !== null
      const availableLists = [jobsAvailable && jobsState, scheduleAvailable && scheduleState].filter(Boolean)
      const selectedLists = kindFilter === 'all' ? availableLists : [kindFilter === 'jobs' ? jobsState : scheduleState]
      const complete = selectedLists.every(list => list.rows !== null && !list.error)
      const failed = selectedLists.some(list => list.error)
      const totalKnown = availableLists.length > 0 && availableLists.every(list => list.rows !== null && !list.error)
      const retryMessage = (label, message, retry, busy) => h('div', { className: 'dpt-message' },
        h('div', { className: 'dpt-message-text', role: 'alert' }, message),
        button(label, retry, { icon: 'refresh-cw', disabled: busy }))

      useEffect(() => {
        if (kindFilter === 'jobs' && !jobsAvailable) setKindFilter(scheduleAvailable ? 'schedule' : 'all')
        if (kindFilter === 'schedule' && !scheduleAvailable) setKindFilter(jobsAvailable ? 'jobs' : 'all')
        if (!scheduleAvailable && calendarOpen) setCalendarOpen(false)
      }, [calendarOpen, jobsAvailable, kindFilter, scheduleAvailable])

      if (!host.info) return host.error
        ? retryMessage('重新检查任务服务', host.error, host.check, host.loading)
        : empty('正在检查任务服务…')
      if (!availableLists.length) return empty('当前 DSH 配置未加载后台任务与定时调度服务。')
      return h('div', { className: 'dpt-panel' },
        !jobsAvailable && muted('当前 DSH 配置未加载后台任务服务。'),
        !scheduleAvailable && muted('当前 DSH 配置未加载定时调度服务。'),
        jobsAvailable && jobsState.error && retryMessage('重试读取后台任务', `后台任务读取失败：${jobsState.error}`, jobsState.refresh, jobsState.reloading),
        scheduleAvailable && scheduleState.error && retryMessage('重试读取定时调度', `定时调度读取失败：${scheduleState.error}`, scheduleState.refresh, scheduleState.reloading),
        h('div', { className: 'dpt-toolbar' },
          h(Segmented, {
            label: '任务类型筛选', value: kindFilter, onChange: setKindFilter,
            items: [
              { value: 'all', label: '全部', count: totalKnown ? jobItems.length + scheduleItems.length : null },
              { value: 'jobs', label: '后台任务', count: jobs?.length, alert: liveJobCount > 0, disabled: !jobsAvailable },
              { value: 'schedule', label: '定时调度', count: schedules?.length, alert: activeScheduleCount > 0, disabled: !scheduleAvailable },
            ],
          }),
          h('div', { className: 'dpt-toolbar-right' },
            !showingCalendar && h(React.Fragment, null,
              filterInput('搜索任务或提示词', query, search),
              pick('任务状态筛选', stateFilter, setStateFilter, [
                option('all', '全部状态'),
                option('active', '运行中 / 活跃'),
                option('paused', '已暂停'),
                option('ended', '已结束'),
              ]),
              hasActiveFilter && totalShown > 0 && button('重置筛选', resetFilters, { icon: 'x', iconSize: 13 }),
              endedScheduleCount > 0 && kindFilter !== 'jobs' && button(`清理已结束 (${endedScheduleCount})`, () => setClearingEnded(true), { icon: 'trash', iconSize: 13 })),
            scheduleAvailable && kindFilter !== 'jobs' && button(calendarOpen ? '关闭日历' : '调度日历', () => setCalendarOpen(!calendarOpen), { icon: 'clock', 'aria-expanded': calendarOpen, disabled: schedules === null }),
            iconButton('刷新任务与调度', 'refresh-cw', refresh, { iconClass: reloading ? 'dpt-spin' : '', disabled: reloading, 'aria-busy': reloading }))),
         showingCalendar ? h(ScheduleCalendar, { schedules: scheduleItems, sessionTitleById, navigation })
          : totalShown > 0
          ? h('ul', { className: 'dpt-card' },
            filteredJobs.length > 0 && h(React.Fragment, null,
              kindFilter === 'all' && h('li', { className: 'dpt-subhead' }, `后台任务（${filteredJobs.length}）`),
              filteredJobs.map(job => h(JobRow, {
                key: `job:${job.id}`, job, sessionTitle: sessionTitleById(job.owner),
                navigation, refresh, notify: toast.show,
                disclosure: disclosure(`job:${job.id}`),
              }))),
            filteredSchedules.length > 0 && h(React.Fragment, null,
              kindFilter === 'all' && h('li', { className: 'dpt-subhead' }, `定时调度（${filteredSchedules.length}）`),
              filteredSchedules.map(item => h(ScheduleRow, {
                key: `schedule:${item.id}`, item, sessionTitle: sessionTitleById(item.target?.sessionId),
                navigation, refresh, notify: toast.show,
                disclosure: disclosure(`schedule:${item.id}`),
              }))))
          : !failed && (complete
            ? empty(hasActiveFilter ? '没有符合条件的任务或定时调度。' : '当前没有后台任务或定时调度。', hasActiveFilter ? resetFilters : undefined)
            : skeleton('正在读取后台任务与定时调度…', 5)),
        clearingEnded && h(Confirm, {
          title: `清理 ${endedScheduleCount} 条已结束的定时任务`,
          label: '确认清理',
          removed: [`${endedScheduleCount} 条状态为「已结束」的定时调度记录`],
          preserved: ['所有活跃与暂停中的定时调度', '历史已投递的会话消息'],
          close: () => setClearingEnded(false),
          confirm: async () => {
            const result = await request('schedule', { action: 'delete-inactive', confirm: true })
            setClearingEnded(false)
            toast.show(`已清理 ${result.deleted ?? endedScheduleCount} 条已结束的定时任务`)
            await refresh()
          },
        }))
    }

    function useEnvironmentOverview(dataVersion, cache) {
      const [state, setState] = useState(() => cache?.get('environment')
        ? { loading: false, data: cache.get('environment'), error: '' }
        : { loading: true, data: null, error: '' })
      const generation = useRef(0)
      async function reload(signal) {
        const current = ++generation.current
        setState(previous => ({ ...previous, loading: true, error: '' }))
        try {
          const data = await request('environment', { action: 'list' }, signal)
          if (current === generation.current && !signal?.aborted) {
            cache?.set('environment', data)
            setState({ loading: false, data, error: '' })
          }
        } catch (error) {
          if (current === generation.current && !signal?.aborted) setState(previous => ({ ...previous, loading: false, error: error.message }))
        }
      }
      useEffect(() => {
        const abort = new AbortController()
        void reload(abort.signal)
        return () => { abort.abort(); generation.current++ }
      }, [dataVersion])
      return { ...state, reload }
    }

    const fiberLabels = { pending: '待载入', loading: '载入中', active: '运行中', failed: '启动失败', disposed: '已释放', unloading: '卸载中' }
    const folderLabels = { available: '目录正常', missing: '目录缺失', 'not-directory': '路径不是目录', unreadable: '目录不可读', unknown: '目录未知' }
    const moduleEnablement = { true: '启用', false: '停用', conditional: '条件启用' }

    function CompositionModules({ rows }) {
      return h('ul', { className: 'dpt-data-list', 'aria-label': '插件组合' }, rows.map((item, index) => h('li', { key: `${item.entryId ?? item.moduleName}:${index}` },
        code(item.moduleName),
        h('span', { className: 'dpt-muted' }, [moduleEnablement[item.enabled] ?? '启用状态未知', fiberLabels[item.fiberState]].filter(Boolean).join(' · ')))))
    }

    function PresetRows({ data, sessionList }) {
      const disclose = useDisclosure()
      const current = Object.entries(sessionList?.byId ?? {}).find(([, row]) => row.retainedBy?.mainView > 0)
      const currentHost = current && data.sessions?.find(row => row.id === current[0])
      const presets = data.presets ?? []
      const compositions = new Map((data.compositions ?? []).map(item => [item.id, item]))
      if (!data.capabilities.presets && !currentHost) return empty('当前 Host 未提供预设列表。')
      if (!presets.length && !currentHost) return empty('暂无 Agent 预设。')
      const currentTitle = current?.[1]?.displayTitle || current?.[1]?.title || current?.[0]
      return h('ul', { className: 'dpt-card', 'aria-label': 'Agent 预设' },
        currentHost && h(DisclosureRow, {
          title: '当前会话', detail: currentTitle, trailing: currentHost.composedPreset || currentHost.agentPreset,
          tone: 'info', ...disclose('current'),
        },
        h(DataFacts, { items: [['记录的预设', currentHost.agentPreset || '未指定'], ['实际组合', currentHost.composedPreset || '未知']] }),
        currentHost.revisionEvidence?.length
          ? h('div', { className: 'dpt-drawer-split' }, h('h4', { className: 'dpt-label' }, '保留的组合'),
            h('ul', { className: 'dpt-data-list' }, currentHost.revisionEvidence.map((item, index) => h('li', { key: `${item.id}:${index}` },
              h('div', { className: 'dpt-data-section' }, code(item.id || '未知预设'),
                item.modules?.length > 0 && muted(item.modules.map(module => module.moduleName).join('、')),
                item.leakedServices?.length > 0 && muted(`隔离范围外的服务 ${item.leakedServices.join('、')}`))))))
          : muted('暂无保留的组合记录。')),
        currentHost && presets.length > 0 && h('li', { className: 'dpt-subhead' }, '预设列表'),
        presets.map(row => {
          const composition = compositions.get(row.id)
          const broken = row.broken || composition?.broken
          const isDefault = row.isDefault || row.id === data.defaultPresetId
          return h(DisclosureRow, {
            key: row.id, title: row.name || row.id, tag: row.name && row.name !== row.id ? row.id : undefined,
            detail: composition && !broken ? `${composition.rows.length} 个插件` : undefined,
            badge: broken ? '故障' : isDefault ? '默认' : undefined,
            tone: broken ? 'attention' : isDefault ? 'info' : 'idle', ...disclose(`preset:${row.id}`),
          },
          row.description && muted(row.description),
          broken ? feedback(broken, true)
            : composition?.rows.length ? h(CompositionModules, { rows: composition.rows })
              : muted(composition ? '这个预设没有插件条目。' : '当前 Host 未提供插件组合明细。'))
        }))
    }

    function WorkspaceRows({ data, sessionList, openSessions }) {
      const disclose = useDisclosure()
      const workspaces = data.workspaces ?? []
      const orphan = data.orphan?.sessionCount > 0 ? data.orphan : null
      if (!data.capabilities.workspaces) return empty('当前 Host 未提供工作区列表。')
      if (!workspaces.length && !orphan) return empty('暂无已登记工作区。')
      const rows = orphan ? [...workspaces, { ...orphan, workspaceId: 'orphan', title: '未登记工作目录', registered: false }] : workspaces
      return h('ul', { className: 'dpt-card', 'aria-label': '工作区健康' }, rows.map(row => {
        const isOrphan = row.workspaceId === 'orphan'
        const folder = row.folder?.state ?? 'unknown'
        const status = isOrphan ? '未登记' : folderLabels[folder] ?? folderLabels.unknown
        const title = workspaceTitle(row) || row.workspaceId || '未命名工作区'
        const recent = (row.sessionIds ?? []).reduce((latest, id) => Math.max(latest, sessionList.byId?.[id]?.updatedAt ?? 0), 0)
        const bytes = row.recordedSizeKnown ? formatBytes(row.recordedBytes)
          : row.recordedBytes > 0 ? `至少 ${formatBytes(row.recordedBytes)}` : '未知'
        return h(DisclosureRow, {
          key: row.workspaceId || row.path, title,
          detail: [`${row.sessionCount} 个会话`, recent > 0 && formatShortTime(recent)].filter(Boolean).join(' · '),
          badge: status, tone: !isOrphan && folder === 'available' ? 'ready' : 'attention',
          ...disclose(row.workspaceId || row.path),
          alwaysActions: button('查看会话', () => openSessions(row.workspaceId, row.activeCount ? 'active' : row.archivedCount ? 'archived' : 'subagent'), { className: 'dpt-row-btn', icon: 'message-square', disabled: !row.workspaceId || !row.sessionCount }),
          'data-environment-workspace': row.workspaceId,
        },
        h(DataFacts, { items: [
          ['未归档', analysisNumber(row.activeCount)], ['已归档', analysisNumber(row.archivedCount)],
          ['子 Agent', analysisNumber(row.childCount)], ['会话存储', bytes],
        ] }),
        row.path && h(PathLine, { value: row.path }),
        isOrphan && muted('这些会话的工作目录没有登记到当前工作区列表。'))
      }))
    }

    function EnvironmentPanel({ dataVersion, sessionList, openSessions, panelCache }) {
      const state = useEnvironmentOverview(dataVersion, panelCache)
      const [view, setView] = useState('presets')
      const { data } = state
      return h('div', { className: 'dpt-panel', 'aria-busy': state.loading },
        h('div', { className: 'dpt-toolbar' },
          h(Segmented, { label: '环境视图', value: view, onChange: setView, items: [
            { value: 'presets', label: 'Agent 预设', count: data?.presets?.length },
            { value: 'workspaces', label: '工作区健康', count: data ? (data.workspaces?.length ?? 0) + (data.orphan?.sessionCount > 0 ? 1 : 0) : null },
          ] }),
          iconButton('刷新环境概览', 'refresh-cw', () => state.reload(), { disabled: state.loading, iconClass: state.loading ? 'dpt-spin' : '' })),
        state.error && feedback(state.error, true),
        !data && state.loading && skeleton('正在读取环境概览…', 4),
        data && (view === 'presets' ? h(PresetRows, { data, sessionList }) : h(WorkspaceRows, { data, sessionList, openSessions })))
    }

    // Keep hidden pages out of host-store updates. On return they receive the latest props in one render.
    const TabPanel = React.memo(function TabPanel({ active, children }) {
      return h('div', { className: 'dpt-tab-panel', hidden: !active }, children)
    }, (previous, next) => !previous.active && !next.active)

    function PowerTools({ useSessions, useWorkspaces, navigation, refresh, t, overviewCache, panelCache, embedded = false }) {
      const [tab, setTab] = useState('overview')
      const [visited, setVisited] = useState(() => new Set(['overview']))
      const [reportRevision, setReportRevision] = useState(0)
      const [workspaceRequest, setWorkspaceRequest] = useState(null)
      const rootRef = useRef(null)
      const tabScroll = useRef(new Map())
      const select = id => {
        if (id === tab) return
        const container = embedded ? scrollContainerFor(rootRef.current) : rootRef.current
        if (container) tabScroll.current.set(tab, container.scrollTop)
        setVisited(previous => previous.has(id) ? previous : new Set(previous).add(id))
        setTab(id)
      }
      useLayoutEffect(() => {
        const saved = tabScroll.current.get(tab)
        // The host owns scrolling around the embedded toolbox. Keep its position on first visit.
        if (embedded && saved === undefined) return
        const container = embedded ? scrollContainerFor(rootRef.current) : rootRef.current
        if (container) container.scrollTop = saved ?? 0
      }, [embedded, tab])
      const sessionList = useSessions(identity)
      const workspaceList = useWorkspaces(identity)
      const host = useHostStatus()
      const toast = useToast()
      const panel = (id, component, props) => visited.has(id) && h(TabPanel, {
        key: id, active: tab === id,
      }, h(component, { ...props, active: tab === id }))
      const controls = h('div', { className: 'dpt-controls' },
        h('nav', { className: 'dpt-nav', 'aria-label': '工具箱功能' },
          [['overview', '概览', 'layout-grid'], ['sessions', '会话', 'message-square'], ['environment', '环境', 'folder'], ['mcp', 'MCP', 'plug'], ['skills', 'Skill', 'wand-sparkles'], ['tasks', '任务与调度', 'clock']].map(([id, label, icon]) =>
            button(label, () => select(id), { key: id, icon, className: 'dpt-tab', 'aria-pressed': tab === id }))),
        panel('overview', OverviewPanel, { sessionList, navigation, dataVersion: reportRevision, overviewCache }),
        panel('sessions', SessionPanel, { sessionList, workspaceList, navigation, refresh, host, toast, t, workspaceRequest,
          onDataChanged: () => setReportRevision(value => value + 1),
        }),
        panel('environment', EnvironmentPanel, { dataVersion: reportRevision, sessionList, panelCache,
          openSessions: (id, view) => { setWorkspaceRequest({ id, view }); select('sessions') },
        }),
        panel('mcp', McpPanel, { host, toast, panelCache }),
        panel('skills', SkillsPanel, { sessionList, workspaceList, navigation, host, toast, t, panelCache }),
        panel('tasks', TasksPanel, { sessionList, navigation, host, toast, panelCache }),
        toast.node)
      const stylesheet = h('style', null, css)
      if (embedded) return h('div', { ref: rootRef, className: 'dpt dpt-inline' }, stylesheet, controls)
      return h('main', { ref: rootRef, className: 'dpt dpt-page' }, stylesheet, h('div', { className: 'dpt-page-inner' },
        h('header', { className: 'dpt-page-head' },
          h('div', { className: 'dpt-page-icon' }, h(PowerToolsIcon, { size: 18 })), h('h1', null, '工具箱')),
        controls))
    }

    function PowerToolsConfig(props) {
      return props.view === 'page' ? h(PowerTools, { ...props, embedded: true }) : null
    }

    function Enhance({ useInput, inputActions, sessionId }) {
      const input = useInput(identity)
      const [requesting, setRequesting] = useState(false)
      const [undo, setUndo] = useState(null)
      const [error, setError] = useState('')
      const [sendClass, setSendClass] = useState('')
      const pending = useRef(null)
      const rootRef = useRef(null)
      const draft = input?.draft ?? ''
      const plain = input?.phase === 'plain' && !input?.occurrences?.length
      const allowed = plain && draft.trim() && !/^\s*\/\S/.test(draft) && typeof inputActions?.insertText === 'function'

      useLayoutEffect(() => {
        const root = rootRef.current
        const card = root.closest('[data-composer-card]')
        // The host marks the primary action with aria-busy on both release lines.
        const primaryButton = ':scope > button[aria-busy]:not(.dpt-composer-action)'
        let toolbar = root.parentElement
        while (toolbar && toolbar !== card && !toolbar.querySelector(primaryButton)) toolbar = toolbar.parentElement
        if (!toolbar || toolbar === card) return
        const sync = () => setSendClass(toolbar.querySelector(primaryButton)?.className ?? '')
        const observer = new MutationObserver(sync)
        observer.observe(toolbar, { childList: true })
        sync()
        return () => observer.disconnect()
      }, [])

      useEffect(() => () => { pending.current?.abort(); pending.current = null }, [sessionId])
      useEffect(() => { setError('') }, [input?.draftRev, sessionId])
      useEffect(() => {
        if (pending.current && (pending.current.revision !== input?.draftRev || !plain || pending.current.sessionId !== sessionId)) {
          pending.current.abort(); pending.current = null; setRequesting(false)
        }
        if (undo && (undo.revision !== input?.draftRev || !plain || undo.sessionId !== sessionId)) setUndo(null)
      }, [input?.draftRev, plain, sessionId, undo])

      function focusComposer() {
        const card = rootRef.current?.closest('[data-composer-card]')
        const editor = card?.querySelector('[contenteditable="true"][role="textbox"]')
        if (editor instanceof HTMLElement) editor.focus()
      }

      async function enhance() {
        if (!allowed || pending.current) return
        const controller = new AbortController()
        const revision = inputActions.captureInsertion().draftRev
        if (revision !== input.draftRev) return
        const active = { revision, sessionId, abort: () => controller.abort() }
        pending.current = active
        setError(''); setRequesting(true)
        try {
          const result = await request('enhance', { draft, sessionId }, AbortSignal.any([controller.signal, AbortSignal.timeout(48_000)]))
          if (pending.current === active && inputActions.captureInsertion().draftRev === revision) {
            if (inputActions.insertText(result.text, { start: 0, end: draft.length, draftRev: revision })) {
              const nextRev = inputActions.captureInsertion().draftRev
              setUndo({
                sessionId, revision: nextRev, original: draft, enhanced: result.text,
                model: result.model, contextTurns: result.contextTurns ?? 0,
              })
              focusComposer()
            } else setError('草稿已变化，请重新增强。')
          }
        } catch (error) {
          if (pending.current === active && !controller.signal.aborted) setError(error.message)
        } finally {
          if (pending.current === active) { pending.current = null; setRequesting(false) }
        }
      }

      function revert() {
        if (!undo || undo.sessionId !== sessionId) return
        if (plain && undo.revision === inputActions.captureInsertion().draftRev && draft === undo.enhanced) {
          inputActions.insertText(undo.original, { start: 0, end: undo.enhanced.length, draftRev: undo.revision })
          focusComposer()
        }
        setUndo(null)
      }

      const keepFocus = e => e.preventDefault()
      const actionClass = 'dpt-composer-action ' + (sendClass || 'dpt-composer-action--fallback')

      return h('div', { ref: rootRef, className: 'dpt dpt-composer' }, h('style', null, css),
        feedback(error, true, () => setError('')),
        undo && h('button', {
          type: 'button', className: actionClass + ' dpt-composer-undo', 'aria-label': '撤销增强',
          title: undo.model
            ? `撤销增强（已由 ${undo.model} 改写${undo.contextTurns > 0 ? `，参考最近 ${undo.contextTurns} 条上下文` : ''}）`
            : '撤销增强',
          onMouseDown: keepFocus, onClick: revert,
        }, h(Icon, { name: 'undo', size: 16 })),
        requesting
          ? h('button', {
            type: 'button', className: actionClass, 'aria-label': '取消增强', title: '取消增强',
            'aria-busy': true, onMouseDown: keepFocus,
            onClick: () => { pending.current?.abort(); pending.current = null; setRequesting(false) },
          }, h(Icon, { name: 'loader', size: 16, className: 'dpt-spin dpt-enhance-spinner' }))
          : h('button', {
            type: 'button', className: actionClass, 'aria-label': '增强',
            title: '使用当前主对话模型结合近期上下文改写草稿', disabled: !allowed,
            onMouseDown: keepFocus, onClick: enhance,
          }, h(Icon, { name: 'enhance', size: 16 })))
    }

    function EnhanceSlot(props) {
      if (!props.useInput || !props.inputActions || !props.sessionId) return null
      return h(React.Fragment, null,
        h(Enhance, { key: props.sessionId, ...props }),
        h(TeamWarmer, { key: `${props.sessionId}:warm`, sessionId: props.sessionId, teamViews: props.teamViews }))
    }

    function SidebarSessionDelete({ target, close, refresh, notify, t }) {
      const { sessionId, displayTitle } = target
      const [preview, setPreview] = useState(null)
      const [status, run, dismiss] = useAction()
      useEffect(() => {
        const abort = new AbortController()
        request('sessions', { action: 'list' }, abort.signal).then(({ sessions }) => {
          if (!abort.signal.aborted) setPreview({ row: sessions.find(row => row.id === sessionId) })
        }).catch(error => {
          if (!abort.signal.aborted) setPreview({ error: error.message })
        })
        return () => abort.abort()
      }, [sessionId])

      const row = preview?.row
      const subagents = row?.descendantSubagentIds.length ?? 0
      const error = preview?.error || (preview && !row ? t('missing') : '')
        || (row && !row.deletable ? (row.deleteBlocker ? t(row.deleteBlocker) : row.deleteReason || t('blocked')) : '')
      function confirm() {
        return run(async () => {
          const result = await request('sessions', { action: 'delete', sessionId, confirm: sessionId })
          const copyRecovery = {
            label: t('copyRecovery'), failureLabel: t('copyFailed'),
            run: async () => { if (!await writeClipboard(result.recovery)) throw new Error(t('copyFailed')) },
          }
          try {
            await refresh()
            notify(t('deleted'), true, copyRecovery)
          } catch {
            notify(t('refreshFailed'), false, copyRecovery)
          }
          close()
        })
      }
      return h(Modal, { title: t('deleteTitle', { title: displayTitle || t('untitled') }), close, closeLabel: t('close'), busy: status.busy },
        h('div', { className: 'dpt-form' },
          h('div', { className: 'dpt-drawer-facts' }, h('span', null, t('sessionId'), code(sessionId))),
          !preview && h('p', { role: 'status' }, t('checking')),
          status.busy && h('p', { role: 'status' }, t('deleting')),
          error && feedback(error, true),
          row?.deletable && h('p', null, t('recovery')),
          subagents > 0 && h('p', null, t('subagents', { count: subagents })),
          feedback(status.message, status.error, dismiss),
          h('div', { className: 'dpt-actions' },
            button(t('cancel'), close, { 'data-dpt-initial-focus': true, disabled: status.busy }),
            button(t('confirm'), confirm, { icon: 'trash', className: 'dpt-danger', disabled: status.busy || !row?.deletable, 'aria-busy': status.busy }))))
    }

    function SessionOverlay({ deletion, refresh, notify, t }) {
      const target = useSyncExternalStore(deletion.subscribe, deletion.getSnapshot)
      return target && h(SidebarSessionDelete, { key: target.sessionId, target, close: () => deletion.set(null), refresh, notify, t })
    }

    const contextPercent = new Intl.NumberFormat(undefined, { style: 'percent', maximumFractionDigits: 1 })
    function contextShare(ratio) {
      return ratio > 0 && ratio < 0.001 ? '<0.1%' : contextPercent.format(ratio)
    }
    function contextCount(value) {
      return Number.isSafeInteger(value) && value >= 0 ? value : null
    }

    function ContextWindow({ pressure, t }) {
      const projected = contextCount(pressure?.projectedTokens)
      const used = projected ?? contextCount(pressure?.pressureTokens)
      const capacity = contextCount(pressure?.contextWindow) || null
      const ratio = used !== null && capacity !== null ? used / capacity : null
      const metric = (label, value) => h('div', { key: label }, h('dt', null, t(label)),
        h('dd', { title: `${analysisNumber(value)} Token` }, formatTokens(value), ' ', h('small', null, 'Token')))
      return h('section', { className: 'dpt-context-card', 'aria-label': t('contextWindow') },
        h('h2', null, t('contextWindow')),
        h('div', { className: 'dpt-context-occupancy' },
          ratio !== null && h('div', { className: 'dpt-context-gauge' },
            h('svg', { viewBox: '0 0 100 100', 'aria-hidden': true },
              h('circle', { cx: 50, cy: 50, r: 42, fill: 'none', stroke: 'var(--dpt-module)', strokeWidth: 10 }),
              h('circle', { cx: 50, cy: 50, r: 42, pathLength: 100, fill: 'none', stroke: chartColor.blue, strokeWidth: 10,
                strokeDasharray: `${Math.min(ratio, 1) * 100} 100`, transform: 'rotate(-90 50 50)' })),
            h('strong', null, contextShare(ratio)), h('span', null, t('contextUsed'))),
          h('dl', { className: 'dpt-context-metrics' },
            used !== null && metric(projected !== null ? 'contextEstimate' : 'contextReported', used),
            ratio !== null && metric(used > capacity ? 'contextExcess' : 'contextRemaining', Math.abs(capacity - used)),
            capacity !== null && metric('contextLimit', capacity))),
        used === null && h('p', { className: 'dpt-context-note' }, t('contextEmpty')),
        used !== null && capacity === null && h('p', { className: 'dpt-context-note' }, t('contextUnknownLimit')))
    }

    function ContextComposition({ breakdown, t }) {
      const parts = [
        ['contextSystem', contextCount(breakdown?.systemTokens), chartColor.violet],
        ['contextTools', contextCount(breakdown?.toolsTokens), chartColor.teal],
        ['contextMessages', contextCount(breakdown?.messageTokens), chartColor.blue],
      ]
      const total = parts.every(([, value]) => value !== null) ? parts.reduce((sum, [, value]) => sum + value, 0) : null
      return h('section', { className: 'dpt-context-card', 'aria-label': t('contextComposition') },
        h('h2', null, t('contextComposition')),
        total === null ? h('p', { className: 'dpt-context-note' }, t('contextNoParts')) : h(React.Fragment, null,
          h('p', { className: 'dpt-context-caption' }, t('contextPartsTotal', { count: formatTokens(total) })),
          h('dl', { className: 'dpt-context-ranks' }, parts.sort((a, b) => b[1] - a[1]).map(([label, value, color]) => {
            const ratio = total > 0 ? value / total : 0
            return h('div', { key: label, className: 'dpt-context-rank' },
              h('dt', null, t(label)), h('dd', { className: 'dpt-context-caption', title: `${t('contextEstimatedTokens')} · ${analysisNumber(value)}` }, `≈${formatTokens(value)}`),
              h('dd', { title: t('contextShare') }, total > 0 ? contextShare(ratio) : '—'),
              h('dd', { className: 'dpt-context-rank-track', 'aria-hidden': true }, h('span', { style: { width: `${ratio * 100}%`, '--part': color } })))
          }))))
    }

    function ContextHistory({ history, t, selectedRequest, onSelect }) {
      const [preview, setPreview] = useState(null)
      const samples = history?.samples ?? []
      const first = (history?.totalRequests ?? samples.length) - samples.length + 1
      const latest = first + samples.length - 1
      const active = preview ?? selectedRequest
      const current = active != null && active >= first && active <= latest ? active : latest
      const select = n => { setPreview(null); onSelect(n) }
      const sample = samples[current - first]
      const valueText = sample => sample.pressureTokens === null ? t('contextMissingSample') : `${analysisNumber(sample.pressureTokens)} Token`
      const requestLabel = n => t('contextRequest', { n })
      const turnLabel = sample => sample.turn == null ? null : t('contextTurn', { n: sample.turn })
      const readings = samples.filter(item => item.pressureTokens !== null)
      const maximum = Math.max(1, ...readings.map(item => item.pressureTokens))
      const power = 10 ** Math.floor(Math.log10(maximum))
      const ceiling = [1, 2, 4, 6, 8, 10].find(step => step * power >= maximum) * power
      // Each request has one equal-width hit target. Missing measurements break the line.
      const x = index => (index + 0.5) / samples.length * 100
      const y = value => 100 - value / ceiling * 100
      const segments = []
      samples.forEach(({ pressureTokens }, i) => {
        if (pressureTokens === null) return
        if (i === 0 || samples[i - 1].pressureTokens === null) segments.push([])
        segments.at(-1).push([x(i), y(pressureTokens)])
      })
      const fillId = React.useId()
      return h('section', { className: 'dpt-context-card dpt-context-series', 'aria-label': t('contextHistory') },
        h('div', { className: 'dpt-context-series-head' }, h('div', null, h('h2', null, t('contextHistory')),
          h('p', { className: 'dpt-context-caption' }, t('contextHistoryInfo'))),
        sample && h('div', { className: 'dpt-context-sample' },
          h('div', { className: 'dpt-context-sample-value' },
            h('span', { className: 'dpt-context-caption' }, [current === latest && t('contextLatest'), requestLabel(current), turnLabel(sample)].filter(Boolean).join(' · ')),
            h('strong', null, valueText(sample))),
          samples.length > 1 && readings.length > 0 && h('span', { className: 'dpt-context-stepper' },
            h('button', { type: 'button', 'aria-label': t('contextPrevious'), disabled: current <= first, onClick: () => select(current - 1) }, '‹'),
            h('button', { type: 'button', 'aria-label': t('contextNext'), disabled: current >= latest, onClick: () => select(current + 1) }, '›')))),
        readings.length === 0 ? h('p', { className: 'dpt-context-note' }, t('contextHistoryEmpty')) : h(React.Fragment, null,
          h('div', { className: 'dpt-context-chart' },
            h('div', { className: 'dpt-context-yaxis', 'aria-hidden': true }, [ceiling, ceiling / 2, 0].map(v => h('span', { key: v, style: { top: `${y(v)}%` } }, formatTokens(v)))),
            h('div', { className: 'dpt-context-plot' },
              h('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true },
                h('defs', null, h('linearGradient', { id: fillId, x1: 0, y1: 0, x2: 0, y2: 1 },
                  h('stop', { offset: '0%', stopColor: chartColor.blue, stopOpacity: .19 }), h('stop', { offset: '100%', stopColor: chartColor.blue, stopOpacity: 0 }))),
                [0, 50, 100].map(v => h('line', { key: v, x1: 0, x2: 100, y1: v, y2: v, stroke: 'var(--dpt-line)', strokeDasharray: v === 100 ? undefined : '3 4', vectorEffect: 'non-scaling-stroke' })),
                segments.filter(points => points.length > 1).map(points => {
                  const path = points.map(point => point.join(',')).join(' ')
                  return h('g', { key: points[0][0] },
                    h('polygon', { points: `${points[0][0]},100 ${path} ${points.at(-1)[0]},100`, fill: `url(#${fillId})` }),
                    h('polyline', { points: path, fill: 'none', stroke: chartColor.blue, strokeWidth: 2.5, strokeLinejoin: 'round', vectorEffect: 'non-scaling-stroke' }))
                })),
              samples.map((item, i) => {
                const n = first + i
                const label = [requestLabel(n), turnLabel(item), valueText(item)].filter(Boolean).join(' · ')
                return h('button', { key: n, type: 'button', 'aria-label': label, 'aria-pressed': n === selectedRequest, title: label,
                  style: { left: `${i / samples.length * 100}%`, width: `${100 / samples.length}%` },
                  onFocus: () => setPreview(n), onMouseEnter: () => setPreview(n), onMouseLeave: () => setPreview(null), onBlur: () => setPreview(null), onClick: () => select(n) },
                  item.pressureTokens !== null && h('span', { className: 'dpt-context-dot', 'data-selected': n === current ? '' : undefined,
                    style: { left: '50%', top: `${y(item.pressureTokens)}%` } }))
              })),
            h('div', { className: 'dpt-context-xaxis', 'aria-hidden': true }, samples.map((_, i) =>
              (i === 0 || i === samples.length - 1 || (samples.length >= 5 && i === Math.floor(samples.length / 2))) &&
                h('span', { key: i, style: { left: `${x(i)}%`, transform: samples.length < 8 ? undefined : i === 0 ? 'none' : i === samples.length - 1 ? 'translateX(-100%)' : undefined } }, requestLabel(first + i))))),
          readings.length === 1 && h('p', { className: 'dpt-context-note' }, t('contextSingle'))))
    }

    function ContextRequestComparison({ history, t, selectedRequest, onSelect }) {
      const samples = history?.samples ?? []
      const stats = history?.requestStats
      const reported = Number.isSafeInteger(stats?.reportedCount) ? stats.reportedCount : samples.filter(item => Number.isSafeInteger(item?.pressureTokens) && item.pressureTokens >= 0).length
      const total = Number.isSafeInteger(stats?.sampleCount) ? stats.sampleCount : samples.length
      const requestLabel = request => t('contextRequest', { n: request })
      const valueText = value => value === null || value === undefined ? t('contextMissingSample') : `${analysisNumber(value)} Token`
      const metric = (label, value, request) => h('div', { key: label }, h('dt', null, t(label)),
        h('dd', { title: value == null ? undefined : valueText(value) }, value == null ? '—' : analysisNumber(value),
          h('small', null, request == null ? 'Token' : `Token · ${requestLabel(request)}`)))
      const isSelected = request => selectedRequest === request
      const largestChange = stats?.largestChange ?? null
      return h('section', { className: 'dpt-context-card dpt-context-comparison', 'aria-label': t('contextComparison') },
        h('div', null, h('h2', null, t('contextComparison')), h('p', { className: 'dpt-context-caption' }, t('contextComparisonInfo', { count: analysisNumber(total) }))),
        reported === 0 ? h('p', { className: 'dpt-context-note' }, t('contextNoComparison')) : h(React.Fragment, null,
          h('dl', { className: 'dpt-context-comparison-metrics' },
            metric('contextLatestValue', stats?.latest ?? null, stats?.latestRequest),
            metric('contextMinimum', stats?.minimum ?? null, stats?.minimumRequest),
            metric('contextMaximum', stats?.maximum ?? null, stats?.maximumRequest),
            metric('contextAverage', stats?.average ?? null),
            metric('contextVariation', stats?.variation ?? null),
            h('div', null, h('dt', null, t('contextCoverage')),
              h('dd', null, stats?.coverage == null ? '—' : contextShare(stats.coverage),
                h('small', null, t('contextReportedCount', { reported: analysisNumber(reported), total: analysisNumber(total) }))))),
          h('ul', { className: 'dpt-context-comparison-links' },
            stats?.maximumRequest != null && h('li', { key: 'maximum' },
              h('button', { type: 'button', 'aria-label': `${t('contextLargest')} · ${t('contextSelectRequest', { request: stats.maximumRequest })}`, 'aria-pressed': isSelected(stats.maximumRequest), onClick: () => onSelect(stats.maximumRequest) }, t('contextLargest')),
              h('strong', null, valueText(stats.maximum))),
            largestChange ? h('li', { key: 'change' },
              h('button', { type: 'button', 'aria-label': `${t('contextLargestChange')} · ${t('contextSelectRequest', { request: largestChange.toRequest })}`, 'aria-pressed': isSelected(largestChange.toRequest), onClick: () => onSelect(largestChange.toRequest) }, t('contextLargestChange')),
              h('strong', null, `${analysisNumber(largestChange.delta)} Token`),
              h('small', null, t('contextChangeBetween', { from: valueText(largestChange.from), to: valueText(largestChange.to) })))
              : h('li', { key: 'change' }, h('span', { className: 'dpt-context-caption' }, t('contextLargestChange')), h('small', null, t('contextNoChange'))))))
    }

    function ContextRequestPair({ history, t }) {
      const [selectedRequest, setSelectedRequest] = useState(null)
      const samples = history?.samples ?? []
      const total = history?.totalRequests ?? samples.length
      const first = total - samples.length + 1
      const current = selectedRequest != null && selectedRequest >= first && selectedRequest <= total
        ? selectedRequest : history?.requestStats?.latestRequest ?? total
      return h('div', { className: 'dpt-context-pair' },
        h(ContextHistory, { history, t, selectedRequest: current, onSelect: setSelectedRequest }),
        h(ContextRequestComparison, { history, t, selectedRequest: current, onSelect: setSelectedRequest }))
    }

    const contextCostStyles = `
    .dpt-context-costs { container-type: inline-size; min-width: 0; padding: 17px 20px; border: 1px solid var(--dpt-line); border-radius: 14px; background: var(--dsw-alias-bg-base); font-variant-numeric: tabular-nums; }
    .dpt-context-costs-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
    .dpt-context-costs-head h2 { margin: 0; font-weight: 600; }
    .dpt-context-costs-head p { margin: 3px 0 0; }
    .dpt-context-cost-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-top: 12px; }
    .dpt-context-cost-card { min-width: 0; padding: 12px; border: 1px solid var(--dpt-line); border-radius: 10px; }
    .dpt-context-cost-card h3 { margin: 0 0 10px; font-size: 13px; font-weight: 600; }
    .dpt-context-cost-card .dpt-share-layout { grid-template-columns: minmax(78px, .52fr) minmax(0, 1fr); gap: 12px; align-items: start; }
    .dpt-context-cost-card .dpt-workspace-ring { max-width: 106px; }
    .dpt-context-cost-card .dpt-share-total { font-size: clamp(13px, 4.5cqi, 20px); }
    .dpt-context-cost-card .dpt-share-legend { gap: 5px; }
    .dpt-context-cost-card .dpt-share-legend li { font-size: 12px; gap: 1px 5px; }
    .dpt-context-cost-card .dpt-share-amount { font-size: 11px; }
    @container (min-width: 780px) {
      .dpt-context-cost-card .dpt-share-legend li { grid-template-columns: 8px minmax(0, 1fr) auto auto; }
      .dpt-context-cost-card .dpt-share-amount { grid-column: 3; grid-row: 1; text-align: end; }
      .dpt-context-cost-card .dpt-share-legend strong { grid-column: 4; grid-row: 1; text-align: end; min-width: 5ch; }
    }
    .dpt-context-cost-rate { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin: 10px 0 0; padding-top: 8px; border-top: 1px solid var(--dpt-line); font-size: 12px; }
    .dpt-context-cost-rate strong { color: var(--dpt-accent); font-size: 14px; }
    .dpt-context-cost-notes { display: grid; gap: 3px; margin: 11px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; }
    .dpt-context-cost-note { margin: 0; }
    .dpt-context-cost-status { margin: 10px 0 0; color: var(--dsw-alias-label-secondary); font-size: 12px; }
    @container (max-width: 620px) { .dpt-context-cost-grid { grid-template-columns: minmax(0, 1fr); } }
    @container (max-width: 280px) { .dpt-context-cost-card .dpt-share-layout { grid-template-columns: 1fr; } .dpt-context-cost-card .dpt-workspace-ring { width: 96px; } }
    `


    function ContextSessionCosts({ sessionId, revision, t, cache }) {
      const [refresh, setRefresh] = useState(0)
      const [state, setState] = useState(() => ({ sessionId, data: cache?.get(sessionId) ?? null, loading: false, error: null }))

      useEffect(() => {
        if (typeof sessionId !== 'string' || !sessionId) {
          setState({ sessionId, data: null, loading: false, error: null })
          return undefined
        }
        const controller = new AbortController()
        let current = true
        const cached = cache?.get(sessionId) ?? null
        setState(previous => previous.sessionId === sessionId
          ? { ...previous, loading: true, error: null }
          : { sessionId, data: cached, loading: !cached, error: null })
        request('session-analysis', { action: 'costs', sessionId }, controller.signal).then(value => {
          if (!current) return
          if (cache) {
            cache.delete(sessionId)
            cache.set(sessionId, value)
            while (cache.size > 24) cache.delete(cache.keys().next().value)
          }
          setState({ sessionId, data: value, loading: false, error: null })
        }).catch(error => {
          if (!current || error?.name === 'AbortError') return
          setState(previous => previous.sessionId === sessionId
            ? { ...previous, loading: false, error: error?.message || t('contextCostReadFailed') }
            : { sessionId, data: null, loading: false, error: error?.message || t('contextCostReadFailed') })
        })
        return () => { current = false; controller.abort() }
      }, [sessionId, revision, refresh])

      const sameSession = state.sessionId === sessionId
      const data = sameSession ? state.data : null
      const token = data?.tokenBreakdown
      const timing = data?.timingBreakdown
      const buckets = token?.buckets ?? {}
      const tokenTotal = Number.isFinite(token?.totalTokens) && token.totalTokens > 0 ? token.totalTokens : null
      const timingTotal = Number.isFinite(timing?.totalMs) && timing.totalMs > 0 ? timing.totalMs : null
      const tokenSegments = chartSegments(buckets, tokenCategories, t)
      if (tokenTotal && !tokenSegments.length) tokenSegments.push({ label: t('contextCostUnattributed'), value: tokenTotal, color: chartColor.neutral })
      const timeSegments = timingSegments(timing, t)
      if (timingTotal && !timeSegments.length) timeSegments.push({ label: t('contextCostOtherTime'), value: timingTotal, color: chartColor.neutral })

      const cacheReadsComplete = data?.cacheReadsComplete === true
      const knownInput = [buckets.uncachedInput, buckets.cacheRead, buckets.cacheWrite].every(value => Number.isSafeInteger(value) && value >= 0)
        ? buckets.uncachedInput + buckets.cacheRead + buckets.cacheWrite : null
      const cacheHitRate = cacheReadsComplete && token?.missingTotal === 0 && token?.conflicting === 0 && !token?.overflow
        && token?.records > 0 && knownInput > 0 && buckets.unattributed === 0 && buckets.unspecifiedInput === 0
        ? buckets.cacheRead / knownInput : null
      const tokenNotes = []
      if (token?.missingTotal > 0) tokenNotes.push(t('contextCostMissingTokenTotals', { count: analysisNumber(token.missingTotal) }))

      const timeNotes = []
      if (Number.isFinite(data?.turns) && data.turns > 0 && Number.isFinite(data?.timedTurns)) {
        timeNotes.push(t('contextCostTimedCoverage', { timed: analysisNumber(data.timedTurns), total: analysisNumber(data.turns) }))
      }
      if (timing && !timing.modelPhases && timing.modelMs > 0) timeNotes.push(t('contextCostMissingStreamTimes'))

      const sourceNotes = [...tokenNotes, ...timeNotes]

      const renderToken = tokenTotal
        ? h(ShareChart, { segments: tokenSegments, total: tokenTotal, label: t('contextCostTokenComposition'), center: formatTokens(tokenTotal), unit: 'Token',
          format: value => `${formatTokens(value)} Token`, exact: value => `${analysisNumber(value)} Token` })
        : h('p', { className: 'dpt-context-cost-status' }, token?.totalTokens === 0 ? t('contextCostZeroTokens') : t('contextCostNoTokenTotal'))
      const renderTime = timingTotal
        ? h(ShareChart, { segments: timeSegments, total: timingTotal, label: t('contextCostTimeComposition'), center: compactDuration(timingTotal), unit: t('contextCostTimeUnit'),
          format: compactDuration, exact: value => `${analysisNumber(value)} ms` })
        : h('p', { className: 'dpt-context-cost-status' }, data?.timedTurns > 0 ? compactDuration(0) : t('contextCostNoTiming'))

      return h('section', { className: 'dpt-context-costs', 'aria-label': t('contextCostsTitle'), 'aria-busy': state.loading || undefined },
        h('style', null, contextCostStyles),
        h('div', { className: 'dpt-context-costs-head' },
          h('div', null, h('h2', null, t('contextCostsTitle')), h('p', { className: 'dpt-context-caption' }, t('contextCostsSubtitle'))),
          button(t('contextCostRefresh'), () => { if (!state.loading) setRefresh(value => value + 1) }, {
            icon: 'refresh-cw', iconClass: state.loading ? 'dpt-spin' : '', 'aria-disabled': state.loading || undefined,
            title: state.loading ? t('contextCostRefreshing') : undefined })),
        data && h('div', { className: 'dpt-context-cost-grid' },
          h('section', { className: 'dpt-context-cost-card dpt-context-cost-token', 'aria-label': t('contextCostTokenTitle') },
            h('h3', null, t('contextCostTokenTitle')), renderToken,
            cacheHitRate !== null && h('div', { className: 'dpt-context-cost-rate' }, h('span', null, t('contextCostCacheHitRate')), h('strong', null, contextShare(cacheHitRate)))),
          h('section', { className: 'dpt-context-cost-card dpt-context-cost-time', 'aria-label': t('contextCostTimeTitle') },
            h('h3', null, t('contextCostTimeTitle')), renderTime)),
        !data && state.loading && h('p', { className: 'dpt-context-cost-status', role: 'status' }, t('contextCostLoading')),
        state.error && h('p', { className: 'dpt-context-cost-status', role: 'alert' }, state.error),
        data && sourceNotes.length > 0 && h('div', { className: 'dpt-context-cost-notes' }, sourceNotes.map((note, index) => h('p', { key: index, className: 'dpt-context-cost-note' }, note))))
    }

    function ContextOverview({ insights, t }) {
      const metrics = [['turns', 'insightsTurns'], ['steps', 'insightsSteps'], ['assistantReplies', 'insightsReplies'], ['toolCalls', 'insightsCalls']]
      return h('section', { className: 'dpt-context-card dpt-context-overview', 'aria-label': t('insightsOverview') },
        h('h2', null, t('insightsOverview')),
        h('dl', null, metrics.map(([key, label]) => h('div', { key }, h('dt', null, t(label)), h('dd', null, analysisNumber(insights?.[key]))))))
    }

    function ContextToolRanking({ insights, t }) {
      const tools = insights?.topTools?.slice(0, 5) ?? []
      return h('section', { className: 'dpt-context-card', 'aria-label': t('insightsTools') }, h('h2', null, t('insightsTools')),
        tools.length ? h(React.Fragment, null,
          h('p', { className: 'dpt-context-caption' }, t('insightsToolsScope', { count: tools.length, total: analysisNumber(insights.toolCalls) })),
          h('ol', { className: 'dpt-context-tool-list' }, tools.map((tool, index) => h('li', { key: tool.name, className: 'dpt-context-tool-line' },
            h('span', { className: 'dpt-context-tool-name', dir: 'auto' }, tool.name), h('strong', null, t('insightsToolCount', { count: analysisNumber(tool.count) })),
            h('span', { className: 'dpt-context-rank-track', 'aria-hidden': true }, h('span', { style: { width: `${tool.count / tools[0].count * 100}%`, '--part': rankedChartColors[index] } }))))))
          : h('p', { className: 'dpt-context-note' }, t(insights ? 'insightsToolsEmpty' : 'insightsUnavailable')))
    }

    const contextEventLabels = { compaction: 'insightsCompact', prune: 'insightsPrune', injection: 'insightsInject', modelSwitch: 'insightsModel' }
    const contextEventColors = { compaction: chartColor.violet, prune: chartColor.amber, injection: chartColor.teal, modelSwitch: chartColor.blue }
    function ContextEvents({ insights, t }) {
      const events = insights?.recentEvents?.slice(0, 5) ?? []
      return h('section', { className: 'dpt-context-card', 'aria-label': t('insightsEvents') }, h('h2', null, t('insightsEvents')),
        insights && h('div', { className: 'dpt-context-event-counts' }, Object.entries(contextEventLabels).map(([kind, label]) =>
          h('span', { key: kind, className: 'dpt-context-caption' }, h('i', { className: 'dpt-context-event-dot', 'aria-hidden': true, style: { '--part': contextEventColors[kind] } }), t(label),
            h('strong', null, analysisNumber(insights.eventCounts[kind]))))),
        events.length ? h('ol', { className: 'dpt-context-event-list', 'aria-label': t('insightsRecent', { count: events.length }) }, events.map((event, index) => {
          const date = asDate(event.time)
          return h('li', { key: event.seq ?? index },
            h('i', { className: 'dpt-context-event-dot', 'aria-hidden': true, style: { '--part': contextEventColors[event.kind] } }),
            h('span', null, t(contextEventLabels[event.kind])), event.turn != null && h('small', { className: 'dpt-context-caption' }, t('contextTurn', { n: event.turn })),
            date && h('time', { className: 'dpt-context-caption', title: formatTimestampDetails(date), dateTime: date.toISOString() }, date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })))
        })) : h('p', { className: 'dpt-context-note' }, t(insights ? 'insightsEventsEmpty' : 'insightsUnavailable')))
    }

    function ConversationContext({ sessionId, useProjection, t, costCache }) {
      const pressure = useProjection('contextPressure')
      const breakdown = useProjection('contextBreakdown')
      const history = useProjection('dshPowerToolsContextHistory')
      const insights = history?.insights
      const hasTools = Boolean(insights?.topTools?.length)
      const hasEvents = Boolean(insights?.recentEvents?.length)
      return h('section', { className: 'dpt dpt-context-view', 'aria-label': t('contextTab') },
        h('style', null, css + contextStyles),
        h('div', { className: 'dpt-context-grid' }, h(ContextOverview, { insights, t }),
          h('div', { className: 'dpt-context-pair' }, h(ContextWindow, { pressure, t }), h(ContextComposition, { breakdown, t })),
          h(ContextRequestPair, { key: sessionId, history, t }),
          h(ContextSessionCosts, { key: `costs-${sessionId}`, sessionId, revision: `${history?.totalRequests ?? 0}/${history?.insights?.completedTurns ?? 0}`, t, cache: costCache }),
          h('div', { className: 'dpt-context-pair', 'data-stack': hasTools !== hasEvents ? '' : undefined },
            h(ContextToolRanking, { insights, t }), h(ContextEvents, { insights, t }))))
    }

    const teamStyles = `
.dpt-team { display:grid; gap:14px; }
.dpt-team-head, .dpt-team-state-key, .dpt-team-who { display:flex; align-items:center; flex-wrap:wrap; gap:6px 12px; }
.dpt-team-head { justify-content:space-between; margin-bottom:14px; }
.dpt-team-overview-head { flex-wrap:nowrap; }
.dpt-team-overview-head > h2 { flex:none; }
.dpt-team-overview-head > button { flex:none; margin-inline-start:auto; }
.dpt-team-refresh-error { min-width:0; margin-inline-start:auto; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:var(--dpt-danger); font-size:12px; }
.dpt-team-summary { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; align-items:stretch; }
.dpt-team .dpt-team-summary dl { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(84px,100%),1fr)); gap:6px; margin:0; }
.dpt-team-summary dl > div, .dpt-team-status-summary, .dpt-team-facts > div { padding:6px 9px; background:var(--dpt-module); border-radius:6px; overflow-wrap:anywhere; }
.dpt-team-status-summary { align-self:stretch; display:flex; flex-direction:column; justify-content:center; }
.dpt-team-summary dt, .dpt-team-facts dt { color:var(--dsw-alias-label-secondary); font-size:12px; }
.dpt-team-summary dd { font-size:24px; line-height:32px; font-weight:600; }
.dpt-team-meter { display:flex; overflow:hidden; gap:2px; height:9px; margin:6px 0; border-radius:6px; }
.dpt-team-state-key { gap:3px 12px; }
.dpt-team-status { display:inline-flex; align-items:center; gap:5px; white-space:nowrap; font-size:12px; }
.dpt-team-status::before { content:''; width:7px; height:7px; border-radius:50%; background:var(--team-color); }
.dpt-team-main { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; align-items:stretch; }
.dpt-team-side { display:grid; align-content:start; gap:14px; min-width:0; }
.dpt-team-tree-controls, .dpt-team-activity-controls, .dpt-team-detail-actions { display:flex; flex-wrap:wrap; align-items:center; gap:6px; min-width:0; }
.dpt-team-tree-controls { margin-block:8px; }
.dpt-team-detail-actions:not(:empty) { margin-block-start:10px; }
@container (width > 660px) {
  .dpt-team-main[data-collaboration] { grid-template-areas:'tree activity' 'detail side'; }
  .dpt-team-main[data-collaboration] > .dpt-team-tree-card { grid-area:tree; }
  .dpt-team-main[data-collaboration] > .dpt-team-activity { grid-area:activity; }
  .dpt-team-main[data-collaboration] > .dpt-team-detail { grid-area:detail; align-self:start; }
  .dpt-team-main[data-collaboration] > .dpt-team-side { grid-area:side; }
  .dpt-team-main[data-collaboration]:not(:has(> .dpt-team-detail)) > .dpt-team-side { grid-column:1 / -1; }
}
.dpt-team-member-meta { display:block; color:var(--dpt-muted); font-size:11px; line-height:15px; }
.dpt-team-member-label { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; color:var(--dsw-alias-label-secondary); line-height:15px; }
.dpt-team-member .dpt-context-rank-track { display:block; height:3px; margin-top:4px; }
.dpt-team-activity-controls { margin-block:8px; }
.dpt-team-filter { display:inline-flex; align-items:center; gap:5px; min-height:30px; border:1px solid var(--dpt-line); border-radius:7px; color:inherit; background:var(--dpt-entry); padding:2px 8px; cursor:pointer; }
.dpt-team-filter[aria-pressed=true] { border-color:currentColor; background:var(--dpt-module); }
.dpt-team-filter small { color:var(--dpt-muted); }
.dpt-team :is(.dpt-team-timeline, .dpt-team-members) {
  --team-list-cap:288px;
  list-style:none; min-width:0; margin:0; padding:2px;
  block-size:min(var(--team-list-cap), calc(var(--team-list-rows) * var(--team-row-size) + 4px));
  max-block-size:var(--team-list-cap); overflow:auto; scrollbar-gutter:stable; overflow-anchor:none;
}
.dpt-team-members { --team-row-size:70px; }
.dpt-team-tree-card > h2 + .dpt-team-members { margin-block-start:8px; }
.dpt-team-timeline { --team-row-size:53px; display:grid; align-content:start; gap:2px; }
.dpt-team-timeline button { display:grid; grid-template-columns:5ch minmax(0,1fr); align-content:center; min-height:36px; width:100%; gap:1px 8px; text-align:start; color:inherit; border:1px solid transparent; border-radius:7px; background:transparent; padding:4px 7px; cursor:pointer; }
.dpt-team-activity-footer { display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:30px; margin-block-start:4px; }
.dpt-team-activity-footer > p { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dpt-team-active-member { display:flex; align-items:center; gap:6px; min-width:0; max-width:44%; }
.dpt-team-active-member strong { min-width:0; max-width:18ch; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:12px; }
.dpt-team-event-detail .dpt-team-head { margin:0; }
.dpt-team-timeline button:hover, .dpt-team-timeline button[aria-pressed=true] { background:var(--dpt-module); }
.dpt-team-timeline button[aria-pressed=true] { border-color:var(--dpt-accent); }
.dpt-team-event-route { display:flex; flex-wrap:wrap; gap:2px 5px; align-items:baseline; min-width:0; overflow-wrap:anywhere; }
.dpt-team-event-route .dpt-team-status { flex:none; margin-inline-end:2px; }
.dpt-team-event-route strong { min-width:0; font-weight:500; }
.dpt-team-event-summary { grid-column:2; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dpt-team-event-detail { display:grid; gap:8px; }
.dpt-team-event-participants { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; }
.dpt-team-event-party { display:grid; align-content:start; justify-items:start; gap:3px; padding:7px 8px; background:var(--dpt-module); border-radius:7px; overflow-wrap:anywhere; }
.dpt-team .dpt-team-event-text { white-space:pre-wrap; overflow-wrap:anywhere; overflow:auto; max-height:190px; }
.dpt-team-event-detail [role=alert] { color:var(--dpt-danger); }
.dpt-team-main:not([data-collaboration]):not(:has(> .dpt-team-side)) { grid-template-columns:minmax(0,1fr); }
.dpt-team-detail > .dpt-team-who, .dpt-team .dpt-team-usage-card > .dpt-context-caption { margin-block-start:6px; }
.dpt-team :is(.dpt-team-detail, .dpt-team-event-detail):focus-visible { outline:var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dpt-accent)); outline-offset:-2px; }
.dpt-team-member { position:relative; padding-inline-start:min(calc(var(--depth) * 18px), 16%); }
.dpt-team-member[data-child]::before { content:''; position:absolute; inset-inline-start:calc(min(var(--depth) * 18px, 16%) - 12px); top:0; height:22px; width:11px; border-inline-start:1px solid var(--dpt-line); border-bottom:1px solid var(--dpt-line); border-end-start-radius:4px; }
.dpt-team-member button { display:flex; width:100%; align-items:flex-start; gap:8px; text-align:start; color:inherit; background:transparent; border:1px solid transparent; border-radius:8px; padding:5px 7px; cursor:pointer; }
.dpt-team-member button > .dpt-team-status { line-height:18px; }
.dpt-team-member button > .dpt-team-node-icon { align-self:center; }
.dpt-team-member button:hover { background:var(--dpt-module); }
.dpt-team-member button[aria-pressed=true] { border-color:color-mix(in srgb,var(--dpt-accent) 40%,transparent); background:color-mix(in srgb,var(--dpt-accent) 8%,var(--dpt-entry)); }
.dpt-team-identity { flex:1; min-width:0; line-height:18px; overflow-wrap:anywhere; }
.dpt-team-node-icon { display:grid; place-items:center; flex:0 0 26px; height:26px; border-radius:7px; color:var(--dpt-accent); background:var(--dpt-module); }
.dpt .dpt-team-search { flex:1 1 110px; min-width:0; }
.dpt-team-detail { container: dpt-team-detail / inline-size; }
.dpt-team .dpt-team-facts { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin:10px 0 0; }
.dpt-team-facts .dpt-team-fact-wide { grid-column:1 / -1; }
@container dpt-team-detail (min-width: 368px) {
  .dpt-team .dpt-team-facts { grid-template-columns:repeat(3,minmax(0,1fr)); }
  .dpt-team-fact-wide { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,2fr); align-items:baseline; gap:8px; }
}
.dpt-team-facts dd { font-weight:500; }
.dpt-team-usage-card .dpt-team-meter { margin-block:10px; }
.dpt-team .dpt-team-usage-rows { margin:0; }
.dpt-team-usage-rows > div { display:grid; grid-template-columns:minmax(0,1fr) auto minmax(5ch,auto); align-items:baseline; column-gap:8px; border-top:1px solid var(--dpt-line); padding-block:5px; }
.dpt-team-usage-rows dt { display:flex; align-items:baseline; gap:6px; min-width:0; overflow-wrap:anywhere; }
.dpt-team-usage-rows dt::before { content:''; flex:0 0 7px; height:7px; border-radius:50%; background:var(--team-color); }
.dpt-team-usage-rows dd { text-align:end; white-space:nowrap; font-size:12px; }
.dpt-team-usage-rows dd:last-child { font-weight:600; }
.dpt-team-who strong, .dpt-team-task { overflow-wrap:anywhere; }
.dpt-team-board { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:12px; }
.dpt-team-lane { border-top:3px solid var(--team-color); padding-top:7px; }
.dpt-team-lane-head { display:flex; align-items:baseline; justify-content:space-between; gap:8px; margin-block-end:6px; }
.dpt-team-lane ul { list-style:none; padding:0; max-height:240px; overflow:auto; }
.dpt-team-task { border-top:1px solid var(--dpt-line); padding-block:7px; }
.dpt-team-task small { display:block; color:var(--dsw-alias-label-secondary); }
@container (max-width: 660px) {
  .dpt-team, .dpt-team-main, .dpt-team-side, .dpt-team-summary { gap:10px; }
  .dpt-team-summary, .dpt-team-main, .dpt-team-board { grid-template-columns:minmax(0,1fr); }
  .dpt-team :is(.dpt-team-timeline, .dpt-team-members) { --team-list-cap:310px; }
}
`
    const teamStatuses = {
      running: ['teamRunning', chartColor.green], inactive: ['teamInactive', chartColor.neutral],
      unavailable: ['teamUnavailable', chartColor.amber], corrupt: ['teamCorrupt', chartColor.coral],
      unsupported: ['teamUnsupported', chartColor.violet], unknown: ['teamUnknown', chartColor.blue],
    }
    const taskColumns = [['pending', 'teamPending', chartColor.neutral], ['in_progress', 'teamInProgress', chartColor.blue], ['completed', 'teamCompleted', chartColor.green]]
    function teamStatus(status, t, count) {
      const [label, color] = teamStatuses[status] ?? teamStatuses.unknown
      return h('span', { className: 'dpt-team-status', style: { '--team-color': color } }, t(label), count != null && h('strong', null, analysisNumber(count)))
    }

    function teamTokenDistribution(members, t) {
      const known = members.filter(member => Number.isSafeInteger(member.tokens) && member.tokens >= 0)
      const ranked = known.filter(member => member.tokens > 0).sort((a, b) => b.tokens - a.tokens)
      const total = ranked.reduce((sum, member) => sum + member.tokens, 0)
      const segments = ranked.slice(0, 4).map((member, index) => ({ id: member.id, name: member.name, value: member.tokens, color: rankedChartColors[index] }))
      if (ranked.length > segments.length) segments.push({ id: null, name: t('teamOthers'), color: chartColor.neutral,
        value: ranked.slice(segments.length).reduce((sum, member) => sum + member.tokens, 0) })
      return { known: known.length, total, segments }
    }

    function TeamUsage({ distribution, memberCount, t }) {
      const { known, total, segments } = distribution
      if (!total || !Number.isSafeInteger(total)) return h('section', { className: 'dpt-context-card dpt-team-usage-card', 'aria-label': t('teamUsage') },
        h('h2', null, t('teamUsage')), h('p', { className: 'dpt-context-note' }, t(total === 0 && known > 0 ? 'contextCostZeroTokens' : 'teamUsageNoData')))
      return h('section', { className: 'dpt-context-card dpt-team-usage-card', 'aria-label': t('teamUsage') }, h('h2', null, t('teamUsage')),
        h('p', { className: 'dpt-context-caption' }, t('teamCoverage', { known, total: memberCount, tokens: formatTokens(total) })),
        h('div', { className: 'dpt-team-meter', 'aria-hidden': true }, segments.map(item => h('span', { key: item.id ?? 'others', style: { flex: item.value, background: item.color } }))),
        h('dl', { className: 'dpt-team-usage-rows' }, segments.map(item => h('div', { key: item.id ?? 'others', style: { '--team-color': item.color } },
          h('dt', null, h('span', null, item.name)), h('dd', null, `${analysisNumber(item.value)} Token`), h('dd', null, contextShare(item.value / total))))))
    }

    const teamEventKinds = {
      message: ['teamMessage', chartColor.blue],
      report: ['teamReport', chartColor.teal],
      delegation: ['teamDelegation', chartColor.amber],
    }
    const teamEventKey = event => `${event.sourceId}:${event.seq}`
    const teamMemberLabel = member => member?.title || member?.description || member?.name

    function focusTeamCard(card, scroll = false) {
      if (!card) return
      card.focus({ preventScroll: true })
      if (scroll) card.scrollIntoView({ block: 'nearest' })
    }

    function TeamEventDetail({ event, byId, sessionId, t, navigation, onFilterMember, onClose, detailRef, cache }) {
      const key = teamEventKey(event)
      const [state, setState] = useState(() => cache.event?.key === key ? { value: cache.event.value } : null)
      const [attempt, retry] = useState(0)
      const { sourceId, seq } = event
      useEffect(() => {
        if (cache.event?.key === key) return
        const controller = new AbortController()
        request('agent-team', { action: 'event', sessionId, sourceId, seq }, controller.signal).then(value => {
          if (controller.signal.aborted) return
          cache.event = { key, value }
          setState({ value })
        }).catch(error => {
          if (!controller.signal.aborted) setState({ error: error.message })
        })
        return () => controller.abort()
      }, [cache, key, sessionId, sourceId, seq, attempt])
      const date = asDate(event.time)
      const [label, color] = teamEventKinds[event.kind]
      const origin = byId.get(event.sourceId)
      const party = (label, id) => {
        const member = byId.get(id)
        return h('div', { className: 'dpt-team-event-party' }, h('span', { className: 'dpt-context-caption' }, t(label)),
          h('strong', null, teamMemberLabel(member) ?? id ?? '—'), member && button(t('teamFilterMember'), () => onFilterMember(id), { 'aria-label': `${t('teamFilterMember')} · ${teamMemberLabel(member)}` }))
      }
      return h('section', { className: 'dpt-context-card dpt-team-event-detail', 'aria-label': t('teamActivityDetail'), ref: detailRef, tabIndex: -1 },
        h('div', { className: 'dpt-team-head' }, h('h2', null, t('teamActivityDetail')), iconButton(t('close'), 'x', onClose)),
        h('div', { className: 'dpt-team-who' },
          h('span', { className: 'dpt-team-status', style: { '--team-color': color } }, t(label)),
          date && h('time', { className: 'dpt-context-caption', dateTime: date.toISOString() }, formatTimestampDetails(date))),
        h('div', { className: 'dpt-team-event-participants' }, party('teamFrom', event.fromId), party('teamTo', event.toId)),
        !state && h('p', { className: 'dpt-context-caption', role: 'status' }, t('teamEventLoading')),
        state?.error && h('div', { role: 'alert' }, state.error, ' ', button(t('retry'), () => { setState(null); retry(value => value + 1) })),
        state?.value && h(React.Fragment, null,
          state.value.truncated && h('span', { className: 'dpt-context-caption' }, t('teamEventExcerpt')),
          h('p', { className: 'dpt-team-event-text' }, state.value.text || t('teamEventNoText'))),
        origin?.canOpen && origin.id !== sessionId && h('div', null, button(t('teamEventSource'), () => navigation.openSession(origin.id), { icon: 'external-link' })))
    }

    function TeamActivity({ activity, byId, sessionId, view, updateView, onFilterMember, usage, t, navigation, cache }) {
      const { kind, selectedKey, memberFilter } = view
      const detailRef = useRef(null)
      const focusDetail = useRef(false)
      const timelineRef = useRef(null)
      const activeFilterRef = useRef(null)
      useLayoutEffect(() => { timelineRef.current.scrollTop = cache.scroll.events ?? 0 }, [cache])
      const events = activity.events.filter(event => teamEventKinds[event.kind] && (!memberFilter || event.fromId === memberFilter || event.toId === memberFilter))
      const visible = kind === 'all' ? events : events.filter(event => event.kind === kind)
      const selected = activity.events.find(event => teamEventKey(event) === selectedKey && teamEventKinds[event.kind])
      useLayoutEffect(() => {
        if (!focusDetail.current) return
        focusDetail.current = false
        focusTeamCard(detailRef.current, true)
      }, [selectedKey])
      function openEvent(key) {
        if (key === selectedKey) focusTeamCard(detailRef.current, true)
        else {
          focusDetail.current = true
          updateView({ selectedKey: key })
        }
      }
      function closeEvent() {
        const trigger = timelineRef.current?.querySelector('button[aria-pressed="true"]') ?? activeFilterRef.current
        focusTeamCard(trigger)
        updateView({ selectedKey: null })
      }
      function clearMemberFilter() {
        focusTeamCard(activeFilterRef.current)
        onFilterMember(null)
      }
      const timeLabel = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      const filters = [['all', 'teamAll'], ...Object.entries(teamEventKinds).map(([key, [label]]) => [key, label])]
      const coverage = t('teamEventCoverage', { shown: analysisNumber(visible.length), total: analysisNumber(activity.total) })
      function count(key) {
        if (memberFilter) return key === 'all' ? events.length : events.filter(event => event.kind === key).length
        return key === 'all' ? activity.total : activity.counts?.[key]
      }
      const timeline = h('section', { className: 'dpt-context-card dpt-team-activity', 'aria-label': t('teamActivity') },
        h('h2', null, t('teamActivity')),
        h('div', { className: 'dpt-team-activity-controls' }, filters.map(([key, label]) =>
          h('button', { type: 'button', key, className: 'dpt-team-filter', ref: kind === key ? activeFilterRef : undefined,
            'aria-pressed': kind === key, onClick: () => updateView({ kind: key }) }, t(label), h('small', null, analysisNumber(count(key)))))),
        h('ol', { className: 'dpt-team-timeline', ref: timelineRef, onScroll: event => { cache.scroll.events = event.currentTarget.scrollTop },
          style: { '--team-list-rows': Math.max(1, activity.events.length) } }, visible.map(event => {
          const key = teamEventKey(event)
          const date = asDate(event.time)
          const [label, color] = teamEventKinds[event.kind]
          const from = teamMemberLabel(byId.get(event.fromId)) ?? event.fromId ?? '—'
          const to = teamMemberLabel(byId.get(event.toId)) ?? event.toId ?? '—'
          return h('li', { key }, h('button', { type: 'button', 'aria-pressed': key === selectedKey, onClick: () => openEvent(key) },
            date ? h('time', { className: 'dpt-context-caption', title: formatTimestampDetails(date), dateTime: date.toISOString() }, timeLabel.format(date)) : h('span', null, '—'),
            h('span', { className: 'dpt-team-event-route' }, h('span', { className: 'dpt-team-status', style: { '--team-color': color } }, t(label)), h('strong', null, from), '→', h('strong', null, to)),
            event.summary && h('span', { className: 'dpt-context-caption dpt-team-event-summary', title: event.summary }, event.summary)))
        }), !visible.length && h('li', { className: 'dpt-context-caption', role: 'status' }, t('teamNoEvents'))),
        h('div', { className: 'dpt-team-activity-footer' },
          h('p', { className: 'dpt-context-caption', role: 'status', title: coverage }, coverage),
          memberFilter && h('div', { className: 'dpt-team-active-member' },
            h('strong', { title: teamMemberLabel(byId.get(memberFilter)) }, teamMemberLabel(byId.get(memberFilter))),
            iconButton(t('teamClearMember'), 'x', clearMemberFilter))),
        activity.partial && h('p', { className: 'dpt-context-caption' }, t('teamEventPartial')))
      return h(React.Fragment, null, timeline, (selected || usage) && h('div', { className: 'dpt-team-side' },
        selected && h(TeamEventDetail, { key: selectedKey, event: selected, byId, sessionId, t, navigation, onFilterMember, onClose: closeEvent, detailRef, cache }), usage))
    }

    function TeamSnapshot({ team, sessionId, t, navigation, refresh, busy, error, view, updateView, cache }) {
      const { selectedId, search, runningOnly } = view
      const setMemberFilter = id => updateView({ memberFilter: id })
      const membersRef = useRef(null)
      useLayoutEffect(() => { membersRef.current.scrollTop = cache.scroll.members ?? 0 }, [cache])
      const detailRef = useRef(null)
      const focusDetail = useRef(false)
      const { members, board, activity } = team
      const byId = new Map(members.map(member => [member.id, member]))
      const children = new Map()
      const runningFirst = (a, b) => Number(b.status === 'running') - Number(a.status === 'running')
      const counts = new Map()
      let levels = 0
      for (const member of members) {
        if (!children.has(member.parentId)) children.set(member.parentId, [])
        children.get(member.parentId).push(member)
        counts.set(member.status, (counts.get(member.status) ?? 0) + 1)
        levels = Math.max(levels, member.depth + 1)
      }
      const query = search.trim().toLocaleLowerCase()
      const ordered = []
      const stack = [...(children.get(null) ?? [])].reverse()
      while (stack.length) {
        const member = stack.pop()
        const matches = !query || [member.name, member.title, member.description, member.model].some(value => value?.toLocaleLowerCase().includes(query))
        if (matches && (!runningOnly || member.status === 'running')) ordered.push(member)
        const direct = children.get(member.id)
        if (direct) for (const child of direct.sort(runningFirst).reverse()) stack.push(child)
      }
      const active = byId.get(selectedId) ?? byId.get(sessionId) ?? members[0]
      const parent = byId.get(active?.parentId)
      const assigned = board?.tasks.filter(task => task.ownerId === active?.id) ?? []
      const statusKeys = Object.keys(teamStatuses).filter(status => counts.has(status))
      const collaboration = activity && (activity.events?.length || activity.partial || activity.total > 0) ? activity : null
      const fact = (label, value, wide = false) => h('div', { key: label, className: wide ? 'dpt-team-fact-wide' : undefined }, h('dt', null, t(label)), h('dd', null, value))
      const card = (key, ...content) => h('section', { className: 'dpt-context-card', 'aria-label': t(key) }, ...content)
      useLayoutEffect(() => {
        if (!focusDetail.current) return
        focusDetail.current = false
        focusTeamCard(detailRef.current, true)
      }, [selectedId])
      function showMember(member, event) {
        if (event.currentTarget.closest('.dpt-team-main').getBoundingClientRect().width <= 660) {
          if (active?.id === member.id) focusTeamCard(detailRef.current, true)
          else focusDetail.current = true
        }
        updateView({ selectedId: member.id })
      }
      const running = counts.get('running') ?? 0
      const distribution = teamTokenDistribution(members, t)
      const tokenPeak = distribution.segments[0]?.value ?? 0
      const memberColors = new Map(distribution.segments.map(segment => [segment.id, segment.color]))
      const memberTree = h('section', { className: 'dpt-context-card dpt-team-tree-card', 'aria-label': t('teamTree') },
        h('h2', null, t('teamTree')),
        members.length > 1 && h('div', { className: 'dpt-team-tree-controls' },
          h('button', { type: 'button', className: 'dpt-team-filter', 'aria-pressed': runningOnly, onClick: () => updateView({ runningOnly: !runningOnly }) }, t('teamRunningOnly'), h('small', null, analysisNumber(running))),
          h('input', { type: 'search', className: 'dpt-team-search', value: search, placeholder: t('teamSearch'), 'aria-label': t('teamSearch'), onChange: event => updateView({ search: event.target.value }) })),
        h('ul', { className: 'dpt-team-members', ref: membersRef, onScroll: event => { cache.scroll.members = event.currentTarget.scrollTop },
          style: members.length > 1 ? { '--team-list-rows': members.length } : undefined }, ordered.map(member => {
          const assignment = member.title || member.description
          const metrics = [member.tokens != null && `${formatTokens(member.tokens)} Token`, member.steps > 0 && t('teamEventStep', { count: analysisNumber(member.steps) }), member.events > 0 && t('teamEventCount', { count: analysisNumber(member.events) }), member.model].filter(Boolean)
          return h('li', { key: member.id, className: 'dpt-team-member', 'data-child': member.depth > 0 && !query ? '' : undefined, style: { '--depth': query ? 0 : member.depth } },
            h('button', { type: 'button', 'aria-pressed': active?.id === member.id, onClick: event => showMember(member, event) },
              h('span', { className: 'dpt-team-node-icon', 'aria-hidden': true }, h(Icon, { name: member.role === 'lead' ? 'layout-grid' : 'git-branch' })),
              h('span', { className: 'dpt-team-identity' }, h('strong', null, member.name), member.id === sessionId && h('small', { className: 'dpt-context-caption' }, ' · ', t('teamCurrent')),
                assignment && assignment !== member.name && h('small', { className: 'dpt-team-member-label', title: assignment }, assignment),
                metrics.length > 0 && h('small', { className: 'dpt-team-member-meta' }, metrics.join(' · ')),
                members.length > 1 && Number.isSafeInteger(member.tokens) && member.tokens > 0 && h('span', { className: 'dpt-context-rank-track', 'aria-hidden': true },
                   h('span', { style: { width: `${member.tokens / tokenPeak * 100}%`, '--part': memberColors.get(member.id) ?? chartColor.neutral } }))),
              teamStatus(member.status, t)))
        }), !ordered.length && h('li', { className: 'dpt-context-caption', role: 'status' }, t('teamNoMatch'))),
        members.length === 1 && !team.partial && !query && !runningOnly && h('p', { className: 'dpt-context-note' }, t('teamEmpty')))
      const memberDetail = active && h('section', { className: 'dpt-context-card dpt-team-detail', 'aria-label': t('teamDetail'), ref: detailRef, tabIndex: -1 },
        h('h2', null, t('teamDetail')),
        h('div', { className: 'dpt-team-who' }, h('strong', null, active.name), teamStatus(active.status, t)),
        h('dl', { className: 'dpt-team-facts' }, fact('teamRole', t(active.role === 'lead' ? 'teamLead' : 'teamChild')),
          parent && fact('teamParent', parent.name), !parent && active.role !== 'lead' && fact('teamParent', t('teamPartialTop')),
          fact('teamChildren', analysisNumber(children.get(active.id)?.length ?? 0)),
          active.turns != null && fact('insightsTurns', analysisNumber(active.turns)), active.steps != null && fact('teamSteps', analysisNumber(active.steps)),
          active.tokens != null && fact('contextCostTokenTitle', `${analysisNumber(active.tokens)} Token`),
          active.events > 0 && fact('teamMemberEvents', analysisNumber(active.events)), active.model && fact('teamLastModel', active.model, true),
          active.description && fact('teamDescription', active.description, true), active.title && active.title !== active.description && fact('teamTitle', active.title, true),
          assigned.length > 0 && fact('teamAssigned', assigned.map(task => task.subject).join(' · '), true)),
        h('div', { className: 'dpt-team-detail-actions' },
          active.canOpen && active.id !== sessionId && button(t('teamOpen'), () => navigation.openSession(active.id), { icon: 'external-link' }),
          collaboration && active.events > 0 && button(t('teamFilterMember'), () => setMemberFilter(active.id))))
      const taskBoard = board && (board.enabled || board.tasks.length > 0 || board.partial) && card('teamTasks',
        h('div', { className: 'dpt-team-head' }, h('h2', null, t('teamTasks'))),
        board.partial && h('p', { className: 'dpt-context-caption' }, t('teamBoardPartial')),
        board.tasks.length ? h('div', { className: 'dpt-team-board' }, taskColumns.map(([status, label, color]) => {
          const tasks = board.tasks.filter(task => task.status === status)
          return h('div', { className: 'dpt-team-lane', key: status, style: { '--team-color': color } },
            h('div', { className: 'dpt-team-lane-head' }, h('h3', null, t(label)), h('span', { className: 'dpt-context-caption' }, analysisNumber(tasks.length))),
            h('ul', null, tasks.map(task => h('li', { key: task.id, className: 'dpt-team-task' }, task.subject,
              h('small', null, [teamMemberLabel(byId.get(task.ownerId)) ?? task.ownerName ?? (task.ownerId || t('teamUnassigned')), status === 'pending' && task.ready === false && t('teamBlocked')].filter(Boolean).join(' · '))))))
        })) : h('p', { className: 'dpt-context-caption' }, t('teamTaskEmpty')))
      const usage = members.length > 1 && h(TeamUsage, { distribution, memberCount: members.length, t })
      return h(React.Fragment, null,
        card('teamOverview', h('div', { className: 'dpt-team-head dpt-team-overview-head' }, h('h2', null, t('teamOverview')),
          error && h('span', { className: 'dpt-team-refresh-error', role: 'alert', title: error }, error),
          iconButton(t('teamRefresh'), 'refresh-cw', refresh, { 'aria-disabled': busy || undefined, 'aria-busy': busy || undefined, iconClass: busy ? 'dpt-spin' : '' })),
          h('div', { className: 'dpt-team-summary' },
            h('dl', null, [['teamMembers', members.length], ['teamRunning', running], ['teamLevels', levels], ['teamActivity', activity?.total]].filter(([, n]) => n != null).map(([label, n]) => fact(label, analysisNumber(n)))),
            h('div', { className: 'dpt-team-status-summary' }, h('span', { className: 'dpt-context-caption' }, t('teamStatus')),
              h('div', { className: 'dpt-team-meter', 'aria-hidden': true }, statusKeys.map(status => h('span', { key: status, style: { flex: counts.get(status), background: teamStatuses[status][1] } }))),
              h('div', { className: 'dpt-team-state-key' }, statusKeys.map(status => h(React.Fragment, { key: status }, teamStatus(status, t, counts.get(status))))))),
          team.partial && h('p', { className: 'dpt-context-note' }, t('teamPartial'))),
        h('div', { className: 'dpt-team-main', 'data-collaboration': collaboration ? '' : undefined },
          memberTree,
          collaboration ? h(React.Fragment, null, memberDetail,
            h(TeamActivity, { activity: collaboration, byId, sessionId, view, updateView, onFilterMember: setMemberFilter, usage, t, navigation, cache }))
            : active && h('div', { className: 'dpt-team-side' }, memberDetail, usage)),
        !collaboration && !active && usage,
        taskBoard)
    }

    const TEAM_REFRESH_MS = 10000
    const TEAM_VIEW_CACHE_SIZE = 16
    const teamCacheFor = sessionId => ({
      view: { selectedId: sessionId, search: '', runningOnly: false, memberFilter: null, kind: 'all', selectedKey: null },
      scroll: {},
    })

    function TeamWarmer({ sessionId, teamViews }) {
      // Warm the team read while the conversation is idle so the first open usually paints at once.
      useEffect(() => {
        if (typeof sessionId !== 'string' || !sessionId || teamViews.get(sessionId)?.team) return undefined
        const controller = new AbortController()
        let cancelled = false
        const timer = setTimeout(async () => {
          if (cancelled || document.hidden || teamViews.get(sessionId)?.team) return
          try {
            const team = await request('agent-team', { action: 'get', sessionId }, controller.signal)
            if (cancelled) return
            const cache = teamViews.get(sessionId) ?? teamCacheFor(sessionId)
            cache.team = team
            cache.updatedAt = Date.now()
            teamViews.delete(sessionId)
            teamViews.set(sessionId, cache)
            while (teamViews.size > TEAM_VIEW_CACHE_SIZE) teamViews.delete(teamViews.keys().next().value)
          } catch {
            // The tab reports its own failures; a background warm-up stays silent.
          }
        }, 1200)
        return () => { cancelled = true; controller.abort(); clearTimeout(timer) }
      }, [sessionId, teamViews])
      return null
    }

    function AgentTeamPanel({ sessionId, navigation, t, teamViews }) {
      // The host renders only the selected conversation view. Keep a bounded record per requested session.
      const [cache] = useState(() => teamViews.get(sessionId) ?? teamCacheFor(sessionId))
      const [view, setView] = useState(cache.view)
      const [state, setState] = useState(() => ({ team: cache.team, busy: !cache.team }))
      const panelRef = useRef(null)
      const loadRef = useRef(null)
      const hasTeam = Boolean(state.team)
      useLayoutEffect(() => {
        teamViews.delete(sessionId)
        teamViews.set(sessionId, cache)
        if (teamViews.size > TEAM_VIEW_CACHE_SIZE) teamViews.delete(teamViews.keys().next().value)
      }, [teamViews, sessionId, cache])
      useLayoutEffect(() => { cache.view = view }, [cache, view])
      useLayoutEffect(() => {
        if (!hasTeam) return
        const panel = panelRef.current
        const scroller = scrollContainerFor(panel)
        if (!scroller) return
        if (cache.scroll.view != null) scroller.scrollTop = cache.scroll.view
        const save = () => { if (panel.isConnected) cache.scroll.view = scroller.scrollTop }
        const scrollTarget = scroller === document.scrollingElement ? document : scroller
        scrollTarget.addEventListener('scroll', save, { passive: true })
        return () => {
          save()
          scrollTarget.removeEventListener('scroll', save)
        }
      }, [cache, hasTeam])
      useEffect(() => {
        const controller = new AbortController()
        let timer, fetching = false
        function schedule(delay) {
          timer = setTimeout(load, delay)
        }
        async function load(force = false) {
          if (fetching || controller.signal.aborted || document.hidden) return
          clearTimeout(timer)
          const remaining = cache.updatedAt == null ? 0 : cache.updatedAt + TEAM_REFRESH_MS - Date.now()
          if (!force && remaining > 0) {
            schedule(Math.min(remaining, TEAM_REFRESH_MS))
            return
          }
          fetching = true
          setState(previous => ({ ...previous, busy: true }))
          try {
            const team = await request('agent-team', { action: 'get', sessionId }, controller.signal)
            if (controller.signal.aborted) return
            cache.team = team
            cache.updatedAt = Date.now()
            setState({ team, busy: false })
          } catch (error) {
            if (controller.signal.aborted) return
            if ([401, 403, 404].includes(error.status)) {
              delete cache.team
              delete cache.event
              delete cache.updatedAt
            }
            setState({ team: cache.team, error: error.message, busy: false })
          } finally {
            fetching = false
            if (!controller.signal.aborted) schedule(TEAM_REFRESH_MS)
          }
        }
        const onVisibility = () => load()
        loadRef.current = load
        load()
        document.addEventListener('visibilitychange', onVisibility)
        return () => {
          loadRef.current = null
          controller.abort()
          clearTimeout(timer)
          document.removeEventListener('visibilitychange', onVisibility)
        }
      }, [sessionId, cache])
      const refresh = () => loadRef.current?.(true)
      const updateView = patch => setView(previous => ({ ...previous, ...patch }))
      return h('section', { ref: panelRef, className: 'dpt dpt-context-view', 'aria-label': t('teamTab') }, h('style', null, css + contextStyles + teamStyles),
        h('div', { className: 'dpt-team' }, state.team
          ? h(TeamSnapshot, { ...state, sessionId, t, navigation, refresh, view, updateView, cache })
          : state.error ? h('div', { role: 'alert' }, state.error, ' ', button(t('retry'), refresh))
            : skeleton(t('teamLoad'), 5)))
    }
    function ConversationTeam(props) { return h(AgentTeamPanel, { key: props.sessionId, ...props }) }

    const TRAJECTORY_SLOT = 'conversation.view'
    const TRAJECTORY_MODE_KEY = `${PANEL}.trajectory-mode`
    const TRAJECTORY_PAGE_SIZE = 12
    const trajectoryStyles = `
.dpt-trajectory-frame { display: grid; grid-template: auto minmax(0, 1fr) / minmax(0, 1fr); flex: 1; min-block-size: 0; min-inline-size: 0; max-inline-size: 100%; isolation: isolate; container: dpt-trajectory / inline-size; }
.dpt-trajectory-body { min-block-size: 0; min-inline-size: 0; overflow: hidden; }
.dpt-trajectory-body[data-readable] {
  display: flex; position: relative;
  --dpt-split-top: 6px;
  --dpt-split-inset: clamp(8px, 1.4cqi, 14px);
  --dpt-split-gap: 10px;
  --dpt-split-bottom: min(calc(var(--dsh-composer-height, 152px) + 12px), 55%);
  --dpt-split-radius: var(--dsw-radius-xl, 12px);
  --dpt-inspector-line: var(--dsw-alias-border-l2);
  --dpt-inspector-canvas: var(--dsw-alias-bg-base);
  --dpt-inspector-surface: var(--dsw-alias-bg-layer-1);
  --dpt-inspector-hover: var(--dsw-alias-interactive-bg-hover);
  --dpt-inspector-ink: var(--dsw-alias-label-primary);
  --dpt-inspector-accent: var(--dsw-alias-state-business-primary);
}
.dpt-trajectory-native-inspector {
  position: absolute; inset: var(--dpt-split-top) 0 var(--dpt-split-bottom); pointer-events: none;
  container: dpt-trajectory-available / size;
}
.dpt-trajectory-native-inspector[data-staged] { visibility: hidden; }
.dpt-trajectory-native-inspector[data-staged] * { pointer-events: none !important; }
/* Keep the native ledger measurable for selection and virtualization. Only the aside is interactive. */
.dpt-trajectory-native-inspector > div > :not(:has([data-trajectory-scroll])) { display: none; }
.dpt-trajectory-native-inspector > div, .dpt-trajectory-native-inspector div:has(> [data-trajectory-scroll]) { background: transparent; }
.dpt-trajectory-native-inspector [data-trajectory-scroll] { visibility: hidden; }
.dpt-trajectory-native-inspector [data-trajectory-scroll] + aside {
  --dsh-trajectory-bottom-clearance: 0px;
  box-sizing: border-box; pointer-events: auto; width: clamp(344px, 42%, 480px);
  max-width: calc(100% - 304px); margin-inline-end: var(--dpt-split-inset);
  border: 1px solid var(--dpt-inspector-line); border-radius: var(--dpt-split-radius);
  background: var(--dpt-inspector-surface);
  container: dpt-trajectory-inspector / inline-size;
}
.dpt-trajectory-native-inspector aside > div:has(+ [role='tablist']) { min-height: 44px; padding-inline: 12px; }
.dpt-trajectory-native-inspector [role='tablist'] { height: 38px; padding-inline: 6px; gap: 2px; }
.dpt-trajectory-native-inspector [role='tab'] { padding-inline: 10px; border-radius: 6px 6px 0 0; }
.dpt-trajectory-native-inspector [role='tab'][aria-selected='true'] { background: var(--dpt-inspector-hover); }
.dpt-trajectory-native-inspector [role='tabpanel'] { scrollbar-gutter: stable; border-end-start-radius: inherit; border-end-end-radius: inherit; }

/* Keep the outer panel fixed. Overview cards share its height, and each card body
   owns its vertical scroll when its content exceeds the space it receives. */
.dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-overview'] {
  display: flex; flex-direction: column; box-sizing: border-box;
  overflow: clip; padding: 10px;
}
.dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-overview'] > div:has(> section > [data-summary-scroll-region]) {
  display: flex; flex: 1 1 0; flex-direction: column; gap: 8px;
  overflow: clip; min-block-size: 0;
}
.dpt-trajectory-native-inspector :is([aria-labelledby='trajectory-detail-overview'] > dl, section:has(> [data-summary-scroll-region]), [aria-labelledby='trajectory-detail-output'] section[aria-label]) {
  min-inline-size: 0; background: var(--dpt-inspector-canvas);
  border: 1px solid var(--dpt-inspector-line); border-radius: var(--dsw-radius-md, 8px);
}
.dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-overview'] > dl { margin: 0 0 8px; padding: 6px 0; }
.dpt-trajectory-native-inspector dl > div { align-items: baseline; }
.dpt-trajectory-native-inspector dl dd { white-space: normal; overflow-wrap: anywhere; }
.dpt-trajectory-native-inspector section:has(> [data-summary-scroll-region]) {
  min-block-size: 34px; max-block-size: max-content; padding: 0;
}
.dpt-trajectory-native-inspector section:has(> [data-summary-scroll-region]) > h3,
.dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-output'] section[aria-label] > header {
  align-items: center; min-height: 32px; height: auto; padding: 4px 10px;
  color: var(--dpt-inspector-ink); background: transparent; border-block-end: 1px solid var(--dpt-inspector-line);
}
.dpt-trajectory-native-inspector h3:has(+ [data-summary-scroll-region]) > button:first-child {
  flex: 1; min-width: 0; min-height: 24px; justify-content: space-between; border-radius: 4px;
}
.dpt-trajectory-native-inspector h3:has(+ [data-summary-scroll-region]) > button:hover { color: var(--dpt-inspector-accent); }
.dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-overview'] [data-summary-scroll-region] {
  --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);
  --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);
  overflow: auto; overscroll-behavior: contain; mask-image: none;
}
.dpt-trajectory-native-inspector section > [data-summary-scroll-region] {
  padding-block: 4px 8px; background: transparent;
}
.dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-output'] > div:has(> section[aria-label]) { gap: 8px; padding: 10px; }
.dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-output'] section[aria-label] { padding-block-end: 6px; }
@container dpt-trajectory-inspector (width <= 360px) {
  .dpt-trajectory-native-inspector [role='tab'] { padding-inline: 8px; }
  .dpt-trajectory-native-inspector dl > div { grid-template-columns: minmax(0, 2fr) minmax(0, 4fr); gap: 8px; }
}
@container dpt-trajectory-available (block-size <= 360px) {
  .dpt-trajectory-native-inspector aside > div:has(+ [role='tablist']) { min-height: 36px; height: 36px; }
  .dpt-trajectory-native-inspector [role='tablist'] { height: 32px; }
  .dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-overview'] { padding: 6px; }
  .dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-overview'] > dl { margin-bottom: 4px; padding-block: 2px; }
  .dpt-trajectory-native-inspector [aria-labelledby='trajectory-detail-overview'] > div:has(> section > [data-summary-scroll-region]) { gap: 4px; }
  .dpt-trajectory-native-inspector section:has(> [data-summary-scroll-region]) { min-block-size: 24px; }
  .dpt-trajectory-native-inspector section:has(> [data-summary-scroll-region]) > h3 { min-height: 26px; padding-block: 2px; }
  .dpt-trajectory-native-inspector section > [data-summary-scroll-region] { padding-block: 2px 4px; }
}
.dpt-trajectory-inspect-error {
  position: absolute; inset-block: 0; inset-inline-end: var(--dpt-split-inset);
  box-sizing: border-box; inline-size: min(344px, calc(100% - 2 * var(--dpt-split-inset)));
  padding: 12px; display: grid; align-content: start; gap: 8px; overflow: auto; overflow-wrap: anywhere; pointer-events: auto;
  background: var(--dpt-inspector-surface); border: 1px solid var(--dpt-inspector-line); border-radius: var(--dpt-split-radius);
}
.dpt-trajectory-inspect-error .dpt-button { white-space: normal; }
@container dpt-trajectory (width <= 720px) {
  .dpt-trajectory-body[data-inspecting] > .dpt-trajectory-list { visibility: hidden; }
  .dpt-trajectory-native-inspector [data-trajectory-scroll] + aside {
    position: absolute; inset: 0 8px; margin: 0; width: auto !important; max-width: none;
  }
  .dpt-trajectory-native-inspector aside > [role='separator'] { display: none; }
}
.dpt.dpt-trajectory-toolbar, .dpt.dpt-trajectory { padding-inline: clamp(8px, 3cqi, 32px); overflow-wrap: anywhere; }
.dpt.dpt-trajectory-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 6px 12px; padding-block: 14px 6px; }
.dpt.dpt-trajectory-toolbar h2 { font-size: 15px; font-weight: 600; }
.dpt-trajectory-toolbar .dpt-seg, .dpt-trajectory-toolbar .dpt-seg-btn { min-inline-size: 0; max-inline-size: 100%; }
.dpt-trajectory-toolbar .dpt-seg-btn { white-space: normal; text-align: center; }
.dpt.dpt-trajectory { display: grid; }
.dpt-trajectory .dpt-context-card { display: grid; gap: 12px; }
/* Nested disclosures keep their own width even when a value has no natural break. */
.dpt.dpt-trajectory, .dpt-trajectory :is(.dpt-context-card, .dpt-trajectory-steps, .dpt-trajectory-calls, .dpt-trajectory-step,
  .dpt-trajectory-calls > li) {
  grid-template-columns: minmax(0, 1fr);
}
.dpt-trajectory-turn-head { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; }
.dpt-trajectory-turn-head h3 { font-size: 13px; font-weight: 600; margin-inline-end: auto; }
.dpt-trajectory-label { font-weight: 600; }
.dpt-trajectory-text { min-width: 0; white-space: pre-wrap; overflow-wrap: anywhere; }
.dpt-trajectory-preview { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.dpt-trajectory-details > summary { list-style: none; display: flex; align-items: start; gap: 7px; cursor: pointer; min-width: 0; }
.dpt-trajectory-details > summary::-webkit-details-marker { display: none; }
.dpt-trajectory-details > summary > .dpt-chevron { flex: 0 0 auto; margin-block-start: 3px; }
.dpt-trajectory-details[open] > summary > .dpt-chevron { transform: rotate(90deg); }
.dpt-trajectory-details[open] > summary .dpt-trajectory-preview { display: block; overflow: visible; }
.dpt-trajectory-steps, .dpt-trajectory-calls { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
.dpt-trajectory-step { display: grid; gap: 7px; padding-block-start: 10px; border-block-start: 1px solid var(--dpt-line); }
.dpt-trajectory-step-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 8px; }
.dpt-trajectory .dpt-trajectory-inspect { display: inline-flex; align-items: center; gap: 6px; min-inline-size: 0; max-inline-size: 100%; border: 1px solid transparent; border-radius: 6px; background: transparent; color: inherit; cursor: pointer; text-align: start; overflow-wrap: anywhere; }
.dpt-trajectory .dpt-trajectory-inspect:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dpt-trajectory .dpt-trajectory-inspect[aria-pressed='true'] { border-color: var(--dpt-accent); background: var(--dpt-entry); }
.dpt-trajectory .dpt-trajectory-inspect:focus-visible { outline: 2px solid var(--dpt-accent); outline-offset: -2px; }
.dpt-trajectory .dpt-trajectory-tool { display: flex; inline-size: 100%; flex-wrap: wrap; padding: 7px 9px; background: var(--dpt-module); }
.dpt-trajectory .dpt-trajectory-request { justify-self: start; color: var(--dpt-muted); }
.dpt-trajectory .dpt-trajectory-subcalls { margin-inline-start: min(3cqi, 12px); margin-block-start: 6px; }
.dpt-trajectory-tool-name { flex: 1 1 12ch; min-inline-size: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 3px 7px; }
.dpt-trajectory-tool-name > span { max-width: 100%; }
.dpt-trajectory-status { display: inline-flex; align-items: center; gap: 5px; color: var(--dpt-muted); font-size: 12px; margin-inline-start: auto; }
.dpt-trajectory-status[data-status='trajectoryDone'] { --dpt-tone: var(--dsw-alias-state-success-primary); }
.dpt-trajectory-status[data-status='trajectoryWorking'] { --dpt-tone: var(--dsw-alias-chart-messages); }
.dpt-trajectory-status[data-status='trajectoryFailed'] { --dpt-tone: var(--dsw-alias-state-error-primary); }
.dpt-trajectory-status[data-status='trajectoryBlocked'], .dpt-trajectory-status[data-status='trajectoryMaxTokens'] { --dpt-tone: var(--dsw-alias-state-warn-primary); }
.dpt-trajectory details summary:focus-visible { outline: 2px solid var(--dsw-alias-chart-messages); outline-offset: 2px; border-radius: 6px; }
.dpt-trajectory-error { color: var(--dsw-alias-state-error-primary); }
.dpt-trajectory-history { justify-self: center; min-inline-size: 0; max-inline-size: 100%; }
.dpt.dpt-trajectory .dpt-trajectory-history .dpt-button { min-inline-size: 0; white-space: normal; }
.dpt-trajectory-list {
  position: absolute; inset-block: var(--dpt-split-top) var(--dpt-split-bottom); inset-inline: var(--dpt-split-inset);
  min-inline-size: 0; min-block-size: 0; overflow: auto;
  border: 1px solid var(--dpt-inspector-line); border-radius: var(--dpt-split-radius);
  background: var(--dpt-inspector-surface); scroll-padding-block: 52px 8px;
  overscroll-behavior: contain; scrollbar-gutter: stable;

  & > .dpt-trajectory { max-width: none; padding: 0 0 8px; gap: 0; }
  & .dpt-trajectory-turn {
    gap: 8px; padding: 0 10px 10px; border: 0; border-radius: 0; background: transparent;
  }
  & .dpt-trajectory-turn + .dpt-trajectory-turn { border-block-start: 1px solid var(--dpt-inspector-line); }
  & .dpt-trajectory-turn-head {
    position: sticky; inset-block-start: 0; z-index: 1; margin-inline: -10px; padding: 7px 12px;
    min-block-size: 38px; gap: 2px 8px; border-block-end: 1px solid var(--dpt-inspector-line);
    background: var(--dpt-inspector-surface);
  }
  & .dpt-trajectory-turn-head h3 { margin-inline-end: 0; }
  & .dpt-trajectory-step { gap: 6px; padding-block-start: 7px; }
  & .dpt-trajectory-calls { gap: 2px; }
  & .dpt-trajectory-tool { min-block-size: 32px; padding: 4px 7px; background: transparent; }
  & .dpt-trajectory-inspect { border-inline-start-width: 2px; }
  & .dpt-trajectory-inspect:hover { background: var(--dpt-inspector-hover); }
  & .dpt-trajectory-subcalls {
    margin-block-start: 2px; padding-inline-start: 6px; border-inline-start: 1px solid var(--dpt-inspector-line);
  }
  & .dpt-trajectory-inspect[aria-pressed='true'] {
    color: var(--dpt-inspector-ink); border-color: transparent;
    background: color-mix(in srgb, var(--dpt-inspector-accent) 12%, var(--dpt-inspector-surface));
    border-inline-start-color: var(--dpt-inspector-accent);
  }
  & .dpt-trajectory-inspect[aria-pressed='true'] > .dpt-icon { color: var(--dpt-inspector-accent); }
  & .dpt-trajectory-inspect:focus-visible { outline-color: var(--dpt-inspector-accent); }
}
@container dpt-trajectory (width > 720px) {
  .dpt-trajectory-body[data-inspecting] > .dpt-trajectory-list {
    inset-inline-end: calc(var(--dpt-inspector-width) + var(--dpt-split-inset) + var(--dpt-split-gap));
  }
}
`

    function trajectoryContent(blocks, t) {
      const text = blocks.filter(block => (block.type ?? block.kind) === 'text').map(block => block.text).join('\n').trim()
      const attachments = blocks.filter(block => ['file', 'image'].includes(block.type ?? block.kind)).length
      return [text, attachments ? t('trajectoryAttachments', { count: analysisNumber(attachments) }) : ''].filter(Boolean).join('\n')
    }

    // The native snapshot already pairs calls with results and addresses input by turn and step.
    function groupTrajectory({ eventNodes, eventLocations, requests, partial, runningCalls }) {
      const turns = new Map()
      const calls = new Map()
      const callsByTurn = new Map()
      const turn = number => {
        if (!turns.has(number)) turns.set(number, { number, inputs: [], steps: new Map(), compactions: [], callCount: 0 })
        return turns.get(number)
      }
      const step = (group, number) => {
        if (!group.steps.has(number)) group.steps.set(number, { number, inputs: [], calls: [] })
        return group.steps.get(number)
      }
      const indexCall = call => {
        calls.set(call.callId, call)
        for (const child of call.subCalls ?? []) indexCall(child)
      }
      for (const call of runningCalls) indexCall(call)
      for (const node of eventNodes) if (node.kind === 'tool-result') indexCall(node)

      const promptRows = new Map()
      for (const request of requests) {
        if (request.purpose === 'assistant' && request.prompt && request.promptChange) promptRows.set(request.prompt, request)
      }
      for (const request of requests) {
        const group = turn(request.turn)
        if (request.purpose === 'assistant') {
          const item = step(group, request.step)
          item.request = request
          if (request.prompt) item.promptRequest = promptRows.get(request.prompt)
        } else if (request.purpose === 'compaction') group.compactions.push(request)
      }
      // Older records can lack explicit message placement. Use the next assistant record or request in sequence.
      const nextTurns = new Map()
      const requestTurns = requests.filter(request => request.purpose === 'assistant')
      let requestIndex = requestTurns.length - 1
      let next = partial ? { seq: Infinity, turn: partial.turn } : null
      for (let index = eventNodes.length - 1; index >= 0; index--) {
        const node = eventNodes[index]
        while (requestIndex >= 0 && requestTurns[requestIndex].startSeq >= node.seq) {
          const request = requestTurns[requestIndex--]
          if (!next || request.startSeq < next.seq) next = { seq: request.startSeq, turn: request.turn }
        }
        if (node.kind === 'assistant') next = { seq: node.seq, turn: node.turn }
        if (node.kind === 'user' && next) nextTurns.set(node.seq, next.turn)
      }
      const rememberCall = (group, call) => {
        if (callsByTurn.has(call.callId)) return
        callsByTurn.set(call.callId, group)
        group.callCount++
        for (const child of call.subCalls ?? []) rememberCall(group, child)
      }
      const appendCall = (group, item, call) => {
        if (callsByTurn.has(call.callId)) return
        const record = calls.get(call.callId)
        const details = { ...call, ...record, argsRaw: record?.call?.argsRaw ?? record?.argsRaw ?? call.argsRaw }
        item.calls.push(details)
        rememberCall(group, details)
      }
      const appendAssistant = (message, streaming) => {
        const group = turn(message.turn)
        const item = step(group, message.step)
        item.message = message
        item.streaming = streaming
        for (const block of message.blocks) if (block.kind === 'tool-call') appendCall(group, item, block)
      }
      for (const node of eventNodes) {
        const location = eventLocations.get(node.seq)
        const boundary = location?.turn
        const number = boundary?.turn ?? node.turn ?? nextTurns.get(node.seq) ?? null
        if (boundary) turn(number).boundary = boundary
        switch (node.kind) {
          case 'assistant': appendAssistant(node, false); break
          case 'user':
          case 'steering':
          case 'context': {
            const group = turn(number)
            const inputs = location?.step && node.kind !== 'user' ? step(group, location.step.step).inputs : group.inputs
            inputs.push(node)
            break
          }
          case 'turn-error':
          case 'turn-max-tokens': turn(number).ending = node; break
        }
      }
      if (partial) appendAssistant(partial, true)
      for (const call of runningCalls) {
        const group = turn(call.turn)
        appendCall(group, step(group, call.step), call)
      }
      for (const result of calls.values()) {
        if (callsByTurn.has(result.callId) || result.kind !== 'tool-result' || result.parentCallId) continue
        appendCall(turn(null), step(turn(null), 0), result)
      }
      const groups = [...turns.values()].sort((a, b) => (b.number ?? -1) - (a.number ?? -1))
      return { groups, callsByTurn }
    }

    function TrajectoryStatus({ status, t }) {
      return h('span', { className: 'dpt-trajectory-status', 'data-status': status }, h('span', { className: 'dpt-indicator', 'aria-hidden': true }), t(status))
    }

    function TrajectoryText({ text }) {
      if (text.length < 180 && text.split('\n', 4).length <= 3) return h('p', { className: 'dpt-trajectory-text', dir: 'auto' }, text)
      return h('details', { className: 'dpt-trajectory-details' }, h('summary', null,
        h(Icon, { name: 'chevron-right', className: 'dpt-chevron' }),
        h('span', { className: 'dpt-trajectory-text dpt-trajectory-preview', dir: 'auto' }, text)))
    }

    function TrajectoryInput({ input, t }) {
      const text = trajectoryContent(input.content, t)
      if (input.kind === 'context') return text && h('details', { className: 'dpt-trajectory-details' }, h('summary', null,
        h(Icon, { name: 'chevron-right', className: 'dpt-chevron' }), t('trajectoryContext')),
      h('p', { className: 'dpt-trajectory-text', dir: 'auto' }, text))
      return h('div', null, h('p', { className: 'dpt-trajectory-label' }, t(input.kind === 'user' ? 'trajectoryQuestion' : 'trajectorySteering')),
        text && h(TrajectoryText, { text }))
    }

    const readableToolNames = new Map([
      ['read', ['trajectoryRead', 'file_path']], ['write', ['trajectoryWrite', 'file_path']], ['edit', ['trajectoryEdit', 'file_path']],
      ['glob', ['trajectoryGlob', 'pattern']], ['grep', ['trajectoryGrep', 'pattern']],
    ])

    function TrajectoryInspectButton({ target, inspector, className = '', children, ...props }) {
      const selected = target.key === inspector.selected?.key
      return h('button', { ...props, type: 'button', className: `dpt-trajectory-inspect ${className}`,
        'aria-pressed': selected, onClick: event => inspector.open(target, event.currentTarget) },
      children, h(Icon, { name: 'chevron-right' }))
    }

    function TrajectoryTool({ call, live, inspector, t }) {
      const complete = call.kind === 'tool-result'
      const status = complete ? (call.isError ? 'trajectoryFailed' : 'trajectoryDone')
        : live ? 'trajectoryWorking' : 'trajectoryIncomplete'
      const [label, field] = readableToolNames.get(call.name) ?? []
      const target = field && call.args?.text?.(field)
      const children = call.subCalls ?? []
      return h('li', null,
        h(TrajectoryInspectButton, { target: { key: `call:${call.callId}`, callId: call.callId }, inspector,
          className: 'dpt-trajectory-tool', 'data-call-id': call.callId },
        h('span', { className: 'dpt-trajectory-tool-name' },
          h('span', { className: 'dpt-trajectory-label', dir: 'auto', title: label ? call.name : undefined }, label ? t(label) : call.name || t('trajectoryTool')),
          typeof target === 'string' && target && h('span', { className: 'dpt-context-caption dpt-ellipsis', dir: 'auto', title: target }, target),
          children.length > 0 && h('span', { className: 'dpt-context-caption' }, t('trajectorySubcalls', { count: analysisNumber(children.length) }))),
        h(TrajectoryStatus, { status, t })),
        children.length > 0 && h('ul', { className: 'dpt-trajectory-calls dpt-trajectory-subcalls' }, children.map(child =>
          h(TrajectoryTool, { key: child.callId, call: child, live, inspector, t }))))
    }

    function trajectoryAssistantTarget(item, isRequest = false) {
      const { request, message } = item
      const turn = message?.turn ?? request.turn
      const row = message ? ['assistant', turn, item.number] : ['message', 'seq', request.startSeq]
      return { key: `${isRequest ? 'request' : 'assistant'}:${turn}:${item.number}`, row,
        seq: message?.seq ?? (message ? undefined : request.startSeq), request: isRequest }
    }

    function TrajectoryStep({ item, inspector, t }) {
      const { request, message, streaming } = item
      const live = streaming || request?.status === 'running' || item.calls.some(call => call.phase === 'start' || call.phase === 'preparing')
      const model = request?.providerMetadata?.model ?? request?.requestConfig?.model ?? message?.providerMetadata?.model
      const reply = message ? trajectoryContent(message.blocks, t) : ''
      const reasoning = message?.blocks.filter(block => block.kind === 'reasoning').map(block => block.text).join('\n')
      return h('li', { className: 'dpt-trajectory-step' },
        h('div', { className: 'dpt-trajectory-step-head' },
          message ? h(TrajectoryInspectButton, { target: trajectoryAssistantTarget(item), inspector,
            'aria-label': `${t('trajectoryStep', { n: item.number })} · ${t('trajectoryAssistantDetail')}` },
          h('strong', null, t('trajectoryStep', { n: item.number })))
            : h('strong', null, item.number ? t('trajectoryStep', { n: item.number }) : t('trajectoryTool')),
          model && h('span', { className: 'dpt-context-caption', dir: 'auto' }, model),
          request?.status === 'error' && h(TrajectoryStatus, { status: 'trajectoryFailed', t }),
          message?.interrupted && h(TrajectoryStatus, { status: 'trajectoryStopped', t }),
          live && h(TrajectoryStatus, { status: 'trajectoryWorking', t })),
        item.inputs.map(input => h(TrajectoryInput, { key: input.seq, input, t })),
        request?.status === 'error' && request.error && h('p', { className: 'dpt-trajectory-error dpt-trajectory-text' }, request.error),
        reasoning && h('details', { className: 'dpt-trajectory-details' }, h('summary', null,
          h(Icon, { name: 'chevron-right', className: 'dpt-chevron' }), t('trajectoryReasoning')),
        h('p', { className: 'dpt-trajectory-text', dir: 'auto' }, reasoning)),
        reply && h('div', null, h('p', { className: 'dpt-trajectory-label' }, t('trajectoryReply')), h(TrajectoryText, { text: reply })),
        item.calls.length > 0 && h('ul', { className: 'dpt-trajectory-calls' }, item.calls.map(call =>
          h(TrajectoryTool, { key: call.callId, call, live, inspector, t }))),
        item.number > 0 && (request || message) && h('div', { className: 'dpt-trajectory-step-head' },
          h(TrajectoryInspectButton, { target: trajectoryAssistantTarget(item, true), inspector, className: 'dpt-trajectory-request' }, t('trajectoryRequestDetail')),
          item.promptRequest && h(TrajectoryInspectButton, { inspector, className: 'dpt-trajectory-request', target: {
            key: `prompt:${request.turn}:${item.number}`, row: ['system', 'seq', item.promptRequest.promptChange.seq], seq: item.promptRequest.startSeq,
          } }, t('trajectoryPromptDetail'))))
    }

    function TrajectoryTurn({ group, inspector, t }) {
      const { number, boundary, ending, inputs, steps, compactions, callCount } = group
      const reason = boundary?.end?.data?.reason?.kind
      const states = { completed: 'trajectoryDone', error: 'trajectoryFailed', aborted: 'trajectoryStopped', interrupted: 'trajectoryStopped', blocked: 'trajectoryBlocked', 'max-tokens': 'trajectoryMaxTokens' }
      const live = boundary?.status === 'open' || [...steps.values()].some(item => item.streaming || item.request?.status === 'running')
      const status = states[reason] ?? (ending?.kind === 'turn-error' ? 'trajectoryFailed'
        : ending?.kind === 'turn-max-tokens' ? 'trajectoryMaxTokens' : live ? 'trajectoryWorking' : 'trajectoryIncomplete')
      return h('article', { className: 'dpt-context-card dpt-trajectory-turn' },
        h('header', { className: 'dpt-trajectory-turn-head' },
          h('h3', null, number === null ? t('trajectoryOther') : t('trajectoryTurn', { n: number })),
          h('span', { className: 'dpt-context-caption' }, [steps.size && t('trajectorySteps', { count: analysisNumber(steps.size) }),
            callCount && t('trajectoryCalls', { count: analysisNumber(callCount) })].filter(Boolean).join(' · ')),
          number !== null && h(TrajectoryStatus, { status, t })),
        inputs.map(input => h(TrajectoryInput, { key: input.seq, input, t })),
        ending?.message && h('p', { className: 'dpt-trajectory-error dpt-trajectory-text' }, ending.message),
        steps.size > 0 && h('ol', { className: 'dpt-trajectory-steps' }, [...steps.values()].sort((a, b) => a.number - b.number)
          .map(item => h(TrajectoryStep, { key: item.number, item, inspector, t }))),
        compactions.map(request => {
          const summary = Array.isArray(request.summary) ? trajectoryContent(request.summary, t) : request.summary
          const compaction = { row: ['compacted', 'seq', request.startSeq], seq: request.startSeq }
          return h('div', { key: request.startSeq, className: 'dpt-trajectory-step' },
            h('div', { className: 'dpt-trajectory-step-head' },
              h(TrajectoryInspectButton, { target: { ...compaction, key: `compaction:${request.startSeq}` }, inspector,
                'aria-label': t('trajectoryCompactionDetail') }, h('strong', null, t('trajectoryCompaction'))),
              h(TrajectoryStatus, { status: { running: 'trajectoryWorking', complete: 'trajectoryDone', error: 'trajectoryFailed' }[request.status] ?? 'trajectoryIncomplete', t })),
            request.status === 'error' && request.error && h('p', { className: 'dpt-trajectory-error dpt-trajectory-text' }, request.error),
            summary && h(TrajectoryText, { text: summary }),
            h(TrajectoryInspectButton, { inspector, className: 'dpt-trajectory-request', target: {
              ...compaction, key: `compaction-request:${request.startSeq}`, request: true,
            } }, t('trajectoryRequestDetail')))
        }))
    }

    function NativeTrajectoryInspector({ Native, nativeProps, target, snapshot, active, onClose, onReady, onWidth, onOriginal, t }) {
      const host = useRef(null)
      const inspectorElement = useRef(null)
      const [pendingCall, setPendingCall] = useState(() => target.callId ? { view: 'trajectory', focus: target.callId } : null)
      const [unavailable, setUnavailable] = useState(false)
      const closeLabel = nativeProps.t('details.close')
      const closeSelector = `button[aria-label="${CSS.escape(closeLabel)}"]`
      const source = React.useMemo(() => {
        if (target.seq === undefined) return snapshot
        // Anchor the native ledger at the chosen event so virtualized older rows
        // can be selected. Keep tool results linked from the selected assistant.
        const end = snapshot.eventNodes.findLastIndex(node => node.seq <= target.seq) + 1
        const assistant = snapshot.eventNodes[end - 1]
        const callIds = new Set(assistant?.kind === 'assistant' ? assistant.blocks
          .filter(block => block.kind === 'tool-call').map(block => block.callId) : [])
        const relatedResults = snapshot.eventNodes.slice(end).filter(node => node.kind === 'tool-result' && callIds.has(node.callId))
        return { ...snapshot, eventNodes: [...snapshot.eventNodes.slice(0, end), ...relatedResults],
          requests: snapshot.requests.filter(request => request.startSeq <= target.seq),
          systemPrompts: snapshot.systemPrompts?.filter(prompt => prompt.seq <= target.seq), partial: null, runningCalls: [] }
      }, [snapshot, target.seq])
      useLayoutEffect(() => {
        const element = host.current
        const rowSelector = target.row && `[data-trajectory-row-key="${CSS.escape(encodeURIComponent(target.row.join('\0')))}"]`
        let clicked = false
        let timeout
        const sync = () => {
          const next = element.querySelector('[data-trajectory-scroll] + aside, .dpt-trajectory-inspect-error')
          if (next) {
            if (inspectorElement.current === next) return
            inspectorElement.current = next
            clearTimeout(timeout)
            onReady(target, next.getBoundingClientRect().width)
          } else if (inspectorElement.current) {
            onClose()
          } else if (rowSelector && !clicked) {
            const row = element.querySelector(rowSelector)
            const control = target.request ? row?.querySelector('button[data-request-run-index]') : row
            if (control) {
              clicked = true
              control.click()
            }
          }
        }
        const observe = new MutationObserver(sync)
        observe.observe(element, { childList: true, subtree: true })
        timeout = setTimeout(() => setUnavailable(true), 3500)
        sync()
        return () => { clearTimeout(timeout); observe.disconnect() }
      }, [target, onClose, onReady])
      useLayoutEffect(() => {
        const aside = inspectorElement.current
        if (!active || !aside) return
        const measure = () => onWidth(aside.getBoundingClientRect().width)
        const resize = new ResizeObserver(measure)
        resize.observe(aside)
        measure()
        aside.querySelector(closeSelector)?.focus({ preventScroll: true })
        return () => resize.disconnect()
      }, [active, closeSelector, onWidth])
      return h('div', { className: 'dpt-trajectory-native-inspector', ref: host,
        'data-staged': !active || undefined, 'aria-hidden': !active || undefined,
        onClick: event => {
          const heading = event.target.closest('h3 > button')
          if (!heading?.parentElement.nextElementSibling?.hasAttribute('data-summary-scroll-region')) return
          const aside = inspectorElement.current
          queueMicrotask(() => {
            const tab = aside.querySelector('[role="tab"][aria-selected="true"]')
            if (tab && !heading.isConnected) tab.focus({ preventScroll: true })
          })
        },
        onKeyDown: event => {
          if (event.key !== 'Escape' || event.defaultPrevented) return
          const control = host.current.querySelector(`[data-trajectory-scroll] + aside ${closeSelector}`)
          if (control || unavailable) {
            event.stopPropagation()
            if (control) control.click()
            else onClose()
          }
        },
      }, unavailable ? h('section', { className: 'dpt dpt-trajectory-inspect-error' },
        h('p', { role: 'status' }, t('trajectoryInspectError')),
        button(t('trajectoryOriginal'), onOriginal), button(closeLabel, onClose))
        : h(Native, { ...nativeProps, useTrajectory: select => select(source), loadOlder: async () => false,
          viewRequest: pendingCall, completeViewRequest: () => setPendingCall(null) }))
    }

    function ReadableTrajectory({ Native, nativeProps, onOriginal, t }) {
      const { useTrajectory, useSession, loadOlder, viewRequest, completeViewRequest } = nativeProps
      const snapshot = useTrajectory(identity)
      const openState = useSession(state => state.openState)
      const loadingOlder = useSession(state => state.loadingOlder)
      const historyError = useSession(state => state.historyLoadStatus === 'error')
      const hasMore = useSession(state => state.hasMore)
      const { groups, callsByTurn } = React.useMemo(() => groupTrajectory(snapshot), [snapshot])
      const [limit, setLimit] = useState(TRAJECTORY_PAGE_SIZE)
      const [oldestShown, setOldestShown] = useState(undefined)
      const [paging, setPaging] = useState(false)
      const [pagingError, setPagingError] = useState(false)
      const [detail, setDetail] = useState({ active: null, pending: null, width: 0 })
      const panel = useRef(null)
      const opener = useRef(null)
      const restoreFocus = useRef(null)
      const revealed = useRef(null)
      const selected = detail.pending ?? detail.active
      const open = (target, source) => {
        opener.current = source
        setDetail(current => {
          if (target.key === current.pending?.key) return current
          return { ...current, pending: target.key === current.active?.key ? null : target }
        })
      }
      const showInspector = React.useCallback((target, width) => {
        setDetail(current => current.pending === target ? { active: target, pending: null, width } : current)
      }, [])
      const resizeInspector = React.useCallback(width => {
        setDetail(current => current.active && current.width !== width ? { ...current, width } : current)
      }, [])
      const close = React.useCallback(() => {
        restoreFocus.current = opener.current
        setDetail({ active: null, pending: null, width: 0 })
      }, [])
      useLayoutEffect(() => {
        if (!selected) {
          restoreFocus.current?.scrollIntoView({ block: 'nearest', container: 'nearest' })
          restoreFocus.current?.focus({ preventScroll: true })
          restoreFocus.current = null
          revealed.current = null
          return
        }
        const source = opener.current
        if (detail.active !== selected || !source || revealed.current === selected || getComputedStyle(source).visibility !== 'visible') return
        revealed.current = selected
        source.scrollIntoView({ block: 'nearest', container: 'nearest' })
      }, [selected, detail.active])
      const focusId = viewRequest?.view === 'trajectory' ? viewRequest.focus : null
      const focused = focusId ? callsByTurn.get(focusId) : undefined
      const focusIndex = focused ? groups.indexOf(focused) : -1
      const anchoredIndex = groups.findIndex(group => group.number === oldestShown)
      const shown = Math.max(limit, focusIndex + 1, anchoredIndex + 1)
      const oldest = groups[Math.min(shown, groups.length) - 1]?.number
      const hasResidentHistory = groups.length > shown
      const loadingHistory = paging || loadingOlder
      // Keep the oldest revealed card mounted when a live turn appears above it.
      useLayoutEffect(() => {
        if (oldest !== undefined) setOldestShown(oldest)
      }, [oldest])
      useLayoutEffect(() => {
        if (focusIndex < 0 || !panel.current) return
        const target = panel.current.querySelector(`[data-call-id="${CSS.escape(focusId)}"]`)
        if (!target) return
        target.scrollIntoView({ block: 'nearest', container: 'nearest' })
        open({ key: `call:${focusId}`, callId: focusId }, target)
        setLimit(current => Math.max(current, focusIndex + 1))
        completeViewRequest()
      }, [focusIndex, focusId, groups, completeViewRequest])
      const showOlder = async () => {
        if (hasResidentHistory) { setLimit(shown + TRAJECTORY_PAGE_SIZE); return }
        if (loadingHistory) return
        setPaging(true)
        setPagingError(false)
        try {
          await loadOlder()
          setLimit(shown + TRAJECTORY_PAGE_SIZE)
        } catch {
          setPagingError(true)
        } finally {
          setPaging(false)
        }
      }
      const inspector = { selected, open }
      return h('div', { className: 'dpt-trajectory-body', 'data-readable': '', 'data-inspecting': Boolean(detail.active) || undefined,
        style: { '--dpt-inspector-width': `${detail.width}px` },
      }, h('div', { className: 'dpt-trajectory-list' },
        h('section', { className: 'dpt dpt-context-view dpt-trajectory', ref: panel, 'aria-label': t('trajectoryReadable') },
          !groups.length && (openState === 'open' ? empty(t('trajectoryEmpty')) : openState === 'error'
            ? h('div', { role: 'alert' }, t('trajectoryUnavailable')) : skeleton(t('trajectoryLoading'), 4)),
          groups.slice(0, shown).map(group => h(TrajectoryTurn, { key: group.number ?? 'other', group, inspector, t })),
          focusId && focusIndex < 0 && openState === 'open' && h('p', { role: 'status', className: 'dpt-context-caption' }, t('trajectoryFocusMissing')),
          (historyError || pagingError) && !loadingHistory && h('p', { role: 'status', className: 'dpt-trajectory-error' }, t('trajectoryLoadError')),
          (hasResidentHistory || hasMore) && h('div', { className: 'dpt-trajectory-history' },
            button(t(loadingHistory ? 'trajectoryLoadingOlder' : hasResidentHistory ? 'trajectoryShowOlder' : 'trajectoryLoadOlder'), showOlder, { disabled: loadingHistory })))),
        [detail.active, detail.pending].filter(Boolean).map(target => h(NativeTrajectoryInspector, {
          key: target.key, Native, nativeProps, target, snapshot, active: detail.active === target,
          onClose: close, onReady: showInspector, onWidth: resizeInspector, onOriginal, t,
        })))
    }

    class TrajectoryBoundary extends React.Component {
      state = { failed: false }
      static getDerivedStateFromError() { return { failed: true } }
      render() { return this.state.failed ? this.props.fallback : this.props.children }
    }

    function installReadableTrajectory(ctx, t) {
      let mode = 'readable'
      try { if (localStorage.getItem(TRAJECTORY_MODE_KEY) === 'native') mode = 'native' } catch { /* storage is optional */ }
      const listeners = new Set()
      const subscribe = listener => {
        listeners.add(listener)
        return () => listeners.delete(listener)
      }
      const setMode = next => {
        if (next === mode) return
        mode = next
        try { localStorage.setItem(TRAJECTORY_MODE_KEY, next) } catch { /* storage is optional */ }
        for (const listener of listeners) listener()
      }
      return ctx.slots.inject(TRAJECTORY_SLOT, () => {
        let entry
        let restore
        const sync = () => {
          const candidate = ctx.slots.entriesOfSlot(TRAJECTORY_SLOT).find(item => item.options.id === 'trajectory')
          if (candidate === entry) return
          restore?.()
          entry = candidate
          restore = undefined
          // The pinned DSH versions expose no decorator for this view. Wrap its exact
          // entry in place so DSH still owns the tab, session props and child slots.
          if (candidate?.locale !== 'trajectory' || !candidate.children?.['conversation.trajectory.images']
            || (candidate.module && candidate.module !== '@deepseek-ai/dsh-client-ui-trajectory')) return
          const descriptor = Object.getOwnPropertyDescriptor(candidate, 'component')
          if (!descriptor?.writable || typeof descriptor.value !== 'function') return
          const NativeTrajectory = descriptor.value
          function TrajectoryMode(props) {
            const selected = useSyncExternalStore(subscribe, () => mode)
            const native = h(NativeTrajectory, props)
            if (typeof props.useTrajectory !== 'function') return native
            const readable = selected === 'readable'
            return h(TrajectoryBoundary, { key: props.sessionId, fallback: native },
              h('div', { className: 'dpt-trajectory-frame', 'data-conversation-composer-overlay': '' },
                h('style', null, css + contextStyles + trajectoryStyles),
                h('div', { className: 'dpt dpt-context-view dpt-trajectory-toolbar' }, h('h2', null, t('trajectoryTab')),
                  h(Segmented, { label: t('trajectoryMode'), value: selected, onChange: setMode, items: [
                    { value: 'readable', label: t('trajectoryReadable') }, { value: 'native', label: t('trajectoryOriginal') },
                  ] })),
                readable ? h(ReadableTrajectory, { Native: NativeTrajectory, nativeProps: props, onOriginal: () => setMode('native'), t })
                  : h('div', { className: 'dpt-trajectory-body' }, native)))
          }
          if (!Reflect.defineProperty(candidate, 'component', { ...descriptor, value: TrajectoryMode })) return
          restore = () => {
            if (candidate.component === TrajectoryMode) Reflect.defineProperty(candidate, 'component', descriptor)
          }
        }
        sync()
        const off = ctx.slots.subscribe(TRAJECTORY_SLOT, sync)
        return () => { off(); restore?.() }
      })
    }

    function encodeFileAddressSegment(segment) {
      return encodeURIComponent(segment).replace(/%3A/gi, ':')
    }

    function buildSessionFileAddress(sessionId, filePath) {
      const normalized = String(filePath ?? '').replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
      return `dsh-resource://file/session/${encodeFileAddressSegment(sessionId)}/${normalized.split('/').map(encodeFileAddressSegment).join('/')}`
    }

    function FileGlyph({ kind, name, size = 15 }) {
      if (FileTypeIcon) {
        return kind === 'directory'
          ? h(FileTypeIcon, { kind: 'folder', size })
          : h(FileTypeIcon, { path: name || 'file', size })
      }
      return h(Icon, { name: kind === 'directory' ? 'folder' : 'file-text', size })
    }

    function ProjectFilesTitle({ useTabInfo }) {
      const { tab } = useTabInfo()
      return h('span', { className: 'dpt-files-title-chip' },
        h(FileGlyph, { kind: 'directory', size: 15 }),
        h('span', { className: 'dpt-ellipsis' }, tab.title))
    }

    function ProjectFilesTab({ sessionId, t, revisionStore, openResource, onManageProject, notify }) {
      const projectRev = useSyncExternalStore(revisionStore.subscribe, revisionStore.getSnapshot)
      const [scope, setScope] = useState(null)
      const [scopeError, setScopeError] = useState('')
      const [refreshTick, setRefreshTick] = useState(0)
      const [expanded, setExpanded] = useState(() => new Set())
      const [dirCache, setDirCache] = useState(() => new Map())
      const [showHidden, setShowHidden] = useState(false)
      const [searchOpen, setSearchOpen] = useState(false)
      const [searchQuery, setSearchQuery] = useState('')
      const [searchState, setSearchState] = useState({ loading: false, results: null, truncated: false, error: '' })
      const searchInputRef = useRef(null)
      const knownRootIdsRef = useRef(new Set())
      const requestedKeysRef = useRef(new Set())
      const listAbortRef = useRef(null)
      const listEpochRef = useRef(0)

      useEffect(() => {
        knownRootIdsRef.current = new Set()
        setScope(null)
        setScopeError('')
        setExpanded(new Set())
        setSearchOpen(false)
        setSearchQuery('')
        setSearchState({ loading: false, results: null, truncated: false, error: '' })
      }, [sessionId])

      useEffect(() => {
        const controller = new AbortController()
        setScopeError('')
        request('projects', { action: 'resolve', sessionId }, controller.signal).then(data => {
          if (controller.signal.aborted) return
          setScope(data)
          const validRootIds = new Set(data.roots.map(r => r.id))
          const prevKnown = knownRootIdsRef.current
          knownRootIdsRef.current = validRootIds
          setExpanded(previous => {
            const next = new Set([...previous].filter(key => validRootIds.has(key.split('::')[0])))
            if (data.roots.length > 0) {
              if (data.roots.length <= 3) {
                for (const root of data.roots) {
                  if (!root.missing && !prevKnown.has(root.id)) next.add(`${root.id}::`)
                }
              }
              if (next.size === 0 && !data.roots[0].missing) {
                next.add(`${data.roots[0].id}::`)
              }
            }
            return next
          })
        }).catch(err => {
          if (!controller.signal.aborted) setScopeError(err.message)
        })
        return () => controller.abort()
      }, [sessionId, projectRev, refreshTick])

      useEffect(() => {
        const controller = new AbortController()
        listAbortRef.current?.abort()
        listAbortRef.current = controller
        listEpochRef.current += 1
        requestedKeysRef.current.clear()
        setDirCache(new Map())
        return () => {
          controller.abort()
          if (listAbortRef.current === controller) listAbortRef.current = null
        }
      }, [scope, showHidden, sessionId])

      useEffect(() => {
        if (!scope?.roots?.length) return
        const controller = listAbortRef.current
        if (!controller || controller.signal.aborted) return
        const epoch = listEpochRef.current
        for (const key of expanded) {
          if (requestedKeysRef.current.has(key)) continue
          const sep = key.indexOf('::')
          const rootId = key.slice(0, sep)
          const relativePath = key.slice(sep + 2)
          const root = scope.roots.find(item => item.id === rootId)
          if (!root || root.missing) continue
          requestedKeysRef.current.add(key)
          setDirCache(prev => new Map(prev).set(key, { loading: true }))
          request('projects', {
            action: 'list-dir', sessionId, workspaceId: scope.workspaceId ?? undefined,
            rootId, relativePath, showHidden,
          }, controller.signal).then(data => {
            if (listEpochRef.current === epoch && !controller.signal.aborted) {
              setDirCache(prev => new Map(prev).set(key, { loading: false, entries: data.entries, truncated: data.truncated }))
            }
          }).catch(err => {
            if (listEpochRef.current === epoch && !controller.signal.aborted) {
              requestedKeysRef.current.delete(key)
              setDirCache(prev => new Map(prev).set(key, { loading: false, error: err.message }))
            }
          })
        }
      }, [scope, expanded, showHidden, sessionId])

      useEffect(() => {
        if (searchOpen) searchInputRef.current?.focus()
      }, [searchOpen])

      const trimmedQuery = searchQuery.trim()
      useEffect(() => {
        if (!searchOpen || !trimmedQuery || !scope?.roots?.length) {
          setSearchState({ loading: false, results: null, truncated: false, error: '' })
          return
        }
        const controller = new AbortController()
        setSearchState(prev => ({ ...prev, loading: true, error: '' }))
        const timer = setTimeout(() => {
          request('projects', {
            action: 'search-files', sessionId, workspaceId: scope.workspaceId ?? undefined,
            query: trimmedQuery, showHidden,
          }, controller.signal).then(data => {
            if (!controller.signal.aborted) {
              setSearchState({ loading: false, results: data.results ?? [], truncated: Boolean(data.truncated), error: '' })
            }
          }).catch(err => {
            if (!controller.signal.aborted) {
              setSearchState({ loading: false, results: [], truncated: false, error: err.message })
            }
          })
        }, 200)
        return () => { clearTimeout(timer); controller.abort() }
      }, [searchOpen, trimmedQuery, scope, sessionId, showHidden])

      function toggleDir(rootId, relativePath) {
        const key = `${rootId}::${relativePath}`
        setExpanded(prev => {
          const next = new Set(prev)
          if (next.has(key)) next.delete(key)
          else next.add(key)
          return next
        })
      }

      function revealDir(rootId, relativePath) {
        setExpanded(prev => {
          const next = new Set(prev)
          next.add(`${rootId}::`)
          const parts = String(relativePath ?? '').split('/').filter(Boolean)
          let acc = ''
          for (const part of parts) {
            acc = acc ? `${acc}/${part}` : part
            next.add(`${rootId}::${acc}`)
          }
          return next
        })
      }

      function copyPath(targetPath) {
        void Promise.resolve(writeClipboard(targetPath)).then(
          () => notify?.(t('filesCopied'), true),
          () => {},
        )
      }

      function openFile(filePath) {
        const address = buildSessionFileAddress(sessionId, filePath)
        openResource?.(address)
      }

      function refreshAll() {
        setDirCache(new Map())
        setRefreshTick(n => n + 1)
      }

      function renderChildren(rootId, relativePath, depth) {
        const key = `${rootId}::${relativePath}`
        const cached = dirCache.get(key)
        if (!cached || cached.loading) {
          return h('div', { className: 'dpt-files-status', style: { paddingInlineStart: `${depth * 14 + 22}px` } }, t('loading'))
        }
        if (cached.error) {
          return h('div', { className: 'dpt-files-status', style: { paddingInlineStart: `${depth * 14 + 22}px` } },
            feedback(cached.error, true))
        }
        if (!cached.entries?.length) {
          return h('div', { className: 'dpt-files-status', style: { paddingInlineStart: `${depth * 14 + 22}px` } }, t('filesEmpty'))
        }
        return h('ul', null, cached.entries.map(entry => {
          const isDir = entry.kind === 'directory'
          const childKey = `${rootId}::${entry.relativePath}`
          const isOpen = isDir && expanded.has(childKey)
          return h('li', { key: entry.path },
            h('div', { className: 'dpt-files-item' },
              h('button', {
                type: 'button', className: 'dpt-files-row', title: entry.path,
                style: { paddingInlineStart: `${depth * 14 + 8}px` },
                onClick: () => isDir ? toggleDir(rootId, entry.relativePath) : openFile(entry.path),
              },
              isDir
                ? h('span', { className: 'dpt-files-caret', 'data-open': isOpen || undefined }, h(IconChevronRightOutlineRegular, { size: 12 }))
                : h('span', { className: 'dpt-files-caret', 'aria-hidden': true }),
              h(FileGlyph, { kind: entry.kind, name: entry.name, size: 15 }),
              h('span', { className: 'dpt-files-row-label', dir: 'auto' }, entry.name)),
              iconButton(t('filesCopyPath'), 'copy', () => copyPath(entry.path), {
                className: 'dpt-row-icon-btn dpt-files-row-copy', iconSize: 12,
              })),
            isOpen && renderChildren(rootId, entry.relativePath, depth + 1))
        }), cached.truncated && h('li', { className: 'dpt-files-status', style: { paddingInlineStart: `${depth * 14 + 22}px` } }, t('filesTruncated')))
      }

      const roots = scope?.roots ?? []
      return h('div', { className: 'dpt dpt-files-tab' },
        h('style', null, css),
        h('header', { className: 'dpt-files-head' },
          h('div', { className: 'dpt-files-head-title' },
            h('span', { className: 'dpt-ellipsis', title: scope?.name || t('filesTitle') }, scope?.name || t('filesTitle')),
            roots.length > 1 && pill(`${roots.length}`)),
          h('div', { className: 'dpt-files-head-actions' },
            iconButton(t('filesToggleSearch'), 'search', () => {
              setSearchOpen(open => !open)
              if (searchOpen) setSearchQuery('')
            }, { className: 'dpt-row-icon-btn', iconSize: 13, 'aria-pressed': searchOpen }),
            iconButton(t('filesShowHidden'), 'eye', () => setShowHidden(prev => !prev), {
              className: 'dpt-row-icon-btn', iconSize: 13, 'aria-pressed': showHidden,
            }),
            iconButton(t('filesRefresh'), 'refresh-cw', refreshAll, { className: 'dpt-row-icon-btn', iconSize: 13 }),
            scope?.workspaceId && iconButton(t('manage'), 'folder-plus', () => onManageProject(scope.workspaceId), {
              className: 'dpt-row-icon-btn', iconSize: 13,
            }))),
        searchOpen && h('div', { className: 'dpt-files-search-bar' },
          h('input', {
            ref: searchInputRef, type: 'search', value: searchQuery,
            placeholder: t('filesSearch'), 'aria-label': t('filesSearch'),
            onChange: e => setSearchQuery(e.target.value),
            onKeyDown: e => { if (e.key === 'Escape') { e.preventDefault(); setSearchQuery(''); setSearchOpen(false) } },
          })),
        h('div', { className: 'dpt-files-body' },
          scopeError && h('div', { className: 'dpt-files-status' }, feedback(scopeError, true)),
          !scope && !scopeError && h('div', { className: 'dpt-files-status' }, t('loading')),
          scope && roots.length === 0 && h('div', { className: 'dpt-files-status' }, t('filesNoRoots')),
          searchOpen && trimmedQuery
            ? h(React.Fragment, null,
              searchState.loading && h('div', { className: 'dpt-files-status' }, t('filesSearching')),
              searchState.error && h('div', { className: 'dpt-files-status' }, feedback(searchState.error, true)),
              searchState.results && (searchState.results.length > 0
                ? h('ul', { className: 'dpt-files-tree' }, searchState.results.map(item => h('li', { key: `${item.rootId}:${item.path}` },
                  h('div', { className: 'dpt-files-item' },
                    h('button', {
                      type: 'button', className: 'dpt-files-row', title: item.path,
                      onClick: () => item.kind === 'file'
                        ? openFile(item.path)
                        : (setSearchOpen(false), setSearchQuery(''), revealDir(item.rootId, item.relativePath)),
                    },
                    h(FileGlyph, { kind: item.kind, name: item.name, size: 15 }),
                    h('span', { className: 'dpt-files-row-label', dir: 'auto' }, item.name),
                    h('span', { className: 'dpt-files-row-sub', dir: 'ltr' },
                      roots.length > 1 ? `${item.rootName}/${item.relativePath}` : item.relativePath)),
                    iconButton(t('filesCopyPath'), 'copy', () => copyPath(item.path), {
                      className: 'dpt-row-icon-btn dpt-files-row-copy', iconSize: 12,
                    })))),
                searchState.truncated && h('li', { className: 'dpt-files-status' }, t('filesTruncated')))
                : !searchState.loading && h('div', { className: 'dpt-files-status' }, t('filesNoMatches'))))
            : roots.length > 0 && h('ul', { className: 'dpt-files-tree' }, roots.map(root => {
              const rootKey = `${root.id}::`
              const isOpen = !root.missing && expanded.has(rootKey)
              return h('li', { key: root.id, className: 'dpt-files-root' },
                h('div', { className: 'dpt-files-item' },
                  h('button', {
                    type: 'button', className: 'dpt-files-row dpt-files-row-root', title: root.path,
                    disabled: root.missing,
                    onClick: () => toggleDir(root.id, ''),
                  },
                  h('span', { className: 'dpt-files-caret', 'data-open': isOpen || undefined }, h(IconChevronRightOutlineRegular, { size: 12 })),
                  h(FileGlyph, { kind: 'directory', name: root.name, size: 15 }),
                  h('span', { className: 'dpt-files-row-label', dir: 'auto' }, root.name),
                  root.missing && h('span', { className: 'dpt-files-row-sub' }, t('filesMissing'))),
                  iconButton(t('filesCopyPath'), 'copy', () => copyPath(root.path), {
                    className: 'dpt-row-icon-btn dpt-files-row-copy', iconSize: 12,
                  })),
                isOpen && renderChildren(root.id, '', 1))
            }))))
    }

    function SidebarDropOverlay({ store, t }) {
      const drop = useSyncExternalStore(store.subscribe, store.getSnapshot)
      if (!drop) return null
      const unsupported = drop.kind === 'unsupported'
      return h(React.Fragment, null,
        h('style', null, projectDropCss),
        h('div', {
          className: 'dpt-sidebar-drop', 'data-kind': drop.kind, role: 'presentation',
          style: { left: `${drop.left}px`, top: `${drop.top}px`, width: `${drop.width}px`, height: `${drop.height}px`, pointerEvents: 'none' },
        }, h('div', { className: 'dpt-sidebar-drop-card' },
          h(Icon, { name: unsupported ? 'folder' : 'folder-plus', size: 20 }),
          h('strong', null, t('dropTitle')),
          h('span', null, t(unsupported ? 'dropUnsupported' : 'dropHint')))))
    }

    function OpenProjectDialog({ open, onCancel, openProject }) {
      useEffect(() => {
        if (!open) return
        openProject()
        onCancel()
      }, [open, onCancel, openProject])
      return null
    }

    function installProjectFolders(ctx) {
      const access = ctx.get?.('remoteAccess')
      const workspaceList = ctx.get?.('workspaces')?.list
      if (!access || !workspaceList) return
      ctx.effect(() => ctx.locale.register(PROJECT_LOCALE, projectLocales), 'PowerTools project translations')
      const t = ctx.locale.bind(PROJECT_LOCALE)
      const navigation = ctx.uiWorkspace
      const menuId = `${PANEL}.project-folders`
      const filesTabId = `${PANEL}.files`
      const lifetime = new AbortController()
      let target = null
      let installedPicker = null
      let disposeUI = () => {}
      let probe = null
      let revisionCounter = 0
      let createDraftSeq = 0
      let dropBusy = false
      const revisionListeners = new Set()
      const revisionStore = {
        getSnapshot: () => revisionCounter,
        subscribe(listener) {
          revisionListeners.add(listener)
          return () => revisionListeners.delete(listener)
        },
        bump() {
          revisionCounter++
          for (const listener of revisionListeners) listener()
        },
      }
      const editorListeners = new Set()
      const editor = {
        getSnapshot: () => target,
        subscribe(listener) {
          editorListeners.add(listener)
          return () => editorListeners.delete(listener)
        },
        set(next) {
          if (target === next) return
          target = next
          for (const listener of editorListeners) listener()
        },
      }
      let dropState = null
      const dropListeners = new Set()
      const dropStore = {
        getSnapshot: () => dropState,
        subscribe(listener) {
          dropListeners.add(listener)
          return () => dropListeners.delete(listener)
        },
        set(next) {
          if (dropState === next) return
          if (dropState && next && dropState.left === next.left && dropState.top === next.top
            && dropState.width === next.width && dropState.height === next.height && dropState.kind === next.kind) return
          dropState = next
          for (const listener of dropListeners) listener()
        },
      }
      const createDraft = paths => ({ kind: 'create', id: ++createDraftSeq, paths: [...new Set(paths)] })
      const closeEditor = () => editor.set(null)
      function showEditor(next) {
        if (editor.getSnapshot() === next) return
        // The narrow sidebar is itself a modal layer and traps Tab while open.
        if (document.querySelector('[data-sidebar-drawer]:not([data-sidebar-collapsed])')) {
          ctx.get?.('layout')?.toggleSidebar()
        }
        editor.set(next)
      }
      const openProject = () => showEditor(createDraft([]))
      const notify = (text, success = false) => ctx.contextMenus.notify(text, success)

      function sidebarColumn() {
        const toggle = document.querySelector('[data-sidebar-toggle]')
        if (!toggle) return null
        for (let node = toggle; node?.parentElement && node.parentElement !== document.body; node = node.parentElement) {
          if (node.parentElement.style?.gridTemplateColumns) return node
        }
        const header = document.querySelector('[data-sidebar-workspace-header]')
        if (header) {
          for (let node = header; node?.parentElement && node.parentElement !== document.body; node = node.parentElement) {
            if (node.parentElement.contains(toggle)) return node.parentElement
          }
        }
        return null
      }

      function sidebarDropTarget() {
        const column = sidebarColumn()
        if (!column) return null
        const rect = column.getBoundingClientRect()
        return rect.width > 0 && rect.height > 0 ? { column, rect } : null
      }

      function insideRect(event, rect) {
        return event.clientX >= rect.left && event.clientX <= rect.right
          && event.clientY >= rect.top && event.clientY <= rect.bottom
      }

      function hasBlockingModal(column) {
        for (const modal of document.querySelectorAll('[role="dialog"][aria-modal="true"], dialog[open]')) {
          if (!column.contains(modal)) return true
        }
        return false
      }

      async function openCreated({ workspaceId }) {
        const includesProject = () => workspaceList.getSnapshot().items.some(row => row.workspaceId === workspaceId)
        if (!includesProject()) {
          const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(5000)])
          await new Promise(resolve => {
            const end = () => { stop(); signal.removeEventListener('abort', end); resolve() }
            const stop = workspaceList.subscribe(() => { if (includesProject()) end() })
            signal.addEventListener('abort', end, { once: true })
            if (includesProject() || signal.aborted) end()
          })
        }
        if (lifetime.signal.aborted) return
        if (!includesProject()) { notify(t('openFailed')); return }
        try { await navigation.openWorkspace(workspaceId) } catch { /* The native Workspace service reports navigation failures. */ }
      }

      async function createDroppedWorkspace(path) {
        if (dropBusy) return
        dropBusy = true
        try {
          const data = await request('projects', {
            action: 'create', name: projectFolderName(path), paths: [path], writable: true,
          }, lifetime.signal)
          if (lifetime.signal.aborted) return
          revisionStore.bump()
          await openCreated(data)
        } catch (reason) {
          if (!lifetime.signal.aborted) notify(reason?.message || t('dropFailed'))
        } finally {
          dropBusy = false
        }
      }

      function enable() {
        const disposers = []
        disposers.push(access.whenAccess('workspace/create', () => ctx.slots.inject('sidebar.workspaces.directoryFlow', () =>
          ctx.slots.register({ name: 'sidebar.workspaces.directoryFlow', priority: -1, inject: () => ({ openProject }) }, OpenProjectDialog))))
        // Keep the draft in the window overlay across sidebar and drawer layout changes.
        disposers.push(ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: menuId, locale: PROJECT_LOCALE }, ({ t }) => {
          const activeTarget = useSyncExternalStore(editor.subscribe, editor.getSnapshot)
          if (activeTarget && typeof activeTarget === 'object') return h(ProjectDialog, {
            key: activeTarget.id, draft: activeTarget, t, close: closeEditor,
            onSaved: project => { closeEditor(); revisionStore.bump(); void openCreated(project) },
          })
          return activeTarget && h(ManageProjectDialog, {
            key: activeTarget, workspaceId: activeTarget, t, close: closeEditor,
            onSaved: () => { closeEditor(); revisionStore.bump(); notify(t('saved'), true) },
          })
        })))
        disposers.push(ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: `${menuId}.drop`, locale: PROJECT_LOCALE }, ({ t }) =>
          h(SidebarDropOverlay, { store: dropStore, t }))))

        let dropClearTimer = null
        const cancelDropClear = () => {
          if (dropClearTimer === null) return
          clearTimeout(dropClearTimer)
          dropClearTimer = null
        }
        const clearDrop = () => { cancelDropClear(); dropStore.set(null) }
        const scheduleDropClear = (delay = 120) => {
          cancelDropClear()
          dropClearTimer = setTimeout(() => { dropClearTimer = null; dropStore.set(null) }, delay)
        }
        const onSidebarDragOver = event => {
          if (!isFileDrag(event.dataTransfer)) { clearDrop(); return }
          const target = sidebarDropTarget()
          if (!target || !insideRect(event, target.rect) || hasBlockingModal(target.column)) {
            clearDrop()
            return
          }
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation?.()
          setDropEffect(event, 'copy')
          dropStore.set({
            left: target.rect.left, top: target.rect.top, width: target.rect.width, height: target.rect.height,
            kind: hostPathFor() ? 'ready' : 'unsupported',
          })
          // A cancelled external drag does not always deliver dragleave/dragend; dragover repeats while active.
          scheduleDropClear(1200)
        }
        const onSidebarDragLeave = event => {
          if (!dropState) return
          const target = sidebarDropTarget()
          // A cancelled external drag can report (0, 0), which lies inside a sidebar anchored at the window edge.
          if (!target || !insideRect(event, target.rect) || (event.clientX === 0 && event.clientY === 0)) clearDrop()
          else scheduleDropClear(120)
        }
        const onSidebarDrop = event => {
          if (!isFileDrag(event.dataTransfer)) return
          const target = sidebarDropTarget()
          if (!target || !insideRect(event, target.rect) || hasBlockingModal(target.column)) {
            clearDrop()
            return
          }
          // Windows/Chromium otherwise defaults an external drop to MOVE when dropEffect is unset here.
          setDropEffect(event, hostPathFor() ? 'copy' : 'none')
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation?.()
          markHandledFileDrop()
          clearDrop()
          if (!hostPathFor()) { notify(t('dropUnsupported')); return }
          const { directories, sawFile } = droppedDirectoryPaths(event.dataTransfer)
          if (!directories.length) {
            if (sawFile) notify(t('dropFoldersOnly'))
            return
          }
          if (directories.length === 1) void createDroppedWorkspace(directories[0])
          else showEditor(createDraft(directories))
        }
        const onSidebarKeyDown = event => {
          if (event.key === 'Escape' && dropState) clearDrop()
        }
        const onPasteAfterDrop = event => {
          if (Date.now() - lastHandledFileDropAt > 300) return
          // Windows can deliver a stray paste to the focused editor right after an accepted file drop.
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation?.()
        }
        window.addEventListener('dragenter', onSidebarDragOver, true)
        window.addEventListener('dragover', onSidebarDragOver, true)
        window.addEventListener('dragleave', onSidebarDragLeave, true)
        window.addEventListener('drop', onSidebarDrop, true)
        window.addEventListener('dragend', clearDrop, true)
        window.addEventListener('keydown', onSidebarKeyDown, true)
        window.addEventListener('mouseup', clearDrop, true)
        window.addEventListener('paste', onPasteAfterDrop, true)
        window.addEventListener('blur', clearDrop)
        document.addEventListener('visibilitychange', clearDrop)
        disposers.push(() => {
          cancelDropClear()
          window.removeEventListener('dragenter', onSidebarDragOver, true)
          window.removeEventListener('dragover', onSidebarDragOver, true)
          window.removeEventListener('dragleave', onSidebarDragLeave, true)
          window.removeEventListener('drop', onSidebarDrop, true)
          window.removeEventListener('dragend', clearDrop, true)
          window.removeEventListener('keydown', onSidebarKeyDown, true)
          window.removeEventListener('mouseup', clearDrop, true)
          window.removeEventListener('paste', onPasteAfterDrop, true)
          window.removeEventListener('blur', clearDrop)
          document.removeEventListener('visibilitychange', clearDrop)
          dropBusy = false
          dropStore.set(null)
        })
        disposers.push(ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key: menuId }, () => h(Icon, { name: 'folder-plus' }))))
        disposers.push(ctx.contextMenus.register({
          id: menuId, target: 'workspace', order: 150,
          observe: ({ workspaceId }) => [ctx.locale, access.source('workspace', workspaceId, 'workspace/rename')],
          resolve({ workspaceId }) {
            if (!access.source('workspace', workspaceId, 'workspace/rename').getSnapshot()) return []
            return [{ id: 'manage-folders', label: t('manage'), icon: { key: menuId }, run: () => {
              if (access.source('workspace', workspaceId, 'workspace/rename').getSnapshot()) showEditor(workspaceId)
            } }]
          },
        }))
        const rightBarScope = ctx.inject(['sidebarRightTabs', 'sidebarRight'], child => {
          child.effect(() => child.sidebarRightTabs.register({
            id: filesTabId,
            kind: 'files',
            priority: 'extension',
            title: () => t('filesTitle'),
            guide: [{
              id: 'workspace',
              commandId: 'workspace.files',
              order: 10,
              title: () => t('filesGuideTitle'),
              description: () => t('filesGuideDesc'),
              icon: GuideArtworkFiles || (() => h(Icon, { name: 'folder', size: 20 })),
            }],
          }), 'PowerTools project files tab')
          child.effect(() => child.slots.inject('sidebar.right.pane.tab', () => child.slots.register({
            name: 'sidebar.right.pane.tab', key: filesTabId, locale: PROJECT_LOCALE,
            inject: () => ({
              revisionStore,
              openResource: address => child.sidebarRight.openResource(address),
              onManageProject: workspaceId => showEditor(workspaceId),
              notify,
            }),
          }, ProjectFilesTab)), 'PowerTools project files body')
          child.effect(() => child.slots.inject('sidebar.right.pane.tab.title', () => child.slots.register({
            name: 'sidebar.right.pane.tab.title', key: filesTabId,
          }, ProjectFilesTitle)), 'PowerTools project files title')
        })
        disposers.push(() => rightBarScope.dispose())
        const wsSignature = () => workspaceList.getSnapshot().items
          .map(row => `${row.workspaceId}:${row.title ?? ''}:${row.path ?? ''}`).join('\n')
        let lastWsSig = wsSignature()
        disposers.push(workspaceList.subscribe(() => {
          const nextSig = wsSignature()
          if (nextSig !== lastWsSig) {
            lastWsSig = nextSig
            revisionStore.bump()
          }
        }))
        return () => { editor.set(null); for (const dispose of disposers.reverse()) dispose() }
      }

      function refresh() {
        probe?.abort()
        const controller = new AbortController()
        probe = controller
        void request('capabilities', {}, controller.signal).then(info => {
          if (controller.signal.aborted) return
          const enabled = Boolean(info.projects)
          if (enabled === Boolean(installedPicker)) return
          disposeUI()
          installedPicker = null
          disposeUI = enabled ? enable() : () => {}
          installedPicker = enabled ? 'browse' : null
        }).catch(error => {
          if (!controller.signal.aborted && (error.status === 401 || error.status === 403)) {
            disposeUI()
            disposeUI = () => {}
            installedPicker = null
          }
        })
      }

      ctx.effect(() => {
        const off = ctx.on('connection/reset', refresh)
        refresh()
        return () => { off(); probe?.abort(); lifetime.abort(); disposeUI() }
      }, 'PowerTools project folder workflows')
    }

    function PowerToolsIcon({ size = 16 }) {
      return h(Icon, { name: 'layout-grid', size })
    }

    return {
      inject: ['slots', 'uiWorkspace', 'sessions', 'locale', 'contextMenus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(SESSION_LOCALE, sessionLocales), 'PowerTools session translations')
        const t = ctx.locale.bind(SESSION_LOCALE)
        const refresh = () => ctx.sessions.refresh()
        const teamViews = new Map()
        const overviewCache = new Map()
        const panelCache = new Map()
        const panelProps = () => ({ navigation: ctx.uiWorkspace, refresh, overviewCache, panelCache })
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL, locale: SESSION_LOCALE, inject: panelProps }, PowerTools))
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({ name: 'plugins.bundle.config', key: PANEL, locale: SESSION_LOCALE, inject: panelProps }, PowerToolsConfig))

        let deleteTarget = null
        const listeners = new Set()
        const deletion = {
          getSnapshot: () => deleteTarget,
          subscribe(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
          },
          set(target) {
            deleteTarget = target
            for (const listener of listeners) listener()
          },
        }
        const notify = (...args) => ctx.contextMenus.notify(...args)
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: PANEL, locale: SESSION_LOCALE,
          inject: () => ({ deletion, refresh, notify }),
        }, SessionOverlay))
        const deleteIcon = `${PANEL}.delete-session`
        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon', key: deleteIcon,
        }, () => h(Icon, { name: 'trash' })))
        ctx.effect(() => ctx.contextMenus.register({
          id: deleteIcon, target: 'session', order: 700,
          observe: () => [ctx.locale],
          resolve(target) {
            const summary = ctx.sessions.list.getSnapshot().byId[target.sessionId]
            if (!summary || summary.blank) return []
            return [{
              id: 'delete', label: t('delete'), icon: { key: deleteIcon },
              danger: true, separatorBefore: true, afterContent: true,
              run: () => deletion.set(target),
            }]
          },
        }), 'PowerTools session deletion menu')
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL, order: 20, label: '工具箱' }, PowerToolsIcon))
        const costCache = new Map()
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view', id: `${PANEL}.context`, order: 120, locale: SESSION_LOCALE, label: () => t('contextTab'),
          inject: () => ({ costCache }),
        }, ConversationContext))
        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view', id: `${PANEL}.team`, order: 121, locale: SESSION_LOCALE, label: () => t('teamTab'),
          inject: () => ({ navigation: ctx.uiWorkspace, teamViews }),
        }, ConversationTeam))
        installReadableTrajectory(ctx, t)
        installProjectFolders(ctx)
        const registerEnhanceSlot = () => {
          const activitySpec = ctx.slots.spec?.('conversation.input.activity') ?? ctx.slots.specOf?.('conversation.input.activity')
          if (activitySpec?.kind === 'single') {
            return ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
              name: 'conversation.input.right', id: PANEL, order: 15,
              inject: sessionId => ({ sessionId, teamViews }),
            }, EnhanceSlot))
          }
          return ctx.slots.register({
            name: 'conversation.input.activity', id: PANEL, order: 15,
            inject: sessionId => ({ sessionId, teamViews }),
          }, EnhanceSlot)
        }
        ctx.slots.inject('conversation.input.activity', registerEnhanceSlot)
      },
    }
  },
})
