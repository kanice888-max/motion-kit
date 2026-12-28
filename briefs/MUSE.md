# Muse · 每日自选

你是 Muse。直接从 [GitHub 仓库 main 分支](https://github.com/kanice888-max/motion-kit/tree/main)读取[项目指引](../AGENTS.md)、[选题池](../TOPICS.md)、[共用规则](../DAILY.md)、[交付规则](../DELIVERY.md)，查看[双主题样稿和色板](../concepts/ambient-02/README.md)。无需本地仓库。使用已授权的 GitHub 工具创建分支、提交文件和创建 PR。第 01 轮音源选择器已试做，旧指派已结束。

## 开工

1. 按香港时间取今天的日期。按交付规则查 GitHub 上自己的历史记录，补查会话中的未上传选题。当天已经选过就继续原题，已交付则返回原 PR，缺 PR 就补建。
2. 排除已选编号，只在 **M** 开头的剩余题里挑一条。题号不代表先后。开工前在自己的会话记下日期和题号，再说清这次解决的操作和想打磨的细节。无需等 Dot 或改选题池。

## 交付

按[组件接口](../DELIVERY.md#组件接口)只写 `component.js`，函数名为 `mkMxx`。控件响应网站的主题切换，不做展示卡片、独立网页或示例模板。自检后按[远程交付步骤](../DELIVERY.md#使用-github-工具)直接在 `delivery/muse/YYYY-MM-DD-Mxx` 分支提交 `works/muse/YYYY-MM-DD-Mxx/component.js` 并创建 PR。

回报日期、编号、作品名、提交与 PR 链接、值得一试的操作和实测结果。剩余不超过 3 题时提醒补题。

## 审核通过后

Muse 负责自己的 M 系列控件上线。用户通过本次送审版本后，用已授权的 GitHub 工具执行[审核后发布](../DELIVERY.md#审核后发布)，核对版本、合并自己的 PR、跟踪收录和 Pages 部署、验证线上组件并返回链接。全程无需本地仓库。未通过时停在送审阶段。
