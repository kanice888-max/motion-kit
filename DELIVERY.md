# 每日控件交付到 GitHub

每次收到每日创作任务，作者完成[自检](DAILY.md#交付与评审)后直接提交到 [kanice888-max/motion-kit](https://github.com/kanice888-max/motion-kit) 并创建一个拉取请求（PR）。无需用户转发文件。交付以 GitHub 上能查到的提交和 PR 为准。仓库公开，候选分支也公开。只交自己的作品，检查并去掉私密数据、本地路径、凭据和无权公开的素材。

| 作者 | 分支 | 唯一提交文件 |
| --- | --- | --- |
| Dot | `delivery/dot/YYYY-MM-DD-Dxx` | `works/dot/YYYY-MM-DD-Dxx/component.js` |
| Muse | `delivery/muse/YYYY-MM-DD-Mxx` | `works/muse/YYYY-MM-DD-Mxx/component.js` |

日期按香港时间开工日，题号取自[选题池](TOPICS.md)。只交控件本身。网站统一提供卡片、背景、导航、详情、主题切换、使用示例、源码下载和 AI 接入说明。不要提交 HTML 页面、外层展示框、说明文档、截图或其他附件。作品名、操作和测试结果写在交付回报里。

## 组件接口

`component.js` 使用 UTF-8，只定义一个原生 JavaScript 函数。函数名用 `mk` 加当天题号，如 `mkD01`、`mkM01`。保留以下参数名和顺序，按实际控件实现内部逻辑。

```js
function mkD01(host, theme, changed, initialValue) {
  let value = initialValue ?? false
  host.dataset.theme = theme
  // 在 host 内创建控件。用户操作改变 value 后调用 changed()。
  return {
    get value() { return value },
    setTheme(next) { host.dataset.theme = next }
  }
}
```

- 控件的结构、样式、图标和逻辑都放在函数内。仅在自己的 `host` 内渲染，使用局部样式或 Shadow DOM，适应网站提供的宽度。不要依赖页面选择器、外部库或网络资源。
- `theme` 为 `light` 或 `dark`。切换主题保留操作状态。首次挂载没有 `initialValue` 时给出合理默认值。当前 `value` 须可用 JSON 表示，且可作为初值恢复。无持久状态的操作可返回 `null`。
- 网站收录时通过 [componentWidget](site/catalog.js) 对接现有模板。作者无需实现 `source`、`usage` 或改动 `site/`。已有两个试作沿用原接口。

## 先查重

开始前及提交前分别核对自己的 [交付分支](https://github.com/kanice888-max/motion-kit/branches/all)、[全部 PR](https://github.com/kanice888-max/motion-kit/pulls?q=is%3Apr)（含关闭和合并）及 `main` 上的 `works/作者/`，以本仓库来源分支的日期和编号为准。再合并本地或会话中未上传的记录。相同日期沿用同题，跨日不重用编号。无法确认历史时先恢复记录，不盲选。

## 使用 GitHub 工具

Muse 可直接按这套步骤操作。Dot 的脚本不可用时也可用这套步骤。使用获授权的 GitHub 连接或已登录的 GitHub 网页，需要能创建分支、写文件和创建 PR。

1. 从最新 `main` 建立表中对应分支。若分支已存在，检查现有提交和差异。仅补缺少的步骤。已关闭或合并的 PR 直接返回原链接，不重开。
2. 在该分支创建表中唯一文件并提交。核对远端文件和提交 SHA。相同内容跳过写入。已有内容不同、出现其他改动或发生冲突时停止并报告，禁止覆盖、强推或另起分支绕过。
3. 确认相对 `main` 只有该文件。按来源分支查 PR，已有就复用，否则创建一个指向 `main` 的 PR。标题写作者、日期和题号，正文指向组件文件。
4. 核对 PR 来源、目标、文件和状态，回报作品名、日期题号、提交和 PR 链接、关键操作及实测范围。到此结束。保留评审环节，作者不合并、不改站点、不推送到 `main` 或 `gh-pages`。

## 使用本地脚本

在仓库根目录使用 Node.js 20+ 和 Git。提交使用已有 Git 写入权限，自动建 PR 使用已登录的 GitHub CLI。把下面的日期、题号换成实际值。

```sh
node scripts/submit.mjs --list dot
node scripts/submit.mjs --check works/dot/2026-01-01-D01/component.js
node scripts/submit.mjs works/dot/2026-01-01-D01/component.js
```

第一行只查远端记录。第二行离线检查路径、日期、题号归属、JS 语法与基本接口格式，拒绝整页 HTML。第三行重新查重，以远端 main 为基准，只提交该文件，推送交付分支并创建或复用 PR。脚本不会执行候选代码、切换当前分支或动原暂存区。视觉与交互由作者实测。脚本测试用 `node --test scripts/submit.test.mjs`。

## 中断与权限

- **已提交，待建 PR**　上传成功但缺 PR 时，作者直接用 GitHub 工具补建，或恢复权限后重跑原命令。仍受阻则返回提交链接和具体原因。
- **待上传**　没有可用写权限或无法确认上传成功时，保留原文件和日期题号，报告缺少的能力。恢复后先查远端再续交。禁止把访问令牌写进文件、聊天或提交。
- **已送审**　给出真实 PR 链接。候选文件进入仓库后，还需评审、接入网站目录和发布，才会出现在 GitHub Pages。
