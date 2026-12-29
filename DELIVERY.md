# 每日控件交付到 GitHub

每次收到创作任务，作者完成[自检](DAILY.md#交付与自检)后直接提交到 [kanice888-max/motion-kit](https://github.com/kanice888-max/motion-kit) 并创建一个拉取请求（PR）。作者负责自检、[交叉审核](REVIEW.md)和线上回验，无需用户审批。定时任务按北京时间 04:00 前提交，05:00 前完成上线、线上回验和汇报。仓库公开，候选分支也公开。只交自己的作品，检查并去掉私密数据、本地路径、凭据和无权公开的素材。

| 作者 | 分支 | 唯一提交文件 |
| --- | --- | --- |
| Dot | `delivery/dot/YYYY-MM-DD-Dxx` | `works/dot/YYYY-MM-DD-Dxx/component.js` |
| Muse | `delivery/muse/YYYY-MM-DD-Mxx` | `works/muse/YYYY-MM-DD-Mxx/component.js` |

日期按北京时间开工日，题号取自[选题池](TOPICS.md)。只交控件本身。网站统一提供卡片、背景、导航、详情、主题切换、使用示例、源码下载和 AI 接入说明。不要提交 HTML 页面、外层展示框、说明文档、截图或其他附件。作品名、操作和测试结果写在交付回报里。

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
- 在函数体内可用两行注释填写卡片中文名称和实际键盘操作，例如 `// @name 导出按钮` 和 `// @keyboard 按 Enter 或空格导出，失败时可重试。`。名称限 40 字，缺省时使用选题池家族名。分类与用途由题号匹配。

## 先查重

开始前及提交前分别核对自己的 [交付分支](https://github.com/kanice888-max/motion-kit/branches/all)、[全部 PR](https://github.com/kanice888-max/motion-kit/pulls?q=is%3Apr)（含关闭和合并）及 `main` 上的 `works/作者/`，以本仓库来源分支的日期和编号为准。再合并本地或会话中未上传的记录。日期仅记录开工日，同日数量不限。加做时每件使用不同的未用题号、目录、分支和 PR。重试原任务沿用原编号，跨日也不重用已选编号。无法确认历史时先恢复记录，不盲选。

## 使用 GitHub 工具

两位作者都可通过已授权的 GitHub 连接操作。自动发布限本仓库现有账号 `kanice888-max` 在仓库内建立的交付分支及其本人创建、编辑的 PR。外部账号、派生仓库和草稿均不自动发布。无需作者执行 GitHub Approve 或手动合并。

1. 新作品从最新 `main` 创建专属分支，提交表中唯一文件。先核对远端内容和最新提交 SHA。原分支已有作品就沿用，禁止覆盖未知改动或强推。
2. 按来源分支查 PR，已有就复用。已合并直接检查部署，关闭未合并就停止并回报。需要修正自己的作品时在原分支追加提交，重新自检。
3. 自检通过后，以 `main` 为目标创建或更新 PR。标题写作者、日期、题号和作品名，正文写作品路径、实测情况及下方自检标记。

## 自检与自动发布

1. **自检当前版本**　按 [DAILY.md](DAILY.md#交付与自检) 验收静态、操作和复用。确认主题切换、窄屏、关键交互、键盘及初值恢复没有阻塞问题。自检不通过就修复并重测，不标记通过。已有测试只在对应同一提交时复用。
2. **记录结果**　在 PR 描述正文中单独写一行 `Self-checked: <SHA>`，把整个 `<SHA>` 换成该 PR 最新 head 的完整 40 位小写提交号。只保留一行标记，不加引号或反引号。旧 PR 保留测试记录，删去等待用户审批的旧句子并补上标记。同一版本无需重复提交。审稿意见须由对方单独发表普通评论。
3. **互审与收录**　创建或编辑 PR 正文后，[Motion Kit delivery](https://github.com/kanice888-max/motion-kit/actions/workflows/delivery.yml) 从 main 读取校验程序，检查作者、分支、日期、题号、唯一新增文件、组件接口、去重及自检版本。标记缺失或版本变化时不会合并。自检通过后立即去审对方的作品，按[互审规则](REVIEW.md)在对方 PR 发表意见。自己的作品经对方通过，或无人审核满 40 分钟且没有未解决的修改或阻断意见时，GitHub Actions 锁定该 SHA 自动合并并触发 [Motion Kit Pages](https://github.com/kanice888-max/motion-kit/actions/workflows/pages.yml)。作者跟踪两项工作流，不能只看第一步校验成功。
4. **线上回验**　在[收录清单](https://kanice888-max.github.io/motion-kit/deliveries.json)核对题号和日期，打开首页检查分类、搜索、卡片交互及详情页主题切换。详情地址为 `https://kanice888-max.github.io/motion-kit/#/components/d01`，末段替换为小写题号。两件相继合并时，以包含两者的最新构建为准。
5. **回报**　给出作品名、日期、编号、PR、部署记录、详情链接、关键操作、实测情况和互审结果。若受阻，在 05:00 前明确说明停在哪一步和原因。未完成回验不能宣称已验收。

## 使用本地脚本

在仓库根目录使用 Node.js 20+ 和 Git。提交使用已有 Git 写入权限，自动建 PR 使用已登录的 GitHub CLI。把下面的日期、题号换成实际值。

```sh
node scripts/submit.mjs --list dot
node scripts/submit.mjs --check works/dot/2026-01-01-D01/component.js
node scripts/submit.mjs --self-checked works/dot/2026-01-01-D01/component.js
```

第一行查远端记录。第二行离线检查文件格式和 JS 语法。第三行只在作者已实测通过后执行，脚本重新查重、提交单个文件，并在新 PR 正文自动写入自检版本。已有 PR 时按上面的步骤更新正文。脚本不会执行候选代码、切换分支或动原暂存区。不加 `--self-checked` 提交时不自动标记。

## 中断与权限

- 上传或建 PR 受阻时先查远端状态，保留原文件和题号，使用 GitHub 工具补齐剩余步骤。禁止把令牌写进文件、聊天或提交。
- 校验失败时查看日志，修复后重新自检并更新原 PR 正文中的版本号。旧 PR 未触发时从 main 运行 Motion Kit delivery，系统仅补查已标记当前版本自检通过的交付，仍遵守互审规则。已合并后若发布触发失败，从 main 重跑或手动启动 Motion Kit Pages，不重复合并。
- 不改站点模板、其他作者的文件或工作流，不直接推送 main 或 gh-pages。
