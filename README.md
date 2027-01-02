# Motion Kit

面向网页与应用开发的动态 UI 组件库。让设计师、开发者和 AI 能按使用场景找到组件，试用它，理解适用边界，再把它接入自己的产品。

[在线试用组件](https://kanice888-max.github.io/motion-kit/) · [封面导出](https://kanice888-max.github.io/motion-kit/#/examples/covers) · [环境音面板](https://kanice888-max.github.io/motion-kit/#/examples/ambient)

## 组合示例

「封面导出」用轮播选择一张矢量封面，用原位重命名修改对应的文件名。每张封面独立保存当前会话中的名称。「下载 SVG」导出当前画面，「下载组合 HTML」保存三张封面、当前选择和已确认的名称，可离线试用。线上构建直接复用已收录的 M17 和 D06。

「环境音面板」把分段音源选择器和刻度滑杆放在一起。点击「下载组合 HTML」可离线操作，打开时保留下载时的音源、音量和深浅主题。面板只演示交互，不播放声音。

每个组合示例都在「用到的组件」下方提供「下载组合 HTML」。组合示例由网站维护者按实际用途挑选并实现。Dot 和 Muse 只交付单件组件。

## 本地预览

在项目根目录运行 `node preview.mjs`，访问 [Motion Kit 首页](http://127.0.0.1:4173/)。无需安装依赖。端口被占用时可运行 `node preview.mjs 4174`，使用对应端口。服务只监听本机，在前台运行时按 Ctrl+C 停止。

首页收录 Dot 的刻度滑杆与 Muse 的分段音源选择器两个试作。直接在卡片上操作，点底部名称行进详情，或从左侧进入[环境音面板](http://127.0.0.1:4173/#/examples/ambient)一起试用。切换页面保留当前值，刷新恢复到海浪和 68%。面板只演示交互，不播放声音。

详情页可下载含当前设置的独立 HTML，或复制用法、完整源码和给 AI 的接入说明。站点使用原生 HTML、CSS 和 JavaScript，组件实现位于 [site/components](site/components/)，目录和搜索词由 [site/catalog.js](site/catalog.js) 管理。

## 网站发布

网站源码在 `main` 分支的 `site/` 下。Dot 和 Muse 按[发布步骤](DELIVERY.md#自检与自动发布)先自检再[交叉审核](REVIEW.md)，通过后[自动合并](.github/workflows/delivery.yml)，无需用户审核。无人审核满 40 分钟的作品可标记待补审并发布。已要求修改或阻断的作品必须复审通过。[GitHub Actions](.github/workflows/pages.yml) 核对版本与来源，生成网站和[每日收录清单](https://kanice888-max.github.io/motion-kit/deliveries.json)，自动部署到 Pages。只有构建输出 `dist/` 会部署。原来的 `gh-pages` 分支保留历史，不再用 subtree 推送。预览脚本仅展示基础模板和两个试作。

## 创作入口

当前先做常用 UI Kit 控件。定时任务默认每天每人从[选题池](TOPICS.md)选一题，同日加做不限数量，每件独立交付。Dot 选 D，Muse 选 M，先后顺序自定。[项目指引](AGENTS.md)负责分工，[创作规则](DAILY.md)统一设计与验收。

- [Dot 入口](briefs/DOT.md)　`你是 Dot。请在 motion-kit 根目录读取 AGENTS.md 和 briefs/DOT.md，按 TOPICS.md 与 DAILY.md 自选并完成今天的一件控件。`
- [Muse 入口](briefs/MUSE.md)　`你是 Muse。请从 GitHub 仓库 kanice888-max/motion-kit 的 main 分支读取 briefs/MUSE.md，按其中链接读取项目指引、选题池、共用规则与视觉样稿，查上次记录，自选并完成今天的一件控件。`

两人共享[黑白样稿与品牌色板](concepts/ambient-02/README.md)。每日任务启动后，按[GitHub 交付规则](DELIVERY.md)直接提交到各自的独立分支并创建 [PR](https://github.com/kanice888-max/motion-kit/pulls)。Dot 可用本地脚本，Muse 可直接用 GitHub 工具。定时启动由各自的任务负责。定时任务按北京时间 04:00 前提交，随后互审，05:00 前完成上线、线上回验和汇报。

## 从产品需求开始

先确定用户在界面里要完成什么，再选择合适的组件。保留熟悉的操作习惯，让反馈跟得上输入，让动效说明状态、去向或结果。文字和背景效果可以专注于视觉表达。

## 计划中的资源

| 资源 | 使用方式 |
| --- | --- |
| 产品组件 | 按按钮、输入、选择、导航、反馈等任务查找和试用 |
| 页面区块 | 在真实内容和布局中组合多个组件 |
| 文字动效 | 为标题、数字和内容切换设计节奏 |
| 背景效果 | 在真实前景下检查构图、可读性和动态表现 |

探索性的方案先在实验区验证。正式目录按用途组织，可以收录面向不同场景的同类变体。

## 第一个里程碑

选一个常见产品场景，用少量组件验证从查找、体验到接入的全过程。先让这些组件在同一页面上配合自然，再决定下一批建设方向。
