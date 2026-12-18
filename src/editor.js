// The editor is mounted inside a shadow root to isolate it from chat themes.
export const editorMarkup = String.raw`<style>
:host{all:initial;display:block;color:#302f2b;font:15px/1.5 var(--journal-family,inherit);color-scheme:light}
*{box-sizing:border-box}
button,input,select,textarea{font:inherit;color:inherit}
button,select{cursor:pointer}
button{background:transparent;border:1px solid #ccc8bd;border-radius:7px;padding:6px 11px}
button:hover,button:focus-visible{background:#e8e6dd}
button:disabled{opacity:.42;cursor:default}
button.primary{background:#34463f;color:white;border-color:#34463f}
button:focus-visible,input:focus-visible,textarea:focus-visible,select:focus-visible{outline:2px solid #587362;outline-offset:1px}
input:not([type=file]),textarea,select{background:#fffdf8;border:1px solid #c9c7bc;border-radius:6px;padding:7px 9px;width:100%}

.shell{font-family:var(--journal-family);display:flex;flex-direction:column;height:min(84dvh,880px);background:#f7f6ef;color:#2b302c}
.bar,.foot{display:flex;align-items:center;gap:10px;padding:11px 18px;border-bottom:1px solid #d5d3c9}
.bar h2{margin:0;font-size:21px;font-weight:600}
.bar small{font-size:13px;color:#52655a}
.end{margin-left:auto}
.close{font-size:20px;padding:1px 10px}
.main{display:grid;grid-template-columns:minmax(245px,310px) 1fr;min-height:0;flex:1}
.edit{padding:16px;overflow:auto}
.edit>label,.heading{display:block;font-weight:600;margin:13px 0 5px}
.edit>label:first-child{margin-top:0}
#study-library{margin:14px 0 10px;padding:10px 12px;background:#f0f1e9;border:1px solid #d5d9cd;border-radius:8px;font-size:14px}
#study-library summary{font-weight:600;color:#354d41;cursor:pointer}
.study-fields,.study-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}
.study-fields label{min-width:0}
.study-fields label:last-child{grid-column:1/-1}
.study-fields select{display:block;min-width:0;padding:6px 4px;margin:3px 0 0;text-overflow:ellipsis}
.study-preview{margin:10px 0 3px;line-height:1.65;overflow-wrap:anywhere}
#study-library a{color:#3e604f;font-size:13px;text-underline-offset:3px}
.study-actions button{padding:7px 3px}
#study-library [role=status]:not(:empty){display:block;color:#405947;margin-top:7px;font-size:13px}
#study-note-list:not(:empty){margin:4px 0 10px;font-size:13px}
#study-note-list>div{display:flex;align-items:center;gap:6px;padding:4px 0;border-bottom:1px solid #deded5}
#study-note-list strong{margin-right:auto;color:#405947}
#study-note-list span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#study-note-list button{flex:none;min-height:34px;padding:4px 8px;color:#824336}
.styles{display:grid;grid-template-columns:1fr 1fr;gap:5px}
.styles button{padding:7px 3px;border-left:5px solid var(--swatch);background:var(--paper)}
.styles button[aria-pressed=true]{outline:2px solid #445b4e;outline-offset:-2px;font-weight:bold}
.photo,.actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.photo img{width:42px;height:42px;object-fit:cover}
.photo select{margin-top:2px}
.entries{display:grid;gap:8px}
.entry{border-top:1px solid #d5d2c7;padding-top:8px}
.entry .meta{display:flex;align-items:center;gap:4px;margin-bottom:4px}
.meta b{margin-right:auto;font-size:13px}
.meta button{padding:3px 7px}
.entry textarea{resize:vertical;min-height:62px}
.entry .actions select{width:auto;font-size:13px}
.entry .actions label{font-size:13px}
.stage{background:#e6e8e0;overflow:auto;padding:20px;min-width:0}
.spread{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;align-items:start;max-width:1100px;margin:auto}
.spread:has(.page:only-child){grid-template-columns:minmax(0,470px);justify-content:center}
.page{width:100%;aspect-ratio:720/1000;box-shadow:0 3px 12px #24362120}
.page canvas{display:block;width:100%;height:100%}
.empty{font-size:14px;line-height:1.7;color:#535f56;margin:8px 0}
.foot{border-top:1px solid #d5d3c9;border-bottom:0;flex-wrap:wrap;padding-block:9px}
.foot output{flex:1;min-width:85px;font-size:12px}
.tabs{display:none}
button[hidden],[hidden]{display:none!important}

@media(max-width:760px){.shell{height:90dvh}
.tabs{display:flex;gap:5px;padding:6px 12px;border-bottom:1px solid #d5d3c9}
.tabs button[aria-pressed=true]{background:#dce3d8}
.main{display:block}
.stage,.edit{height:100%}
.shell[data-view=edit] .stage,.shell[data-view=preview] .edit{display:none}
.spread{grid-template-columns:minmax(0,490px);justify-content:center}
.stage{padding:12px}
.bar,.foot{padding-inline:12px}
.edit{padding:12px}
.foot button{padding:6px 8px}
}

input[type=checkbox]{width:auto}
input[type=range]{accent-color:#436851;padding:0;border:0}
details{margin:12px 0}
summary{cursor:pointer}
.tune{display:grid;grid-template-columns:1fr 3.6em;gap:2px 8px;margin:8px 0}
.tune input{grid-column:1/-1}
.tune output{text-align:right}
.photo select{margin:0}
.photo img{border-radius:4px}
.styles button{color:var(--ink);min-height:37px}
.styles button[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--swatch)}
.spread.grouped,.spread.grouped:has(.page:only-child){grid-template-columns:minmax(0,1fr)}
.cropDialog{border:1px solid #bcbeb2;border-radius:12px;background:#faf9f3;color:#28372c;width:min(410px,92vw);max-height:90dvh;overflow:auto;font:inherit}
.cropDialog::backdrop{background:#15201aaa}
.cropDialog canvas{display:block;max-width:100%;max-height:34dvh;object-fit:contain;margin:8px auto;touch-action:none;cursor:grab}
.cropDialog label{display:block}
.cropDialog h3{margin:0}
.downloads{max-height:15dvh;overflow:auto;margin:0;padding:0 14px;background:#eeeee5}
.downloads a{display:inline-block;margin:4px;color:#30523e}
.downloads summary{padding:6px}
.crop-actions{display:flex;gap:8px;justify-content:flex-end}

.inks{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px;margin:7px 0}
.inks label{min-width:0;display:grid;grid-template-columns:32px 1fr;gap:3px;align-items:center}
.inks input[type=color]{width:32px;height:34px;padding:2px}
.inks input[type=text]{width:100%;padding:5px 2px;font:12px monospace}
.inks select{min-width:0}
.styles#styles button{color:#343b35;background:#fbfaf4;border-left:1px solid #ccc8bd}
.styles button[aria-pressed=true]{outline:2px solid #51614f;box-shadow:none}
.savePair{display:flex;gap:4px}
.savePair button{white-space:nowrap}

.gapTools{width:100%;display:grid;grid-template-columns:auto minmax(0,1fr) 4.25em;gap:10px;align-items:center;margin:8px 0 12px}
.gapTools label{white-space:nowrap;font-size:14px}
.gapTools input[type=range]{width:100%;min-width:0;height:26px;margin:0;padding:0;border:0;background:transparent}
.gapValue{display:flex;align-items:center;justify-content:center;gap:3px;padding:3px 6px;border:1px solid #cbc9bd;border-radius:6px;background:#fffdf8;font:14px/1.45 system-ui,sans-serif;font-variant-numeric:tabular-nums}
.gapValue input[type=number]{width:2ch;box-sizing:content-box;padding:2px;border:0;border-radius:2px;background:transparent;text-align:right;appearance:textfield}
.gapValue input::-webkit-inner-spin-button,.gapValue input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.gapValue span{font-size:11px;color:#63695f}
.paperColorRow{display:grid;grid-template-columns:minmax(0,1fr) 36px;gap:8px;align-items:end}
.paperColorRow input[type=color]{height:34px;padding:3px;margin:0 0 1px;cursor:pointer}

.socialMode .colorActions{display:none}
.colorActions{display:flex;gap:6px}
#socialCropTools{margin-top:12px}
#socialCropCanvas{display:block;width:100%;height:auto;touch-action:none;cursor:grab;border-radius:5px}
#socialCropCanvas:active{cursor:grabbing}
#socialCropTools small{display:block;color:#6b756a;margin:5px 0}
#socialFields label{display:block;margin-top:10px}
#socialFields .actions{margin-top:8px}
#paletteControls>label{display:block;margin:13px 0 5px;font-weight:600}

.pagerInputs{display:grid;grid-template-columns:1fr 1fr;gap:10px}
#pagerSettings small{display:block;color:#6b756a;margin-top:8px}
#pagerSettings input[type=checkbox]{width:auto}

.moment-help{font-size:12px;color:#697267;line-height:1.6}
#momentsFields label{display:block;margin:10px 0 5px}
#momentsFields textarea{min-height:90px;resize:vertical}
#momentsFields input[type=checkbox]{width:auto}
.moment-actions{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}

.moment-comment{min-width:0;margin:10px 0;padding:10px;border:1px solid #d6d5ca;border-radius:8px}
.moment-comment legend{padding:0 5px;font-size:13px}
.moment-comment .comment-tools{display:flex;align-items:center;gap:5px}
.moment-comment .comment-tools select{flex:1;min-width:0}
.moment-comment .comment-tools button{padding:4px 7px}
#momentsFields .moment-comment label{font-size:13px;margin:7px 0 0}
#momentsFields .moment-comment textarea{min-height:75px}
#momentCommentList{min-width:0}

#weiboFields label{display:block;margin-top:10px}
#weiboFields input[type=checkbox]{width:auto}

#xFields label{display:block;margin-top:10px}
#xFields input[type=checkbox]{width:auto}

</style>
<div class="shell" data-view="edit">
<header class="bar"><h2>嘎嘎手账</h2><small id="count"></small><button class="end close" id="close" aria-label="关闭手账">×</button></header>
<nav class="tabs"><button id="editTab" aria-pressed="true">编辑</button><button id="previewTab" aria-pressed="false">看排版</button></nav>
<div class="main"><section class="edit"><label for="title">标题</label><input id="title" placeholder="写下标题，也可以留白" autocomplete="off">
<div class="heading">版式</div><div class="styles" id="styles"></div>
<label for="fontSelect">手账字体</label><select id="fontSelect"></select><button id="fontRetry" hidden>重新加载字体</button><p id="fontNotice" class="moment-help"></p><label for="qualitySelect">导出清晰度</label><select id="qualitySelect"><option value="normal">普通 · 720 px</option><option value="hd">高清 · 1440 px</option><option value="ultra">超清 · 2160 px</option></select><div id="paletteControls"><label for="palette">配色</label><select id="palette"></select>
<details><summary>自定义颜色与选词画笔</summary><div class="inks"><select aria-label="上色位置" id="colorRole"></select><select aria-label="颜色类型" id="inkMode"><option value="solid">纯色</option><option value="gradient">双色渐变</option></select><label><input type="color" id="inkA" aria-label="起始色"><input type="text" id="inkHexA" aria-label="起始色值"></label><label id="endInk"><input type="color" id="inkB" aria-label="结束色"><input type="text" id="inkHexB" aria-label="结束色值"></label></div><div class="savePair"><input id="schemeName" aria-label="配色名称" placeholder="自定义配色名称"><button id="saveScheme">保存配色</button></div></details>
</div><div id="socialFields"></div><div id="weiboFields" hidden></div><div id="xFields" hidden></div><div id="momentsFields" hidden></div><label id="bylineLabel" for="byline">落款 / 出处</label><input id="byline" placeholder="可选">
<label id="sheetLabel" for="sheetMode">手账页拼版</label><select id="sheetMode"><option value="1">单页</option><option value="2">左右拼图 · 每两页一张</option><option value="4">四格拼图 · 每四页一张</option></select><div id="pageGapTools" class="gapTools"><label for="pageGapRange">页间距</label><input type="range" min="0" max="64" step="1" id="pageGapRange"><span class="gapValue"><input type="number" min="0" max="64" step="1" inputmode="numeric" aria-label="页间距像素值" id="pageGap"><span>px</span></span></div>
<details><summary>字号与段落</summary><div id="typeControls"></div><label id="indentRow"><input type="checkbox" id="indent"> 正文首行缩进 2em</label></details>
<div class="heading">配图</div><div class="photo"><img id="thumb" alt="已选配图" hidden><button id="upload">上传配图</button><button id="cropPhoto" hidden>裁剪</button><button id="removePhoto" hidden>移除</button><input id="file" type="file" multiple accept="image/*" hidden><select id="photoChoice" aria-label="选择编辑的配图" hidden></select><select id="photoGrid" aria-label="配图拼法"><option value="1">配图逐张排列</option><option value="2">配图左右拼</option><option value="4">配图四格拼</option></select><div id="photoGapTools" class="gapTools"><label for="photoGapRange">照片间距</label><input type="range" min="0" max="64" step="1" id="photoGapRange"><span class="gapValue"><input type="number" min="0" max="64" step="1" inputmode="numeric" aria-label="照片间距像素值" id="photoGap"><span>px</span></span></div><select id="anchor" aria-label="配图位置" hidden></select></div>
<div id="socialCropTools" hidden><canvas id="socialCropCanvas" width="720" height="288" tabindex="0" aria-label="拖动主图取景，也可用方向键微调"></canvas><small>拖动图片选择取景 · 自动铺满横幅</small><label>放大<input id="socialZoom" type="range" min="1" max="6" step=".02"></label><button id="socialCropReset">居中复位</button></div><div class="heading">摘录</div><div id="entries" class="entries"></div><p class="empty" id="hint">回到聊天，选中一个词或一段长文，点「＋ 摘录 1」。下一处选文会接着编号。</p>
</section><section class="stage" aria-label="排版预览"><div id="spread" class="spread"></div></section></div>
<dialog class="cropDialog" id="cropDialog" aria-label="裁剪配图"><h3>裁剪配图</h3><canvas id="cropCanvas" aria-label="拖动照片调整取景"></canvas><label id="ratioRow">取景比例<select id="ratio"><option value="cell">跟随拼图格</option><option value="original">原图比例</option><option value="square">正方形</option><option value="free">自由比例</option></select></label><label id="aspectRow" hidden>宽高比<input id="aspect" type="range" min="0.25" max="3.5" step=".01"></label><label>缩放<input id="zoom" type="range" min="1" max="6" step=".02"></label><label>横向位置<input id="cx" type="range" min="0" max="1" step=".001"></label><label>纵向位置<input id="cy" type="range" min="0" max="1" step=".001"></label><div class="crop-actions"><button id="cropReset">复位</button><button id="cropCancel">取消</button><button id="cropApply" class="primary">应用</button></div></dialog>
<details id="downloads" class="downloads" hidden><summary>逐张保存 PNG</summary><div id="links"></div></details>
<footer class="foot"><output id="status" role="status"></output><button id="clear">清空</button><button id="long">存长图</button><button class="primary" id="pages">逐张导出 PNG</button></footer></div>`;
