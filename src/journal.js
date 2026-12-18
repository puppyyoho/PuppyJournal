import { editorMarkup } from './editor.js';
import { noteGroups } from './literary-notes.js';
import { literaryImages } from './literary-images.js';

const assetUrl = name => new URL('../assets/' + name, import.meta.url).href;

export async function startJournal(){
  const host=window;
  const doc=host.document, singleton='__paperJournalV1';
  host[singleton]?.dispose();
  const abort=new host.AbortController();
  const on=(target,name,fn,options={})=>target.addEventListener(name,fn,{...options,signal:abort.signal});
  const make=(tag,txt)=>{const n=doc.createElement(tag);if(txt!==undefined)n.textContent=txt;return n};
  const uid=()=>host.crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
    const roleNames={paper:'纸面背景',title:'标题',body:'正文',em:'重点段',credit:'落款',brush:'选词画笔'};
  const schemes={
    letterWhite:['信纸暖白','#fbf9f6','#24211f','#282521','#776b62','#746b65','#776b62'],
    bookBlue:['湖蓝书墨','#fcfcfb','#151b1e','#20252a','#7892a5','#506477','#627d93'],
    reader:['阅读白','#ffffff','#202429','#353a40','#427ee6','#6d7785','#3679de'],
    linen:['燕麦墨黑','#f7f3e9','#292d29','#393e39','#77533b','#696556','#91553c'],
    dusk:['靛蓝暖白','#303351','#fff8e9','#eeeadd','#e7cda4','#d5c9b7','#f3cd92'],
    mint:['墨夜薄荷','#1c2425','#aff3dc','#e2e6df','#86d5bd','#a4beb6','#97e8d2'],
    willow:['雨后青瓷',['#f1f7ef','#e3eeef'],'#284947','#344e4a',['#246e72','#557847'],'#5d7164','#327471'],
    rose:['胭脂信纸',['#fbf3ec','#f1dfe2'],'#633748','#4e3940','#9a475e','#7a5c62','#9a3c61'],
    cobalt:['群青印刷','#f6f6f0','#293e83','#2e3240','#334da2','#535d7b',['#315698','#84507d']]
  };
  function paletteFrom(key){
    const vals=schemes[key].slice(1);
    return Object.fromEntries(Object.keys(roleNames).map((k,i)=>[k,Array.isArray(vals[i])?[...vals[i]]:[vals[i],null]]));
  }
  function legacyPalette(style){
    const [,bg,body,em]=formats[style];const colors=paletteFrom('linen');
    Object.assign(colors,{paper:[bg,null],body:style==='rain'?['#256785','#557748']:[body,null],title:[style==='tide'?em:body,null],em:[em,null],credit:[em,null],brush:[em,null]});return colors;
  }
  function fillInk(g,pair,x,y,w,h=0){
    if(!pair[1]||pair[0]===pair[1])return pair[0];
    const grad=g.createLinearGradient(x,y,x+Math.max(1,w),y+h);grad.addColorStop(0,pair[0]);grad.addColorStop(1,pair[1]);return grad;
  }
  function replaceRange(spans,lo,hi,ink){
    const next=[];
    for(const s of spans||[]){
      if(s.b<=lo||s.a>=hi){next.push(s);continue}
      if(s.a<lo)next.push({...s,b:lo});if(s.b>hi)next.push({...s,a:hi});
    }
    if(ink)next.push({a:lo,b:hi,ink:[...ink]});
    return next.sort((a,b)=>a.a-b.a);
  }
  function adjustRanges(e,newText,field="spans",textKey="text"){
    const old=e[textKey],ranges=e[field]||[];
    if(!ranges.length)return;
    let a=0,b=old.length,c=newText.length;
    while(a<b&&a<c&&old[a]===newText[a])a++;
    while(b>a&&c>a&&old[b-1]===newText[c-1]){b--;c--}
    const shift=c-b;
    e[field]=ranges.flatMap(s=>{
      if(s.b<=a)return [s];
      if(s.a>=b)return [{...s,a:s.a+shift,b:s.b+shift}];
      const result=[];
      if(s.a<a)result.push({...s,b:a});
      if(s.b>b)result.push({...s,a:c,b:s.b+shift});
      return result;
    });
  }
function musicSelectionButtons(entry, textarea, actions) {
  function apply(highlight) {
    const a = textarea.selectionStart, b = textarea.selectionEnd;
    if (a === b) {
      textarea.focus();
      notice('请先在这条摘录里选中歌词。');
      return;
    }
    // For an old whole-paragraph mark, the first explicit selection refines it.
    const prior = entry.musicHighlights ?? (!highlight && entry.mark ? [{a:0,b:entry.text.length}] : []);
    const pieces = replaceRange(prior, a, b, highlight ? [] : null);
    const ranges = [];
    for (const part of pieces) {
      const last = ranges.at(-1);
      if (last && last.b === part.a) last.b = part.b;
      else ranges.push({a:part.a, b:part.b});
    }
    entry.musicHighlights = ranges;
    changed();
    notice(highlight ? '已高亮选中的歌词。' : '已取消选区高亮。');
  }
  for (const [label, on] of [['高亮选句',true], ['取消选区高亮',false]]) {
    const button = miniButton(label, null, () => apply(on));
    button.addEventListener('mousedown', event => event.preventDefault());
    actions.append(button);
  }
}
function musicSelectionSnapshot(snapshot) {
  const ink = [snapshot.qqmusic.accent, null];
  const entries = snapshot.entries.map(entry => {
    let spans = entry.spans || [];
    const legacy = entry.musicHighlights == null && entry.mark;
    for (const {a,b} of entry.musicHighlights || []) spans = replaceRange(spans, a, b, ink);
    return {...entry, mark:legacy, spans};
  });
  return {...snapshot, entries};
}
  function rangeButtons(e,t,actions){
    function apply(ink){
      const a=t.selectionStart,b=t.selectionEnd;
      if(a===b){notice('先在这段摘录里选中要改色的字。');t.focus();return}
      e.spans=replaceRange(e.spans,a,b,ink);changed();notice(ink?'选中文字已上色':'选中文字已恢复段落颜色');
    }
    const wrap=make('span');wrap.className='colorActions';
    wrap.append(miniButton('选词上色','用选词画笔为选区上色',()=>apply(draft.colors.brush)),miniButton('清除选区色',null,()=>apply(null)));actions.append(wrap);
  }
  function syncInk(){
    const pair=draft.colors[el('colorRole').value||'paper'];
    el('inkA').value=pair[0];el('inkB').value=pair[1]||pair[0];el('inkHexA').value=pair[0];el('inkHexB').value=pair[1]||pair[0];
    el('inkMode').value=pair[1]?'gradient':'solid';el('endInk').hidden=!pair[1];
  }
  function syncColors(){
    const select=el('palette');select.replaceChildren();
    const option=(v,name)=>{const o=make('option',name);o.value=v;select.append(o)};
    option('','自定义配色');for(const [k,vals] of Object.entries(schemes))option(k,vals[0]);
    for(const item of draft.savedColors)option(item.id,item.name);
    select.value=draft.scheme||'';syncInk();
    syncGaps();
  }
  function syncGaps(){
    for(const k of ['pageGap','photoGap']){
      el(k).value=draft[k];el(k+'Tools').hidden=isPost()||(k==='pageGap'?draft.sheetMode:draft.photoGrid)===1;
      el(k+'Range').value=draft[k];
    }
  }
  function colorControls(){
    for(const [k,name] of Object.entries(roleNames)){const o=make('option',name);o.value=k;el('colorRole').append(o)}
    el('palette').onchange=e=>{
      const key=e.target.value;if(key){draft.colors=schemes[key]?paletteFrom(key):structuredClone(draft.savedColors.find(item=>item.id===key).colors)}
      draft.scheme=key;syncColors();changed();
    };
    el('colorRole').onchange=syncInk;
    const update=(i,v)=>{draft.colors[el('colorRole').value][i]=v;draft.scheme='';el('palette').value='';syncInk();changed()};
    el('inkMode').onchange=e=>update(1,e.target.value==='solid'?null:(draft.colors[el('colorRole').value][0]==='#527a72'?'#a06a76':'#527a72'));
    for(const [i,k] of ['A','B'].entries()){
      el('ink'+k).oninput=e=>update(i,e.target.value);
      el('inkHex'+k).onchange=e=>{const v=e.target.value.trim();if(/^#?[a-f\d]{6}$/i.test(v))update(i,'#'+v.replace('#',''));else{syncInk();notice('颜色可填六位十六进制，例如 #527A72')}};
    }
    el('saveScheme').onclick=()=>{
      const name=el('schemeName').value.trim();if(!name){el('schemeName').focus();return}
      let item=draft.savedColors.find(v=>v.name===name);
      if(!item){item={id:uid(),name};draft.savedColors.push(item)}
      item.colors=structuredClone(draft.colors);draft.scheme=item.id;el('schemeName').value='';syncColors();changed();
    };
    function setGap(k,value){
      draft[k]=Math.max(0,Math.min(64,Math.round(Number(value)||0)));syncGaps();changed();schedulePreview(0);
    }
    for(const k of ['pageGap','photoGap']){
      el(k).oninput=e=>{if(e.target.value!==''&&e.target.validity.valid)setGap(k,e.target.value)};
      el(k).onchange=e=>setGap(k,e.target.value);
      el(k+'Range').oninput=e=>setGap(k,e.target.value);
    }
  }
  const fresh=()=>({title:'',byline:'',style:'social',paperPrefs:basePaperPrefs(),printNovel:newEdition(),printClassics:newEdition(),printEssay:newEdition(),foldMail:newMailEdition(),mountainMail:newMailEdition(),blueChapter:newEdition(),studyPage:{...newEdition(),notes:''},marginTravel:newTravelEdition(),slantChapter:newTravelEdition(),ao3:freshAo3(),paperNote:freshNote(),qqmusic:freshMusic(),gmail:freshGmail(),jinjiang:freshJinjiang(),literary:freshLiterary(),kindle:freshKindle(),applebook:freshAppleBook(),tumblr:freshTumblr(),douban:freshDouban(),dianping:freshDianping(),zhihu:freshZhihu(),nature:freshNature(),video:freshVideo(),taobao:freshTaobao(),quality:'hd',font:'inherit',social:{name:'',location:'',tags:'',tagsManual:false,pagerOn:true,pagerCurrent:3,pagerTotal:6,avatar:null,photo:null,nameManual:false,avatarManual:false,...randomInteractions()},xpost:{images:[],layout:'2',autoTime:true,time:'',handle:'@user',device:'Twitter for iPhone',verified:true,statusBar:true,battery:92,...randomXCounts()},weibo:{images:[],source:null,layout:'3',autoTime:true,time:'',device:'iPhone',location:'酒馆',verified:true,statusBar:true,...randomWeiboCounts()},moments:{images:[],source:null,layout:'3',autoTime:true,time:'',likes:'',comments:'',commentItems:[]},scheme:'linen',colors:paletteFrom('linen'),savedColors:[],pageWidth:100,pageGap:0,photoGap:2,entries:[],images:[],photoGrid:1,sheetMode:1,typography:{body:100,title:100,line:170,gap:60,indent:true}});
  function migrate(old){
    const d={...fresh(),...old};
    d.pageWidth=Number.isFinite(d.pageWidth)?Math.min(150,Math.max(70,Math.round(d.pageWidth))):100;
    d.typography={...fresh().typography,...old.typography};
    d.style=Object.hasOwn(formats,d.style)?d.style:'folio';
    if(!old.colors){d.colors=legacyPalette(d.style);d.scheme=''}
    for(const k of ['printNovel','printClassics','printEssay'])d[k]={...newEdition(),...old[k]};
    for(const k of ['marginTravel','slantChapter'])d[k]={...newTravelEdition(),...old[k]};
    for(const k of ['foldMail','mountainMail'])d[k]={...newMailEdition(),...old[k]};
    d.blueChapter={...newEdition(),...old.blueChapter};d.studyPage={...newEdition(),notes:'',...old.studyPage};
    d.ao3={...freshAo3(),...old.ao3};d.paperNote={...freshNote(),...old.paperNote};if(!Array.isArray(old.paperNote?.items))d.paperNote.items=legacyNoteItems(d.paperNote);if(!old.paperNote?.background)d.paperNote.background=legacyNoteBackground(d.paperNote.photo,d.paperNote.paper);d.qqmusic={...freshMusic(),...old.qqmusic};d.gmail={...freshGmail(),...old.gmail};d.jinjiang={...freshJinjiang(),...old.jinjiang};d.literary={...freshLiterary(),...old.literary};d.kindle={...freshKindle(),...old.kindle};d.applebook={...freshAppleBook(),...old.applebook};d.tumblr={...freshTumblr(),...old.tumblr};d.douban={...freshDouban(),...old.douban};d.dianping={...freshDianping(),...old.dianping};d.zhihu={...freshZhihu(),...old.zhihu};d.nature={...freshNature(),...old.nature};d.video={...freshVideo(),...old.video};d.taobao=migrateTaobao(old.taobao);d.social={...fresh().social,...old.social};
    if(!['normal','hd','ultra'].includes(d.quality))d.quality='hd';
    if(!Object.hasOwn(journalFonts,d.font))d.font='inherit';
    d.xpost={...fresh().xpost,...old.xpost};d.xpost.images=(d.xpost.images||[]).slice(0,4).map(p=>({...p,crop:{...newCrop(),...p.crop}}));
    d.xpost.layout=String(d.xpost.layout);if(!['1','2','3','4'].includes(d.xpost.layout))d.xpost.layout='2';
    d.weibo={...fresh().weibo,...old.weibo};
    if(!String(d.weibo.comments??'').trim())d.weibo.comments=randomInteractions().comments;
    d.weibo.images=(d.weibo.images||[]).slice(0,9).map(p=>({...p,crop:{...newCrop(),...p.crop}}));
    if(d.weibo.source)d.weibo.source.crop={...newCrop(),...d.weibo.source.crop};
    d.weibo.layout=String(d.weibo.layout);if(!['1','2','3','4','6','9','slice9'].includes(d.weibo.layout))d.weibo.layout='3';
    d.moments={...fresh().moments,...old.moments};
    d.moments.commentItems=normalizeMomentComments(old.moments||{});
    d.moments.images=(d.moments.images||[]).slice(0,9).map(p=>({...p,crop:{...newCrop(),...p.crop}}));
    if(d.moments.source)d.moments.source.crop={...newCrop(),...d.moments.source.crop};
    d.moments.layout=String(d.moments.layout);if(!['1','2','3','4','6','9','slice9'].includes(d.moments.layout))d.moments.layout='3';
    const defaults=randomInteractions();
    for(const k of ['likes','stars','comments'])if(!String(d.social[k]??'').trim())d.social[k]=defaults[k];
    if(d.social.photo)d.social.photo.crop={...newCrop(),...d.social.photo.crop};
    d.images=(old.images||(old.photo?[old.photo]:[])).map(p=>({...p,crop:{...newCrop(),...p.crop}}));delete d.photo;return d;
  }
  let activeId,editor;
  let draft=fresh(), db,rev=0,dirty=false,writing=false,saveError='',conflict=false,ready=false,dead=false;
  let dialog,ui,entry,selectionBox,selectionUi,selectionValue='',undoId='',toastTimer,selectionTimer,renderTimer,renderId=0,observer,photoUrl='',busy=false;
  const el=id=>ui?.getElementById(id);
    const formats = {
    foldMail:['折痕来信','#faf7f4','#24211e','#736963',68,24,19,32],
    mountainMail:['山印信笺','#faf9f6','#211f1e','#726d68',68,24,19,32],
    blueChapter:['湖蓝章页','#fafafa','#1c2024','#748a9e',69,36,18,32],
    studyPage:['人文章论','#fdfdfb','#1a2026','#849eae',60,32,15,28],
    marginTravel:['旅行旁引','#f6f2ea','#241f1a','#5b5145',48,47,18,30],
    slantChapter:['斜章扉页','#fbf5ec','#241f1a','#60584e',69,31,20,35],
    printNovel:['小说章页','#faf3e4','#28251f','#675e50',61,32,19,29],
    printClassics:['译著书页','#f8f3e9','#2b2723','#60594d',76,34,18,31],
    printEssay:['散文集内页','#faf7ef','#2d2a24','#6d665a',92,31,19,32],
    paperNote:['纸上手记','#ffffff','#39372f','#aa705a',30,20,14,24],
    qqmusic:['QQ音乐','#142923','#e1e9e4','#4fe49c',30,20,14,24],
    gmail:['Gmail 邮件','#ffffff','#202124','#c84940',18,22,15,20],
    custom:['导入版式','#f8f5ec','#273830','#3e6456',42,40,24,36],
    ao3:['AO3 网页版','#ffffff','#2a2a2a','#990000',48,28,17.5,29],
    jinjiang:['晋江阅读页','#e8f6ee','#171c19','#168568',54,32,23,33],
    literary:['文学电子刊','#050505','#ebe6dd','#aba39a',46,24,15,23],
    kindle:['Kindle 阅读页','#e8e4dd','#171715','#444440',86,28,19,32],
    applebook:['AppleBook · 汤不热','#faf9f8','#1c2634','#e9e9ea',32,22,16,24],
    tumblr:['汤不热 · Tumblr','#f2efed','#201f22','#405062',22,25,14,20],
    douban:['豆瓣书评','#fcfbf8','#222222','#12984b',30,27,20,30],
    dianping:['大众点评','#ffffff','#202020','#ff7118',28,23,20,30],
    zhihu:['知乎问答','#ffffff','#181818','#0066ff',22,26,18,30],
    nature:['Nature 文章页','#ffffff','#141414','#99100e',64,29,14,21],
    video:['Pornhub 视频详情','#0b0b0b','#f5f5f5','#ff9900',19,26,18,26],
    taobao:['淘宝商品详情','#ffffff','#222222','#ff5700',42,23,18,29],
    xpost:['X · 纯黑','#000000','#f1f1f1','#1d9bf0',30,27,21,36],
    weibo:['微博','#ffffff','#242424','#ff7515',48,27,20,34],
    moments:['朋友圈','#ffffff','#222222','#526b90',114,23,19,32],
    social:['小红书','#ffffff','#272727','#31506a',36,31,23,39],
    folio:['侧题书页','#f9f6ee','#35312c','#88735b',162,50,27,46],
    tide: ['潮汐剪影','#1b2224','#e0e0d6','#8cdecd',57,64,28,48],
    letter: ['横线手札','#faf5e9','#40382f','#a65a4c',89,44,28,50],
  };
  const PW=720, PH=1000;
  function paperWidth(snapshot){
    return Math.round(PW*(snapshot.pageWidth??100)/100);
  }
  const measure = doc.createElement('canvas').getContext('2d');
  const graphemes = typeof Intl.Segmenter==='function' ? new Intl.Segmenter(undefined,{granularity:'grapheme'}) : null;
  const glyphs = s => graphemes ? Array.from(graphemes.segment(s), x=>x.segment) : (s.match(/.[\u{E01EF}][\u{E0100}-\u{E01DB}]|./gsu)||[]);
  function fontFamily(key=draft.font) {
    if(journalFonts[key]?.stack)return journalFonts[key].stack;
    if(key&&key!=='inherit'&&journalFonts[key])return JSON.stringify(journalFonts[key].family)+', sans-serif';
    const n=doc.querySelector('#chat .mes_text p, #chat .mes_text') || doc.body;
    return host.getComputedStyle(n.querySelector('p') || n).fontFamily;
  }
  function wrap(...args){return Array.from(flowLines(...args))}
  function* flowLines(text, maxWidth, font, indent=0, indentFirst=true) {
    measure.font=font;
    let count=0,offset=0;
    for(const para of text.replace(/\r\n?/g,'\n').split('\n')){
      if(!para){offset++;continue}
      const a=glyphs(para);
      const startsParagraph=count>0;
      const firstIndent=(indentFirst||startsParagraph)?indent:0;
      for(let i=0;i<a.length;){
        const dx=i===0?firstIndent:0;
        const limit=typeof maxWidth==='function'?maxWidth(i===0&&startsParagraph):maxWidth;
        measure.font=font;
        let lo=i+1,hi=Math.min(a.length,i+1+Math.ceil(limit));
        while(lo<hi){
          const m=Math.ceil((lo+hi)/2);
          if(nameMeasure(measure,a.slice(i,m).join('')).width<=limit-dx)lo=m;
          else hi=m-1;
        }
        let j=lo;
        if(j<a.length && /[a-z\d]/i.test(a[j-1]) && /[a-z\d]/i.test(a[j])){
          let p=j; while(p>i && /[a-z\d]/i.test(a[p-1]))p--;
          if(p>i)j=p;
        }
        if(j-i>2 && j<a.length && /^[，。！？、；：”’）》」』]/.test(a[j]))j--;
        if(j-i>1 && /^[“‘（《「『]/.test(a[j-1]))j--;
        const t=a.slice(i,j).join('');yield {t,dx,offset,newParagraph:i===0&&startsParagraph};count++;offset+=t.length;i=j;
      }
      offset++;
    }

  }
  const photos=new Map();
  async function getPhoto(photo) {
    if(!photo)return null;
    if(!photos.has(photo.id)){
      const url=host.URL.createObjectURL(photo.blob);
      const im=new host.Image(); im.src=url;
      photos.set(photo.id, im.decode().then(()=>im).finally(()=>host.URL.revokeObjectURL(url)));
    }
    return photos.get(photo.id);
  }
  async function loadedFonts(family, text) {
    const chars=[...new Set(Array.from(stripNameStyles(text)))].join('') || '手账';
    await Promise.allSettled([400,600].map(w=>doc.fonts.load(w+' 32px '+family,chars)));
  }
  const nameStyles=["code","highlight","underline","mask","dog","cat","rabbit","pig","sheep","chick","flower","grass"];
  const nameFlag='\u{E01EF}';
  const nameTag=/\u{E01EF}[\u{E0100}-\u{E01DB}]/gu;
  const nameRangeKey=k=>k==='text'?'nameStyles':k+'NameStyles';
  const nameAnimals={
    dog:{label:'小狗',text:'🐶',colors:{k:'#53372e',b:'#a9663c',f:'#e9b477',w:'#ffe8c5',p:'#e79690'},rows:[
      '................','..kkk......kkk..','.kbbfkkkkkkfbbk.','.kbbffffffffbbk.','.kbbffffffffbbk.','.kbbfwwwwwwfbbk.',
      '.kbbffkwwkffbbk.','..kkffkwwkffkk..','...kfpwwwwpfk...','...kfwwkkwwfk...','....kwwkkwwk....',
      '....kwwwkwwk....','.....kwkppk.....','......kppk......','.......kk.......','................']},
    cat:{label:'小猫',text:'🐱',colors:{k:'#58433b',f:'#edaa59',b:'#c37940',w:'#ffe7be',p:'#d87c74'},rows:[
      '................','..kk........kk..','..kfk......kfk..','..kpfkkkkkkfpk..','..kffffbbffffk..','..kffffbfffffk..',
      '.kfffffffffffbk.','.kfbkkffffkkfbk.','.kfffkffffkfffk.','kkffwwwppwwwffkk','..kwwwwkkwwwwk..',
      'kkkfwwkwwkwwfkkk','...kkffffffkk...','.....kkkkkk.....','................','................']},
    rabbit:{label:'兔子',text:'🐰',colors:{k:'#76606a',w:'#fff4e9',p:'#f0b1bd',n:'#c3788f'},rows:[
      '....kk...kk.....','...kwwk.kwwk....','...kpwk.kpwk....','...kpwk.kpwk....','...kpwk.kpwk....','....kwkkkwk.....',
      '...kwwwwwwwk....','..kwwwwwwwwwk...','..kwwkwwwkwwk...','.kwwwkwwwkwwwk..','.kwppwwnwwppwk..',
      '..kwwwwkwwwwk...','...kwwwwwwwk....','....kkkkkkk.....','................','................']}
  };
  Object.assign(nameAnimals,{"pig":{"label":"小猪","text":"🐷","colors":{"k":"#723f50","f":"#ffb7c2","s":"#e991a4","n":"#f5839a","h":"#ffdae1"},"rows":["................","..kkk......kkk..",".khffkk..kkffhk.",".kfsffffffffffk.","..kffhhhhhfffk..","..kfffffffffffk.",".kffffffffffffk.",".kfffkffffkffffk",".kfsfkffffkfssfk",".kffffnnnnfffffk","..kffnknnknfffk.","..kffnnnnnnffsk.","...ksffffffssk..","....kkssssskk...","......kkkkk.....","................"]},"sheep":{"label":"小羊","text":"🐑","colors":{"k":"#62534f","w":"#fff6df","s":"#e4d5bc","f":"#cfac91","p":"#df9b95"},"rows":[".....kk.kk......","...kkwwkwwkk....","..kwwwwwwwwwk...","..kwwwwwwwwwwk..",".kwwwwwwwwwwwsk.","kffkswwwwwwskffk","kpfkksswwsskkfpk",".kk.kffffffk.kk.","...kffkffkffk...","...kffkffkffk...","...kppffffppk...","....kffkkffk....","....kwffffwk....",".....kwwwwk.....","......kkkk......","................"]},"chick":{"label":"小鸡","text":"🐥","colors":{"k":"#73502d","f":"#ffdf6c","h":"#fff1ad","s":"#edb94c","b":"#f39a46","p":"#f7ab80"},"rows":["......kk........",".....khfk.kk....","......kffkffk...","....kkhhhhffk...","...khhhffffffk..","..khhfffffffffk.","..kffffkfffkffk.","..kffffkfffkffk.","kfkfffppfbbfppk.","kfffffffbbffffk.",".kfffssffffffk..","..kffsffffffsk..","...kkfffffssk...",".....kkkkkkk....",".....bb..bb.....","................"]},"flower":{"label":"小花","text":"🌸","colors":{"k":"#874f69","p":"#ed97b7","h":"#ffd1db","c":"#ffdc69","g":"#467852","l":"#9ec581"},"rows":["......kkk.......",".....khhpk......","..kk.khppk.kk...",".khhkkpppkkhhk..",".khpppkcckpppk..","..kppkcccckpk...","...kkkcccckk....","..khppkcckppk...","..khpppkkphhpk..","...kppk..kppk...","....kk.gg.kk....","...gg..gg..ggg..","...gllggg.gllg..","....gllgggllg...",".....ggggggg....",".......gg......."]},"grass":{"label":"小草","text":"🌱","colors":{"k":"#42654b","l":"#a8d979","h":"#d9efaa","m":"#75b678","s":"#588f62","p":"#f3b0a6"},"rows":["................",".........kkkkk..","........klhhlk..","..kkkk.klhlllk..","..khhlkkllllk...","..kllhlkllmk....","...kllmklmk.....","....kmmkmk......",".....kkkk.......",".......sk.......","...kk..sk..kk...","...klkkskkklk...","....kllmmllk....","....klklmklk....","....kpplmppk....",".....kkkkkk....."]}});
  Object.assign(nameAnimals,{"cake":{"label":"草莓蛋糕","text":"🍰","colors":{"k":"#714740","c":"#fff0cd","r":"#d8455a","s":"#f4979e","g":"#63905b","b":"#cb9266"},"rows":["........g.......","......grrg......","......rssrk.....",".....krrrrk.....","....kccrrcck....","...kcccccccck...","..kcccccccccck..","..kccckccckcck..","..kbbbcbbbcbbk..","..kssssssssssk..","..krrrrrrrrrrk..","..kcccccccccck..","..kbbbbbbbbbbk..","..kkkkkkkkkkkk.."]},"fizz":{"label":"橘子汽水","text":"🥤","colors":{"k":"#61493d","a":"#f09242","b":"#ffbc56","w":"#fff4cf","t":"#c6594c","g":"#8caa6b"},"rows":[".........kttk...",".........ktk....","........ktk.....","....kkkkktkkkk..","...kwwwwwwwwwwk.","...kkkkkkkkkkkk.","....kbwwwbbbak..","....kbwbbbbbak..","....kbbwwwbbak..","....kbwwwwwbak..",".....kwwgwwak...",".....kbwwwbak...",".....kbwbbbak...","......kbbbak....","......kkkkkk...."]},"sundae":{"label":"甜筒","text":"🍦","colors":{"k":"#775342","p":"#ed989e","w":"#fff0d4","y":"#dda663","b":"#bb8051"},"rows":["........kk......",".......kwwk.....","......kwwwwk....",".....kwwpppk....","....kpppppwwk...","....kpwwwwwwk...","...kwwwwwppppk..","...kwwpppppppk..","....kybyybyyk...",".....kybbyyk....",".....kbyybkk....","......kbyyk.....","......kybk......",".......kyk......","........k......."]},"pudding":{"label":"焦糖布丁","text":"🍮","colors":{"k":"#795139","b":"#aa6138","a":"#db9352","y":"#f0c36f","w":"#ffebac","p":"#c7c9b6"},"rows":["................","................",".....kkkkkk.....","....kbaaaabk....","...kbbbbbbbbk...","...kybbwyybyk...","...kwwyyyyyyk...","..kywwyyyyyyyk..","..kywwyyyyyyyk..","..kyyyyyyyyyyk..",".kpyyyyyyyyyypk.","kppkkkkkkkkkkppk",".kppppppppppppk.","..kkkkkkkkkkkk.."]},"cookie":{"label":"曲奇","text":"🍪","colors":{"k":"#704936","b":"#b97743","y":"#edbd7b","w":"#ffdb97","c":"#895433"},"rows":["................",".....kkkkkk.....","...kkwwyyyykk...","..kwyyccyyyybk..","..kyyyccyyycbk..",".kyyywyyyyccybk.",".kyccyyyyyyyybk.",".kyccyyyyccyybk.",".kyyyyyyyccyybk.",".kyyyccyyyyyybk.","..kbyccyywyybk..","..kbbyyyyccybk..","...kkbbbybbkk...",".....kkkkkk....."]},"cherry":{"label":"樱桃","text":"🍒","colors":{"k":"#743b46","r":"#c7485b","s":"#f47d83","w":"#ffd9bf","g":"#608555","l":"#98b767"},"rows":[".........gglll..","........gglllg..",".......gggggg...","......g...g.....",".....g....g.....","....gg....g.....","..kkggk...g.....",".kwsrrrk.kgkk...",".kwrrrrkkwsrrk..",".krrrrrkkwrrrrk.","..krrrkkkrrrrrk.","...kkk...krrrk..","..........kkk..."]},"onigiri":{"label":"饭团","text":"🍙","colors":{"k":"#58524c","w":"#fff6dd","s":"#dfd7bf","g":"#405e50","h":"#638272"},"rows":["................",".......kk.......","......kwwk......",".....kwwwwk.....","....kwwwwwwk....","...kwwswwwwwk...","...kwwwwwwswk...","..kwwwwwswwwwk..","..kwswwwwwwwwk..",".kwwwwggggwwwwk.",".kwwwghhhhgwwwk.",".kwswghgghgwswk.","..kssggggggssk..","...kkkkkkkkkk..."]},"teaCup":{"label":"热可可","text":"☕","colors":{"k":"#5a4843","s":"#baaca1","a":"#87583d","w":"#fbeaca","b":"#74aca8","h":"#abd5c8"},"rows":[".....s...s......","....s...s.......",".....s...s......","................","...kkkkkkkk.....","..kwaaaaaawk....","..kwwwwwwwwkkkk.","..khhbbbbbbkwwk.","..khbbbbbbbk..k.","..khbbbbbbbkwwk.","...khbbbbbkkkk..","...kbbbbbbk.....","....kkkkkk......",".kwwwwwwwwwwk...","..kkkkkkkkkk...."]}});
  nameStyles.push(...["cake","fizz","sundae","pudding","cookie","cherry","onigiri","teaCup"]);
  Object.assign(nameAnimals,{"star":{"label":"星星","text":"⭐","colors":{"k":"#996333","f":"#ffdc71","h":"#fff5be","s":"#f3b652","p":"#ec9b87"},"rows":["................",".......kk.......","......khfk......","......kffk......",".....khfffk.....",".kkkkkhfffkkkkk.","khhhhhffffffffsk",".kffffkffkfffsk.","..kffpkffkpffk..","...kffffffffk...","....kffssffk....","...kffskksffk...","...kfsk..ksfk...","..kssk....kssk..","..kkk......kkk..","................"]},"moon":{"label":"月亮","text":"🌙","colors":{"k":"#876c50","f":"#f8d998","h":"#fff0c1","s":"#ddb779","p":"#e8a69b","g":"#e6ba69"},"rows":["................","......kkk.......","....kkhhk....g..","...khhfk....ggg.","..khhffk.....g..",".khhffk.........",".khfffk.........",".kffffk.........",".kfkffsk........",".kfpkffsk....kk.","..kfffffskkkkfk.","..ksffffffffsk..","...kssfffffsk...","....kksssskk....","......kkkk......","................"]},"bear":{"label":"小熊","text":"🐻","colors":{"k":"#593c34","f":"#bd875d","h":"#dca477","w":"#f6d7a8","p":"#df9c85","s":"#a66e4e"},"rows":["................","..kkk......kkk..",".khhhk....khhhk.",".khpphkkkkhpphk.",".kfhffffffffhfk.","..kffhhhhhhffk..","..kffffffffffk..",".kffffffffffffk.",".kfffkffffkfffk.",".kffpkfwwfkpffk.",".kffffwkkwffffk.","..ksffwkkwffsk..","..kssffwwffssk..","...kksssssskk...",".....kkkkkk.....","................"]}});
  nameStyles.push(...["star","moon","bear"]);
  const pixelPortraits=["raincoat","littleWitch","berryCap","curlySpecs","astroKid","quiltKid","readerKid","bowGhost","friedEgg","littlePost","fishHat","boxCat","spoonMochi"];
  const pixelDailyFaces=[["shortHair","短发"],["doubleBuns","双丸子头"],["dailyCurls","卷发"],["bluntBangs","齐刘海"]];
  const pixelHairColors=[["ink","墨黑"],["chestnut","栗棕"],["pink","樱粉"],["silver","银白"]];
  const addedNameArt={"raincoat":{"label":"雨衣小孩","text":"🧒","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".......kk.......","......kyyk......",".....kyyyyk.....","....kywyyyyk....","...kywwyyyyyk...","..kyyyyssssyyk..",".kyyknnnnnkyyk..",".kyknfffffnkyk..",".kyknkffkfnkyk..",".kykfppffpfkyk..","..kysfffffsyyk..","...kysfffsyyk...","....kyssssyk....","....kkyykyykk...",".....kkkkkk.....","................"]},"littleWitch":{"label":"小女巫","text":"🧙","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["..........kkk...","........kkvvk...",".......kvvlk....","......kvvvk.....",".....kvvvvlk....","....kbbbybbbk...",".kkkvvvvvvvvkkk.",".kvvvvvvvvvvvvk.","..kkwwfwwwwkk...","..kwwkffkfwwk...","..kwfppffpfwk...","...kwfffffwk....","....kwwfwkk.....",".....kvwvk......","....kkvvvkk.....","................"]},"berryCap":{"label":"草莓帽","text":"🍓","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".......mg.......",".....gmgmg......",".....mmgmm......","....krrgrrk.....","...krwrrrwrrk...","...krrrrwrrrrk..","..krwrrrrrrwrk..","..krrrrwrrrrrk..","..krrrrrrrrrrk..","...knffnfffnk...","...kfkfffkffk...","...kfppffppfk...","....kffffffk....",".....kkffkk.....","......krrk......","................"]},"curlySpecs":{"label":"卷毛","text":"🤓","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".....kk..kk.....","....khhkkhnk....","...khnhhnhhhk...","..khhnnnhhnhnk..","..khnhhnhhhnnk..","..knhnhnffhnnk..","...knfffffffk...","..kfkkkffkkkfk..","..kfkfkbbkfkfk..","..kfkkkfkkkfk...","...kfppffppfk...","....kfffwffk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","................"]},"astroKid":{"label":"小宇航员","text":"🧑‍🚀","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkwwwwkk....","...kwwwwwwwwk...","..kwwddddddwwk..",".kwddkkkdddwwk..",".kwdkwwdkddddwk.",".kwddwdddkkddwk.",".kwddddddkkddwk.",".kwddddddddddwk.",".kwwddddddddwwk.","..kwwwccccwwwk..","...kwwwwwwwwk...","....kddyyddk....","....kwwccwwk....",".....kkkkkk.....","................"]},"quiltKid":{"label":"被窝团子","text":"🛌","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".......kk.......","......khk.......",".....knnk.......","....kkffnkk.....","...knfffffnk....","..kffbffbffk....","..kfpffffpfk....",".kkccwcccwckk...",".kcwcwcccwcwk...",".kwwwwwwwwwwwwk.",".kcccwcccwcccck.",".kcccwcccwcccck.",".kwccwcccwcccwk.",".kwwwwwwwwwwwwk.","..kkkkkkkkkkkk..","................"]},"readerKid":{"label":"捧书的人","text":"📖","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhnkk....","...khhnhhhhnk...","...knnffnnfnk...","...knffffffnk...","...kfkffffkfk...","...kfppffpfk....","..kkkffkkffkkk..","..kmgggkkgggmk..","..kmgwgkkgwgmk..","..ffgwgkkgwgff..","..ffgwgkkgwgff..","..kmgwgkkgwgmk..","..kmmggkkggmmk..","...kkkmkkmkkk...","................"]},"bowGhost":{"label":"小幽灵","text":"👻","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkwwwwkk....","..kwwwwwwprrp...","..kwwwwwprrrrp..",".kwwwwwwrprrpk..",".kwwwwwwwppwwk..",".kwwwkwwwkwwwk..",".kwwwkwwwkwwwk..",".kwwppwwwppwwk..",".kwwwwwwwwwwwk..",".kwwwwwwwwwlwk..",".kwwwlwwwwlwwk..",".kwlkkwwlkkwwk..",".kkk..klkk.klk..","......kk....k...","................"]},"friedEgg":{"label":"煎蛋帽","text":"🍳","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkwwwwkk....","...kwwyyywwwk...","..kwwyyyyywwwk..",".kwwwyyyyywwwwk.",".kwwwwyyywwwwwk.","..kwwwwwwwwwwk..","..knnkwwwwknk...","..knffkwkffnk...","..kfkffkffkfk...","..kfppffppffk...","...kfffffffk....","....knfffnk.....",".....kkffkk.....","......kggk......","................"]},"littlePost":{"label":"小邮差","text":"💌","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkggggkk....","...kgggwwgggk...","..kggggyyggggk..","..kmmmmmmmmmmk..","...kkknnnnnkk...","...kfnffffnfk...","...kfkffffkfk...","...kkffffffkk...","..kwwwwwwwwwwk..","..kwsswwwwsswk..","..ffwwsrrswwff..","..ffwwwrrwwwff..","..kwwwwrwwwwwk..","..kwwwwwwwwwwk..","...kkkkkkkkkk..."]},"fishHat":{"label":"小丑鱼帽","text":"🐠","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#f18e49"},"rows":[".....kkk........","..kkkrrrkk...k..",".krrwwrrwwkkkrk.",".krkwwrrwwrrwrk.",".krrwwrrwwrrwrk.","..krrwwrwwkkkrk.","...kkkkkkk...k..","...knnfffnnk....","...knffffffnk...","...kfkffffkfk...","...kfppffppfk...","....kffbbffk....",".....kffffk.....","......kffk......","......kcck......","................"]},"boxCat":{"label":"躲猫猫","text":"📦","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["................","................","................","...kkkkkkkkk....","..khhwwwhhhhk...",".khhhwwwhhhhk...",".knnnnnnnnnnk...",".khhhwwwhhhhk.k.","khhhwwwhhhhk.knk","khhhhhhhhhhknnhk","khhhhhhhhhhkhhk.","kkkknnnnkkkkhk..",".knwkwwkwnkk....","..kwwppwwk......","..kkk..kkk......","................"]},"spoonMochi":{"label":"小汤圆","text":"🥄","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["................","......kkkk......","....kkwwkbkk....","...kwwwkkbwwk...","..kwwwwwbwwwk...","..kwwwwwwwwwk...","..kwwkwwwkwwk...","..kwppwwwppwk...","...kwwwwwwwk....","..kddwwwwwddk...",".kccddddddcck...","..kccccccccck...","..kdddddddkkck..","....kkkkk...kck.",".............kdk","..............kk"]},"babySeal":{"label":"海豹","text":"🦭","colors":{"k":"#71636f","f":"#ffdbbb","p":"#efb9c0","w":"#fffaf3","n":"#996249","h":"#d99e70","b":"#685665","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#dde9eb","g":"#799581","m":"#4b7164","c":"#cedce2","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["................",".......kkk......",".....kkwwwkk....","....kwwwwwwwk...","...kwwwwwwwwwk..","..kwwwkwwwkwwwk.","..kwpwkwwwkwpwk.","..kwppwwkwwppwk.","..kwwwwkbkwwwwk.","kwwccwwwwccwwwk.","kwlcwwwwwwclwwk.",".kllwwwwwwllwk..","..kwwwwwwwwwkkwk","..kclllwwlllcwwk","...kkkkkkkkkkkk.","................"]},"butterfly":{"label":"蝴蝶","text":"🦋","colors":{"k":"#665775","f":"#ffdbbb","p":"#eaaabd","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b8a4d8","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["................","......k..k......",".kkk..k..k..kkk.","klvvk..kk..kvvlk","klppvk.kk.kvpplk","kvpplvkkkkvlppvk",".kvvvvkkkkvvvvk.","..kvlvvkkvvlvk..","...kkkkbbkkkk...","..kppvlkklvppk..",".kllpvvkkvvpllk.",".kvlvkk..kkvlvk.","..kvvk....kvvk..","...kk......kk...","................","................"]},"roundBird":{"label":"小鸟","text":"🐦","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#996249","h":"#d99e70","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["................",".......kkk......",".....kkccckk....","....kcccwwcck...","...kcccwwwkcck..","..kcccwwwkkcky..","..kdccwwwwwwky..",".kkddcccwwwwwk..",".kdccddcwwwwwk..","..kddcccwwwwwk..","...kddccwwwwk...","....kkdccwwkk...","......kkkkkk....","......s..s......",".....ss..ss.....","................"]},"shortHair_ink":{"label":"短发·墨黑","text":"👦","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#443d43","h":"#635660","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhnhhhnk...","..khhnnhhnnnnk..","..knnfnnfffnnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"shortHair_chestnut":{"label":"短发·栗棕","text":"👦","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#815641","h":"#bc8868","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhnhhhnk...","..khhnnhhnnnnk..","..knnfnnfffnnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"shortHair_pink":{"label":"短发·樱粉","text":"👦","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#ca8296","h":"#f1b5be","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhnhhhnk...","..khhnnhhnnnnk..","..knnfnnfffnnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"shortHair_silver":{"label":"短发·银白","text":"👦","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#bbb9c2","h":"#eeeaf0","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhnhhhnk...","..khhnnhhnnnnk..","..knnfnnfffnnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"doubleBuns_ink":{"label":"双丸子头·墨黑","text":"👧","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#443d43","h":"#635660","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["..kkk......kkk..",".khhhk....khhhk.",".khhnkkkkkknhhk.","..kkhhhhhhnnkk..","..knnnnhhnnnnk..","...knfffffnnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"doubleBuns_chestnut":{"label":"双丸子头·栗棕","text":"👧","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#815641","h":"#bc8868","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["..kkk......kkk..",".khhhk....khhhk.",".khhnkkkkkknhhk.","..kkhhhhhhnnkk..","..knnnnhhnnnnk..","...knfffffnnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"doubleBuns_pink":{"label":"双丸子头·樱粉","text":"👧","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#ca8296","h":"#f1b5be","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["..kkk......kkk..",".khhhk....khhhk.",".khhnkkkkkknhhk.","..kkhhhhhhnnkk..","..knnnnhhnnnnk..","...knfffffnnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"doubleBuns_silver":{"label":"双丸子头·银白","text":"👧","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#bbb9c2","h":"#eeeaf0","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["..kkk......kkk..",".khhhk....khhhk.",".khhnkkkkkknhhk.","..kkhhhhhhnnkk..","..knnnnhhnnnnk..","...knfffffnnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"dailyCurls_ink":{"label":"卷发·墨黑","text":"🧑","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#443d43","h":"#635660","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".....kk..kk.....","...kkhhkkhhkk...","..khhnhhnhhnhk..","..knhhnhhnhhnk..","..khnfnnhnffnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"dailyCurls_chestnut":{"label":"卷发·栗棕","text":"🧑","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#815641","h":"#bc8868","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".....kk..kk.....","...kkhhkkhhkk...","..khhnhhnhhnhk..","..knhhnhhnhhnk..","..khnfnnhnffnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"dailyCurls_pink":{"label":"卷发·樱粉","text":"🧑","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#ca8296","h":"#f1b5be","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".....kk..kk.....","...kkhhkkhhkk...","..khhnhhnhhnhk..","..knhhnhhnhhnk..","..khnfnnhnffnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"dailyCurls_silver":{"label":"卷发·银白","text":"🧑","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#bbb9c2","h":"#eeeaf0","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":[".....kk..kk.....","...kkhhkkhhkk...","..khhnhhnhhnhk..","..knhhnhhnhhnk..","..khnfnnhnffnk..","...knffffffnk...","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"bluntBangs_ink":{"label":"齐刘海·墨黑","text":"👩","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#443d43","h":"#635660","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhhhhhhk...","..knhhhhhhhhnk..","..knnnnnnnnnnk..","..knfnfnfnfnnk..","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"bluntBangs_chestnut":{"label":"齐刘海·栗棕","text":"👩","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#815641","h":"#bc8868","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhhhhhhk...","..knhhhhhhhhnk..","..knnnnnnnnnnk..","..knfnfnfnfnnk..","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"bluntBangs_pink":{"label":"齐刘海·樱粉","text":"👩","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#ca8296","h":"#f1b5be","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhhhhhhk...","..knhhhhhhhhnk..","..knnnnnnnnnnk..","..knfnfnfnfnnk..","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]},"bluntBangs_silver":{"label":"齐刘海·银白","text":"👩","colors":{"k":"#534047","f":"#ffdbbb","p":"#edaaa0","w":"#fff3d8","n":"#bbb9c2","h":"#eeeaf0","b":"#644947","a":"#e8bc64","s":"#bc914f","v":"#b199cb","l":"#e2cde8","g":"#799581","m":"#4b7164","c":"#8cbfcd","d":"#51778d","y":"#ffdf77","r":"#cf6870"},"rows":["......kkkk......","....kkhhhhkk....","...khhhhhhhhk...","..knhhhhhhhhnk..","..knnnnnnnnnnk..","..knfnfnfnfnnk..","...knkffffknk...","...knffffffnk...","...kfppffppfk...","....kffwwffk....","....knffffnk....",".....kkffkk.....",".....kgwwgk.....",".....kggggk.....","......kkkk......","................"]}};
  Object.assign(nameAnimals,addedNameArt);nameStyles.push(...Object.keys(addedNameArt));
  const animalBitmaps=new Map();
  function drawNameAnimal(g,kind,x,y,side){
    let cv=animalBitmaps.get(kind);
    if(!cv){
      const art=nameAnimals[kind];cv=make('canvas');cv.width=cv.height=16;
      const ctx=cv.getContext('2d');
      art.rows.forEach((row,yy)=>{for(let xx=0;xx<row.length;xx++){
        const color=art.colors[row[xx]];if(color){ctx.fillStyle=color;ctx.fillRect(xx,yy,1,1)}
      }});
      animalBitmaps.set(kind,cv);
    }
    g.save();g.imageSmoothingEnabled=false;g.drawImage(cv,x,y,side,side);g.restore();
  }
  function nameChoice(){
    const kind=el('rn-presets').querySelector('input:checked').value;
    if(kind==='code')return {style:kind,replacement:el('rn-target').value};
    if(kind==='daily'){const key=el('rn-face').value+'_'+el('rn-tone').value;return {style:key,replacement:nameAnimals[key].text}}
    if(nameAnimals[kind])return {style:kind,replacement:nameAnimals[kind].text};
    const value=el('rn-new').value.trim(),code=/^<code>([^<>\r\n]+)<\/code>$/i.exec(value);
    return code?{style:'code',replacement:code[1]}:{style:'plain',replacement:value};
  }
  function addNameStyles(panel){
    const picker=make('fieldset');picker.id='rn-presets';picker.style.cssText='margin:8px 0;padding:0;border:0';
    picker.append(make('legend','替换成'));const grid=make('div');grid.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px';
    picker.append(grid);
    const normal=Object.entries(nameAnimals).filter(([k])=>!pixelPortraits.includes(k)&&!Object.hasOwn(addedNameArt,k)||['babySeal','butterfly','roundBird'].includes(k)).map(([k,a])=>[k,a.label]);
    const peopleGrid=make('div');peopleGrid.style.cssText=grid.style.cssText;const people=make('details');people.append(make('summary','人物'),peopleGrid);picker.append(people);
    for(const [key,title] of [['code','user'],...normal,['plain','自定义名字'],...pixelPortraits.map(k=>[k,nameAnimals[k].label]),['daily','日常小人']]){
      const label=make('label'),radio=make('input');radio.type='radio';radio.name='rn-content';radio.value=key;radio.checked=key==='code';
      radio.style.cssText='width:auto;margin:0;accent-color:#4d6859';radio.onchange=()=>refreshJournalNames();
      label.style.cssText='display:inline-flex;align-items:center;gap:5px;border:1px solid #c6c4b9;border-radius:7px;padding:5px 8px;cursor:pointer';label.append(radio);
      if(nameAnimals[key]||key==='daily'){const thumb=make('canvas');thumb.width=thumb.height=32;thumb.style.cssText='width:24px;height:24px;image-rendering:pixelated';if(key==='daily')thumb.id='rn-daily-thumb';drawNameAnimal(thumb.getContext('2d'),key==='daily'?'shortHair_ink':key,0,0,32);label.append(thumb)}
      const caption=make('span',title);if(key==='code')caption.id='rn-code-label';label.append(caption);(key==='daily'||pixelPortraits.includes(key)?peopleGrid:grid).append(label);
    }
    const details=make('div');details.id='rn-daily';details.hidden=true;people.append(details);
    for(const [id,title,items] of [['rn-face','发型',pixelDailyFaces],['rn-tone','发色',pixelHairColors]]){const label=make('label',title),select=make('select');select.id=id;for(const [v,t] of items){const o=make('option',t);o.value=v;select.append(o)}select.onchange=()=>refreshJournalNames();label.append(select);details.append(label)}
    const preview=make('canvas');preview.id='rn-preview';preview.setAttribute('role','img');
    preview.style.cssText='display:block;width:100%;max-width:280px;height:46px;margin:6px 0;background:#fbfaf6;border-radius:6px';
    panel.querySelector('#rn-new').parentElement.before(picker);panel.append(preview);
  }
  function previewNameChoice(){
    const {style,replacement}=nameChoice(),manual=el('rn-presets').querySelector('input:checked').value==='plain';
    const daily=el('rn-presets').querySelector('input:checked').value==='daily';el('rn-daily').hidden=!daily;
    if(daily){const g=el('rn-daily-thumb').getContext('2d');g.clearRect(0,0,32,32);drawNameAnimal(g,style,0,0,32)}
    el('rn-new').parentElement.hidden=!manual;el('rn-current').hidden=!manual;
    const cv=el('rn-preview'),w=Math.max(80,cv.clientWidth||260),scale=host.devicePixelRatio||1;
    cv.width=Math.round(w*scale);cv.height=Math.round(46*scale);
    const g=cv.getContext('2d');g.scale(scale,scale);g.font='18px '+fontFamily();g.fillStyle='#303531';
    const sample=replacement||'名字',value=style==='plain'?sample:encodeName(sample,style);
    namePaint(g,'这是'+value+'的来信。',10,30,w-20);
    cv.setAttribute('aria-label','替换预览：这是'+(nameAnimals[style]?.label||sample)+'的来信。');
  }

  function setNameRanges(owner,key,ranges){if(ranges?.length)owner[key]=ranges;else delete owner[key]}
  function applyNameRanges(f,replacement,style){
    const key=nameRangeKey(f.key),prior=f.owner[key]||[];
    f.beforeNames=prior;
    let i=0,shift=0;const next=[];
    for(const r of prior){
      while(i<f.matches.length&&f.matches[i].end<=r.a){const m=f.matches[i++];shift+=replacement.length-(m.end-m.start)}
      if(i===f.matches.length||f.matches[i].start>=r.b)next.push({...r,a:r.a+shift,b:r.b+shift});
    }
    if(style!=='plain'){
      shift=0;for(const m of f.matches){const a=m.start+shift;next.push({a,b:a+replacement.length,kind:style});shift+=replacement.length-(m.end-m.start)}
    }
    next.sort((a,b)=>a.a-b.a);setNameRanges(f.owner,key,next);f.afterNames=JSON.stringify(next);
  }
  function editNameRanges(owner,field,value){
    const key=nameRangeKey(field),prior=owner[key];if(!prior?.length)return;
    const old=owner[field];if(old===value)return;
    let a=0,b=old.length,c=value.length;
    while(a<b&&a<c&&old[a]===value[a])a++;
    while(b>a&&c>a&&old[b-1]===value[c-1]){b--;c--}
    setNameRanges(owner,key,prior.flatMap(r=>r.b<=a?[r]:r.a>=b?[{...r,a:r.a+c-b,b:r.b+c-b}]:[]));
  }
  // The two variation selectors stay with their grapheme through the existing line wrappers.
  // Only render snapshots use them. Draft text and output filenames keep ordinary characters.
  function encodeName(value,kind,mapOffset){
    const index=nameStyles.indexOf(kind),letters=glyphs(value);let out='',pos=0;
    letters.forEach((ch,i)=>{
      const tag=String.fromCodePoint(0xE0100+4*index+(i===0?1:0)+(i===letters.length-1?2:0));
      const from=out.length;out+=ch+nameFlag+tag;
      if(mapOffset){for(let j=0;j<ch.length;j++)mapOffset(pos+j,from+j);mapOffset(pos+ch.length,out.length)}
      pos+=ch.length;
    });
    return out;
  }
  function stripNameStyles(text){return (text||'').replace(nameTag,'')}
  function styleJournalSnapshot(s){
    function field(owner,k){
      const marks=owner[nameRangeKey(k)];if(!marks?.length)return;
      const src=owner[k],pieces=[],bounds=owner.spans?.length?new Array(src.length+1):null;
      let pos=0,out=0;
      function plain(end){if(bounds)for(let j=pos;j<=end;j++)bounds[j]=out+j-pos;pieces.push(src.slice(pos,end));out+=end-pos;pos=end}
      for(const r of marks){
        if(r.a<pos||r.b>src.length||r.a>=r.b||!nameStyles.includes(r.kind))continue;
        plain(r.a);const part=encodeName(src.slice(r.a,r.b),r.kind,bounds?(j,n)=>{bounds[r.a+j]=out+n}:null);
        pieces.push(part);out+=part.length;pos=r.b;
      }
      plain(src.length);owner[k]=pieces.join('');
      if(bounds)owner.spans=owner.spans.map(span=>({...span,a:bounds[span.a],b:bounds[span.b]}));
    }
    // Compose callers also use their snapshots for filenames and export metadata.
    const doc={...s,entries:s.entries.map(e=>({...e}))};if(s.style==='paperNote')doc.spans=s.titleDoodles;field(doc,'title');if(s.style==='paperNote'){doc.titleDoodles=doc.spans;delete doc.spans}field(doc,'byline');for(const e of doc.entries)field(e,'text');return doc;
  }
  function nameRuns(t){
    const runs=[];
    for(const ch of glyphs(t)){
      const marker=ch.lastIndexOf(nameFlag),n=marker>=0?ch.codePointAt(marker+2)-0xE0100:-1;
      const styled=n>=0&&n<nameStyles.length*4,kind=styled?nameStyles[n>>2]:'plain',str=styled?ch.slice(0,marker):ch;
      const last=runs.at(-1);
      if(last&&last.kind===kind&&!last.end&&!(styled&&(n&1))){last.text+=str;last.end=styled&&!!(n&2)}
      else runs.push({kind,text:str,start:styled&&!!(n&1),end:styled&&!!(n&2)});
    }
    return runs;
  }
  function sizeNameRuns(g,t){
    const original=g.font,size=Number(original.match(/([\d.]+)px/)?.[1])||16;
    const parts=nameRuns(t);let width=0;
    for(const p of parts){
      if(nameAnimals[p.kind]){p.width=size*1.22;width+=p.width;continue}
      p.font=p.kind==='code'?original.replace(/([\d.]+)px.*$/,'$1px ui-monospace, Consolas, monospace'):original;
      g.font=p.font;
      const pad=p.kind==='code'?size*.23:0;p.left=p.start?pad:0;
      p.width=p.left+g.measureText(p.text).width+(p.end?pad:0);width+=p.width;
    }
    g.font=original;return {parts,width,size};
  }
  function nameMeasure(g,t){
    if(typeof t!=='string'||!t.includes(nameFlag))return g.measureText(t);
    return {width:sizeNameRuns(g,t).width};
  }
  function namePaint(g,t,x,y,max){
    if(typeof t!=='string'||!t.includes(nameFlag)){if(max===undefined)g.fillText(t,x,y);else g.fillText(t,x,y,max);return}
    const {parts,width,size}=sizeNameRuns(g,t);if(width<=0||max<=0)return;
    const scale=Math.min(1,(max??width)/width),ink=g.fillStyle,align=g.textAlign;
    let cursor=0;g.save();g.translate(x-(align==='center'?.5:align==='right'||align==='end'?1:0)*width*scale,y);g.scale(scale,1);g.textAlign='left';
    const baseline=g.textBaseline,top=baseline==='middle'?-.51*size:baseline==='top'||baseline==='hanging'?0:-.85*size;
    for(const p of parts){
      if(nameAnimals[p.kind]){drawNameAnimal(g,p.kind,cursor,top-size*.13,p.width);cursor+=p.width;continue}
      g.font=p.font;g.fillStyle=ink;
      if(p.kind==='code'||p.kind==='mask'){
        g.fillStyle=p.kind==='code'?'#efeff1':'#66666b';
        g.beginPath();g.roundRect(cursor,top-size*.07,p.width,size*1.17,Math.min(p.width/2,size*.22));g.fill();
        if(p.kind==='code'){g.strokeStyle='#c5c6ca';g.lineWidth=Math.max(.65,size*.04);g.stroke();g.fillStyle='#292a30'}
      }else if(p.kind==='highlight'){
        g.fillStyle='#ffdf77';g.fillRect(cursor,top,p.width,size*1.04);g.fillStyle='#332b18';
      }else if(p.kind==='underline'){g.fillRect(cursor,top+size*1.10,p.width,Math.max(1,size*.065))}
      if(p.kind!=='mask')g.fillText(p.text,cursor+p.left,0);
      cursor+=p.width;
    }
    g.restore();
  }

  function cleanEntry(e){
    const source=e.text,map=new Array(source.length+1).fill(0);let result='',i=0,lineStart=true;
    while(i<source.length){
      const ch=source[i];map[i]=result.length;
      if(ch==='\r'||ch==='\n'){
        let j=i+1;if(ch==='\r'&&source[j]==='\n')j++;
        if(result&&!result.endsWith('\n'))result+='\n';
        while(i<j){map[++i]=result.length}lineStart=true;continue;
      }
      if(lineStart&&/[\t \u00a0\u1680\u2000-\u200b\u202f\u205f\u3000\ufeff]/.test(ch)){map[++i]=result.length;continue}
      result+=ch;map[++i]=result.length;lineStart=false;
    }
    result=result.replace(/\n+$/,'');
    return {...e,text:result,spans:(e.spans||[]).map(s=>({...s,a:Math.min(result.length,map[s.a]??0),b:Math.min(result.length,map[s.b]??result.length)})).filter(s=>s.b>s.a)};
  }
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const newCrop=()=>({mode:'cell',aspect:1,zoom:1,x:.5,y:.5});
  function cropBox(im,c,grid){
    const iw=im.naturalWidth, ih=im.naturalHeight;
    const ratio=c.mode==='square'?1:c.mode==='free'?c.aspect:c.mode==='original'||grid===1?iw/ih:grid===2?.84:1.32;
    const w=Math.min(iw,ih*ratio)/c.zoom,h=w/ratio;
    return {x:(iw-w)*c.x,y:(ih-h)*c.y,w,h};
  }
  function studyEntryParts(entry){
    const pattern=/^(\d{1,2}(?:\.\d{1,2}){1,2})[ \t　]+(\S[^\n]{0,89})$/gm;
    const found=Array.from(entry.text.matchAll(pattern));
    if(!found.length)return [entry];
    const parts=[];
    function paragraph(start,end){
      while(start<end&&entry.text[start]==='\n')start++;
      while(end>start&&entry.text[end-1]==='\n')end--;
      if(start===end)return;
      const spans=(entry.spans||[]).filter(r=>r.a<end&&r.b>start).map(r=>({...r,a:Math.max(start,r.a)-start,b:Math.min(end,r.b)-start}));
      parts.push({...entry,id:null,join:parts.length?'paragraph':entry.join,text:entry.text.slice(start,end),spans});
    }
    let start=0;
    for(const match of found){
      paragraph(start,match.index);
      parts.push({...entry,id:null,join:'paragraph',mark:false,section:match[1],text:match[2].trim(),spans:[]});
      start=match.index+match[0].length;
    }
    paragraph(start,entry.text.length);
    parts.at(-1).id=entry.id;
    return parts;
  }

  async function compose(snapshot,continuous=false){
    if(longOnly(snapshot.style))continuous=true;
    await ensureJournalFont(snapshot.font,(snapshot.style==='ao3'?JSON.stringify(snapshot.ao3):'')+snapshot.title+snapshot.entries.map(e=>e.text).join('')+JSON.stringify(snapshot.social)+JSON.stringify(snapshot.xpost)+JSON.stringify(snapshot.moments.commentItems));
    if(snapshot.style==='paperNote')snapshot=prepareNote(snapshot);
    if(snapshot.style==='qqmusic')snapshot=musicSelectionSnapshot(snapshot);
    snapshot=styleJournalSnapshot(snapshot);
    snapshot={...snapshot,entries:snapshot.entries.map(cleanEntry).filter(e=>e.text)};
    if(snapshot.style==='social')return composeSocial(snapshot,continuous);
    if(snapshot.style==='moments')return composeMoments(snapshot,continuous);
    if(snapshot.style==='weibo')return composeWeibo(snapshot,continuous);
    if(snapshot.style==='xpost')return composeX(snapshot);
    if(snapshot.style==='taobao')return composeTaobao(snapshot);
    if(snapshot.style==='video')return composeVideo(snapshot);
    if(snapshot.style==='custom'&&snapshot.customLayout?.engine==='html-v1')return composeWeb(snapshot);
    if(snapshot.style==='custom')return composeCustom(snapshot);
    const material=hasPaperSurface(snapshot.style)?await materialFor(snapshot.style,snapshot.paperPrefs||basePaperPrefs()):null;
    if(snapshot.style==='paperNote'){
      const plan=await composeNote(snapshot);plan.pages[0].ops[0].material=material;return plan;
    }
    if(snapshot.style==='qqmusic')return composeMusic(snapshot);
    if(snapshot.style==='gmail')return composeGmail(snapshot);
    if(snapshot.style==='ao3')return composeAo3(snapshot);
    if(snapshot.style==='jinjiang')return composeJinjiang(snapshot);
    if(snapshot.style==='literary')return composeLiterary(snapshot);
    if(snapshot.style==='kindle')return composeKindle(snapshot);
    if(snapshot.style==='applebook')return composeAppleBook(snapshot);
    if(snapshot.style==='tumblr')return composeTumblr(snapshot);
    if(snapshot.style==='douban')return composeDouban(snapshot);
    if(snapshot.style==='dianping')return composeDianping(snapshot);
    if(snapshot.style==='zhihu')return composeZhihu(snapshot);
    if(snapshot.style==='nature')return composeNature(snapshot);
    const pageWidth=paperWidth(snapshot);
    const {style,title,images,photoGrid,typography:ty}=snapshot;
    const mail=style==='foldMail'||style==='mountainMail';
    const study=style==='studyPage',blue=style==='blueChapter',pageHeight=study?790:blue||mail?960:PH;
    const entries=study?snapshot.entries.flatMap(studyEntryParts):snapshot.entries;
    const [, , , ,initialLeft,ts,bs]=formats[style],right=style==='folio'?52:initialLeft;
    let left=initialLeft,width=pageWidth-left-right;
    const colors=material?.tint?{...snapshot.colors,paper:[material.tint,null]}:snapshot.colors,paper=colors.paper[0],ink=colors.body,accent=colors.em;
    const body=Math.round(bs*ty.body/100), titlePx=Math.round(ts*ty.title/100);
    const printed=!!printEditions[style],edition=printed?snapshot[style]:null;
    const marginTravel=style==='marginTravel',slantChapter=style==='slantChapter';
    const paragraphFactor=mail?2.2:blue?2.0:study?1.55:slantChapter?2.2:marginTravel?.95:style==='printNovel'?.26:style==='printEssay'?1.5:1;
    const leading=Math.max(body+4,Math.round(body*ty.line/100)),gap=body*ty.gap/100*paragraphFactor;
    const family=printed&&snapshot.font==='inherit'?'"Songti SC","SimSun","Noto Serif CJK SC",serif':fontFamily(snapshot.font),pages=[],label=title.trim();
    const byline=snapshot.byline.trim();
    const font=(sz,b=false)=>(b?'600 ':'400 ')+sz+'px '+family;
    const coverIndex=-1;
    const decoded=await Promise.all(images.map(getPhoto));
    await loadedFonts(family,label+byline+entries.map(e=>e.text).join('')+'／0123456789');
    let page,y;
    function start(){left=marginTravel&&!pages.length&&edition.pullQuote.trim()?196:style==='folio'&&pages.length?52:initialLeft;width=pageWidth-left-right;page={ops:[],height:PH,left,right};page.height=pageHeight;pages.push(page);y=mail?(pages.length===1?(style==='foldMail'?184:168):58):blue?(pages.length===1?140:90):study?(pages.length===1?94:73):marginTravel?(pages.length===1?92:86):slantChapter?44:printed?(pages.length===1?(style==='printNovel'?117:style==='printClassics'?145:92):(style==='printEssay'?77:99)):pages.length===1?68:74}
    function space(h){if(!continuous && y+h>pageHeight-65)start()}
    const line=(x,y1,x2,y2,color,weight=1)=>page.ops.push({type:'line',x,y:y1,x2,y2,color,weight});
    const text=(t,x,base,f,color,align='left')=>page.ops.push({type:'text',t,x,y:base,font:f,color,align});
    function picture(anchor){
      const list=images.map((p,i)=>({p,im:decoded[i]})).filter(v=>v.p.after===anchor && v.p!==images[coverIndex]);
      const gutter=snapshot.photoGap, cols=photoGrid===1?1:2;
      for(let i=0;i<list.length;i+=photoGrid){
        const group=list.slice(i,i+photoGrid);
        const cells=group.map(({p,im})=>({im,src:cropBox(im,p.crop,photoGrid)}));
        const bands=[];
        for(let j=0;j<cells.length;j+=cols){
          const band=cells.slice(j,j+cols);
          const ratio=band.reduce((sum,v)=>sum+v.src.w/v.src.h,0);
          const maxW=cols===2&&band.length===1?(width-gutter)/2:width;
          const h=Math.min(cols===1?390:photoGrid===2?400:265,(maxW-(band.length-1)*gutter)/ratio);
          bands.push({band,h,w:h*ratio+(band.length-1)*gutter});
        }
        const height=bands.reduce((sum,v)=>sum+v.h,0)+(bands.length-1)*gutter;
        space(height+10);
        for(const [index,{band,h,w}] of bands.entries()){
          let x=left+(width-w)/2;
          for(const {im,src} of band){
            const imageW=h*src.w/src.h;page.ops.push({type:'photo',im,src,x,y,w:imageW,h});
            x+=imageW+gutter;
          }
          y+=h+(index+1<bands.length?gutter:0);
        }
        y+=18;
      }
    }
    start();
    const brief=!images.length&&entries.reduce((n,e)=>n+e.text.length,0)<150;
    if(brief&&!continuous&&entries.length && ['indigo','night'].includes(style))y=style==='indigo'?196:215;
    const center=['book','night','printNovel','printClassics'].includes(style);
    if(style==='night'){line(pageWidth/2-23,y,pageWidth/2+23,y,colors.credit[0],2);y+=22}
    const sideTitle=style==='folio'&&label&&!label.includes(nameFlag)&&glyphs(label).length<=Math.floor((PH-190)/(titlePx*1.19))&&!label.includes('\n');
    let railBottom=0;
    const indexed=style==='index';
    if(mail){
      if(label){
        for(const {t} of wrap(label,width,font(titlePx))){space(titlePx*1.4);text(t,left,y+titlePx,font(titlePx),colors.title);y+=titlePx*1.4}
        y+=24;
      }
    }else if(blue||study){
      if(blue&&edition.chapter.trim()){
        const size=titlePx*.65;
        for(const {t} of wrap(edition.chapter,width,font(size))){space(size*1.3);text(t,left,y+size,font(size),accent);y+=size*1.3}
        y+=7;
      }
      if(label){
        for(const {t} of wrap(label,width,font(titlePx))){space(titlePx*1.3);text(t,left,y+titlePx,font(titlePx),colors.title);y+=titlePx*1.3}
        y+=blue?25:17;space(13);line(left,y,left+(blue?48:38),y,accent[0],4);y+=blue?54:27;
      }
    }else if(marginTravel||slantChapter){
      const serial=edition.chapter.trim(),edge=initialLeft;
      const top=y;
      let headingX=edge;
      if(serial){
        let numSize=marginTravel?86:51;
        const numFace=()=> (slantChapter?'italic ':'')+numSize+'px "Times New Roman",serif';
        measure.font=numFace();
        numSize*=Math.min(1,(marginTravel?104:120)/Math.max(1,measure.measureText(serial).width));measure.font=numFace();
        const nwidth=measure.measureText(serial).width;
        if(marginTravel){
          text(serial,edge,top+79,numFace(),colors.title);
          line(edge+nwidth+14,top+79,edge+nwidth+38,top+34,colors.body[0],.85);
          headingX=Math.max(212,edge+nwidth+61);y=top+81-titlePx;
        }else{
          text(serial,edge+10,top+43,numFace(),colors.title);
          line(edge+23,top+82,edge+58,top+47,colors.body[0],.8);
          headingX=edge+50;y=top+65;
        }
      }
      for(const {t} of wrap(label,pageWidth-headingX-right,font(titlePx))){
        space(titlePx*1.3);text(t,headingX,y+titlePx,font(titlePx),colors.title);y+=titlePx*1.3;
      }
      if(marginTravel&&serial)y=Math.max(y,top+82);
      y+=slantChapter?(label||serial?32:0):28;
      if(marginTravel&&edition.pullQuote.trim()&&page===pages[0]){
        const parts=edition.pullQuote.trim().split(/\s*\n+\s*/).filter(Boolean);
        const face='italic 17px '+family;
        let quotes=wrap(parts.join('\n'),104,face);
        if(quotes.length>17)quotes=wrap(parts.join(' '),104,face);
        let sideY=y+43;
        if(sideY+quotes.length*27+42>PH-55)sideY=Math.max(207,PH-95-quotes.length*27);
        text('“',edge-9,sideY-9,'italic 29px Georgia,serif',colors.credit);
        for(const {t} of quotes){text(t,edge,sideY+9,face,colors.credit);sideY+=27}
        text('”',edge+92,sideY-9,'italic 21px Georgia,serif',colors.credit);
        line(edge,sideY+23,edge+30,sideY+23,colors.credit[0],1);railBottom=sideY+23;
      }
    }else if(printed){
      const classic=style==='printClassics',essay=style==='printEssay';
      const heading=style==='printNovel'?[edition.chapter,label].filter(Boolean).join('　'):label;
      function headingLines(value,face,px,align,ink){
        for(const {t} of wrap(value,width,face)){
          space(px*1.35);text(t,align==='center'?pageWidth/2:left,y+px,face,ink,align);y+=px*1.35;
        }
      }
      if(classic&&edition.chapter.trim()){
        const px=titlePx*.72;
        headingLines(edition.chapter,'italic '+px+'px Georgia,"Times New Roman",serif',px,'center',colors.title);y+=5;
      }
      if(heading)headingLines(heading,font(titlePx),titlePx,essay?'left':'center',colors.title);
      if(essay&&byline){
        if(heading)y+=6;headingLines(byline,font(16),16,'left',colors.credit);
      }
      if(heading||classic&&edition.chapter.trim()||essay&&byline)y+=classic?48:essay?37:30;
    }else if(sideTitle){
      let top=64;for(const ch of glyphs(label)){text(ch,78,top+titlePx,font(titlePx,true),colors.title,'center');top+=titlePx*1.19}
      railBottom=top+22;
    }else if(label){
      const x=center?pageWidth/2:left;
      const align=center?'center':'left';
      for(const {t} of wrap(label,width,font(titlePx,true))){
        space(titlePx*1.35);text(t,x,y+titlePx,font(titlePx,true),colors.title,align);y+=titlePx*1.35;
      }
      y+=18;
    }
    if(indexed&&label){line(left,y,pageWidth-right,y,colors.title[0],2);y+=28}
    const sideRule=style==='folio'?{type:'line',x:left-25,y:64,x2:left-25,y2:Math.max(240,railBottom),color:colors.credit[0],weight:1}:null;
    if(sideRule)page.ops.push(sideRule);
    if(style==='book'){line(left,y,pageWidth-right,y,colors.credit[0]);y+=24}
    picture('start');
    let pending='',ranges=[],marked=false,indentFirst=true,entryNumber=0;
    function flush(){
      if(!pending)return;
      const quoted=marginTravel&&marked;
      const size=marked&&!quoted?body+(style==='tide'?11:3):body;
      const strong=marked&&!quoted,f=quoted?'italic '+size+'px '+family:font(size,strong),step=Math.max(leading,size*1.12);
      const offset=quoted?38:indexed?62:0;
      const indent=ty.indent&&!quoted?size*2:0;
      const lines=flowLines(pending,newPara=>{if(newPara)y+=gap;space(step);return width-offset},f,indent,indentFirst);
      const baseInk=strong?accent:ink;
      if(indexed&&entryNumber){space(step);text(String(entryNumber).padStart(2,'0'),left,y+size,font(20),colors.credit);entryNumber=0}
      for(const {t,dx,newParagraph,offset:pos} of lines){
        if(quoted)line(left+17,y+1,left+17,y+step+1,colors.body[0],1.35);
        if(style==='letter')line(left,y+step-4,pageWidth-right,y+step-4,colors.credit[0]+'55');
        measure.font=f;
        let cursor=left+offset+dx;
        const base=y+size;
        function segment(str,color,span){
          if(!str)return;
          if(study&&/\[\d{1,3}\]/.test(str)){
            for(const run of str.split(/(\[\d{1,3}\])/)){
              if(!run)continue;const ref=/^\[\d{1,3}\]$/.test(run),face=ref?font(size*.64):f;
              text(run,cursor,base-(ref?size*.46:0),face,color);measure.font=face;cursor+=nameMeasure(measure,run).width;
            }
            measure.font=f;return;
          }
          text(str,cursor,base,f,color);
          if(span&&color[1]){
            const op=page.ops.at(-1);op.gradientLeft=cursor-nameMeasure(measure,pending.slice(span.a,Math.max(pos,span.a))).width;
            op.gradientWidth=span.width;
          }
          const end=cursor+nameMeasure(measure,str).width;
          cursor=end;
        }
        let at=pos;
        for(const span of ranges){
          if(span.b<=pos)continue;if(span.a>=pos+t.length)break;
          const lo=Math.max(pos,span.a),hi=Math.min(pos+t.length,span.b);
          segment(pending.slice(at,lo),baseInk);
          if(!span.width&&span.ink[1])span.width=nameMeasure(measure,pending.slice(span.a,span.b)).width;
          segment(pending.slice(lo,hi),span.ink,span);at=hi;
        }
        segment(pending.slice(at,pos+t.length),baseInk);
        y+=step;
      }
      pending='';ranges=[];
    }
    for(let i=0;i<entries.length;i++){
      const e=entries[i];
      if(study&&e.section){
        flush();const size=body*1.34,face=font(size,true),badgeFace=font(size*.86);
        measure.font=badgeFace;const bw=nameMeasure(measure,e.section).width+16,bh=size*1.12;
        const startX=left+bw+16,lines=wrap(e.text,pageWidth-right-startX,face),step=size*1.35;
        const inset=i?14:0;
        space(inset+lines.length*step+leading+12);y+=inset;
        page.ops.push({type:'sectionBadge',x:left,y:y+1,w:bw,h:bh,ink:accent[0]});
        text(e.section,left+bw/2,y+bh*.82,badgeFace,['#ffffff',null],'center');
        for(const [j,{t}] of lines.entries()){
          space(step);text(t,startX,y+size,face,colors.title);
          if(j===lines.length-1){measure.font=face;const ruleX=startX+nameMeasure(measure,t).width+16;if(ruleX<pageWidth-right-6)line(ruleX,y+size*.87,pageWidth-right,y+size*.87,colors.credit[0],.52)}
          y+=step;
        }
        marked=false;indentFirst=true;
        if(images.some(p=>p.after===e.id))picture(e.id);
        continue;
      }
      const paragraph=i===0||e.join==='paragraph'||marked||e.mark;
      if(paragraph||e.join==='line'){
        flush();if(i&&paragraph){y+=gap}indentFirst=paragraph;
      }
      if(indexed&&paragraph)entryNumber=i+1;
      marked=e.mark;
      const startAt=pending.length;
      let local=e.spans||[];
      if(style==='tide'&&!marked){
        let quotes=Array.from(e.text.matchAll(/[“「][^”」\n]+[”」]/g),m=>({a:m.index,b:m.index+m[0].length,ink:accent}));
        for(const s of local)quotes=replaceRange(quotes,s.a,s.b,s.ink);
        local=quotes;
      }
      for(const r of local)ranges.push({...r,a:r.a+startAt,b:r.b+startAt});
      pending+=e.text;
      if(images.some((p,j)=>p.after===e.id&&j!==coverIndex)){flush();y+=12;picture(e.id);indentFirst=false}
    }
    flush();
    if(mail){
      const date=style==='mountainMail'?edition.chapter.trim():'';
      if(byline||date){
        const face='italic 26px "Kaiti SC","KaiTi","Segoe Script",'+family;
        const signature=byline?wrap(byline,width,face):[],dates=date?wrap(date,width,font(15)):[];
        const block=signature.length*34+dates.length*22+12;
        y+=24;if(block<pageHeight-160)space(block);
        for(const {t} of signature){space(34);text(t,pageWidth-right,y+26,face,colors.title,'right');y+=34}
        if(date&&byline){space(9);line(pageWidth-right-92,y+3,pageWidth-right,y,colors.credit[0],.65);y+=9}
        for(const {t} of dates){space(22);text(t,pageWidth-right,y+15,font(15),colors.credit,'right');y+=22}
      }
    }else if(byline&&style!=='printEssay'&&style!=='printClassics'){
      const size=Math.max(18,Math.round(body*.69)),f=font(size),lines=wrap(byline,width-22,f);
      const isLeft=style==='indigo';y+=22;
      if(lines.length*(size+8)<pageHeight-180)space(lines.length*(size+8));
      for(const {t} of lines){space(size+8);text(t,isLeft?left:pageWidth-right,y+size,f,colors.credit,isLeft?'left':'right');y+=size+8}
    }
    if(study&&edition.notes.trim()){
      const noteSize=Math.max(11,Math.round(body*.76)),face=font(noteSize),step=noteSize*1.65;
      const notes=edition.notes.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
      const labelWidth=Math.max(28,String(notes.length).length*noteSize*.6+16);
      const groups=notes.map(v=>wrap(v,width-labelWidth,face));
      y+=20;space(19+step);
      line(left,y,left+108,y,colors.credit[0],.65);y+=12;
      for(const [i,lines] of groups.entries()){
        for(const [j,{t}] of lines.entries()){
          space(step);if(!j)text('['+(i+1)+']',left,y+noteSize,face,colors.credit);
          text(t,left+labelWidth,y+noteSize,face,colors.body);y+=step;
        }
        y+=3;
      }
    }
    // Only the final page can shrink. A vertical title or pull quote belongs to page one.
    const contentEnd=pages.length===1?Math.max(y,railBottom):y;
    const fittedHeight=Math.ceil(contentEnd+(mail?62:48));
    page.height=continuous?fittedHeight:Math.min(pageHeight,fittedHeight);
    if(sideRule)sideRule.y2=Math.min(sideRule.y2,pages[0].height-40);
    return {pages,pageWidth,style,paper,ink,accent,colors,left:initialLeft,right,family,label,edition,material,author:byline,pageGap:snapshot.pageGap};
  }
  let grain;
  function grainPattern(g){
    if(!grain){
      grain=doc.createElement('canvas');grain.width=grain.height=96;const ctx=grain.getContext('2d'),im=ctx.createImageData(96,96);let seed=31;
      for(let i=0;i<im.data.length;i+=4){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const n=seed>>>24;im.data[i]=im.data[i+1]=im.data[i+2]=n%2?255:0;im.data[i+3]=n%22}
      ctx.putImageData(im,0,0);
    }
    return g.createPattern(grain,'repeat');
  }
  const paperScanSource=assetUrl('paper.jpg');
  // Grain, clouding and fibre length vary independently. Periodic fields tile at the page edge.
  const fibreStocks={
    lightStock:{label:'轻型书纸',seed:53,grain:23,cloud:8,tooth:12,fibres:720,length:3},
    rawXuan:{label:'生宣',seed:107,grain:8,cloud:19,tooth:9,fibres:930,length:12},
    sizedXuan:{label:'熟宣',seed:311,grain:7,cloud:13,tooth:5,fibres:450,length:10},
    bamboo:{label:'竹浆书纸',seed:191,grain:14,cloud:11,tooth:10,fibres:1550,length:10},
    offsetStock:{label:'双胶纸',seed:269,grain:11,cloud:4,tooth:3,fibres:280,length:3},
    recycled:{label:'再生书纸',seed:373,grain:20,cloud:16,tooth:12,fibres:1350,length:6}
  };
  function fibreTile(key){
    const stock=fibreStocks[key],size=512;
    let seed=stock.seed;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    function field(n){
      const grid=Float32Array.from({length:n*n},()=>random()*2-1);
      return (x,y)=>{
        const u=x*n/size,v=y*n/size,ix=Math.floor(u),iy=Math.floor(v);
        const fx=u-ix,fy=v-iy;
        const ax=fx*fx*(3-2*fx),ay=fy*fy*(3-2*fy);
        const at=(dx,dy)=>grid[((iy+dy)%n)*n+(ix+dx)%n];
        return (1-ay)*((1-ax)*at(0,0)+ax*at(1,0))+ay*((1-ax)*at(0,1)+ax*at(1,1));
      };
    }
    const broad=field(9),fine=field(112),tile=make('canvas');
    tile.width=tile.height=size;
    const ctx=tile.getContext('2d'),pixels=ctx.createImageData(size,size),d=pixels.data;
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const shade=(random()*2-1)*stock.grain+broad(x,y)*stock.cloud+fine(x,y)*stock.tooth;
      const i=4*(y*size+x);
      d[i]=d[i+1]=d[i+2]=shade<0?0:255;
      d[i+3]=Math.round(Math.abs(shade));
    }
    ctx.putImageData(pixels,0,0);
    ctx.lineCap='round';
    for(let i=0;i<stock.fibres;i++){
      const x=random()*size,y=random()*size,len=(.35+random())*stock.length;
      const angle=key==='bamboo'?(random()-.5)*1.2:random()*Math.PI*2;
      const dx=len*Math.cos(angle),dy=len*Math.sin(angle),bend=(random()-.5)*len*.37;
      const dark=random()<.55;
      ctx.strokeStyle=dark?'#000':'#fff';
      ctx.globalAlpha=key==='recycled'?.12+random()*.11:.045+random()*.085;
      ctx.lineWidth=.35+random()*(key==='recycled'?1.35:.62);
      const pad=len*2+2;
      const xs=x<pad?[0,size]:x>size-pad?[0,-size]:[0];
      const ys=y<pad?[0,size]:y>size-pad?[0,-size]:[0];
      for(const ox of xs)for(const oy of ys){
        const px=x+ox,py=y+oy;
        ctx.beginPath();ctx.moveTo(px,py);
        ctx.quadraticCurveTo(px+dx/2-bend*Math.sin(angle),py+dy/2+bend*Math.cos(angle),px+dx,py+dy);ctx.stroke();
      }
    }
    return tile;
  }

  const paperSwatches={book:'细纹书纸',kozo:'楮皮纤维纸',laid:'横帘纹纸',cotton:'棉浆水彩纸',...Object.fromEntries(Object.entries(fibreStocks).map(([k,v])=>[k,v.label]))};
  const paperTints={white:['净白','#fffefa'],cream:['奶油米','#fbf2df'],oat:['燕麦灰','#ede9df'],green:['淡鼠尾草','#e8eee4'],pink:['雾粉','#f5e9e7'],ivory:['象牙白','#f7f3e9'],rice:['宣白','#f4f2eb'],wheat:['麦秆黄','#efe1c2'],blueGrey:['青灰','#e7ecee']};
  function hasPaperSurface(style){return ['foldMail','mountainMail','blueChapter','studyPage','marginTravel','slantChapter','printNovel','printClassics','printEssay','paperNote','folio','tide','letter'].includes(style)}
  function basePaperPrefs(){return {texture:'auto',tint:'auto',custom:'#f8f2e7',strength:22}}
  function validPaperPrefs(v){
    templateCheck(record(v)&&(['auto','none'].includes(v.texture)||Object.hasOwn(paperSwatches,v.texture))&&(['auto','custom'].includes(v.tint)||Object.hasOwn(paperTints,v.tint))&&/^#[0-9a-f]{6}$/i.test(v.custom)&&Number.isInteger(v.strength)&&v.strength>=0&&v.strength<=100,'纸色或纸纹参数有误');
    return {texture:v.texture,tint:v.tint,custom:v.custom,strength:v.strength};
  }
  let paperScan;
  const paperTiles=new Map();
  async function materialFor(style,prefs){
    const choice=prefs.texture==='auto'?({foldMail:'rawXuan',mountainMail:'sizedXuan',blueChapter:'offsetStock',studyPage:'sizedXuan',marginTravel:'book',slantChapter:'cotton',printNovel:'book',printClassics:'laid',printEssay:'cotton'}[style]||'original'):prefs.texture;
    const tint=paperTints[prefs.tint]?.[1]||(prefs.tint==='custom'?prefs.custom:null);
    if(!paperSwatches[choice]||!prefs.strength)return {choice,tint,strength:prefs.strength};
    if(!paperTiles.has(choice)){
      const build=async()=>{
        if(fibreStocks[choice])return fibreTile(choice);
        if(!paperScan){const im=new host.Image();im.src=paperScanSource;paperScan=im.decode().then(()=>im)}
        const im=await paperScan,idx=Object.keys(paperSwatches).indexOf(choice);
        const tile=make('canvas');tile.width=tile.height=256;
        const ctx=tile.getContext('2d'),w=im.naturalWidth/2,h=im.naturalHeight/2;
        ctx.drawImage(im,(idx%2)*w+3,Math.floor(idx/2)*h+3,w-6,h-6,0,0,256,256);
        const pixels=ctx.getImageData(0,0,256,256),d=pixels.data,N=d.length/4;
        let sum=0,sum2=0;
        for(let i=0;i<d.length;i+=4){const l=Math.round(.299*d[i]+.587*d[i+1]+.114*d[i+2]);d[i]=l;sum+=l;sum2+=l*l}
        const mean=sum/N,sd=Math.max(1,Math.sqrt(Math.max(0,sum2/N-mean*mean)));
        for(let i=0;i<d.length;i+=4){
          const z=(d[i]-mean)/sd;d[i]=d[i+1]=d[i+2]=z<0?0:255;d[i+3]=Math.min(72,Math.round(Math.abs(z)*22));
        }
        ctx.putImageData(pixels,0,0);
        const seamless=make('canvas');seamless.width=seamless.height=512;const g=seamless.getContext('2d');
        for(let j=0;j<2;j++)for(let i=0;i<2;i++){g.save();g.translate(i*512,j*512);g.scale(i?-1:1,j?-1:1);g.drawImage(tile,0,0);g.restore()}
        return seamless;
      };
      paperTiles.set(choice,build().catch(e=>{paperTiles.delete(choice);paperScan=null;throw e}));
    }
    return {choice,tint,strength:prefs.strength,tile:await paperTiles.get(choice)};
  }
  function paintMaterial(g,m,x,y,w,h){
    if(!m?.tile)return;
    g.save();g.globalAlpha=m.strength/100;g.fillStyle=g.createPattern(m.tile,'repeat');g.fillRect(x,y,w,h);g.restore();
  }
  function materialControls(){
    const panel=make('details');panel.id='paper-material';panel.append(make('summary','纸色与纸纹'));el('print-edition-fields').after(panel);
    const field=(id,title,control)=>{const label=make('label',title);control.id='material-'+id;label.append(control);panel.append(label);return control};
    const list=(key,label,choices)=>{
      const control=field(key,label,make('select'));
      for(const [v,t] of choices){const opt=make('option',t);opt.value=v;control.append(opt)}
      control.onchange=()=>{draft.paperPrefs[key]=control.value;syncMaterial();changed()};
    };
    list('tint','纸色',[['auto','跟随版式配色'],...Object.entries(paperTints).map(([k,v])=>[k,v[0]]),['custom','自选颜色']]);
    const row=make('div');row.className='paperColorRow';const tint=el('material-tint');tint.parentElement.before(row);row.append(tint.parentElement);
    const custom=make('input');custom.id='material-custom';custom.type='color';custom.setAttribute('aria-label','自选纸色');custom.title='自选纸色';row.append(custom);
    custom.oninput=()=>{draft.paperPrefs.custom=custom.value;draft.paperPrefs.tint='custom';tint.value='custom';changed()};
    list('texture','纸纹',[['auto','版式默认'],...Object.entries(paperSwatches),['none','无纹理']]);
    const slider=field('strength','纹理浓度',make('input'));slider.type='range';slider.min=0;slider.max=100;slider.step=1;slider.style.width='100%';
    const out=make('output');out.id='material-value';slider.before(out);
    slider.oninput=()=>{draft.paperPrefs.strength=+slider.value;out.value=slider.value+'%';changed()};
    panel.append(make('small','此组版式共用纸张设置。'));
  }
  function syncMaterial(){
    const panel=el('paper-material');if(!panel)return;
    panel.hidden=!hasPaperSurface(draft.style);if(panel.hidden)return;
    const p=draft.paperPrefs||basePaperPrefs();
    for(const k of Object.keys(p))el('material-'+k).value=p[k];
    el('material-value').value=p.strength+'%';
    el('material-custom').value=paperTints[p.tint]?.[1]||(p.tint==='custom'?p.custom:draft.colors.paper[0]);
    el('material-strength').disabled=p.texture==='none';
  }


  const printEditions={
    printNovel:{book:true,chapter:'章节编号',hint:'如：第三章'},
    printClassics:{book:true,chapter:'英文章号',hint:'如：Chapter IV'},
    foldMail:{book:true,chapter:'写信日期',hint:'可留空'},
    mountainMail:{book:true,chapter:'写信日期',hint:'可留空'},
    blueChapter:{book:true,chapter:'章号',hint:'如：第三章'},
    studyPage:{book:true,chapter:'右页眉',hint:'如：第二章　景观的生成'},
    printEssay:{book:false},
    marginTravel:{book:true,chapter:'篇号',hint:'如：02'},
    slantChapter:{book:true,chapter:'章号',hint:'如：12'}
  };
  function newTravelEdition(){return {...newEdition(),chapter:'01',pullQuote:''}}
  function newMailEdition(){const now=new Date();return {...newEdition(),chapter:now.getFullYear()+' 年 '+(now.getMonth()+1)+' 月 '+now.getDate()+' 日'}}
  function newEdition(){return {bookName:'',chapter:'',startPage:'1'}}
  function saveStudyNotes(notes,undo){
    draft.studyPage.notes=notes.value;
    el('study-library').querySelector('[role="status"]').textContent='';
    renderStudyNoteList(notes,undo);
    changed();
  }
  function renderStudyNoteList(notes,undo){
    const list=el('study-note-list'),lines=notes.value.split('\n');
    list.replaceChildren();
    function remove(index){
      const previous=notes.value;
      const next=index===undefined?'':lines.filter((_,i)=>i!==index).join('\n');
      notes.value=next.trim()?next:'';
      saveStudyNotes(notes,previous);
    }
    const bar=make('div');
    let count=0;
    lines.forEach((line,index)=>{
      if(!line.trim())return;
      const row=make('div'),label=make('span','['+(++count)+'] '+line.trim());
      label.title=line.trim();
      row.append(label,miniButton('删除','删除第 '+count+' 条注释',()=>remove(index)));
      list.append(row);
    });
    if(count||undo){
      bar.append(make('strong',count?'已添加 '+count+' 条':'已清空注释'));
      if(undo)bar.append(miniButton('撤销删除',null,()=>{
        notes.value=undo;
        saveStudyNotes(notes);
      }));
      if(count>1)bar.append(miniButton('清空注释',null,()=>remove()));
      list.prepend(bar);
    }
  }
  function studyLibrary(notes){
    const library=make('details');
    library.id='study-library';
    library.open=true;
    const count=noteGroups.reduce((total,group)=>total+group.notes.length,0);
    library.append(make('summary','文学注释库 · '+count+' 条'));
    const fields=make('div');
    fields.className='study-fields';
    function choice(id,label,options){
      const select=make('select');
      select.id='study-'+id;
      const caption=make('label',label);
      caption.append(select);
      fields.append(caption);
      for(const name of options)select.append(make('option',name));
      return select;
    }
    const theme=choice('theme','主题',noteGroups.map(group=>group.theme));
    const format=choice('format','格式',['简短书目','文学解读']);
    const work=choice('work','文献',[]);
    const preview=make('p'),source=make('a','查看出处 ↗');
    preview.className='study-preview';
    source.target='_blank';
    source.rel='noopener noreferrer';
    const status=make('small');
    status.setAttribute('role','status');
    const actions=make('div');
    actions.className='study-actions';
    const currentGroup=()=>noteGroups[theme.selectedIndex].notes;
    function lineFor(item){
      return format.selectedIndex===0?item.citation:item.comment+' 参见：'+item.citation;
    }
    function showNote(){
      const item=currentGroup()[work.selectedIndex];
      preview.textContent=lineFor(item);
      source.href=item.source;
      status.textContent='';
    }
    function listWorks(){
      work.replaceChildren();
      for(const item of currentGroup())work.append(make('option',item.title+' · '+item.citation));
      work.selectedIndex=0;
      showNote();
    }
    function insert(random){
      const group=currentGroup();
      const existing=notes.value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
      if(random){
        const unused=group.filter(item=>!existing.includes(lineFor(item)));
        if(!unused.length){status.textContent='本主题的当前格式已全部插入。';return}
        work.selectedIndex=group.indexOf(unused[Math.floor(Math.random()*unused.length)]);
        showNote();
      }
      const line=lineFor(group[work.selectedIndex]);
      const previous=existing.indexOf(line);
      if(previous!==-1){status.textContent='这条注释已在 ['+(previous+1)+']。';return}
      const separator=notes.value&&!notes.value.endsWith('\n')?'\n':'';
      const next=notes.value+separator+line;
      if(next.length>notes.maxLength){status.textContent='超过 4000 字，请先精简篇末注释。';return}
      notes.value=next;
      saveStudyNotes(notes);
      notes.scrollTop=notes.scrollHeight;
      status.textContent='已插入 ['+(existing.length+1)+']，可在正文中用此编号引用。';
    }
    const add=miniButton('插入注释',null,()=>insert(false));
    add.className='primary';
    actions.append(add,miniButton('随机插入','从所选主题随机插入一条注释',()=>insert(true)));
    theme.onchange=listWorks;
    format.onchange=work.onchange=showNote;
    library.append(fields,preview,source,actions,status);
    listWorks();
    return library;
  }
  function printControls(){
    const panel=make('div');panel.id='print-edition-fields';panel.hidden=true;
    el('title').after(panel);
    const notesRow=make('label','篇末注释'),notes=make('textarea');
    notes.id='study-notes';notes.rows=3;notes.maxLength=4000;notes.placeholder='每行一条，按顺序编号';
    notes.oninput=()=>saveStudyNotes(notes);notesRow.append(notes);
    const noteList=make('div');noteList.id='study-note-list';
    const guide=make('small','小节独占一行，如「2.1 从自然到景观」。正文里的 [1]、[2] 会排成上标。');
    guide.id='study-guide';panel.append(studyLibrary(notes),notesRow,noteList,guide);
    const sidebar=make('label','页边引文'),quote=make('textarea');
    quote.id='print-pullQuote';quote.rows=3;quote.maxLength=100;quote.placeholder='可留空，按回车分行';
    quote.oninput=()=>{draft.marginTravel.pullQuote=quote.value;changed()};
    sidebar.append(quote);panel.append(sidebar);
    const help=make('small','把某段摘录设为重点段，可在正文中排出竖线引语。');
    help.id='print-quote-help';panel.append(help);
    for(const [key,caption] of [['bookName','书名'],['chapter','章节编号']]){
      const row=make('label'),label=make('span',caption),input=make('input');
      input.id='print-'+key;input.maxLength=key==='startPage'?6:120;
      if(key==='startPage'){input.type='number';input.min='1';input.max='999999';input.step='1'}
      else input.placeholder='可留空';
      input.oninput=()=>{draft[draft.style][key]=input.value;changed()};
      row.append(label,input);panel.append(row);
    }
  }
  function syncPrintControls(){
    const panel=el('print-edition-fields');if(!panel)return;
    const mode=printEditions[draft.style];panel.hidden=!mode;
    if(!mode){
      if(panel.dataset.last==='yes'){
        if(['作者署名','时间与地点','写信人署名'].includes(el('bylineLabel').textContent))el('bylineLabel').textContent='落款 / 出处';
        if(['篇章标题','称呼'].includes(el('title').previousElementSibling.textContent))el('title').previousElementSibling.textContent='标题';
      }
      if(panel.dataset.last==='yes')el('title').placeholder='写下标题，也可以留白';panel.dataset.last='';return;
    }
    panel.dataset.last='yes';
    const fields=draft[draft.style];
    const mail=draft.style==='foldMail'||draft.style==='mountainMail';el('title').previousElementSibling.textContent=mail?'称呼':'篇章标题';el('title').placeholder=mail?'如：亲爱的朋友，':'写下标题，也可以留白';
    el('bylineLabel').textContent=mail?'写信人署名':draft.style==='printEssay'?'时间与地点':draft.style==='printClassics'?'作者署名':'落款 / 出处';
    for(const key of ['bookName','chapter'])el('print-'+key).value=fields[key];
    el('print-bookName').parentElement.hidden=!mode.book;
    el('print-bookName').previousElementSibling.textContent=draft.style==='foldMail'?'寄信地':draft.style==='mountainMail'?'信件编号（可留空）':draft.style==='marginTravel'?'页眉短题':['blueChapter','slantChapter'].includes(draft.style)?'分部名称':'书名';
    const notes=el('study-notes');
    const library=el('study-library');
    library.hidden=notes.parentElement.hidden=el('study-note-list').hidden=el('study-guide').hidden=draft.style!=='studyPage';
    if(draft.style==='studyPage'&&notes.value!==fields.notes){
      notes.value=fields.notes;
      renderStudyNoteList(notes);
      library.querySelector('[role="status"]').textContent='';
    }
    const quote=el('print-pullQuote');
    quote.parentElement.hidden=el('print-quote-help').hidden=draft.style!=='marginTravel';
    if(draft.style==='marginTravel')quote.value=fields.pullQuote;
    el('print-chapter').maxLength=['marginTravel','slantChapter'].includes(draft.style)?8:120;
    const chapter=el('print-chapter');chapter.parentElement.hidden=!mode.chapter;
    if(mode.chapter){chapter.previousElementSibling.textContent=mode.chapter;chapter.placeholder=mode.hint}
  }

  function paintLetterPaper(g,plan,index,h){
    const {style,edition,family,left,right,colors}=plan,w=plan.pageWidth;
    const framed=style==='mountainMail',edge=w-right,ink=colors.credit[0];
    g.save();g.strokeStyle=ink;g.fillStyle=ink;
    function stroke(points,weight=1){
      g.lineWidth=weight;g.beginPath();g.moveTo(...points[0]);for(const pt of points.slice(1))g.lineTo(...pt);g.stroke();
    }
    function caption(value,x,y,limit,align='left'){
      if(!value)return;
      g.save();g.textAlign=align;g.translate(x,y);
      const measured=nameMeasure(g,value).width;if(measured>limit)g.scale(limit/measured,1);
      namePaint(g,value,0,0);g.restore();
    }
    if(framed){
      g.globalAlpha=.50;g.lineWidth=.8;g.strokeRect(16,16,w-32,h-32);
      g.globalAlpha=.27;g.lineWidth=.5;g.strokeRect(19,19,w-38,h-38);
    }
    if(index){g.restore();return}
    g.globalAlpha=.88;g.fillStyle=ink;
    const base=framed?64:105;g.font='italic 18px Georgia,serif';caption('Letter',left,base,64);
    const info=edition.bookName.trim(),date=edition.chapter.trim();
    const infoLeft=framed?edge-111:edge-180,fasten=framed?(info?infoLeft-8:edge):infoLeft-16;
    stroke([[left+65,base-3],[fasten,base-3]],.65);
    g.font='italic 15px '+family;
    if(framed){if(info)caption('No. '+info,edge,base,107,'right')}
    else{caption(info,infoLeft,base-10,121);caption(date,infoLeft,base+14,128)}
    g.globalAlpha=.48;
    const cx=framed?edge-16:edge+10,cy=framed?127:base-10;
    if(framed){
      for(const radius of [35,32.5]){g.beginPath();g.lineWidth=radius===35?1.2:.65;g.arc(cx,cy,radius,0,2*Math.PI);g.stroke()}
      stroke([[cx-28,cy+8],[cx-18,cy+4],[cx-9,cy-4],[cx-5,cy-2],[cx+2,cy-12],[cx+9,cy-5],[cx+16,cy-2],[cx+27,cy+7]],1);
      stroke([[cx-14,cy+8],[cx-5,cy+3],[cx+2,cy-12],[cx+3,cy-3],[cx+7,cy-4],[cx+15,cy+5]],.65);
      stroke([[cx-23,cy+15],[cx-6,cy+11],[cx+6,cy+14],[cx+23,cy+10]],.6);
    }
    const begin=framed?cx-130:cx-53,length=framed?103:70;
    for(let j=0;j<4;j++){
      const row=cy-13+j*7,points=[];
      for(let x=0;x<=length;x+=2)points.push([begin+x,row-3.3*Math.sin(2*Math.PI*x/(framed?64:58))]);
      stroke(points,.85);
    }
    g.restore();
  }
  function drawPrintedFurniture(g,plan,index,h){
    if(plan.style==='foldMail'||plan.style==='mountainMail'){paintLetterPaper(g,plan,index,h);return}
    const {style,edition,family,left,right,label,colors}=plan;

    const xRight=plan.pageWidth-right,middle=plan.pageWidth/2,w=xRight-left;
    function header(value,x,y,align,limit){
      const source=value.trim().replace(/\s+/g,' ');if(!source)return;
      let str=source;
      if(nameMeasure(g,str).width>limit){
        str='';for(const ch of glyphs(source)){if(nameMeasure(g,str+ch+'…').width>limit)break;str+=ch}str+='…';
      }
      g.textAlign=align;namePaint(g,str,x,y);
    }
    g.save();g.fillStyle=colors.credit[0];g.font='400 15px '+family;
    if(style==='blueChapter'||style==='studyPage'){
      const blue=style==='blueChapter',base=blue?64:42;g.font='13px '+family;
      header(edition.bookName,left,base,'left',w*(blue?.76:.46));
      let from=left;const ly=base+(blue?-4:8);
      if(blue&&edition.bookName.trim())from+=Math.min(nameMeasure(g,edition.bookName.trim()).width,w*.76)+16;
      if(!blue)header(edition.chapter,xRight,base,'right',w*.49);
      g.strokeStyle=colors.credit[0];g.lineWidth=.65;g.beginPath();g.moveTo(from,ly);g.lineTo(xRight,ly);g.stroke();
      g.restore();return;
    }
    if(style==='marginTravel'||style==='slantChapter'){
      const sidebar=style==='marginTravel';
      const head=sidebar?[edition.bookName||label,edition.chapter].filter(Boolean).join(' · '):edition.bookName;
      if(sidebar){
        header(head,xRight,53,'right',w);
        g.strokeStyle=colors.body[0];g.lineWidth=.7;g.beginPath();g.moveTo(left,64);g.lineTo(xRight,64);g.stroke();

      }else{
        if(head)header(head,left,h-37,'left',w*.75);
      }
      g.restore();return;
    }
    if(style!=='printEssay'){
      const classic=style==='printClassics',base=classic?65:49;
      header(edition.bookName,left,base,'left',w*(classic?.32:.44));
      if(classic){header(plan.author,middle,base,'center',w*.33);}
      else header([edition.chapter,label].filter(Boolean).join('　'),xRight,base,'right',w*.52);
      g.strokeStyle=colors.credit[0];g.lineWidth=.75;g.beginPath();g.moveTo(left,base+9);g.lineTo(xRight,base+9);g.stroke();
    }

    g.restore();
  }


  function drawPaperTexture(g,plan,h){
    const {style,material,pageWidth:width=PW}=plan;
    if(material)paintMaterial(g,material,0,0,width,h);
    if((style==='indigo'||style==='tide')&&(!plan.material||plan.material.choice==='original')){g.save();g.globalAlpha=plan.material?plan.material.strength/42:1;g.globalAlpha=Math.min(1,plan.material?plan.material.strength/42:1);g.fillStyle=grainPattern(g);g.fillRect(0,0,width,h);g.restore()}
  }
  function drawPage(g,plan,index,h=plan.pages[index].height){
    const p=plan.pages[index],{style,accent,left,right,family,pageWidth=PW}=plan;
    drawPaperTexture(g,plan,h);
    if(plan.edition)drawPrintedFurniture(g,plan,index,h);
    function rule(x,y,x2,y2,color,w){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke()}
    if(style==='letter')rule(left-17,40,left-17,h-42,'#ce9f8b',1);
    if(index>0 && ['book','night'].includes(style))rule(left,46,pageWidth-right,46,plan.colors.credit[0],1);
    for(const op of p.ops){
      if(op.type==='sectionBadge'){g.save();g.fillStyle=op.ink;g.fillRect(op.x,op.y,op.w,op.h);g.restore();continue}
      if(op.type==='social'){paintSocial(g,op,plan);continue}
      if(op.type==='moments'){paintMoments(g,op,plan);continue}
      if(op.type==='weibo'){paintWeibo(g,op,plan);continue}
      if(op.type==='customBox'||op.type==='customImage'){drawCustomBlock(g,op);continue}
      if(op.type==='paperNote'){paintNote(g,op,p.ops[0]);continue}
      if(op.type==='qqmusic'){paintMusic(g,op);continue}
      if(op.type==='gmail'){drawGmail(g,op);continue}
      if(op.type==='ao3'){paintAo3(g,op,plan.theme);continue}
      if(op.type==='webCard'){g.drawImage(op.im,0,0,PW,p.height);continue}
      if(op.type==='jinjiang'){paintJinjiang(g,op,plan);continue}
      if(op.type==='literary'){paintLiterary(g,op);continue}
      if(op.type==='kindle'){paintKindle(g,op);continue}
      if(op.type==='applebook'){paintAppleBook(g,op,plan.theme);continue}
      if(op.type==='tumblr'){paintTumblr(g,op,plan.theme);continue}
      if(op.type==='douban'){paintDouban(g,op);continue}
      if(op.type==='dianping'){paintDianping(g,op);continue}
      if(op.type==='zhihu'){paintZhihu(g,op);continue}
      if(op.type==='nature'){paintNature(g,op);continue}
      if(op.type==='video'){paintVideo(g,op);continue}
      if(op.type==='taobao'){paintTaobao(g,op);continue}
      if(op.type==='xpost'){paintX(g,op,plan);continue}
      if(op.type==='line'){rule(op.x,op.y,op.x2,op.y2,op.color,op.weight);continue}
      if(op.type==='photo'){const s=op.src;g.drawImage(op.im,s.x,s.y,s.w,s.h,op.x,op.y,op.w,op.h);continue}
      g.font=op.font;g.textAlign=op.align;
      const w=nameMeasure(g,op.t).width;
      const x=op.align==='right'?op.x-w:op.align==='center'?op.x-w/2:op.x;
      g.fillStyle=fillInk(g,op.color,op.gradientLeft??x,op.y,op.gradientWidth??w);
      namePaint(g,op.t,op.x,op.y);
    }
    if(!hasPaperSurface(plan.style)&&!plan.edition&&!isPost(plan.style)&&(plan.pages.length>1||['book','letter','night'].includes(style))){
      g.font='16px '+family;g.fillStyle=plan.colors.credit[0];g.textAlign='center';namePaint(g,String(index+1).padStart(2,'0'),pageWidth/2,h-27);
    }
  }
  function sheetsFor(plan,count){
    if(plan.crop)return [{n:0,length:1,w:plan.crop.w,h:plan.crop.h}];
    if(isPost(plan.style))count=1;
    const sheets=[],gutter=plan.pageGap,pageWidth=plan.pageWidth??PW;
    // Only remove blank inner margins. Running rules and the folio rail stay inside the clip.
    const innerRight=Math.max(0,plan.right-3);
    const innerLeft=Math.max(0,(plan.style==='folio'?52:plan.left)-(plan.style==='letter'?20:3));
    for(let n=0;n<plan.pages.length;n+=count){
      const length=Math.min(count,plan.pages.length-n);
      const cols=count===2?2:Math.min(length,2),rows=Math.ceil(length/cols);
      const trimR=cols===2&&!plan.edition?innerRight:0,trimL=cols===2&&!plan.edition?innerLeft:0;
      const rowHeights=[];
      for(let i=0;i<length;i+=cols){
        const row=plan.pages.slice(n+i,n+Math.min(i+cols,length));
        rowHeights.push(Math.max(...row.map(p=>p.height)));
      }
      const h=rowHeights.reduce((sum,height)=>sum+height,0)+(rows-1)*gutter;
      const w=cols*pageWidth+(cols-1)*gutter-trimR-trimL;
      sheets.push({n,length,cols,gutter,trimR,trimL,padRight:count===2&&length===1,w,h,rowHeights});
    }
    return sheets;
  }
  function drawSheet(g,plan,s,background=true){
    if(plan.crop){g.save();g.translate(-plan.crop.x,-plan.crop.y);drawPage(g,plan,s.n);g.restore();return}
    if(background){g.fillStyle=fillInk(g,plan.colors.paper,0,0,s.w,s.h);g.fillRect(0,0,s.w,s.h)}
    const pageWidth=plan.pageWidth??PW;
    let rowTop=0;
    const slots=s.padRight?2:s.length;
    for(let i=0;i<slots;i++){
      const blank=i>=s.length;
      const alone=s.cols===2&&i%2===0&&i===slots-1;
      const first=i%s.cols===0;
      const trim=alone?0:first?s.trimR:s.trimL;
      const tileWidth=pageWidth-trim;
      const cropLeft=plan.style==='tide'?trim/2:first?0:trim;
      const x=alone?(s.w-pageWidth)/2:first?0:pageWidth-s.trimR+s.gutter;
      const row=Math.floor(i/s.cols),height=s.rowHeights[row];
      if(first&&row>0)rowTop+=s.rowHeights[row-1]+s.gutter;
      g.save();g.translate(x,rowTop);
      g.beginPath();g.rect(0,0,tileWidth,height);g.clip();g.translate(-cropLeft,0);
      if(blank)drawPaperTexture(g,plan,height);
      else drawPage(g,plan,s.n+i,height);
      g.restore();
    }
  }
  function sheetCanvas(plan,s,scale){
    const c=make('canvas');c.width=Math.ceil(s.w*scale);c.height=Math.ceil(s.h*scale);
    const g=c.getContext('2d');g.scale(scale,scale);drawSheet(g,plan,s);return c;
  }
    function randomInteractions(){
    const likes=Math.floor(320+Math.random()*24680),stars=Math.max(12,Math.round(likes*(.07+Math.random()*.3))),comments=Math.max(3,Math.round(likes*(.008+Math.random()*.045)));
    const format=n=>n>=10000?(n/10000).toFixed(1).replace(/\.0$/,'')+'万':String(n);
    return {likes:format(likes),stars:format(stars),comments:format(comments)};
  }
  const authorRequests=new WeakMap();
  function ensureSocialCounts(s){const r=randomInteractions();for(const k of ['likes','stars','comments'])if(!String(s[k]??'').trim())s[k]=r[k]}
  function captureAuthor(source){
    let ctx;try{ctx=host.SillyTavern?.getContext?.()}catch{}
    const node=source||doc.getSelection()?.anchorNode,selected=(node?.nodeType===1?node:node?.parentElement)?.closest('.mes');
    const mes=selected?.getAttribute('is_user')!=='true'?selected:null;
    let card=ctx?.characters?.[ctx.characterId];
    if(ctx?.groupId){
      const message=ctx.chat?.[Number(mes?.getAttribute('mesid'))];
      card=ctx.characters?.find(c=>c.avatar===message?.original_avatar);
      if(!card&&draft.social.authorKey)card=ctx.characters?.find(c=>c.avatar===draft.social.authorKey);
      if(!card){const latest=ctx.chat?.findLast(m=>!m.is_user&&!m.is_system&&m.original_avatar);card=ctx.characters?.find(c=>c.avatar===latest?.original_avatar)}
    }
    const fallback=mes||doc.querySelector('#chat .mes[is_user="false"]:last-child');
    const name=card?.name||fallback?.querySelector('.name_text')?.textContent.trim();
    const avatar=card?.avatar&&card.avatar!=='none'?card.avatar:null;
    const src=avatar?'/characters/'+encodeURIComponent(avatar):fallback?.querySelector('.avatar img')?.src;
    const key=avatar||src||name||'',target=draft.social;
    if(taobaoCharacter!==(name||'')){taobaoCharacter=name||'';if(ui&&draft.style==='ao3'){syncAo3();schedulePreview()}if(ui&&draft.style==='taobao'){syncTaobao();schedulePreview()}}
    if(!key)return Promise.resolve();
    let altered=false;
    if(name&&!target.nameManual&&target.name!==name){target.name=name;altered=true}
    if(!target.avatarManual&&target.authorKey!==key){target.authorKey=key;target.avatar=null;altered=true}
    if(altered){syncSocial();changed()}
    if(target.avatarManual||target.avatar||!src)return Promise.resolve();
    const pending=authorRequests.get(target);if(pending?.key===key)return pending.promise;
    const promise=(async()=>{
      const urls=[src];if(avatar&&ctx?.getThumbnailUrl)urls.push(ctx.getThumbnailUrl('avatar',avatar));
      for(const url of urls){
        let p;
        try{
          const request=new host.AbortController(),stop=()=>request.abort(),timer=host.setTimeout(stop,5000);
          abort.signal.addEventListener('abort',stop,{once:true});
          try{const r=await host.fetch(url,{signal:request.signal});if(!r.ok)throw Error('头像读取失败');p={id:uid(),blob:await r.blob()}}
          finally{host.clearTimeout(timer);abort.signal.removeEventListener('abort',stop)}
          await getPhoto(p);
          if(!dead&&draft.social===target&&!target.avatarManual&&target.authorKey===key){target.avatar=p;syncSocial();changed()}
          else photos.delete(p.id);
          return;
        }catch{if(p)photos.delete(p.id);if(dead)return}
      }
    })();
    authorRequests.set(target,{key,promise});promise.finally(()=>{if(authorRequests.get(target)?.promise===promise)authorRequests.delete(target)});return promise;
  }
  function socialPager(s){
    const total=Math.max(1,Math.min(9,Math.round(Number(s.pagerTotal)||6)));
    return {enabled:s.pagerOn!==false,total,current:Math.max(1,Math.min(total,Math.round(Number(s.pagerCurrent)||3)))};
  }
  function socialCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:2.5},1)}
  function editorCrop(im,c){if(draft.style==="paperNote")return noteCrop(im,c);if(draft.style==="qqmusic")return musicCrop(im,c);if(draft.style==='gmail')return gmailCrop(im,c);if(draft.style==="jinjiang")return jinjiangCrop(im,c);if(draft.style==="literary")return literaryCrop(im,c,literarySlot());if(draft.style==="applebook")return appleCrop(im,c,appleSlot());if(draft.style==="tumblr")return tumblrCrop(im,c);if(draft.style==="douban")return doubanCrop(im,c,draft.douban.layout);if(draft.style==="dianping")return reviewCrop(im,c,draft.dianping.layout);if(draft.style==='zhihu')return zhihuCrop(im,c,draft.zhihu.layout);if(draft.style==='nature')return natureCrop(im,c);if(draft.style==='video')return videoCrop(im,c);if(draft.style==='taobao')return taobaoCrop(im,c);return draft.style==='social'?socialCrop(im,c):isGridPost()?momentsCrop(im,c):cropBox(im,c,draft.photoGrid)}
  async function drawSocialCrop(){
    if(!ui)return;const p=draft.social.photo;
    el('socialCropTools').hidden=draft.style!=='social'||!p;if(draft.style!=='social'||!p)return;
    try{
      const im=await getPhoto(p);if(dead||draft.social.photo!==p||draft.style!=='social')return;
      const cv=el('socialCropCanvas'),b=socialCrop(im,p.crop);cv.width=720;cv.height=288;
      cv.getContext('2d').drawImage(im,b.x,b.y,b.w,b.h,0,0,720,288);
      el('socialZoom').value=p.crop.zoom;bindSocialDrag(cv,im,p,{x:0,y:0,w:720,h:288});
    }catch{notice('这张配图无法读取。')}
  }
  function bindSocialDrag(canvas,im,photo,frame){
    let target=canvas;
    if(canvas.parentElement?.classList.contains('page')){
      const page=canvas.parentElement;page.style.position='relative';target=make('div');
      target.className='photoDrag';target.tabIndex=0;target.setAttribute('role','img');target.setAttribute('aria-label','拖动主图取景，方向键可微调');
      target.style.cssText='position:absolute;left:0;width:100%;cursor:grab;touch-action:none;top:'+frame.y/(canvas.height/canvas.width*720)*100+'%;height:'+frame.h/(canvas.height/canvas.width*720)*100+'%;';page.append(target);
    }
    function paint(){
      const b=socialCrop(im,photo.crop),g=canvas.getContext('2d');g.save();const scale=canvas.width/720;g.setTransform(scale,0,0,scale,0,0);
      g.drawImage(im,b.x,b.y,b.w,b.h,frame.x,frame.y,frame.w,frame.h);
      if(frame.pager?.enabled)paintSocial(g,{kind:'badge',y:frame.y,...frame.pager},{family:fontFamily()});
      g.restore();
    }
    let drag;
    target.onpointerdown=e=>{
      if(e.button!==0||draft.style!=='social'||photo!==draft.social.photo)return;
      e.preventDefault();target.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,c:{...photo.crop}};target.style.cursor='grabbing';
    };
    target.onpointermove=e=>{
      if(!drag)return;const b=socialCrop(im,drag.c),r=target.getBoundingClientRect(),c=photo.crop;
      if(im.naturalWidth-b.w>.01)c.x=clamp(drag.c.x-(e.clientX-drag.x)*b.w/r.width/(im.naturalWidth-b.w),0,1);
      if(im.naturalHeight-b.h>.01)c.y=clamp(drag.c.y-(e.clientY-drag.y)*b.h/r.height/(im.naturalHeight-b.h),0,1);
      paint();
    };
    const end=()=>{if(!drag)return;drag=null;target.style.cursor='grab';drawSocialCrop();changed()};
    target.onpointerup=end;target.onpointercancel=end;target.onlostpointercapture=end;
    target.onkeydown=e=>{
      const delta={ArrowLeft:['x',-.02],ArrowRight:['x',.02],ArrowUp:['y',-.02],ArrowDown:['y',.02]}[e.key];if(!delta)return;
      e.preventDefault();photo.crop[delta[0]]=clamp(photo.crop[delta[0]]+delta[1],0,1);paint();drawSocialCrop();changed();
    };
  }
  function topics(text){
    const stop=new Set('这个 那个 一个 时候 自己 我们 他们 她们 什么 这样 那样 已经 还是 就是 只是 还有 没有 可以 看见 觉得 起来 出来 下去 进去 一下 一些 这里 那里 怎么 但是 所以 因为 然后 知道 说话'.split(' '));
    const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'word'}):null;
    const words=seg?Array.from(seg.segment(text),s=>s.isWordLike?s.segment:''):text.match(/[\p{L}]{2,6}/gu)||[];
    const counts=new Map();
    for(const word of words){if(word.length<2||word.length>12||stop.has(word)||/^\d+$/.test(word))continue;counts.set(word,(counts.get(word)||0)+1)}
    return [...counts].sort((a,b)=>b[1]-a[1]||b[0].length-a[0].length).slice(0,5).map(v=>v[0]);
  }
  function tagList(s){return s.social.tagsManual?[...new Set(s.social.tags.split(/[\s,#，、]+/).filter(Boolean))]:topics(s.entries.map(e=>e.text).join('\n'))}
  function socialControls(){
    el('socialFields').innerHTML='<label>昵称<input id="socialName" placeholder="酒馆"></label><div class="actions"><button id="avatarUpload">上传头像</button><button id="avatarRemove">移除头像</button><button id="useCharacter">使用角色卡</button><input id="avatarFile" type="file" accept="image/*" hidden></div><label>地点<input id="socialLocation" placeholder="酒馆"></label><label>话题<input id="socialTags" placeholder="自动提取，可直接改写"></label><button id="autoTags">重新提取话题</button><details id="pagerSettings"><summary>图片页码与圆点</summary><label><input id="pagerOn" type="checkbox"> 显示页码装饰</label><div id="pagerInputs" class="pagerInputs"><label>当前页<input id="pagerCurrent" type="number" min="1" max="9" step="1"></label><label>总页数<input id="pagerTotal" type="number" min="1" max="9" step="1"></label></div><small>单张配图的装饰页码，圆点自动同步。</small></details><details open><summary>底部互动数字</summary><button id="randomCounts">随机一组</button><label>点赞<input id="socialLikes" maxlength="8"></label><label>收藏<input id="socialStars" maxlength="8"></label><label>评论<input id="socialComments" maxlength="8"></label></details>';
    for(const k of ['Name','Location','Likes','Stars','Comments'])el('social'+k).oninput=e=>{draft.social[k.toLowerCase()]=e.target.value;if(k==='Name')draft.social.nameManual=true;changed()};
    el('pagerOn').onchange=e=>{draft.social.pagerOn=e.target.checked;syncSocial();changed()};
    for(const id of ['pagerCurrent','pagerTotal']){
      const commit=e=>{const value=Number(e.target.value);draft.social[id]=Number.isFinite(value)?Math.max(1,Math.min(9,Math.round(value))):1;
        if(id==='pagerTotal')draft.social.pagerCurrent=Math.min(draft.social.pagerCurrent,draft.social.pagerTotal);
        else draft.social.pagerCurrent=Math.min(draft.social.pagerCurrent,draft.social.pagerTotal);
        syncSocial();changed()};
      el(id).oninput=e=>{if(e.target.value!==''&&e.target.validity.valid)commit(e)};
      el(id).onchange=commit;
    }
    el('socialTags').oninput=e=>{draft.social.tags=e.target.value;draft.social.tagsManual=true;changed()};
    el('randomCounts').onclick=()=>{Object.assign(draft.social,randomInteractions());syncSocial();changed()};
    el('useCharacter').onclick=()=>{draft.social.nameManual=false;draft.social.avatarManual=false;draft.social.authorKey='';captureAuthor();syncSocial();changed()};
    for(const k of ['Likes','Stars','Comments'])el('social'+k).onblur=()=>{if(!draft.social[k.toLowerCase()].trim()){draft.social[k.toLowerCase()]=randomInteractions()[k.toLowerCase()];syncSocial();changed()}};
    el('socialZoom').oninput=e=>{const p=draft.social.photo;if(!p)return;p.crop.zoom=Number(e.target.value);drawSocialCrop();changed()};
    el('socialCropReset').onclick=()=>{if(draft.social.photo){draft.social.photo.crop=newCrop();drawSocialCrop();changed()}};
    el('autoTags').onclick=()=>{draft.social.tagsManual=false;syncSocial();changed()};
    el('avatarUpload').onclick=()=>el('avatarFile').click();
    el('avatarRemove').onclick=()=>{draft.social.avatarManual=true;draft.social.avatar=null;changed()};
    el('avatarFile').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      const target=draft.social,p={id:uid(),blob:file};
      try{await getPhoto(p);if(!dead&&draft.social===target){target.avatarManual=true;target.avatar=p;changed()}}catch{notice('头像无法读取，请使用 JPG、PNG 或 WebP')}
    };
  }
  function syncPageWidth(){
    el('pageWidthTools').hidden=!hasPaperSurface(draft.style);
    el('pageWidth').value=draft.pageWidth;
    el('pageWidthValue').textContent=draft.pageWidth+'%';
  }
  function syncSocial(){
    if(!ui)return;
    syncPageWidth();
    ensureSocialCounts(draft.social);
    const fixed=draft.style==='social',moment=draft.style==='moments',weibo=draft.style==='weibo',xpost=draft.style==='xpost',post=isPost();
    el('socialFields').hidden=!post;
    ui.querySelector('.shell').classList.toggle('socialMode',post);
    el('paletteControls').hidden=post;el('indentRow').hidden=post;
    el('socialCropTools').hidden=!fixed||!draft.social.photo;
    for(const id of ['sheetMode','sheetLabel','byline','bylineLabel'])el(id).hidden=post;
    if(post){
      for(const id of ['photoChoice','photoGrid','anchor','pageGapTools','photoGapTools'])el(id).hidden=true;
    }else{el('photoGrid').hidden=false;el('anchor').hidden=!activePhoto();el('photoChoice').hidden=!activePhoto();syncGaps()}
    el('pages').hidden=longOnly();el('long').textContent=longOnly()?'导出长图 PNG':'存长图';
    el('downloads').querySelector('summary').textContent=longOnly()?'保存长图 PNG':'逐张保存 PNG';
    el('file').multiple=!fixed;
    el('upload').textContent=fixed&&draft.social.photo?'替换主图':'上传配图';
    if(el('pagerOn')){
      const p=socialPager(draft.social);el('pagerSettings').hidden=!fixed||!draft.social.photo;
      el('pagerOn').checked=p.enabled;el('pagerInputs').hidden=!p.enabled;
      el('pagerCurrent').value=p.current;el('pagerCurrent').max=p.total;el('pagerTotal').value=p.total;
    }
    if(el('socialName')){
      for(const k of ['Name','Location','Likes','Stars','Comments'])el('social'+k).value=draft.social[k.toLowerCase()];
      el('socialTags').value=tagList(draft).map(t=>'#'+t).join(' ');
      for(const id of ['socialLocation','socialTags'])el(id).closest('label').hidden=moment||weibo||xpost;
      el('autoTags').hidden=moment||weibo||xpost;el('socialLikes').closest('details').hidden=moment||weibo||xpost;
      el('title').hidden=moment||xpost;el('title').previousElementSibling.hidden=moment||xpost;
      el('type-title').closest('label').hidden=moment||xpost;
      syncMoments();syncWeibo();syncX();syncTaobao();syncVideo();syncNature();syncZhihu();syncDianping();syncDouban();syncTumblr();syncKindle();syncLiterary();syncJinjiang();syncGmail();syncMusic();syncNote();syncTemplatePanel();syncAo3();syncPrintControls();syncMaterial();
    }
  }
  async function composeSocial(s,continuous){
    const family=fontFamily(s.font),pages=[],colors={paper:['#ffffff',null],body:['#272727',null],title:['#111111',null],em:['#31506a',null],credit:['#979797',null]};
    const font=(size,b=false)=>(b?'600 ':'400 ')+size+'px '+family;
    const body=23*s.typography.body/100,lineH=Math.max(body+6,body*s.typography.line/100),gap=body*s.typography.gap/100;
    const titleSize=31*s.typography.title/100;
    const photo=s.social.photo,im=await getPhoto(photo),avatar=await getPhoto(s.social.avatar);
    const name=s.social.name.trim()||'酒馆',tags=tagList(s);
    await loadedFonts(family,s.title+name+tags.join('')+s.entries.map(e=>e.text).join(''));
    let page,y;
    function start(){page={height:PH,left:36,right:36,ops:[]};pages.push(page);y=pages.length===1?0:44}
    function space(h){if(!continuous&&y+h>PH-35)start()}
    function text(t,x,base,f,color=colors.body){page.ops.push({type:'text',t,x,y:base,font:f,color,align:'left'})}
    start();page.ops.push({type:'social',kind:'header',name,avatar,y:0});y=82;
    if(im){
      const src=socialCrop(im,photo.crop),w=PW,h=PW/2.5,pager=socialPager(s.social);
      page.ops.push({type:'photo',im,src,x:(PW-w)/2,y,w,h,pager});
      if(pager.enabled)page.ops.push({type:'social',kind:'badge',y,...pager});
      y+=h;
      if(pager.enabled){page.ops.push({type:'social',kind:'dots',y,...pager});y+=36}
    }
    y+=im&&socialPager(s.social).enabled?16:32;
    for(const {t} of wrap(s.title.trim(),648,font(titleSize))){space(titleSize*1.4);text(t,36,y+titleSize,font(titleSize),colors.title);y+=titleSize*1.4}
    if(s.title.trim()){
      // Use the same paragraph spacing; remove the title's unused line leading
      // and account for different font descents when the title size changes.
      const descent=f=>{measure.font=f;const m=nameMeasure(measure,'国Ag');return m.fontBoundingBoxDescent??m.actualBoundingBoxDescent??0};
      y+=lineH+gap-body-titleSize*.4+descent(font(titleSize))-descent(font(body));
    }
    let pending='',spans=[],marked=false;
    function flush(){
      if(!pending)return;
      const f=font(body,marked);
      for(const {t,dx,offset:pos} of flowLines(pending,newPara=>{if(newPara)y+=gap;space(lineH);return 648},f,0)){
        measure.font=f;let at=pos,x=36+dx;
        function part(str,color){if(!str)return;text(str,x,y+body,f,color);x+=nameMeasure(measure,str).width}
        for(const span of spans){
          if(span.b<=pos)continue;if(span.a>=pos+t.length)break;
          const a=Math.max(pos,span.a),b=Math.min(pos+t.length,span.b);
          part(pending.slice(at,a),marked?colors.em:colors.body);part(pending.slice(a,b),span.ink);at=b;
        }
        part(pending.slice(at,pos+t.length),marked?colors.em:colors.body);y+=lineH;
      }
      pending='';spans=[];
    }
    s.entries.forEach((e,i)=>{
      const para=i===0||e.join!=='inline'||marked||e.mark;
      if(para){flush();if(i)y+=gap}
      marked=e.mark;const off=pending.length;spans.push(...(e.spans||[]).map(v=>({...v,a:v.a+off,b:v.b+off})));pending+=e.text;
    });flush();y+=25;
    let x=36;measure.font=font(19);
    for(const tag of tags){
      // Long user-entered tags wrap across pills without overflowing the page.
      for(const {t} of wrap(tag,590,font(19))){
        const w=nameMeasure(measure,'# '+t).width+24;
        if(x+w>684){x=36;y+=40}
        const before=page;space(38);if(before!==page)x=36;
        page.ops.push({type:'social',kind:'tag',t:'# '+t,x,y,w});x+=w+12;
      }
    }
    if(tags.length)y+=48;
    const now=new host.Date(),date=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');
    const time=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
    for(const {t} of wrap(date+' '+time+' · '+(s.social.location.trim()||'酒馆'),648,font(18))){space(30);text(t,36,y+20,font(18),colors.credit);y+=30}
    y+=18;space(76);page.ops.push({type:'social',kind:'footer',y,likes:s.social.likes,stars:s.social.stars,comments:s.social.comments});y+=76;
    page.height=Math.max(260,y+8);

    return {pages,style:'social',paper:'#ffffff',ink:colors.body,accent:colors.em,colors,left:36,right:36,family,label:s.title,pageGap:0};
  }
  function paintSocial(g,o,plan){
    const family=plan.family;
    function label(t,x,y,size,color,bold=false){g.font=(bold?'600 ':'400 ')+size+'px '+family;g.fillStyle=color;g.textAlign='left';namePaint(g,t,x,y)}
    function box(x,y,w,h,r,fill,stroke){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
    function path(points,color='#252525',width=2){g.strokeStyle=color;g.lineWidth=width;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
    g.save();g.translate(0,o.y);g.lineCap='round';g.lineJoin='round';
    if(o.kind==='header'){
      path([[44,27],[30,41],[44,55]],'#222',2.5);
      g.save();g.beginPath();g.arc(93,41,24,0,Math.PI*2);g.clip();
      if(o.avatar){const im=o.avatar,d=Math.min(im.naturalWidth,im.naturalHeight);g.drawImage(im,(im.naturalWidth-d)/2,(im.naturalHeight-d)/2,d,d,69,17,48,48)}
      else{g.fillStyle='#dfddd2';g.fillRect(69,17,48,48);label(Array.from(o.name)[0]||'酒',82,49,23,'#666456')}
      g.restore();
      let name=o.name;measure.font='600 23px '+family;while(name.length>1&&nameMeasure(measure,name).width>370)name=name.slice(0,-1);
      if(name!==o.name)name+='…';label(name,135,49,23,'#161616',true);
      box(535,23,98,36,18,null,'#ff2442');
      measure.font='400 22px '+family;label('关注',584-nameMeasure(measure,'关注').width/2,49,22,'#ff2442');
      // Rounded share tray and curved outward arrow, rather than an angular box.
      g.strokeStyle='#252525';g.lineWidth=2.3;g.beginPath();g.moveTo(666,30);g.lineTo(663,30);
      g.quadraticCurveTo(660,30,660,34);g.lineTo(660,50);g.quadraticCurveTo(660,54,664,54);
      g.lineTo(680,54);g.quadraticCurveTo(684,54,684,50);g.lineTo(684,44);g.stroke();
      g.beginPath();g.moveTo(668,44);g.bezierCurveTo(670,35,676,33,684,29);g.stroke();
      path([[676,29],[685,29],[684,38]],'#252525',2.3);
    }else if(o.kind==='badge'){
      const t=o.current+' / '+o.total;measure.font='400 18px '+family;
      const w=Math.max(58,nameMeasure(measure,t).width+22),x=720-18-w;
      box(x,16,w,32,16,'rgba(30,30,28,.57)');
      label(t,x+(w-nameMeasure(measure,t).width)/2,38,18,'#ffffff');
    }else if(o.kind==='dots'){
      const spacing=13,start=360-(o.total-1)*spacing/2;
      for(let i=0;i<o.total;i++){
        g.beginPath();g.arc(start+i*spacing,18,3.4,0,Math.PI*2);g.fillStyle=i+1===o.current?'#ff2442':'#d8d8d8';g.fill();
      }
    }else if(o.kind==='tag'){box(o.x,0,o.w,32,16,'#f4f4f4');label(o.t,o.x+12,23,19,'#344e67')}
    else{
      path([[0,0],[720,0]],'#ececec',.8);
      box(29,16,310,47,25,'#f5f5f5');
      g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle='#8e8e8e';g.lineWidth=1.8;
      path([[48,43],[49,36],[60,25],[65,30],[54,41],[48,43]],'#8e8e8e',1.8);path([[47,49],[63,49]],'#8e8e8e',1.8);
      label('说点什么…',73,47,21,'#969696');
      const items=[[413,o.likes,'heart'],[527,o.stars,'star'],[634,o.comments,'comment']];
      for(const [x,t,kind] of items){
        g.save();g.translate(x,39);g.strokeStyle='#242424';g.lineWidth=2.2;g.beginPath();
        if(kind==='heart'){
          g.moveTo(0,14);g.bezierCurveTo(-3,12,-15,2,-15,-6);g.bezierCurveTo(-15,-16,-5,-19,0,-10);
          g.bezierCurveTo(5,-19,15,-16,15,-6);g.bezierCurveTo(15,2,3,12,0,14);g.closePath();g.fillStyle='#ff2442';g.fill();
        }else if(kind==='star'){
          const points=Array.from({length:10},(_,i)=>{const a=-Math.PI/2+i*Math.PI/5,r=i%2?8:16;return [Math.cos(a)*r,Math.sin(a)*r]});
          for(let i=0;i<10;i++){
            const p=points[i],prev=points[(i+9)%10],next=points[(i+1)%10];
            const a=[p[0]+(prev[0]-p[0])*.16,p[1]+(prev[1]-p[1])*.16],b=[p[0]+(next[0]-p[0])*.16,p[1]+(next[1]-p[1])*.16];
            if(i)g.lineTo(...a);else g.moveTo(...a);g.quadraticCurveTo(...p,...b);
          }g.closePath();g.stroke();
        }else{
          g.moveTo(10,10);g.bezierCurveTo(15,6,17,-1,13,-8);g.bezierCurveTo(8,-17,-5,-18,-12,-10);
          g.bezierCurveTo(-20,0,-13,14,-2,14);g.quadraticCurveTo(2,14,5,12);g.lineTo(12,15);g.quadraticCurveTo(13,15,12,13);g.closePath();g.stroke();
        }
        g.restore();
        const value=String(t||'0');measure.font='20px '+family;
        const size=Math.min(20,(kind==='comment'?45:67)*20/Math.max(1,nameMeasure(measure,value).width));label(value,x+23,46,size,'#252525');
      }
      g.restore();

    }
    g.restore();
  }
    function normalizeMomentComments(m){
    if(Array.isArray(m.commentItems))return m.commentItems.map(c=>({id:typeof c.id==='string'?c.id:uid(),type:c.type==='reply'?'reply':'comment',author:String(c.author||''),replyTo:String(c.replyTo||''),text:String(c.text||'')}));
    return String(m.comments||'').split(/\r?\n/).map(v=>v.trim()).filter(Boolean).map(line=>{
      const colon=line.search(/[:：]/),item={id:uid(),type:'comment',author:'',replyTo:'',text:line};
      if(colon>0&&!/^https?:\/\//i.test(line)){
        const prefix=line.slice(0,colon).trim(),reply=prefix.match(/^(.+?)\s+回复\s+(.+)$/);
        if(reply){item.type='reply';item.author=reply[1].trim();item.replyTo=reply[2].trim()}else item.author=prefix;
        item.text=line.slice(colon+1).trimStart();
      }return item;
    });
  }
  function commentRuns(c){
    const runs=[],author=c.author.trim(),to=c.replyTo.trim();
    if(author)runs.push({text:author,link:true});
    if(author&&c.type==='reply'&&to){runs.push({text:' 回复 ',link:false},{text:to,link:true})}
    if(author)runs.push({text:'：',link:false});
    runs.push({text:c.text.trim(),link:false});return runs;
  }
  function renderMomentComments(){
    const list=el('momentCommentList');if(!list)return;const items=draft.moments.commentItems,signature=JSON.stringify(items);
    if(list.dataset.signature===signature)return;list.dataset.signature=signature;list.replaceChildren();
    el('momentCommentHint').hidden=items.length>0;
    items.forEach((item,index)=>{
      const card=make('fieldset');card.className='moment-comment';card.dataset.id=item.id;card.append(make('legend',(item.type==='reply'?'回复 ':'评论 ')+(index+1)));
      const bar=make('div');bar.className='comment-tools';const type=make('select');type.setAttribute('aria-label','评论 '+(index+1)+' 类型');type.dataset.field='type';
      for(const [v,n] of [['comment','普通评论'],['reply','回复评论']]){const o=make('option',n);o.value=v;type.append(o)}type.value=item.type;
      type.onchange=()=>{item.type=type.value;renderMomentComments();changed()};bar.append(type);
      for(const [delta,symbol,label] of [[-1,'↑','上移'],[1,'↓','下移']]){
        const j=index+delta,b=miniButton(symbol,label+'评论 '+(index+1),()=>{[items[index],items[j]]=[items[j],items[index]];renderMomentComments();changed()});
        b.dataset.action=delta<0?'up':'down';b.disabled=j<0||j>=items.length;bar.append(b);
      }
      const remove=miniButton('删除','删除评论 '+(index+1),()=>{items.splice(index,1);renderMomentComments();changed()});remove.dataset.action='remove';bar.append(remove);card.append(bar);
      for(const [field,name,placeholder] of [['author',item.type==='reply'?'回复人':'评论人','填写名字'],['replyTo','回复谁','填写被回复的名字'],['text','内容','填写这条评论的内容']]){
        const label=make('label',name),input=make(field==='text'?'textarea':'input');input.dataset.field=field;input.value=item[field];input.placeholder=placeholder;input.setAttribute('aria-label','评论 '+(index+1)+' '+name);
        input.oninput=()=>{item[field]=input.value;list.dataset.signature=JSON.stringify(items);changed()};label.append(input);label.hidden=field==='replyTo'&&item.type!=='reply';card.append(label);
      }list.append(card);
    });
  }

  function isPost(style=draft.style){return style==='social'||style==='moments'||style==='weibo'||style==='xpost'||style==='taobao'||style==='video'||style==='nature'||style==='zhihu'||style==='dianping'||style==='douban'||style==='tumblr'||style==='applebook'||style==='kindle'||style==='literary'||style==='paperNote'||style==='qqmusic'||style==='gmail'||style==='jinjiang'||style==='ao3'||style==='custom'}
  function longOnly(style=draft.style){return ['social','weibo','xpost','taobao','video','nature','zhihu','dianping','douban','tumblr','applebook','literary','paperNote','qqmusic','gmail','ao3','custom'].includes(style)}
  function isGridPost(){return ['moments','weibo','xpost','zhihu','dianping','douban'].includes(draft.style)}
  function photoPost(){if(draft.style==="douban")return draft.douban;if(draft.style==="dianping")return draft.dianping;if(draft.style==='zhihu')return draft.zhihu;return draft.style==='xpost'?draft.xpost:draft.style==='weibo'?draft.weibo:draft.moments}
  function momentsCrop(im,c){if(draft.style==='xpost'){const frame=xFrames(draft.xpost.layout,im)[Math.max(0,draft.xpost.images.indexOf(activePhoto()))]||xFrames(draft.xpost.layout,im)[0];return cropBox(im,{...newCrop(),...c,mode:'free',aspect:frame.w/frame.h},1)}return cropBox(im,{...newCrop(),...c,mode:photoPost().layout==='1'?'original':'square'},1)}
  function localTimeValue(date=new host.Date()){
    const pad=n=>String(n).padStart(2,'0');return date.getFullYear()+'-'+pad(date.getMonth()+1)+'-'+pad(date.getDate())+'T'+pad(date.getHours())+':'+pad(date.getMinutes());
  }
  function momentsTime(m){
    const d=m.autoTime?new host.Date():new host.Date(m.time);
    const v=Number.isNaN(d.getTime())?new host.Date():d,pad=n=>String(n).padStart(2,'0');
    return v.getFullYear()+'年'+pad(v.getMonth()+1)+'月'+pad(v.getDate())+'日  '+pad(v.getHours())+':'+pad(v.getMinutes());
  }
  function validateMoments(m){
    if(!m.autoTime&&(!m.time||Number.isNaN(new host.Date(m.time).getTime())))throw Error('请填写有效的自定义时间，或选择使用当前时间。');
    if(m.layout!=='slice9'&&m.images.length&&m.images.length<Number(m.layout))throw Error('当前选择 '+m.layout+' 张排版，还需上传 '+(Number(m.layout)-m.images.length)+' 张，或调整配图张数。');
  }
  function momentsControls(){
    el('momentsFields').innerHTML='<label>配图排版<select id="momentsLayout"><option value="1">1 张 · 单图</option><option value="2">2 张 · 左右排列</option><option value="3">3 张 · 一行三张</option><option value="4">4 张 · 2 × 2</option><option value="6">6 张 · 3 × 2</option><option value="9">9 张 · 3 × 3</option><option value="slice9">一张图裁成九宫格</option></select></label><p class="moment-help" id="momentPhotoStatus"></p><div class="moment-actions"><button id="momentPrevious">配图前移</button><button id="momentNext">配图后移</button><button id="momentReplace">替换所选图</button><input id="momentReplaceFile" type="file" accept="image/*" hidden></div><label><input id="momentAutoTime" type="checkbox"> 使用当前时间</label><label id="momentTimeRow">自定义时间<input id="momentTime" type="datetime-local"></label><details id="momentDiscussion"><summary>点赞与评论</summary><label>点赞名单<textarea id="momentLikes" placeholder="沈亦乔、林岚、周牧"></textarea></label><div class="moment-actions"><button id="addMomentComment">添加评论</button><button id="addMomentReply">添加回复</button></div><div id="momentCommentList"></div><p class="moment-help" id="momentCommentHint">填写名字和内容即可，冒号和回复格式会自动生成。</p></details>';
    el('momentsLayout').onchange=e=>{photoPost().layout=e.target.value;activeId=null;photoUI();changed()};
    el('momentAutoTime').onchange=e=>{photoPost().autoTime=e.target.checked;if(!photoPost().time)photoPost().time=localTimeValue();syncMoments();changed()};
    el('momentTime').oninput=e=>{photoPost().time=e.target.value;changed()};
    el('momentLikes').oninput=e=>{draft.moments.likes=e.target.value;changed()};
    for(const [id,type] of [['addMomentComment','comment'],['addMomentReply','reply']])el(id).onclick=()=>{
      draft.moments.commentItems.push({id:uid(),type,author:type==='reply'?draft.social.name:'',replyTo:'',text:''});
      renderMomentComments();changed();el('momentCommentList').lastElementChild.querySelector(type==='reply'?'[data-field=replyTo]':'[data-field=author]').focus();
    };
    for(const [id,d] of [['momentPrevious',-1],['momentNext',1]])el(id).onclick=()=>{
      const arr=photoPost().images,i=arr.findIndex(p=>p.id===activePhoto()?.id),j=i+d;if(i<0||j<0||j>=arr.length)return;
      [arr[i],arr[j]]=[arr[j],arr[i]];photoUI();changed();
    };
    el('momentReplace').onclick=()=>el('momentReplaceFile').click();
    el('momentReplaceFile').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';importMoments(files,activePhoto()?.id)};
  }
  function syncMoments(){
    if(!el('momentsLayout'))return;const m=photoPost(),active=isGridPost();el('momentsFields').hidden=!active;if(!active)return;
    for(const option of el('momentsLayout').options){if(!option.dataset.original)option.dataset.original=option.textContent;option.hidden=draft.style==='xpost'&&!['1','2','3','4'].includes(option.value);option.disabled=option.hidden;option.textContent=draft.style==='xpost'&&option.value==='3'?'3 张 · 一大两小':option.dataset.original}
    el('momentsLayout').value=m.layout;el('momentAutoTime').checked=m.autoTime;el('momentTimeRow').hidden=m.autoTime;el('momentTime').value=m.time;
    el('momentDiscussion').hidden=draft.style!=='moments';el('momentLikes').value=draft.moments.likes;renderMomentComments();
    const split=m.layout==='slice9',p=activePhoto(),i=m.images.findIndex(v=>v===p);
    el('file').multiple=!split;el('upload').textContent=split?(m.source?'替换九宫格原图':'上传九宫格原图'):'添加配图';
    el('photoChoice').hidden=split||m.images.length<2;el('anchor').hidden=true;el('photoGrid').hidden=true;
    for(const id of ['momentPrevious','momentNext'])el(id).hidden=split;
    el('momentPrevious').disabled=i<=0;el('momentNext').disabled=i<0||i>=m.images.length-1;el('momentReplace').disabled=!p;
    el('momentPhotoStatus').textContent=split?'上传一张图，整体裁成正方形后连续分为九格。可用「裁剪」调整整体取景。':('已上传 '+m.images.length+' 张，当前显示前 '+m.layout+' 张。'+(m.images.length&&m.images.length<Number(m.layout)?'还需 '+(Number(m.layout)-m.images.length)+' 张。':'可选中配图调整顺序或裁剪。'));
  }
  async function importMoments(files,replaceId){
    const target=draft,m=photoPost(),split=m.layout==='slice9',max=draft.style==='xpost'?4:9;
    const limit=split||replaceId?1:max-m.images.length;
    if(limit<=0){notice('最多保存 '+max+' 张配图，可替换或移除现有图片。');return}
    const valid=[];let rejected=0;
    for(const file of files.slice(0,limit)){
      const p={id:uid(),name:file.name,blob:file,crop:newCrop()};
      try{await getPhoto(p);valid.push(p)}catch{photos.delete(p.id);rejected++}
    }
    if(dead||target!==draft)return;
    if(valid.length){
      if(split)m.source=valid[0];
      else if(replaceId){const i=m.images.findIndex(p=>p.id===replaceId);if(i<0)return;m.images[i]=valid[0]}
      else{const wasEmpty=!m.images.length;m.images.push(...valid);if(wasEmpty)m.layout=String([1,2,3,4,6,9].find(n=>n>=m.images.length&&n<=max))}
      activeId=valid[0].id;photoUI();changed();
    }
    if(rejected)notice(rejected+' 张配图无法读取，请使用 JPG、PNG 或 WebP。');
    else if(files.length>limit)notice('本次已导入 '+valid.length+' 张；当前模板最多保存 '+max+' 张配图。');
  }
  async function composeMoments(s,continuous){
    const m=s.moments,family=fontFamily(s.font),font=(size,b=false)=>(b?'600 ':'400 ')+size+'px '+family;
    const colors={paper:['#ffffff',null],body:['#242424',null],title:['#526b90',null],em:['#526b90',null],credit:['#999999',null]};
    const left=114,right=54,width=PW-left-right,body=19*s.typography.body/100,lineH=Math.max(body+6,body*s.typography.line/100),gap=body*s.typography.gap/100;
    const name=s.social.name.trim()||'酒馆',avatar=await getPhoto(s.social.avatar),pages=[];
    const entries=s.entries;await loadedFonts(family,name+m.likes+m.commentItems.map(c=>commentRuns(c).map(r=>r.text).join('')).join('')+entries.map(e=>e.text).join(''));
    let page,y;
    function start(){page={height:PH,left,right,ops:[{type:'moments',kind:'nav',y:0}]};pages.push(page);y=72}
    function space(h){if(!continuous&&y+h>PH-30)start()}
    function text(t,x,y,font,color=colors.body){page.ops.push({type:'text',t,x,y,font,color,align:'left'})}
    start();page.ops.push({type:'moments',kind:'avatar',im:avatar,name,x:36,y:72,w:60,h:60});
    for(const {t} of wrap(name,width,font(21,true))){space(29);text(t,left,y+21,font(21,true),colors.title);y+=29}y+=8;
    let pending='',spans=[],marked=false;
    function flush(){
      if(!pending)return;const f=font(body,marked);
      for(const {t,offset:pos} of flowLines(pending,newPara=>{if(newPara)y+=gap;space(lineH);return width},f)){
        let cursor=left,at=pos;measure.font=f;
        function part(str,color){if(!str)return;text(str,cursor,y+body,f,color);cursor+=nameMeasure(measure,str).width}
        for(const span of spans){if(span.b<=pos)continue;if(span.a>=pos+t.length)break;const a=Math.max(pos,span.a),b=Math.min(pos+t.length,span.b);part(pending.slice(at,a),marked?colors.em:colors.body);part(pending.slice(a,b),span.ink);at=b}
        part(pending.slice(at,pos+t.length),marked?colors.em:colors.body);y+=lineH;
      }pending='';spans=[];
    }
    entries.forEach((e,i)=>{const para=i===0||e.join!=='inline'||marked||e.mark;if(para){flush();if(i)y+=gap}marked=e.mark;const off=pending.length;spans.push(...(e.spans||[]).map(v=>({...v,a:v.a+off,b:v.b+off})));pending+=e.text});flush();
    const split=m.layout==='slice9',pictures=split?(m.source?[m.source]:[]):m.images.slice(0,Number(m.layout));
    if(pictures.length){
      y+=20;const ims=await Promise.all(pictures.map(getPhoto)),gutter=6,cell=172;
      if(!split&&m.layout==='1'){
        const im=ims[0],src=cropBox(im,{...newCrop(),...pictures[0].crop,mode:'original'},1),scale=Math.min(360/src.w,400/src.h),w=src.w*scale,h=src.h*scale;
        space(h);page.ops.push({type:'photo',im,src,x:left,y,w,h});y+=h;
      }else{
        const cols=split?3:['2','4'].includes(m.layout)?2:3,count=split?9:pictures.length,rows=Math.ceil(count/cols),height=rows*cell+(rows-1)*gutter;
        space(height);
        const crop=split?cropBox(ims[0],{...newCrop(),...pictures[0].crop,mode:'square'},1):null;
        for(let i=0;i<count;i++){
          const col=i%cols,row=Math.floor(i/cols),im=split?ims[0]:ims[i];
          const src=split?{x:crop.x+col*crop.w/3,y:crop.y+row*crop.h/3,w:crop.w/3,h:crop.h/3}:cropBox(im,{...newCrop(),...pictures[i].crop,mode:'square'},1);
          page.ops.push({type:'photo',im,src,x:left+col*(cell+gutter),y:y+row*(cell+gutter),w:cell,h:cell});
        }y+=height;
      }
    }
    y+=20;const stamp=momentsTime(m),timeFont=font(16);
    for(const {t} of wrap(stamp,width-60,timeFont)){space(30);text(t,left,y+18,timeFont,colors.credit);y+=30}
    page.ops.push({type:'moments',kind:'more',x:left+width-44,y:y-30});y+=15;
    const panelRows=[],panelSize=18,step=29,f=font(panelSize);
    const likes=[...new Set(m.likes.split(/[,，、\n]+/).map(v=>v.trim()).filter(Boolean))].join('、');
    const comments=m.commentItems.filter(c=>c.text.trim());
    if(likes){const lines=wrap(likes,width-55,f);lines.forEach(({t},i)=>panelRows.push({t,likes:true,heart:i===0,separator:i===lines.length-1&&comments.length>0}))}
    for(const comment of comments){
      const runs=commentRuns(comment),full=runs.map(r=>r.text).join('');let offset=0;
      const ranges=runs.map(r=>{const v={...r,a:offset,b:offset+r.text.length};offset=v.b;return v});
      for(const {t,offset:pos} of wrap(full,width-26,f)){
        const segments=ranges.filter(r=>r.b>pos&&r.a<pos+t.length).map(r=>({text:full.slice(Math.max(pos,r.a),Math.min(pos+t.length,r.b)),link:r.link}));
        panelRows.push({t,segments});
      }
    }
    for(let i=0;i<panelRows.length;){
      space(step+32);const group=[];let h=20;
      while(i+group.length<panelRows.length){const row=panelRows[i+group.length],cost=step+(row.separator?12:0);if(group.length&&!continuous&&y+h+cost>PH-30)break;group.push(row);h+=cost}
      page.ops.push({type:'moments',kind:'panel',x:left,y,w:width,h});
      let rowY=y+10;for(const row of group){
        const base=rowY+panelSize,x=left+(row.likes?46:13);
        if(row.heart)page.ops.push({type:'moments',kind:'heart',x:left+23,y:base-7});
        if(row.likes)text(row.t,x,base,f,colors.title);
        else{measure.font=f;let cursor=x;for(const segment of row.segments){text(segment.text,cursor,base,f,segment.link?colors.title:colors.body);cursor+=nameMeasure(measure,segment.text).width}}
        if(row.separator)page.ops.push({type:'line',x:left,y:base+10,x2:left+width,y2:base+10,color:'#e7e7e7',weight:.7});
        rowY+=step+(row.separator?12:0);
      }y+=h;i+=group.length;
    }
    page.height=Math.max(200,Math.ceil(y+28));if(continuous&&y>16000)throw Error('正文较长，请使用逐张导出保存全文');
    return {pages,style:'moments',paper:'#ffffff',ink:colors.body,accent:colors.em,colors,left,right,family,label:'朋友圈',pageGap:0};
  }
  function paintMoments(g,o,plan){
    g.save();g.translate(o.x||0,o.y||0);g.lineCap='round';g.lineJoin='round';
    const path=(points,color='#222',width=1.7)=>{g.beginPath();g.strokeStyle=color;g.lineWidth=width;points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
    const box=(x,y,w,h,r,fill)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()};
    if(o.kind==='nav'){
      g.fillStyle='#f0f0f0';g.fillRect(0,0,720,46);path([[28,14],[19,23],[28,32]],'#171717',1.5);
      g.font='400 24px '+plan.family;g.textAlign='center';g.fillStyle='#111';namePaint(g,'朋友圈',360,32);
      path([[679,17],[684,17],[687,13],[695,13],[698,17],[703,17],[703,33],[679,33],[679,17]],'#171717',1.5);
      g.beginPath();g.arc(691,25,5,0,Math.PI*2);g.stroke();
    }else if(o.kind==='avatar'){
      g.beginPath();g.roundRect(0,0,60,60,5);g.clip();
      if(o.im){const size=Math.min(o.im.naturalWidth,o.im.naturalHeight);g.drawImage(o.im,(o.im.naturalWidth-size)/2,(o.im.naturalHeight-size)/2,size,size,0,0,60,60)}
      else{g.fillStyle='#e5e4df';g.fillRect(0,0,60,60);g.font='24px '+plan.family;g.textAlign='center';g.fillStyle='#677060';namePaint(g,Array.from(o.name)[0],30,39)}
    }else if(o.kind==='more'){
      box(0,0,44,25,5,'#f5f5f6');g.fillStyle='#526b90';for(const x of [16,28]){g.beginPath();g.arc(x,12.5,2.4,0,Math.PI*2);g.fill()}
    }else if(o.kind==='panel')box(0,0,o.w,o.h,6,'#f5f5f6');
    else if(o.kind==='heart'){
      g.strokeStyle='#526b90';g.lineWidth=1.7;g.beginPath();g.moveTo(0,8);g.bezierCurveTo(-18,-3,-7,-15,0,-6);g.bezierCurveTo(7,-15,18,-3,0,8);g.stroke();
    }
    g.restore();
  }
    // Font Awesome Free 6.7.2, Fonticons Inc.; CC BY 4.0. Adapted with layered colors.
  // https://fontawesome.com/license/free ; https://github.com/FortAwesome/Font-Awesome
  const weiboLogoSVG="<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"512\" height=\"512\" viewBox=\"0 0 512 512\"><!--! Font Awesome Free 6.7.2 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free (Icons: CC BY 4.0, Fonts: SIL OFL 1.1, Code: MIT License) Copyright 2024 Fonticons, Inc. --><path fill=\"#f28c00\" d=\"M407 177.6c7.6-24-13.4-46.8-37.4-41.7-22 4.8-28.8-28.1-7.1-32.8 50.1-10.9 92.3 37.1 76.5 84.8-6.8 21.2-38.8 10.8-32-10.3zM347.9 35.1c-25.9 5.6-16.8 43.7 8.3 38.3 72.3-15.2 134.8 52.8 111.7 124-7.4 24.2 29.1 37 37.4 12 31.9-99.8-55.1-195.9-157.4-174.3z\"/><path fill=\"#e72429\" d=\"M214.8 446.7C108.5 446.7 0 395.3 0 310.4c0-44.3 28-95.4 76.3-143.7C176 67 279.5 65.8 249.9 161c-4 13.1 12.3 5.7 12.3 6 79.5-33.6 140.5-16.8 114 51.4-3.7 9.4 1.1 10.9 8.3 13.1 135.7 42.3 34.8 215.2-169.7 215.2zm143.7-146.3c-5.4-55.7-78.5-94-163.4-85.7-84.8 8.6-148.8 60.3-143.4 116s78.5 94 163.4 85.7c84.8-8.6 148.8-60.3 143.4-116z\"/><path fill=\"#141414\" d=\"M269.4 346.1c-17.1 38.8-66.8 60-109.1 46.3-40.8-13.1-58-53.4-40.3-89.7 17.7-35.4 63.1-55.4 103.4-45.1 42 10.8 63.1 50.2 46 88.5zm-86.3-30c-12.9-5.4-30 .3-38 12.9-8.3 12.9-4.3 28 8.6 34 13.1 6 30.8.3 39.1-12.9 8-13.1 3.7-28.3-9.7-34zm32.6-13.4c-5.1-1.7-11.4.6-14.3 5.4-2.9 5.1-1.4 10.6 3.7 12.9 5.1 2 11.7-.3 14.6-5.4 2.8-5.2 1.1-10.9-4-12.9z\"/></svg>";
  function randomWeiboCounts(){const r=randomInteractions();return {likes:r.likes,reposts:r.stars,comments:r.comments}}
  let weiboLogoPromise;
  function getWeiboLogo(){
    if(!weiboLogoPromise){const im=new host.Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(weiboLogoSVG);weiboLogoPromise=im.decode().then(()=>im)}return weiboLogoPromise;
  }
  function weiboControls(){
    el('weiboFields').innerHTML='<label>来源<input id="weiboDevice" placeholder="iPhone"></label><label>地点<input id="weiboLocation" placeholder="可留空"></label><label><input id="weiboStatusBar" type="checkbox"> 显示手机状态栏</label><label><input id="weiboVerified" type="checkbox"> 显示认证标记</label><details><summary>转发、评论与点赞</summary><button id="weiboRandom">随机一组</button><label>转发<input id="weiboReposts" maxlength="8"></label><label>评论<input id="weiboComments" maxlength="8"></label><label>点赞<input id="weiboLikes" maxlength="8"></label></details>';
    for(const [id,k] of [['weiboDevice','device'],['weiboLocation','location'],['weiboReposts','reposts'],['weiboComments','comments'],['weiboLikes','likes']])el(id).oninput=e=>{draft.weibo[k]=e.target.value;changed()};
    for(const [id,k] of [['weiboStatusBar','statusBar'],['weiboVerified','verified']])el(id).onchange=e=>{draft.weibo[k]=e.target.checked;changed()};
    el('weiboRandom').onclick=()=>{Object.assign(draft.weibo,randomWeiboCounts());syncWeibo();changed()};
    for(const k of ['Likes','Reposts','Comments'])el('weibo'+k).onblur=()=>{if(!draft.weibo[k.toLowerCase()].trim()){draft.weibo[k.toLowerCase()]=randomWeiboCounts()[k.toLowerCase()];syncWeibo();changed()}};
  }
  function syncWeibo(){
    if(!el('weiboDevice'))return;const b=draft.weibo;el('weiboFields').hidden=draft.style!=='weibo';
    for(const [id,k] of [['weiboDevice','device'],['weiboLocation','location'],['weiboReposts','reposts'],['weiboComments','comments'],['weiboLikes','likes']])el(id).value=b[k];
    el('weiboStatusBar').checked=b.statusBar;el('weiboVerified').checked=b.verified;
  }
  function weiboTime(b,now){
    let d=b.autoTime?now:new host.Date(b.time);if(Number.isNaN(d.getTime()))d=now;
    const day=v=>[v.getFullYear(),v.getMonth(),v.getDate()].join('/'),yesterday=new host.Date(now);yesterday.setDate(yesterday.getDate()-1);
    const date=day(d)===day(now)?'今天':day(d)===day(yesterday)?'昨天':localTimeValue(d).slice(0,10);
    return date+' '+localTimeValue(d).slice(11);
  }
  async function composeWeibo(s,continuous){
    const b=s.weibo,family=fontFamily(s.font),font=(size,strong=false)=>(strong?'600 ':'400 ')+size+'px '+family;
    const colors={paper:['#ffffff',null],body:['#242424',null],title:['#171717',null],em:['#dd6018',null],credit:['#888888',null]};
    const left=48,right=48,width=624,body=20*s.typography.body/100,lineH=Math.max(body+6,body*s.typography.line/100),gap=body*s.typography.gap/100,titleSize=27*s.typography.title/100;
    const now=new host.Date(),stamp=weiboTime(b,now),source=b.device.trim()?'来自 '+b.device.trim():'',name=s.social.name.trim()||'酒馆';
    const avatar=await getPhoto(s.social.avatar),logo=await getWeiboLogo(),pages=[];
    await loadedFonts(family,s.title+name+stamp+source+s.entries.map(e=>e.text).join(''));
    let page,y;
    function start(){page={height:PH,left,right,ops:[]};pages.push(page);y=44}
    function space(h){if(!continuous&&y+h>PH-30)start()}
    function text(t,x,base,f,color=colors.body){page.ops.push({type:'text',t,x,y:base,font:f,color,align:'left'})}
    start();const navH=b.statusBar?154:116;
    page.ops.push({type:'weibo',kind:'nav',y:0,logo,status:b.statusBar,clock:localTimeValue(now).slice(11)});
    page.ops.push({type:'weibo',kind:'author',y:navH+20,avatar,name,meta:[stamp,source].filter(Boolean).join('  '),verified:b.verified});
    y=navH+113;
    for(const {t} of wrap(s.title.trim(),width,font(titleSize))){space(titleSize*1.4);text(t,left,y+titleSize,font(titleSize),colors.title);y+=titleSize*1.4}
    if(s.title.trim()){
      const descent=f=>{measure.font=f;const m=nameMeasure(measure,'国Ag');return m.fontBoundingBoxDescent??m.actualBoundingBoxDescent??0};
      y+=lineH+gap-body-titleSize*.4+descent(font(titleSize))-descent(font(body));
    }
    let pending='',spans=[],marked=false;
    function flush(){
      if(!pending)return;const f=font(body,marked);
      for(const {t,offset:pos} of flowLines(pending,newPara=>{if(newPara)y+=gap;space(lineH);return width},f)){
        let x=left,at=pos;measure.font=f;
        function part(str,color){if(!str)return;text(str,x,y+body,f,color);x+=nameMeasure(measure,str).width}
        for(const span of spans){if(span.b<=pos)continue;if(span.a>=pos+t.length)break;const a=Math.max(pos,span.a),end=Math.min(pos+t.length,span.b);part(pending.slice(at,a),marked?colors.em:colors.body);part(pending.slice(a,end),span.ink);at=end}
        part(pending.slice(at,pos+t.length),marked?colors.em:colors.body);y+=lineH;
      }pending='';spans=[];
    }
    s.entries.forEach((e,i)=>{if(i===0||e.join!=='inline'||marked||e.mark){flush();if(i)y+=gap}marked=e.mark;const off=pending.length;spans.push(...(e.spans||[]).map(v=>({...v,a:v.a+off,b:v.b+off})));pending+=e.text});flush();
    const split=b.layout==='slice9',pics=split?(b.source?[b.source]:[]):b.images.slice(0,Number(b.layout));
    if(pics.length){
      y+=20;const ims=await Promise.all(pics.map(getPhoto)),cell=204,gutter=6;
      if(!split&&b.layout==='1'){
        const im=ims[0],src=cropBox(im,{...newCrop(),...pics[0].crop,mode:'original'},1),scale=Math.min(width/src.w,430/src.h),w=src.w*scale,h=src.h*scale;
        space(h);page.ops.push({type:'photo',im,src,x:left,y,w,h});y+=h;
      }else{
        const cols=split?3:['2','4'].includes(b.layout)?2:3,count=split?9:pics.length,rows=Math.ceil(count/cols),h=rows*cell+(rows-1)*gutter;
        space(h);const whole=split?cropBox(ims[0],{...newCrop(),...pics[0].crop,mode:'square'},1):null;
        for(let i=0;i<count;i++){
          const col=i%cols,row=Math.floor(i/cols),im=split?ims[0]:ims[i],src=split?{x:whole.x+col*whole.w/3,y:whole.y+row*whole.h/3,w:whole.w/3,h:whole.h/3}:cropBox(im,{...newCrop(),...pics[i].crop,mode:'square'},1);
          page.ops.push({type:'photo',im,src,x:left+col*(cell+gutter),y:y+row*(cell+gutter),w:cell,h:cell});
        }y+=h;
      }
    }
    y+=20;const location=b.location.trim(),meta=[location,stamp,source].filter(Boolean).join(' · '),offset=location?28:0;
    const metaLines=wrap(meta,width-offset,font(16));
    for(const [i,{t}] of metaLines.entries()){space(28);if(location&&i===0)page.ops.push({type:'weibo',kind:'pin',x:left+9,y:y+9});text(t,left+offset,y+18,font(16),colors.credit);y+=28}
    y+=16;space(60);page.ops.push({type:'weibo',kind:'footer',y,likes:b.likes,reposts:b.reposts,comments:b.comments});y+=60;
    page.height=Math.max(260,Math.ceil(y+8));
    return {pages,style:'weibo',paper:'#ffffff',ink:colors.body,accent:colors.em,colors,left,right,family,label:s.title,pageGap:0};
  }
  function paintWeibo(g,o,plan){
    g.save();g.translate(o.x||0,o.y||0);g.lineCap='round';g.lineJoin='round';const family=plan.family;
    function label(t,x,y,size,color='#222',bold=false){g.font=(bold?'600 ':'400 ')+size+'px '+family;g.fillStyle=color;g.textAlign='left';namePaint(g,t,x,y)}
    function path(points,color='#222',width=1.8){g.beginPath();g.lineWidth=width;g.strokeStyle=color;points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
    function box(x,y,w,h,r,fill,stroke){g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
    function circle(x,y,r,fill,stroke,width=1.8){g.beginPath();g.arc(x,y,r,0,Math.PI*2);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}}
    function fit(t,max,font){measure.font=font;const chars=Array.from(t);while(chars.length&&nameMeasure(measure,chars.join('')+'…').width>max)chars.pop();return nameMeasure(measure,t).width<=max?t:chars.join('')+'…'}
    if(o.kind==='nav'){
      if(o.status){
        label(o.clock,30,28,19,'#111',true);
        for(let i=0;i<4;i++)box(602+i*6,28-(7+i*3),4,7+i*3,1,'#111');
        label('5G',632,28,17,'#111');box(665,14,29,15,3,null,'#555');box(668,17,23,9,1,'#111');box(696,19,2,5,1,'#555');
      }
      const top=o.status?38:0;path([[37,top+19],[27,top+29],[37,top+39]],'#151515',2.2);
      measure.font='600 26px '+family;const titleW=nameMeasure(measure,'微博').width,total=40+6+titleW,x=(720-total)/2;
      g.drawImage(o.logo,x,top+8,40,40);label('微博',x+46,top+38,26,'#111',true);
      circle(622,top+27,10,null,'#111',2);path([[629,top+35],[637,top+43]],'#111',2);
      box(669,top+17,24,20,2,null,'#111');path([[669,top+18],[681,top+27],[693,top+18]],'#111',1.8);
      path([[0,top+58],[720,top+58]],'#ededed',.8);
      for(const [t,c,active] of [['关注',220,false],['推荐',360,true],['热门',500,false]]){measure.font='400 22px '+family;label(t,c-nameMeasure(measure,t).width/2,top+96,22,active?'#111':'#777')}
      box(343,top+112,34,3,1.5,'#ed2428');path([[0,top+116],[720,top+116]],'#ededed',.8);
    }else if(o.kind==='author'){
      g.save();g.beginPath();g.arc(58,32,32,0,Math.PI*2);g.clip();
      if(o.avatar){const im=o.avatar,size=Math.min(im.naturalWidth,im.naturalHeight);g.drawImage(im,(im.naturalWidth-size)/2,(im.naturalHeight-size)/2,size,size,26,0,64,64)}
      else{g.fillStyle='#e8e5dc';g.fillRect(26,0,64,64);label(Array.from(o.name)[0],45,43,25,'#777')};g.restore();
      if(o.verified){circle(82,55,10,'#ffbc09','#fff',1.5);path([[78,51],[82,59],[86,51]],'#fff',1.8)}
      label(fit(o.name,435,'400 23px '+family),112,27,23,'#161616');label(fit(o.meta,435,'400 17px '+family),112,55,17,'#888');
      box(568,8,93,38,19,null,'#ff7718');label('＋关注',583,34,20,'#ff7718');path([[680,23],[687,30],[694,23]],'#b8b8b8',1.8);
    }else if(o.kind==='pin'){
      g.beginPath();g.moveTo(0,13);g.bezierCurveTo(-16,-3,-4,-12,3,-9);g.bezierCurveTo(14,-5,9,3,0,13);g.strokeStyle='#888';g.lineWidth=1.6;g.stroke();circle(0,-1,3,null,'#888',1.4);
    }else{
      path([[0,0],[720,0]],'#ededed',.8);
      for(const x of [240,480])path([[x,17],[x,43]],'#e5e5e5',.8);
      for(const [center,value,kind] of [[120,o.reposts,'repost'],[360,o.comments,'comment'],[600,o.likes,'like']]){
        const count=String(value??'').trim()||'0';measure.font='400 21px '+family;
        const size=Math.min(21,125*21/Math.max(1,nameMeasure(measure,count).width));measure.font='400 '+size+'px '+family;
        const start=center-(24+11+nameMeasure(measure,count).width)/2;
        g.save();g.translate(start,18);
        if(kind==='repost'){
          // Open rounded frame with a separate diagonal outward arrow.
          g.beginPath();g.moveTo(10,2);g.lineTo(3,2);g.quadraticCurveTo(1,2,1,4);g.lineTo(1,20);g.quadraticCurveTo(1,22,3,22);
          g.lineTo(19,22);g.quadraticCurveTo(21,22,21,20);g.lineTo(21,12);g.strokeStyle='#808080';g.lineWidth=1.7;g.stroke();
          path([[8,14],[22,0]],'#808080',1.7);path([[14,0],[22,0],[22,8]],'#808080',1.7);
        }else if(kind==='comment'){
          g.beginPath();g.moveTo(3,1);g.lineTo(21,1);g.quadraticCurveTo(23,1,23,3);g.lineTo(23,18);g.quadraticCurveTo(23,20,21,20);
          g.lineTo(14,20);g.lineTo(10,24);g.lineTo(6,20);g.lineTo(3,20);g.quadraticCurveTo(1,20,1,18);g.lineTo(1,3);g.quadraticCurveTo(1,1,3,1);
          g.strokeStyle='#808080';g.lineWidth=1.7;g.stroke();
          for(const x of [6,11,16])path([[x,10],[x+2,10]],'#808080',1.5);
        }else{
          g.beginPath();g.moveTo(4,8);g.lineTo(9,2);g.quadraticCurveTo(10,-3,13,-1);g.quadraticCurveTo(16,1,13,8);g.lineTo(22,8);g.quadraticCurveTo(25,8,24,12);g.lineTo(22,22);g.quadraticCurveTo(21,25,18,25);g.lineTo(4,23);g.closePath();g.fillStyle='#ff6658';g.fill();g.strokeStyle='#ef332c';g.lineWidth=1.5;g.stroke();box(0,8,4,16,1,'#ff6658','#ef332c');
        }
        g.restore();label(count,start+35,39,size,'#808080');
      }

    }
    g.restore();
  }
  function freshNature(){
    return {authors:'',affiliations:'',date:'',doi:'',caption:'',references:'',photo:null};
  }
  const natureSections=['Abstract','Introduction','Results','Discussion','Methods'];
  const natureFields=[
    ['authors','作者','留空使用当前角色名'],
    ['affiliations','作者单位','可用 ¹、² 对应作者，每行一个单位'],
    ['date','发表日期',''],
    ['doi','DOI','选填，可输入编号或完整链接'],
    ['caption','Fig. 1 图注','上传插图后显示'],
    ['references','References','每行一条，自动编号']
  ];
  function natureControls(){
    const panel=make('div');panel.id='natureFields';panel.hidden=true;el('videoFields').after(panel);
    for(const [key,label,placeholder] of natureFields){
      const row=make('label',label);row.style.display='block';
      const input=make(['affiliations','references','caption'].includes(key)?'textarea':'input');
      input.id='nature-'+key;input.placeholder=placeholder;
      if(key==='date')input.type='date';
      input.oninput=()=>{draft.nature[key]=input.value;changed()};
      row.append(input);panel.append(row);
    }
  }
  function syncNature(){
    const panel=el('natureFields');if(!panel)return;
    panel.hidden=draft.style!=='nature';if(panel.hidden)return;
    el('title').previousElementSibling.textContent='文章标题';el('title').placeholder='填写文章标题';
    el('socialFields').hidden=true;el('file').multiple=false;el('photoChoice').hidden=true;
    el('upload').textContent=draft.nature.photo?'替换 Fig. 1 插图':'上传 Fig. 1 插图';
    for(const [key] of natureFields)el('nature-'+key).value=draft.nature[key];
  }
  function natureSectionControl(actions,entry,i){
    const label=make('label','章节 '),select=make('select');
    select.setAttribute('aria-label','摘录 '+(i+1)+' 的章节');
    for(const name of natureSections){const option=make('option',name);option.value=name;select.append(option)}
    select.value=entry.natureSection||(i===0?'Abstract':'Introduction');
    select.onchange=()=>{entry.natureSection=select.value;changed()};
    label.append(select);actions.append(label);
  }
  function natureCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'original'},1)}
  async function composeNature(s){
    const n=s.nature,ops=[],left=64,width=592;
    const display='"Times New Roman", Georgia, "Songti SC", "SimSun", serif';
    const sans=journalFonts.modern.stack,bodyFace=fontFamily(s.font);
    const serif=(size,weight=700)=>weight+' '+size+'px '+display;
    const uiFont=(size,weight=400)=>weight+' '+size+'px '+sans;
    const title=s.title.trim()||'Untitled article',author=n.authors.trim()||taobaoCharacter||s.social.name.trim()||'酒馆';
    const bodySize=14*s.typography.body/100,titleSize=28*s.typography.title/100;
    const lineHeight=Math.max(bodySize+2,bodySize*s.typography.line/100*.89);
    const date=n.date?new host.Date(n.date+'T12:00:00'):new host.Date();
    const day=Number.isNaN(date.getTime())?new host.Date():date;
    const stamp=day.toLocaleDateString('en-GB',{year:'numeric',month:'long',day:'numeric'});
    await loadedFonts(bodyFace,s.entries.map(e=>e.text).join('')+n.caption);
    const photo=await getPhoto(n.photo);
    function text(t,x,y,font,color='#141414'){ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align:'left'})}
    function rule(x,y,w,color='#d8d8d8'){ops.push({type:'line',x,y,x2:x+w,y2:y,color,weight:.7})}
    let y=0;
    function lines(value,x,max,font,size,step,color){
      for(const {t} of wrap(value,max,font)){text(t,x,y+size,font,color);y+=step}
    }
    ops.push({type:'nature',kind:'header',y:0});
    y=102;let x=left;
    for(const [label,color] of [['Article','#222'],['Open Access','#a20e11'],['Published: '+stamp,'#222']]){
      const f=uiFont(11.2);text(label,x,y,f,color);measure.font=f;x+=nameMeasure(measure,label).width+9;
      if(!label.startsWith('Published')){ops.push({type:'line',x,y:y-9,x2:x,y2:y+1,color:'#ccc',weight:.7});x+=9}
    }
    const hasHan=value=>/\p{Script=Han}/u.test(value);
    const chineseSerif='"Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif';
    const chineseFace=s.font==='inherit'?chineseSerif:bodyFace;
    const hanTitle=hasHan(title),headingSize=hanTitle?titleSize*.94:titleSize;
    const headingFont=hanTitle?'400 '+headingSize+'px '+chineseFace:serif(titleSize);
    const hanAuthor=hasHan(author),authorSize=hanAuthor?13:12.6;
    const authorFont=uiFont(authorSize,hanAuthor?400:650);
    y+=10;lines(title,left,width,headingFont,headingSize,headingSize*(hanTitle?1.28:1.14));y+=9;
    lines(author,left,width,authorFont,authorSize,hanAuthor?19:17,hanAuthor?'#353535':'#141414');y+=9;
    if(n.affiliations.trim()){lines(n.affiliations.trim(),left,width,uiFont(9.8),9.8,14,'#444');y+=6}
    rule(left,y,width);y+=5;
    const journal='Nature ('+day.getFullYear()+')';text(journal,left,y+12,'italic 11px '+display);
    measure.font='italic 11px '+display;const doiX=left+nameMeasure(measure,journal).width+18;
    const doi=n.doi.trim().replace(/^doi:\s*/i,'');
    if(doi){
      const link=/^https?:\/\//i.test(doi)?doi:'https://doi.org/'+doi;const font=uiFont(10.6);
      for(const {t} of wrap(link,left+width-doiX,font)){text(t,doiX,y+12,font);measure.font=font;rule(doiX,y+13,nameMeasure(measure,t).width,'#555');y+=15}
    }else y+=15;
    y+=5;rule(left,y,width);ops.push({type:'nature',kind:'tools',y});y+=37;
    const groups=Object.fromEntries(natureSections.map(k=>[k,[]]));
    s.entries.forEach((e,i)=>{
      const section=groups[e.natureSection]||groups[i===0?'Abstract':'Introduction'];
      if(!section.length||e.join!=='inline'||e.mark||section.at(-1).mark)section.push({text:'',mark:e.mark,spans:[]});
      const p=section.at(-1),offset=p.text.length;p.text+=e.text;
      for(const span of e.spans||[])p.spans.push({...span,a:span.a+offset,b:span.b+offset});
    });
    function heading(label){
      text(label,left,y+19,serif(20));y+=25;
      if(label==='Abstract'){rule(left,y,width);y+=6}
    }
    for(const key of natureSections){
      const paragraphs=groups[key];
      if(!paragraphs.length&&!(key==='Results'&&photo))continue;
      heading(key);
      for(const [index,p] of paragraphs.entries()){
        const gap=bodySize*s.typography.gap/100;if(index)y+=gap;
        const f=(p.mark?'600 ':'400 ')+bodySize+'px '+bodyFace;
        for(const {t,offset} of flowLines(p.text,newPara=>{if(newPara)y+=gap;return width},f)){
          let cursor=left,at=offset;
          function part(str,color){if(str){text(str,cursor,y+bodySize,f,color);measure.font=f;cursor+=nameMeasure(measure,str).width}}
          for(const span of p.spans){if(span.b<=offset)continue;if(span.a>=offset+t.length)break;const a=Math.max(offset,span.a),b=Math.min(offset+t.length,span.b);part(p.text.slice(at,a));part(p.text.slice(a,b),span.ink);at=b}
          part(p.text.slice(at,offset+t.length));y+=lineHeight;
        }
      }
      if(key==='Results'&&photo){
        const src=natureCrop(photo,n.photo.crop),scale=Math.min(width/src.w,435/src.h),w=src.w*scale,h=src.h*scale;
        y+=7;ops.push({type:'photo',im:photo,src,x:left+(width-w)/2,y,w,h});y+=h+6;
        text('Fig. 1',left,y+11,uiFont(11.2,700));
        if(n.caption.trim())lines(n.caption.trim(),left+35,width-35,uiFont(11),11,15);else y+=15;
      }
      y+=14;
    }
    const refs=n.references.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
    if(refs.length){
      heading('References');
      for(const [i,ref] of refs.entries()){
        text(String(i+1)+'.',left,y+10.8,uiFont(10.8));
        lines(ref.replace(/^(?:\[\d+\]|\d+[.)])\s+/,''),left+23,width-23,uiFont(10.8),10.8,15,'#333');y+=2;
      }
    }
    return {pages:[{height:Math.ceil(y+18),left,right:left,ops}],style:'nature',paper:'#fff',ink:['#141414',null],accent:['#99100e',null],colors:{paper:['#fff',null]},family:bodyFace,left,right:left,label:title,pageGap:0};
  }
  function paintNature(g,o){
    g.save();g.translate(0,o.y);const family=journalFonts.modern.stack;
    function label(t,x,y,size,weight=400,color='#111'){g.font=weight+' '+size+'px '+family;g.fillStyle=color;g.textAlign='left';namePaint(g,t,x,y)}
    function path(d,x,y,scale=1){
      g.save();g.translate(x,y);g.scale(scale,scale);g.lineWidth=1.25;g.lineCap='round';g.lineJoin='round';g.strokeStyle='#111';g.stroke(new host.Path2D(d));g.restore();
    }
    if(o.kind==='header'){
      g.font='bold 44px Georgia, "Times New Roman", serif';g.textAlign='left';g.fillStyle='#080808';namePaint(g,'nature',31,33,108);
      path('M12 7a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0 M11 11l5 5',500,14,.85);
      label('Search',521,26,11,650);label('Log in',580,26,11,650);
      g.beginPath();g.roundRect(628,7,65,28,3);g.fillStyle='#a30c0d';g.fill();label('Subscribe',637,25,10.5,650,'#fff');
      g.fillStyle='#eee';g.fillRect(0,40,720,1);g.fillRect(361,41,1,34);
      for(const [t,x,arrow] of [['Explore content',32,true],['About the journal',143,true],['Publish with us',262,true],['Subscribe',372,false]]){
        label(t,x,62,10.8,650);if(arrow)path('M0 0l2.4 2.5L5 0',x+nameMeasure(g,t).width+5,57);
      }
      g.fillStyle='#960f13';g.fillRect(0,75,720,2.5);
    }else{
      path('M8 0v10m-4-4 4 4 4-4 M1 9v4h14V9',64,11,.8);label('Download PDF',83,21,10.6);
      path('M6 12H4q-3 0-3-3V6q0-3 3-3h3 M11 3h2q3 0 3 3v3q0 3-3 3h-1l-3 4v-4',182,10,.8);label('Cite this article',201,21,10.6);
      path('M4 8l8-5M4 9l8 5 M4 9a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M16 2a2 2 0 1 1-4 0 2 2 0 1 1 4 0 M16 15a2 2 0 1 1-4 0 2 2 0 1 1 4 0',301,10,.8);label('Share',320,21,10.6);
    }
    g.restore();
  }

  function layoutArticleBody(entries,{y,left,width,fontSize,bodyFace,leading,gap,ink,text,columnAt,indent=0,markColor=ink}){
    let paragraph='',spans=[],marked=false,paragraphCount=0;
    function flush(){
      if(!paragraph)return;
      if(paragraphCount++)y+=gap;
      const font=(marked?'600 ':'400 ')+fontSize+'px '+bodyFace;
      let lineLeft=left;
      for(const {t,offset,dx} of flowLines(paragraph,newPara=>{
        if(newPara)y+=gap;
        if(!columnAt)return width;
        const column=columnAt(y);lineLeft=column.left;return column.width;
      },font,indent)){
        let cursor=offset,x=lineLeft+(dx||0);
        function part(str,color){if(!str)return;text(str,x,y+fontSize,font,marked&&color===ink?markColor:color);measure.font=font;x+=nameMeasure(measure,str).width}
        for(const span of spans){
          if(span.b<=offset)continue;if(span.a>=offset+t.length)break;
          const a=Math.max(offset,span.a),end=Math.min(offset+t.length,span.b);
          part(paragraph.slice(cursor,a),ink);part(paragraph.slice(a,end),span.ink);cursor=end;
        }
        part(paragraph.slice(cursor,offset+t.length),ink);y+=leading;
      }
      paragraph='';spans=[];
    }
    for(const entry of entries){
      if(entry.join!=='inline'||entry.mark||marked)flush();
      const off=paragraph.length;marked=entry.mark;paragraph+=entry.text;
      for(const span of entry.spans||[])spans.push({...span,a:off+span.a,b:off+span.b});
    }
    flush();return y;
  }
  async function layoutReviewPhotos(z,y,block,crop,left,gap,aspect){
    const split=z.layout==='slice9',pics=split?(z.source?[z.source]:[]):z.images.slice(0,Number(z.layout));
    if(pics.length){
      const ims=await Promise.all(pics.map(getPhoto));y+=14;
      const cols=split?3:['2','4'].includes(z.layout)?2:Math.min(3,pics.length);
      const w=(PW-2*left-(cols-1)*gap)/cols;
      const whole=crop(ims[0],pics[0].crop,z.layout);
      const single=z.layout==='1',cellW=single?Math.min(w,430*whole.w/whole.h):w;
      const h=single?cellW*whole.h/whole.w:split?w:w/aspect,count=split?9:pics.length;
      for(let i=0;i<count;i++){
        const col=i%cols,row=Math.floor(i/cols);
        const src=split?{x:whole.x+col*whole.w/3,y:whole.y+row*whole.h/3,w:whole.w/3,h:whole.h/3}:crop(ims[i],pics[i].crop,z.layout);
        block('image',y+row*(h+gap),{x:left+col*(w+gap),w:cellW,h,src,im:split?ims[0]:ims[i]});
      }
      y+=Math.ceil(count/cols)*(h+gap)-gap;
    }
    return y;
  }
  function paintReviewStatus(clock,rect,icon,label){
    const ink="#141414";
      label(clock,32,29,22,600);
      for(let i=0;i<4;i++)rect(586+i*7,29-(6+i*4),4.5,6+i*4,1.5,ink);
      icon('M2 8 Q12 -1 22 8 M5 12 Q12 6 19 12 M9 16 Q12 13.5 15 16',622,8,26,ink,false,2.8);rect(634,25,3.5,3.5,1.75,ink);
      rect(659,11,35,19,4.5,ink);rect(695,16,2.1,9,1,'#888');label('92',676.5,26,15,600,'#fff','center');
  }
  var literaryAssets;
  function freshLiterary(){
    if(!literaryAssets){
      const blob=data=>new Blob([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],{type:'image/jpeg'});
      literaryAssets={cover:blob(literaryImages.cover),art:blob(literaryImages.art)};
    }
    const picture=(key,name)=>({id:'literary-builtin-'+key,name,blob:literaryAssets[key],crop:{mode:'cell',aspect:1,zoom:1,x:.5,y:.5}});
    return {masthead:'THE PARADOX',date:'',excerpt:false,
      directory:'Virginia Woolf\nJorge Luis Borges\nSimone Weil\nAlbert Camus\nFranz Kafka\nHannah Arendt\nWalter Benjamin\nSusan Sontag\nFernando Pessoa\nSimone de Beauvoir\nItalo Calvino\nClarice Lispector\nRainer Maria Rilke\nIris Murdoch\nJames Baldwin\nMarcel Proust',
      cover:picture('cover','海边读者'),art:picture('art','雕像侧影')};
  }
  function literarySlot(){return el('lit-slot')?.value||'cover'}
  function literaryCrop(im,c,key){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:key==='cover'?720/285:226/338},1)}
  function literaryControls(){
    const panel=make('div');panel.id='litFields';panel.hidden=true;el('kindleFields').after(panel);
    for(const [key,caption] of [['masthead','刊名'],['date','刊发日期'],['directory','Writers & Thinkers · 每行一个名字'],['excerpt','节选 · 文末显示 Read More']]){
      const row=make('label'),input=make(key==='directory'?'textarea':'input');row.style.cssText='display:block;margin:9px 0';input.id='lit-'+key;
      if(key==='excerpt'){input.type='checkbox';input.style.width='auto';row.append(input,caption)}
      else{if(key==='date')input.type='date';if(key==='directory')input.rows=5;if(key==='masthead')input.maxLength=64;row.append(caption,input)}
      input.oninput=()=>{draft.literary[key]=key==='excerpt'?input.checked:input.value;changed()};panel.append(row);
    }
    const row=make('label','图片位置'),select=make('select');select.id='lit-slot';row.id='lit-slotRow';row.hidden=true;
    for(const [key,name] of [['cover','通栏封面'],['art','正文竖图']]){const opt=make('option',name);opt.value=key;select.append(opt)}
    select.onchange=()=>photoUI();row.append(select);el('ab-slotRow').after(row);
  }
  function syncLiterary(){
    const panel=el('litFields');if(!panel)return;
    const on=draft.style==='literary';panel.hidden=el('lit-slotRow').hidden=!on;if(!on)return;
    el('socialFields').hidden=true;el('title').previousElementSibling.textContent='文章标题';
    el('byline').hidden=el('bylineLabel').hidden=false;
    el('photoChoice').hidden=true;el('file').multiple=false;
    el('upload').textContent=(activePhoto()?'替换':'上传')+el('lit-slot').selectedOptions[0].textContent;
    for(const key of ['masthead','date','directory'])el('lit-'+key).value=draft.literary[key];
    el('lit-excerpt').checked=draft.literary.excerpt;
  }
  async function composeLiterary(s){
    const m=s.literary,[cover,art]=await Promise.all([getPhoto(m.cover),getPhoto(m.art)]);
    const family=fontFamily(s.font),serif='Georgia, "Times New Roman", "Songti SC", SimSun, serif';
    const font=(size,face=serif,weight=400)=>weight+' '+size+'px '+face;
    const ink='#eeeae3',muted='#c4bdb3',paper='#070707',ops=[];
    const block=(kind,x,y,data={})=>ops.push({type:'literary',kind,x,y,...data});
    const text=(t,x,y,font,color=ink)=>ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align:'left'});
    await loadedFonts(family,s.title+s.byline+s.entries.map(e=>e.text).join(''));
    const name=m.masthead.trim()||'THE PARADOX';
    block('nav',0,0,{name});
    let y=50;
    if(cover){block('cover',0,y,{im:cover,src:literaryCrop(cover,m.cover.crop,'cover')});y+=285}
    const title=s.title.trim(),byline=s.byline.trim(),stamp=m.date||localTimeValue().slice(0,10);
    const date=stamp.split('-'),dateLabel=Number(date[1])+'/'+Number(date[2])+'/'+date[0];
    const left=44,articleRight=531,side=562,sideWidth=134,metaTop=y+29;
    block('social',side,metaTop+6);
    y=metaTop;
    const heading=21*s.typography.title/100;
    for(const {t} of wrap(title,articleRight-left,font(heading,family,500))){text(t,left,y+heading,font(heading,family,500));y+=heading*1.34}
    y+=2;const meta=[byline,dateLabel].filter(Boolean).join('   /   ');
    for(const {t} of wrap(meta,articleRight-left,font(12))){text(t,left,y+12,font(12),muted);y+=17}
    y+=21;const bodyTop=y;
    const imageBottom=art?bodyTop+338:bodyTop;
    if(art)block('art',left,bodyTop,{im:art,src:literaryCrop(art,m.art.crop,'art')});
    const narrow={left:left+226+17,width:articleRight-(left+226+17)},wide={left,width:articleRight-left};
    const body=14*s.typography.body/100,leading=Math.max(body+3,body*s.typography.line/100*.95);
    const bodyText=(t,x,y,f,color)=>{
      if(Array.isArray(color)){
        const safe=c=>/^#[0-9a-f]{6}$/i.test(c)&&tumblrTheme(paper).contrast(c)>=4.5?c:ink;
        color=[safe(color[0]),color[1]?safe(color[1]):null];
      }
      text(t,x,y,f,color);
    };
    y=layoutArticleBody(s.entries,{y,left,width:wide.width,fontSize:body,bodyFace:family,leading,gap:body*s.typography.gap/100*1.6,ink,text:bodyText,
      columnAt:top=>art&&top<imageBottom+14?narrow:wide});
    const articleEnd=Math.max(y,imageBottom)+22;
    if(m.excerpt)block('more',articleRight-74,articleEnd);
    const sidebarTop=bodyTop+6;block('submit',side,sidebarTop);
    let indexY=sidebarTop+58;
    const names=m.directory.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
    if(names.length){
      text('Writers & Thinkers',side,indexY,font(13),ink);indexY+=20;
      for(const name of names){
        const f=font(11.5);
        for(const {t} of wrap(name,sideWidth,f)){
          text(t,side,indexY,f,ink);measure.font=f;
          ops.push({type:'line',x:side,y:indexY+2,x2:side+nameMeasure(measure,t).width,y2:indexY+2,color:'#838079',weight:.6});indexY+=17;
        }
      }
    }
    const height=Math.ceil(Math.max(articleEnd+(m.excerpt?18:0),indexY)+30);
    return {pages:[{height,left,right:24,ops}],style:'literary',paper,colors:{paper:[paper,null]},family,left,right:24,label:title||name,pageGap:0};
  }
  function paintLiterary(g,o){
    g.save();g.translate(o.x,o.y);const serif='Georgia, "Times New Roman", serif',sans=journalFonts.modern.stack;
    function label(t,x,y,size,color,weight=400,face=serif,align='left',max=PW){g.font=weight+' '+size+'px '+face;g.fillStyle=color;g.textAlign=align;namePaint(g,t,x,y,max)}
    function outline(x,y,w,h,c){g.lineWidth=.8;g.strokeStyle=c;g.strokeRect(x+.5,y+.5,w-1,h-1)}
    if(o.kind==='nav'){
      g.fillStyle='#a6aaa9';g.fillRect(0,0,720,50);
      label(o.name,22,30,14,'#f7f6f0',650,sans,'left',212);
      for(const [t,x] of [['HOME',285],['THE PARADOX LIT MAG',385],['THE PARADOX LIT E-ZINE',522],['OUR PHILOSOPHY',656]]){
        const title=t.replace('THE PARADOX',o.name);label(title,x,29,8.4,'#242421',500,sans,'center',t==='HOME'?45:117);
      }
      outline(455,13,134,25,'#4d514e');
    }else if(o.kind==='cover'||o.kind==='art'){
      const hero=o.kind==='cover',w=hero?720:226,h=hero?285:338,s=o.src;
      g.filter=hero?'saturate(0.7)':'grayscale(1)';g.drawImage(o.im,s.x,s.y,s.w,s.h,0,0,w,h);g.filter='none';
      if(hero){g.fillStyle='rgba(22,25,26,.09)';g.fillRect(0,0,w,h);g.fillStyle='rgba(26,27,27,.18)';g.fillRect(326,67,68,25);outline(326,67,68,25,'#f1f1ed');label('HOME',360,83,9,'#fff',400,serif,'center')}
    }else if(o.kind==='submit'){outline(0,0,74,25,'#b7b3ac');label('SUBMIT',37,16,9,'#eeeae3',400,serif,'center')}
    else if(o.kind==='more'){label('Read More',74,13,12,'#dedbd5',400,serif,'right')}
    else if(o.kind==='social'){
      label('f',0,13,17,'#e8e6df',700,sans);label('𝕏',20,13,13,'#e8e6df',400,sans);
      g.strokeStyle='#e8e6df';g.lineWidth=1.2;g.beginPath();g.roundRect(44,2,12,12,3);g.stroke();g.beginPath();g.arc(50,8,2.6,0,Math.PI*2);g.stroke();
      outline(65,3,14,10,'#e8e6df');g.beginPath();g.moveTo(66,4);g.lineTo(72,9);g.lineTo(78,4);g.stroke();
    }
    g.restore();
  }

  // Each illustration is drawn in the same 128 by 100 sketchbook space.
  const noteDrawings = {
    none: ['无', []],
    window: ['雨窗盆栽', [
      ['#766d61','M15 82L16 13 90 10 91 80M20 77L21 17 85 15 85 75ZM53 15L53 76M20 46L85 44M11 83L98 80M13 85L97 82'],
      ['#9caeb1','M31 25l-4 9m12 0-3 7m29-17-4 10m13 0-3 8m-43 13-4 9m18-11-3 8m24-7-4 8'],
      ['#8b8275','M88 9Q91 35 102 51L98 54Q101 65 111 79L103 80Q96 69 95 56M94 53l9-3M103 80l9-1'],
      ['#718154','M77 73Q75 57 68 48Q69 58 75 60M76 65Q80 49 87 46Q88 55 79 60M77 68Q84 62 89 62Q86 68 78 69'],
      ['#a77c60','M67 70L88 69 85 82 71 83ZM65 70l25-1']
    ]],
    moon: ['月牙薄云', [
      ['#ce9e45','M73 9Q97 15 95 36Q93 55 70 58Q84 49 84 35Q85 18 73 9ZM80 13Q97 32 84 50M83 16Q99 35 85 49'],
      ['#909194','M9 48Q17 42 24 46Q29 32 41 38Q47 27 57 36Q66 34 72 44M19 50Q30 46 43 49T68 47M68 66Q78 58 85 62Q92 52 102 58Q110 57 118 64M77 69Q92 64 108 67'],
      ['#b8a378','M42 18v5m-2-3h5M107 34v4m-2-2h4']
    ]],
    lily: ['一枝铃兰', [
      ['#78845c','M41 93Q51 72 61 47Q71 18 90 13M47 81Q22 70 28 39Q46 52 47 81ZM48 79Q64 55 79 51Q73 69 48 82M31 47Q35 63 46 77M54 74L73 56M68 34Q61 21 55 25L53 32M75 25Q74 12 68 14L65 19M82 18Q88 17 90 26M62 46Q57 37 50 39L46 47'],
      ['#968d79','M48 32Q53 26 57 34L60 40Q57 39 55 42L51 40L46 42ZM60 20Q64 14 68 19L72 26L68 25L65 28L62 25L58 26ZM86 28Q90 21 94 28L98 34L94 33L91 36L88 33L84 34ZM41 48Q46 41 50 48L53 55L48 54L45 57L42 54L37 55Z'],
      ['#b8ab82','M51 44l2 1m11-15 2 1m24 7 2 1m-48 21 2 1']
    ]],
    bird: ['掠过的燕子', [
      ['#566269','M11 67Q29 56 46 52Q58 35 67 19Q70 34 62 47Q76 41 89 42Q94 36 101 39L109 42L101 44Q95 53 82 54Q64 55 53 62L23 82L36 65L16 73L30 61M50 53Q56 45 64 28M66 51Q74 49 83 48'],
      ['#8c9b9d','M19 45Q31 35 39 34M13 42Q20 36 27 34M81 69Q89 63 94 64Q100 56 108 55']
    ]],
    books: ['摊开的书与铅笔', [
      ['#926e5e','M9 37Q30 31 55 43Q73 27 100 26L112 66Q84 63 63 80Q42 69 18 73ZM9 37L7 43 16 79Q43 76 62 86Q83 71 114 71L112 66M55 43L63 80M16 77Q39 72 60 83M66 81Q86 67 111 68'],
      ['#b4a594','M18 43Q35 40 47 47M21 49Q33 46 48 53M23 56Q34 53 46 58M67 45Q78 38 90 36M70 50Q80 44 94 42M72 56Q81 50 95 49'],
      ['#a67b43','M72 57L107 15 111 19 77 61 68 66ZM74 58L109 17M72 59l4 3M106 17l4 3'],
      ['#66615c','M70 62l-2 4 4-2']
    ]],
    tea: ['热茶', [
      ['#7b7165','M28 48Q48 54 74 48Q74 71 63 78Q46 85 34 74Q28 65 28 48ZM29 48C36 39 70 39 74 48M74 51Q95 42 90 59Q87 69 72 69M77 55Q87 50 85 58Q82 63 75 63M20 75Q13 83 34 87Q63 93 84 83Q91 79 81 76M23 89Q49 96 80 88'],
      ['#b38a64','M34 47Q49 42 68 47Q53 51 35 48'],
      ['#99958c','M42 36Q50 29 44 23Q40 18 47 11M55 36Q62 31 58 25Q55 18 61 13'],
      ['#89936b','M83 85Q98 81 108 70M96 79Q92 69 96 65Q103 69 99 77M99 77Q109 73 116 77Q110 82 99 79']
    ]],
    umbrella: ['雨伞与水洼', [
      ['#a77568','M17 46Q30 18 68 18Q99 20 110 53Q97 43 85 50Q73 40 58 47Q46 36 32 44Q24 39 17 46ZM67 18Q43 21 32 44M67 18Q58 28 58 47M68 18Q80 28 85 50M68 18l2-5M64 47L50 78Q46 89 39 83Q36 80 40 76M66 48L52 80'],
      ['#a2a3a2','M15 67l-2 6m14-15-2 6m68 1-2 7m13-13-2 6M33 85Q17 87 34 90Q56 93 69 86M29 82Q8 84 16 90M67 91Q80 89 76 86']
    ]],
    pup: ['蜷睡的小狗', [
      ['#8b705b','M19 66Q15 49 29 39Q40 27 58 27Q79 26 89 39Q99 39 105 49Q114 58 105 67Q95 74 80 70Q62 84 39 78Q20 76 17 68Q14 61 21 56M37 46Q42 32 63 35M24 67Q31 77 48 72Q62 68 63 60Q62 54 56 58Q51 65 42 63M68 52Q70 40 80 37Q91 34 96 45M73 45Q69 42 65 48Q59 59 66 64Q73 65 78 52M77 63Q81 71 89 68M84 54q4 4 8 0M98 55q3 3 5 0M94 61l4 0-2 3zM77 70Q83 77 91 72'],
      ['#b9a58b','M29 44l-5 6m11-7-5 7m7-3-4 6M70 51l-3 7M23 81Q59 88 101 77'],
      ['#85918e','M90 27l6-2-4 7 7-2M103 13l8-2-6 8 8-2']
    ]]
  };
  // Paths share the existing 128 × 100 pencil-sketch space. Closed silhouettes
  // can also carry a pale wash under the original two-pass pencil strokes.
  const noteSketchGroups = {
    '饮品点心':['tea','soda','float','milk','pudding','croissant','cake','jam'],
    '花草四季':['window','moon','lily','tulip','berry','cherries','mushrooms','ginkgo','hydrangea'],
    '日常小物':['books','umbrella','camera','letter','tape','lantern','boat'],
    '小动物':['bird','pup','catnap','whale','duck','snail']
  };
  Object.assign(noteDrawings,{
    soda:['柠檬气泡水',[
      ['#789697','M43 28Q64 23 87 28L81 83Q66 90 49 83Z','#e8f4ef'],
      ['#b9a04f','M39 36A12 12 0 1 1 51 23L42 26Z','#ffe9a0'],
      ['#b9a04f','M39 32L33 28M40 26L34 21M42 24L42 17M44 24L48 19'],
      ['#aa7368','M69 53L78 14L95 10L96 13L81 17L72 54'],
      ['#73979b','M44 29Q63 34 86 28M47 43Q53 40 63 43T84 42M51 78Q64 82 78 78M49 37l2 15'],
      ['#8db2b4','M52 39l5-5 7 4-5 7ZM65 39l6-6 7 3-4 7ZM59 64a2.5 2.5 0 1 0 .1 0M72 57a2 2 0 1 0 .1 0M66 73a1.8 1.8 0 1 0 .1 0M56 53a1.5 1.5 0 1 0 .1 0'],
      ['#adab96','M40 87q23 6 49-1']
    ]],
    float:['樱桃冰淇淋杯',[
      ['#879f9a','M37 48Q37 74 61 78L61 86Q56 88 49 89Q64 94 80 89L68 86 68 77Q88 73 91 48Z','#e2eee8'],
      ['#c5a381','M39 51Q31 48 39 39Q38 28 48 27Q52 17 62 22Q75 17 81 29Q91 29 88 39Q99 49 88 52Q83 58 77 51Q70 60 64 51Q56 59 52 51Q45 57 39 51Z','#fae5d4'],
      ['#b27075','M57 20C52 12 63 8 68 12C76 14 70 24 65 24Q59 25 57 20Z','#de9999'],
      ['#797c54','M64 14Q63 5 73 4'],['#a99181','M47 34q4-8 13-5M71 32q9-3 10 4M43 58q2 10 9 13M48 92q16 4 32 0']
    ]],
    milk:['草莓牛奶',[
      ['#9b817d','M40 32L49 17 76 15 88 27 84 81 46 86Z','#f8e8dc'],
      ['#ab8980','M48 16l-1-6 30-2 1 7M50 17L59 29 88 27M59 29l-3 54M40 32l19-3M75 16l-6 11M47 76l8 1'],
      ['#b67b79','M61 49Q65 44 70 47Q80 40 81 50Q79 61 69 65Q61 60 61 49Z','#efbeb4'],
      ['#80926f','M69 46l-4-4 7 1 2-6 2 6 5-1-4 5'],
      ['#a3766e','M66 52l1 2m7-4-1 2m-3 5v2M62 72l16-3M62 75l11-2']
    ]],
    pudding:['焦糖布丁',[
      ['#a4a39a','M19 72Q33 60 63 61Q98 61 109 71Q113 82 77 87Q35 91 19 77Z','#f5f2e8'],
      ['#bc975e','M38 66L47 38Q60 31 80 36L91 66Q84 79 58 77Q39 76 38 66Z','#f7e3aa'],
      ['#a97751','M47 38Q53 28 77 33Q89 35 80 41Q74 45 69 43Q67 53 63 46L62 43Q53 45 47 38Z','#d5a47f'],
      ['#c3a97f','M48 61l4-13m-5 19 2-5M78 50l3 14M27 77q10 6 25 6'],
      ['#83946b','M62 33Q61 21 49 23Q51 32 62 33ZM62 32Q68 18 75 20Q74 29 62 32Z','#d8e0c3']
    ]],
    croissant:['黄油可颂',[
      ['#ac865e','M17 62Q18 49 33 43Q38 32 48 34Q56 22 68 28Q78 23 86 35Q97 35 100 48Q112 55 109 68Q106 75 96 70L84 64Q72 72 60 66Q48 70 40 62Q29 69 20 69Q15 69 17 62Z','#f2d5a0'],
      ['#ae8259','M33 43Q31 53 40 62M48 34Q42 48 53 65M67 28Q59 44 66 65M85 35Q80 42 84 64M100 48Q91 51 95 68M20 62l8-5M105 63l-5-6'],
      ['#ccb187','M49 40l-1 8m8-14-2 5m18-4-2 9m18 0-2 7M29 78q21 5 55 0M94 80l3-2 2 3zM18 74l2-2 2 2']
    ]],
    cake:['草莓切片蛋糕',[
      ['#b58e77','M24 51L77 31 104 48 103 75 46 86 24 74Z','#f7e6ce'],
      ['#be9190','M25 60l21 11 57-14 0 6-57 14-21-11Z','#e9b9ad'],
      ['#b4a194','M24 51l22 12 58-15M46 63v22M30 73l9 5m14-1 14-3'],
      ['#ac6a67','M56 37Q52 27 60 22Q68 19 72 25Q80 35 70 43Q61 46 56 37Z','#e8aaa0'],
      ['#809267','M61 23l-4-5 7 2 3-6 1 6 7-1-5 5'],
      ['#ab7770','M59 29l1 2m7-5-1 2m5 5-1 2m-6 2 1 2']
    ]],
    jam:['果酱小罐',[
      ['#9f8276','M44 32Q44 37 40 40L40 73Q41 82 54 83L77 82Q87 81 87 73L86 41 81 35 81 30Z','#efd8c7'],
      ['#a87770','M36 27Q62 19 88 25L92 36 84 35 79 40 72 36 63 40 55 37 47 42 41 37 35 38Z','#ead2be'],
      ['#bd9085','M42 27l7 11m4-13 8 13m5-14 8 12m4-11 7 9M38 32l49-5M43 36l42-5'],
      ['#a89574','M46 47Q63 44 80 47L80 68Q61 71 46 68Z','#faf0d9'],
      ['#ac7070','M53 58q-1-6 5-6 6 0 5 6-4 10-10 0ZM63 61q-1-5 4-6 5 1 4 6-4 7-8 0'],
      ['#798662','M57 53l4-5m5 9 2-6']
    ]],
    tulip:['郁金香束',[
      ['#798b70','M61 83Q53 64 43 43M60 84Q67 57 77 32M60 82Q61 53 60 36M59 78Q43 70 37 56Q52 60 59 78ZM64 73Q82 65 88 48Q72 57 64 73Z','#dce5c9'],
      ['#af8185','M32 34l9 4 4-10 4 11 9-4Q54 57 41 49Q36 47 32 34Z','#f0d2ce'],
      ['#b29671','M50 20l9 5 6-10 1 12 8-5Q68 42 58 37Q52 36 50 20Z','#f0dfb9'],
      ['#af8185','M72 18l5 8 10-7-3 12 9-2Q84 46 75 38Q71 35 72 18Z','#e8bdc2'],
      ['#9b826c','M51 75q11 4 17 1M58 78q-14-11-16-4 0 8 16 4 13-10 17-3-1 7-16 3l-7 13m8-13 7 10']
    ]],
    berry:['一枝蓝莓',[
      ['#79836a','M31 87Q52 61 75 21M46 68L33 52M53 58l18 4M59 48l-9-14M65 38l16 1M67 34Q66 18 78 10Q81 23 67 34ZM40 73Q23 74 17 65Q31 60 40 73ZM69 52Q84 42 94 45Q87 57 69 52Z','#e3e9d6'],
      ['#727c94','M23 48a9 9 0 1 0 18 0a9 9 0 1 0-18 0ZM65 64a9 9 0 1 0 18 0a9 9 0 1 0-18 0ZM41 31a8 8 0 1 0 16 0a8 8 0 1 0-16 0ZM76 38a8 8 0 1 0 16 0a8 8 0 1 0-16 0Z','#c3cada'],
      ['#7a8498','M26 44l3 1 1-3 1 4 3 0-3 3ZM70 60l3 1 2-3v4l3 1-4 2ZM44 27l3 2 2-3v4l3 1M80 34l2 3 3-2-1 4']
    ]],
    cherries:['双生樱桃',[
      ['#808260','M40 57Q49 33 75 17Q78 38 85 56M70 21Q80 12 98 18Q87 28 73 21ZM71 22l23-3'],
      ['#ac7376','M39 55Q23 49 24 65Q25 80 39 83Q55 83 58 67Q58 53 44 55Q42 58 39 55ZM80 55Q67 52 66 66Q67 81 83 84Q98 80 101 65Q100 52 87 54Q83 58 80 55Z','#e2aaa6'],
      ['#c9958e','M30 63q0-5 5-5m36 6q0-5 5-6M34 85q9 3 18-1m26 3 14-2']
    ]],
    mushrooms:['林间蘑菇',[
      ['#ac7c69','M20 53Q24 31 44 22Q52 17 62 25Q76 35 80 49Q52 63 20 53Z','#e2b89b'],
      ['#968771','M42 56L39 77Q43 85 55 80L57 55M27 53l11-3m23 3 10-4'],
      ['#a28769','M67 68Q70 50 83 46Q94 44 105 62Q89 73 67 68Z','#dfc897'],
      ['#968771','M81 69l-2 11q4 5 11 1l-1-13'],
      ['#c7ab8a','M36 39q3-5 7-3-1 4-7 3ZM48 29q3-3 5 0-2 3-5 0ZM57 41q3-5 7-2-1 4-7 2ZM77 57l4-3m9 0 3 2'],
      ['#89936e','M24 83l-6-8m7 8 3-11m71 7 6-9m-7 9-1-8M37 84q10 3 21 0']
    ]],
    ginkgo:['银杏叶',[
      ['#ac945e','M33 25Q39 17 48 19Q55 10 65 16L70 28L71 16Q82 12 89 21Q100 20 103 32Q91 48 73 56Q61 64 58 69Q56 54 43 46Q31 38 28 32Z','#eddb9f'],
      ['#b69f69','M58 66Q54 48 35 31M59 65Q56 41 47 23M60 63Q62 36 59 20M61 62Q71 39 76 21M62 60Q80 40 88 25M64 58Q85 45 97 34'],
      ['#97845d','M59 67Q56 77 45 88M60 68Q58 78 47 89']
    ]],
    hydrangea:['绣球花',[
      ['#859271','M59 86Q63 70 66 52M61 76Q45 79 35 63Q53 62 61 76ZM64 69Q79 53 94 58Q85 72 64 69Z','#dbe4c9'],
      ['#9492ad','M40 35q-12-2-8-10 6-8 13 1 0-12 9-9 8 4 0 14 12-4 13 5-1 8-14 4 4 11-6 12-7-3-3-12-10 5-13-1Z','#e3daeb'],
      ['#889bb1','M66 27q-8-6-3-13 7-5 12 6 3-10 10-6 6 6-3 13 12-1 11 7-4 8-15 1 2 11-7 11-7-4 0-13-11 1-10-5Z','#d5e1e9'],
      ['#9794aa','M59 48q-8-5-4-12 8-5 12 7 4-10 11-5 5 5-4 11 11 1 8 9-5 6-13-2 0 10-8 8-7-4 0-11-10 2-10-5Z','#e7dce8'],
      ['#b1a080','M47 34l3 2m22-10 3 2m-10 21 3 2']
    ]],
    camera:['胶片相机',[
      ['#817f76','M20 38L38 35 42 25 62 23 70 31 95 29Q100 29 101 34L105 71Q106 76 100 77L29 84Q23 84 22 79Z','#e6e2d6'],
      ['#8b908c','M22 49l79-9 2 26-79 10Z','#d0d8d0'],
      ['#707d7c','M48 57a16 16 0 1 0 32 0a16 16 0 1 0-32 0ZM53 57a11 11 0 1 0 22 0a11 11 0 1 0-22 0ZM57 55q1-6 7-7'],
      ['#87847b','M28 39l11-1 1 6-11 1ZM79 33l12-1 1 5-13 2ZM28 33l9-1M104 40q18 4 10 22l-9 10']
    ]],
    letter:['花信封',[
      ['#a2937a','M20 43L88 31 99 74 32 86Z','#f5ecd8'],
      ['#a2937a','M21 43l41 18 26-30M32 85l20-29m18-3 28 20'],
      ['#b58378','M56 60q-1-9 6-10 10-2 11 7 1 9-7 11-8 1-10-8Z','#e4bbb0'],
      ['#9e766c','M61 62q3-4 5-7m-3 5-2-3m4 1 4-1'],
      ['#83916b','M70 42q5-17 18-29m-13 20q-8-5-6-13 7 0 6 13Zm4-6q9-8 15-5-5 7-15 5Z'],
      ['#b196ae','M86 14q-8 1-6-5 3-4 7 1 1-7 6-5 4 3-2 7 6 0 5 4-4 4-10-2Z','#e0cede']
    ]],
    tape:['磁带',[
      ['#879389','M22 29L96 22Q101 21 102 27L107 67Q108 73 101 74L29 81Q24 82 23 76L18 35Q18 30 22 29Z','#dae5dc'],
      ['#96958a','M26 36l68-7 3 24-68 7Z','#f3ead5'],
      ['#888780','M34 46a6 6 0 1 0 12 0a6 6 0 1 0-12 0ZM77 42a6 6 0 1 0 12 0a6 6 0 1 0-12 0ZM49 44l25-3 1 6-25 3Z'],
      ['#a4857c','M29 32l24-2m10-1 21-2M39 78l6-13 39-4 8 12M50 72l5-1m21-2 5-1'],
      ['#8f9288','M28 72l3-1m65-5 3 0M99 74q18 6 7 13-10 7-15 0-3-4 6-6']
    ]],
    lantern:['露营灯',[
      ['#8a8e7c','M43 31Q35 4 65 6Q89 8 84 31M36 35Q46 30 49 23L76 23Q80 31 89 33L88 39 37 42ZM45 76l-8 9q28 7 55-1l-9-9Z','#dadfcb'],
      ['#9e9480','M45 41Q37 62 48 76L80 74Q90 62 80 40ZM42 44l-4 29 8 5m39-36 6 28-8 7M47 44l31 27m1-29L48 72'],
      ['#b39656','M55 67Q49 60 62 48Q60 56 66 59Q70 55 69 52Q80 66 68 71Z','#efcf8a'],
      ['#9b9988','M48 80q16 3 32-1M39 89q24 4 49-1']
    ]],
    boat:['纸船',[
      ['#84969a','M13 51L44 54 63 23 78 49 113 40 89 70 41 79Z','#e5ece5'],
      ['#909d9e','M13 51l45 10 55-21M44 54l14 7 5-38M58 61l20-12M41 79l17-18'],
      ['#9cabad','M14 78q8 4 17 1m22 5q12 4 25-2m10-6q12 0 23-6M20 88q8 3 16 1']
    ]],
    catnap:['探头小猫',[
      ['#aa8b72','M32 60Q27 49 32 30L45 39Q58 33 72 35L84 21Q92 33 92 49Q96 59 85 68Q61 83 39 70Z','#eedcc4'],
      ['#bc9291','M35 36l7 5-9 3ZM79 36l5-8 3 10Z','#ebc5bf'],
      ['#8f7668','M41 56q5-6 10-1m16-3q5-6 10-2M56 58l7-1-3 4ZM60 61q-1 5-5 4m5-4q3 4 7 2M41 59l-17-2m17 6-15 4m52-12 17-5m-16 9 17 1'],
      ['#b29d86','M50 39l4 7m6-9 2 6m6-5-1 5M25 77q33-1 74-15'],
      ['#aa8b72','M40 74q-2-9 6-10 8-1 9 6-2 6-7 7-6 2-8-3ZM71 69q-2-8 5-10 8-2 10 4-1 7-8 8-4 2-7-2Z','#eedcc4']
    ]],
    whale:['喷水小鲸',[
      ['#8195a1','M29 55Q39 34 64 40Q78 42 88 56Q99 55 99 43Q108 45 106 57Q114 55 119 47Q121 65 102 70Q94 71 87 67Q73 82 48 79Q28 78 23 66Q19 60 29 55Z','#d2e1e8'],
      ['#8496a2','M28 66q8 5 15 1m4-13a1.5 1.5 0 1 0 .1 0M58 67q6 10 17 5M59 37q-1-15-14-13m15 11q6-17 15-16M59 30q-5-13-1-18'],
      ['#a1b1b6','M41 21q-5-4-7 1 4 4 7-1ZM78 16q6-5 8-1-2 5-8 1ZM24 81q9 5 17 2m30 1q10 4 20-1']
    ]],
    duck:['摇摆小鸭',[
      ['#b09b69','M27 62Q32 61 41 54Q53 44 64 47Q62 32 72 28Q86 21 93 33Q97 43 88 51Q98 71 77 79Q59 87 41 80Q26 76 22 60Z','#f2dfa8'],
      ['#be946c','M94 36l13 4-14 5Z','#edc39a'],
      ['#8f816e','M84 36a1.4 1.4 0 1 0 .1 0M40 61q12 12 29-3-4 16-20 15'],
      ['#99a6a1','M19 80q9 5 20 2m28 5q15 3 26-4m-62 7 10 1']
    ]],
    snail:['叶上蜗牛',[
      ['#849572','M16 78Q40 61 76 69Q95 73 115 65Q95 90 61 89Q36 88 16 78Z','#dde8ce'],
      ['#95a185','M20 77q46 10 86-7M45 81l9-7m9 7 11-7'],
      ['#a28e70','M33 67Q60 64 77 60Q86 58 90 47Q94 42 99 49Q105 55 96 62Q76 76 44 74Z','#ebddbd'],
      ['#aa8a72','M40 65Q29 46 44 33Q60 19 75 37Q88 55 72 66Q55 74 40 65Z','#e3c4a7'],
      ['#ac8a72','M45 60Q34 45 49 36Q63 29 70 42Q78 57 63 62Q51 65 48 54Q47 44 56 42Q66 41 66 50Q65 57 59 55Q55 53 58 49'],
      ['#8c896f','M92 47l-1-11m6 12 7-11M89 34a2 2 0 1 0 .1 0m15 2a2 2 0 1 0 .1 0']
    ]]
  });

  function drawNoteSketch(g, key, x, y, width) {
    const alpha=g.globalAlpha;g.save();g.translate(x,y);g.scale(width/128,width/128);
    g.lineJoin=g.lineCap='round';
    for(const [color,data,wash] of noteDrawings[key]?.[1]||[]){
      const path=new Path2D(data);
      if(wash){g.globalAlpha=alpha*.78;g.fillStyle=wash;g.fill(path)}
      g.strokeStyle=color;g.globalAlpha=alpha*.88;g.lineWidth=1.45;g.stroke(path);
      g.save();g.translate(.7,-.47);g.globalAlpha=alpha*.27;g.lineWidth=.75;g.stroke(path);g.restore();
    }
    g.restore();
  }

  const noteColors={paper:'壁纸底色',page:'纸张',ink:'正文',heading:'标题',accent:'圈画与批注'};
  const noteStrokes={circle:'铅笔圈',line:'蜡笔线',wave:'波浪线'};
  function legacyNoteBackground(photo,color){
  if(photo)return 'wallpaper';
  return color && color.toLowerCase()!=='#ffffff'?'solid':'transparent';
}
  function freshNote(){return {background:'transparent',mode:'page',width:58,items:[],paper:'#ffffff',page:'#ffffff',ink:'#39372f',heading:'#575d53',accent:'#aa705a',photo:null}}
  function noteMarkControls(field,owner,textarea){
    const bar=make('div');bar.className='actions';
    for(const [kind,label] of [...Object.entries(noteStrokes),['clear','清除圈画']]){
      const btn=miniButton(label,null,()=>{
        const a=textarea.selectionStart,b=textarea.selectionEnd;
        if(a===b){textarea.focus();notice('请先选中要圈画的文字。');return}
        const target=owner();target[field]=replaceRange(target[field],a,b,kind==='clear'?null:[kind]);
        changed();
      });
      btn.addEventListener('mousedown',e=>e.preventDefault());bar.append(btn);
    }
    return bar;
  }
  function noteItem(key,anchor='foot'){
    return {id:uid(),key,anchor,align:'right',size:'medium',dx:0,dy:0,angle:0};
  }
  function legacyNoteItems(note){
    return ['top','foot'].filter(slot=>note[slot]&&note[slot]!=='none').map(slot=>noteItem(note[slot],slot));
  }
  const noteSizes={small:88,medium:140,large:192};
  function noteGeometry(n,pageWidth){
    const slip=n.mode==='slip',w=slip?pageWidth*n.width/100:pageWidth-58;
    const pad=slip?Math.max(20,w*.09):60;
    return {w,pad,room:w-2*pad};
  }
  function noteArtWidth(size,room){
    const base=Math.min(140,room*.47);
    if(typeof size==='number')return base*size/100;
    return Math.min(noteSizes[size]||140,room*(size==='large'?.67:.47));
  }
  function validArtKey(key){return key!=='none'&&Object.hasOwn(noteDrawings,key)}
  function artSettings(a){
    return {free:a.free?{x:a.free.x,y:a.free.y}:null,opacity:a.opacity??100,layer:a.layer||'below'};
  }
  function initialArtPosition(i){return {x:.79-.29*(i%3),y:78+120*(Math.floor(i/3)%4)}}
  function portableNoteItems(s){
    return s.paperNote.items.map(a=>{const {key,anchor,align,size,dx,dy,angle}=a;
      const index=s.entries.findIndex(e=>e.id===anchor);
      return {...artSettings(a),key,anchor:index>=0?index+1:anchor==='top'?'top':'foot',align,size,dx,dy,angle};
    });
  }
  function validateNoteItems(items){
    templateCheck(Array.isArray(items),'小画列表格式有误');
    for(const a of items){
      templateCheck(record(a)&&validArtKey(a.key)&&((typeof a.size==='string'&&Object.hasOwn(noteSizes,a.size))||(Number.isInteger(a.size)&&a.size>=20&&a.size<=400))&&['left','center','right'].includes(a.align),'小画设置有误');
      templateCheck(a.free==null||(record(a.free)&&Number.isFinite(a.free.x)&&a.free.x>=0&&a.free.x<=1&&Number.isFinite(a.free.y)&&a.free.y>=0),'小画坐标有误');
      templateCheck(['above','below'].includes(a.layer??'below')&&Number.isFinite(a.opacity??100)&&(a.opacity??100)>=0&&(a.opacity??100)<=100,'小画层级或不透明度有误');
      templateCheck(['top','foot'].includes(a.anchor)||(Number.isSafeInteger(a.anchor)&&a.anchor>0),'小画位置有误');
      templateCheck(Number.isFinite(a.dx)&&Math.abs(a.dx)<=112&&Number.isFinite(a.dy)&&Math.abs(a.dy)<=36&&[-12,-6,0,6,12].includes(a.angle),'小画微调数值有误');
    }
    return items.map(a=>{const {key,anchor,align,size,dx,dy,angle}=a;return {key,anchor,align,size,dx,dy,angle,...artSettings(a)}});
  }
  function mountNoteGallery(panel){
    const picker=make('details');picker.id='note-gallery';picker.append(make('summary','添加小画'));
    const filter=make('select');filter.setAttribute('aria-label','小画分类');
    for(const group of ['全部小画',...Object.keys(noteSketchGroups)])filter.append(make('option',group));
    const grid=make('div');grid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;max-height:236px;overflow:auto;padding:3px';
    filter.onchange=()=>{const group=noteSketchGroups[filter.value];for(const b of grid.children)b.hidden=!!group&&!group.includes(b.dataset.art);grid.scrollTop=0};
    for(const [key,[name]] of Object.entries(noteDrawings)){
      if(key==='none')continue;
      const b=miniButton('','添加'+name,()=>{
        const items=draft.paperNote.items,item=noteItem(key,items.length?'foot':'top');
        Object.assign(item,artSettings(item),{free:initialArtPosition(items.length)});items.push(item);syncNoteItems();changed();
      });
      b.dataset.art=key;b.style.cssText='display:grid;justify-items:center;gap:2px;padding:3px;font-size:12px;background:#faf9f4;color:#514e45';
      const cv=make('canvas');cv.width=128;cv.height=100;cv.style.cssText='width:49px;height:38px';
      drawNoteSketch(cv.getContext('2d'),key,0,0,128);b.append(cv,doc.createTextNode(name));grid.append(b);
    }
    picker.append(filter,grid);const list=make('div');list.id='note-items';panel.append(picker,list);
  }
  function syncNoteItems(){
    const list=el('note-items');if(!list||draft.style!=='paperNote')return;
    list.replaceChildren();
    const items=draft.paperNote.items;
    for(const item of items){
      const row=make('fieldset');row.dataset.item=item.id;row.style.cssText='margin:9px 0;padding:8px;border:1px solid #cecbbf;border-radius:6px';
      row.append(make('legend',noteDrawings[item.key][0]));
      const fields=make('div');fields.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 8px';row.append(fields);
      const anchors=[['free','自由拖动'],['top','标题旁'],...draft.entries.map((e,i)=>[e.id,'摘录 '+(i+1)+' 后']),['foot','落款旁']];
      function select(key,title,options){
        const l=make('label',title),control=make('select');control.dataset.field=key;
        for(const [value,name] of options){const opt=make('option',name);opt.value=value;control.append(opt)}
        control.value=key==='anchor'&&item.free?'free':item[key]??'below';
        control.onchange=()=>{
          if(key==='anchor'){
            item.free=control.value==='free'?initialArtPosition(items.indexOf(item)):null;
            if(!item.free)item.anchor=control.value;
            item.dx=item.dy=0;syncNoteItems();
          }else item[key]=key==='angle'?Number(control.value):control.value;
          changed();
        };
        l.append(control);fields.append(l);
      }
      select('anchor','位置',anchors);if(!item.free)select('align','对齐',[['left','靠左'],['center','居中'],['right','靠右']]);
      select('angle','倾斜',[-12,-6,0,6,12].map(v=>[v,v===0?'摆正':v+'°']));
      select('layer','图层',[['below','文字下方'],['above','文字上方']]);
      function range(key,title,value,min,max){
        const label=make('label'),caption=make('span'),slider=make('input');
        label.style.gridColumn='1/-1';
        slider.type='range';slider.min=min;slider.max=max;slider.step=1;slider.value=value;
        slider.dataset.field=key;slider.style.cssText='width:100%;min-width:0;margin:4px 0;cursor:pointer';
        slider.setAttribute('aria-label',title);
        function show(){caption.textContent=title+' '+slider.value+'%';slider.setAttribute('aria-valuetext',slider.value+'%')}
        slider.oninput=()=>{item[key]=Number(slider.value);show();changed();schedulePreview(0)};
        show();label.append(caption,slider);fields.append(label);
      }
      const room=noteGeometry(draft.paperNote,paperWidth(draft)).room;
      range('size','大小',Math.round(100*noteArtWidth(item.size,room)/noteArtWidth(100,room)),20,400);
      range('opacity','不透明度',item.opacity??100,0,100);
      row.append(miniButton('恢复大小','恢复到 100%',()=>{item.size=100;syncNoteItems();changed()}),miniButton('重置位置','恢复初始位置',()=>{if(item.free)item.free=initialArtPosition(items.indexOf(item));item.dx=item.dy=0;changed()}),
        miniButton('移除','移除'+noteDrawings[item.key][0],()=>{draft.paperNote.items=items.filter(a=>a.id!==item.id);syncNoteItems();changed()}));list.append(row);
    }
    if(items.length)list.append(make('small','直接拖动预览中的小画。拖动后改为自由摆放，伸出纸边的部分会被裁掉。'));
  }
  function noteArtBox(op){
    const h=op.w*100/128,rad=op.angle*Math.PI/180,c=Math.abs(Math.cos(rad)),s=Math.abs(Math.sin(rad));
    const w=op.w*c+h*s,bh=op.w*s+h*c;
    return {x:op.x+(op.w-w)/2,y:op.y+(h-bh)/2,w,h:bh};
  }
  function bindNotePlacement(box,canvas,plan,sheet){
    const ops=plan.pages[0].ops,paper=ops[0],origin=plan.crop||{x:0,y:0};
    const stage=ui.querySelector('.stage'),bottom=paper.h-paper.top;
    box.style.position='relative';
    box.style.overflow='hidden';
    for(const op of ops.filter(o=>o.kind==='art')){
      const item=draft.paperNote.items.find(a=>a.id===op.id);
      if(!item)continue;
      const button=miniButton('','拖动'+noteDrawings[op.key][0],()=>{});
      button.dataset.moveArt=op.id;
      button.style.cssText='position:absolute;background:transparent;border:0;padding:0;cursor:grab;touch-action:none;user-select:none';
      function position(){
        const b=noteArtBox(op),x=Math.max(paper.x,b.x),y=Math.max(paper.top,b.y);
        button.style.left=(x-origin.x)/sheet.w*100+'%';
        button.style.top=(y-origin.y)/sheet.h*100+'%';
        button.style.width=(Math.min(paper.x+paper.w,b.x+b.w)-x)/sheet.w*100+'%';
        button.style.height=(Math.min(bottom,b.y+b.h)-y)/sheet.h*100+'%';
      }
      position();box.append(button);
      let drag=null,frame=0;
      function repaint(){
        const g=canvas.getContext('2d');g.save();g.resetTransform();g.clearRect(0,0,canvas.width,canvas.height);
        g.scale(canvas.width/sheet.w,canvas.height/sheet.h);drawSheet(g,plan,sheet);g.restore();position();
      }
      function point(clientX,clientY){
        const rect=canvas.getBoundingClientRect();
        return {x:origin.x+(clientX-rect.left)*sheet.w/rect.width,y:origin.y+(clientY-rect.top)*sheet.h/rect.height};
      }
      function place(cx,cy){
        op.x=clamp(cx,paper.x,paper.x+paper.w)-op.w/2;
        op.y=clamp(cy,paper.top,bottom)-op.w*50/128;
        repaint();
      }
      function commit(){
        item.free={x:(op.x+op.w/2-paper.x)/paper.w,y:op.y+op.w*50/128-paper.top};
        item.free.x=clamp(item.free.x,0,1);item.free.y=Math.max(0,item.free.y);
        item.dx=item.dy=0;syncNoteItems();changed();
      }
      function update(){
        frame=0;if(!drag||!drag.moved)return;
        const r=stage.getBoundingClientRect(),before=stage.scrollTop;
        if(drag.cy<r.top+32)stage.scrollTop-=12;
        else if(drag.cy>r.bottom-32)stage.scrollTop+=12;
        const p=point(drag.cx,drag.cy);
        place(p.x-drag.grabX,p.y-drag.grabY);
        if(stage.scrollTop!==before)frame=host.requestAnimationFrame(update);
      }
      function move(e){
        if(drag?.pointer!==e.pointerId)return;
        drag.moved=true;drag.cx=e.clientX;drag.cy=e.clientY;
        if(!frame)frame=host.requestAnimationFrame(update);
      }
      function release(){
        host.cancelAnimationFrame(frame);frame=0;
        doc.removeEventListener('pointermove',move,true);doc.removeEventListener('pointerup',finish,true);
        doc.removeEventListener('pointercancel',cancel,true);host.removeEventListener('blur',cancel);
        drag=null;button.style.cursor='grab';button.style.outline='';
      }
      function finish(e){
        if(drag?.pointer!==e.pointerId)return;
        if(drag.moved){
          const p=point(e.clientX,e.clientY);
          place(p.x-drag.grabX,p.y-drag.grabY);commit();
        }
        release();
      }
      function cancel(e){
        if(!drag||(e.pointerId!==undefined&&drag.pointer!==e.pointerId))return;
        op.x=drag.ox;op.y=drag.oy;release();repaint();
      }
      button.onpointerdown=e=>{
        if(drag||e.button!==0||!e.isPrimary)return;
        const p=point(e.clientX,e.clientY);
        drag={pointer:e.pointerId,ox:op.x,oy:op.y,grabX:p.x-op.x-op.w/2,grabY:p.y-op.y-op.w*50/128};
        doc.addEventListener('pointermove',move,true);doc.addEventListener('pointerup',finish,true);
        doc.addEventListener('pointercancel',cancel,true);host.addEventListener('blur',cancel);
        button.setPointerCapture(e.pointerId);button.style.cursor='grabbing';button.style.outline='1px dashed #728a80';e.preventDefault();
      };
      button.onkeydown=e=>{
        const delta={ArrowLeft:[-4,0],ArrowRight:[4,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[e.key];
        if(!delta)return;e.preventDefault();place(op.x+op.w/2+delta[0],op.y+op.w*50/128+delta[1]);commit();
      };
    }
  }

  function noteControls(){
    const panel=make('div');panel.id='noteFields';panel.hidden=true;el('qmFields').after(panel);
    const mode=make('select');mode.id='note-mode';
    for(const [key,name] of [['page','笔记页'],['slip','窄纸签']]){const opt=make('option',name);opt.value=key;mode.append(opt)}
    const field=(label,control)=>{const l=make('label',label);l.append(control);panel.append(l);return l};
    const bg=make('select');bg.id='note-background';
    for(const [value,label] of [['transparent','透明'],['solid','纯色'],['wallpaper','自选壁纸']]){
      const option=make('option',label);option.value=value;bg.append(option);
    }
    field('背景',bg);bg.onchange=()=>{draft.paperNote.background=bg.value;syncNote();changed()};
    field('纸张样式',mode);mode.onchange=()=>{draft.paperNote.mode=mode.value;syncNote();changed()};
    const width=make('input');width.type='range';width.min=40;width.max=86;width.id='note-width';
    const wl=field('纸签宽度',width);wl.id='note-width-row';const val=make('output');val.id='note-width-value';wl.append(val);
    width.oninput=()=>{draft.paperNote.width=Number(width.value);val.textContent=width.value+'%';changed()};
    const colorGrid=make('div');colorGrid.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px';panel.append(colorGrid);
    for(const [key,caption] of Object.entries(noteColors)){
      const l=make('label',caption),c=make('input');c.type='color';c.id='note-'+key;c.style.cssText='width:100%;height:30px;padding:2px';l.append(c);colorGrid.append(l);
      c.oninput=()=>{draft.paperNote[key]=c.value;changed()};
    }
    const title=make('textarea');title.rows=2;title.id='note-title';title.placeholder='写下标题，可以换行或留白';field('手记标题',title);
    title.oninput=()=>{updateNoteTitle(title.value);changed()};panel.append(noteMarkControls('titleDoodles',()=>draft,title));
    mountNoteGallery(panel);
  }
  function updateNoteTitle(value){
    editNameRanges(draft,'title',value);adjustRanges(draft,value,'titleDoodles','title');
    draft.title=value;el('title').value=value;
  }
  function syncNote(){
    const panel=el('noteFields');if(!panel)return;
    const active=draft.style==='paperNote',n=draft.paperNote;
    // The ordinary title field is used by every other template.
    if(active||panel.dataset.active==='yes'){
      el('title').hidden=el('title').previousElementSibling.hidden=active;
    }
    panel.dataset.active=active?'yes':'no';panel.hidden=!active;if(!active)return;
    el('socialFields').hidden=true;el('photoChoice').hidden=true;el('file').multiple=false;
    el('note-background').value=n.background;el('note-paper').parentElement.hidden=n.background!=='solid';
    el('upload').textContent=n.photo?'更换壁纸':'上传壁纸';
    el('byline').hidden=el('bylineLabel').hidden=false;el('bylineLabel').textContent='落款';
    el('note-title').value=draft.title;el('note-mode').value=n.mode;el('note-width-row').hidden=n.mode!=='slip';
    el('note-width').value=n.width;el('note-width-value').textContent=n.width+'%';
    el('indentRow').hidden=n.mode==='slip';
    for(const key of Object.keys(noteColors))el('note-'+key).value=n[key];
    syncNoteItems();
  }
  function prepareNote(s){
    const entries=s.entries.map(e=>{
      let spans=e.spans||[];
      for(const m of e.doodles||[])spans=replaceRange(spans,m.a,m.b,m.ink);
      return {...e,spans};
    });
    return {...s,entries};
  }
  let noteFrameHeight=840;
  function noteCrop(im,c,h=noteFrameHeight,pageWidth=paperWidth(draft)){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:pageWidth/h},1)}
  async function composeNote(s){
    const n=s.paperNote,ty=s.typography,slip=n.mode==='slip';
    const pageWidth=paperWidth(s);
    const {w,pad}=noteGeometry(n,pageWidth),x=(pageWidth-w)/2;
    const left=x+pad,right=x+w-pad,room=right-left,top=slip?46:23,ops=[];
    const face=fontFamily(s.font),pencil=s.font==='inherit'?'"KaiTi","STKaiti","Kaiti SC",'+face:face;
    const bodySize=(slip?21:25)*ty.body/100,titleSize=(slip?32:36)*ty.title/100;
    await loadedFonts(face,s.title+s.byline+s.entries.map(e=>e.text).join(''));
    await loadedFonts(pencil,s.title+s.byline);
    let y=top+(slip?43:49);
    function write(text,spans,font,size,ink,width,step,gap,indent=0,textLeft=left){
      for(const {t,offset,dx,newParagraph} of flowLines(text,width,font,indent)){
        if(newParagraph)y+=gap;
        measure.font=font;const baseline=y+size,end=offset+t.length;
        ops.push({type:'text',t,x:textLeft+dx,y:baseline,font,align:'left',color:[ink,null]});
        for(const sp of spans||[]){
          if(sp.b<=offset)continue;if(sp.a>=end)break;
          const a=Math.max(offset,sp.a),b=Math.min(end,sp.b);
          const xx=textLeft+dx+nameMeasure(measure,text.slice(offset,a)).width;
          const part=text.slice(a,b),ww=nameMeasure(measure,part).width;
          if(Object.hasOwn(noteStrokes,sp.ink[0]))ops.push({type:'paperNote',kind:'mark',style:sp.ink[0],x:xx,y:baseline,w:ww,sz:size,color:n.accent});
          else ops.push({type:'text',t:part,x:xx,y:baseline,font,align:'left',color:sp.ink});
        }
        y+=step;
      }
    }
    const groups=new Map(),ids=new Set(s.entries.map(e=>e.id));
    const transparent=n.background==='transparent'||(n.background==='wallpaper'&&!n.photo);
    for(const item of n.items){
      if(item.free)continue;const anchor=item.anchor==='top'||ids.has(item.anchor)?item.anchor:'foot';
      if(!groups.has(anchor))groups.set(anchor,[]);
      groups.get(anchor).push(item);
    }
    function band(anchor,text='',spans=[],size=titleSize,ink=n.heading){
      const drawings=groups.get(anchor)||[];
      if(!drawings.length&&!text)return;
      const textLine=(start,width)=>write(text,spans,size+'px '+pencil,size,ink,width,size*1.45,0,0,start);
      let pending=!!text;
      for(const item of drawings){
        const aw=noteArtWidth(item.size,room);
        const ax=item.align==='left'?left:item.align==='center'?(left+right-aw)/2:right-aw;
        const op={type:'paperNote',kind:'art',id:item.id,key:item.key,angle:item.angle,w:aw,x:ax+item.dx,y:y+24+item.dy};
        let b=noteArtBox(op);
        if(!transparent){op.x+=clamp(b.x,2,pageWidth-b.w-2)-b.x}
        // Keep the reserved band clear of the preceding text, including after rotation.
        op.y+=Math.max(0,y-10-b.y);b=noteArtBox(op);ops.push(op);
        const tx=item.align==='left'?Math.max(left,b.x+b.w+12):left;
        const limit=item.align==='right'?Math.min(right,b.x-12):right;
        if(pending&&item.align!=='center'&&limit-tx>=Math.max(3*size,room*.38)){textLine(tx,limit-tx);pending=false}
        y=Math.max(y,b.y+b.h+4)+10;
      }
      if(pending)textLine(left,room);
      y+=12;
    }
    band('top',s.title,s.titleDoodles);
    const paras=[];
    for(const item of s.entries){
      const prev=paras.at(-1);
      if(prev&&item.join==='inline'&&!item.mark&&!prev.mark&&!groups.has(prev.id)){
        prev.id=item.id;
        const off=prev.text.length;prev.text+=item.text;for(const sp of item.spans||[])prev.spans.push({...sp,a:sp.a+off,b:sp.b+off});
      }else paras.push({...item,spans:[...(item.spans||[])]});
    }
    for(const [i,p] of paras.entries()){
      const gap=bodySize*ty.gap/100;if(i&&p.join!=='line')y+=gap;
      write(p.text,p.spans,(p.mark?'600 ':'')+bodySize+'px '+face,bodySize,n.ink,room,bodySize*ty.line/100,gap,!slip&&ty.indent&&p.join!=='line'?bodySize*2:0);
      if(groups.has(p.id)){y+=14;band(p.id)}
    }
    if(s.byline.trim()||groups.has('foot')){y+=14;band('foot',s.byline,[],bodySize*.8,n.accent)}
    let h=Math.ceil(y+top+32);
    // Preserve drawings placed on the old blank portion, within the original paper edges.
    const previousHeight=Math.max(slip?660:570,h);
    for(const item of n.items){
      if(!item.free)continue;
      const size=noteArtWidth(item.size,room);
      const bounds=noteArtBox({x:0,y:0,w:size,angle:item.angle});
      const artEnd=2*top+item.free.y+bounds.h/2+12;
      h=Math.max(h,Math.min(previousHeight,Math.ceil(artEnd)));
    }
    const photo=n.background==='wallpaper'&&n.photo?await getPhoto(n.photo):null;
    const paper=transparent?'transparent':n.paper;
    // Crop in layout coordinates so preview and every export quality use the same framing.
    const padShadow=14;
    const crop=transparent?{x:x-padShadow,y:top-padShadow,w:w+2*padShadow,h:h-2*top+2*padShadow}:null;
    const anchored=new Map(ops.filter(o=>o.kind==='art').map(o=>[o.id,o]));
    const below=[],above=[];
    for(const item of n.items){
      let op=anchored.get(item.id);
      if(item.free){
        const aw=noteArtWidth(item.size,room);
        op={type:'paperNote',kind:'art',id:item.id,key:item.key,angle:item.angle,w:aw,
          x:x+clamp(item.free.x,0,1)*w-aw/2,y:top+clamp(item.free.y,0,h-2*top)-aw*50/128};
      }
      op.opacity=item.opacity??100;
      (item.layer==='above'?above:below).push(op);
    }
    const content=ops.filter(o=>o.kind!=='art');
    ops.length=0;
    for(const group of [below,content,above])for(const op of group)ops.push(op);
    noteFrameHeight=h;ops.unshift({type:'paperNote',kind:'sheet',pageWidth,n,x,top,w,h,slip,photo,transparent,src:photo?noteCrop(photo,n.photo.crop,h,pageWidth):null});
    return {style:'paperNote',pageWidth,crop,family:face,left:0,right:0,pageGap:0,paper,colors:{paper:[paper,null]},pages:[{left:0,right:0,height:h,ops}]};
  }
  let noteGrain;
  function paperGrain(g){
    if(!noteGrain){
      const tile=make('canvas');tile.width=tile.height=140;const t=tile.getContext('2d');
      let seed=517;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
      for(let i=0;i<2500;i++){const x=rand()*140,y=rand()*140;t.fillStyle='rgba(93,75,49,'+(.014+rand()*.067)+')';t.fillRect(x,y,.5+rand()*1.2,.4+rand()*.6)}
      noteGrain=tile;
    }return g.createPattern(noteGrain,'repeat');
  }
  function paintNote(g,o,sheet){
    if(o.kind==='art'){
      g.save();g.clip(sheet.edge,'evenodd');g.globalAlpha=o.opacity/100;g.translate(o.x+o.w/2,o.y+o.w*50/128);g.rotate(o.angle*Math.PI/180);
      drawNoteSketch(g,o.key,-o.w/2,-o.w*50/128,o.w);g.restore();return;
    }
    g.save();g.lineCap=g.lineJoin='round';
    if(o.kind==='mark'){
      const {x,y,w,sz,style}=o;g.strokeStyle=o.color;g.lineWidth=Math.max(1.2,sz*.065);g.globalAlpha=.86;g.beginPath();
      if(style==='circle'){
        const r=x+w,b=y+sz*.19,t=y-sz*.91;
        g.moveTo(x+w*.26,t);g.bezierCurveTo(x-6,t-2,x-7,b-1,x+w*.19,b);g.bezierCurveTo(r+4,b+2,r+5,b-2,r+4,y-sz*.37);
        g.bezierCurveTo(r+4,t-2,r-w*.16,t-3,x+w*.19,t+1);
      }else{
        g.moveTo(x,y+sz*.18);
        for(let i=1;i<=Math.ceil(w/2);i++){const dx=Math.min(i*2,w);g.lineTo(x+dx,y+sz*.18+(style==='wave'?Math.sin(dx/3.4)*1.85:Math.sin(dx/13)*.65)+Math.sin(dx*2.2)*.38)}
      }
      g.stroke();g.restore();return;
    }
    const {n,x,top,w,h,slip}=o,bottom=h-top;
    if(!o.transparent){g.fillStyle=n.paper;g.fillRect(0,0,o.pageWidth,h)}
    if(o.photo){const s=o.src;g.drawImage(o.photo,s.x,s.y,s.w,s.h,0,0,o.pageWidth,h)}
    const edge=new Path2D();edge.moveTo(x,top);edge.lineTo(x+w,top+.4);edge.lineTo(x+w,bottom);
    for(let i=w;i>=0;i-=4)edge.lineTo(x+i,bottom+Math.sin(i*.83)*.65+Math.sin(i*.12)*.65);
    edge.lineTo(x,bottom);edge.closePath();
    const holes=new Path2D();
    if(!slip)for(let yy=top+32;yy<bottom-16;yy+=52)holes.roundRect(x+8,yy,11,13,3);
    edge.addPath(holes);o.edge=edge;
    g.fillStyle=o.material?.tint||n.page;g.shadowColor='#40382930';g.shadowBlur=8;g.shadowOffsetY=3;g.fill(edge,'evenodd');
    g.shadowBlur=g.shadowOffsetY=0;g.shadowColor='transparent';
    if(o.transparent&&!slip){g.save();g.clip(holes);g.clearRect(x,top,w,bottom-top);g.restore()}
    g.clip(edge,'evenodd');
    if(!o.material||o.material.choice==='original'){
      g.save();g.globalAlpha=Math.min(1,(o.material?.strength??42)/42);g.fillStyle=paperGrain(g);g.fillRect(x,top,w,bottom-top+2);g.restore();
    }else paintMaterial(g,o.material,x,top,w,bottom-top+2);
    if(!slip){g.strokeStyle='#b880683e';g.lineWidth=1;g.beginPath();g.moveTo(x+31,top);g.lineTo(x+30,bottom);g.stroke()}
    g.restore();
  }

  function freshMusic(){return {paper:'#152c26',bar:'#253039',ink:'#e1e9e4',accent:'#4fe49c',photo:null}}
  const musicColors=[['paper','渐变起点'],['bar','渐变终点'],['ink','文字'],['accent','高亮与进度条']];
  function musicControls(){
    const panel=make('div');panel.id='qmFields';panel.hidden=true;el('gmFields').after(panel);
    const preset=make('label','播放器配色'),list=make('select');
    list.id='qm-preset';preset.append(list);panel.append(preset);
    for(const name of ['自定义','松石夜色','暮紫','云雾蓝'])list.append(make('option',name));
    const palettes=[null,['#152c26','#253039','#e1e9e4','#4fe49c'],['#211e31','#4d3448','#f8eaf1','#f1a8cd'],['#dce7ef','#bdd0e1','#263c52','#135fa0']];
    list.onchange=()=>{const p=palettes[list.selectedIndex];if(!p)return;musicColors.forEach(([k],i)=>draft.qqmusic[k]=p[i]);syncMusic();changed()};
    const grid=make('div');grid.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px';panel.append(grid);
    for(const [k,caption] of musicColors){const l=make('label',caption),input=make('input');input.type='color';input.id='qm-'+k;input.style.cssText='width:100%;height:30px;padding:2px';l.append(input);grid.append(l);
      input.oninput=()=>{draft.qqmusic[k]=input.value;list.selectedIndex=0;changed()}}
    panel.append(make('small','在摘录框中选中歌词，点「高亮选句」。可以分次选择多句。'));
    panel.matchPalette=()=>list.selectedIndex=Math.max(0,palettes.findIndex(p=>p&&musicColors.every(([k],i)=>draft.qqmusic[k]===p[i])));
  }
  function syncMusic(){
    const panel=el('qmFields');if(!panel)return;
    panel.hidden=draft.style!=='qqmusic';
    if(panel.hidden){if(el('bylineLabel').textContent==='歌手')el('bylineLabel').textContent='落款';return}
    el('socialFields').hidden=true;el('title').previousElementSibling.textContent='歌名';el('title').placeholder='在海拔四千米处';
    el('byline').hidden=el('bylineLabel').hidden=false;el('bylineLabel').textContent='歌手';
    el('photoChoice').hidden=true;el('file').multiple=false;el('upload').textContent='更换专辑封面';
    for(const [k] of musicColors)el('qm-'+k).value=draft.qqmusic[k];panel.matchPalette();
  }
  function musicCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'square'},1)}
  let musicDefault;
  function musicCover(){if(!musicDefault){const im=new host.Image();im.src=assetUrl('music-cover.jpg');musicDefault=im.decode().then(()=>im)}return musicDefault}
  async function composeMusic(s){
    const m=s.qqmusic,uiFace=journalFonts.modern.stack,cover=await (m.photo?getPhoto(m.photo):musicCover()),src=musicCrop(cover,m.photo?.crop);
    const ty=s.typography,title=s.title.trim()||'在海拔四千米处',artist=s.byline.trim()||s.social.name.trim()||'未知歌手';
    const f=(sz,b=false)=>(b?'600 ':'400 ')+sz+'px '+uiFace;
    const left=64,rx=365,cw=199,ops=[];
    const line=(t,x,y,sz,ink=m.ink,b=false)=>ops.push({type:'text',t,x,y,font:f(sz,b),align:'left',color:[ink,null]});
    const bodyPlan=await composeCustom({...s,font:s.font==='inherit'?'modern':s.font,colors:{...s.colors,body:[m.ink,null],em:[m.accent,null]},typography:{...ty,indent:false},
      customLayout:{margin:0,gap:0,rows:[{cells:[{blocks:[{type:'body',size:13.5}]}]}]}},PW-rx-32);
    const body=bodyPlan.pages[0].ops.filter(o=>o.type==='text');
    const ly=99;
    for(const o of body)ops.push({...o,x:rx+o.x,y:ly+o.y});
    const size=18*ty.title/100;
    let y=80+cw+13,tagX=0;
    for(const {t} of wrap(title,242-26,f(size,true))){line(t,left+3,y+size,size,m.ink,true);measure.font=f(size,true);tagX=left+10+nameMeasure(measure,t).width;y+=size*1.3}
    const tagY=y-size*.96;
    y+=6;for(const {t} of wrap(artist,230,f(12))){line(t,left+3,y+12,12);y+=16}
    const actionY=y+23,footer=Math.max(404,actionY+27,ly+(body.at(-1)?.y||0)+32),height=footer+61;
    ops.unshift({type:'qqmusic',kind:'frame',m,cover,src,height,footer,actionY,tagX,tagY});
    return {style:'qqmusic',family:uiFace,label:title,left:0,right:0,pageGap:0,paper:m.paper,colors:{paper:[m.paper,m.bar]},pages:[{height,left:0,right:0,ops}]};
  }
  function paintMusic(g,o){
    const {m,cover,src,footer,actionY,height}=o,face=journalFonts.modern.stack;g.save();g.lineJoin=g.lineCap='round';g.textAlign='left';
    const txt=(s,x,y,size,c=m.ink,b=false)=>{g.fillStyle=c;g.font=(b?'600 ':'400 ')+size+'px '+face;g.fillText(s,x,y)};
    function shape(path,x,y,scale=1,fill=false,color=m.ink){g.save();g.translate(x,y);g.scale(scale,scale);g.lineWidth=1.55;g.strokeStyle=g.fillStyle=color;if(fill)g.fill(new Path2D(path));else g.stroke(new Path2D(path));g.restore()}
    function rect(x,y,w,h,r,c,stroke=false){g.beginPath();g.roundRect(x,y,w,h,r);if(stroke){g.strokeStyle=c;g.lineWidth=.8;g.stroke()}else{g.fillStyle=c;g.fill()}}
    function circle(x,y,r,c,stroke=false){g.beginPath();g.arc(x,y,r,0,2*Math.PI);if(stroke){g.strokeStyle=c;g.stroke()}else{g.fillStyle=c;g.fill()}}
    function imageAt(x,y,w,r){g.save();g.beginPath();g.roundRect(x,y,w,w,r);g.clip();g.drawImage(cover,src.x,src.y,src.w,src.h,x,y,w,w);g.restore()}
    const ico={search:'M17 10 A7 7 0 1 0 3 10 A7 7 0 1 0 17 10 M15 15L21 21',bell:'M3 18Q5 16 5 11Q5 4 12 4Q19 4 19 11Q19 16 21 18Z M10 21Q12 24 14 21',
      heart:'M12 21C1 13 0 8 4 5Q8 2 12 7Q16 2 20 5C24 8 23 13 12 21Z',download:'M12 2V16M6 10L12 16L18 10M3 16V21H21V16',chat:'M4 3H20Q22 3 22 6V15Q22 18 19 18H12L7 22V18H4Q2 18 2 15V6Q2 3 4 3ZM7 10H7.3M12 10H12.3M17 10H17.3',
      share:'M2 19Q3 9 14 8V3L22 11L14 18V13Q8 13 2 19Z',shuffle:'M2 6H6Q9 6 12 13Q15 19 18 18H22M18 15L22 18L18 21M2 18H6Q8 18 10 14M14 8Q16 5 18 6H22M18 3L22 6L18 9',
      repeat:'M4 11Q4 5 10 5H20M17 2L20 5L17 8M20 13Q20 19 14 19H4M7 16L4 19L7 22',sound:'M2 9H6L12 4V20L6 15H2ZM16 8Q21 12 16 16M19 4Q27 12 19 20',
      prev:'M4 4H6V20H4ZM19 4V20L7 12Z',next:'M18 4H20V20H18ZM5 4L17 12L5 20Z',list:'M2 5H21M2 11H17M2 17H13'};
    const grad=g.createLinearGradient(0,0,720,height);grad.addColorStop(0,m.paper);grad.addColorStop(1,m.bar);g.fillStyle=grad;g.fillRect(0,0,720,height);
    const glow=g.createRadialGradient(183,169,10,183,169,235);glow.addColorStop(0,m.accent+'23');glow.addColorStop(1,m.accent+'00');g.fillStyle=glow;g.fillRect(0,0,720,footer);
    circle(32,20,10,'#ffdc04');shape('M7 0L18 -1Q13 6 11 6L15 14Q19 22 12 24Q4 25 5 18Q5 14 10 13Z',24,11,.72,true,'#14b770');
    txt('QQ音乐',48,26,17);for(const [s,x] of [['推荐',139],['乐馆',187],['听书',234],['我的',282]])txt(s,x,24,11,s==='乐馆'?m.accent:m.ink);
    rect(188,30,18,1.6,1,m.accent);rect(408,8,203,24,12,m.ink+'16');shape(ico.search,417,14,.6);txt('搜索音乐、歌手、专辑、歌词',435,24,9,m.ink+'c9');
    shape(ico.bell,643,13,.7);imageAt(680,9,22,11);circle(700,28,2.4,m.accent);
    rect(340,52,.6,footer-67,0,m.ink+'14');
    const disc=g.createLinearGradient(110,90,308,249);disc.addColorStop(0,'#151618');disc.addColorStop(.42,'#3e4142');disc.addColorStop(.62,'#111213');disc.addColorStop(.8,'#313335');disc.addColorStop(1,'#101011');
    circle(207,179,99,disc);g.lineWidth=.45;for(let r=44;r<99;r+=2.1)circle(207,179,r,r%3>1?'#ffffff19':'#03040566',true);
    imageAt(64,80,199,4);rect(64,80,199,199,4,m.ink+'30',true);
    rect(o.tagX,o.tagY,21,12,2,m.accent,true);txt('HQ',o.tagX+3,o.tagY+9,9,m.accent);
    for(const [icon,x] of [['heart',69],['download',118],['chat',168],['share',218]])shape(ico[icon],x,actionY-8,.78,icon==='heart',icon==='heart'?'#fb637a':m.ink);
    for(let i=0;i<3;i++)circle(268+i*4,actionY,1.25,m.ink);
    txt('歌词',365,75,15,m.accent,true);txt('相关',419,75,14,m.ink+'99');rect(365,84,24,1.9,1,m.accent);
    rect(0,footer,720,.75,0,m.ink+'30');const mid=footer+30;
    shape(ico.shuffle,28,mid-7,.7);shape(ico.prev,76,mid-9,.85,true);
    g.lineWidth=1.65;circle(118,mid,16,m.accent,true);rect(112,mid-7,4,14,2,m.accent);rect(120,mid-7,4,14,2,m.accent);
    shape(ico.next,154,mid-9,.85,true);shape(ico.repeat,192,mid-7,.72);
    txt('01:37',232,mid+3,9);rect(270,mid-1,210,2.4,1,m.ink+'40');rect(270,mid-1,76,2.4,1,m.accent);circle(346,mid,4,'#ffffff');txt('04:28',490,mid+3,9);
    shape(ico.list,565,mid-7,.72);shape(ico.sound,605,mid-8,.75);rect(634,mid-1,58,2.4,1,m.ink+'58');rect(634,mid-1,42,2.4,1,m.accent);circle(676,mid,3.4,m.ink);g.restore();
  }

  function freshGmail(){return {sender:'',address:'',recipient:'',time:'',signature:''}}
  const gmailAssets={
    header: assetUrl('gmail-header.png'),
    toolbar: assetUrl('gmail-toolbar.png'),
    folders: assetUrl('gmail-folders.png'),
    reply: assetUrl('gmail-reply.png'),
    actions: assetUrl('gmail-actions.png'),
    star: assetUrl('gmail-star.png')
  };
  let gmailChrome;
  function gmailControls(){
    const panel=make('div');panel.id='gmFields';panel.hidden=true;el('jjFields').after(panel);
    for(const [key,label,hint] of [
      ['sender','发件人','默认使用当前角色名'],['address','发件邮箱','例如 shen@example.com'],
      ['recipient','收件人','me'],['time','邮件时间','默认使用本地时间'],['signature','信末签名','可留空']
    ]){
      const row=make('label',label),input=make('input');input.id='gm-'+key;
      input.placeholder=hint;input.maxLength=key==='signature'?240:100;
      input.oninput=()=>{draft.gmail[key]=input.value;changed()};row.append(input);panel.append(row);
    }
  }
  function syncGmail(){
    const panel=el('gmFields');if(!panel)return;
    panel.hidden=draft.style!=='gmail';if(panel.hidden)return;
    el('title').previousElementSibling.textContent='邮件主题';el('title').placeholder='填写主题';
    el('socialFields').hidden=true;el('upload').textContent='添加图片附件';
    el('photoChoice').hidden=draft.images.length<2;
    for(const k of Object.keys(draft.gmail))if(el('gm-'+k))el('gm-'+k).value=draft.gmail[k];
  }
  function gmailCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:170/103},1)}
  async function loadGmailChrome(){
    if(!gmailChrome)gmailChrome=Promise.all(Object.entries(gmailAssets).map(async([key,uri])=>{
      const im=new host.Image();im.src=uri;await im.decode();return [key,im];
    })).then(Object.fromEntries).catch(e=>{gmailChrome=null;throw e});
    return gmailChrome;
  }
  function drawGmail(g,o){
    g.save();g.fillStyle=o.color;g.strokeStyle=o.border||o.color;g.lineWidth=.8;
    if(o.kind==='rect'){
      g.beginPath();g.roundRect(o.x,o.y,o.w,o.h,o.r||0);g.fill();if(o.border)g.stroke();
    }else if(o.kind==='clip'){
      g.beginPath();g.roundRect(o.x,o.y,o.w,o.h,[4,4,0,0]);g.clip();
      const c=o.src;g.drawImage(o.im,c.x,c.y,c.w,c.h,o.x,o.y,o.w,o.h);
    }else if(o.kind==='file'){
      g.fillStyle='#d74937';g.beginPath();g.roundRect(o.x,o.y,12,12,1.5);g.fill();
      g.fillStyle='#fff';g.beginPath();g.moveTo(o.x+1.8,o.y+9.6);g.lineTo(o.x+5,o.y+5.6);g.lineTo(o.x+7,o.y+8);g.lineTo(o.x+8.6,o.y+6.5);g.lineTo(o.x+10.5,o.y+9.6);g.fill();
    }
    g.restore();
  }
  async function composeGmail(s){
    const chrome=await loadGmailChrome(),m=s.gmail,ty=s.typography,uiFace=journalFonts.modern.stack;
    const ops=[],left=168,right=700,bodyWidth=right-left,muted='#5f6368',ink='#202124',red='#b3524b';
    const sender=m.sender.trim()||s.social.name.trim()||'我',recipient=m.recipient.trim()||'me';
    const clock=m.time.trim()||new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit'}).format(new Date());
    const font=(size,weight=400)=>weight+' '+size+'px '+uiFace;
    function text(t,x,y,size,color=ink,weight=400,align='left'){ops.push({type:'text',t,x,y,font:font(size,weight),align,color:[color,null]})}
    function fit(t,width,size,weight=400){
      measure.font=font(size,weight);if(nameMeasure(measure,t).width<=width)return t;
      const a=glyphs(t);while(a.length&&nameMeasure(measure,a.join('')+'…').width>width)a.pop();return a.join('')+'…';
    }
    function art(key,x,y,w,h){
      const im=chrome[key];ops.push({type:'photo',im,x,y,w,h,src:{x:0,y:0,w:im.naturalWidth,h:im.naturalHeight}});
    }
    function box(x,y,w,h,color,r=0,border){ops.push({type:'gmail',kind:'rect',x,y,w,h,color,r,border})}
    art('header',0,0,PW,49.4);art('toolbar',0,49.4,PW,52.6);art('folders',0,102,149.5,165);
    const heading=21*ty.title/100;let y=105;
    for(const {t} of wrap(s.title.trim()||'（无主题）',bodyWidth-35,font(heading,600))){text(t,left+5,y+heading,heading,ink,600);y+=heading*1.29}
    art('star',682,109,19,20);y+=19;
    box(left,y,34,34,red,17);text(glyphs(sender)[0],left+17,y+23,16,'#ffffff',500,'center');
    const stamp=fit(clock,142,11);measure.font=font(11);
    const stampLeft=568-nameMeasure(measure,stamp).width;
    const name=fit(sender,160,13,600);text(name,left+45,y+14,13,ink,600);measure.font=font(13,600);
    const addressX=left+50+nameMeasure(measure,name).width;
    if(m.address.trim()&&stampLeft-addressX>22)text(fit('<'+m.address.trim()+'>',stampLeft-addressX-10,11),addressX,y+14,11,muted);
    text('to '+fit(recipient,270,11)+'  ▾',left+45,y+30,11,muted);
    text(stamp,568,y+15,11,muted,400,'right');art('actions',582,y-4,118,32);
    y+=50;
    const draftBody={...s,customLayout:{margin:0,gap:0,rows:[{cells:[{blocks:[{type:'body',size:14,color:ink}]}]}]},
      typography:{...ty,indent:false},font:s.font==='inherit'?'modern':s.font};
    const body=await composeCustom(draftBody,bodyWidth);
    for(const op of body.pages[0].ops)ops.push({...op,x:op.x+left,y:op.y+y});
    const last=body.pages[0].ops.at(-1);
    if(last)y+=last.y+12;
    if(m.signature.trim()){y+=10;for(const {t} of wrap('—— '+m.signature.trim(),bodyWidth,font(14))){text(t,left,y+14,14);y+=22}}
    const photos=await Promise.all(s.images.map(getPhoto));
    if(photos.length){
      y+=18;box(left,y,bodyWidth,1,'#e3e6e8');text(photos.length+(photos.length===1?' Attachment':' Attachments'),left,y+25,13,ink,600);y+=40;
      const gap=9,w=(bodyWidth-2*gap)/3,h=w*103/170;
      for(let i=0;i<photos.length;i++){
        const p=s.images[i],im=photos[i],x=left+(i%3)*(w+gap),top=y+Math.floor(i/3)*(h+49);
        box(x,top,w,h+38,'#fafafa',4,'#dadce0');
        ops.push({type:'gmail',kind:'clip',x,y:top,w,h,im,src:gmailCrop(im,p.crop)});
        ops.push({type:'gmail',kind:'file',x:x+9,y:top+h+8});
        text(fit(p.name||'图片附件',w-36,11,500),x+28,top+h+15,11,ink,500);
        const n=p.blob.size,size=n>=1048576?(n/1048576).toFixed(1)+' MB':n>=1024?Math.round(n/1024)+' KB':n+' B';
        text(size,x+28,top+h+30,10,muted);
      }
      y+=Math.ceil(photos.length/3)*(h+49);
    }
    y+=18;art('reply',left,y,200,42);
    const height=Math.max(286,y+53);box(149,102,.8,height-102,'#e3e6e8');
    return {style:'gmail',family:uiFace,label:s.title,left,right:20,paper:'#ffffff',colors:{paper:['#ffffff',null]},pageGap:0,pages:[{height,left,right:20,ops}]};
  }

  function freshJinjiang(){
    return {book:'',clock:'',start:'1',total:'',paper:'#e8f6ee',bar:'#18856b',ink:'#151b17',accent:'#168568',opacity:26,photo:null};
  }
  const jjColors=[['paper','阅读底色'],['bar','工具栏底色'],['ink','正文字色'],['accent','进度条与分隔线']];
  const jjFields=[['book','书名','text'],['clock','状态栏时间','time'],['start','起始页码','number'],['total','本章总页数','number']];
  function jinjiangControls(){
    const panel=make('div');panel.id='jjFields';panel.hidden=true;el('litFields').after(panel);
    for(const [key,caption,type] of jjFields){
      const row=make('label',caption),input=make('input');row.style.cssText='display:block;margin:8px 0';input.id='jj-'+key;input.type=type;
      if(type==='number'){input.min='1';input.max='999999';input.step='1'}
      if(key==='book'){input.maxLength=100;input.placeholder='填写书名，可留空'}
      if(key==='total')input.placeholder='默认按实际排版计算';
      input.oninput=()=>{draft.jinjiang[key]=input.value;changed()};row.append(input);panel.append(row);
    }
    const colors=make('details');colors.open=true;colors.append(make('summary','阅读页配色'));panel.append(colors);
    for(const [key,caption] of jjColors){
      const row=make('div'),label=make('label',caption),picker=make('input'),hex=make('input');
      row.style.cssText='display:grid;grid-template-columns:1fr 40px 90px;gap:6px;align-items:center;margin:7px 0';
      picker.type='color';picker.id='jj-'+key;picker.style.cssText='height:32px;padding:2px';label.htmlFor=picker.id;
      hex.id='jj-hex-'+key;hex.maxLength=7;hex.setAttribute('aria-label',caption+'色值');
      picker.oninput=()=>{draft.jinjiang[key]=hex.value=picker.value;changed()};
      hex.oninput=()=>{const match=hex.value.trim().match(/^#?([0-9a-f]{6})$/i);if(match){draft.jinjiang[key]=picker.value='#'+match[1].toLowerCase();changed()}};
      hex.onblur=()=>{hex.value=draft.jinjiang[key]};row.append(label,picker,hex);colors.append(row);
    }
    const reset=make('button','恢复晋江绿');reset.onclick=()=>{const base=freshJinjiang();for(const [key] of jjColors)draft.jinjiang[key]=base[key];syncJinjiang();changed()};colors.append(reset);
    const row=make('label','背景图浓度 '),out=make('output'),slider=make('input');row.style.cssText='display:block;margin:10px 0';
    row.id='jj-opacityRow';out.id='jj-opacityVal';slider.id='jj-opacity';slider.type='range';slider.min='0';slider.max='100';slider.step='1';
    slider.oninput=()=>{draft.jinjiang.opacity=Number(slider.value);out.value=slider.value+'%';changed()};row.append(out,slider);panel.append(row);
  }
  function syncJinjiang(){
    const panel=el('jjFields');if(!panel)return;
    const active=draft.style==='jinjiang';panel.hidden=!active;if(!active)return;
    const m=draft.jinjiang;el('title').previousElementSibling.textContent='章节标题';el('title').placeholder='第一章';
    el('socialFields').hidden=true;el('indentRow').hidden=false;
    el('file').multiple=false;el('photoChoice').hidden=true;el('upload').textContent=m.photo?'替换背景图':'上传背景图';
    el('jj-opacityRow').hidden=!m.photo;el('jj-opacity').value=m.opacity;el('jj-opacityVal').value=m.opacity+'%';
    for(const [key] of jjFields)el('jj-'+key).value=m[key];
    for(const [key] of jjColors)el('jj-'+key).value=el('jj-hex-'+key).value=m[key];
  }
  function jinjiangCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:720/1057},1)}
  async function composeJinjiang(s){
    const m=s.jinjiang,ty=s.typography,family=fontFamily(s.font),uiFace=journalFonts.modern.stack;
    const title=s.title.trim()||'第一章',book=m.book.trim().replace(/^《(.*)》$/u,'$1');
    const photo=await getPhoto(m.photo),src=photo?jinjiangCrop(photo,m.photo.crop):null;
    await loadedFonts(family,book+title+s.entries.map(e=>e.text).join(''));
    const left=54,width=PW-2*left,size=22.5*ty.body/100,leading=Math.max(size+4,size*ty.line/100*.88),gap=size*ty.gap/100*1.35;
    const pages=[],heading=32*ty.title/100,clock=m.clock||localTimeValue().slice(11,16);
    let page,y;
    function begin(){page={height:1280,left,right:left,ops:[{type:'jinjiang',kind:'base',clock,photo,src}]};pages.push(page);y=134}
    function space(h){if(y+h>1068)begin()}
    function text(t,x,y,font,align='left',color=m.ink){
      page.ops.push({type:'text',t,x,y,font,align,color:Array.isArray(color)?color:[color,null]});
    }
    begin();
    if(book){const f='400 20px '+uiFace;for(const {t} of wrap('《'+book+'》',width,f)){space(30);text(t,PW/2,y+21,f,'center');y+=30}y+=8}
    const f='550 '+heading+'px '+uiFace;
    for(const {t} of wrap(title,width,f)){space(heading*1.36);text(t,PW/2,y+heading,f,'center');y+=heading*1.36}
    space(43+leading);page.ops.push({type:'jinjiang',kind:'rule',y:y+20});y+=49;
    let pending='',spans=[],marked=false,indentFirst=true;
    function flush(){
      if(!pending)return;
      const font=(marked?'600 ':'400 ')+size+'px '+family;
      for(const {t,dx,newParagraph,offset} of flowLines(pending,width,font,ty.indent?size*2:0,indentFirst)){
        if(newParagraph)y+=gap;
        space(leading);let cursor=offset,x=left+dx;const end=offset+t.length;
        function segment(a,b,color){if(b<=a)return;const str=pending.slice(a,b);text(str,x,y+size,font,'left',color);measure.font=font;x+=nameMeasure(measure,str).width}
        for(const span of spans){if(span.b<=offset)continue;if(span.a>=end)break;
          const a=Math.max(offset,span.a),b=Math.min(end,span.b);segment(cursor,a,m.ink);segment(a,b,span.ink);cursor=b}
        segment(cursor,end,m.ink);y+=leading;
      }pending='';spans=[];
    }
    s.entries.forEach((e,i)=>{
      if(i&&(e.join!=='inline'||marked||e.mark)){flush();indentFirst=e.join!=='line'||marked||e.mark;if(indentFirst)y+=gap}
      const offset=pending.length;for(const span of e.spans||[])spans.push({...span,a:offset+span.a,b:offset+span.b});
      pending+=e.text;marked=e.mark;
    });flush();
    const positive=v=>clamp(Math.trunc(Number(v))||1,1,999999),start=positive(m.start),total=Math.max(start+pages.length-1,positive(m.total));
    pages.forEach((p,i)=>p.ops.push({type:'jinjiang',kind:'progress',current:start+i,total}));
    return {style:'jinjiang',pages,family,left,right:left,paper:m.paper,colors:{paper:[m.paper,null]},pageGap:0,label:title,
      jj:{paper:m.paper,bar:m.bar,ink:m.ink,accent:m.accent,opacity:m.opacity,tools:tumblrTheme(m.bar).fg}};
  }
  function paintJinjiang(g,o,plan){
    const c=plan.jj,face=journalFonts.modern.stack;g.save();g.lineJoin='round';g.lineCap='round';
    function rect(x,y,w,h,r,fill){g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
    function label(t,x,y,size,ink,weight=400,align='center'){g.font=weight+' '+size+'px '+face;g.fillStyle=ink;g.textAlign=align;namePaint(g,t,x,y)}
    const shapes={
      back:'M16 2 L6 12 L16 22',download:'M12 1 V16 M6 10 L12 16 L18 10 M2 15 V22 H22 V15',
      star:'M12 1 L15.4 8.2 L23 9.1 L17.4 14.6 L18.8 22.4 L12 18.5 L5.2 22.4 L6.6 14.6 L1 9.1 L8.6 8.2 Z',
      bookmark:'M5 2 H19 V22 L12 17 L5 22 Z M9 6 H15',bulb:'M8 18 C8 15 4 14 4 9 A8 8 0 1 1 20 9 C20 14 16 15 16 18 L16 20 H8 Z M9 23 H15',
      swap:'M2 6 H22 M7 1 L2 6 L7 11 M17 1 L22 6 L17 11 M2 18 H22 M7 13 L2 18 L7 23 M17 13 L22 18 L17 23',
      phones:'M2 17 V12 A10 10 0 1 1 22 12 V17 M2 14 H5 V23 H3 Q1 23 1 21 V16 Z M22 14 H19 V23 H21 Q23 23 23 21 V16 Z',
      list:'M2 4 H4 M8 4 H23 M2 12 H4 M8 12 H23 M2 20 H4 M8 20 H23',
      wifi:'M1 6 Q12 -2 23 6 M5 10 Q12 4 19 10 M9 14 Q12 11 15 14 M12 17 H12.1'};
    function icon(key,x,y,size){g.save();g.translate(x,y);g.scale(size/24,size/24);g.lineWidth=1.65;g.strokeStyle=c.tools;g.stroke(new Path2D(shapes[key]));g.restore()}
    if(o.kind==='base'){
      g.fillStyle=c.paper;g.fillRect(0,113,720,1057);
      if(o.photo){const b=o.src;g.globalAlpha=clamp(c.opacity/100,0,1);g.drawImage(o.photo,b.x,b.y,b.w,b.h,0,113,720,1057);g.globalAlpha=1}
      rect(0,0,720,113,0,c.bar);rect(0,1170,720,110,0,c.bar);
      label(o.clock,27,28,22,c.tools,600,'left');
      for(let i=0;i<4;i++)rect(594+i*7,28-(6+i*3.4),4.6,6+i*3.4,1.1,c.tools);
      icon('wifi',628,12,23);
      g.strokeStyle=c.tools;g.lineWidth=1.4;g.beginPath();g.roundRect(661,12,33,16,3);g.stroke();rect(663,14,29,12,1.8,c.tools);rect(696,17,2,6,1,c.tools);
      icon('back',25,61,30);icon('download',225,42,33);icon('star',385,42,33);icon('bookmark',539,42,34);
      label('购买＆下载',241,98,19,c.tools);label('已收藏',401,98,19,c.tools);label('书签',556,98,19,c.tools);
      for(let i=0;i<3;i++)rect(657+i*14,72,6.5,6.5,3.25,c.tools);
      g.globalAlpha=.43;for(const x of [159,323,480,630])rect(x,56,1,39,0,c.tools);
      for(const x of [141,286,431,578])rect(x,1200,1,51,0,c.tools);g.globalAlpha=1;
      const tabs=[['Aa','设置',74],['bulb','背景',214],['swap','切换章节',361],['phones','听书',504],['list','目录',648]];
      for(const [key,title,x] of tabs){if(key==='Aa')label('Aa',x,1221,34,c.tools);else icon(key,x-17,1190,34);label(title,x,1251,19,c.tools)}
    }else if(o.kind==='rule'){
      g.globalAlpha=.2;rect(314,o.y,92,3,0,c.accent);g.globalAlpha=1;rect(342,o.y,36,3,0,c.accent);
    }else{
      label('本章进度 '+o.current+'/'+o.total+' 页',360,1106,19,c.ink);
      g.globalAlpha=.18;rect(54,1133,612,5,2.5,c.accent);g.globalAlpha=1;rect(54,1133,Math.max(3,612*o.current/o.total),5,2.5,c.accent);
    }g.restore();
  }

  function randomAo3Counts(){
    const pick=(a,b)=>Math.floor(a+Math.random()*(b-a+1));
    const kudos=pick(32,640),comments=pick(4,92),bookmarks=pick(10,190),hits=kudos*pick(11,18);
    return {kudos:String(kudos),comments:String(comments),bookmarks:String(bookmarks),hits:hits.toLocaleString('en-US')};
  }
  function freshAo3(){
    return {skin:'default',author:'',rating:'Teen And Up Audiences',warning:'No Archive Warnings Apply',category:'M/M',
      fandom:'Original Work',relationship:'',characters:'',tags:'Slow Burn, Hurt/Comfort',
      language:'中文-普通话 國語',published:'',words:'',chapters:'1/1',chapterTitle:'',
      summary:'',beginNote:'',endNote:'',kudosNames:'',...randomAo3Counts()};
  }
  const ao3Themes={
    default:{name:'经典白底红栏 · Default',paper:'#ffffff',barBg:'#990000',barDark:'#760000',barFg:'#ffffff',logoRed:'#990000',markInk:'#990000',ink:'#2a2a2a',heading:'#1a1a1a',muted:'#595959',metaBg:'#f6f6f6',metaBorder:'#dddddd',rule:'#cccccc',link:'#111111',underline:'#777777',pillBg:'#f2f2f2',pillBorder:'#bbbbbb',pillFg:'#333333',kudosBg:'#fafafa',kudosHeart:'#990000',searchBg:'#ffffff',searchFg:'#555555'},
    reversi:{name:'官方夜间皮肤 · Reversi',paper:'#333333',barBg:'#590000',barDark:'#3c0000',barFg:'#eeeeee',logoRed:'#e25a5a',markInk:'#f28585',ink:'#eeeeee',heading:'#ffffff',muted:'#bbbbbb',metaBg:'#262626',metaBorder:'#4f4f4f',rule:'#555555',link:'#eeeeee',underline:'#8c8c8c',pillBg:'#444444',pillBorder:'#666666',pillFg:'#eeeeee',kudosBg:'#2a2a2a',kudosHeart:'#e25a5a',searchBg:'#222222',searchFg:'#bbbbbb'}
  };
  const ao3Ratings=['General Audiences','Teen And Up Audiences','Mature','Explicit','Not Rated'];
  const ao3Warnings=['No Archive Warnings Apply','Creator Chose Not To Use Archive Warnings','Graphic Depictions Of Violence','Major Character Death','Rape/Non-Con','Underage'];
  const ao3Categories=['M/M','F/M','F/F','Gen','Multi','Other'];
  const ao3MetaFields=[
    ['author','作者（Author）','input'],
    ['rating','分级（Rating）','select',ao3Ratings],
    ['warning','警告（Archive Warning）','select',ao3Warnings],
    ['category','性向分类（Category）','select',ao3Categories],
    ['fandom','原作（Fandom，逗号分隔）','input'],
    ['relationship','CP 关系（Relationship，可选）','input'],
    ['characters','角色（Characters，可选）','input'],
    ['tags','附加标签（Additional Tags，逗号分隔）','input'],
    ['language','语言（Language）','input']
  ];
  const ao3StoryFields=[
    ['chapterTitle','章节标题（Chapter Title，可选）','input'],
    ['chapters','章节进度（Chapters，如 1/1 或 3/?）','input'],
    ['published','发布日期（Published）','date'],
    ['words','字数（Words，留空自动统计）','input'],
    ['summary','简介（Summary，可选）','textarea'],
    ['beginNote','篇首附注（Begin Notes，可选）','textarea'],
    ['endNote','篇末附注（End Notes，可选）','textarea']
  ];
  const ao3StatFields=[['kudos','Kudos'],['comments','Comments'],['bookmarks','Bookmarks'],['hits','Hits']];
  function ao3Controls(){
    const panel=make('div');panel.id='ao3Fields';panel.hidden=true;el('kindleFields').after(panel);
    const skinRow=make('label','站点皮肤（Site Skin）'),skinSel=make('select');skinRow.style.cssText='display:block;margin:8px 0';skinSel.id='ao3-skin';
    for(const [k,v] of Object.entries(ao3Themes)){const o=make('option',v.name);o.value=k;skinSel.append(o)}
    skinSel.onchange=()=>{draft.ao3.skin=skinSel.value;changed()};skinRow.append(skinSel);panel.append(skinRow);
    const meta=make('details');meta.open=true;meta.append(make('summary','作品标签与分级'));panel.append(meta);
    for(const [key,caption,tag,opts] of ao3MetaFields){
      const row=make('label',caption),input=make(tag);row.style.cssText='display:block;margin:8px 0';input.id='ao3-'+key;
      if(tag==='select'){for(const v of opts){const o=make('option',v);o.value=v;input.append(o)}}
      else input.maxLength=200;
      if(key==='relationship')input.placeholder='例如：Character A/Character B';
      if(key==='characters')input.placeholder='例如：Character A, Character B';
      input[tag==='select'?'onchange':'oninput']=()=>{draft.ao3[key]=input.value;changed()};row.append(input);meta.append(row);
    }
    const story=make('details');story.append(make('summary','简介、章节与作者附注'));panel.append(story);
    for(const [key,caption,tag] of ao3StoryFields){
      const row=make('label',caption),input=make(tag==='date'?'input':tag);row.style.cssText='display:block;margin:8px 0';input.id='ao3-'+key;
      if(tag==='date')input.type='date';
      if(tag==='textarea')input.rows=3;
      if(key==='words')input.placeholder='留空自动按正文统计';
      if(key==='summary')input.placeholder='留空则不显示 Summary 区块';
      if(key==='beginNote')input.placeholder='留空则不显示篇首 Notes';
      if(key==='endNote')input.placeholder='留空则不显示篇末 Notes';
      input.oninput=()=>{draft.ao3[key]=input.value;changed()};row.append(input);story.append(row);
    }
    const stats=make('details');stats.append(make('summary','底部数据与 Kudos'));panel.append(stats);
    const randBtn=make('button','随机一组数据');randBtn.style.margin='4px 0 6px';
    randBtn.onclick=()=>{Object.assign(draft.ao3,randomAo3Counts());syncAo3();changed()};stats.append(randBtn);
    const grid=make('div');grid.className='pagerInputs';
    for(const [key,caption] of ao3StatFields){
      const row=make('label',caption),input=make('input');input.id='ao3-'+key;input.maxLength=12;
      input.oninput=()=>{draft.ao3[key]=input.value;changed()};row.append(input);grid.append(row);
    }
    stats.append(grid);
    const knRow=make('label','Kudos 读者名单（逗号分隔，可选）'),knIn=make('input');knRow.style.cssText='display:block;margin:8px 0';
    knIn.id='ao3-kudosNames';knIn.placeholder='例如：nightowl, stardust, ink_drinker';
    knIn.oninput=()=>{draft.ao3.kudosNames=knIn.value;changed()};knRow.append(knIn);stats.append(knRow);
  }
  function syncAo3(){
    const panel=el('ao3Fields');if(!panel)return;
    const active=draft.style==='ao3';panel.hidden=!active;if(!active)return;
    el('upload').parentElement.hidden=true;el('ab-slotRow').previousElementSibling.hidden=true;
    el('byline').hidden=el('bylineLabel').hidden=true;
    const m=draft.ao3;
    el('title').previousElementSibling.textContent='作品标题';el('title').placeholder='Untitled Work';
    el('socialFields').hidden=true;el('indentRow').hidden=false;
    el('ao3-skin').value=ao3Themes[m.skin]?m.skin:'default';
    for(const [key] of ao3MetaFields)el('ao3-'+key).value=m[key]??'';
    el('ao3-author').placeholder=taobaoCharacter||draft.social.name||'Anonymous';
    for(const [key] of ao3StoryFields)el('ao3-'+key).value=m[key]??'';
    for(const [key] of ao3StatFields)el('ao3-'+key).value=m[key]??'';
    el('ao3-kudosNames').value=m.kudosNames??'';
  }
  function ao3WordCount(entries){
    const raw=entries.map(e=>e.text).join(' ');
    const tokens=raw.match(/[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]|[^\s\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+/g);
    return tokens?tokens.length:0;
  }
  async function composeAo3(s){
    const m=s.ao3,t=ao3Themes[m.skin]||ao3Themes.default;
    const sans='"Lucida Grande", "Lucida Sans Unicode", Verdana, "PingFang SC", "Microsoft YaHei", sans-serif';
    const serif='Georgia, "Times New Roman", "Songti SC", SimSun, serif';
    const bodyFace=fontFamily(s.font);
    const font=(size,weight=400,face=sans)=>weight+' '+size+'px '+face;
    const ops=[],block=(kind,x,y,data={})=>ops.push({type:'ao3',kind,x,y,...data});
    const text=(str,x,y,f,color=t.ink,align='left')=>ops.push({type:'text',t:str,x,y,font:f,color:Array.isArray(color)?color:[color,null],align});
    const rule=(x,y,x2,color=t.rule,weight=1)=>ops.push({type:'line',x,y,x2,y2:y,color,weight});
    const title=s.title.trim()||'Untitled Work',author=m.author.trim()||taobaoCharacter||s.social.name.trim()||'Anonymous';
    await loadedFonts(bodyFace,title+author+m.chapterTitle+m.summary+m.beginNote+m.endNote+s.entries.map(e=>e.text).join(''));
    block('masthead',0,0);
    block('topactions',28,96,{w:664});
    const boxX=28,boxW=664,boxTop=136;
    const boxIdx=ops.length;block('metabox',boxX,boxTop,{w:boxW,h:0});
    const chapStr=m.chapters.trim()||'1/1';
    const chapParts=chapStr.split('/');
    const completed=chapParts.length===2&&chapParts[1].trim()!=='?'&&Number(chapParts[0])>0&&Number(chapParts[0])>=Number(chapParts[1]);
    block('symbols',boxX+boxW-66,boxTop+14,{rating:m.rating,category:m.category,warning:m.warning,completed});
    const labelX=boxX+16,valX=boxX+164,narrowW=boxX+boxW-78-valX,wideW=boxX+boxW-18-valX;
    const symClearY=boxTop+74;
    let my=boxTop+18;
    const splitTags=v=>v.split(/[,，\n]+/).map(x=>x.trim()).filter(Boolean);
    function drawTagRow(label,items,bold=false){
      if(!items.length)return;
      const lf=font(12.5,700),vf=font(12.5,bold?700:400);
      text(label,labelX,my+13,lf,t.heading);
      measure.font=vf;const commaW=measure.measureText(', ').width;
      let cx=valX,cy=my;
      const rowLim=yy=>yy<symClearY?narrowW:wideW;
      items.forEach((tag,idx)=>{
        const sep=idx<items.length-1;
        const limit=rowLim(cy);
        const tw=measure.measureText(tag).width;
        if(cx>valX&&cx-valX+tw+(sep?commaW:0)>limit){cx=valX;cy+=20}
        const avail=rowLim(cy);
        if(tw<=avail){
          text(tag,cx,cy+13,vf,t.link);
          rule(cx,cy+15.5,cx+tw,t.underline,.75);
          cx+=tw;
        }else{
          let first=true;
          for(const {t:seg} of wrap(tag,avail,vf)){
            if(!first){cx=valX;cy+=20}
            first=false;
            text(seg,cx,cy+13,vf,t.link);
            measure.font=vf;const sw=measure.measureText(seg).width;
            rule(cx,cy+15.5,cx+sw,t.underline,.75);
            cx+=sw;
          }
        }
        if(sep){
          if(cx-valX+commaW>rowLim(cy)){cx=valX;cy+=20}
          text(', ',cx,cy+13,font(12.5,400),t.muted);cx+=commaW;
        }
      });
      my=cy+24;
    }
    drawTagRow('Rating:',[m.rating||'Not Rated']);
    drawTagRow('Archive Warning:',[m.warning||'No Archive Warnings Apply'],true);
    drawTagRow('Category:',[m.category||'Gen']);
    drawTagRow('Fandom:',splitTags(m.fandom.trim()||'Original Work'));
    drawTagRow('Relationship:',splitTags(m.relationship||''));
    drawTagRow('Characters:',splitTags(m.characters||''));
    drawTagRow('Additional Tags:',splitTags(m.tags||''));
    const lang=m.language.trim()||'English';
    text('Language:',labelX,my+13,font(12.5,700),t.heading);
    text(lang,valX,my+13,font(12.5,400),t.ink);
    my+=24;
    const pub=m.published||localTimeValue().slice(0,10);
    const wordsVal=m.words.trim()||ao3WordCount(s.entries).toLocaleString('en-US');
    const statPairs=[['Published:',pub],['Words:',wordsVal],['Chapters:',chapStr]];
    if(m.comments.trim())statPairs.push(['Comments:',m.comments.trim()]);
    if(m.kudos.trim())statPairs.push(['Kudos:',m.kudos.trim()]);
    if(m.bookmarks.trim())statPairs.push(['Bookmarks:',m.bookmarks.trim()]);
    if(m.hits.trim())statPairs.push(['Hits:',m.hits.trim()]);
    text('Stats:',labelX,my+13,font(12.5,700),t.heading);
    let sx=valX,sy=my;const sf=font(12,400),sbf=font(12,600);
    for(const [k,v] of statPairs){
      measure.font=sf;const kw=measure.measureText(k+' ').width;
      measure.font=sbf;const vw=measure.measureText(v).width;
      const pw=kw+vw;
      const lim=sy<symClearY?narrowW:wideW;
      if(sx>valX&&sx-valX+pw>lim){sx=valX;sy+=19}
      text(k,sx,sy+13,sf,t.muted);
      text(v,sx+kw,sy+13,sbf,t.ink);
      sx+=pw+14;
    }
    my=Math.max(symClearY+4,sy+24);
    ops[boxIdx].h=my+6-boxTop;
    let y=boxTop+ops[boxIdx].h+34;
    const titleSize=28*s.typography.title/100;
    const titleFace=s.font==='inherit'?serif:bodyFace;
    const titleF=font(titleSize,500,titleFace);
    for(const {t:line} of wrap(title,616,titleF)){text(line,PW/2,y+titleSize,titleF,t.heading,'center');y+=titleSize*1.32}
    y+=8;
    const authF=font(15.5,400,serif);measure.font=authF;const aw=Math.min(540,measure.measureText(author).width);
    text(author,PW/2,y+15.5,authF,t.link,'center');
    rule(PW/2-aw/2,y+18.5,PW/2+aw/2,t.underline,.8);
    y+=34;
    const prefX=48,prefW=624;
    function drawPreface(heading,content,extraItalic=''){
      text(heading,prefX,y+15,font(15,400,serif),t.heading);
      rule(prefX,y+21,prefX+prefW,t.rule,.8);
      y+=32;
      const pf=font(14.5,400,bodyFace);
      if(content){
        for(const {t:line,newParagraph} of flowLines(content,prefW-30,pf)){
          if(newParagraph)y+=10;
          text(line,prefX+18,y+14.5,pf,t.ink);y+=23;
        }
      }
      if(extraItalic){
        y+=content?4:0;
        text(extraItalic,prefX+18,y+13.5,'italic 400 13px '+serif,t.muted);y+=22;
      }
      y+=14;
    }
    if(m.summary.trim())drawPreface('Summary:',m.summary.trim());
    if(m.beginNote.trim())drawPreface('Notes:',m.beginNote.trim(),m.endNote.trim()?'(See the end of the work for more notes.)':'');
    else if(m.endNote.trim())drawPreface('Notes:','','(See the end of the work for notes.)');
    if(m.chapterTitle.trim()){
      y+=4;const cf=font(19,500,titleFace);
      for(const {t:line} of wrap(m.chapterTitle.trim(),600,cf)){text(line,PW/2,y+19,cf,t.heading,'center');y+=27}
      y+=10;
    }
    rule(180,y,540,t.rule,.8);y+=26;
    const left=48,width=624,body=17.5*s.typography.body/100;
    const leading=Math.max(body+6,body*s.typography.line/100),gap=body*s.typography.gap/100;
    const bodyText=(str,x,yy,f,color)=>{
      if(Array.isArray(color)){
        const safe=c=>/^#[0-9a-f]{6}$/i.test(c)&&tumblrTheme(t.paper).contrast(c)>=4.5?c:t.ink;
        color=[safe(color[0]),color[1]?safe(color[1]):null];
      }
      text(str,x,yy,f,color);
    };
    if(s.entries.length){
      y=layoutArticleBody(s.entries,{y,left,width,fontSize:body,bodyFace,leading,gap,ink:t.ink,markColor:t.markInk,indent:s.typography.indent?body*2:0,text:bodyText});
    }else{
      text('Highlight excerpts in chat to render the work text here…',PW/2,y+24,font(15,400,bodyFace),t.muted,'center');
      y+=60;
    }
    if(m.endNote.trim()){
      y+=24;drawPreface('Notes:',m.endNote.trim());
    }
    y+=20;rule(28,y,692,t.rule,1);y+=16;
    block('bottomactions',28,y,{w:664,comments:m.comments.trim()||'0'});
    y+=44;
    const names=splitTags(m.kudosNames||'');
    const showNames=names.length?names:['nightowl','stardust','ink_drinker'];
    const rawKudos=m.kudos.trim()?Number(String(m.kudos).replace(/,/g,'')):NaN;
    const guests=Number.isFinite(rawKudos)?Math.max(0,rawKudos-showNames.length):18;
    const kTop=y,kIdx=ops.length;
    block('kudosbox',28,kTop,{w:664,h:0});
    const kf=font(12.5,400),kx0=74,kw=604;
    let kx=kx0,ky=kTop+14;
    measure.font=kf;const cW=measure.measureText(', ').width;
    showNames.forEach((n,idx)=>{
      const nw=measure.measureText(n).width;
      const tail=idx<showNames.length-1?', ':' ';
      if(kx>kx0&&kx-kx0+nw+cW>kw){kx=kx0;ky+=20}
      text(n,kx,ky+12.5,kf,t.link);
      rule(kx,ky+14.8,kx+nw,t.underline,.75);
      kx+=nw;
      if(tail===', '){text(', ',kx,ky+12.5,kf,t.muted);kx+=cW}
      else{kx+=measure.measureText(' ').width}
    });
    const suffix=(guests>0?'and '+guests+' guests ':'')+'left kudos on this work!';
    for(const word of suffix.split(' ')){
      const ww=measure.measureText(word+' ').width;
      if(kx>kx0&&kx-kx0+ww>kw){kx=kx0;ky+=20}
      text(word+' ',kx,ky+12.5,kf,t.ink);kx+=ww;
    }
    ops[kIdx].h=Math.max(44,ky+26-kTop);
    y=kTop+ops[kIdx].h+22;
    block('footer',0,y,{h:36});y+=36;
    return {pages:[{height:Math.ceil(y),left,right:left,ops}],style:'ao3',paper:t.paper,colors:{paper:[t.paper,null]},family:bodyFace,theme:t,left,right:left,label:title,pageGap:0};
  }
  function paintAo3(g,o,t){
    const sans='"Lucida Grande", "Lucida Sans Unicode", Verdana, "PingFang SC", "Microsoft YaHei", sans-serif';
    const serif='Georgia, "Times New Roman", "Songti SC", SimSun, serif';
    g.save();g.translate(o.x,o.y);g.lineCap='round';g.lineJoin='round';
    function box(x,y,w,h,r,fill,stroke,lw=1){
      g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke()}
    }
    function lbl(txt,x,y,sz,color,wt=400,face=sans,align='left',max=PW){
      g.font=wt+' '+sz+'px '+face;g.fillStyle=color;g.textAlign=align;g.fillText(txt,x,y,max);
    }
    function pill(txt,x,y,h=25){
      g.font='400 12px '+sans;const w=g.measureText(txt).width+18;
      box(x,y,w,h,4,t.pillBg,t.pillBorder,.9);
      lbl(txt,x+w/2,y+16.5,12,t.pillFg,400,sans,'center');
      return w;
    }
    if(o.kind==='masthead'){
      box(0,0,720,46,0,t.paper);
      // Stylized crimson AO3 emblem
      g.save();g.translate(22,8);g.strokeStyle=t.logoRed;g.lineWidth=2.4;
      g.beginPath();g.arc(14,15,10.5,0,Math.PI*2);g.stroke();
      g.beginPath();g.moveTo(4,24);g.lineTo(14,4);g.lineTo(24,24);g.stroke();
      g.beginPath();g.moveTo(8,18);g.lineTo(20,18);g.stroke();
      g.restore();
      lbl('Archive of Our Own',56,30,20,t.logoRed,400,serif);
      const bw=g.measureText('Archive of Our Own').width;
      lbl('beta',56+bw+6,21,10.5,t.muted,400,sans);
      lbl('Log In',692,28,12.5,t.muted,400,sans,'right');
      // Classic crimson nav bar
      const grad=g.createLinearGradient(0,46,0,84);grad.addColorStop(0,t.barBg);grad.addColorStop(1,t.barDark);
      box(0,46,720,38,0,grad);
      let nx=26;
      for(const item of ['Fandoms','Browse','Search','About']){
        lbl(item,nx,70,13,t.barFg,400,sans);nx+=g.measureText(item).width+22;
      }
      box(506,54,136,22,11,t.searchBg);lbl('Search',518,69,11.5,t.searchFg,400,sans);
      box(648,54,50,22,11,'#ffffff26','#ffffff55',.9);lbl('Search',673,69,11.5,t.barFg,400,sans,'center');
    }else if(o.kind==='topactions'){
      const buttons=['Entire Work','Chapter Index','Bookmark','Download ▾'];
      g.font='400 12px '+sans;
      const widths=buttons.map(b=>g.measureText(b).width+18);
      let x=o.w-widths.reduce((a,b)=>a+b,0)-(buttons.length-1)*6;
      buttons.forEach(b=>{x+=pill(b,x,0)+6});
    }else if(o.kind==='metabox'){
      box(0,0,o.w,o.h,2,t.metaBg,t.metaBorder,1);
    }else if(o.kind==='symbols'){
      const s=24,gap=2;
      // 1. Rating (top-left)
      const rMap={'General Audiences':['#77a50a','G'],'Teen And Up Audiences':['#e8c509','T'],'Mature':['#ec8615','M'],'Explicit':['#990000','E']};
      const rInfo=rMap[o.rating];
      if(rInfo){box(0,0,s,s,2,rInfo[0]);lbl(rInfo[1],s/2,17.5,16,'#ffffff',700,sans,'center')}
      else{box(0,0,s,s,2,'#efefef','#cccccc',1)}
      // 2. Category (top-right)
      const cx=s+gap;
      if(o.category==='Multi'){
        box(cx,0,s/2,s/2,0,'#77a50a');box(cx+s/2,0,s/2,s/2,0,'#336699');
        box(cx,s/2,s/2,s/2,0,'#800080');box(cx+s/2,s/2,s/2,s/2,0,'#c92a55');
        box(cx,0,s,s,2,null,'#00000022',.8);
      }else{
        const cBg={'M/M':'#336699','F/M':'#800080','F/F':'#c92a55','Gen':'#77a50a','Other':'#666666'}[o.category]||'#77a50a';
        box(cx,0,s,s,2,cBg);
        g.strokeStyle='#ffffff';g.fillStyle='#ffffff';g.lineWidth=1.7;
        if(o.category==='M/M'){
          g.beginPath();g.arc(cx+8.5,14.5,4,0,Math.PI*2);g.stroke();
          g.beginPath();g.moveTo(cx+11.5,11.5);g.lineTo(cx+15,8);g.moveTo(cx+12,8);g.lineTo(cx+15,8);g.lineTo(cx+15,11);g.stroke();
          g.beginPath();g.arc(cx+14.5,16,3.8,0,Math.PI*2);g.stroke();
          g.beginPath();g.moveTo(cx+17.2,13.2);g.lineTo(cx+20.5,10);g.moveTo(cx+17.8,10);g.lineTo(cx+20.5,10);g.lineTo(cx+20.5,12.7);g.stroke();
        }else if(o.category==='F/M'){
          g.beginPath();g.arc(cx+8.5,10.5,3.8,0,Math.PI*2);g.stroke();
          g.beginPath();g.moveTo(cx+8.5,14.3);g.lineTo(cx+8.5,19.5);g.moveTo(cx+6,17.2);g.lineTo(cx+11,17.2);g.stroke();
          g.beginPath();g.arc(cx+15.5,14.5,3.8,0,Math.PI*2);g.stroke();
          g.beginPath();g.moveTo(cx+18.2,11.8);g.lineTo(cx+21,9);g.moveTo(cx+18.3,9);g.lineTo(cx+21,9);g.lineTo(cx+21,11.7);g.stroke();
        }else if(o.category==='F/F'){
          for(const dx of [8.5,15.5]){
            g.beginPath();g.arc(cx+dx,10,3.7,0,Math.PI*2);g.stroke();
            g.beginPath();g.moveTo(cx+dx,13.7);g.lineTo(cx+dx,19.5);g.moveTo(cx+dx-2.4,17);g.lineTo(cx+dx+2.4,17);g.stroke();
          }
        }else if(o.category==='Gen'){
          g.beginPath();g.arc(cx+s/2,s/2,6.2,0,Math.PI*2);g.stroke();
          g.beginPath();g.arc(cx+s/2,s/2,2.4,0,Math.PI*2);g.fill();
        }else{lbl('?',cx+s/2,17.5,16,'#ffffff',700,sans,'center')}
      }
      // 3. Archive Warning (bottom-left)
      const wy=s+gap;
      if(o.warning==='No Archive Warnings Apply'){
        box(0,wy,s,s,2,t.paper,t.metaBorder,1);
      }else if(o.warning==='Creator Chose Not To Use Archive Warnings'){
        box(0,wy,s,s,2,'#d49a2a');lbl('?',s/2,wy+17.5,16,'#ffffff',700,sans,'center');
      }else{
        box(0,wy,s,s,2,'#990000');lbl('!',s/2,wy+17.5,16,'#ffffff',700,sans,'center');
      }
      // 4. Completion status (bottom-right)
      if(o.completed){
        box(cx,wy,s,s,2,'#77a50a');
        g.strokeStyle='#ffffff';g.lineWidth=2.5;g.beginPath();g.moveTo(cx+5.5,wy+12.5);g.lineTo(cx+10,wy+17);g.lineTo(cx+18.5,wy+7.5);g.stroke();
      }else{
        box(cx,wy,s,s,2,'#336699');
        g.strokeStyle='#ffffff';g.lineWidth=2.1;g.beginPath();g.arc(cx+s/2,wy+s/2,6.5,-Math.PI/2,Math.PI*.65);g.stroke();
        g.fillStyle='#ffffff';g.beginPath();g.arc(cx+s/2,wy+s/2,2,0,Math.PI*2);g.fill();
      }
    }else if(o.kind==='bottomactions'){
      const buttons=['↑ Top','Kudos ♥','Bookmark','Comments ('+o.comments+')'];
      g.font='400 12px '+sans;
      const widths=buttons.map(b=>g.measureText(b).width+18);
      let x=o.w-widths.reduce((a,b)=>a+b,0)-(buttons.length-1)*6;
      buttons.forEach(b=>{x+=pill(b,x,0)+6});
    }else if(o.kind==='kudosbox'){
      box(0,0,o.w,o.h,3,t.kudosBg,t.metaBorder,.9);
      g.save();g.translate(14,12);g.fillStyle=t.kudosHeart;
      const hp=new Path2D('M11 20 C8 16.5 1 12.5 1 6.5 C1 1.5 7.5 1 11 5.2 C14.5 1 21 1.5 21 6.5 C21 12.5 14 16.5 11 20 Z');
      g.fill(hp);g.restore();
    }else if(o.kind==='footer'){
      box(0,0,720,4,0,t.barBg);
      lbl('Archive of Our Own · Organization for Transformative Works',360,24,11,t.muted,400,sans,'center');
    }
    g.restore();
  }

  function freshKindle(){return {start:'1',total:'',clock:'',battery:'92'}}
  const kindleFields=[['start','起始页码','number'],['total','全书页数','number'],['clock','状态栏时间','time'],['battery','电量（%）','number']];
  function kindleControls(){
    const panel=make('div');panel.id='kindleFields';panel.hidden=true;el('tumblrFields').after(panel);
    for(const [key,caption,type] of kindleFields){
      const row=make('label',caption),input=make('input');row.style.cssText='display:block;margin:8px 0';input.id='kd-'+key;input.type=type;
      if(type==='number'){input.min=key==='battery'?'0':'1';input.max=key==='battery'?'100':'999999';input.step='1'}
      if(key==='total')input.placeholder='默认按排版后的页数计算';
      input.oninput=()=>{draft.kindle[key]=input.value;changed()};row.append(input);panel.append(row);
    }
  }
  function syncKindle(){
    const panel=el('kindleFields');if(!panel)return;
    const active=draft.style==='kindle';panel.hidden=!active;
    el('upload').parentElement.hidden=active;
    el('ab-slotRow').previousElementSibling.hidden=active;
    if(!active)return;
    el('title').previousElementSibling.textContent='章节标题';el('title').placeholder='第一章';
    el('socialFields').hidden=true;el('indentRow').hidden=false;
    for(const [key] of kindleFields)el('kd-'+key).value=draft.kindle[key];
  }
  let kindleFramePromise;
  function kindleFrame(){
    if(!kindleFramePromise){
      const image=new host.Image();image.src=assetUrl('kindle-frame.jpg');
      kindleFramePromise=image.decode().then(()=>image).catch(error=>{kindleFramePromise=null;throw error});
    }
    return kindleFramePromise;
  }
  async function composeKindle(s){
    const frame=await kindleFrame(),m=s.kindle,ty=s.typography;
    const title=s.title.trim()||'第一章',ink='#191816';
    const serif='"Songti SC","SimSun","Noto Serif CJK SC","Source Han Serif SC",serif';
    const family=s.font==='inherit'?serif:fontFamily(s.font);
    await loadedFonts(family,title+s.entries.map(e=>e.text).join(''));
    const height=PW*1442/1080,left=86,width=PW-2*left;
    const fontSize=18.7*ty.body/100,leading=Math.max(fontSize+3,fontSize*ty.line/100),gap=fontSize*ty.gap/100;
    const heading=30*ty.title/100,headingFont='400 '+heading+'px '+family;
    const pages=[],clock=m.clock||localTimeValue().slice(11,16);
    const num=(value,min,max,fallback)=>value===''||!Number.isFinite(Number(value))?fallback:clamp(Math.round(Number(value)),min,max);
    const battery=num(m.battery,0,100,92),start=num(m.start,1,999999,1);
    let page,y;
    function begin(){
      page={height,left,right:left,ops:[{type:'kindle',kind:'frame',frame,height,clock,battery}]};pages.push(page);y=136;
    }
    function space(h){if(y+h>780)begin()}
    function text(t,x,y,font,align='left'){page.ops.push({type:'text',t,x,y,font,align,color:[ink,null]})}
    begin();
    for(const {t} of wrap(title,width,headingFont)){space(heading*1.4);text(t,360,y+heading,headingFont,'center');y+=heading*1.4}
    space(42+leading);page.ops.push({type:'kindle',kind:'ornament',y:y+19});y+=57;
    let block='',marks=false;
    function flush(){
      if(!block)return;
      const f=(marks?'600 ':'400 ')+fontSize+'px '+family;
      for(const {t,dx,newParagraph} of flowLines(block,width,f,ty.indent?2*fontSize:0)){
        if(newParagraph)y+=gap;
        space(leading);text(t,left+dx,y+fontSize,f);y+=leading;
      }
      block='';y+=gap;
    }
    for(const entry of s.entries){
      if(entry.join!=='inline'||entry.mark||marks)flush();
      block+=entry.text;marks=entry.mark;
    }flush();
    const total=Math.max(start+pages.length-1,num(m.total,1,999999,1));
    const footer=title.replace(/\s+/g,' '),footerFont='400 16px '+family;
    const short=wrap(footer,316,footerFont)[0]?.t||'';
    pages.forEach((p,i)=>{p.ops.push({type:'kindle',kind:'footer',label:short+(short.length<footer.length?'…':''),font:footerFont,counter:(start+i)+' / '+total})});
    return {style:'kindle',pages,family,left,right:left,paper:'transparent',colors:{paper:['transparent',null]},pageGap:12,label:title};
  }
  function paintKindle(g,o){
    g.save();const ink='#191816';
    function label(t,x,y,font,align='left'){g.fillStyle=ink;g.font=font;g.textAlign=align;namePaint(g,t,x,y)}
    if(o.kind==='frame'){
      g.beginPath();g.roundRect(0,0,PW,o.height,51);g.clip();
      g.drawImage(o.frame,0,0,PW,o.height);
      const f='500 15px '+journalFonts.modern.stack;
      label('Kindle',86,88,f);label(o.clock,360,88,f,'center');label(o.battery+'%',609,88,f,'right');
      g.strokeStyle=ink;g.lineCap='round';g.lineWidth=1.8;
      const wx=609-nameMeasure(g,o.battery+'%').width-20;
      g.save();g.translate(wx,75);g.stroke(new Path2D('M0 3 Q8 -3 16 3 M3 6 Q8 2 13 6 M6 9 Q8 7 10 9'));g.fillStyle=ink;g.beginPath();g.arc(8,11.2,1.2,0,Math.PI*2);g.fill();g.restore();
      g.strokeStyle=ink;g.lineWidth=1;g.beginPath();g.roundRect(615,76,24,12,2);g.stroke();g.fillStyle=ink;g.fillRect(640,79,2,6);g.fillRect(617,78,20*o.battery/100,8);
    }else if(o.kind==='ornament'){
      g.strokeStyle='#68645e';g.lineWidth=.8;g.beginPath();g.moveTo(283,o.y);g.lineTo(339,o.y);g.moveTo(381,o.y);g.lineTo(437,o.y);g.stroke();
      g.fillStyle='#615c56';for(const x of [338,382]){g.beginPath();g.ellipse(x,o.y,2,1.2,0,0,Math.PI*2);g.fill()}
      g.translate(360,o.y);for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,-4.1,1.1,2.6,0,0,Math.PI*2);g.fill()}
    }else{
      label(o.label,86,810,o.font);label(o.counter,634,810,o.font,'right');
    }g.restore();
  }

  function freshAppleBook(){
    return {page:'#f8f7f8',card:'#faf9f9',bar:'#f8f7f8',handle:'',time:'',notes:'2,348',tags:'',hero:null,first:null,second:null,third:null};
  }
  function buildAppleSlots(){
    const row=make('label','图片位置'),select=make('select');row.id='ab-slotRow';row.hidden=true;select.id='ab-slot';
    for(const [key,name] of [['hero','横幅首图'],['first','文末配图 1'],['second','文末配图 2'],['third','文末配图 3']]){
      const opt=make('option',name);opt.value=key;select.append(opt);
    }
    select.onchange=()=>photoUI();row.append(select);el('upload').parentElement.before(row);
  }
  function appleSlot(){return el('ab-slot')?.value||'hero'}
  function appleCrop(im,c,slot){
    return cropBox(im,{...newCrop(),...c,mode:'free',aspect:slot==='hero'?490/181:160/126},1);
  }
  async function composeAppleBook(s){
    const m=s.applebook,theme={};for(const [key] of tumblrSurfaces)theme[key]=tumblrTheme(m[key]);
    const family=fontFamily(s.font),left=182,width=485,ops=[];
    const block=(kind,x,y,data={})=>ops.push({type:'applebook',kind,x,y,...data});
    const text=(t,x,y,font,color)=>ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align:'left'});
    const name=m.handle.trim()||s.social.name.trim()||'酒馆',slots=['hero','first','second','third'];
    const [avatar,...photos]=await Promise.all([s.social.avatar,...slots.map(k=>m[k])].map(getPhoto));
    await loadedFonts(family,s.title+s.entries.map(e=>e.text).join(''));
    const stamp=m.time?new Date(m.time):new Date(),clock=localTimeValue(stamp).slice(11,16);
    const day=(stamp.getMonth()+1)+'月'+stamp.getDate()+'日周'+'日一二三四五六'[stamp.getDay()];
    block('tablet',0,0,{clock,day,height:0});
    block('author',180,130,{avatar,name,date:stamp.toLocaleDateString('en-US',{month:'short',day:'numeric'})});
    let y=191;
    function photo(i,x,y,w,h){block('photo',x,y,{w,h,im:photos[i],src:appleCrop(photos[i],m[slots[i]].crop,slots[i])})}
    if(photos[0]){photo(0,179,y,490,181);y+=196}
    if(s.title.trim()){
      const size=22*s.typography.title/100,f='600 '+size+'px '+family;
      for(const {t} of wrap(s.title.trim(),width,f)){text(t,left,y+size,f,theme.card.fg);y+=size*1.35}y+=7;
    }
    const size=15.4*s.typography.body/100;
    const bodyText=(t,x,y,font,color)=>{
      const safe=c=>/^#[a-f0-9]{6}$/i.test(c)&&theme.card.contrast(c)>=4.5?c:theme.card.fg;
      text(t,x,y,font,Array.isArray(color)?[safe(color[0]),color[1]?safe(color[1]):null]:color);
    };
    y=layoutArticleBody(s.entries,{y,left,width,fontSize:size,bodyFace:family,leading:Math.max(size+4,size*s.typography.line/100*.95),gap:size*s.typography.gap/100*1.75,ink:theme.card.fg,text:bodyText});
    const gallery=[1,2,3].filter(i=>photos[i]);
    if(gallery.length){
      y+=17;gallery.forEach((slot,index)=>photo(slot,179+165*index,y,160,126));y+=126;
    }
    const tags=[...new Set(m.tags.split(/[,，#\n]+/).map(t=>t.trim()).filter(Boolean))];
    if(tags.length){
      const f='400 14px '+journalFonts.modern.stack;measure.font=f;let x=left;y+=23;
      for(const tag of tags){
        for(const {t} of wrap('#'+tag,width,f)){
          measure.font=f;const w=nameMeasure(measure,t).width;
          if(x>left&&x+w>left+width){x=left;y+=20}
          text(t,x,y+14,f,theme.card.muted);x+=w+12;
        }
      }y+=19;
    }
    const footY=Math.max(y+28,505);block('footer',left,footY,{notes:m.notes.trim()||'0'});
    const height=Math.ceil(footY+89);ops[0].height=height;
    return {pages:[{height,left,right:50,ops}],style:'applebook',theme,paper:'transparent',colors:{paper:['transparent',null]},family,left,right:50,label:s.title||name,pageGap:0};
  }
  function paintAppleBook(g,o,theme){
    const {page,card,bar}=theme,uiFace=journalFonts.modern.stack;
    g.save();g.translate(o.x,o.y);g.lineCap='round';g.lineJoin='round';
    function box(x,y,w,h,r,fill){g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
    function label(t,x,y,size,color,weight=400,face=uiFace,max=720){
      g.font=weight+' '+size+'px '+face;g.textAlign='left';g.fillStyle=color;namePaint(g,t,x,y,max);return Math.min(max,nameMeasure(g,t).width);
    }
    const shapes={
      home:'M2 10 L12 2 L22 10 V22 H15 V15 H9 V22 H2 Z',
      compass:'M22 12 A10 10 0 1 1 2 12 A10 10 0 1 1 22 12 M16.5 7.5 L13.5 13.5 L7.5 16.5 L10.5 10.5 Z',
      people:'M13 6 A3 3 0 1 1 7 6 A3 3 0 1 1 13 6 M2 20 V18 Q3 12 10 12 Q16 12 17 18 V20 M17 4 Q23 6 18 10 M19 13 Q23 14 23 20',
      heart:'M12 22 C7 17 1 13 1 7 C1 1 8 0 12 5 C16 0 23 1 23 7 C23 13 17 18 12 22 Z',
      saved:'M5 2 H19 V22 L12 17 L5 22 Z',
      settings:'M9 2 H15 L16 5 L19 4 L22 8 L20 11 L22 14 L20 18 L17 18 L15 22 H10 L8 19 L5 20 L2 16 L4 13 L2 10 L4 6 L7 6 Z M15.5 12 A3.5 3.5 0 1 1 8.5 12 A3.5 3.5 0 1 1 15.5 12',
      search:'M17 17 L23 23 M19 10 A8 8 0 1 1 3 10 A8 8 0 1 1 19 10',
      mail:'M2 4 H22 V20 H2 Z M2 5 L12 13 L22 5',
      face:'M22 12 A10 10 0 1 1 2 12 A10 10 0 1 1 22 12 M7 10 H8 M15 10 H16 M8 15 Q12 19 16 15',
      share:'M2 21 Q3 9 14 8 V3 L23 12 L14 20 V15 Q7 14 2 21 Z',
      reply:'M22 11 C22 19 14 23 7 20 L2 22 L4 16 C-1 4 11 0 17 3 Q22 5 22 11 Z',
      reblog:'M2 10 V6 H21 M17 2 L21 6 L17 10 M22 14 V19 H3 M7 15 L3 19 L7 23',
      wifi:'M1 7 Q12 -1 23 7 M5 11 Q12 5 19 11 M9 15 Q12 12 15 15 M12 18 H12.2'
    };
    function icon(key,x,y,size,color,solid=false){g.save();g.translate(x,y);g.scale(size/24,size/24);
      const p=new Path2D(shapes[key]);if(solid){g.fillStyle=color;g.fill(p)}else{g.lineWidth=2;g.strokeStyle=color;g.stroke(p)}g.restore()}
    if(o.kind==='tablet'){
      const h=o.height,metal=g.createLinearGradient(0,0,720,h);
      for(const [stop,color] of [[0,'#c5c5c6'],[.15,'#616162'],[.5,'#a1a1a3'],[.8,'#525255'],[1,'#d3d3d4']])metal.addColorStop(stop,color);
      box(0,0,720,h,56,metal);box(4,4,712,h-8,53,'#080808');
      g.beginPath();g.roundRect(31,33,658,h-67,15);g.clip();
      box(31,33,658,h-67,0,card.bg);box(31,33,128,h-67,0,page.bg);box(31,33,658,80,0,bar.bg);
      label(o.clock+'   '+o.day,43,48,10.5,bar.fg,600);
      icon('wifi',613,39,11,bar.fg);label('100%',627,48,10.5,bar.fg,600);
      box(657,39,17,9,2,bar.rule);box(658,40,14,7,1.5,bar.fg);box(675,42,1.5,3,1,bar.muted);
      label('tumblr',47,92,28,bar.fg,700,'Georgia,serif');box(179,68,280,31,13,bar.pill);
      icon('search',190,76,14,bar.muted);label('Search Tumblr',211,89,13,bar.muted);
      icon('mail',498,75,18,bar.fg);icon('face',542,74,19,bar.fg);
      box(585,68,85,31,16,bar.fg);label('+  Create',598,88,13,bar.bg,550);
      box(31,112,658,1,0,bar.rule);box(158,113,1,h-146,0,page.rule);
      box(39,123,111,41,7,page.pill);
      const nav=[['home','Dashboard'],['compass','Explore'],['people','Following'],['heart','Likes'],['saved','Saved'],['settings','Settings']];
      nav.forEach(([key,t],i)=>{icon(key,48,136+i*40,14,i?page.muted:page.fg,i===0);label(t,74,149+i*40,12.5,page.fg,i===0?650:450)});
    }else if(o.kind==='author'){
      g.save();g.beginPath();g.roundRect(0,0,45,45,4);g.clip();
      if(o.avatar){const im=o.avatar,side=Math.min(im.naturalWidth,im.naturalHeight);g.drawImage(im,(im.naturalWidth-side)/2,(im.naturalHeight-side)/2,side,side,0,0,45,45)}
      else{box(0,0,45,45,0,card.pill);label(Array.from(o.name)[0],10,31,23,card.fg,550)}g.restore();
      const w=label(o.name,56,19,16.5,card.fg,650,'Georgia, "Songti SC", serif',325);
      const link=['#228bc9','#056ba7','#80cfff'].find(c=>card.contrast(c)>=4.5)||card.fg;
      label('Follow',65+w,19,15.5,link,600);label(o.date,56,37,12,card.muted);
      for(let i=0;i<3;i++)box(468+i*7,20,3.5,3.5,2,card.muted);
    }else if(o.kind==='photo'){
      g.beginPath();g.roundRect(0,0,o.w,o.h,7);g.clip();const b=o.src;g.drawImage(o.im,b.x,b.y,b.w,b.h,0,0,o.w,o.h);
    }else if(o.kind==='footer'){
      label(o.notes+' notes',0,16,15.5,card.muted,600,uiFace,265);
      for(const [i,key] of ['share','reply','reblog','heart'].entries())icon(key,316+i*49,-1,20,card.muted);
    }
    g.restore();
  }

  function freshTumblr(){
    return {page:'#f2efed',card:'#fbf9f8',bar:'#405061',handle:'',bio:'',tags:'',time:'',notes:'1,286',reblog:'',like:'',photo:null};
  }
  const tumblrSurfaces=[['page','页面底色'],['card','博文卡片底色'],['bar','顶栏底色']];
  const tumblrFields=[['handle','博客账号','默认跟随昵称'],['bio','博客简介','可留空'],['tags','标签','用 # 或逗号分隔，标签可以含空格'],
    ['time','发布时间','默认当前时间'],['notes','Notes 数量',''],['reblog','转发者昵称','留空隐藏该行'],['like','喜欢者昵称','留空隐藏该行']];
  function tumblrControls(){
    const panel=make('div');panel.id='tumblrFields';panel.hidden=true;el('dbFields').after(panel);
    buildAppleSlots();
    const title=make('div','博客配色');title.className='heading';panel.append(title);
    for(const [key,caption] of tumblrSurfaces){
      const row=make('label',caption),picker=make('input'),hex=make('input');
      row.style.cssText='display:grid;grid-template-columns:1fr 40px 90px;align-items:center;gap:6px;margin:7px 0';
      picker.type='color';picker.id='tu-'+key;picker.style.cssText='height:32px;padding:2px';picker.setAttribute('aria-label',caption);
      hex.id='tu-hex-'+key;hex.maxLength=7;hex.setAttribute('aria-label',caption+'色值');
      picker.oninput=()=>{draft[draft.style][key]=hex.value=picker.value;changed()};
      hex.oninput=()=>{const match=hex.value.trim().match(/^#?([a-f0-9]{6})$/i);if(match){draft[draft.style][key]=picker.value='#'+match[1].toLowerCase();changed()}};
      hex.onblur=()=>{hex.value=draft[draft.style][key]};
      row.append(picker,hex);panel.append(row);
    }
    const reset=make('button','恢复参考图配色');reset.onclick=()=>{const defaults=draft.style==='applebook'?freshAppleBook():freshTumblr();for(const [key] of tumblrSurfaces)draft[draft.style][key]=defaults[key];syncTumblr();changed()};panel.append(reset);
    for(const [key,caption,hint] of tumblrFields){
      const row=make('label',caption),input=make(key==='bio'?'textarea':'input');
      row.style.cssText='display:block;margin:8px 0';input.id='tu-'+key;input.placeholder=hint;
      if(key==='time')input.type='datetime-local';else input.maxLength=key==='tags'?400:key==='bio'?240:key==='notes'?12:60;
      input.oninput=()=>{draft[draft.style][key]=input.value;changed()};row.append(input);panel.append(row);
    }
  }
  function syncTumblr(){
    const panel=el('tumblrFields');if(!panel)return;const tablet=draft.style==='applebook';el('ab-slotRow').hidden=!tablet;panel.hidden=!tablet&&draft.style!=='tumblr';if(panel.hidden)return;
    el('title').previousElementSibling.textContent='博文标题';el('title').placeholder='填写博文标题，可留空';
    for(const id of ['socialLocation','socialTags'])el(id).closest('label').hidden=true;
    el('autoTags').hidden=el('socialLikes').closest('details').hidden=true;
    el('file').multiple=false;el('photoChoice').hidden=true;el('upload').textContent=draft[draft.style].photo?'替换博文首图':'上传博文首图';
    for(const [key] of tumblrSurfaces)el('tu-'+key).value=el('tu-hex-'+key).value=draft[draft.style][key];
    for(const [key] of tumblrFields){el('tu-'+key).value=draft[draft.style][key]||'';el('tu-'+key).closest('label').hidden=tablet&&['bio','like','reblog'].includes(key)}
    if(tablet){el('upload').textContent=(activePhoto()?'替换':'上传')+el('ab-slot').selectedOptions[0].textContent}
  }
  function tumblrCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:500/240},1)}
  function tumblrTheme(hex){
    const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
    const lum=color=>rgb(color).reduce((sum,c,i)=>{const v=c/255;return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4)},0);
    const base=lum(hex);
    const contrast=color=>{const l=lum(color);return (Math.max(base,l)+.05)/(Math.min(base,l)+.05)};
    const fg=contrast('#ffffff')>=4.5?'#ffffff':contrast('#201f22')>=4.5?'#201f22':'#000000';
    const bg=rgb(hex),ink=rgb(fg);
    const mix=f=>'#'+bg.map((c,i)=>Math.round(c+(ink[i]-c)*f).toString(16).padStart(2,'0')).join('');
    let muted=mix(.67);if(contrast(muted)<4.5)muted=fg;
    return {bg:hex,fg,muted,rule:mix(.16),pill:mix(.065),contrast};
  }
  async function composeTumblr(s){
    const m=s.tumblr,theme={};for(const [key] of tumblrSurfaces)theme[key]=tumblrTheme(m[key]);
    const family=fontFamily(s.font),serif='Georgia, "Times New Roman", "Songti SC", SimSun, serif';
    const font=(size,weight=400,face=serif)=>weight+' '+size+'px '+face;
    const ops=[],block=(kind,x,y,data={})=>ops.push({type:'tumblr',kind,x,y,...data});
    const text=(t,x,y,font,color)=>ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align:'left'});
    const name=s.social.name.trim()||'酒馆',handle='@'+(m.handle.trim().replace(/^@+/,'')||name),left=189,width=494;
    const [avatar,hero]=await Promise.all([getPhoto(s.social.avatar),getPhoto(m.photo)]);
    await loadedFonts(family,s.title+s.entries.map(e=>e.text).join(''));
    block('nav',0,0);
    function lines(value,x,y,w,f,size,step,color){
      for(const {t} of wrap(value,w,f)){text(t,x,y+size,f,color);y+=step}return y;
    }
    let sidebarY=174;block('avatar',22,76,{avatar,name,size:88});
    sidebarY=lines(name,22,sidebarY,133,font(18,550),18,23,theme.page.fg)+3;
    sidebarY=lines(handle,22,sidebarY,133,font(13),13,18,theme.page.muted)+9;
    sidebarY=lines(m.bio.trim(),22,sidebarY,134,font(12),12,18,theme.page.fg)+16;
    block('links',22,sidebarY);
    const date=m.time?new Date(m.time):new Date(),stamp=date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})+' at '+date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
    const frameIndex=ops.length;block('card',170,58,{height:0});
    block('avatar',189,72,{avatar,name,size:32});block('menu',664,84);
    let y=70;const nf=font(13.5,600);measure.font=nf;const nw=nameMeasure(measure,name).width;
    if(nw<=315){text(name,235,y+13,nf,theme.card.fg);text(' posted this',235+nw,y+13,font(13),theme.card.muted);y+=17}
    else{y=lines(name,235,y,405,nf,13.5,17,theme.card.fg);text('posted this',235,y+12,font(12),theme.card.muted);y+=16}
    text(stamp,235,y+12,font(11.5),theme.card.muted);y=Math.max(114,y+26);
    if(hero){block('photo',186,y,{im:hero,src:tumblrCrop(hero,m.photo.crop)});y+=253}
    if(s.title.trim()){const size=25*s.typography.title/100;y=lines(s.title.trim(),left,y,width,font(size,600,family),size,size*1.32,theme.card.fg)+8}
    const size=13.8*s.typography.body/100;
    const bodyText=(t,x,y,f,color)=>{
      const safe=c=>/^#[0-9a-f]{6}$/i.test(c)&&theme.card.contrast(c)>=4.5?c:theme.card.fg;
      text(t,x,y,f,Array.isArray(color)?[safe(color[0]),color[1]?safe(color[1]):null]:color);
    };
    y=layoutArticleBody(s.entries,{y,left,width,fontSize:size,bodyFace:family,leading:Math.max(size+3,size*s.typography.line/100*.85),gap:size*s.typography.gap/100*1.6,ink:theme.card.fg,text:bodyText});
    const tags=[...new Set(m.tags.split(/[,，#\n]+/).map(v=>v.trim()).filter(Boolean))];
    if(tags.length){let x=left;y+=13;const f=font(12);measure.font=f;
      for(const tag of tags){const w=Math.min(width,nameMeasure(measure,'#'+tag).width+16);
        if(x>left&&x+w>left+width){x=left;y+=24}block('tag',x,y,{tag,w});x+=w+7}
      y+=22}
    y+=13;block('actions',left,y,{notes:m.notes.trim()||'0'});y+=42;
    for(const [key,action] of [['reblog','reblogged this'],['like','liked this']]){
      if(!m[key].trim())continue;block('activity',left,y,{name:m[key].trim(),action,key});y+=36;
    }
    ops[frameIndex].height=y+8-58;
    return {pages:[{height:Math.ceil(Math.max(y+21,sidebarY+110)),left,right:22,ops}],style:'tumblr',paper:m.page,colors:{paper:[m.page,null]},family,theme,left,right:22,label:s.title||name,pageGap:0};
  }
  function paintTumblr(g,o,theme){
    const {page,bar,card}=theme;
    g.save();g.translate(o.x,o.y);g.lineCap='round';g.lineJoin='round';
    function box(x,y,w,h,r,fill,stroke){
      g.beginPath();g.roundRect(x,y,w,h,r);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=.8;g.stroke()}
    }
    function label(t,x,y,size,color,weight=400,max=720){g.font=weight+' '+size+'px Georgia, "Times New Roman", "Songti SC", SimSun, serif';g.textAlign='left';g.fillStyle=color;namePaint(g,t,x,y,max)}
    const paths={search:'M17 17 L23 23 M19 11 A8 8 0 1 1 3 11 A8 8 0 1 1 19 11',
      mail:'M2 4 H22 V20 H2 Z M2 5 L12 13 L22 5',bolt:'M14 1 L4 14 H10 L8 23 L21 9 H14 Z',
      user:'M16 7 A4 4 0 1 1 8 7 A4 4 0 1 1 16 7 M3 22 Q3 14 10 14 H14 Q21 14 21 22 Z',
      pen:'M4 21 L6 15 L18 3 L22 7 L10 19 Z M14 7 L18 11',
      archive:'M2 5 H9 L12 8 H22 V20 H2 Z',about:'M22 12 A10 10 0 1 1 2 12 A10 10 0 1 1 22 12 M12 11 V17 M12 7 V7.5',
      ask:'M22 11 C22 18 13 20 7 18 L2 21 L4 15 C-1 5 9 2 14 3 Q22 4 22 11 Z',
      reblog:'M3 10 V6 H20 M17 2 L21 6 L17 10 M21 14 V19 H4 M7 15 L3 19 L7 23',
      like:'M12 22 C9 18 1 14 1 7 C1 0 9 0 12 5 C15 0 23 0 23 7 C23 13 16 19 12 22 Z',
      share:'M2 13 V22 H22 V13 M12 16 V2 M7 7 L12 2 L17 7'};
    function icon(key,x,y,size,color,solid=false){
      g.save();g.translate(x,y);g.scale(size/24,size/24);const p=new Path2D(paths[key]);if(solid){g.fillStyle=color;g.fill(p)}else{g.strokeStyle=color;g.lineWidth=1.8;g.stroke(p)}g.restore();
    }
    if(o.kind==='nav'){
      box(0,0,720,41,0,bar.bg);label('tumblr',22,28,23,bar.fg,700);
      box(116,7,303,25,6,bar.rule);icon('search',126,13,14,bar.fg);label('Search Tumblr',146,23,12,bar.fg);
      label('Dashboard',495,23,13,bar.fg);icon('mail',574,12,16,bar.fg);icon('bolt',609,11,16,bar.fg,true);icon('user',641,11,16,bar.fg);
      box(675,7,30,25,3,'#9ac5d9');icon('pen',683,12,15,'#354a56');
    }else if(o.kind==='card'){box(0,0,531,o.height,6,card.bg,page.rule)}
    else if(o.kind==='photo'){const s=o.src;g.beginPath();g.roundRect(0,0,500,240,3);g.clip();g.drawImage(o.im,s.x,s.y,s.w,s.h,0,0,500,240)}
    else if(o.kind==='avatar'){
      const d=o.size;g.beginPath();g.arc(d/2,d/2,d/2,0,Math.PI*2);g.clip();
      if(o.avatar){const im=o.avatar,side=Math.min(im.naturalWidth,im.naturalHeight);g.drawImage(im,(im.naturalWidth-side)/2,(im.naturalHeight-side)/2,side,side,0,0,d,d)}
      else{box(0,0,d,d,0,bar.bg);g.font='500 '+d*.47+'px Georgia,serif';g.textAlign='center';g.fillStyle=bar.fg;namePaint(g,Array.from(o.name)[0],d/2,d*.66)}
    }else if(o.kind==='menu'){for(let i=0;i<3;i++)box(i*6,0,3,3,1.5,card.muted)}
    else if(o.kind==='links'){
      box(0,0,130,1,0,page.rule);for(const [i,key] of ['archive','about','ask'].entries()){
        icon(key,1,19+i*30,14,page.muted);label(key[0].toUpperCase()+key.slice(1),25,30+i*30,12,page.muted)}
    }else if(o.kind==='tag'){box(0,0,o.w,19,6,card.pill);label('#'+o.tag,8,14,12,card.muted,400,o.w-16)}
    else if(o.kind==='actions'){
      box(0,0,494,1,0,card.rule);label(o.notes+' notes',0,24,14,card.muted,400,175);
      for(const [key,x] of [['reblog',286],['like',369],['share',438]]){icon(key,x,13,15,card.muted);label(key,x+23,24,13,card.fg)}
    }else if(o.kind==='activity'){
      box(0,0,494,.7,0,card.rule);box(0,6,24,24,5,card.pill);label(Array.from(o.name)[0],7,23,14,card.fg,600);
      box(16,21,12,12,6,o.key==='like'?'#af475a':'#4a6173');icon(o.key,18.4,23.2,7,'#fff',o.key==='like');
      label(o.name,40,23,12,card.fg,600,310);const w=Math.min(310,nameMeasure(g,o.name).width);
      label(o.action,44+w,23,12,card.muted);
    }g.restore();
  }

  function freshDouban(){
    return {book:'私房书',author:'',publisher:'人民文学出版社',month:'',pages:'320',cover:null,
      score:'8.9',ratings:'1,286',stars:'5',state:'读过',useful:'236',saves:'512',comments:'47',
      autoTime:true,time:'',layout:'3',images:[],source:null};
  }
  const doubanGroups=[
    ['图书资料',[['book','书名'],['author','图书作者'],['publisher','出版社'],['month','出版年月'],['pages','页数']]],
    ['评分与阅读状态',[['score','豆瓣评分（10 分制）'],['ratings','评价人数'],['state','阅读状态'],['stars','我的评分（5 星制）']]],
    ['互动数据',[['useful','有用'],['saves','收藏'],['comments','评论']]]
  ];
  function doubanControls(){
    const panel=make('div');panel.id='dbFields';panel.hidden=true;el('dpFields').after(panel);
    for(const [group,fields] of doubanGroups){
      const section=make('details');section.open=group==='图书资料';section.append(make('summary',group));panel.append(section);
      for(const [key,title] of fields){
        const row=make('label',title),input=make(key==='state'?'select':'input');
        row.style.display='block';row.style.margin='8px 0';input.id='db-'+key;
        if(key==='state'){
          for(const state of ['想读','在读','读过']){const option=make('option',state);option.value=state;input.append(option)}
        }else if(key==='month')input.type='month';
        else if(['score','stars','pages'].includes(key)){
          input.type='number';input.min='0';input.max=key==='score'?'10':key==='stars'?'5':'99999';
          input.step=key==='score'?'0.1':key==='stars'?'0.5':'1';
          input.onblur=()=>{if(input.value!==''){const step=Number(input.step);
            input.value=String(Math.round(clamp(Number(input.value),0,Number(input.max))/step)*step);
            if(key==='score')input.value=Number(input.value).toFixed(1);
            draft.douban[key]=input.value;changed()}};
        }else input.maxLength=['book','author','publisher'].includes(key)?100:12;
        input[key==='state'?'onchange':'oninput']=()=>{draft.douban[key]=input.value;changed()};row.append(input);section.append(row);
      }
      if(group==='图书资料'){
        const file=make('input'),upload=make('button','上传书封'),remove=make('button','移除书封');
        file.id='db-cover';file.type='file';file.accept='image/*';file.hidden=true;remove.id='db-removeCover';upload.onclick=()=>file.click();
        file.onchange=async()=>{const blob=file.files[0],model=draft.douban;file.value='';if(!blob)return;
          const photo={id:uid(),name:blob.name,blob};try{await getPhoto(photo);if(dead||draft.douban!==model)return;
            model.cover=photo;syncDouban();changed()}catch{notice('书封无法读取，请换一张图片。')}};
        remove.onclick=()=>{draft.douban.cover=null;syncDouban();changed()};section.append(upload,remove,file);
      }
    }
  }
  function syncDouban(){
    const panel=el('dbFields');if(!panel)return;panel.hidden=draft.style!=='douban';if(panel.hidden)return;
    el('title').previousElementSibling.textContent='书评标题';el('title').placeholder='填写书评标题，可留空';
    for(const id of ['socialLocation','socialTags'])el(id).closest('label').hidden=true;
    el('autoTags').hidden=true;el('socialLikes').closest('details').hidden=true;
    for(const [,fields] of doubanGroups)for(const [key] of fields)el('db-'+key).value=draft.douban[key];
    el('db-removeCover').hidden=!draft.douban.cover;
  }
  function doubanCrop(im,c,layout){
    return cropBox(im,{...newCrop(),...c,mode:layout==='1'?'original':layout==='slice9'?'square':'free',aspect:1.38},1);
  }
  async function composeDouban(s){
    const m=s.douban,book=m.book.trim()||'未命名图书',meta=[m.author.trim(),m.publisher.trim(),m.month,m.pages?m.pages+'页':''].filter(Boolean).join(' / ');
    const ops=[],family=fontFamily(s.font),left=32,width=PW-2*left,ink='#252422',paper='#fcfbf9';
    const font=(size,weight=400)=>weight+' '+size+'px '+journalFonts.modern.stack;
    const block=(kind,y,values={})=>ops.push({type:'douban',kind,y,...values});
    const text=(t,x,y,font,color=ink)=>ops.push({type:'text',align:'left',t,x,y,font,color:Array.isArray(color)?color:[color,null]});
    const [avatar,cover]=await Promise.all([getPhoto(s.social.avatar),getPhoto(m.cover)]);
    await loadedFonts(family,s.entries.map(e=>e.text).join(''));
    const stamp=m.autoTime||!m.time?localTimeValue():m.time;
    block('nav',0,{clock:stamp.slice(11,16)});
    const titles=wrap(book,363,font(31,550)),details=wrap(meta,363,font(16));
    const cardH=Math.max(206,28+titles.length*38+16+details.length*22+22+40+24);
    block('book',162,{book,cover,h:cardH,m});
    let y=162+30;
    for(const {t} of titles){text(t,167,y+34,font(31,550),'#fff');y+=38}
    y+=16;for(const {t} of details){text(t,167,y+16,font(16),'#ece9e3');y+=22}
    y=162+cardH+24;block('reader',y,{avatar,name:s.social.name.trim()||'酒馆',date:stamp.slice(0,10),m});y+=83;
    const title=s.title.trim(),titleSize=27*s.typography.title/100;
    if(title){for(const {t} of wrap(title,width,font(titleSize,600))){text(t,left,y+titleSize,font(titleSize,600));y+=titleSize*1.30}y+=9}
    const fontSize=20*s.typography.body/100,leading=Math.max(fontSize+5,fontSize*s.typography.line/100*.93);
    y=layoutArticleBody(s.entries,{y,left,width,fontSize,bodyFace:family,leading,gap:fontSize*s.typography.gap/100*1.35,ink,text});
    y=await layoutReviewPhotos(m,y,block,doubanCrop,29,10,1.38);
    y+=18;block('footer',y,{m});y+=86;
    return {pages:[{height:Math.ceil(y),left,right:left,ops}],style:'douban',paper,colors:{paper:[paper,null]},family,left,right:left,label:title||book+'书评',pageGap:0};
  }
  function paintDouban(g,o){
    const face=journalFonts.modern.stack,green='#129548',ink='#222',gray='#84837f',orange='#ffa119';
    g.save();g.translate(o.x||0,o.y);g.lineCap='round';g.lineJoin='round';
    function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
    function label(t,x,y,size,weight=400,color=ink,align='left',max=PW){
      g.font=weight+' '+size+'px '+face;g.textAlign=align;g.fillStyle=color;namePaint(g,t,x,y,max);return Math.min(nameMeasure(g,t).width,max);
    }
    function icon(path,x,y,size,color,solid=false,weight=1.7){
      g.save();g.translate(x,y);g.scale(size/24,size/24);const p=new Path2D(path);if(solid){g.fillStyle=color;g.fill(p)}
      else{g.strokeStyle=color;g.lineWidth=weight;g.stroke(p)}g.restore();
    }
    const star='M12 1 L15.1 8.1 L23 9 L17.1 14.4 L18.8 22 L12 18 L5.2 22 L6.9 14.4 L1 9 L8.9 8.1 Z';
    function stars(x,y,size,gap,value){
      for(let i=0;i<5;i++){const sx=x+i*(size+gap);icon(star,sx,y,size,'#c8c5bd',true);
        g.save();g.beginPath();g.rect(sx,y,clamp(value-i,0,1)*size,size);g.clip();icon(star,sx,y,size,orange,true);g.restore()}
    }
    function photo(im,x,y,w,h,r,src){
      const s=src||cropBox(im,{...newCrop(),mode:'free',aspect:w/h},1);
      g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip();g.drawImage(im,s.x,s.y,s.w,s.h,x,y,w,h);g.restore();
    }
    if(o.kind==='nav'){
      paintReviewStatus(o.clock,rect,icon,label);
      label('豆瓣',29,83,34,700,green);rect(119,49,431,43,22,'#f1f0ec');
      icon('M18 17 L23 22 M19 11 A8 8 0 1 1 3 11 A8 8 0 1 1 19 11',133,60,22,'#999892');label('搜索书影音、小组、同城',167,78,19,400,'#97958f');
      icon('M2 4 H22 V20 H2 Z M2 5 L12 13 L22 5',600,56,29,green);rect(625,54,10,10,5,'#f4513f');
      icon('M23 12 A11 11 0 1 1 1 12 A11 11 0 1 1 23 12 M16 10 A4 4 0 1 1 8 10 A4 4 0 1 1 16 10 M4 19 Q12 9 20 19',660,55,31,'#8b8983');
      ['首页','书影音','小组','同城','FM','时间流'].forEach((t,i)=>label(t,[54,175,298,409,517,638][i],139,22,500,i===1?green:'#797873','center'));
      rect(161,150,28,3.5,2,green);
    }else if(o.kind==='book'){
      const m=o.m,gradient=g.createLinearGradient(40,0,650,o.h);gradient.addColorStop(0,'#716a5c');gradient.addColorStop(.56,'#81786a');gradient.addColorStop(1,'#615d52');
      rect(0,0,PW,o.h,12,gradient);
      const cy=(o.h-158)/2;g.save();g.shadowBlur=12;g.shadowColor='#302a2266';g.shadowOffsetY=4;rect(29,cy,112,158,7,'#c8bba9');g.restore();
      if(o.cover)photo(o.cover,29,cy,112,158,7);
      else{rect(34,cy+1,2.5,156,1,'#a79a88');rect(43,cy+13,81,1,0,'#a99b87');
        const lines=wrap(o.book,85,'500 15px '+face).slice(0,4);lines.forEach(({t},i)=>label(t,86,cy+79+(i-(lines.length-1)/2)*20,15,500,'#514737','center'))}
      const ry=(o.h-158)/2;rect(548,ry,144,158,10,'#302e2652');label('豆瓣评分',568,ry+30,16,500,'#fff');label('®',635,ry+22,9,500,'#fff');
      const score=m.score===''?null:clamp(Number(m.score)||0,0,10);
      label(score===null?'—':score.toFixed(1),568,ry+76,42,600,'#fff');stars(568,ry+87,19,2,score===null?0:score/2);
      label((m.ratings||'0')+' 人评价',568,ry+136,16,400,'#f4f1ed','left',111);
      const buttons=[['想读','M12 21 C8 18 1 12 1 7 C1 0 9 0 12 5 C15 0 23 0 23 7 C23 12 16 18 12 21 Z'],['在读','M22 12 A10 10 0 1 1 2 12 A10 10 0 1 1 22 12 M13 12 A1 1 0 1 1 11 12 A1 1 0 1 1 13 12'],['读过',star]];
      buttons.forEach(([t,p],i)=>{const x=167+i*112,y=o.h-75;
        rect(x,y,i===2?109:96,40,9,'#fff');icon(p,x+17,y+12,18,'#767570');label(t,x+41,y+27,17,500);
        if(i===2){rect(x+78,y+9,1,22,0,'#eee');icon('M6 9 L12 15 L18 9',x+83,y+11,16,'#888')}});
    }else if(o.kind==='reader'){
      if(o.avatar)photo(o.avatar,29,0,61,61,30.5);else{rect(29,0,61,61,30.5,'#e1e6d9');label(Array.from(o.name)[0],59,40,25,500,'#64735f','center')}
      label(o.name,104,26,22,550,ink,'left',530);
      const w=label(o.date+'  '+o.m.state,104,52,17,400,gray);stars(113+w,36,17,1,clamp(Number(o.m.stars)||0,0,5));
      for(let i=0;i<3;i++)rect(665+i*10,28,4.6,4.6,2.3,'#9b9995');
    }else if(o.kind==='image'){photo(o.im,0,0,o.w,o.h,11,o.src)}
    else if(o.kind==='footer'){
      rect(29,0,662,1,0,'#e8e6df');
      const items=[[35,'M2 10 H6 V22 H2 Z M7 10 Q11 7 12 2 Q16 0 15 6 L14 9 H21 Q23 9 22 13 L20 21 Q20 22 17 22 H7 Z','有用 '+(o.m.useful||'0')],
        [216,star,'收藏 '+(o.m.saves||'0')],[394,'M2 21 Q3 8 14 7 V2 L23 11 L14 20 V14 Q7 14 2 21 Z','分享'],
        [592,'M2 4 Q2 2 5 2 H19 Q23 2 23 6 V16 Q23 19 19 19 H10 L5 23 V19 H4 Q2 19 2 16 Z M6 10 H7 M11 10 H12 M16 10 H17','评论 '+(o.m.comments||'0')]];
      for(const [x,p,t] of items){icon(p,x,22,26,'#7e7c77');label(t,x+36,42,19,400,gray,'left',Math.min(135,PW-x-49))}
    }
    g.restore();
  }

  function freshDianping(){
    return {location:'酒馆',level:'6',score:'5.0',environment:'5.0',service:'5.0',experience:'5.0',
      verdict:'超预期',shop:'',shopScore:'4.8',district:'',category:'',tag:'',cover:null,
      views:String(800+Math.floor(Math.random()*4200)),helpful:String(10+Math.floor(Math.random()*80)),
      layout:'3',images:[],source:null,time:'',autoTime:true};
  }
  const reviewGroups=[
    ['评价信息',[['location','发布地'],['level','用户等级'],['score','总体评分'],['verdict','评价标签'],
      ['environment','环境评分'],['service','服务评分'],['experience','体验评分']]],
    ['商户卡片',[['shop','商户名称'],['shopScore','商户评分'],['district','商户地区'],['category','类别'],['tag','特色']]],
    ['互动数据',[['views','浏览数'],['helpful','有帮助数']]]
  ];
  function dianpingControls(){
    const panel=make('div');panel.id='dpFields';panel.hidden=true;el('zhihuFields').after(panel);
    for(const [group,fields] of reviewGroups){
      const section=make('details');section.open=group==='评价信息';section.append(make('summary',group));panel.append(section);
      for(const [key,label] of fields){
        const row=make('label',label),input=make('input');row.style.display='block';row.style.margin='8px 0';
        input.id='dp-'+key;
        if(['score','environment','service','experience','shopScore'].includes(key)){
          input.type='number';input.min='0';input.max='5';input.step='0.1';
          input.onblur=()=>{draft.dianping[key]=reviewScore(input.value);input.value=draft.dianping[key];changed()};
        }else{input.maxLength=['views','helpful'].includes(key)?10:key==='level'?3:40}
        if(key==='shop')input.placeholder='默认使用角色名＋的小店';
        input.oninput=()=>{draft.dianping[key]=input.value;changed()};row.append(input);section.append(row);
      }
      if(group==='商户卡片'){
        const upload=make('button','上传商户封面'),remove=make('button','移除封面'),file=make('input');
        remove.id='dp-removeCover';file.type='file';file.accept='image/*';file.hidden=true;file.id='dp-cover';upload.onclick=()=>file.click();
        file.onchange=async()=>{
          const blob=file.files[0],model=draft.dianping;file.value='';if(!blob)return;
          const photo={id:uid(),name:blob.name,blob};
          try{await getPhoto(photo);if(dead||model!==draft.dianping)return;model.cover=photo;syncDianping();changed()}
          catch{notice('封面无法读取，请换一张 JPG、PNG 或 WebP 图片。')}
        };
        remove.onclick=()=>{draft.dianping.cover=null;syncDianping();changed()};section.append(upload,remove,file);
      }
    }
  }
  function syncDianping(){
    const panel=el('dpFields');if(!panel)return;panel.hidden=draft.style!=='dianping';if(panel.hidden)return;
    el('title').hidden=el('title').previousElementSibling.hidden=true;el('type-title').closest('label').hidden=true;
    for(const id of ['socialLocation','socialTags'])el(id).closest('label').hidden=true;
    el('autoTags').hidden=el('socialLikes').closest('details').hidden=true;
    for(const [,fields] of reviewGroups)for(const [key] of fields)el('dp-'+key).value=draft.dianping[key];
    el('dp-removeCover').hidden=!draft.dianping.cover;
  }
  function reviewScore(raw){const n=parseFloat(raw);return (Number.isFinite(n)?clamp(n,0,5):5).toFixed(1)}
  function reviewCrop(im,c,layout){
    return cropBox(im,{...newCrop(),...c,mode:layout==='slice9'?'square':layout==='1'?'original':'free',aspect:1.075},1);
  }
  async function composeDianping(s){
    const m=s.dianping,name=s.social.name.trim()||'酒馆',shop=m.shop.trim()||name+'的小店';
    const [avatar,cover]=await Promise.all([getPhoto(s.social.avatar),getPhoto(m.cover||(m.layout==='slice9'?m.source:m.images[0]))]);
    const ops=[],ink='#151515',left=28,width=PW-2*left,family=fontFamily(s.font);
    const stamp=m.autoTime||!m.time?localTimeValue():m.time;
    const date=Number(stamp.slice(5,7))+'月'+Number(stamp.slice(8,10))+'日';
    const block=(kind,y,values={})=>ops.push({type:'dianping',kind,y,...values});
    const text=(t,x,y,font,color=ink)=>ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align:'left'});
    await loadedFonts(family,s.entries.map(e=>e.text).join(''));
    block('nav',0,{clock:stamp.slice(11,16)});block('author',123,{avatar,name,level:m.level,meta:date+(m.location.trim()?'  发布于 '+m.location.trim():'')});
    block('score',218,{m});
    const fontSize=20*s.typography.body/100,leading=Math.max(fontSize+4,fontSize*s.typography.line/100*.90);
    let y=layoutArticleBody(s.entries,{y:298,left,width,fontSize,bodyFace:family,leading,gap:fontSize*s.typography.gap/100*1.6,ink,text});
    y=await layoutReviewPhotos(m,y,block,reviewCrop,22,6,1.075);
    y+=19;block('shop',y,{cover,shop,m});y+=124;block('footer',y,{m});y+=63;
    return {pages:[{height:Math.ceil(y),left,right:left,ops}],style:'dianping',paper:'#fff',colors:{paper:['#fff',null]},family,left,right:left,label:shop+'的评价',pageGap:0};
  }
  function paintDianping(g,o){
    const ink='#141414',gray='#77777a',orange='#ff7015',face=journalFonts.modern.stack;
    g.save();g.translate(o.x||0,o.y);g.lineCap='round';g.lineJoin='round';
    function rect(x,y,w,h,r,color){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
    function label(t,x,y,size,weight,color=ink,align='left',max=PW){
      g.font=weight+' '+size+'px '+face;g.fillStyle=color;g.textAlign=align;namePaint(g,t,x,y,max);
      return Math.min(nameMeasure(g,t).width,max);
    }
    function icon(d,x,y,size,color,solid=false,weight=1.75){
      g.save();g.translate(x,y);g.scale(size/24,size/24);const path=new Path2D(d);
      if(solid){g.fillStyle=color;g.fill(path)}else{g.lineWidth=weight;g.strokeStyle=color;g.stroke(path)}g.restore();
    }
    function photo(im,x,y,w,h,r,src){
      g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip();
      if(im){const s=src||cropBox(im,{...newCrop(),mode:'square'},1);g.drawImage(im,s.x,s.y,s.w,s.h,x,y,w,h)}
      else rect(x,y,w,h,0,'#f2e9dd');g.restore();
    }
    function stars(x,y,side,gap,value){
      const score=Number(reviewScore(value));
      for(let i=0;i<5;i++){
        const sx=x+i*(side+gap),part=clamp(score-i,0,1);
        rect(sx,y,side,side,side*.16,'#d4d4d4');
        if(part){g.save();g.beginPath();g.rect(sx,y,side*part,side);g.clip();rect(sx,y,side,side,side*.16,orange);g.restore()}
        icon('M12 1.5 L15.2 8.6 L23 9.4 L17.2 14.8 L18.8 22.6 L12 18.7 L5.2 22.6 L6.8 14.8 L1 9.4 L8.8 8.6 Z',sx+side*.12,y+side*.12,side*.76,'#fff',true);
      }
    }
    if(o.kind==='nav'){
      paintReviewStatus(o.clock,rect,icon,label);
      icon('M16 2 L6 12 L16 22',23,54,31,ink,false,2.5);label('评价详情',360,80,28,650,ink,'center');
      icon('M2 21 Q3 8 14 7 V2 L23 11 L14 20 V14 Q7 14 2 21 Z',585,53,35,ink,false,2.1);
      for(let i=0;i<3;i++)rect(663+i*12,67,6.5,6.5,3.25,ink);rect(0,104,PW,1,0,'#e9e9eb');
    }else if(o.kind==='author'){
      photo(o.avatar,29,0,76,76,38);if(!o.avatar)label(Array.from(o.name)[0],67,49,29,550,'#87745c','center');
      const nameW=label(o.name,123,29,24,650,ink,'left',465);
      if(o.level.trim()){const t='Lv'+o.level.trim();g.font='600 16px '+face;const w=nameMeasure(g,t).width+15,x=132+nameW;
        rect(x,8,w,22,11,'#ffa91b');label(t,x+w/2,25,16,600,'#fff','center')}
      label(o.meta,124,59,18,400,gray,'left',560);
    }else if(o.kind==='score'){
      const m=o.m;stars(29,0,29,3,m.score);label(reviewScore(m.score),197,24,25,600,orange);
      if(m.verdict.trim()){g.font='500 17px '+face;const w=Math.min(424,nameMeasure(g,m.verdict).width)+16;
        rect(249,1,w,27,7,'#ffdfc5');label(m.verdict,257,21,17,500,orange,'left',w-16)}
      let x=29;for(const [i,[key,title]] of [['environment','环境'],['service','服务'],['experience','体验']].entries()){
        if(i){rect(x+12,44,1,18,0,'#ccc');x+=30}
        x+=label(title+' '+reviewScore(m[key]),x,60,20,400,'#636366');
      }
    }else if(o.kind==='image'){photo(o.im,0,0,o.w,o.h,11,o.src)}
    else if(o.kind==='shop'){
      const m=o.m;rect(21,0,678,123,14,'#f5f5f6');photo(o.cover,38,17,90,91,10);
      if(!o.cover)icon('M3 9 L5 3 H19 L21 9 Q20 13 17 11 Q14 14 12 11 Q9 14 7 11 Q4 13 3 9 M5 13 V21 H19 V13',62,42,43,'#a68a69');
      const w=label(o.shop,146,44,23,650,ink,'left',491);icon('M9 5 L16 12 L9 19',155+w,28,17,'#444');
      stars(146,57,21,4,m.shopScore);label(reviewScore(m.shopScore),279,76,23,600,orange);
      label([m.district.trim()||m.location.trim(),m.category.trim(),m.tag.trim()].filter(Boolean).join('  ｜  '),146,103,17,400,'#666','left',526);
    }else if(o.kind==='footer'){
      icon('M1 12 Q12 -2 23 12 Q12 26 1 12 Z M15 12 A3 3 0 1 1 9 12 A3 3 0 1 1 15 12',29,20,26,gray);
      label('浏览 '+(o.m.views||'0'),65,41,21,400,gray,'left',270);
      const right=686,w=label('有帮助 '+(o.m.helpful||'0'),right,41,21,400,gray,'right',266);
      icon('M2 10 H6 V22 H2 Z M7 10 Q11 7 12 2 Q16 0 15 6 L14 9 H21 Q23 9 22 13 L20 21 Q20 22 17 22 H7 Z',right-w-40,17,30,'#666');
    }
    g.restore();
  }

  function freshZhihu(){
    const number=max=>(1+Math.floor(Math.random()*max)).toLocaleString('en-US');
    return {bio:'',location:'酒馆',answers:number(4500),votes:number(8000),comments:number(350),
      verified:true,following:true,layout:'3',images:[],source:null,time:'',autoTime:true};
  }
  const zhihuFields=[
    ['bio','答主简介'],['location','编辑地点'],['answers','回答数'],['votes','赞同数'],['comments','评论数'],
    ['verified','显示认证徽章'],['following','显示已关注']
  ];
  function zhihuControls(){
    const panel=make('div');panel.id='zhihuFields';panel.hidden=true;el('natureFields').after(panel);
    for(const [key,label] of zhihuFields){
      const row=make('label'),input=make('input'),toggle=['verified','following'].includes(key);
      row.style.display='block';row.style.marginTop='10px';
      input.id='zh-'+key;
      if(toggle){input.type='checkbox';input.style.width='auto';row.append(input, label)}
      else{input.maxLength=key==='bio'?120:key==='location'?40:8;row.append(label,input)}
      input.oninput=()=>{draft.zhihu[key]=toggle?input.checked:input.value;changed()};
      panel.append(row);
    }
  }
  function syncZhihu(){
    const panel=el('zhihuFields');if(!panel)return;
    panel.hidden=draft.style!=='zhihu';if(panel.hidden)return;
    el('title').previousElementSibling.textContent='问题标题';el('title').placeholder='填写想回答的问题';
    for(const id of ['socialLocation','socialTags'])el(id).closest('label').hidden=true;
    el('autoTags').hidden=true;el('socialLikes').closest('details').hidden=true;
    for(const [key] of zhihuFields){
      const input=el('zh-'+key);
      if(input.type==='checkbox')input.checked=draft.zhihu[key];else input.value=draft.zhihu[key];
    }
  }
  function zhihuCrop(im,crop,layout){
    const mode=layout==='slice9'?'square':layout==='1'?'original':'free';
    return cropBox(im,{...newCrop(),...crop,mode,aspect:4/3},1);
  }
  async function composeZhihu(s){
    const z=s.zhihu,uiFace=journalFonts.modern.stack,family=fontFamily(s.font);
    const ink='#181818',blue='#0066ff',muted='#80838a',left=22,width=PW-2*left;
    const title=s.title.trim()||'未命名问题',name=s.social.name.trim()||'酒馆';
    const avatar=await getPhoto(s.social.avatar),ops=[];
    await loadedFonts(family,s.entries.map(e=>e.text).join(''));
    const font=(size,weight=400)=>weight+' '+size+'px '+uiFace;
    const text=(t,x,y,font,color=ink,align='left')=>ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align});
    const block=(kind,y,values={})=>ops.push({type:'zhihu',kind,y,...values});
    block('nav',0);let y=77;
    const heading=26*s.typography.title/100,hFont=font(heading,650);
    for(const {t} of wrap(title,width-6,hFont)){text(t,25,y+heading,hFont);y+=heading*1.3}
    const answerLabel=(z.answers||'0')+' 个回答 · ';
    y+=26;text(answerLabel,25,y,font(17),muted);measure.font=font(17);
    const followX=25+nameMeasure(measure,answerLabel).width;
    text('关注问题',followX,y,font(17,500),blue);block('next',y-13,{x:followX+77});
    y+=25;block('rule',y);y+=20;
    const authorY=y,bio=z.bio.trim(),nameLines=wrap(name,490,font(20,600));
    const bioLines=wrap(bio,503,font(15.5));
    block('author',y,{avatar,name,following:z.following});
    let base=y+(bio?20:31);
    for(const [i,{t}] of nameLines.entries()){
      text(t,92,base,font(20,600));
      if(i===nameLines.length-1&&z.verified){measure.font=font(20,600);block('badge',base-17,{x:99+nameMeasure(measure,t).width})}
      base+=25;
    }
    for(const {t} of bioLines){text(t,92,base-2,font(15.5),'#62656a');base+=20}
    y=Math.max(authorY+54,base-18)+19;
    const fontSize=18.5*s.typography.body/100,leading=Math.max(fontSize+4,fontSize*s.typography.line/100*.95);
    y=layoutArticleBody(s.entries,{y,left,width,fontSize,bodyFace:family,leading,gap:fontSize*s.typography.gap/100*1.55,ink,text});
    y=await layoutReviewPhotos(z,y,block,zhihuCrop,19,4,4/3);
    const date=z.autoTime||!z.time?localTimeValue():z.time;
    y+=31;for(const {t} of wrap('编辑于 '+date.slice(0,10)+(z.location.trim()?' · '+z.location.trim():''),width,font(16))){
      text(t,left,y,font(16),muted);y+=20;
    }
    block('footer',y,{votes:z.votes||'0',comments:z.comments||'0'});y+=65;
    return {pages:[{height:Math.ceil(y),left,right:left,ops}],style:'zhihu',paper:'#fff',colors:{paper:['#fff',null]},family,left,right:left,label:title,pageGap:0};
  }
  function paintZhihu(g,o){
    const blue='#0066ff',pale='#e2edff',gray='#46484c';
    g.save();g.translate(o.x||0,o.y);g.lineCap='round';g.lineJoin='round';
    function rect(x,y,w,h,r,fill){g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
    function label(t,x,y,size,weight,color,align='left',max=PW){
      g.font=weight+' '+size+'px '+journalFonts.modern.stack;g.textAlign=align;g.fillStyle=color;namePaint(g,t,x,y,max);
    }
    function icon(path,x,y,size=24,color=gray,solid=false){
      g.save();g.translate(x,y);g.scale(size/24,size/24);g.lineWidth=1.8;
      const p=new Path2D(path);if(solid){g.fillStyle=color;g.fill(p)}else{g.strokeStyle=color;g.stroke(p)}g.restore();
    }
    function rule(){rect(0,0,PW,1,0,'#e6e7e9')}
    if(o.kind==='nav'){
      icon('M16 2 L6 12 L16 22',22,16);label('问题',360,37,25,650,'#171717','center');
      icon('M3 11 V21 Q3 22 4 22 H20 Q21 22 21 21 V11 M12 14 V2 M7 7 L12 2 L17 7',672,14,25);rect(0,57,PW,1,0,'#e6e7e9');
    }else if(o.kind==='next'){icon('M8 4 L16 12 L8 20',0,0,14,blue)}
    else if(o.kind==='rule'){rule()}
    else if(o.kind==='author'){
      g.save();g.beginPath();g.arc(48,27,26.5,0,Math.PI*2);g.clip();rect(21,0,54,54,0,'#dbe5ef');
      if(o.avatar){const im=o.avatar,d=Math.min(im.naturalWidth,im.naturalHeight);g.drawImage(im,(im.naturalWidth-d)/2,(im.naturalHeight-d)/2,d,d,21,0,54,54)}
      else label(Array.from(o.name)[0],48,35,22,500,'#506681','center');
      g.restore();rect(621,7,79,36,8,pale);label(o.following?'已关注':'+ 关注',660,31,17,550,blue,'center');
    }else if(o.kind==='badge'){
      icon('M12 0 L23 6 V18 L12 24 L1 18 V6 Z',0,0,18,'#f4aa20',true);
      icon('M12 3 L14.7 8.7 L21 9.5 L16.4 14 L17.5 20.3 L12 17.3 L6.5 20.3 L7.6 14 L3 9.5 L9.3 8.7 Z',4,4,10,'#fff',true);
    }else if(o.kind==='image'){
      const s=o.src;g.beginPath();g.roundRect(0,0,o.w,o.h,6);g.clip();g.drawImage(o.im,s.x,s.y,s.w,s.h,0,0,o.w,o.h);
    }else if(o.kind==='footer'){
      rule();rect(21,12,192,40,9,pale);rect(169,16,1,31,0,'#fff');
      icon('M12 3 L22 21 H2 Z',36,23,19,blue,true);label('赞同 '+o.votes,62,39,18,600,blue,'left',101);
      icon('M2 5 H22 L12 22 Z',184,25,15,blue,true);
      const items=[
        [258,'M12 2 L15 8.5 L22.5 9.6 L17 15 L18.3 22 L12 18.6 L5.7 22 L7 15 L1.5 9.6 L9 8.5 Z','收藏'],
        [370,'M12 21 C9 19 1.4 13 1.4 7.7 C1.4 1.4 9 0 12 5 C15 0 22.6 1.4 22.6 7.7 C22.6 13 15 19 12 21 Z','喜欢'],
        [483,'M2 21 C3 12 7 8 14 8 V3 L23 12 L14 20 V15 Q8 14 2 21 Z','分享'],
        [596,'M6 3 H17 Q22 3 22 9 V14 Q22 19 16 19 H10 L5 23 V19 Q2 18 2 14 V9 Q2 3 6 3 Z','评论 '+o.comments]
      ];
      for(const [x,path,t] of items){icon(path,x,20,23);label(t,x+32,38,17,400,gray,'left',PW-x-44)}
    }
    g.restore();
  }

  function freshVideo(){
    return {photo:null,duration:'12:48',resolution:'1080p',location:'',likes:'12.3K',dislikes:'128',subscribers:'62.8K',related:[]};
  }
  const videoFields=[['duration','视频时长'],['resolution','画质'],['location','地点'],['likes','点赞'],['dislikes','点踩'],['subscribers','订阅人数']];
  function videoInput(parent,label,value,oninput,max=48){
    const row=make('label',label),input=make('input');
    row.style.display='block';input.maxLength=max;input.value=value;
    input.oninput=()=>{oninput(input.value);changed()};row.append(input);parent.append(row);return input;
  }
  function videoControls(){
    const panel=make('div');panel.id='videoFields';panel.hidden=true;el('tbFields').after(panel);
    for(const [key,label] of videoFields){
      videoInput(panel,label,'',v=>draft.video[key]=v).id='video-'+key;
    }
    const details=make('details'),list=make('div'),add=make('button','添加相关视频');
    list.id='videoCards';add.id='addVideoCard';details.append(make('summary','相关视频（选填）'),list,add);panel.append(details);
    add.onclick=()=>{
      draft.video.related.push({title:'',duration:'',views:'',photo:null});
      drawVideoFields();changed();list.lastElementChild.querySelector('input').focus();
    };
  }
  let displayedVideoCards;
  function drawVideoFields(){
    const cards=draft.video.related,list=el('videoCards');displayedVideoCards=cards;list.replaceChildren();
    cards.forEach((card,index)=>{
      const box=make('fieldset');box.className='moment-comment';list.append(box);box.append(make('legend','相关视频 '+(index+1)));
      for(const [key,name] of [['title','标题'],['duration','时长'],['views','播放量']]){
        videoInput(box,name,card[key],v=>card[key]=v,key==='title'?100:18);
      }
      const file=make('input'),choose=make('button',card.photo?'替换缩略图':'上传缩略图'),clear=make('button','移除缩略图'),remove=make('button','删除此条');
      file.type='file';file.accept='image/*';file.hidden=true;clear.hidden=!card.photo;
      choose.onclick=()=>file.click();clear.onclick=()=>{card.photo=null;drawVideoFields();changed()};
      file.onchange=async()=>{
        const blob=file.files[0];file.value='';if(!blob)return;
        const photo={id:uid(),blob};
        try{await getPhoto(photo);if(!dead&&draft.video.related.includes(card)){card.photo=photo;drawVideoFields();changed()}}
        catch{notice('缩略图读取失败，请重新选图。')}
      };
      remove.onclick=()=>{cards.splice(index,1);drawVideoFields();changed()};
      box.append(choose,file,clear,remove);
    });
    el('addVideoCard').hidden=cards.length>=4;
  }
  function syncVideo(){
    const panel=el('videoFields');if(!panel)return;
    panel.hidden=draft.style!=='video';if(panel.hidden)return;
    el('title').previousElementSibling.textContent='视频标题';el('title').placeholder='填写视频标题';
    for(const [key] of videoFields)el('video-'+key).value=draft.video[key];
    if(displayedVideoCards!==draft.video.related)drawVideoFields();
    for(const id of ['socialLocation','socialTags'])el(id).closest('label').hidden=true;
    el('autoTags').hidden=true;el('socialLikes').closest('details').hidden=true;
    el('file').multiple=false;el('photoChoice').hidden=true;
    el('upload').textContent=draft.video.photo?'替换视频封面':'上传视频封面';
  }
  function videoCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:682/297},1)}
  async function composeVideo(s){
    const v=s.video,family=fontFamily(s.font),uiFont=(size,weight=400)=>weight+' '+size+'px '+journalFonts.modern.stack;
    const title=s.title.trim()||'未命名视频',name=s.social.name.trim()||'酒馆';
    const cards=v.related.filter(c=>c.photo||[c.title,c.views,c.duration].some(value=>value.trim()));
    const [hero,avatar,...thumbs]=await Promise.all([v.photo,s.social.avatar,...cards.map(c=>c.photo)].map(getPhoto));
    const ops=[],paper='#0b0b0b',foreground='#f4f4f4',muted='#aaa',orange='#ff9900';
    const text=(t,x,y,font,color=foreground)=>ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align:'left'});
    const block=(kind,y,extra={})=>ops.push({type:'video',kind,y,...extra});
    await loadedFonts(family,s.entries.map(e=>e.text).join(''));
    block('header',0);block('player',117,{hero,src:hero?videoCrop(hero,v.photo.crop):null,duration:v.duration});
    let y=430;
    const titleSize=26*s.typography.title/100;
    for(const {t} of wrap(title,682,uiFont(titleSize,700))){text(t,19,y+titleSize,uiFont(titleSize,700));y+=titleSize*1.3}
    block('info',y,{v,name,avatar});y+=171;
    const size=17*s.typography.body/100,line=Math.max(size+3,size*s.typography.line/100*.85),gap=size*s.typography.gap/100;
    const paragraphs=[];
    for(const entry of s.entries){
      if(!paragraphs.length||entry.join!=='inline'||entry.mark||paragraphs.at(-1).mark)paragraphs.push({text:'',mark:entry.mark,spans:[]});
      const p=paragraphs.at(-1),off=p.text.length;p.text+=entry.text;
      p.spans.push(...(entry.spans||[]).map(sp=>({...sp,a:sp.a+off,b:sp.b+off})));
    }
    if(paragraphs.length){
      text('Description',19,y+20,uiFont(20,700));y+=29;
      for(const [i,p] of paragraphs.entries()){
        if(i)y+=gap;
        const font=(p.mark?'600 ':'400 ')+size+'px '+family;
        for(const {t,offset} of flowLines(p.text,newPara=>{if(newPara)y+=gap;return 682},font)){
          let x=19,at=offset;
          const part=(str,color)=>{if(!str)return;text(str,x,y+size,font,color);measure.font=font;x+=nameMeasure(measure,str).width};
          for(const sp of p.spans){if(sp.b<=offset)continue;if(sp.a>=offset+t.length)break;const a=Math.max(offset,sp.a),b=Math.min(offset+t.length,sp.b);part(p.text.slice(at,a),muted);part(p.text.slice(a,b),sp.ink);at=b}
          part(p.text.slice(at,offset+t.length),muted);y+=line;
        }
      }
      y+=11;text('Show less  ⌃',19,y+16,uiFont(15,600),orange);y+=28;
    }
    if(cards.length){
      y+=12;block('related',y);y+=60;
      for(let i=0;i<cards.length;i+=2){
        let rowHeight=102;
        cards.slice(i,i+2).forEach((card,col)=>{
          const x=19+col*357;
          block('thumb',y,{x,im:thumbs[i+col],duration:card.duration.trim()});
          let baseline=y+21;
          for(const {t} of wrap(card.title.trim(),col?120:138,uiFont(16))){text(t,x+202,baseline,uiFont(16));baseline+=22}
          if(card.views.trim()){
            for(const {t} of wrap(card.views.trim()+' views · HD',col?120:138,uiFont(15))){text(t,x+202,baseline+5,uiFont(15),muted);baseline+=20}
          }
          rowHeight=Math.max(rowHeight,baseline-y+4);
        });
        y+=rowHeight+(i+2<cards.length?14:0);
      }
    }
    return {pages:[{height:Math.ceil(y+15),left:19,right:19,ops}],style:'video',paper,ink:[foreground,null],accent:[orange,null],colors:{paper:[paper,null]},family,left:19,right:19,label:title,pageGap:0};
  }
  const videoIcons={
    search:'M17 17l6 6 M19 10a9 9 0 1 1-18 0 9 9 0 1 1 18 0',
    play:'M4 1l18 11L4 23z',
    sound:'M1 8h5l6-5v18l-6-5H1z M16 6q6 6 0 12 M19 3q9 9 0 18',
    screen:'M2 9V2h7m6 0h7v7m0 6v7h-7m-6 0H2v-7',
    settings:'M1 4h22v16H1z M6 9v5m4-7v7m4-4v6m4-7v4',
    like:'M1 10h3v12H1z M7 22V10l6-8q3-2 2 3l-1 5h8q2 0 1 3l-2 7q-.5 2-3 2z',
    plus:'M12 2v20 M2 12h20',share:'M2 20q2-13 13-15V1l8 7-8 7v-5q-8 0-13 10z',
    download:'M12 2v14m-6-6 6 6 6-6 M2 17v5h20v-5',
    flag:'M2 23V2q6-3 11 1 5 3 9 0v12q-5 3-10 0-4-3-10-1'
  };
  function paintVideo(g,o){
    const fg='#f5f5f5',gray='#b6b6b6',orange='#ff9900',face=journalFonts.modern.stack;
    g.save();g.translate(0,o.y);g.lineCap='round';g.lineJoin='round';
    const box=(x,y,w,h,r,color)=>{g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()};
    function label(t,x,y,size,color=fg,weight=400,max=720){
      g.font=weight+' '+size+'px '+face;g.fillStyle=color;g.textAlign='left';namePaint(g,t,x,y,max);return Math.min(max,nameMeasure(g,t).width);
    }
    function icon(key,x,y,size,color=gray,fill=false,flip=false){
      g.save();g.translate(x,y+(flip?size:0));g.scale(size/24,(flip?-1:1)*size/24);
      const p=new host.Path2D(videoIcons[key]);g.lineWidth=1.8;g.strokeStyle=color;g.fillStyle=color;
      if(fill)g.fill(p);else g.stroke(p);g.restore();
    }
    function frame(im,x,y,w,h,r,crop){
      g.save();g.beginPath();g.roundRect(x,y,w,h,r);g.clip();box(x,y,w,h,0,'#202020');
      if(im){const b=crop||cropBox(im,{...newCrop(),mode:'free',aspect:w/h},1);g.drawImage(im,b.x,b.y,b.w,b.h,x,y,w,h)}
      g.restore();
    }
    if(o.kind==='header'){
      for(const y of [16,26,36])box(19,y,30,4.5,2.2,orange);
      box(74,0,1,58,0,'#292929');const end=97+label('Porn',97,41,35,fg,700);
      box(end+3,9,70,41,5,orange);label('hub',end+7,40,34,'#080808',700,62);
      icon('search',468,17,24);box(514,0,1,48,0,'#292929');label('Log in',537,35,17,fg,600);
      box(611,10,90,38,6,orange);label('Sign up',626,35,17,'#090909',700);
      box(0,58,720,1,0,'#333');
      for(const [t,x] of [['Home',19],['Videos',112],['Categories',212],['Pornstars',357],['Community',481],['Upload',643]]){
        const w=label(t,x,87,18,t==='Videos'?orange:gray,600);
        if(t==='Categories'||t==='Community'){g.strokeStyle=gray;g.lineWidth=2;g.beginPath();g.moveTo(x+w+6,79);g.lineTo(x+w+10,83);g.lineTo(x+w+14,79);g.stroke()}
      }
      box(0,101,720,1,0,'#333');box(91,99,99,3,0,orange);
    }else if(o.kind==='player'){
      frame(o.hero,19,0,682,297,6,o.src);
      g.save();g.beginPath();g.roundRect(19,0,682,297,6);g.clip();
      const grad=g.createLinearGradient(0,227,0,297);grad.addColorStop(0,'transparent');grad.addColorStop(1,'#000c');box(19,226,682,71,0,grad);g.restore();
      box(30,254,660,3,1.5,'#ffffff65');box(30,254,14,3,1.5,'#eee');
      icon('play',35,268,20,fg,true);label('0:00'+(o.duration?' / '+o.duration:''),71,283,16,fg,500,320);
      icon('sound',566,268,22,fg);icon('settings',614,268,24,fg);icon('screen',663,268,20,fg);
    }else if(o.kind==='info'){
      box(19,7,30,19,3,'#999');label('HD',23,22,14,'#111',700);
      label([o.v.resolution,o.v.duration,o.v.location].filter(Boolean).join('  ·  '),59,22,16,'#969696',400,640);
      for(const [key,x,title,limit,flip] of [['like',27,o.v.likes,70],['like',143,o.v.dislikes,65,true],['plus',245,'Add to',75],['share',365,'Share',68],['download',477,'Download',88],['flag',616,'Report',66]]){
        icon(key,x,49,20,gray,false,flip);label(title,x+28,64,15,gray,500,limit);
      }
      box(19,85,682,1,0,'#303030');frame(o.avatar,19,98,51,51,26);
      label(o.name,90,118,21,fg,600,458);label(o.v.subscribers+' Subscribers',90,143,16,'#999',400,460);
      box(581,104,117,39,6,orange);label('Subscribe',600,130,17,'#080808',700,89);
      box(19,161,682,1,0,'#303030');
    }else if(o.kind==='related'){
      box(19,0,682,1,0,'#383838');label('Related Videos',19,40,22,fg,700);label('More Videos ›',591,39,16,orange,600,110);
    }else{
      frame(o.im,o.x,0,190,101,5);if(!o.im)icon('play',o.x+88,41,18,'#666',true);
      if(o.duration){g.font='600 14px '+face;const w=Math.min(170,nameMeasure(g,o.duration).width+12);
        box(o.x+185-w,73,w,23,3,'#000c');label(o.duration,o.x+191-w,90,14,fg,600,w-10)}
    }
    g.restore();
  }

  function freshTaobao(){
    return {price:'39.90',coupon:'每300减30',origin:'义乌',shipping:'快递：免运费',service:'7天无理由退货 · 运费险 · 正品保障',shop:'',followCharacter:true,tagline:'日常好物 · 店主精选',photo:null,logo:null};
  }
function migrateTaobao(old){
  const defaults=freshTaobao(),product={...defaults,...old};
  if(!old||typeof old.followCharacter==='boolean')return product;
  for(const [key,previous] of Object.entries({price:'2680',origin:'青海',tagline:'匠心手作 · 高原织物'})){
    if(old[key]===previous)product[key]=defaults[key];
  }
  product.followCharacter=old.shop==null||old.shop==='白龙江手作铺';
  if(product.followCharacter)product.shop='';
  return product;
}
  let taobaoCharacter='';
  function taobaoShop(product){return product.followCharacter?(taobaoCharacter||'酒馆')+'手作店铺':product.shop}
  const productFields=[
    ['price','价格',12],['coupon','优惠',30],['origin','发货地',24],['shipping','配送',60],
    ['service','服务',120],['shop','店铺名',48],['tagline','店铺简介',80]
  ];
  function taobaoControls(){
    const panel=make('div');panel.id='tbFields';panel.hidden=true;el('xFields').after(panel);
    for(const [key,label,max] of productFields){
      const row=make('label',label),input=make('input');
      input.id='tb-'+key;input.maxLength=max;row.style.display='block';row.append(input);panel.append(row);
      input.oninput=()=>{draft.taobao[key]=input.value;if(key==='shop'){draft.taobao.followCharacter=false;el('tb-follow').disabled=false}changed()};
      if(key==='shop'){
        const follow=make('button','跟随角色');follow.id='tb-follow';panel.append(follow);
        follow.onclick=()=>{draft.taobao.followCharacter=true;draft.taobao.shop='';captureAuthor();syncTaobao();changed()};
      }
    }
    const choose=make('button','上传店标'),file=make('input'),reset=make('button','使用角色头像');
    file.type='file';file.accept='image/*';file.hidden=true;panel.append(choose,reset,file);
    choose.onclick=()=>file.click();reset.onclick=()=>{draft.taobao.logo=null;changed()};
    file.onchange=async()=>{
      const target=draft.taobao,blob=file.files[0];file.value='';if(!blob)return;
      const logo={id:uid(),blob};
      try{await getPhoto(logo);if(!dead&&target===draft.taobao){target.logo=logo;changed()}}
      catch{notice('这张店标无法读取，请选择其他图片。')}
    };
  }
  function syncTaobao(){
    const active=draft.style==='taobao',panel=el('tbFields');if(!panel)return;
    panel.hidden=!active;el('title').previousElementSibling.textContent=active?'商品名称':'标题';
    el('title').placeholder=active?'店主私藏好物':'写下标题，也可以留白';
    if(!active)return;
    for(const [key] of productFields)el('tb-'+key).value=key==='shop'?taobaoShop(draft.taobao):draft.taobao[key];
    el('tb-follow').disabled=draft.taobao.followCharacter;
    el('socialFields').hidden=true;el('file').multiple=false;el('photoChoice').hidden=true;
    el('upload').textContent=draft.taobao.photo?'替换商品主图':'上传商品主图';
  }
  function taobaoCrop(im,c){return cropBox(im,{...newCrop(),...c,mode:'free',aspect:720/318},1)}
  async function composeTaobao(s){
    const product=s.taobao,shop=taobaoShop(product),uiFace=journalFonts.modern.stack,bodyFace=fontFamily(s.font);
    const title=s.title.trim()||'店主私藏好物';
    const [hero,logo]=await Promise.all([getPhoto(product.photo),getPhoto(product.logo||s.social.avatar)]);
    const ops=[],ink='#161616',orange='#ff5700',gray='#777777';
    const uiFont=(size,weight=400)=>weight+' '+size+'px '+uiFace;
    const fontSize=18*s.typography.body/100,bodyFont='400 '+fontSize+'px '+bodyFace;
    await loadedFonts(bodyFace,s.entries.map(e=>e.text).join(''));
    const block=(kind,y,values={})=>ops.push({type:'taobao',kind,y,...values});
    const text=(t,x,y,font,color=ink,align='left')=>ops.push({type:'text',t,x,y,font,color:Array.isArray(color)?color:[color,null],align});
    block('nav',0);let y=60;
    if(hero){ops.push({type:'photo',im:hero,src:taobaoCrop(hero,product.photo.crop),x:0,y,w:720,h:318});y+=318}
    block('price',y,{price:product.price,coupon:product.coupon});y+=56;
    const titleSize=23*s.typography.title/100,tf=uiFont(titleSize,600);
    for(const {t} of wrap(title,617,tf)){text(t,26,y+titleSize,tf);y+=titleSize*1.34}
    y+=12;
    for(const [icon,label,value] of [['truck','发货',[product.origin,product.shipping].filter(Boolean).join('   |   ')],['shield','服务',product.service]]){
      const lines=wrap(value,548,uiFont(17)),height=Math.max(47,lines.length*24+20);
      block('row',y,{icon,label,height});lines.forEach(({t},i)=>text(t,119,y+30+i*24,uiFont(17)));y+=height;
    }
    block('shop',y,{logo,shop,tagline:product.tagline});y+=86;
    block('tabs',y);y+=59;
    const leading=Math.max(fontSize+4,fontSize*s.typography.line/100),gap=fontSize*s.typography.gap/100*2.35;
    y+=19;
    y=layoutArticleBody(s.entries,{y,left:43,width:634,fontSize,bodyFace,leading,gap,ink,text});y+=16;block('footer',y);y+=72;
    return {pages:[{height:Math.ceil(y),left:43,right:43,ops}],style:'taobao',paper:'#fff',ink:[ink,null],accent:[orange,null],colors:{paper:['#fff',null]},family:bodyFace,left:43,right:43,label:title,pageGap:0};
  }

  // All symbols share a 24-unit coordinate system. The two-character masthead is drawn in strokes.
  const tbPaths={
    back:'M16 2 6 12l10 10',search:'M20.5 20.5 16 16 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    share:'M6 11 17 5 M6 13l11 6 M6 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M22 4a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M22 20a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    cart:'M1 2h3l3.5 15H21l2-11H5 M9 21a1.2 1.2 0 1 1-2.4 0A1.2 1.2 0 1 1 9 21 M21 21a1.2 1.2 0 1 1-2.4 0A1.2 1.2 0 1 1 21 21',
    star:'M12 1.5l3.4 6.7 7.3 1.1-5.3 5.3 1.3 7.3-6.7-3.5-6.7 3.5 1.3-7.3-5.3-5.3 7.3-1.1z',
    truck:'M2 17V5h13v12 M15 8h4l4 5v5h-3 M5 18H2m7 0h6 M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M20 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
    shield:'M12 1Q7 4 3 5v7q0 7 9 11 9-4 9-11V5q-4-1-9-4z M7.5 12l3 3 6-6',
    next:'M9 4l8 8-8 8',store:'M2 9l2-7h16l2 7q-1 5-5 2-3 4-5 0-3 4-6 0-4 3-4-2z M3 13v9h18v-9',
    chat:'M4 18q-3-6 0-11Q8 0 15 2q9 2 8 11-1 8-10 9l-8-1-4 1z M8.5 9h.3m5.5 0h.3',
    wordmark:'M2 3l3 2 M1 10l3 2 M5 15l-4 7 M12 2l-5 7 M11 5h16v14q0 4-4 4h-3 M13 9l-3 4 M13 10h9 M10 15h12 M16 11v9 M10 18v3l12-1v-3 M43 2l2 2 M33 9V6h23v3 M36 11h17 M44 11v11 M37 16h15 M34 22h21 M49 18l2 2'
  };
  function paintTaobao(g,o){
    const orange='#ff5700',gray='#888',ink='#161616',face=journalFonts.modern.stack;
    g.save();g.translate(0,o.y);g.lineCap='round';g.lineJoin='round';
    function icon(key,x,y,size,color=ink,weight=1.7){
      g.save();g.translate(x,y);g.scale(size/24,size/24);g.strokeStyle=color;g.lineWidth=weight;
      g.stroke(new host.Path2D(tbPaths[key]));g.restore();
    }
    function rect(x,y,w,h,color,r=0){g.fillStyle=color;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
    function label(value,x,y,size,color=ink,weight=400,align='left',width=720){
      g.font=weight+' '+size+'px '+face;g.fillStyle=color;g.textAlign=align;
      namePaint(g,value,x,y,width);return Math.min(width,nameMeasure(g,value).width);
    }
    function pill(x,y,w,h,color){rect(x,y,w,h,color,h/2)}
    function dot(x,y,r,color){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill()}
    if(o.kind==='nav'){
      icon('back',23,19,24);icon('wordmark',64,17,25,orange,2.75);
      pill(143,11,399,38,'#f5f5f5');icon('search',159,21,19,'#999',2);label('搜索宝贝',186,38,18,'#999');
      icon('share',564,18,24);icon('cart',615,17,26);for(const x of [670,679,688])dot(x,30,2.1,orange);
    }else if(o.kind==='price'){
      const price=(o.price||'0').replace(/^[￥¥]\s*/,'');
      label('¥',26,42,25,orange,500);const w=label(price,46,43,34,orange,500,'left',330);
      if(o.coupon.trim()){g.font='400 18px '+face;const width=Math.min(235,nameMeasure(g,o.coupon).width+33);const x=61+w;
        pill(x,17,width,27,'#fff0e2');label(o.coupon,x+10,37,18,'#61351c',400,'left',width-31);icon('next',x+width-19,24,13,'#61351c')}
      icon('star',665,37,25,gray);label('收藏',678,81,15,gray,400,'center');
    }else if(o.kind==='row'){
      rect(26,0,668,1,'#eee');icon(o.icon,26,(o.height-22)/2,22,gray);
      label(o.label,66,31,17,'#393939');icon('next',676,(o.height-18)/2,18,gray);
    }else if(o.kind==='shop'){
      rect(0,0,720,5,'#f4f4f4');g.save();g.beginPath();g.arc(49,44,24,0,Math.PI*2);g.clip();
      if(o.logo){const d=Math.min(o.logo.naturalWidth,o.logo.naturalHeight);g.drawImage(o.logo,(o.logo.naturalWidth-d)/2,(o.logo.naturalHeight-d)/2,d,d,25,20,48,48)}
      else{rect(25,20,48,48,'#fff0e2');icon('store',36,31,26,orange)}
      g.restore();label(o.shop,89,41,20,ink,600,'left',494);label(o.tagline,89,66,16,'#777',400,'left',494);
      g.strokeStyle=orange;g.lineWidth=1;g.beginPath();g.roundRect(615,27,79,33,17);g.stroke();label('进店',632,50,17,orange);icon('next',669,36,15,orange);rect(0,82,720,4,'#f4f4f4');
    }else if(o.kind==='tabs'){
      for(const [x,t] of [[130,'宝贝'],[360,'评价'],[590,'详情']])label(t,x,37,21,x===590?orange:'#777',600,'center');
      rect(0,57,720,1,'#eee');rect(560,55,60,3,orange,1.5);
    }else{
      rect(0,0,720,1,'#ececec');
      for(const [x,key,t] of [[57,'store','店铺'],[140,'chat','客服'],[224,'star','收藏']]){
        icon(key,x-12,14,24,key==='store'?orange:ink);label(t,x,57,14,ink,400,'center');
      }
      g.save();g.beginPath();g.roundRect(270,12,425,49,20);g.clip();const gradient=g.createLinearGradient(270,0,695,0);
      gradient.addColorStop(0,'#ffb900');gradient.addColorStop(.504,'#ff9400');gradient.addColorStop(.505,'#ff7300');gradient.addColorStop(1,'#ff5100');
      rect(270,12,425,49,gradient);g.restore();label('加入购物车',376,44,18,'#fff',600,'center');label('立即购买',588,44,18,'#fff',600,'center');
    }
    g.restore();
  }

  function randomXCounts(){const r=()=>Math.floor(50+Math.random()*950);return {reposts:String(r()),quotes:String(r()),likes:(r()*7).toLocaleString('en-US'),bookmarks:String(r()),views:(10+Math.random()*90).toFixed(1)+'K'}}
  function xControls(){
    el('xFields').innerHTML='<label>用户名<input id="xHandle" placeholder="@username" maxlength="40"></label><label>来源<input id="xDevice" maxlength="50"></label><label><input id="xVerified" type="checkbox"> 显示蓝色认证</label><label><input id="xStatusBar" type="checkbox"> 显示手机状态栏</label><label>电量百分比<input id="xBattery" type="number" min="0" max="100"></label><details open><summary>互动统计</summary><button id="xRandom">随机一组</button>'+[['Reposts','转发'],['Quotes','引用'],['Likes','点赞'],['Bookmarks','收藏'],['Views','浏览']].map(([k,l])=>'<label>'+l+'<input id="x'+k+'" maxlength="9"></label>').join('')+'</details>';
    for(const k of ['Handle','Device','Reposts','Quotes','Likes','Bookmarks','Views'])el('x'+k).oninput=e=>{draft.xpost[k.toLowerCase()]=e.target.value;changed()};
    for(const k of ['Verified','StatusBar'])el('x'+k).onchange=e=>{draft.xpost[k[0].toLowerCase()+k.slice(1)]=e.target.checked;changed()};
    el('xBattery').oninput=e=>{draft.xpost.battery=clamp(Number(e.target.value)||0,0,100);changed()};
    el('xRandom').onclick=()=>{Object.assign(draft.xpost,randomXCounts());syncX();changed()};
  }
  function syncX(){
    if(!el('xHandle'))return;const b=draft.xpost;el('xFields').hidden=draft.style!=='xpost';
    for(const k of ['Handle','Device','Reposts','Quotes','Likes','Bookmarks','Views'])el('x'+k).value=b[k.toLowerCase()];
    el('xVerified').checked=b.verified;el('xStatusBar').checked=b.statusBar;el('xBattery').value=b.battery;
  }
  function xFrames(layout,im){
    if(layout==='1')return [{x:0,y:0,w:680,h:clamp(im?680*im.naturalHeight/im.naturalWidth:400,260,560)}];
    if(layout==='2')return [{x:0,y:0,w:338,h:330},{x:342,y:0,w:338,h:330}];
    if(layout==='3')return [{x:0,y:0,w:338,h:400},{x:342,y:0,w:338,h:198},{x:342,y:202,w:338,h:198}];
    return [{x:0,y:0,w:338,h:198},{x:342,y:0,w:338,h:198},{x:0,y:202,w:338,h:198},{x:342,y:202,w:338,h:198}];
  }
  async function composeX(s){
    const b=s.xpost,family=fontFamily(s.font),font=(sz,strong=false)=>(strong?'600 ':'400 ')+sz+'px '+family;
    const uiFamily=journalFonts.modern.stack,uiFont=(sz,strong=false)=>(strong?'600 ':'400 ')+sz+'px '+uiFamily;
    const colors={paper:['#000000',null],body:['#e7e9ea',null],title:['#ffffff',null],em:['#1d9bf0',null],credit:['#a1a6ae',null]};
    const page={height:1000,left:30,right:30,ops:[]},ops=page.ops,now=new host.Date(),name=s.social.name.trim()||'酒馆';
    const text=(t,x,y,f,color=colors.body)=>ops.push({type:'text',t,x,y,font:f,color,align:'left'});
    const avatar=await getPhoto(s.social.avatar),top=b.statusBar?42:0;
    await Promise.all([loadedFonts(family,name+b.handle+s.entries.map(e=>e.text).join('')),loadedFonts(uiFamily,name+b.handle+'0123456789% Post Translate Reposts Quotes Likes Bookmarks Views Twitter for iPhone')]);
    ops.push({type:'xpost',kind:'nav',y:0,status:b.statusBar,battery:b.battery,clock:(now.getHours()%12||12)+':'+String(now.getMinutes()).padStart(2,'0')});
    ops.push({type:'xpost',kind:'author',y:top+81,name,avatar,handle:b.handle,verified:b.verified});
    let y=top+164;const size=21*s.typography.body/100,line=Math.max(size+5,size*s.typography.line/100*1.45/1.7),gap=size*s.typography.gap/100*1.5;
    let pending='',spans=[],marked=false;
    function flush(){
      if(!pending)return;const f=font(size);
      for(const {t,offset:pos} of flowLines(pending,newPara=>{if(newPara)y+=gap;return 660},f)){
        let x=30,at=pos;measure.font=f;
        const part=(v,c)=>{if(!v)return;text(v,x,y+size,f,c);x+=nameMeasure(measure,v).width};
        for(const sp of spans){if(sp.b<=pos)continue;if(sp.a>=pos+t.length)break;const a=Math.max(pos,sp.a),end=Math.min(pos+t.length,sp.b);part(pending.slice(at,a),marked?colors.em:colors.body);part(pending.slice(a,end),sp.ink);at=end}
        part(pending.slice(at,pos+t.length),marked?colors.em:colors.body);y+=line;
      }pending='';spans=[];
    }
    s.entries.forEach((e,i)=>{if(i===0||e.join!=='inline'||marked||e.mark){flush();if(i)y+=gap}marked=e.mark;const off=pending.length;spans.push(...(e.spans||[]).map(v=>({...v,a:v.a+off,b:v.b+off})));pending+=e.text});flush();
    const pictures=b.images.slice(0,Number(b.layout));
    if(pictures.length){const ims=await Promise.all(pictures.map(getPhoto)),frames=xFrames(b.layout,ims[0]);y+=14;
      const h=Math.max(...frames.map(f=>f.y+f.h));ops.push({type:'xpost',kind:'media',y,x:20,w:680,h,frames:frames.slice(0,ims.length).map((f,i)=>({...f,im:ims[i],src:cropBox(ims[i],{...newCrop(),...pictures[i].crop,mode:'free',aspect:f.w/f.h},1)}))});y+=h;
    }
    y+=32;text('Translate post',25,y,uiFont(19),colors.em);y+=42;
    let date=b.autoTime?now:new host.Date(b.time);if(Number.isNaN(date.getTime()))date=now;
    const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const stamp=(date.getHours()%12||12)+':'+String(date.getMinutes()).padStart(2,'0')+' '+(date.getHours()<12?'AM':'PM')+' · '+months[date.getMonth()]+' '+date.getDate()+', '+date.getFullYear();
    const lead=stamp+(b.device.trim()?' · ':''),full=lead+b.device.trim(),mf=uiFont(18);measure.font=mf;
    for(const {t,offset} of wrap(full,670,mf)){
      const gray=t.slice(0,Math.max(0,lead.length-offset)),blue=t.slice(gray.length);text(gray,25,y,mf,colors.credit);measure.font=mf;text(blue,25+nameMeasure(measure,gray).width,y,mf,colors.em);y+=26;
    }
    y+=4;ops.push({type:'xpost',kind:'footer',y,stats:[['Reposts',b.reposts],['Quotes',b.quotes],['Likes',b.likes],['Bookmarks',b.bookmarks],['Views',b.views]]});y+=120;
    page.height=Math.ceil(y);return {pages:[page],style:'xpost',paper:'#000000',ink:colors.body,accent:colors.em,colors,left:30,right:30,family,uiFamily,label:s.title,pageGap:0};
  }
  function paintX(g,o,plan){
    g.save();g.translate(o.x||0,o.y||0);g.lineCap='round';g.lineJoin='round';const family=plan.uiFamily||journalFonts.modern.stack,gray='#a1a6ae';
    const label=(t,x,y,sz=20,c='#e7e9ea',bold=false)=>{g.font=(bold?'600 ':'400 ')+sz+'px '+family;g.fillStyle=c;g.textAlign='left';namePaint(g,t,x,y)};
    const path=(p,c='#e7e9ea',w=2)=>{g.beginPath();g.strokeStyle=c;g.lineWidth=w;p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
    const box=(x,y,w,h,r,c)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=c;g.fill()};
    const stroke=(c=gray,w=2)=>{g.strokeStyle=c;g.lineWidth=w;g.stroke()};
    if(o.kind==='nav'){
      if(o.status){
        label(o.clock,36,29,22,'#fff',true);
        // Center the three symbols on y=21.5; keep uniform optical height.
        for(let i=0;i<4;i++)box(577+i*7,30-(7+i*4),5,7+i*4,1,'#fff');
        for(const r of [7,13,19]){g.beginPath();g.arc(629,31,r,Math.PI*1.24,Math.PI*1.76);stroke('#fff',2.6)}box(627.5,29,3,3,1.5,'#fff');
        box(656,12,38,19,4.5,'#fff');box(696,18,2,7,1,'#fff');
        const battery=String(clamp(Math.round(Number(o.battery)||0),0,100))+'%';
        let batterySize=16;g.font='600 '+batterySize+'px '+family;while(nameMeasure(g,battery).width>32){batterySize-=.25;g.font='600 '+batterySize+'px '+family}
        const metrics=nameMeasure(g,battery),ascent=metrics.actualBoundingBoxAscent,descent=metrics.actualBoundingBoxDescent;
        label(battery,675-metrics.width/2,21.5+(ascent-descent)/2,batterySize,'#000',true);
      }
      const t=o.status?42:0;path([[39,t+20],[28,t+31],[39,t+42]],'#fff',2.8);path([[28,t+31],[52,t+31]],'#fff',2.8);
      g.font='600 27px '+family;label('Post',(720-nameMeasure(g,'Post').width)/2,t+40,27,'#fff',true);path([[0,t+65],[720,t+65]],'#2f3336',.8);
    }else if(o.kind==='author'){
      g.save();g.beginPath();g.arc(59,32,32,0,Math.PI*2);g.clip();if(o.avatar){const im=o.avatar,d=Math.min(im.naturalWidth,im.naturalHeight);g.drawImage(im,(im.naturalWidth-d)/2,(im.naturalHeight-d)/2,d,d,27,0,64,64)}else box(27,0,64,64,0,'#333');g.restore();
      let name=o.name;g.font='600 22px '+family;while(nameMeasure(g,name).width>470)name=Array.from(name).slice(0,-2).join('')+'…';label(name,106,25,22,'#fff',true);
      if(o.verified){const x=106+nameMeasure(g,name).width+22;g.beginPath();for(let i=0;i<24;i++){const a=i*Math.PI/12,r=i%2?9:11;const px=x+Math.cos(a)*r,py=17+Math.sin(a)*r;i?g.lineTo(px,py):g.moveTo(px,py)}g.closePath();g.fillStyle='#1d9bf0';g.fill();path([[x-4,17],[x-1,20],[x+5,14]],'#000',1.8)}
      let handle=(o.handle.trim()||'@user');if(!handle.startsWith('@'))handle='@'+handle;label(handle,106,50,20,gray);for(const x of [675,683,691])box(x,15,3,3,1.5,gray);
    }else if(o.kind==='media'){
      g.save();g.beginPath();g.roundRect(0,0,o.w,o.h,22);g.clip();g.fillStyle='#16181c';g.fillRect(0,0,o.w,o.h);
      for(const f of o.frames)g.drawImage(f.im,f.src.x,f.src.y,f.src.w,f.src.h,f.x,f.y,f.w,f.h);g.restore();g.beginPath();g.roundRect(.5,.5,o.w-1,o.h-1,22);stroke('#2f3336',1);
    }else{
      path([[23,0],[697,0]],'#2f3336',.9);path([[23,53],[697,53]],'#2f3336',.9);
      const lengths=sz=>o.stats.map(([k,v])=>{g.font='600 '+sz+'px '+family;const a=nameMeasure(g,String(v||'0')).width;g.font='400 '+sz+'px '+family;return a+nameMeasure(g,' '+k).width});
      let size=18,widths=lengths(size);while(widths.reduce((a,b)=>a+b,0)+40>674&&size>10){size-=.5;widths=lengths(size)}
      const gap=(674-widths.reduce((a,b)=>a+b,0))/4;let x=23;
      o.stats.forEach(([k,v],i)=>{const value=String(v||'0');label(value,x,33,size,'#fff',true);g.font='600 '+size+'px '+family;const w=nameMeasure(g,value).width;label(' '+k,x+w,33,size,gray);x+=widths[i]+gap});
      for(const [i,cx] of [74,218,362,506,650].entries()){
        // A shared 28px cell, centerline and 2.1px stroke; repost is wider optically.
        g.save();g.translate(cx-14,76);
        if(i===0){g.beginPath();g.moveTo(14,2);g.bezierCurveTo(6,2,2,6,2,11);g.bezierCurveTo(2,17,6,20,12,20);g.lineTo(12,26);g.bezierCurveTo(16,23,26,18,26,11);g.bezierCurveTo(26,6,22,2,14,2);stroke(gray,2.1)}
        if(i===1){path([[0,9],[5,4],[10,9]],gray,2.1);g.beginPath();g.moveTo(5,4);g.lineTo(5,18);g.quadraticCurveTo(5,23,10,23);g.lineTo(16,23);stroke(gray,2.1);path([[28,19],[23,24],[18,19]],gray,2.1);g.beginPath();g.moveTo(23,24);g.lineTo(23,10);g.quadraticCurveTo(23,5,18,5);g.lineTo(12,5);stroke(gray,2.1)}
        if(i===2){g.beginPath();g.moveTo(14,25);g.bezierCurveTo(9,21,2,15,2,9);g.bezierCurveTo(2,1,10,0,14,6);g.bezierCurveTo(18,0,26,1,26,9);g.bezierCurveTo(26,15,19,21,14,25);stroke(gray,2.1)}
        if(i===3){path([[5,26],[5,2],[23,2],[23,26],[14,20],[5,26]],gray,2.1)}
        if(i===4){g.beginPath();g.moveTo(3,17);g.lineTo(3,23);g.quadraticCurveTo(3,25,5,25);g.lineTo(23,25);g.quadraticCurveTo(25,25,25,23);g.lineTo(25,17);stroke(gray,2.1);path([[14,18],[14,2]],gray,2.1);path([[7,9],[14,2],[21,9]],gray,2.1)}g.restore();
      }
    }g.restore();
  }
    const journalFonts={
    inherit:{label:'跟随酒馆'},
    modern:{label:'现代黑体 · SF / 苹方风格',stack:'-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK", sans-serif'},
    zhuque:{label:'朱雀仿宋',family:'Zhuque Fangsong (technical preview)',url:'https://fontsapi.zeoseven.com/7/main/result.css'},
    jinghua:{label:'京华老宋',family:'KingHwaOldSong',url:'https://fontsapi.zeoseven.com/309/main/result.css'},
    noto:{label:'思源黑体',family:'Noto Sans CJK',url:'https://fontsapi.zeoseven.com/69/main/result.css'},
    tsuipita:{label:'晓声通秋茄体',family:'ToneOZ-Tsuipita-TC',url:'https://fontsapi.zeoseven.com/53/main/result.css'},
    yshi:{label:'写意体',family:'YShi-Written',url:'https://fontsapi.zeoseven.com/802/main/result.css'},
    chill:{label:'寒蝉正楷体',family:'ChillKai',url:'https://fontsapi.zeoseven.com/5/main/result.css'}
  };
  const journalFontLoads=new Map(),journalFontErrors=new Map();
  function fontNotice(message='',failed=false){if(!ui)return;el('fontNotice').textContent=message;el('fontRetry').hidden=!failed}
  function fontControls(){
    for(const [key,v] of Object.entries(journalFonts)){const o=make('option',v.label);o.value=key;el('fontSelect').append(o)}
    el('fontSelect').onchange=e=>{draft.font=e.target.value;fontNotice(draft.font==='inherit'?'':draft.font==='modern'?'使用设备系统黑体；苹果设备优先 SF / 苹方，其他设备使用相近字体。':'首次使用需联网加载字体');changed()};
    el('qualitySelect').onchange=e=>{draft.quality=e.target.value;changed()};
    el('fontRetry').onclick=()=>{const key=draft.font;journalFontLoads.get(key)?.link.remove();journalFontLoads.delete(key);journalFontErrors.delete(key);schedulePreview(0)};
  }
  function timedFont(p){return new Promise((resolve,reject)=>{const timer=host.setTimeout(()=>reject(Error('字体加载超时，请检查网络后重试。')),25000);p.then(v=>{host.clearTimeout(timer);resolve(v)},e=>{host.clearTimeout(timer);reject(e)})})}
  async function ensureJournalFont(key,text){
    if(!key||key==='inherit')return;
    const f=journalFonts[key];if(!f)return;
    if(f.stack){await loadedFonts(f.stack,text);if(!dead&&draft.font===key)fontNotice('现代黑体已启用 · 使用设备字体，无需下载');return}
    try{
      if(journalFontErrors.has(key))throw journalFontErrors.get(key);
      if(draft.font===key)fontNotice('正在加载 '+f.label+'…');
      if(!journalFontLoads.has(key)){
        const link=make('link');link.rel='stylesheet';link.href=f.url;
        const promise=timedFont(new Promise((resolve,reject)=>{link.onload=resolve;link.onerror=()=>reject(Error('无法下载 '+f.label+'，请检查网络后重试。'))}));
        journalFontLoads.set(key,{link,promise});doc.head.append(link);
      }
      await journalFontLoads.get(key).promise;
      const chars=[...new Set(Array.from(text+'嘎嘎手账0123456789PostTranslateRepostsQuotesLikesBookmarksViewsTwitterforiPhone'))].join('');
      const faces=await timedFont(doc.fonts.load('400 32px '+JSON.stringify(f.family),chars));
      if(!faces.length||faces.some(v=>v.status!=='loaded'))throw Error(f.label+' 未加载完成，请重试。');
      if(!dead&&draft.font===key)fontNotice(f.label+' 已加载');
    }catch(e){journalFontErrors.set(key,e);if(!dead&&draft.font===key)fontNotice(e.message,true);throw e}
  }
  function disposeJournalFonts(){for(const {link} of journalFontLoads.values())link.remove();journalFontLoads.clear()}
  
  const savedPngs=[];
  let imageViewer;
  function closeImageViewer(){
    if(imageViewer){imageViewer.remove();imageViewer=null}
  }
  function clearLinks(){
    closeImageViewer();
    for(const file of savedPngs.splice(0))host.URL.revokeObjectURL(file.url);
    if(ui){
      el('links').replaceChildren();el('downloads').hidden=true;
      el('downloads').open=false;
    }
  }
  function downloadPng(file){
    // TT's document capture listener must see the actual anchor as event.target.
    const anchor=make('a');
    anchor.href=file.url;anchor.download=file.name;anchor.hidden=true;
    doc.body.append(anchor);
    try{anchor.click()}finally{anchor.remove()}
  }
  function viewPng(file){
    closeImageViewer();
    const viewer=make('dialog'),bar=make('div'),title=make('span',file.name);
    const close=make('button','关闭'),image=make('img');
    viewer.setAttribute('aria-label','导出原图');
    viewer.style.cssText='padding:10px;width:min(92vw,760px);max-height:85vh;overflow:auto;background:white;color:#222;border:1px solid #aaa;border-radius:10px;';
    bar.style.cssText='position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:12px;background:white;padding:5px;';
    title.style.overflowWrap='anywhere';close.type='button';close.onclick=()=>viewer.close();
    image.alt=file.name;image.src=file.url;image.style.cssText='display:block;width:100%;height:auto;-webkit-touch-callout:default;user-select:auto;';
    bar.append(title,close);viewer.append(bar,image);doc.body.append(viewer);imageViewer=viewer;
    viewer.addEventListener('close',()=>{viewer.remove();if(imageViewer===viewer)imageViewer=null},{once:true});
    viewer.showModal();
  }
  async function saveCanvas(c,name,label,auto=true){
    let blob;
    try{
      blob=await new Promise((resolve,reject)=>c.toBlob(value=>value?resolve(value):reject(Error('PNG 生成失败，请降低清晰度后重试。')),'image/png'));
    }finally{c.width=c.height=1}
    if(dead)return;
    const file={name,url:host.URL.createObjectURL(blob)};savedPngs.push(file);
    const link=make('a',label),view=make('button','查看原图'),row=make('div');
    link.href=file.url;link.download=name;
    link.onclick=e=>{e.preventDefault();downloadPng(file)};
    view.type='button';view.onclick=()=>viewPng(file);row.append(link,view);
    el('links').append(row);el('downloads').hidden=false;el('downloads').open=true;
    if(auto)downloadPng(file);
  }

  async function exportArt(long){
    if(busy)return;busy=true;refreshCounts();
    try{
      await captureAuthor();const snapshot=structuredClone(draft);long=long||longOnly(snapshot.style);
      const requested={normal:1,hd:2,ultra:3}[snapshot.quality]||2;
      const outputScale=(w,h)=>Math.min(requested,16000/w,16000/h,Math.sqrt(15000000/(w*h)));
      let reduced=false,dimensions='';
      clearLinks();if(['moments','weibo','xpost','zhihu','dianping','douban'].includes(snapshot.style))validateMoments(snapshot[snapshot.style]);notice('正在排版…');
      const plan=await compose(snapshot,long&&(isPost(snapshot.style)||snapshot.sheetMode===1)),sheets=sheetsFor(plan,snapshot.sheetMode);
      const name=((['dianping','douban','kindle'].includes(snapshot.style)?stripNameStyles(plan.label):snapshot.title.trim())||'嘎嘎手账').replace(/[<>:"/\\|?*\x00-\x1F]/g,'_').slice(0,72)||'嘎嘎手账';
      if(long){
        const w=Math.max(...sheets.map(s=>s.w)),h=sheets.reduce((v,s,i)=>v+s.h+(i?plan.pageGap:0),0);
        const scale=outputScale(w,h);reduced=scale<requested-.001;
        const c=make('canvas');c.width=Math.ceil(w*scale);c.height=Math.ceil(h*scale);
        dimensions=c.width+' × '+c.height;const g=c.getContext('2d');g.scale(scale,scale);g.fillStyle=fillInk(g,plan.colors.paper,0,0,w,h);g.fillRect(0,0,w,h);
        let top=0;for(const s of sheets){g.save();g.translate((w-s.w)/2,top);drawSheet(g,plan,s,false);g.restore();top+=s.h+plan.pageGap}
        await saveCanvas(c,name+'.png','保存长图');
      }else{
        for(const [i,s] of sheets.entries()){
          if(dead)return;notice('正在生成 '+(i+1)+' / '+sheets.length);
          const label=String(i+1).padStart(2,'0'),scale=outputScale(s.w,s.h);reduced||=scale<requested-.001;await saveCanvas(sheetCanvas(plan,s,scale),name+'-'+label+'.png','保存第 '+label+' 张',sheets.length===1||!host.__TAURITAVERN__);
          // Pace independent downloads so the browser can accept each page.
          if(i+1<sheets.length)await new Promise(resolve=>host.setTimeout(resolve,250));
        }
      }
      notice((long?'长图已生成 · '+dimensions:'已生成 '+sheets.length+' 张 PNG，请在列表中逐张保存')+(reduced?'（已适配浏览器尺寸上限，保留完整内容）':''));
    }catch(e){notice(e.message)}finally{busy=false;refreshCounts()}
  }
  function notice(msg){if(ui)el('status').textContent=msg}
  function stateNotice(){notice(saveError||(dirty||writing?'正在保存草稿…':'草稿已保存在本机'))}
  function refreshCounts(){
    if(!ui)return;
    el('count').textContent=draft.entries.length+' 段摘录';
    for(const id of ['long','pages'])el(id).disabled=busy||(!['video','taobao','nature','dianping','douban','tumblr','applebook','kindle','literary','jinjiang','paperNote','qqmusic','gmail','ao3','custom'].includes(draft.style)&&!draft.title.trim()&&!draft.entries.some(e=>e.text.trim())&&!draft.images.length&&!draft.social.photo&&!draft.moments.images.length&&!draft.moments.source&&!draft.weibo.images.length&&!draft.weibo.source&&!draft.zhihu.images.length&&!draft.zhihu.source&&!draft.xpost.images.length&&!draft.byline.trim());
  }
  function schedulePreview(wait=150){
    renderId++;clearTimeout(renderTimer);
    if(!dialog?.open)return;
    renderTimer=setTimeout(preview,wait);
  }
  async function preview(){
    const id=renderId,snapshot=structuredClone(draft);
    try{
      const plan=await compose(snapshot);
      if(dead||id!==renderId||!dialog.open)return;
      observer?.disconnect();const list=el('spread');list.replaceChildren();
      const stage=ui.querySelector('.stage');
      const sheets=sheetsFor(plan,snapshot.sheetMode);
      list.classList.toggle('grouped',!isPost(snapshot.style)&&snapshot.sheetMode!==1);
      function draw(box){
        if(box.firstChild)return;
        const s=sheets[+box.dataset.page];const canvas=sheetCanvas(plan,s,Math.min(1,16000/s.h,Math.sqrt(8000000/(s.w*s.h))));box.append(canvas);
        if(snapshot.style==='paperNote')bindNotePlacement(box,canvas,plan,s);
        if(snapshot.style==='social'&&+box.dataset.page===0){
          const op=plan.pages[0].ops.find(v=>v.type==='photo');
          if(op&&draft.social.photo?.id===snapshot.social.photo?.id)bindSocialDrag(canvas,op.im,draft.social.photo,op);
        }
      }
      observer=host.IntersectionObserver?new host.IntersectionObserver(items=>{
        for(const item of items){
          if(item.isIntersecting)draw(item.target);
          else if(item.target.firstChild){const c=item.target.firstChild;c.width=c.height=1;item.target.replaceChildren()}
        }
      },{root:stage,rootMargin:'260px'}):null;
      sheets.forEach((p,i)=>{
        const box=make('div');box.className='page';box.dataset.page=i;box.style.background=plan.paper;if(plan.paper==='transparent')box.style.boxShadow='none';box.style.aspectRatio=p.w+' / '+p.h;
        box.setAttribute('aria-label','手账第 '+(i+1)+' 页');list.append(box);
        if(observer)observer.observe(box);else draw(box);
      });
    }catch(e){if(id===renderId)notice('预览失败 · '+e.message)}
  }
  function flushSave(){
    if(!db||writing||!dirty||conflict)return;
    writing=true;dirty=false;let mismatch=false;
    const tx=db.transaction('draft','readwrite'),store=tx.objectStore('draft'),r=store.get('current');
    r.onsuccess=()=>{
      if((r.result?.rev||0)!==rev){mismatch=true;tx.abort();return}
      store.put({rev:rev+1,value:draft},'current');
    };
    tx.oncomplete=()=>{writing=false;rev++;saveError='';if(dirty)flushSave();else if(dead)db.close();else stateNotice()};
    tx.onabort=()=>{writing=false;dirty=true;conflict=mismatch;saveError=mismatch?'另一标签页已更新草稿，请先导出本页，再刷新。':'草稿未保存，请先导出图片或腾出本机空间。';if(dead)db.close();else stateNotice()};
  }
  function changed(){
    dirty=true;refreshCounts();refreshJournalNames();stateNotice();flushSave();schedulePreview();
  }
  function load(){
    return new Promise((resolve,reject)=>{
      const r=host.indexedDB.open('paper-journal-local-v1',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('draft');
      r.onerror=()=>reject(r.error);r.onsuccess=()=>{
        if(dead){r.result.close();resolve();return}
        db=r.result;const g=db.transaction('draft').objectStore('draft').get('current');
        g.onsuccess=()=>{if(g.result){rev=g.result.rev;draft=migrate(g.result.value)}resolve()};
        g.onerror=()=>reject(g.error);
      };
    });
  }
  function miniButton(text,label,action){
    const b=make('button',text);b.type='button';if(label)b.setAttribute('aria-label',label);b.addEventListener('click',action);return b;
  }
  const styleSections = [
    ['纸页与手记', ['foldMail','mountainMail','blueChapter','studyPage','marginTravel','slantChapter','printNovel','printClassics','printEssay','paperNote','letter','folio','tide']],
    ['社交与社区', ['moments','social','weibo','xpost','zhihu','douban','tumblr','applebook']],
    ['阅读与出版', ['jinjiang','kindle','ao3','nature','literary']],
    ['生活与应用', ['gmail','qqmusic','taobao','dianping','video']]
  ];

  function makeStyleSection(label){
    const section=make('details'),summary=make('summary',label),grid=make('div');
    section.className='journal-style-section';
    grid.className='journal-style-grid';
    section.append(summary,grid);el('styles').append(section);
    return grid;
  }
  function buildStyleSections(){
    const style=make('style');
    style.textContent='#styles{display:block} #styles>.journal-style-section{margin:0;border:0;border-bottom:1px solid #8883;padding:0} #styles>.journal-style-section[hidden]{display:none} #styles>.journal-style-section>summary{cursor:pointer;padding:9px 3px;font-weight:600;text-align:left} #styles .journal-style-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:3px 2px 10px} #styles .journal-style-grid button{min-width:0;overflow-wrap:anywhere}';
    ui.append(style);
    for(const [label,keys] of styleSections){
      const grid=makeStyleSection(label);
      for(const key of keys){
        const [name,paper,,color]=formats[key];
        const b=miniButton(name,null,()=>{
          if(draft.style!==key||draft.libraryId)draft.templateName='';
          if(['foldMail','mountainMail'].includes(key)&&['linen','bookBlue'].includes(draft.scheme)){draft.scheme='letterWhite';draft.colors=paletteFrom('letterWhite');syncColors()}
          if(['blueChapter','studyPage'].includes(key)&&['linen','letterWhite'].includes(draft.scheme)){draft.scheme='bookBlue';draft.colors=paletteFrom('bookBlue');syncColors()}
          draft.libraryId=null;draft.style=key;chooseStyle();rows();photoUI();changed();
        });
        b.dataset.style=key;b.style.setProperty('--paper',paper);b.style.setProperty('--swatch',color);grid.append(b);
      }
    }
    const mine=makeStyleSection('我的模板');
    mine.id='style-mine';mine.parentElement.hidden=true;
  }
  function markSelectedStyle(reveal=false){
    let selected=null;
    const buttons=el('styles').querySelectorAll('button');
    for(const b of buttons){
      const active=b.dataset.templateId?b.dataset.templateId===draft.libraryId:!draft.libraryId&&b.dataset.style===draft.style;
      b.setAttribute('aria-pressed',String(active));
      if(active&&!b.hidden)selected=b;
    }
    if(selected&&reveal)selected.closest('details').open=true;
  }
  async function applySavedTemplate(id){
    const p=await libraryRead(false,id);
    templateCheck(p,'找不到模板，请重新导入');
    const result=await readPackage(p);if(dead)return '';
    applyPackage(result,id);
    return '已套用「'+p.name+'」';
  }
  function updateQuickTemplates(items){
    const mine=el('style-mine');mine.replaceChildren();
    if(draft.libraryId===undefined&&draft.templateName){
      const matches=items.filter(t=>t.style===draft.style&&t.name===draft.templateName);
      if(matches.length===1)draft.libraryId=matches[0].id;
    }
    for(const t of items){
      const b=miniButton(t.name,'套用 '+t.name,()=>templateJob(()=>applySavedTemplate(t.id)));
      b.dataset.templateId=t.id;mine.append(b);
    }
    mine.parentElement.hidden=items.length===0;
    markSelectedStyle(!!draft.libraryId);
  }


  function refreshStyleManager(){
    const list=el('tpl-builtins');if(!list)return;
    const removed=new Set(draft.removedStyles||[]);
    const archived=el('tpl-archived'),hint=el('tpl-removed-current');
    list.replaceChildren();archived.replaceChildren();
    for(const tile of ui.querySelectorAll('[data-style]')){
      const key=tile.dataset.style,off=removed.has(key),name=formats[key][0];
      tile.hidden=off;tile.style.display=off?'none':'';
      const action=miniButton(off?'恢复':'删除',(off?'恢复':'删除')+name,()=>{
        const next=new Set(draft.removedStyles||[]);
        if(off)next.delete(key);else next.add(key);
        draft.removedStyles=[...next];refreshStyleManager();changed();
      });
      action.dataset.manageStyle=key;
      (off?archived:list).append(managerRow(name,action));
    }
    for(const section of el('styles').children){
      if(!section.querySelector('[data-style]'))continue;
      section.hidden=!section.querySelector('[data-style]:not([hidden])');
    }
    archived.parentElement.hidden=!archived.childElementCount;
    list.parentElement.hidden=!list.childElementCount;
    hint.hidden=!removed.has(draft.style);
    hint.textContent=hint.hidden?'':'「'+formats[draft.style][0]+'」已从列表删除。当前草稿仍可编辑，可在管理模板中恢复。';
  }
  function managerRow(name,action){
    const line=make('div'),title=make('span',name);
    line.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px solid #8883';
    title.style.cssText='overflow-wrap:anywhere;min-width:0';action.style.flex='none';
    line.append(title,action);return line;
  }
  function removeImported(id,name){
    return templateJob(async()=>{
      if(!id||!host.confirm('从本地模板库删除「'+name+'」？当前草稿和原文件会保留。删除后需要重新导入才能恢复。'))return '';
      await storeTemplate(id,null);
      if(draft.libraryId===id){draft.libraryId=null;changed()}
      await refreshLibrary();return '已删除「'+name+'」，当前草稿已保留';
    });
  }
  function chooseStyle(){
    refreshStyleManager();
    syncSocial();
    markSelectedStyle(true);
  }
  const typeSliders=[['body','正文字号',65,160],['title','标题字号',60,180],['line','行高',120,245],['gap','段后间距',0,180]];
  const activePhoto=()=>draft.style==="paperNote"?draft.paperNote.photo:draft.style==="qqmusic"?draft.qqmusic.photo:draft.style==='jinjiang'?draft.jinjiang.photo:draft.style==='literary'?draft.literary[literarySlot()]:draft.style==='kindle'?null:draft.style==='applebook'?draft.applebook[appleSlot()]:draft.style==='tumblr'?draft.tumblr.photo:draft.style==='nature'?draft.nature.photo:draft.style==='video'?draft.video.photo:draft.style==='taobao'?draft.taobao.photo:draft.style==='social'?draft.social.photo:isGridPost()?(photoPost().layout==='slice9'?photoPost().source:photoPost().images.find(p=>p.id===activeId)||photoPost().images[0]):draft.images.find(p=>p.id===activeId)||draft.images[0];
  function syncType(){
    for(const [k] of typeSliders){el('type-'+k).value=draft.typography[k];el('val-'+k).textContent=draft.typography[k]+'%'}
    el('indent').checked=draft.typography.indent;el('byline').value=draft.byline;
    el('photoGrid').value=draft.photoGrid;el('sheetMode').value=draft.sheetMode;
  }
  function manualExcerptControl(){
    const list=el('entries'),heading=list.previousElementSibling;
    const add=miniButton('＋ 输入文字','新增一段文字摘录',()=>{
      let index=draft.entries.length-1;
      if(index<0||draft.entries[index].text.trim()){
        index=draft.entries.push({id:uid(),text:'',join:'paragraph',mark:false})-1;
        rows();changed();
      }
      const field=list.children[index].querySelector('textarea');
      field.focus();
    });
    heading.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:8px';
    add.style.cssText='font-size:14px;font-weight:400;white-space:nowrap';
    heading.append(add);
    el('hint').textContent='点「＋ 输入文字」开始写，或回到聊天中选中文字摘录。';
  }
  function controls(){
    manualExcerptControl();
    const widthRow=make('div'),widthLabel=make('label','页面宽度');
    widthRow.id='pageWidthTools';widthRow.className='gapTools';
    widthRow.style.gridTemplateColumns='auto minmax(0,1fr) auto';
    const widthSlider=make('input'),readout=make('output');
    widthSlider.type='range';widthSlider.id='pageWidth';widthSlider.min='70';widthSlider.max='150';widthSlider.step='1';
    widthLabel.htmlFor=widthSlider.id;
    readout.id='pageWidthValue';readout.setAttribute('for',widthSlider.id);
    readout.style.cssText='font:14px system-ui;font-variant-numeric:tabular-nums;min-width:4ch;text-align:right';
    const resetWidth=miniButton('重置','恢复默认页宽 100%',()=>setPageWidth(100));
    resetWidth.style.cssText='font-size:13px;padding:3px 6px;min-height:26px';
    const widthEnd=make('div');widthEnd.style.cssText='display:flex;align-items:center;gap:6px';
    widthEnd.append(readout,resetWidth);widthRow.append(widthLabel,widthSlider,widthEnd);
    el('sheetLabel').before(widthRow);
    function setPageWidth(value){
      draft.pageWidth=value;
      syncPageWidth();
      changed();
    }
    widthSlider.oninput=()=>setPageWidth(Number(widthSlider.value));
    widthSlider.onchange=()=>schedulePreview(0);
    for(const [key,label,min,max] of typeSliders){
      const row=make('label');row.className='tune';row.append(doc.createTextNode(label));
      const slider=make('input'),out=make('output');slider.type='range';slider.min=min;slider.max=max;
      slider.id='type-'+key;out.id='val-'+key;row.append(out,slider);el('typeControls').append(row);
      slider.oninput=()=>{draft.typography[key]=Number(slider.value);out.textContent=slider.value+'%';changed()};
    }
    el('indent').onchange=e=>{draft.typography.indent=e.target.checked;changed()};
    el('byline').oninput=e=>{editNameRanges(draft,'byline',e.target.value);draft.byline=e.target.value;changed()};
    for(const id of ['photoGrid','sheetMode'])el(id).onchange=e=>{draft[id]=Number(e.target.value);syncGaps();changed()};
    el('file').onchange=e=>{importPhotos(Array.from(e.target.files));e.target.value=''};
    el('upload').onclick=()=>el('file').click();
    el('photoChoice').onchange=e=>{activeId=e.target.value;photoUI()};
    el('anchor').onchange=e=>{const p=activePhoto();if(p){p.after=e.target.value;changed()}};
    el('removePhoto').onclick=()=>{const p=activePhoto();if(!p)return;photos.delete(p.id);if(draft.style==='paperNote'){draft.paperNote.photo=null;if(draft.paperNote.background==='wallpaper')draft.paperNote.background='transparent'}else if(draft.style==='qqmusic')draft.qqmusic.photo=null;else if(draft.style==='jinjiang')draft.jinjiang.photo=null;else if(draft.style==='literary')draft.literary[literarySlot()]=null;else if(draft.style==='applebook')draft.applebook[appleSlot()]=null;else if(draft.style==='tumblr')draft.tumblr.photo=null;else if(draft.style==='nature')draft.nature.photo=null;else if(draft.style==='video')draft.video.photo=null;else if(draft.style==='taobao')draft.taobao.photo=null;else if(draft.style==='social')draft.social.photo=null;else if(isGridPost()){const m=photoPost();if(m.layout==='slice9')m.source=null;else m.images=m.images.filter(v=>v!==p)}else draft.images=draft.images.filter(v=>v!==p);photoUI();changed()};
    el('cropPhoto').onclick=async()=>{
      const photo=activePhoto();if(!photo)return;
      try{
        const im=await getPhoto(photo);if(dead||!dialog.open||photo!==activePhoto())return;
        editor={photo,im,c:{...photo.crop}};updateCrop();el('cropDialog').showModal();
      }catch{notice('这张配图无法读取。')}
    };
    for(const [id,k] of [['ratio','mode'],['aspect','aspect'],['zoom','zoom'],['cx','x'],['cy','y']]){
      el(id).oninput=e=>{if(editor){editor.c[k]=id==='ratio'?e.target.value:Number(e.target.value);updateCrop()}};
    }
    const cv=el('cropCanvas');let drag;
    cv.onpointerdown=e=>{if(!editor)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,cx:editor.c.x,cy:editor.c.y}};
    cv.onpointermove=e=>{
      if(!drag||!editor)return;const {im,c}=editor,b=editorCrop(im,c),r=cv.getBoundingClientRect();
      if(im.naturalWidth-b.w>.01)c.x=clamp(drag.cx-(e.clientX-drag.x)*b.w/r.width/(im.naturalWidth-b.w),0,1);
      if(im.naturalHeight-b.h>.01)c.y=clamp(drag.cy-(e.clientY-drag.y)*b.h/r.height/(im.naturalHeight-b.h),0,1);
      updateCrop();
    };
    cv.onlostpointercapture=()=>{drag=null};
    el('cropReset').onclick=()=>{editor.c=newCrop();updateCrop()};
    el('cropCancel').onclick=()=>el('cropDialog').close();
    el('cropApply').onclick=()=>{editor.photo.crop={...editor.c};el('cropDialog').close();photoUI();changed()};
    el('cropDialog').addEventListener('close',()=>{editor=null;drag=null});
  }
  function updateCrop(){
    const {im,c}=editor, b=editorCrop(im,c);
    for(const [id,k] of [['ratio','mode'],['aspect','aspect'],['zoom','zoom'],['cx','x'],['cy','y']])el(id).value=c[k];
    el('ratioRow').hidden=isPost();el('aspectRow').hidden=isPost()||c.mode!=='free';el('cx').disabled=im.naturalWidth-b.w<.01;el('cy').disabled=im.naturalHeight-b.h<.01;
    const cv=el('cropCanvas'),scale=Math.min(580/b.w,390/b.h);cv.width=Math.max(1,Math.round(b.w*scale));cv.height=Math.max(1,Math.round(b.h*scale));
    cv.style.aspectRatio=cv.width+' / '+cv.height;cv.style.width='min(100%, '+Math.round(cv.width/1.5)+'px, '+(34*cv.width/cv.height)+'dvh)';
    cv.getContext('2d').drawImage(im,b.x,b.y,b.w,b.h,0,0,cv.width,cv.height);
    if(isGridPost()&&photoPost().layout==='slice9'){
      const g=cv.getContext('2d');g.strokeStyle='#ffffffcc';g.lineWidth=1.5;g.beginPath();
      for(const f of [1/3,2/3]){g.moveTo(cv.width*f,0);g.lineTo(cv.width*f,cv.height);g.moveTo(0,cv.height*f);g.lineTo(cv.width,cv.height*f)}g.stroke();
    }
  }
  function anchors(){
    const select=el('anchor');select.replaceChildren();
    for(const [v,t] of [['start','放在篇首'],...draft.entries.map((e,i)=>[e.id,'摘录 '+(i+1)+' 之后'])]){
      const o=make('option',t);o.value=v;select.append(o);
    }select.value=activePhoto()?.after||'start';
  }
  function photoUI(){
    const p=activePhoto(), has=!!p;activeId=p?.id;
    for(const id of ['thumb','removePhoto','anchor','cropPhoto','photoChoice'])el(id).hidden=!has;
    if(photoUrl){host.URL.revokeObjectURL(photoUrl);photoUrl=''}
    el('thumb').removeAttribute('src');if(p){photoUrl=host.URL.createObjectURL(p.blob);el('thumb').src=photoUrl}
    const choice=el('photoChoice');choice.replaceChildren();
    (isGridPost()?photoPost().images:draft.images).forEach((v,i)=>{const opt=make('option',(i+1)+' · '+(v.name||'配图'));opt.value=v.id;choice.append(opt)});
    choice.value=p?.id||'';anchors();
    syncSocial();drawSocialCrop();
  }
  async function importPhotos(files){
    if(isGridPost()){await importMoments(files);return}
    const target=draft,slot=draft.style,photoKey=slot==='literary'?literarySlot():slot==='applebook'?appleSlot():'photo',isSocial=['social','taobao','video','nature','tumblr','applebook','literary','jinjiang','qqmusic','paperNote'].includes(slot),valid=[];
    if(isSocial)files=files.slice(0,1);let rejected=0;
    for(const file of files){
      const photo={id:uid(),name:file.name,blob:file,after:'start',crop:newCrop()};
      try{await getPhoto(photo);valid.push(photo)}catch{photos.delete(photo.id);rejected++}
    }
    if(dead||target!==draft)return;
    if(valid.length){if(slot==='paperNote')draft.paperNote.background='wallpaper';if(isSocial)draft[slot][photoKey]=valid[0];else draft.images.push(...valid);activeId=valid[0].id;photoUI();changed()}
    if(rejected)notice(rejected+' 张配图无法读取，可选择 JPG、PNG 或 WebP。');
  }
  function drop(id){
    draft.entries=draft.entries.filter(e=>e.id!==id);for(const art of draft.paperNote.items)if(art.anchor===id)art.anchor='foot';
    for(const p of draft.images)if(p.after===id)p.after='start';
    if(ui)rows();changed();
  }
  function rows(){
    syncNoteItems();
    const list=el('entries');list.replaceChildren();el('hint').hidden=draft.entries.length>0;
    draft.entries.forEach((e,i)=>{
      const row=make('div');row.className='entry';
      const meta=make('div');meta.className='meta';meta.append(make('b','摘录 '+(i+1)));
      for(const [d,s,l] of [[-1,'↑','上移'],[1,'↓','下移']]){
        const j=i+d,b=miniButton(s,l+'摘录 '+(i+1),()=>{
          [draft.entries[j],draft.entries[i]]=[draft.entries[i],draft.entries[j]];
          rows();changed();el('entries').children[j].querySelector('textarea').focus();
        });b.disabled=j<0||j>=draft.entries.length;meta.append(b);
      }
      meta.append(miniButton('移除','移除摘录 '+(i+1),()=>drop(e.id)));
      const t=make('textarea');t.value=e.text;t.placeholder='输入或粘贴文字，可分多段';t.setAttribute('aria-label','摘录 '+(i+1)+' 正文');
      t.addEventListener('input',()=>{editNameRanges(e,'text',t.value);adjustRanges(e,t.value);adjustRanges(e,t.value,"musicHighlights");adjustRanges(e,t.value,"doodles");e.text=t.value;changed()});
      const actions=make('div');actions.className='actions';
      const join=make('select');join.setAttribute('aria-label','摘录 '+(i+1)+' 的衔接方式');
      for(const [v,n] of [['paragraph','另起一段'],['line','另起一行'],['inline','接在上段后']]){
        if(isPost()&&v==='line')continue;
        const o=make('option',n);o.value=v;join.append(o);
      }
      if(draft.style==='nature')natureSectionControl(actions,e,i);
      const independent=draft.style!=='qqmusic'&&(e.mark||draft.entries[i-1]?.mark);
      join.value=independent||(isPost()&&e.join==='line')?'paragraph':e.join;join.disabled=i===0||independent;join.addEventListener('change',()=>{e.join=join.value;changed()});
      const label=make('label'),box=make('input');box.type='checkbox';box.checked=e.mark;box.addEventListener('change',()=>{e.mark=box.checked;rows();changed()});
      label.append(box,doc.createTextNode(' 独立重点段'));actions.append(join);if(draft.style==='paperNote')actions.append(noteMarkControls('doodles',()=>e,t));else if(draft.style==='qqmusic')musicSelectionButtons(e,t,actions);else{actions.append(label);rangeButtons(e,t,actions)}row.append(meta,t,actions);list.append(row);
    });anchors();
  }
  let nameSession=null,lastRename=null;
  function readJournalUser(){
    let ctx;try{ctx=host.SillyTavern?.getContext?.()}catch{}
    const active=typeof ctx?.name1==='string'?ctx.name1.trim():'';
    if(active)return active;
    const messages=doc.querySelectorAll('#chat .mes[is_user="true"] .name_text');
    return messages[messages.length-1]?.textContent.trim()||'';
  }
  function readJournalChar(){
    let ctx;try{ctx=host.SillyTavern?.getContext?.()}catch{}
    const last=doc.querySelectorAll('#chat .mes[is_user="false"] .name_text');
    if(ctx?.groupId){const speaker=ctx.characters?.find(c=>c.avatar&&c.avatar===draft.social?.authorKey)?.name||last[last.length-1]?.textContent;return (speaker||'').trim()}
    return (ctx?.characters?.[ctx.characterId]?.name||ctx?.name2||last[last.length-1]?.textContent||'').trim();
  }
  function renameState(original){return {original,old:original,replacement:'',style:'code',face:'shortHair',tone:'ink'}}
  function showRenameTarget(){
    const k=el('rn-target').value,st=nameSession[k];el('rn-old').value=st.old;el('rn-new').value=st.replacement;
    el('rn-code-label').textContent=k;el('rn-old').placeholder='填写原名，或留空仅匹配 {{'+k+'}}';el('rn-current').textContent=k==='char'?'新名字用当前角色名':'新名字用当前用户名';
    el('rn-face').value=st.face;el('rn-tone').value=st.tone;
    const radio=Array.from(el('rn-presets').querySelectorAll('input')).find(n=>n.value===st.style);radio.checked=true;if(radio.closest('details')!==el('rn-panel'))radio.closest('details').open=true;
    el('rn-help').textContent='替换本篇手账的标题、落款和全部摘录。匹配原名与 {{'+k+'}}。';
  }
  function prepareJournalNames(){
    const user=readJournalUser(),character=readJournalChar();
    if(nameSession?.draft!==draft){nameSession={draft,user:renameState(user),char:renameState(character)};lastRename=null;showRenameTarget();return}
    for(const [k,v] of [['user',user],['char',character]]){const st=nameSession[k];if(st.original!==v){if(st.old===st.original){st.old=v;if(el('rn-target').value===k)el('rn-old').value=v}st.original=v}}
  }
  function journalNameTargets(){
    return [[draft,'title'],[draft,'byline'],...draft.entries.map(entry=>[entry,'text'])];
  }
  function journalNamePattern(old){
    const role=el('rn-target').value,other=role==='char'?'user':'char';
    const macro=k=>'\\{\\{\\s*'+Array.from(k,ch=>'['+ch+ch.toUpperCase()+']').join('')+'\\s*\\}\\}';
    const alternatives=[macro(role),'('+macro(other)+')'];
    if(old)alternatives.push(Array.from(old,ch=>'\\.^$*+?()[]{}|'.includes(ch)?'\\'+ch:ch).join(''));
    return new RegExp(alternatives.join('|'),'g');
  }
  function journalNameMatches(value,pattern,old,replacement,style,ranges){
    const matches=[];
    for(const m of value.matchAll(pattern)){
      if(m[1])continue;
      const start=m.index,end=start+m[0].length;
      if(m[0]===replacement){const touching=ranges.filter(r=>r.a<end&&r.b>start);if(style==='plain'?!touching.length:touching.length===1&&touching[0].kind===style&&touching[0].a===start&&touching[0].b===end)continue}
      // A Latin account name may touch Chinese prose, but should not match inside a longer Latin name.
      if(m[0]===old&&(/^[A-Za-z0-9_]/.test(old)&&/[A-Za-z0-9_]/.test(value.charAt(start-1))||
        /[A-Za-z0-9_]$/.test(old)&&/[A-Za-z0-9_]/.test(value.charAt(end))))continue;
      matches.push({start,end});
    }
    return matches;
  }
  function planJournalRename(){
    const old=el('rn-old').value.trim(),{replacement,style}=nameChoice(),pattern=journalNamePattern(old);
    const fields=[];let count=0;
    for(const [owner,key] of journalNameTargets()){
      const before=owner[key];if(!before)continue;
      const matches=journalNameMatches(before,pattern,old,replacement,style,owner[nameRangeKey(key)]||[]);
      if(matches.length){count+=matches.length;fields.push({owner,key,before,matches})}
    }
    return {fields,count,replacement,style};
  }
  function remapNameSpans(spans,matches,length){
    // A single forward pass maps sorted span boundaries, including boundaries inside a replaced name.
    let i=0,shift=0;
    function mapped(pos){
      while(i<matches.length&&matches[i].end<=pos){shift+=length-(matches[i].end-matches[i].start);i++}
      const m=matches[i];if(!m||pos<=m.start)return pos+shift;
      return m.start+shift+Math.round((pos-m.start)*length/(m.end-m.start));
    }
    return spans.map(span=>({...span,a:mapped(span.a),b:mapped(span.b)})).filter(span=>span.a<span.b);
  }
  function canUndoJournalRename(){
    if(!lastRename||lastRename.draft!==draft)return false;
    return lastRename.fields.every(f=>(f.owner===draft||draft.entries.includes(f.owner))&&f.owner[f.key]===f.after&&(!f.noteKey||JSON.stringify(f.owner[f.noteKey])===f.afterNote)&&JSON.stringify(f.owner[nameRangeKey(f.key)]||[])===f.afterNames&&
      (f.key!=='text'||(JSON.stringify(f.owner.spans||[])===f.afterSpans&&JSON.stringify(f.owner.musicHighlights)===f.afterMusic)));
  }
  function refreshJournalNames(message){
    const panel=el('rn-panel');if(!panel?.open)return;previewNameChoice();
    const {fields,count,replacement}=planJournalRename();
    el('rn-apply').disabled=!replacement||!count;
    el('rn-undo').disabled=!canUndoJournalRename();
    el('rn-count').textContent=message||('匹配 '+count+' 处'+(count?'，涉及 '+fields.length+' 项':''));
  }
  function applyJournalRename(){
    const {fields,count,replacement,style}=planJournalRename();if(!replacement||!count)return;
    const previousRename=lastRename,canUndoBefore=canUndoJournalRename();
    for(const f of fields){
      let end=0;const parts=[];
      for(const m of f.matches){parts.push(f.before.slice(end,m.start),replacement);end=m.end}
      parts.push(f.before.slice(end));f.after=parts.join('');f.owner[f.key]=f.after;applyNameRanges(f,replacement,style);
      const key=f.key==="text"?"doodles":f.key==="title"?"titleDoodles":null;
      if(key){f.noteKey=key;f.beforeNote=f.owner[key];if(f.beforeNote)f.owner[key]=remapNameSpans(f.beforeNote,f.matches,replacement.length);f.afterNote=JSON.stringify(f.owner[key])}
      if(f.key==='text'){
        f.beforeMusic=f.owner.musicHighlights;
        if(f.beforeMusic)f.owner.musicHighlights=remapNameSpans(f.beforeMusic,f.matches,replacement.length);
        f.afterMusic=JSON.stringify(f.owner.musicHighlights);
        f.beforeSpans=f.owner.spans;
        if(f.beforeSpans?.length)f.owner.spans=remapNameSpans(f.beforeSpans,f.matches,replacement.length);
        f.afterSpans=JSON.stringify(f.owner.spans||[]);
      }
    }
    lastRename={draft,fields,previous:canUndoBefore?previousRename:null};syncUI();changed();refreshJournalNames('已替换 '+count+' 处。');
  }
  function undoJournalRename(){
    if(!canUndoJournalRename()){refreshJournalNames();return}
    for(const f of lastRename.fields){
      if(f.noteKey){if(f.beforeNote===undefined)delete f.owner[f.noteKey];else f.owner[f.noteKey]=f.beforeNote}
      f.owner[f.key]=f.before;setNameRanges(f.owner,nameRangeKey(f.key),f.beforeNames);
      if(f.key==='text'){if(f.beforeMusic===undefined)delete f.owner.musicHighlights;else f.owner.musicHighlights=f.beforeMusic;if(f.beforeSpans===undefined)delete f.owner.spans;else f.owner.spans=f.beforeSpans}
    }
    lastRename=lastRename.previous;syncUI();changed();refreshJournalNames('已撤销上次替换。');
  }
  function journalNameControls(){
    const panel=make('details');panel.id='rn-panel';panel.append(make('summary','替换 user / char 名字'));
    const roleLabel=make('label','替换对象'),role=make('select');role.id='rn-target';for(const [v,t] of [['user','user · 用户'],['char','char · 角色']]){const opt=make('option',t);opt.value=v;role.append(opt)}roleLabel.append(role);panel.append(roleLabel);
    const hint=make('p','替换本篇手账的标题、落款和全部摘录。原名与 {{user}} 均可匹配。');
    hint.id='rn-help';hint.className='moment-help';panel.append(hint);
    for(const [id,label,placeholder] of [['rn-old','原名','填写原名，或留空仅匹配 {{user}}'],['rn-new','新名字','填写替换后的名字']]){
      const row=make('label',label),input=make('input');row.style.cssText='display:block;margin:7px 0';input.id=id;input.placeholder=placeholder;
      input.oninput=()=>refreshJournalNames();row.append(input);panel.append(row);
    }
    const actions=make('div');actions.className='actions';
    addNameStyles(panel);
    const current=make('button','新名字用当前用户名'),apply=make('button','一键替换'),undo=make('button','撤销替换');
    apply.className='primary';apply.id='rn-apply';undo.id='rn-undo';current.id='rn-current';
    current.onclick=()=>{const v=role.value==='user'?readJournalUser():readJournalChar();if(v)el('rn-new').value=v;refreshJournalNames(v?undefined:'未读取到名字，可以手动填写。')};
    apply.onclick=applyJournalRename;undo.onclick=undoJournalRename;actions.append(current,apply,undo);panel.append(actions);
    const count=make('p');count.id='rn-count';count.className='moment-help';count.setAttribute('role','status');panel.append(count);
    let previous=role.value;
    role.onchange=()=>{const st=nameSession[previous];st.old=el('rn-old').value;st.replacement=el('rn-new').value;st.style=el('rn-presets').querySelector('input:checked').value;st.face=el('rn-face').value;st.tone=el('rn-tone').value;previous=role.value;showRenameTarget();refreshJournalNames()};
    panel.ontoggle=()=>refreshJournalNames();el('title').after(panel);
  }

  const exampleTemplate={
    "format": "gaga-journal-template",
    "version": 1,
    "name": "页边来信",
    "style": "custom",
    "layout": {
      "margin": 42,
      "gap": 24,
      "paper": "#f8f5ec",
      "rows": [
        {
          "cells": [
            {
              "weight": 2,
              "blocks": [
                {
                  "type": "text",
                  "text": "MARGINALIA",
                  "size": 17,
                  "color": "#3e6456",
                  "bold": true
                }
              ]
            },
            {
              "blocks": [
                {
                  "type": "text",
                  "text": "私人通信",
                  "size": 16,
                  "align": "right",
                  "color": "#3e6456"
                }
              ]
            }
          ]
        },
        {
          "cells": [
            {
              "blocks": [
                {
                  "type": "rule",
                  "color": "#3e6456",
                  "height": 2
                }
              ]
            }
          ]
        },
        {
          "gap": 22,
          "cells": [
            {
              "weight": 1,
              "padding": 14,
              "background": "#e5e9df",
              "blocks": [
                {
                  "type": "text",
                  "text": "来信人",
                  "size": 15,
                  "color": "#3e6456"
                },
                {
                  "type": "byline",
                  "size": 20
                },
                {
                  "type": "image",
                  "index": 1,
                  "height": 152,
                  "radius": 3
                }
              ]
            },
            {
              "weight": 3,
              "blocks": [
                {
                  "type": "title",
                  "size": 39,
                  "bold": true
                },
                {
                  "type": "body",
                  "size": 23
                }
              ]
            }
          ]
        }
      ]
    }
  };
  const templateLimit=64*1024*1024;
  const portableColors=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
  function templateCheck(ok,message){if(!ok)throw Error(message)}
  function record(v){return !!v&&typeof v==='object'&&!Array.isArray(v)}
  function range(v,lo,hi,fallback){
    if(v===undefined)return fallback;
    templateCheck(Number.isFinite(v)&&v>=lo&&v<=hi,'数值应在 '+lo+' 到 '+hi+' 之间');return v;
  }
  function colorValue(v,fallback){
    if(v===undefined)return fallback;
    templateCheck(portableColors(v)||(typeof v==='string'&&v[0]==='$'&&Object.hasOwn(roleNames,v.slice(1))),'无法识别颜色 '+String(v).slice(0,24));return v;
  }
  // Portable HTML cards. Rebuild a small, inert vocabulary in an isolated shadow tree.
  const webProps=/^(display|position|top|bottom|left|right|inset|z-index|box-sizing|(?:min-|max-)?(?:width|height)|margin(?:-\w+)?|padding(?:-\w+)?|border(?:-[a-z-]+)?|color|background(?:-color)?|opacity|box-shadow|text-shadow|text-align|text-decoration|text-transform|font(?:-family|-weight|-style|-size)?|letter-spacing|line-height|white-space|word-break|overflow-wrap|overflow|flex(?:-[a-z-]+)?|grid(?:-[a-z-]+)?|(?:align|justify|place)-(?:items|self|content)|(?:row-|column-)?gap|object-fit|object-position|aspect-ratio|transform|transform-origin|order|vertical-align)$/;
  function webStyle(style,css,colors){
    for(const decl of css.split(';')){
      if(!decl.trim())continue;
      const i=decl.indexOf(':'),key=decl.slice(0,i).trim(),v=decl.slice(i+1).trim().replace(/\{\{(\w+)\}\}/g,(_,k)=>colors.get(k)||'');
      templateCheck(i>0&&webProps.test(key)&&!/[\\@{}!]|\/\*|(?:url|image|element|paint|src|var|attr|env|cross-fade)\s*\(|image-set|fixed|sticky/i.test(v)&&host.CSS.supports(key,v),'不支持的样式 '+key);
      style.setProperty(key,v);
    }
  }
  function readWeb(raw){
    templateCheck(typeof raw.html==='string'&&raw.html.length<100000&&raw.html.includes('{{body}}')&&!/<!|<\?/i.test(raw.html),'网页模板需要 {{body}}，只支持正文片段');
    const css=raw.css??'',fields=raw.fields??[];
    templateCheck(typeof css==='string'&&css.length<50000&&Array.isArray(fields)&&fields.length<=48,'样式或字段过长');
    const keys=new Set(['title','body','byline','character']);
    const layout={engine:'html-v1',html:raw.html,css,fields:fields.map(f=>{
      templateCheck(record(f)&&typeof f.key==='string'&&/^[A-Za-z]\w{0,39}$/.test(f.key)&&!keys.has(f.key)&&typeof f.label==='string'&&f.label.length<=60,'字段名无效或重复');
      keys.add(f.key);
      const type=f.type||'text',value=f.value??(type==='color'?'#333333':'');
      templateCheck(['text','textarea','color','date','select','number'].includes(type)&&typeof value==='string'&&value.length<=24000,'字段类型或内容有误');
      if(type==='color')templateCheck(/^#[\da-f]{6}$/i.test(value),'颜色请使用六位色值');
      const field={key:f.key,label:f.label,type,value};
      if(type==='select'){
        templateCheck(Array.isArray(f.options)&&f.options.length<=80&&f.options.includes(value)&&f.options.every(v=>typeof v==='string'&&v.length<=120),'下拉选项或默认值有误');
        field.options=f.options.slice();
      }
      return field;
    })};
    webTree(layout);return layout;
  }
  function syncWebFields(){
    let panel=el('web-fields');
    if(!panel){panel=make('div');panel.id='web-fields';el('tpl-panel').after(panel)}
    const layout=draft.customLayout;
    panel.replaceChildren();panel.hidden=draft.style!=='custom'||layout?.engine!=='html-v1';
    if(panel.hidden)return;
    for(const f of layout.fields){
      const label=make('label',f.label),input=make(['textarea','select'].includes(f.type)?f.type:'input');
      if(input.tagName==='INPUT')input.type=f.type;
      for(const opt of f.options||[])input.append(make('option',opt));
      input.value=f.value;input.dataset.webField=f.key;
      input.oninput=()=>{f.value=input.value;changed()};
      label.append(input);panel.append(label);
    }
  }
  function webTree(layout,s){
    const colors=new Map(layout.fields.filter(f=>f.type==='color').map(f=>[f.key,f.value]));
    const values=new Map(layout.fields.map(f=>[f.key,f.value]));
    let body='';
    for(const e of s?.entries||[])body+=(body&&e.join!=='inline'?(e.join==='line'?'\n':'\n\n'):'')+e.text;
    for(const [k,v] of Object.entries({title:s?.title,byline:s?.byline,character:taobaoCharacter||s?.social?.name,body}))values.set(k,v||'');
    const rules=[],images=[];
    const remainder=layout.css.replace(/\.([a-zA-Z][\w-]*)\s*\{((?:\{\{\w+\}\}|[^{}])*)\}/g,(_,cls,css)=>{
      webStyle(make('div').style,css,colors);rules.push([cls,css]);return '';
    });
    templateCheck(!remainder.trim(),'CSS 请使用单个类名选择器，如 .title { color: red; }');
    const xml=new host.DOMParser().parseFromString('<div>'+layout.html+'</div>','application/xml');
    templateCheck(!xml.querySelector('parsererror'),'标签未正确闭合，请使用 <br/> 和 <img data-image="1"/>');
    let count=0;
    function copy(n,depth){
      templateCheck(++count<=1200&&depth<40,'网页模板层级或节点过多');
      if(n.nodeType===3){
        const text=n.data.replace(/\{\{(\w+)\}\}/g,(_,k)=>{templateCheck(values.has(k),'未知字段 '+k);return values.get(k)});
        if(!text.includes(nameFlag))return doc.createTextNode(text);
        const fragment=doc.createDocumentFragment();
        for(const run of nameRuns(text)){
          if(!nameAnimals[run.kind]){fragment.append(doc.createTextNode(run.text));continue}
          const cv=make('canvas');cv.width=cv.height=32;drawNameAnimal(cv.getContext('2d'),run.kind,0,0,32);
          const img=make('img');img.src=cv.toDataURL();img.alt=nameAnimals[run.kind].label;
          img.style.cssText='width:1.22em;height:1.22em;vertical-align:-.18em;image-rendering:pixelated';fragment.append(img);
        }
        return fragment;
      }
      templateCheck(n.nodeType===1&&/^(div|article|section|header|footer|aside|main|figure|figcaption|h[1-6]|p|span|strong|b|em|i|small|blockquote|br|hr|img|ul|ol|li|time|label|code|pre)$/.test(n.nodeName),'不支持的标签 '+n.nodeName);
      const out=make(n.nodeName);out.style.cssText='box-sizing:border-box;margin:0;padding:0';
      for(const attr of n.attributes)templateCheck(['class','style','data-image'].includes(attr.name),'不支持的属性 '+attr.name);
      for(const [cls,css] of rules)if(n.classList.contains(cls))webStyle(out.style,css,colors);
      webStyle(out.style,n.getAttribute('style')||'',colors);
      if(n.nodeName==='img'){
        const index=Number(n.getAttribute('data-image'));
        templateCheck(Number.isInteger(index)&&index>0&&index<=99,'配图编号应为 1–99');
        if(!s?.images[index-1])return doc.createTextNode('');
        images.push([out,s.images[index-1]]);
      }
      for(const child of n.childNodes)out.append(copy(child,depth+1));
      return out;
    }
    const root=copy(xml.documentElement,0);
    root.style.cssText='display:flow-root;position:relative;width:720px;white-space:pre-line;overflow-wrap:anywhere;background:white;color:#222;font:20px/1.65 sans-serif';
    return {root,images};
  }
  async function composeWeb(s){
    const {root,images}=webTree(s.customLayout,s);
    for(const [node,photo] of images){
      const im=await getPhoto(photo),r=cropBox(im,{...newCrop(),...photo.crop},1);
      const cv=make('canvas'),scale=Math.min(1,2880/Math.max(r.w,r.h));
      cv.width=Math.max(1,Math.round(r.w*scale));cv.height=Math.max(1,Math.round(r.h*scale));
      cv.getContext('2d').drawImage(im,r.x,r.y,r.w,r.h,0,0,cv.width,cv.height);
      node.src=cv.toDataURL();await node.decode();
    }
    const mount=make('div');mount.style.cssText='position:fixed;left:-20000px;top:0;visibility:hidden;pointer-events:none;contain:layout paint;width:720px';
    mount.attachShadow({mode:'closed'}).append(root);doc.body.append(mount);
    let height;
    try{height=Math.ceil(Math.max(root.scrollHeight,root.getBoundingClientRect().height))}finally{mount.remove()}
    templateCheck(height>0&&height<=32000,'网页内容为空或过长，请检查版式');
    const html=new host.XMLSerializer().serializeToString(root);
    const svg='<svg xmlns="http://www.w3.org/2000/svg" width="720" height="'+height+'"><foreignObject width="720" height="'+height+'">'+html+'</foreignObject></svg>';
    const im=new host.Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
    try{await im.decode()}catch{throw Error('当前浏览器未能绘制网页模板，请检查配图大小或使用 Chrome')}
    return {style:'custom',family:'sans-serif',pages:[{height,left:0,right:0,ops:[{type:'webCard',im}]}],left:0,right:0,pageGap:0,label:s.title,paper:'#ffffff',colors:{...s.colors,paper:['#ffffff',null]}};
  }

  function readLayout(raw){
    if(raw?.engine==='html-v1')return readWeb(raw);
    templateCheck(record(raw)&&Array.isArray(raw.rows)&&raw.rows.length>=1&&raw.rows.length<=48,'自由版式需要 1–48 行 rows');
    let bodies=0,count=0;
    const rows=raw.rows.map(row=>{
      templateCheck(record(row)&&Array.isArray(row.cells)&&row.cells.length>=1&&row.cells.length<=4,'每行需要 1–4 栏 cells');
      return {gap:range(row.gap,0,48,16),cells:row.cells.map(cell=>{
        templateCheck(record(cell)&&Array.isArray(cell.blocks)&&cell.blocks.length>=1&&cell.blocks.length<=32,'每栏需要 1–32 个 blocks');
        return {weight:range(cell.weight,1,12,1),padding:range(cell.padding,0,64,0),gap:range(cell.gap,0,100,14),
          ...(cell.background!==undefined?{background:colorValue(cell.background)}:{}),blocks:cell.blocks.map(b=>{
            templateCheck(record(b)&&['title','body','byline','text','image','space','rule'].includes(b.type),'未知的内容块类型');
            templateCheck(++count<=192,'模板最多支持 192 个内容块');const node={type:b.type};
            if(b.type==='body')bodies++;
            if(b.type==='image'){node.index=range(b.index,1,99,1);templateCheck(Number.isInteger(node.index),'图片序号请填写整数');node.height=range(b.height,10,1600,240);node.radius=range(b.radius,0,200,0)}
            else if(b.type==='rule'||b.type==='space'){node.height=range(b.height,1,500,b.type==='rule'?1:20);if(b.type==='rule')node.color=colorValue(b.color,'$em')}
            else{
              if(b.type==='text'){templateCheck(typeof b.text==='string'&&b.text.length<=4000,'固定文字最多 4000 字');node.text=b.text}
              node.size=range(b.size,10,120,b.type==='title'?38:b.type==='body'?23:18);
              node.color=colorValue(b.color,{body:'$body',title:'$title',byline:'$credit',text:'$body'}[b.type]);
              node.align=b.align??'left';templateCheck(['left','center','right'].includes(node.align),'对齐方式需为 left、center 或 right');
              node.bold=b.bold??false;templateCheck(typeof node.bold==='boolean','bold 需要布尔值');
            }
            return node;
          })};
      })};
    });
    templateCheck(bodies===1,'请放置一个 body 正文块，用来排入当前摘录');
    const result={paper:colorValue(raw.paper,'$paper'),margin:range(raw.margin,0,120,40),gap:range(raw.gap,0,160,20),rows};
    if(raw.backgroundImage!==undefined){
      const b=raw.backgroundImage;templateCheck(record(b),'背景图设置有误');
      const index=range(b.index,1,99,1);templateCheck(Number.isInteger(index),'背景图片序号请填写整数');
      result.backgroundImage={index,opacity:range(b.opacity,0,1,.25)};
    }
    return result;
  }
  function drawCustomBlock(g,o){
    g.save();
    if(o.type==='customBox'){g.fillStyle=fillInk(g,o.ink,o.x,o.y,o.w,o.h);g.fillRect(o.x,o.y,o.w,o.h)}
    else{g.globalAlpha=o.opacity??1;g.beginPath();g.roundRect(o.x,o.y,o.w,o.h,Math.min(o.radius,o.w/2,o.h/2));g.clip();const b=o.src;g.drawImage(o.im,b.x,b.y,b.w,b.h,o.x,o.y,o.w,o.h)}
    g.restore();
  }
  async function composeCustom(s,frameWidth=PW){
    const layout=readLayout(s.customLayout||exampleTemplate.layout),ty=s.typography,family=fontFamily(s.font),ops=[];
    const ink=v=>v[0]==='$'?s.colors[v.slice(1)]:[v,null];
    const paragraphs=[];
    for(const entry of s.entries){
      const prev=paragraphs.at(-1);
      if(prev&&entry.join==='inline'&&!prev.mark&&!entry.mark){
        const off=prev.text.length;prev.text+=entry.text;for(const span of entry.spans||[])prev.spans.push({...span,a:span.a+off,b:span.b+off});
      }else paragraphs.push({...entry,spans:[...(entry.spans||[])]});
    }
    const fixed=layout.rows.flatMap(r=>r.cells.flatMap(c=>c.blocks.map(b=>b.text||''))).join('');
    await loadedFonts(family,s.title+s.byline+fixed+s.entries.map(e=>e.text).join(''));
    const margin=layout.margin,width=frameWidth-2*margin;
    async function block(b,x,y,w){
      if(b.type==='space')return b.height;
      if(b.type==='rule'){ops.push({type:'customBox',ink:ink(b.color),x,y,w,h:b.height});return b.height}
      if(b.type==='image'){
        const photo=s.images[b.index-1];if(!photo)return 0;
        const im=await getPhoto(photo),src=cropBox(im,{...newCrop(),...photo.crop,mode:'free',aspect:w/b.height},1);
        ops.push({type:'customImage',im,src,x,y,w,h:b.height,radius:b.radius});return b.height;
      }
      const body=b.type==='body',items=body?paragraphs:[{text:b.type==='text'?b.text:s[b.type]}];
      const start=y,size=b.size*(body?ty.body:b.type==='title'?ty.title:100)/100;
      const leading=body?size*ty.line/100:size*1.32,gap=body?size*ty.gap/100:0;
      for(const [i,item] of items.entries()){
        if(!item.text)continue;
        if(i&&item.join!=='line')y+=gap;
        const font=(b.bold||item.mark?'600 ':'400 ')+size+'px '+family;
        for(const {t,dx,offset,newParagraph} of flowLines(item.text,w,font,body&&ty.indent&&b.align==='left'?size*2:0,item.join!=='line')){
          if(newParagraph)y+=gap;measure.font=font;
          let at=x+(b.align==='left'?dx:(w-nameMeasure(measure,t).width)*(b.align==='right'?1:.5));
          let pos=offset;const end=offset+t.length,base=ink(item.mark&&b.color==='$body'?'$em':b.color);
          function emit(a,z,pair){if(z<=a)return;const str=item.text.slice(a,z);ops.push({type:'text',t:str,x:at,y:y+size,font,align:'left',color:pair});at+=nameMeasure(measure,str).width}
          for(const span of item.spans||[]){if(span.b<=offset)continue;if(span.a>=end)break;emit(pos,Math.max(offset,span.a),base);emit(Math.max(offset,span.a),Math.min(end,span.b),span.ink);pos=Math.min(end,span.b)}
          emit(pos,end,base);y+=leading;
        }
      }
      return y-start;
    }
    let y=margin;
    for(const row of layout.rows){
      const weight=row.cells.reduce((n,c)=>n+c.weight,0),room=width-(row.cells.length-1)*row.gap;
      let x=margin,height=0;
      for(const cell of row.cells){
        const w=room*cell.weight/weight,pad=Math.min(cell.padding,(w-1)/2);
        const box={type:'customBox',x,y,w,h:0,ink:cell.background?ink(cell.background):null};
        if(box.ink)ops.push(box);
        let h=pad,seen=false;
        for(const b of cell.blocks){const gap=seen?cell.gap:0;const used=await block(b,x+pad,y+h+gap,w-pad*2);if(used){h+=gap+used;seen=true}}
        box.h=h+pad;height=Math.max(height,box.h);x+=w+row.gap;
      }
      if(height)y+=height+layout.gap;
    }
    const paper=ink(layout.paper),height=Math.max(120,y-layout.gap+margin);
    const bg=layout.backgroundImage,photo=bg&&s.images[bg.index-1];
    if(photo&&bg.opacity){const im=await getPhoto(photo),src=cropBox(im,{...newCrop(),...photo.crop,mode:'free',aspect:PW/height},1);
      ops.unshift({type:'customImage',im,src,x:0,y:0,w:PW,h:height,radius:0,opacity:bg.opacity})}
    return {style:'custom',family,pages:[{height,left:margin,right:margin,ops}],left:margin,right:margin,pageGap:0,label:s.title,colors:{...s.colors,paper},paper:paper[0]};
  }
  // Only visual settings and explicitly selected artwork travel with a template.
  const surfaceFields={foldMail:['bookName','chapter'],mountainMail:['bookName','chapter'],blueChapter:['chapter','bookName','startPage'],studyPage:['chapter','bookName','startPage','notes'],marginTravel:['chapter','bookName','startPage','pullQuote'],slantChapter:['chapter','bookName','startPage'],printNovel:['bookName','chapter','startPage'],printClassics:['bookName','chapter','startPage'],printEssay:['startPage'],paperNote:["background","paper","page","ink","accent","heading","mode","width","top","foot","items"],qqmusic:["paper","bar","ink","accent"],
    ao3:Object.keys(freshAo3()),jinjiang:['paper','bar','ink','accent','opacity'],tumblr:['page','card','bar'],applebook:['page','card','bar'],
    literary:['masthead','directory','excerpt'],kindle:['battery'],social:['pagerOn','pagerCurrent','pagerTotal'],
    moments:['layout'],weibo:['layout','statusBar','verified'],xpost:['layout','statusBar','verified','battery'],
    zhihu:['layout','verified','following'],dianping:['layout'],douban:['layout']
  };
  const pictureFields={paperNote:["photo"],qqmusic:["photo"],
    ao3:[],jinjiang:['photo'],literary:['cover','art'],applebook:['hero','first','second','third'],tumblr:['photo'],
    nature:['photo'],taobao:['photo','logo'],social:['photo'],video:['photo'],kindle:[],
    moments:['images','source'],weibo:['images','source'],xpost:['images'],zhihu:['images','source'],
    dianping:['cover','images','source'],douban:['cover','images','source']
  };
  const imageSlots=style=>pictureFields[style]||['images'];
  function optionsFor(s){
    const options={font:s.font,colors:s.colors,typography:s.typography,sheetMode:s.sheetMode,photoGrid:s.photoGrid,pageGap:s.pageGap,photoGap:s.photoGap,surface:{}};
    for(const k of surfaceFields[s.style]||[])options.surface[k]=s[s.style][k];
    if(hasPaperSurface(s.style))options.pageWidth=s.pageWidth??100;
    if(hasPaperSurface(s.style))options.paperPrefs=s.paperPrefs||basePaperPrefs();
    if(s.style==='paperNote'){options.surface.items=portableNoteItems(s);delete options.surface.top;delete options.surface.foot}
    return structuredClone(options);
  }
  function checkOptions(o,style){
    templateCheck(record(o),'模板 options 格式有误');const out={},ty={};
    if(hasPaperSurface(style))out.pageWidth=Math.round(range(o.pageWidth,70,150,100));
    if(hasPaperSurface(style))out.paperPrefs=o.paperPrefs===undefined?basePaperPrefs():validPaperPrefs(o.paperPrefs);
    if(o.font!==undefined){templateCheck(Object.hasOwn(journalFonts,o.font),'当前版本没有此字体');out.font=o.font}
    if(o.colors!==undefined){
      templateCheck(record(o.colors),'配色格式有误');out.colors={};
      for(const k of Object.keys(roleNames)){const pair=o.colors[k];templateCheck(Array.isArray(pair)&&pair.length===2&&portableColors(pair[0])&&(pair[1]===null||portableColors(pair[1])),'配色有误：'+k);out.colors[k]=[...pair]}
    }
    if(o.typography!==undefined){
      templateCheck(record(o.typography),'字号设置有误');
      for(const [k,,lo,hi] of typeSliders)if(o.typography[k]!==undefined)ty[k]=range(o.typography[k],lo,hi);
      if(o.typography.indent!==undefined){templateCheck(typeof o.typography.indent==='boolean','缩进设置有误');ty.indent=o.typography.indent}
      out.typography=ty;
    }
    for(const k of ['sheetMode','photoGrid'])if(o[k]!==undefined){templateCheck([1,2,4].includes(o[k]),'拼图设置有误');out[k]=o[k]}
    for(const k of ['pageGap','photoGap'])if(o[k]!==undefined)out[k]=range(o[k],0,64);
    out.surface={};
    if(o.surface!==undefined){
      templateCheck(record(o.surface),'版式设置有误');
      for(const k of surfaceFields[style]||[]){
        const v=o.surface[k];if(v===undefined)continue;
        if(['marginTravel','slantChapter'].includes(style)&&['pullQuote','chapter'].includes(k)){
          templateCheck(typeof v==='string'&&v.length<=(k==='chapter'?8:100),'篇号最多 8 字，旁引最多 100 字');out.surface[k]=v;continue;
        }
        if(style==='studyPage'&&k==='notes'){templateCheck(typeof v==='string'&&v.length<=4000,'篇末注释最多 4000 字');out.surface[k]=v;continue}
        if(printEditions[style]&&k==='startPage'){templateCheck(typeof v==='string'&&(v===''||/^\d{1,6}$/.test(v)&&Number(v)>0),'起始页码应为 1–999999');out.surface[k]=v;continue}
        if(style==='ao3'&&k==='skin')templateCheck(typeof v==='string'&&Object.hasOwn(ao3Themes,v),'AO3 皮肤无效');
        if(style==='paperNote'&&k==='items'){out.surface.items=validateNoteItems(v);continue}
        if(style==='paperNote'&&k==='width'){out.surface.width=range(v,40,86);continue}
        if(style==='paperNote'&&k==='background')templateCheck(['transparent','solid','wallpaper'].includes(v),'纸外背景有误');
        else if(style==='paperNote'&&k==='mode')templateCheck(['page','slip'].includes(v),'纸张样式有误');
        else if(style==='paperNote'&&['top','foot'].includes(k))templateCheck(Object.hasOwn(noteDrawings,v),'页角小画有误');
        else if(['paper','bar','ink','accent','page','card','heading'].includes(k))templateCheck(portableColors(v),'配色有误：'+k);
        else if(k==='layout')templateCheck((style==='xpost'?['1','2','3','4']:['1','2','3','4','6','9','slice9']).includes(v),'图片排列方式有误');
        else if(['excerpt','pagerOn','statusBar','verified','following'].includes(k))templateCheck(typeof v==='boolean','开关设置有误');
        else if(['opacity','battery','pagerCurrent','pagerTotal'].includes(k)){const n=Number(v);range(n,k.startsWith('pager')?1:0,k.startsWith('pager')?999:100);templateCheck(Number.isInteger(n),'数值有误');out.surface[k]=style==='kindle'?String(n):n;continue}
        else templateCheck(typeof v==='string'&&v.length<=24000,'版式文字过长');
        out.surface[k]=v;
      }
    }
    return out;
  }
  async function packPhoto(p,s){
    const data=await new Promise((resolve,reject)=>{const r=new host.FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('图片读取失败'));r.readAsDataURL(p.blob)});
    const entry=s.entries.findIndex(e=>e.id===p.after);
    return {data,...(s.style==='gmail'?{name:p.name}:{}),crop:p.crop,...(entry>=0?{after:entry+1}:p.after==='end'?{after:'end'}:{})};
  }
  async function unpackPhoto(item){
    templateCheck(record(item)&&typeof item.data==='string'&&item.data.length<=templateLimit,'图片数据有误或过大');
    const header=/^data:image\/(png|jpe?g|webp|gif|avif|bmp);base64,/i.exec(item.data);
    templateCheck(header,'模板配图请使用 PNG、JPEG、WebP、GIF、AVIF 或 BMP');
    const bytes=Uint8Array.from(atob(item.data.slice(header[0].length)),c=>c.charCodeAt(0));
    const blob=new host.Blob([bytes],{type:'image/'+header[1].toLowerCase()});
    const p=item.crop??{};templateCheck(record(p),'裁剪设置有误');
    const mode=p.mode??'cell';templateCheck(['cell','original','free','square'].includes(mode),'裁剪模式有误');
    const crop={mode,aspect:range(p.aspect,0.00001,100000,1),zoom:range(p.zoom,1,20,1),x:range(p.x,0,1,.5),y:range(p.y,0,1,.5)};
    const photo={id:uid(),name:typeof item.name==='string'?item.name.slice(0,240):'模板配图',blob,crop,after:'start'};
    if(item.after==='end')photo.after='end';else if(Number.isInteger(item.after)&&item.after>=1)photo.after=item.after;
    const url=host.URL.createObjectURL(blob);
    try{const im=new host.Image();im.src=url;await im.decode()}catch{throw Error('模板中有无法解码的图片')}finally{host.URL.revokeObjectURL(url)}
    return photo;
  }
  function photoOwner(s){return pictureFields[s.style]?s[s.style]:s}
  async function makePackage(name,withImages){
    const s=structuredClone(draft),pack={format:exampleTemplate.format,version:1,name,style:s.style,options:optionsFor(s)};
    if(s.style==='custom')pack.layout=readLayout(s.customLayout||exampleTemplate.layout);
    if(withImages){
      const owner=photoOwner(s),media={};let size=0;
      for(const key of imageSlots(s.style)){
        const arr=key==='images'?owner[key]:[owner[key]],encoded=[];
        for(const p of arr||[]){if(!p?.blob)continue;size+=Math.ceil(p.blob.size/3)*4;templateCheck(size<templateLimit,'配图超过 64 MB，请缩小图片后导出');encoded.push(await packPhoto(p,s))}
        if(encoded.length)media[key]=key==='images'?encoded:encoded[0];
      }
      if(Object.keys(media).length)pack.media=media;
    }
    return pack;
  }
  async function readPackage(raw){
    if(raw?.type==='script')throw Error('这是完整酒馆脚本。请在来源手账里导出版式 JSON。AO3 已内置，可直接选择。');
    templateCheck(record(raw)&&raw.format===exampleTemplate.format,'请选择嘎嘎手账模板 JSON');
    templateCheck(raw.version===1,'此模板格式版本暂不支持');
    templateCheck(typeof raw.name==='string'&&raw.name.trim().length>0&&raw.name.trim().length<=80,'模板名称需要 1–80 个字');
    templateCheck(typeof raw.style==='string'&&Object.hasOwn(formats,raw.style),'当前版本无法识别这个基础版式');
    if(raw.style==='custom'&&raw.renderer==='qqmusic-v1')raw={...raw,style:'qqmusic',options:{...raw.options,surface:{paper:raw.options?.colors?.paper?.[0],bar:raw.options?.colors?.paper?.[1]||raw.options?.colors?.paper?.[0],ink:raw.options?.colors?.body?.[0],accent:raw.options?.colors?.em?.[0]}},media:raw.media?.images?.[0]?{photo:raw.media.images[0]}:undefined};
    if(raw.style==='custom'&&raw.renderer==='gmail-reader-v1')raw={...raw,style:'gmail',media:undefined};
    const pack={format:raw.format,version:1,name:raw.name.trim(),style:raw.style,options:checkOptions(raw.options??{},raw.style)};
    if(raw.style==='paperNote'&&!pack.options.surface.background)pack.options.surface.background=legacyNoteBackground(raw.media?.photo,pack.options.surface.paper);
    if(raw.style==='custom')pack.layout=readLayout(raw.layout);
    const images={};
    if(raw.media!==undefined){
      templateCheck(record(raw.media),'配图字段有误');pack.media={};
      for(const [k,items] of Object.entries(raw.media)){
        templateCheck(imageSlots(raw.style).includes(k),'该版式没有图片位置 '+k);
        if(k==='images'){
          const max=pictureFields[raw.style]?(raw.style==='xpost'?4:9):99;
          templateCheck(Array.isArray(items)&&items.length<=max,'配图数量不符合当前版式');images[k]=[];
          for(const p of items)images[k].push(await unpackPhoto(p));
        }else images[k]=await unpackPhoto(items);
        pack.media[k]=items;
      }
    }
    return {pack,images};
  }
  function applyPackage({pack,images},id){
    draft.libraryId=id;
    const {surface,typography,...global}=pack.options;
    if(pack.style==='custom'){
      draft.colors=paletteFrom('linen');draft.scheme='linen';
      draft.typography={body:100,title:100,line:170,gap:60,indent:true};draft.font='inherit';
    }
    Object.assign(draft,global,{style:pack.style,templateName:pack.name});
    if(global.colors)draft.scheme='';
    if(typography)Object.assign(draft.typography,typography);
    if(draft[pack.style])Object.assign(draft[pack.style],surface);
    if(pack.style==='paperNote'){
      draft.paperNote.items=surface.items?surface.items.map(a=>({...a,id:uid(),anchor:typeof a.anchor==='number'?(draft.entries[a.anchor-1]?.id||'foot'):a.anchor})):legacyNoteItems(surface);
    }
    if(pack.layout)draft.customLayout=pack.layout;
    const owner=photoOwner(draft);
    for(const [key,v] of Object.entries(images)){
      for(const p of Array.isArray(v)?v:[v])if(typeof p.after==='number')p.after=draft.entries[p.after-1]?.id||'start';
      owner[key]=v;
    }
    activeId=null;clearLinks();el('tpl-name').value=pack.name;syncUI();changed();schedulePreview(0);
  }
  let templateUrl='',templateBusy=false;
  function clearTemplateDownload(){
    if(templateUrl)host.URL.revokeObjectURL(templateUrl);templateUrl='';
    const link=el('tpl-download');if(link){link.removeAttribute('href');link.hidden=true}
  }
  function storeTemplate(id,pack){
    return new Promise((resolve,reject)=>{
      if(!db){reject(Error('本地模板库不可用'));return}
      const tx=db.transaction('draft','readwrite'),s=tx.objectStore('draft');
      if(pack){s.put({id,name:pack.name,style:pack.style},'tpl-meta/'+id);s.put(pack,'tpl-file/'+id)}
      else{s.delete('tpl-meta/'+id);s.delete('tpl-file/'+id)}
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('模板库保存失败'));
    });
  }
  async function libraryRead(meta,id){
    if(!db)return meta?[]:null;
    return new Promise((resolve,reject)=>{
      const store=db.transaction('draft').objectStore('draft');
      const r=meta?store.getAll(host.IDBKeyRange.bound('tpl-meta/','tpl-meta/\uffff')):store.get('tpl-file/'+id);
      r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
    });
  }
  async function refreshLibrary(id){
    const items=await libraryRead(true),select=el('tpl-list');if(dead||!select)return;
    const chosen=id||select.value;select.replaceChildren();
    for(const t of items.sort((a,b)=>a.name.localeCompare(b.name,'zh-CN'))){
      const opt=make('option',t.style==='custom'?t.name:t.name+' · '+formats[t.style][0]);opt.value=t.id;select.append(opt);
    }
    if(items.some(t=>t.id===chosen))select.value=chosen;
    el('tpl-library').hidden=!items.length;updateQuickTemplates(items);
    const list=el('tpl-imported');list.replaceChildren();
    if(!items.length)list.append(make('small','暂无导入模板'));
    for(const t of items){
      const name=t.style==='custom'?t.name:t.name+' · '+formats[t.style][0];
      list.append(managerRow(name,miniButton('删除','删除导入模板 '+name,()=>removeImported(t.id,name))));
    }
  }
  async function templateJob(fn){
    if(templateBusy)return;
    templateBusy=true;el('tpl-actions').disabled=true;
    try{const message=await fn();if(!dead)el('tpl-status').textContent=message}
    catch(e){if(!dead)el('tpl-status').textContent=e.message||String(e)}
    finally{templateBusy=false;if(!dead)el('tpl-actions').disabled=false}
  }
  function syncTemplatePanel(){
    const active=el('tpl-active');if(!active)return;
    syncWebFields();
    const custom=draft.style==='custom';
    active.hidden=!custom;active.textContent=custom?'当前模板 · '+(draft.templateName||'导入版式'):'';
    const name=el('tpl-name');name.placeholder=formats[draft.style][0];
    if(name.dataset.base!==draft.style){name.value=draft.templateName||'';name.dataset.base=draft.style}
    if(custom){
      el('socialFields').hidden=true;el('photoChoice').hidden=draft.images.length<2;
      for(const id of ['byline','bylineLabel','paletteControls','indentRow'])el(id).hidden=false;
    }
  }
  function parseTemplateText(text){
    templateCheck(text.length<=templateLimit+128,'模板代码超过 64 MB');
    let source=text.trim();templateCheck(source,'请先粘贴模板代码');
    if(source.startsWith('```')){
      const fence=/^```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n[ \t]*```$/i.exec(source);
      templateCheck(fence,'请粘贴一个完整的 JSON 代码块');source=fence[1].trim();
    }
    templateCheck(new host.Blob([source]).size<=templateLimit,'模板代码超过 64 MB');
    let raw;try{raw=JSON.parse(source)}catch{throw Error('JSON 格式有误，请检查括号、英文双引号和逗号')}
    if(raw?.engine==='html-v1'&&!raw.format)return {format:exampleTemplate.format,version:1,style:'custom',name:raw.name||'网页排版',layout:raw};
    if(record(raw)&&!Object.hasOwn(raw,'format')&&Array.isArray(raw.rows)){
      return {format:exampleTemplate.format,version:1,style:'custom',name:'导入版式',layout:raw};
    }
    return raw;
  }
  // Template packs go through the same decoder and validation as the import dialog.
  async function registerTemplate(key,source){
    templateCheck(typeof key==='string'&&/^[a-z0-9][a-z0-9._-]{0,95}$/i.test(key),'模板 ID 需要 1–96 个字母、数字、点、下划线或连字符');
    const text=typeof source==='string'?source:JSON.stringify(source);
    templateCheck(typeof text==='string','请提供模板 JSON');
    const {pack}=await readPackage(parseTemplateText(text));
    if(dead)throw Error('手账已关闭');
    const id='extension:'+key;
    await storeTemplate(id,pack);
    if(ui&&!dead)await refreshLibrary();
    return id;
  }

  function templateControls(){
    const panel=make('div'),active=make('p'),tabs=make('div'),actions=make('fieldset'),status=make('p');
    const incoming=make('div'),outgoing=make('div');
    el('styles').after(panel);panel.id='tpl-panel';active.id='tpl-active';active.className='moment-help';
    actions.id='tpl-actions';actions.style.cssText='border:0;margin:0;padding:0;min-width:0';
    status.id='tpl-status';status.className='moment-help';status.setAttribute('role','status');
    panel.append(active,actions,status);actions.append(tabs,incoming,outgoing);
    incoming.id='tpl-in';outgoing.id='tpl-out';incoming.hidden=outgoing.hidden=true;
    function button(parent,id,label,fn){
      const b=make('button',label);b.id=id;b.type='button';b.onclick=fn;parent.append(b);return b;
    }
    const rowCss='display:flex;gap:6px;flex-wrap:wrap;margin:8px 0';
    function row(parent){const r=make('div');r.style.cssText=rowCss;parent.append(r);return r}
    tabs.style.cssText=rowCss;
    const manage=make('div'),hint=make('small');
    hint.id='tpl-removed-current';hint.hidden=true;panel.prepend(hint);
    manage.id='tpl-manage';manage.hidden=true;actions.append(manage);
    manage.append(make('small','删除内置版式后可随时恢复。删除导入模板需重新导入。两种操作都会保留当前草稿。'));
    function group(title,id,fold=false){
      const box=make(fold?'details':'section'),list=make('div');list.id=id;
      box.style.margin='12px 0';box.append(make(fold?'summary':'strong',title),list);manage.append(box);return box;
    }
    group('导入模板','tpl-imported');
    const archived=group('已删除的内置版式','tpl-archived',true);
    button(archived,'tpl-restore-all','全部恢复',()=>{draft.removedStyles=[];refreshStyleManager();changed()});
    group('内置版式','tpl-builtins');
    function toggle(target){
      const opening=target.hidden;
      for(const [btn,area] of [[inTab,incoming],[outTab,outgoing],[manageTab,manage]]){
        area.hidden=!(opening&&target===area);btn.setAttribute('aria-expanded',String(!area.hidden));
      }
      status.textContent='';
      if(opening&&(target===incoming||target===manage))refreshLibrary().catch(e=>{status.textContent=e.message});
    }
    const inTab=button(tabs,'tpl-tab-in','导入模板',()=>toggle(incoming)),outTab=button(tabs,'tpl-tab-out','导出模板',()=>toggle(outgoing));
    const manageTab=button(tabs,'tpl-tab-manage','管理模板',()=>toggle(manage));
    for(const [b,p] of [[inTab,incoming],[outTab,outgoing],[manageTab,manage]]){b.setAttribute('aria-controls',p.id);b.setAttribute('aria-expanded','false')}
    const code=make('textarea'),codeLabel=make('label','版式代码（支持经典 JSON 和 HTML 版式 JSON）');code.id='tpl-code';code.rows=5;code.spellcheck=false;
    code.placeholder='粘贴模板 JSON，支持带代码块标记的内容';code.style.cssText='width:100%;font:13px/1.5 monospace';
    incoming.append(codeLabel);codeLabel.append(code);
    const file=make('input');file.type='file';file.accept='.json,application/json';file.hidden=true;file.id='tpl-file';incoming.append(file);
    async function importText(source){
      const result=await readPackage(parseTemplateText(source)),id=uid();if(dead)return '';
      await storeTemplate(id,result.pack);if(dead)return '';
      applyPackage(result,id);await refreshLibrary(id);return '已导入并套用「'+result.pack.name+'」';
    }
    button(incoming,'tpl-web-demo','填入网页模板示例',()=>{if(!code.value.trim()||host.confirm('替换输入框中的代码？'))code.value=JSON.stringify({"engine":"html-v1","name":"窗边来信","fields":[{"key":"accent","label":"主题色","type":"color","value":"#315d54"},{"key":"issue","label":"期号","value":"VOL. 01"},{"key":"series","label":"栏目","type":"select","options":["LETTERS","DIARY","FICTION"],"value":"LETTERS"},{"key":"note","label":"页尾短句","type":"textarea","value":"写给某个安静的下午。"}],"html":"<article class='page'><header class='bar'><b>WINDOW   /   {{series}}</b><span>{{issue}}</span></header><img data-image='1' class='cover'/><h1>{{title}}</h1><div class='author'>文   /   {{character}}</div><main class='story'>{{body}}</main><footer class='end'><span>{{note}}</span><span>{{byline}}</span></footer></article>","css":".page{background:#faf8f1;padding:48px 54px;color:#292c28;font-family:serif}.bar{display:flex;justify-content:space-between;color:{{accent}};border-bottom:2px solid {{accent}};padding-bottom:16px;font:600 15px sans-serif;letter-spacing:2px;margin-bottom:32px}.cover{width:100%;height:235px;object-fit:cover;margin-bottom:24px;border-radius:4px}.author{color:{{accent}};font-size:16px;margin:8px 0 38px}.story{font-size:23px;line-height:1.85;white-space:pre-wrap}.end{display:flex;justify-content:space-between;border-top:1px solid #cbc9be;padding-top:20px;margin-top:42px;color:{{accent}};font-size:17px}"},null,2)});
    outgoing.append(make('small','分享前请检查 AO3 作者、摘要、备注及网页模板自定义字段，这些内容会随模板导出。'));
    const importButtons=row(incoming);
    button(importButtons,'tpl-parse','解析并套用',()=>templateJob(async()=>{
      const message=await importText(code.value);if(!dead)code.value='';return message;
    }));
    button(importButtons,'tpl-import','选择 JSON 文件',()=>{file.value='';file.click()});
    file.onchange=()=>templateJob(async()=>{
      const f=file.files[0];if(!f)return '';templateCheck(f.size<=templateLimit,'模板文件超过 64 MB');return importText(await f.text());
    });
    const library=make('div'),select=make('select');library.id='tpl-library';library.hidden=true;
    const choose=make('label','我的模板');select.id='tpl-list';choose.append(select);library.append(choose);incoming.append(library);
    const libraryButtons=row(library);
    button(libraryButtons,'tpl-use','套用',()=>templateJob(async()=>{
      return applySavedTemplate(select.value);
    }));
    button(libraryButtons,'tpl-remove','删除模板',()=>removeImported(select.value,select.selectedOptions[0]?.textContent));
    const label=make('label','模板名称'),name=make('input');name.id='tpl-name';name.maxLength=80;name.value=draft.templateName||'';label.append(name);outgoing.append(label);
    const inc=make('input'),include=make('label');inc.id='tpl-media';inc.type='checkbox';inc.checked=true;
    include.append(inc,doc.createTextNode(' 随模板分享背景和配图'));outgoing.append(include);
    const buttons=row(outgoing);
    async function current(){
      const pack=await makePackage(name.value.trim()||formats[draft.style][0],inc.checked);
      await readPackage(pack);const json=JSON.stringify(pack,null,2),blob=new host.Blob([json],{type:'application/json'});
      templateCheck(blob.size<=templateLimit,'模板文件超过 64 MB，请缩小配图');return {pack,json,blob};
    }
    button(buttons,'tpl-export','下载 JSON 文件',()=>templateJob(async()=>{
      const {pack,blob}=await current();clearTemplateDownload();templateUrl=host.URL.createObjectURL(blob);
      const filename=(pack.name.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')||'手账')+'.gaga-template.json';
      const link=el('tpl-download');link.href=templateUrl;link.download=filename;link.hidden=false;
      downloadPng({name:filename,url:templateUrl});return '已生成「'+pack.name+'」模板文件';
    }));
    const manual=make('textarea');manual.id='tpl-copy-text';manual.hidden=true;manual.readOnly=true;manual.rows=3;manual.setAttribute('aria-label','可复制的模板代码');
    button(buttons,'tpl-copy','复制版式代码',()=>templateJob(async()=>{
      const {json}=await current();
      try{await host.navigator.clipboard.writeText(json);manual.value='';manual.hidden=true;return '已复制版式代码'}
      catch{manual.value=json;manual.hidden=false;actions.disabled=false;manual.focus();manual.select();return '已选中模板代码，可以手动复制'}
    }));
    button(buttons,'tpl-save','保存到我的模板',()=>templateJob(async()=>{
      const {pack}=await current(),id=uid();await storeTemplate(id,pack);await refreshLibrary(id);return '已保存「'+pack.name+'」';
    }));
    const link=make('a','再次下载模板 JSON');link.id='tpl-download';link.hidden=true;
    link.onclick=e=>{e.preventDefault();if(templateUrl)downloadPng({name:link.download,url:templateUrl})};outgoing.append(manual,link);
    syncTemplatePanel();
  }

  function build(){
    dialog=make('dialog');dialog.id='paper-journal-dialog';dialog.setAttribute('aria-label','嘎嘎手账');
    dialog.style.cssText='position:fixed!important;inset:0!important;margin:auto!important;padding:0!important;width:min(1180px,96vw)!important;max-width:96vw!important;height:fit-content!important;max-height:96dvh!important;border:1px solid #91988a!important;border-radius:14px!important;background:#f7f6ef!important;color:#303830!important;overflow:hidden!important;';
    const node=make('div');dialog.append(node);doc.body.append(dialog);ui=node.attachShadow({mode:'open'});ui.innerHTML=editorMarkup;
    buildStyleSections();
    el('title').oninput=e=>{updateNoteTitle(e.target.value);changed()};
    el('close').onclick=()=>dialog.close();
    for(const view of ['edit','preview'])el(view+'Tab').onclick=()=>{
      ui.querySelector('.shell').dataset.view=view;
      for(const s of ['edit','preview'])el(s+'Tab').setAttribute('aria-pressed',String(view===s));
    };
    controls();colorControls();socialControls();momentsControls();weiboControls();xControls();taobaoControls();videoControls();natureControls();zhihuControls();dianpingControls();doubanControls();tumblrControls();kindleControls();ao3Controls();literaryControls();jinjiangControls();gmailControls();musicControls();noteControls();printControls();materialControls();fontControls();journalNameControls();badgeControls();templateControls();
    el('clear').onclick=()=>{
      if(!host.confirm('清空这份手账的标题、摘录和配图？'))return;
      clearLinks();photos.clear();const {savedColors,removedStyles}=draft;draft=fresh();Object.assign(draft,{savedColors,removedStyles});captureAuthor();syncUI();changed();
    };
    el('long').onclick=()=>exportArt(true);el('pages').onclick=()=>exportArt(false);
    dialog.addEventListener('close',()=>{renderId++;observer?.disconnect();el('spread').replaceChildren()});
  }
  function syncUI(){
    prepareJournalNames();
    ui.querySelector('.shell').style.setProperty('--journal-family',fontFamily());
    el('fontSelect').value=draft.font;el('qualitySelect').value=draft.quality;el('title').value=draft.title;chooseStyle();syncType();syncColors();rows();photoUI();refreshCounts();refreshJournalNames();stateNotice();
  }
  function open(){
    if(!ready||dead)return;
    captureAuthor();hidePick();if(!ui)build();syncUI();
    refreshLibrary().catch(e=>{if(!dead)el('tpl-status').textContent=e.message});
    if(!dialog.open)dialog.showModal();schedulePreview(0);
  }
  let pickSource=null,heldPick=null,releaseTimer;
  let touchPick=host.matchMedia('(pointer: coarse)').matches;
  function releasePick(){clearTimeout(releaseTimer);heldPick=null}
  function hidePick(){pickSource=null;releasePick();if(selectionBox)selectionBox.style.display='none';selectionValue='';undoId='';clearTimeout(toastTimer)}
  function pickUI(){
    if(selectionUi)return;
    selectionBox=make('div');selectionBox.id='paper-journal-pick';selectionBox.style.cssText='position:fixed!important;z-index:2147483645!important;display:none;max-width:95vw;';doc.body.append(selectionBox);
    selectionUi=selectionBox.attachShadow({mode:'open'});
    selectionUi.innerHTML='<style>:host{all:initial}div{display:flex;gap:1px;background:#f5f6edef;border:1px solid #a5afa0;border-radius:20px;box-shadow:0 2px 9px #18251c26;padding:2px;font-family:var(--journal-family,serif)}button{font:inherit;font-size:14px;color:#2e3c32;background:none;border:0;padding:7px 10px;cursor:pointer;border-radius:18px}button:hover{background:#e1e7db}</style><div><button id="pick"></button><button id="open">嘎嘎手账</button></div>';
    selectionBox.style.setProperty('user-select','none');
    selectionBox.style.setProperty('-webkit-user-select','none');
    selectionBox.style.setProperty('-webkit-touch-callout','none');
    selectionBox.style.setProperty('touch-action','manipulation');
    function hold(event){
      const button=event.target.closest('button');if(!button)return;
      if(event.cancelable)event.preventDefault();event.stopPropagation();
      if(heldPick)return;
      clearTimeout(selectionTimer);clearTimeout(toastTimer);
      heldPick={button:button.id,value:selectionValue,source:pickSource,undo:undoId};
    }
    function finishPress(event){
      event.stopPropagation();
      clearTimeout(releaseTimer);
      releaseTimer=setTimeout(()=>{releasePick();selected()},750);
    }
    selectionUi.addEventListener('pointerdown',hold);
    selectionUi.addEventListener('mousedown',hold);
    selectionUi.addEventListener('pointerup',finishPress);
    selectionUi.addEventListener('pointercancel',()=>{releasePick();queuePick()});
    selectionUi.addEventListener('contextmenu',e=>e.preventDefault());
    selectionUi.addEventListener('click',e=>e.stopPropagation());
    selectionUi.getElementById('open').onclick=()=>{releasePick();open()};
    selectionUi.getElementById('pick').onclick=()=>{
      const press=heldPick?.button==='pick'?heldPick:{value:selectionValue,source:pickSource,undo:undoId};
      releasePick();clearTimeout(selectionTimer);
      if(press.undo){drop(press.undo);hidePick();return}
      if(!press.value||!press.source?.isConnected){hidePick();return}
      const e={id:uid(),text:press.value,join:'paragraph',mark:false};
      captureAuthor(press.source);
      draft.entries.push(e);changed();selectionValue='';undoId=e.id;
      selectionUi.getElementById('pick').textContent='已摘录 · 撤销';
      doc.getSelection()?.removeAllRanges();toastTimer=setTimeout(hidePick,3000);
    };
  }
  function selected(){
    if(dead||!ready||dialog?.open||heldPick)return;
    const s=doc.getSelection();
    if(!s?.rangeCount||s.isCollapsed){if(!undoId)hidePick();return}
    const r=s.getRangeAt(0),element=n=>n.nodeType===1?n:n.parentElement;
    const source=element(r.startContainer)?.closest('#chat .mes_text');
    if(!source||source!==element(r.endContainer)?.closest('#chat .mes_text')){hidePick();return}
    const value=s.toString();if(!value.trim()){hidePick();return}
    const rect=r.getBoundingClientRect();if(rect.bottom<0||rect.top>host.innerHeight){hidePick();return}
    pickUI();clearTimeout(toastTimer);undoId='';selectionValue=value;pickSource=source;
    selectionBox.style.setProperty('--journal-family',fontFamily());
    selectionUi.getElementById('pick').textContent='＋ 摘录 '+(draft.entries.length+1);
    selectionBox.style.display='block';const b=selectionBox.getBoundingClientRect();
    if(touchPick){
      const viewport=host.visualViewport;
      const x0=viewport?.offsetLeft||0,y0=viewport?.offsetTop||0;
      const x1=x0+(viewport?.width||host.innerWidth),y1=y0+(viewport?.height||host.innerHeight);
      const visible=Array.from(r.getClientRects()).filter(box=>box.width>0&&box.height>0&&box.bottom>y0&&box.top<y1&&box.right>x0&&box.left<x1);
      if(!visible.length){hidePick();return}
      const anchor=visible[visible.length-1],pad=6,gap=18;
      const y=anchor.bottom+gap;
      const center=(Math.max(x0,anchor.left)+Math.min(x1,anchor.right))/2;
      selectionBox.style.left=Math.max(x0+pad,Math.min(x1-pad-b.width,center-b.width/2))+'px';
      selectionBox.style.top=Math.max(y0+pad,Math.min(y1-pad-b.height,y))+'px';return;
    }
    selectionBox.style.left=Math.max(6,Math.min(host.innerWidth-b.width-6,rect.left+rect.width/2-b.width/2))+'px';
    const y=rect.bottom+b.height+12<host.innerHeight?rect.bottom+8:rect.top-b.height-8;
    selectionBox.style.top=Math.max(5,Math.min(host.innerHeight-b.height-5,y))+'px';
  }
  function queuePick(){if(heldPick)return;clearTimeout(selectionTimer);selectionTimer=setTimeout(selected,65)}
  function beginSelection(event){
    if(event.pointerType)touchPick=event.pointerType!=='mouse';
    if(event.composedPath().includes(selectionBox))return;
    releasePick();
    if(!touchPick)return;
    // Some chat themes use user-select:all on the message or an inline wrapper.
    // Override only elements that actually force whole-element selection.
    const target=event.target?.closest?.('#chat .mes_text, #chat .mes_text *');
    if(!target)return;
    for(let n=target;n&&n.id!=='chat';n=n.parentElement){
      const css=host.getComputedStyle(n);
      if(css.userSelect==='all'||css.webkitUserSelect==='all')n.setAttribute('data-paper-journal-select-text','');
    }
  }
  let roundTip,roundTipTimer;
  const messageButtons=new Set();
  const journalBadge=[
    '................','...kkkkkkkkkk...','..kbbwwwwwwwsk..','..kbppppppppsk..',
    '..kbpphhhpppsk..','..kbppppppppsk..','..kbppwpwpppsk..','..kbppwwwpppsk..',
    '..kbpppwppppsk..','..kbppppppppsk..','..kbppppppppsk..','..kbsssssssssk..',
    '..kbkwwwwwwwwk..','...kkssssggkk...','.....kkkkgg.....','.........g......'
  ];
  const badgePalette={k:'#65505a',w:'#fff6e5',b:'#ac667d',s:'#cd927e',p:'#f1acb7',h:'#ffd7d6',y:'#f2cd73',g:'#87ad94',d:'#9db5c6',u:'#738aa5',v:'#aa94c4',c:'#d2e6e5',o:'#d99c69',t:'#9c755f',r:'#ca6d78'};
  const badgeChoices={
    journal:['爱心手账',journalBadge],
    seal:['糯米海豹',[
      'kkk','kwwwkk','kwwwwwwwk','kwwwwwwwwwk','kwkwwwkwwwk','kppwkwwppwwk','kwwwkwwwwwwkkk','kcwwwwwwcwwkwwk','kccwwwwccwwwwk','kkccccccckkk','kkkkkkk']],
    berryMilk:['草莓牛奶',[
      'kkkkkkkk','kwwwwwwk','kwpppppwk','kwwwwwwwwk','kphhhhhhhk','kpwwwwwhhk','kpwgggwhhk','kpwrrrwhhk','kpwrrrwhhk','kpwwrwwhhk','kphhhhhhhk','kppppppppk','kkkkkkkkkk']],
    toast:['猫猫吐司',[
      'kkk....kkk','koook..koook','kowookkoowok','kooowwwwooook','kowwwwwwwwwok','kowwkwwkwwwok','kowppwkwwpwok','kowwwwwwwwwok','kowswwwwwswok','koooooooooook','kttttttttttk','kkkkkkkkkk']],
    pudding:['焦糖布丁',[
      '...gk.','...grk','..krrk','kkkkkkkk','kttttttttk','ktootttottk','kyyoooyyyyk','kyyyyyyyyyk','kyykyykyyyk','kyppyyppyyk','ksyyyyyyyysk','kwwwwwwwwwwwwk','kuccccccccccuk','kkkkkkkkkkkk']],
    bunnyMail:['兔兔来信',[
      'kk..kk','khwk..kwhk','khwk..kwhk','kwkwkkwkwk','kwwwwwwwwk','kwkwwwwkwk','kppwwwwppk','kkkkkkkkkkkkkk','kwhhwwwwwwhhwk','kwwwhhwwhhwwwk','kwwwwwrrwwwwwk','kwwwwwrrwwwwwk','kkkkkkkkkkkkkk']],
    comet:['拖尾星星',[
      '........kk....','.......kyyk...','.......kyyyk..','.....kkkyyykkk','....kywyyyyyyk','...khykyykyyk.','..khhyyppyyk..','.khhyyysyyyk..','khppsskksyyk..','kppvkk..ksyk..','kvvkk....kk...','kk............']],
    tea:['困困茶杯',[
      '..c...c....','...c.c.....','..c...c....','kkkkkkkkkk..','kttttttttk..','kwwwwwwwwkkk','kcwwwwwwwkwk','kcwkkwkkwkwk','kcwpwwwpwkkk','.kccwwcck...','..kkkkkk....','kuccccccccck','kkkkkkkkkkkk']],
    sprout:['发芽饭团',[
      'gg..ggg','gmg.gwg','ggmgmgg','..mg...','kkgkk','kwwwwwk','kwwwwwwwk','kwwwwwwwwwk','kwwkwwwkwwwk','kwppwwwppwwk','kwwwwmmmwwwwk','kccwwmmmwwcck','kkcccmmmccckk','kkkkkkkkkkk']],
    cloud:['云朵睡帽',[
      '....kkk..','...kvvvkk','..kvvlvvwk','.kvvvvkkwk','kkllvkk.kk','kwwwwkkkk..','kwwwwwwwwkk','kwwwwwwwwwwwk','kwkkwwwkkwwwwk','kwppwwwppwwwck','.kwwwcwwwwwck','..kkcckkcckk.']]
  };
  const badgeStorage='gaga-journal-reply-badge';
  const badgeScaleKey=badgeStorage+'-scale';
  let badgeScale=100;
  try{const n=Number(host.localStorage.getItem(badgeScaleKey));if(Number.isInteger(n)&&n>=75&&n<=200)badgeScale=n}catch{}
  const badgeSide=()=>((1.35*badgeScale/100).toFixed(4)+'em');
  let badgeKey='journal';
  try{const saved=host.localStorage.getItem(badgeStorage);if(Object.hasOwn(badgeChoices,saved))badgeKey=saved}catch{}
  function paintBadge(canvas,key){
    const rows=badgeChoices[key][1],width=Math.max(...rows.map(r=>r.length));
    const g=canvas.getContext('2d');g.clearRect(0,0,16,16);
    const top=Math.floor((16-rows.length)/2);
    let first=16,last=-1;
    for(let y=0;y<rows.length;y++){
      const row=rows[y],left=Math.floor((16-width)/2)+Math.floor((width-row.length)/2);
      for(let x=0;x<row.length;x++){const color=badgePalette[row[x]];if(color){g.fillStyle=color;g.fillRect(left+x,top+y,1,1);if(top+y>=0&&top+y<16&&left+x>=0&&left+x<16){first=Math.min(first,top+y);last=Math.max(last,top+y)}}}
    }
    canvas.dataset.inkCenter=String(last<first?0.5:(first+last+1)/32);
  }
  function badgeControls(){
    const panel=make('details'),summary=make('summary','摘录图标'),grid=make('div');panel.id='reply-badge-controls';panel.append(summary,grid);
    grid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(5.2em,1fr));gap:5px;margin:8px 0';
    const sizeRow=make('div'),caption=make('label','图标大小'),slider=make('input'),out=make('output'),sample=make('canvas');
    sizeRow.style.cssText='display:grid;grid-template-columns:minmax(0,1fr) auto 3em;gap:3px 8px;align-items:center;margin:8px 0';
    slider.type='range';slider.min='75';slider.max='200';slider.step='1';slider.value=String(badgeScale);slider.id='reply-badge-size';
    slider.style.cssText='grid-column:1/3;width:100%;min-width:0;padding:0;border:0';caption.htmlFor=slider.id;out.setAttribute('for',slider.id);out.style.textAlign='right';
    sample.width=sample.height=16;sample.setAttribute('aria-hidden','true');sample.style.cssText='grid-column:3;grid-row:1/3;justify-self:center;image-rendering:pixelated';
    sizeRow.append(caption,out,slider,sample);grid.before(sizeRow);
    function refreshScale(){out.value=badgeScale+'%';slider.setAttribute('aria-valuetext',out.value);sample.style.width=sample.style.height=badgeSide();paintBadge(sample,badgeKey)}
    slider.oninput=()=>{badgeScale=slider.valueAsNumber;refreshScale();for(const layout of badgeLayouts.values())layout.resizeBadge()};
    slider.onchange=()=>{try{host.localStorage.setItem(badgeScaleKey,String(badgeScale))}catch{}};
    refreshScale();
    for(const [key,[label]] of Object.entries(badgeChoices)){
      const b=make('button');b.type='button';b.dataset.badge=key;b.setAttribute('aria-pressed',String(key===badgeKey));
      b.style.cssText='display:flex;flex-direction:column;gap:3px;align-items:center;justify-content:center;min-height:44px;padding:4px;font-size:13px';
      const art=make('canvas');art.width=art.height=16;art.style.cssText='width:24px;height:24px;image-rendering:pixelated';art.setAttribute('aria-hidden','true');paintBadge(art,key);b.append(art,doc.createTextNode(label));grid.append(b);
      b.onclick=()=>{badgeKey=key;try{host.localStorage.setItem(badgeStorage,key)}catch{}
        for(const opt of grid.children)opt.setAttribute('aria-pressed',String(opt===b));
        paintBadge(sample,key);for(const btn of messageButtons){paintBadge(btn.firstElementChild,key);badgeLayouts.get(btn)?.resizeBadge()}
      };
    }
    const css=make('style');css.textContent='#reply-badge-controls button[aria-pressed="true"]{background:#e5ece2;border-color:#536b58;box-shadow:inset 0 0 0 1px #536b58}';panel.append(css);
    el('rn-panel').after(panel);
  }
  function makeRoundButton(label,action){
    const btn=make('button');btn.type='button';btn.className='gaga-reply-badge';btn.title=label;btn.setAttribute('aria-label',label);
    btn.style.cssText='position:absolute;left:0;top:0;appearance:none;margin:0;font:inherit;background:transparent;border:0;cursor:pointer;touch-action:manipulation;display:inline-grid;place-items:center;align-self:center;vertical-align:middle;box-sizing:border-box;width:calc(var(--gaga-badge-side,1.35em) + 4px);min-width:calc(var(--gaga-badge-side,1.35em) + 4px);height:calc(var(--gaga-badge-side,1.35em) + 4px);min-height:calc(var(--gaga-badge-side,1.35em) + 4px);padding:2px;line-height:1;flex:0 0 auto';
    const art=make('canvas');art.width=art.height=16;art.style.cssText='display:block;width:var(--gaga-badge-side,1.35em);height:var(--gaga-badge-side,1.35em);image-rendering:pixelated;pointer-events:none';
    art.setAttribute('aria-hidden','true');paintBadge(art,badgeKey);btn.append(art);
    btn.onclick=e=>{e.preventDefault();e.stopPropagation();action()};return btn;
  }

  function roundFeedback(message){
    if(!roundTip){
      roundTip=make('div');roundTip.setAttribute('role','status');
      roundTip.style.cssText='position:fixed;bottom:max(62px,12dvh);left:50%;transform:translateX(-50%);z-index:2147483646;color:#fff;background:#354139;padding:6px 12px;border-radius:9px;font:14px/1.5 sans-serif;pointer-events:none';
      doc.body.append(roundTip);
    }
    clearTimeout(roundTipTimer);roundTip.textContent=message;roundTip.hidden=false;
    roundTipTimer=setTimeout(()=>{roundTip.hidden=true},1700);
  }
  function journalReply(m){
    return m.getAttribute('is_user')!=='true'&&m.getAttribute('is_system')!=='true'&&!m.classList.contains('is_system')&&!!m.querySelector('.mes_text,.mes_block,article,main,iframe,[role="document"]');
  }
  // Read the rendered content of this message, including accessible embedded pages.
  function renderedProse(message){
    const parts=[];
    let missedPage=false;
    const chrome=[
      '.mes_buttons','.mes_edit_buttons','.mes_reasoning','.mes_reasoning_details','.mes_reasoning_header',
      '.ch_name','.mesAvatarWrapper','.avatar','.mesIDDisplay','.mes_timer','.tokenCounterDisplay',
      '.mes_bias','.swipe_left','.swipe_right','.swipes-counter','.mes_img_container',
      '.mes_edit_area','[data-gaga-excerpt]'
    ].join(',');
    const omit='script,style,noscript,template,img,picture,video,audio,canvas,button,input,textarea,select,[role="button"],[hidden],[aria-hidden="true"]';
    function newline(){if(parts.length&&!parts.at(-1).endsWith('\n'))parts.push('\n')}
    function read(node,inBody,pre){
      if(node.nodeType===3){
        if(inBody&&node.data)parts.push(pre?node.data:node.data.replace(/[\t\r\n ]+/g,' '));
        return;
      }
      if(node.nodeType!==1||node.matches(omit)||node.matches(chrome)||node.matches('.mes')&&node!==message)return;
      const win=node.ownerDocument.defaultView;
      if(!win)return;
      const css=win.getComputedStyle(node);
      if(css.display==='none'||css.visibility==='hidden'||css.visibility==='collapse'||Number(css.opacity)===0||css.contentVisibility==='hidden')return;
      const tag=node.localName;
      if(tag==='iframe'){
        const box=node.getBoundingClientRect();if(box.width<2||box.height<2)return;
        newline();
        try{
          const child=node.contentDocument;
          if(child?.body&&child.readyState!=='loading')read(child.body,true,false);
          else if(box.width>80&&box.height>40)missedPage=true;
        }catch{if(box.width>80&&box.height>40)missedPage=true}
        newline();return;
      }
      if(tag==='svg')return;
      // Some themes mount the rendered article beside a title-only .mes_text.
      const body=inBody||node.matches('.mes_text,.mes_block,article,main,[role="document"]')||!!node.shadowRoot;
      if(tag==='br'){if(body)parts.push('\n');return}
      const block=/^(block|flow-root|flex|grid|list-item|table|table-row)$/.test(css.display);
      if(body&&block)newline();
      const keep=css.whiteSpace.startsWith('pre')||css.whiteSpace==='break-spaces';
      if(tag==='details'&&!node.open){
        const summary=Array.from(node.children).find(n=>n.localName==='summary');
        if(summary)read(summary,body,keep);
      }else{
        const slotted=tag==='slot'?node.assignedNodes({flatten:true}):null;
        const children=slotted?.length?slotted:node.shadowRoot?.childNodes||node.childNodes;
        for(const child of children)read(child,body,keep);
      }
      if(body&&block)newline();
    }
    read(message,false,false);
    const text=parts.join('').replace(/[^\S\n]*\n[^\S\n]*/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
    return {text,missedPage};
  }

  function addReply(message){
    if(!message.isConnected||!journalReply(message))return;
    const {text,missedPage}=renderedProse(message);
    if(missedPage){roundFeedback('内嵌页面暂时无法读取，未添加不完整的摘录');return}
    if(!text){roundFeedback('这条回复还没有可摘录的正文');return}
    draft.entries.push({id:uid(),text,join:'paragraph',mark:false});
    captureAuthor(message);if(ui)rows();changed();roundFeedback('已将页面正文加入手账');
  }
  const badgeLayouts=new Map();
  const badgeFontMetrics=make('canvas').getContext('2d');
  function toolbarGlyphCenter(control){
    const svg=control.matches('svg')?control:control.querySelector('svg');
    if(svg){
      const shapes=Array.from(svg.querySelectorAll('path,circle,ellipse,rect,line,polygon,polyline,use'))
        .filter(n=>!n.closest('defs,clipPath,mask')&&host.getComputedStyle(n).visibility!=='hidden')
        .map(n=>n.getBoundingClientRect()).filter(r=>r.width||r.height);
      if(shapes.length)return (Math.min(...shapes.map(r=>r.top))+Math.max(...shapes.map(r=>r.bottom)))/2;
    }
    const icon=control.querySelector('.fa-ellipsis,.fa-ellipsis-h,.fa-ellipsis-horizontal,.fa-pencil,.fa-pen')||control;
    const rect=icon.getBoundingClientRect(),style=host.getComputedStyle(icon);
    const scale=icon.offsetHeight?rect.height/icon.offsetHeight:1;
    const top=parseFloat(style.paddingTop)+parseFloat(style.borderTopWidth);
    const bottom=parseFloat(style.paddingBottom)+parseFloat(style.borderBottomWidth);
    const center=rect.top+(rect.height+(top-bottom)*scale)/2;
    for(const part of ['::before','::after']){
      const font=host.getComputedStyle(icon,part);
      const match=/^["']([^"']+)["']/.exec(font.content);
      if(!match||!badgeFontMetrics)continue;
      const glyph=match[1].replace(/\\([0-9a-f]{1,6})\s?/gi,(_,v)=>String.fromCodePoint(parseInt(v,16)));
      badgeFontMetrics.font=[font.fontStyle,font.fontWeight,font.fontSize,font.fontFamily].join(' ');
      const metrics=badgeFontMetrics.measureText(glyph);
      if(!(metrics.actualBoundingBoxAscent+metrics.actualBoundingBoxDescent>0))continue;
      let baseline;
      if(!/flex|grid/.test(style.display)&&font.position!=='absolute'){
        const marker=make('span');
        marker.dataset.gagaBaseline='';
        marker.style.cssText='all:initial!important;display:inline-block!important;width:0!important;height:0!important;overflow:hidden!important;vertical-align:baseline!important';
        icon.append(marker);
        try{baseline=marker.getBoundingClientRect().top}finally{marker.remove()}
      }else{
        if(!Number.isFinite(metrics.fontBoundingBoxAscent))continue;
        baseline=center+(metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)*scale/2;
      }
      return baseline+(metrics.actualBoundingBoxDescent-metrics.actualBoundingBoxAscent)*scale/2;
    }
    for(const child of icon.childNodes){
      if(child.nodeType!==3||!/[.…⋯]/.test(child.data)||!badgeFontMetrics)continue;
      const range=doc.createRange();range.selectNodeContents(child);
      const r=range.getBoundingClientRect();badgeFontMetrics.font=[style.fontStyle,style.fontWeight,style.fontSize,style.fontFamily].join(' ');
      const m=badgeFontMetrics.measureText(child.data.trim());
      if(r.height&&Number.isFinite(m.fontBoundingBoxAscent))return r.top+r.height/2+scale*(m.fontBoundingBoxAscent-m.fontBoundingBoxDescent-m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/2;
    }
    const dots=Array.from(icon.children).map(n=>n.getBoundingClientRect()).filter(r=>r.width&&r.height);
    if(dots.length===3)return (Math.min(...dots.map(r=>r.top))+Math.max(...dots.map(r=>r.bottom)))/2;
    return center;
}
  function mountReplyButton(m){
    if(!journalReply(m))return;
    const bar=m.querySelector('.mes_buttons');
    if(!bar||bar.querySelector('[data-gaga-excerpt]'))return;
    const btn=makeRoundButton('摘录这条回复的正文',()=>addReply(m));
    btn.dataset.gagaExcerpt='';
    const slot=make('span');
    slot.style.cssText='position:relative;display:inline-block;align-self:center;flex:0 0 auto;width:calc(var(--gaga-badge-side,1.35em) + 8px);height:calc(var(--gaga-badge-side,1.35em) + 4px);overflow:visible;vertical-align:middle';
    slot.style.setProperty('--gaga-badge-side',badgeSide());
    const nativeMore=bar.querySelector('.extraMesButtonsHint,.fa-ellipsis,.fa-ellipsis-h,.fa-ellipsis-horizontal');
    let branch=nativeMore;
    while(branch&&branch.parentElement!==bar)branch=branch.parentElement;
    slot.append(btn);bar.insertBefore(slot,branch||bar.firstChild);messageButtons.add(btn);
    let frame=0,reference=null;
    function shown(n){
      if(!n||n===slot||slot.contains(n))return false;
      const box=n.getBoundingClientRect();return box.width>0&&box.height>0&&host.getComputedStyle(n).visibility!=='hidden';
    }
    function align(){
      frame=0;if(!slot.isConnected||!slot.offsetWidth||!slot.offsetHeight)return;
      const more=Array.from(bar.querySelectorAll('.extraMesButtonsHint,.fa-ellipsis,.fa-ellipsis-h,.fa-ellipsis-horizontal')).find(shown);
      const next=more||Array.from(bar.querySelectorAll('.mes_edit')).find(shown)||Array.from(bar.querySelectorAll('.mes_button,button,[role="button"]')).find(shown);
      if(next!==reference){if(reference)resize?.unobserve(reference);reference=next;if(reference)resize?.observe(reference)}
      if(!next){btn.style.left='0px';btn.style.top='0px';return}
      const a=next.getBoundingClientRect(),s=slot.getBoundingClientRect(),b=btn.getBoundingClientRect();
      const sx=s.width/slot.offsetWidth,sy=s.height/slot.offsetHeight;if(!sx||!sy)return;
      // Position the complete hit target in the neighbouring icon's coordinate system.
      const gap=parseFloat(host.getComputedStyle(bar).columnGap)||4;
      const art=btn.firstElementChild,paint=art.getBoundingClientRect();if(!paint.height)return;
      const inkY=paint.top+paint.height*Number(art.dataset.inkCenter);
      const x=(a.left-s.left-b.width)/sx-gap;
      const y=(parseFloat(btn.style.top)||0)+(toolbarGlyphCenter(next)-inkY)/sy;
      const set=(key,value)=>{const px=Math.round(value*100)/100+'px';if(btn.style[key]!==px)btn.style[key]=px};
      set('left',x);set('top',y);
    }
    function queue(){if(!frame)frame=host.requestAnimationFrame(align)}
    const resize=host.ResizeObserver?new host.ResizeObserver(queue):null;
    resize?.observe(slot);resize?.observe(bar);
    const changes=new host.MutationObserver(records=>{if(records.some(r=>!slot.contains(r.target)&&(r.type!=='childList'||[...r.addedNodes,...r.removedNodes].some(n=>!n.hasAttribute?.('data-gaga-baseline')))))queue()});
    changes.observe(bar,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style','hidden']});
    bar.addEventListener('transitionend',queue);doc.fonts?.addEventListener('loadingdone',queue);bar.addEventListener('pointerenter',queue);host.addEventListener('resize',queue);
    badgeLayouts.set(btn,{resizeBadge:()=>{slot.style.setProperty('--gaga-badge-side',badgeSide());queue()},dispose:()=>{
      resize?.disconnect();changes.disconnect();host.cancelAnimationFrame(frame);
      bar.removeEventListener('transitionend',queue);doc.fonts?.removeEventListener('loadingdone',queue);bar.removeEventListener('pointerenter',queue);host.removeEventListener('resize',queue);slot.remove();
    }});
    queue();
  }
  function removeReplyButton(btn){
    badgeLayouts.get(btn)?.dispose();badgeLayouts.delete(btn);messageButtons.delete(btn);
  }

  function watchRoundBars(records){
    if(!entry?.isConnected)mount();
    const seen=new Set();
    for(const record of records)for(const n of record.addedNodes){
      if(n.nodeType!==1||n.hasAttribute('data-gaga-excerpt'))continue;
      if(n.matches('#chat .mes'))seen.add(n);
      for(const m of n.querySelectorAll('#chat .mes'))seen.add(m);
      const parent=n.closest('#chat .mes');if(parent&&!parent.querySelector('[data-gaga-excerpt]'))seen.add(parent);
    }
    for(const m of seen)mountReplyButton(m);
    for(const b of messageButtons)if(!b.isConnected)removeReplyButton(b);
  }

  function mount(){
    const menu=doc.getElementById('extensionsMenu');if(!menu||entry?.isConnected)return;
    entry=make('div');entry.id='paper-journal-entry';entry.className='list-group-item flex-container flexGap5';
    entry.setAttribute('role','button');entry.tabIndex=0;
    const icon=make('i');icon.className='fa-fw fa-solid fa-book-open extensionsMenuExtensionButton';icon.setAttribute('aria-hidden','true');
    entry.append(icon,make('span','嘎嘎手账'));entry.onclick=open;
    entry.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}};menu.append(entry);
  }
  let menuWatch;
  function dispose(){
    dead=true;releasePick();abort.abort();clearTimeout(renderTimer);clearTimeout(selectionTimer);clearTimeout(toastTimer);
    menuWatch?.disconnect();clearTimeout(roundTipTimer);roundTip?.remove();for(const btn of messageButtons)removeReplyButton(btn);observer?.disconnect();dialog?.remove();selectionBox?.remove();entry?.remove();
    disposeJournalFonts();clearTemplateDownload();clearLinks();if(photoUrl)host.URL.revokeObjectURL(photoUrl);photos.clear();
    if(!writing){if(dirty&&db&&!conflict)flushSave();else db?.close()}
    if(host[singleton]?.dispose===dispose)delete host[singleton];
    if(host.PuppyJournal?.open===open)delete host.PuppyJournal;
  }
  host[singleton]={dispose};
  on(host,'pagehide',event=>{if(!event.persisted)dispose()});
  try{
    try{await load()}catch{saveError='浏览器本地存储不可用，请在关闭前导出手账。'}
    if(dead)return;
    ready=true;ensureSocialCounts(draft.social);mount();
    for(const m of doc.querySelectorAll('#chat .mes'))mountReplyButton(m);
    menuWatch=new host.MutationObserver(watchRoundBars);
    menuWatch.observe(doc.body,{childList:true,subtree:true});
    const selectionStyle=make('style');
    selectionStyle.textContent='#chat [data-paper-journal-select-text]{-webkit-user-select:text!important;user-select:text!important}';
    doc.head.append(selectionStyle);
    abort.signal.addEventListener('abort',()=>{selectionStyle.remove();doc.querySelectorAll('[data-paper-journal-select-text]').forEach(n=>n.removeAttribute('data-paper-journal-select-text'))},{once:true});
    on(doc,'pointerdown',beginSelection,{capture:true,passive:true});
    on(doc,'selectionchange',()=>{if(touchPick){clearTimeout(selectionTimer);selected()}else queuePick()});on(doc,'pointerup',queuePick);
    if(host.visualViewport){on(host.visualViewport,'resize',queuePick);on(host.visualViewport,'scroll',queuePick)}
    on(doc,'scroll',()=>{if(selectionValue)queuePick()},{capture:true,passive:true});
    on(host,'resize',()=>{if(selectionValue)queuePick()});
    if(doc.fonts)on(doc.fonts,'loadingdone',()=>{if(dialog?.open)schedulePreview()});
    return Object.freeze({version:'5.56.1',open,registerTemplate});
  }catch(error){
    dispose();
    throw error;
  }
}
