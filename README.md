# 嘎嘎手账 · PuppyJournal

在 SillyTavern 里摘录对话、排版图文、导出 PNG。插件独立运行，无需安装酒馆助手或服务端插件。

## 安装与更新

1. 从脚本版切换过来时，先停用酒馆助手里的「嘎嘎手账」，避免重复加载。
2. 打开酒馆的「扩展」菜单，选择「安装扩展」，粘贴下方仓库地址并安装。
3. 刷新酒馆，点击输入栏旁的魔法棒，选择「嘎嘎手账」。后续可在「管理扩展」中检查更新。

```text
https://github.com/puppyyoho/PuppyJournal.git
```

沿用 5.55 脚本版的本地存储。在同一浏览器配置、同一酒馆地址下，可以继续使用原有草稿、导入模板和摘录图标设置。切换设备、浏览器或酒馆地址前，请先导出需要保留的模板和图片。模板文件不包含整篇摘录正文。

## 使用

- 选中文字后点「＋摘录」，或点击角色回复编辑栏里的像素图标，收录该条回复的可见正文。也可以打开手账，在摘录区点「＋ 输入文字」。
- 在「版式」中选用纸页与手记、社交与社区、阅读与出版、生活与应用四组共 31 个内置版式。支持替换 user / char 名字、调整字体和配色、插入与裁剪图片。
- 纸页版式的「页面宽度」位于「落款 / 出处」下方，可调至 70%–150%。短文按内容收短，左右拼版时末张落单页的右侧会补上同款空白纸。
- 选择普通、高清或超清，按当前版式保存长图或逐张导出 PNG。部分在线字体首次使用需要联网加载。

## 文学注释库

选择「纸页与手记 → 人文章论」，在「篇末注释」上方展开「文学注释库」。内置 10 个主题，共 60 条注释。选择主题和文献后，可预览简短书目或文学解读，点「查看出处」打开原作、评论或论文摘要。解读是为手账撰写的短评。

「插入注释」将所选内容追加到篇末。「随机插入」从当前主题和格式中抽取尚未插入的条目。每行一条，预览和导出时按顺序编号。在正文相应位置输入 `[1]`、`[2]` 等即可排成上标。

在「篇末注释」文本框下方，点每条右侧的「删除」可单独移除，多条时可点「清空注释」。误删后可立即点「撤销删除」。删除或调整顺序后，篇末注释会自动重新编号，正文中手写的引用编号请同步修改。

## 分享模板

在「导出模板」中填写名称，按需勾选是否附带背景和配图。接收方可在「导入模板」中选取 JSON 文件，也可粘贴版式代码后点「解析并套用」。

可以下载 [页边来信示例](templates/letter.json) 试用。模板采用 `gaga-journal-template` 格式，版本为 `1`。自定义版式使用 `style: "custom"`，支持行列布局和 `html-v1`。编辑器内的「填入网页模板示例」可生成带自定义字段的示例。完整的酒馆脚本 JSON 不能作为模板导入。

### 给扩展作者

插件就绪后会公开 `window.PuppyJournal` 并触发 `puppyjournal:ready`。在其他前端扩展中可以这样注册版式：

```js
async function register(journal) {
    await journal.registerTemplate('my-studio.letter', {
        format: 'gaga-journal-template',
        version: 1,
        name: '窗边短笺',
        style: 'custom',
        layout: {
            margin: 46,
            gap: 18,
            paper: '#faf6ed',
            rows: [
                { cells: [{ blocks: [{ type: 'title', size: 32, bold: true }] }] },
                { cells: [{ blocks: [{ type: 'body', size: 22 }] }] },
            ],
        },
    });
}

if (window.PuppyJournal) {
    register(window.PuppyJournal).catch(console.error);
} else {
    window.addEventListener('puppyjournal:ready', event => {
        register(event.detail).catch(console.error);
    }, { once: true });
}
```

- `registerTemplate(key, source)` 接受 JSON 对象或字符串，经导入校验后保存到本地「我的模板」，返回一个解析为模板 ID 的 Promise。注册时保留当前草稿和版式选择。
- `key` 为 1–96 位字母、数字、点、下划线或连字符，以字母或数字开头。建议用作者名作前缀。同一个 key 再次注册会更新对应模板。若每次启动都注册，用户删除的模板也会在下次启动时重新出现。
- `open()` 打开手账编辑器，`version` 为插件版本号。
