// Preview mounts, search terms, usage notes and exports share each entry.
const libraryGroups = [
  { id: 'actions', name: '按钮与操作' },
  { id: 'choices', name: '选择与设置' },
  { id: 'inputs', name: '输入与编辑' },
  { id: 'navigation', name: '导航' },
  { id: 'overlays', name: '浮层' },
  { id: 'feedback', name: '反馈' },
  { id: 'layout', name: '浏览与布局' },
  { id: 'data', name: '数据与内容' }
];

const soundLabels = { rain: '雨声', wave: '海浪', wind: '微风' };
// Both original demos first appeared in the same gallery commit (7d1a19c).
const firstRelease = '2026-12-29T03:04:27+08:00';

const library = [
  {
    id: 'volume-slider', group: 'inputs', name: '刻度滑杆', family: 'Slider',
    widget: volumeSlider, publishedAt: firstRelease,
    keywords: '滑块 滑条 音量 范围 百分比 连续调节 精调 调音量 volume range',
    description: '拖动滑块或点按刻度，音量在 0% 到 100% 之间连续变化。当前读数和相邻刻度会跟随手指移动。',
    keyboard: '左右方向键微调 1%，Home 和 End 直接到达两端。',
    dependency: '先引入完整源码中的模板和注册脚本。用下面的标记替换示例实例，监听 volume-change。',
    format: value => value + '%',
    prompt: value => `用随附的 mk-volume-slider 控制应用内音量，初值 ${value}%，步长 1%，范围 0–100%。监听 volume-change，从 event.detail.value 获取整数。保留键盘操作和减少动态效果支持，不修改系统音量。`
  },
  {
    id: 'sound-selector', group: 'choices', name: '分段音源选择器', family: 'Radio Group',
    widget: soundSelector, publishedAt: firstRelease,
    keywords: '音源 单选 互斥 三选一 三个选项中选一个 切换音源 雨声 海浪 微风 分段控件 分段选择器 segmented control sound selector',
    description: '在雨声、海浪和微风中选一项。选中片滑过时，文字和图标会沿着边缘变色。',
    keyboard: '用方向键循环切换，Home 和 End 选择首项或末项。',
    dependency: '先引入完整源码中的样式、三项标记和 SoundSelector 函数。用下方代码替换示例的初始化语句，避免重复绑定。',
    format: value => soundLabels[value],
    prompt: value => `使用随附的 SoundSelector，保留雨声、海浪、微风三选一，默认选择${soundLabels[value]}（${value}）。监听 change，从 event.detail.value 读取 rain、wave 或 wind。保留方向键和选中片的反色效果。音频播放由宿主应用处理。`
  }
];

const ambient = ['sound-selector', 'volume-slider'];

function catalogMonths() {
  const format = new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long'
  });
  const months = new Map();
  const latest = [...library].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  for (const entry of latest) {
    const label = format.format(Date.parse(entry.publishedAt));
    if (!months.has(label)) months.set(label, []);
    months.get(label).push(entry);
  }
  return months;
}

function addDelivery(entry, mount) {
  library.push({
    ...entry, widget: componentWidget(mount),
    keywords: [entry.author, entry.key, entry.date, entry.keyboard].join(' '),
    dependency: '先引入完整源码中的 ' + mount.name + ' 函数，再使用下方标记和初始化代码。',
    format: value => value == null ? '' : JSON.stringify(value),
    prompt: value => '用 ' + mount.name + ' 接入' + entry.name + '，' + entry.description +
      '。初值为 ' + JSON.stringify(value) + '。在 changed 回调中读取实例的 value，切换主题时调用 setTheme。'
  });
}

// New entries use widget: componentWidget(mkD01). The site owns the examples
// and standalone document. Only the reviewed mount function travels with them.
function componentWidget(mount) {
  const id = 'host-' + mount.name;
  function usage(value, theme) {
    const initial = JSON.stringify(value).replaceAll('<', '\\u003c');
    return `<div id="${id}"></div>
<script>
${mount.name}(document.getElementById('${id}'), '${theme}', () => {}, ${initial});
</script>`;
  }
  return {
    mount, usage,
    source(value, theme) {
      return `<script>\n${mount.toString()}\n</script>\n${usage(value, theme)}`;
    }
  };
}
