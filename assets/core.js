/* 408 复习 · 重构版 —— 核心：数据注册、标记渲染、数学、路由；两个页面：学习 / 真题 */
'use strict';
const DB = { chapters:[], kps:{}, qs:{}, order:[] };
const VIZ = {};
window.DB = DB; window.VIZ = VIZ;

const COURSE = { co:'计组', os:'操作系统', cn:'计网', ds:'数据结构' };
const store = {
  get(k, d){ try{ const v = localStorage.getItem('r408:'+k); return v==null?d:JSON.parse(v); }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem('r408:'+k, JSON.stringify(v)); }catch(e){ saveFail(); } }
};
/* 写入失败（存储满 / 被禁用 / 无痕模式）：顶部提示一次，提醒先导出备份 */
let saveWarned = false;
function saveFail(){
  if(saveWarned) return; saveWarned = true;
  const d = document.createElement('div'); d.className = 'savewarn'; d.setAttribute('role', 'alert');
  d.innerHTML = '记录没能保存：浏览器存储已满或被禁用（无痕模式也会这样）。刚才的标记可能会丢，可以先到总览页“导出记录”备份。<button>知道了</button>';
  d.querySelector('button').onclick = ()=>d.remove();
  document.body.appendChild(d);
}
/* 本机记录：知识点掌握 3 会 / 2 模糊 / 1 不会 / 0 未标；真题 ok / bad / '' */
const kpMark = id => store.get('kp:'+id, 0);
const qMark  = id => store.get('q:'+id, '');

/* ============ 数据注册 ============ */
function register(pack){
  (pack.chapters||[]).forEach(c=>{ const o = DB.chapters.find(x=>x.id===c.id); if(o) Object.assign(o, c); else DB.chapters.push(c); });
  (pack.kps||[]).forEach(k=>{ DB.kps[k.id]=k; DB.order.push(k.id); });
  (pack.qs||[]).forEach(q=>{ const [y, n] = q.id.split('-').map(Number); q.year = q.year||y; q.no = q.no||n; DB.qs[q.id]=q; });
}
window.register = register;

/* 题库（data/bank.js，自动生成）：全部真题的题干/选项/答案/转录解析 + 所属章节。
   data/*.js 里制作过的题只写讲解，缺的字段从题库补；没制作的题直接用题库原文（raw）。 */
function mergeBank(){
  Object.entries(window.BANK||{}).forEach(([id, b])=>{
    const [y, n] = id.split('-').map(Number);
    const q = DB.qs[id] || (DB.qs[id] = {id, year:y, no:n, raw:true});
    q.kind = q.kind || b.k; q.course = q.course || b.c; q.ch = q.ch || b.c + b.ch;
    if(!q.stem) q.rawStem = b.s;
    if(!q.options && b.o){ q.options = b.o; q.rawOpt = 1; }
    if(!q.answer && b.a) q.answer = b.a;
    if(!q.score && b.sc) q.score = b.sc;
    q.explain = b.e;
    if(!q.gist) q.gist = gistOf(b.s);
  });
}
function gistOf(s){
  s = s.split('\n')[0].replace(/\$([^$]*)\$/g, (_, m)=>m.replace(/\\[a-zA-Z]+/g, '').replace(/[{}_^\s]/g, '')).replace(/[（(]\s*[)）][。.]?\s*$/, '').trim();
  return s.length > 36 ? s.slice(0, 36) + '…' : s;
}

const chOf = id => DB.chapters.find(c=>c.id===id);
function kpsOf(cid){ return DB.order.filter(id=>DB.kps[id].chapter===cid); }
function qsOfKp(id){
  const ex = (DB.kps[id]&&DB.kps[id].exam)||[];
  return Object.values(DB.qs).filter(q=>(q.kps||[]).includes(id) || ex.includes(q.id)).sort(byYearAsc);
}
/* 扩展模拟题接口（可选）：不进 DB.qs，单独放 DB.mq；公开版默认为空 */
const MSRC = {};
const MSRC_FULL = {};
const CNUM = '一二三四五六七八九十';
const msetName = (src, set) => `${MSRC[src]||src} · 卷${CNUM[set-1]||set}`;
const mockName = q => `${msetName(q.src, q.set)} 第 ${q.no} 题`;
function loadMock(){ DB.mq = {}; const old = window.SYL_OLD = window.SYL_OLD || {};
  (window.MOCK||[]).forEach(q=>{ DB.mq[q.id] = Object.assign(q, {mock:1, year:0, sk:q.src+q.set}); if(q.old) old[q.id] = q.old; }); }
const getQ = id => DB.qs[id] || (DB.mq||{})[id];
function qsOfCh(cid){ return Object.values(DB.qs).filter(q=>q.ch===cid); }
/* 本章大题：归在本章的，加上挂了本章知识点的 */
function essaysOf(cid){
  const ks = kpsOf(cid);
  return Object.values(DB.qs).filter(q=>q.kind==='综合' && (q.ch===cid || (q.kps||[]).some(k=>ks.includes(k)))).sort(byYearAsc);
}
function byYearAsc(a,b){ return a.year-b.year || a.no-b.no; }
/* 真题页统一排序：选择题在前，综合题在后；同类按年份从新到旧 */
function byKindYear(a,b){ return (a.kind==='综合')-(b.kind==='综合') || b.year-a.year || b.no-a.no; }

/* 优先级：按 2009—2025 真题出现次数 */
function prio(kp){
  const n = (kp.exam||[]).length;
  const lv = kp.prio || (n>=6?3:n>=3?2:1);
  return {lv, txt:['','低频','中频','高频'][lv], n};
}

/* ============ 数学（TeX 子集 → HTML） ============ */
const SYM = { times:'×', cdot:'·', approx:'≈', le:'≤', ge:'≥', ne:'≠', to:'→', Rightarrow:'⇒', lceil:'⌈', rceil:'⌉',
  lfloor:'⌊', rfloor:'⌋', ldots:'…', cdots:'⋯', pm:'±', div:'÷', infty:'∞', lt:'<', gt:'>', sum:'Σ', quad:' ', qquad:'  ',
  alpha:'α', beta:'β', pi:'π', mu:'μ', Delta:'Δ', lambda:'λ', rho:'ρ', tau:'τ', in:'∈', mid:'∣', leftarrow:'←', equiv:'≡', neq:'≠',
  oplus:'⊕', land:'∧', lor:'∨', neg:'¬', sigma:'σ', theta:'θ', omega:'ω', leftrightarrow:'↔', uparrow:'↑', downarrow:'↓', ast:'∗', circ:'∘', prime:'′', ll:'≪', gg:'≫', subseteq:'⊆', cup:'∪', cap:'∩', sim:'∼', gets:'←', dots:'…', vee:'∨', wedge:'∧',
  langle:'⟨', rangle:'⟩', lbrace:'{', rbrace:'}', vert:'|' };
/* 大运算符：带 _ ^ 时上下标叠放 */
const BIGOP = { sum:'Σ', prod:'Π', max:'max', min:'min' };
/* ig 系列：放大后面的一个定界符 */
const BIGD = { big:1.2, bigl:1.2, bigr:1.2, Big:1.6, Bigl:1.6, Bigr:1.6, bigg:2, biggl:2, biggr:2, Bigg:2.4, Biggl:2.4, Biggr:2.4 };
const OPS = { oplus:1, land:1, lor:1, leftrightarrow:1, ll:1, gg:1, times:1, cdot:1, approx:1, le:1, ge:1, ne:1, to:1, Rightarrow:1, pm:1, div:1, lt:1, gt:1, in:1, equiv:1, neq:1, leftarrow:1 };
function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function tex(src){
  let i = 0;
  function group(){ // 读取 {…} 或单个原子
    if(src[i]==='{'){ i++; const h = seq('}'); i++; return h; }
    return atom();
  }
  function rawGroup(){ if(src[i]!=='{') return ''; let d=0, s=''; i++; while(i<src.length){ const c=src[i++]; if(c==='{')d++; else if(c==='}'){ if(d===0)break; d--; } s+=c; } return s; }
  function atom(){
    const c = src[i];
    if(c==='\\'){
      i++; let name=''; while(i<src.length && /[a-zA-Z]/.test(src[i])) name+=src[i++];
      if(!name){ const ch=src[i++]; return ch===','?' ':ch===' '?' ':esc(ch); }
      if(name==='overline'||name==='bar'){ return `<span style="text-decoration:overline">${group()}</span>`; }
      if(name==='mathbf'||name==='boldsymbol'){ return `<b>${group()}</b>`; }
      if(name==='sqrt'){ return `√<span style="text-decoration:overline">${group()}</span>`; }
      if(name==='frac'||name==='dfrac'||name==='tfrac'){ const a=group(), b=group(); return `<span class="mfr"><span>${a}</span><span>${b}</span></span>`; }
      if(BIGOP[name]){
        let up='', lo='';
        while(src[i]==='_'||src[i]==='^'){ const c=src[i++], g=group(); if(c==='^') up=g; else lo=g; }
        const sym = BIGOP[name].length>1 ? `<span class="tx">${BIGOP[name]}</span>` : BIGOP[name];
        if(!up && !lo) return sym;
        return `<span class="bigop"><span class="bu">${up}</span><span class="bs${name==='sum'||name==='prod'?' big':''}">${sym}</span><span class="bl">${lo}</span></span>`;
      }
      if(BIGD[name]){ while(src[i]===' ') i++; return `<span class="bd" style="font-size:${BIGD[name]}em">${atom()}</span>`; }
      if(name==='text'||name==='mathrm'){ return `<span class="tx">${esc(rawGroup())}</span>`; }
      if(name==='log'||name==='bmod'||name==='mod'||name==='lg'){ return name==='bmod'||name==='mod'?'<span class="op">mod</span>':name; }
      if(name==='left'||name==='right'){ return ''; }
      if(SYM[name]) return OPS[name]?`<span class="op">${SYM[name]}</span>`:SYM[name];
      return esc(name);
    }
    i++;
    if(/[a-zA-Z]/.test(c)){ let w=c; while(i<src.length && /[a-zA-Z]/.test(src[i])) w+=src[i++]; return w.length===1?`<i>${w}</i>`:w; }
    if(c==='='||c==='+'||c==='<'||c==='>') return `<span class="op">${esc(c)}</span>`;
    if(c==='-') return '<span class="op">−</span>';
    if(c===' ') return '';
    if(c==='~') return ' ';
    return esc(c);
  }
  function seq(stop){
    let h='';
    while(i<src.length && src[i]!==stop){
      const c = src[i];
      if(c==='^'||c==='_'){ i++; const g=group(); h += c==='^'?`<sup>${g}</sup>`:`<sub>${g}</sub>`; continue; }
      if(c==='{'){ i++; h+=seq('}'); i++; continue; }
      h += atom();
    }
    return h;
  }
  return `<span class="m">${seq(undefined)}</span>`;
}
window.tex = tex;

/* ============ 行内标记 ============ */
// $数学$  **粗体**  ==关键词==  `代码`  [[kp:id|文字]]  [[q:2010-44]]
function inl(s){
  if(s==null) return '';
  const re = /\$([^$]+)\$|\*\*([^*]+)\*\*|==([^=]+)==|`([^`]+)`|\[\[(kp|q):([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  let out='', last=0, m;
  while((m=re.exec(s))){
    out += esc(s.slice(last, m.index)); last = re.lastIndex;
    if(m[1]!=null) out += tex(m[1]);
    else if(m[2]!=null) out += `<b>${inl(m[2])}</b>`;
    else if(m[3]!=null) out += `<span class="k">${inl(m[3])}</span>`;
    else if(m[4]!=null) out += `<code>${esc(m[4])}</code>`;
    else out += refLink(m[5], m[6], m[7]);
  }
  return out + esc(s.slice(last));
}
function refLink(type, id, text){
  const t = text || (type==='kp' ? (DB.kps[id]?.title || id) : id.replace(/^[A-Z]+-?[a-z]*\d*-\d+$/, x=>getQ(x)&&getQ(x).mock ? mockName(getQ(x)) : x).replace(/^(\d+)-(\d+)$/, '$1 年第 $2 题'));
  if(!(type==='kp'?DB.kps[id]:getQ(id))) return `<span class="muted" title="后续制作">${esc(t)}</span>`;
  return `<a class="pk${type==='q'?' qlink '+qMark(id):''}" href="#/${type}/${id}">${esc(t)}</a>`;
}
window.inl = inl;

/* ============ 块渲染 ============ */
function blocks(list){ return (typeof list==='string' ? [list] : list||[]).map(block).join(''); }   // 允许单个字符串（模拟题 stem）
function li(items){
  return items.map(it=>{
    if(Array.isArray(it)) return `<li>${inl(it[0])}${it[1]?`<ul>${li(it[1])}</ul>`:''}</li>`;
    return `<li>${inl(it)}</li>`;
  }).join('');
}
function block(b){
  if(typeof b==='string') return `<p>${inl(b)}</p>`;
  if(b.h2) return `<h2>${inl(b.h2)}</h2>`;
  if(b.h) return `<h3>${inl(b.h)}</h3>`;
  if(b.p) return `<p>${inl(b.p)}</p>`;
  if(b.ul) return `<ul>${li(b.ul)}</ul>`;
  if(b.ol) return `<ol>${li(b.ol)}</ol>`;
  if(b.f) return `<div class="fbox">${b.f.map(r=>`<div class="row"><span class="fm">${tex(r[0])}</span>${r[1]?`<span class="fn">${inl(r[1])}</span>`:''}</div>`).join('')}</div>`;
  if(b.note){
    const lbl = b.lbl || {warn:'易错', tip:'技巧', info:'注意'}[b.note];
    return `<div class="note ${b.note}"><span class="lbl">${esc(lbl)}</span>${b.s?inl(b.s):''}${b.ul?`<ul>${li(b.ul)}</ul>`:''}</div>`;
  }
  if(b.table){
    const t=b.table;
    return `<div class="tscroll"><table class="t">${t.head?`<tr>${t.head.map(h=>`<th>${inl(h)}</th>`).join('')}</tr>`:''}${t.rows.map(r=>`<tr>${r.map(c=>`<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  }
  if(b.pre) return `<pre>${esc(b.pre)}</pre>`;
  if(b.viz) return `<div class="viz" data-viz="${b.viz}" data-o='${esc(JSON.stringify(b.o||{})).replace(/'/g,'&#39;')}'></div>`;
  if(b.html) return b.html;
  return '';
}
/* 题库原文（转录文本）：按行分段，“a | b |”行拼成表格；只认 $公式$，其余原样转义（代码里的 ** == 不误伤） */
function rawInl(s){ return String(s).split(/(\$[^$\n]+\$)/).map(x=>/^\$[^$]+\$$/.test(x)?tex(x.slice(1,-1)):esc(x)).join(''); }
function rawHtml(s){
  const L = String(s||'').split('\n'); let h = '', i = 0;
  const isRow = t => /\|\s*$/.test(t) && t.includes('|', t.indexOf('|')+1);
  while(i < L.length){
    const t = L[i];
    if(isRow(t)){
      const rows = []; while(i < L.length && isRow(L[i])) rows.push(L[i++].replace(/\|\s*$/, '').split('|').map(c=>c.trim()));
      h += `<div class="tscroll"><table class="t">${rows.map((r,j)=>`<tr>${r.map(c=>j?`<td>${rawInl(c)}</td>`:`<th>${rawInl(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
      continue;
    }
    if(t.trim()) h += /^- /.test(t) ? `<p class="rli">• ${rawInl(t.slice(2))}</p>` : `<p>${rawInl(t)}</p>`;
    i++;
  }
  return h;
}
function mountViz(root){
  root.querySelectorAll('[data-viz]').forEach(el=>{
    if(el.dataset.mounted) return; el.dataset.mounted=1;
    const f = VIZ[el.dataset.viz];
    let o={}; try{ o = JSON.parse(el.dataset.o||'{}'); }catch(e){}
    if(f) try{ f(el, o); }catch(e){ el.textContent='图解加载失败：'+e.message; console.error(e); }
  });
}

/* ============ 学习页：一章一页，每个知识点一节 ============ */
const MARKS = [[3,'会'],[2,'模糊'],[1,'不会']];
function markSeg(id, m){
  return `<span class="mark" title="掌握程度：点一下记录，再点取消（只存本机）">${MARKS.map(([v,t])=>`<button class="r${v}${m===v?' on':''}" data-act="kpmark" data-id="${id}" data-v="${v}">${t}</button>`).join('')}</span>`;
}
function qChip(q){ return `<a class="pk chip qlink ${qMark(q.id)}" href="#/q/${q.id}" title="${esc(q.gist||'')}">${q.year}-${q.no}</a>`; }
/* 一个知识点 = 常驻的速记区（要记什么 / 怎么算 / 接着做哪题）+ 折叠区（图解、要点、易错、更多选择题）。
   大题不挂在知识点下，集中放章末；没有选择题的知识点才用大题当代表题。 */
function kpSection(id, n, inDrawer){
  const k = DB.kps[id]; if(!k) return notFound();
  const p = prio(k), m = kpMark(id), Q = qsOfKp(id);
  const ch = Q.filter(q=>q.kind==='选择'), es = Q.filter(q=>q.kind==='综合');
  const rep = DB.qs[k.rep] || ch[ch.length-1] || es[es.length-1];
  const more = ch.filter(q=>q!==rep), body = k.body||[];
  const parts = [body.some(b=>b.viz)&&'图解', body.some(b=>!b.viz)&&'要点', k.traps&&'易错', more.length&&`${more.length} 道选择题`].filter(Boolean);
  return `<section class="kps m${m}"${inDrawer?'':` id="kp-${id}"`}>
  <div class="kph"><h2>${n?`<span class="no">${n}</span>`:''}${inl(k.title)}</h2>
    <span class="tag p${p.lv}" title="2009—2025 真题出现 ${p.n} 次">${p.txt} · ${p.n} 次</span><span class="sp"></span>${markSeg(id, m)}</div>
  ${k.bridge?`<p class="bridge">${inl(k.bridge)}</p>`:''}
  ${k.prioNote?`<p class="pnote">${inl(k.prioNote)}</p>`:''}
  <div class="quick">
    ${k.quick?`<div class="lbl">速记</div><ul>${li(k.quick)}</ul>`:''}
    ${k.f?block({f:k.f}):''}
    ${k.steps?`<div class="lbl">做题步骤</div><ol class="stepl">${li(k.steps)}</ol>`:''}
    ${rep?`<div class="rep"><span class="lbl">代表题</span>${qChip(rep)}<span class="g">${esc(rep.gist||'')}</span></div>`:''}
  </div>
  ${parts.length?`<details class="more"${!inDrawer&&!tglOn('quickOnly')?' open':''}><summary><span class="c">展开：${parts.join(' · ')}</span><span class="o">收起</span></summary>${blocks(body)}
  ${k.traps?`<h3>易错</h3><div class="note warn"><ul>${li(k.traps)}</ul></div>`:''}
  ${more.length?`<div class="practice"><span class="lb">更多选择题</span>${more.map(qChip).join('')}</div>`:''}
  </details>`:''}</section>`;
}
function statText(ids){
  const c = [3,2,1].map(v=>ids.filter(id=>kpMark(id)===v).length);
  return `会 ${c[0]} · 模糊 ${c[1]} · 不会 ${c[2]} · 未标 ${ids.length-c[0]-c[1]-c[2]}`;
}
const TGL = { quickOnly:['quick-only','只看速记（其余折叠）', true], weakOnly:['weak-only','隐藏标了“会”的', false] };
const tglOn = key => store.get(key, TGL[key][2]);
function tgl(key){ return `<button class="tgl${tglOn(key)?' on':''}" data-act="tgl" data-k="${key}">${TGL[key][1]}</button>`; }
function chSelect(cid){   // 手机上左栏隐藏，用下拉切换章节
  return `<select class="chsel" onchange="location.hash='#/learn/'+this.value">${Object.keys(COURSE).map(c=>`<optgroup label="${COURSE[c]}">${DB.chapters.filter(x=>x.course===c).map(x=>`<option value="${x.id}"${x.id===cid?' selected':''}>${COURSE[c]} ${esc(x.title)}${kpsOf(x.id).length?'':'（制作中）'}</option>`).join('')}</optgroup>`).join('')}</select>`;
}
function learnView(cid){
  const ch = chOf(cid); if(!ch) return notFound();
  const ids = kpsOf(cid), es = essaysOf(cid);
  const inKp = new Set(ids.flatMap(id=>qsOfKp(id).map(q=>q.id)));
  const rest = qsOfCh(cid).filter(q=>q.kind==='选择' && !inKp.has(q.id)).sort(byYearAsc);
  const head = `<div class="crumb">${COURSE[ch.course]} · 学习</div><h1>${esc(ch.title)}</h1>${chSelect(cid)}`;
  /* 练本章：组卷页预填一份只含本章的专题卷（drill.js drChInfo） */
  const pr = drChInfo(cid), prBtn = cls => pr.n ? `<button class="${cls}" data-dr="chgo" data-ch="${cid}" title="${esc(pr.tip)}">练本章 · ${pr.n} 题 →</button>` : '';
  const end = pr.n ? `<div class="chend"><div><b>学完这一章？</b><span class="muted">组一份本章专题卷：题池有选择 ${pr.pc} 道、大题 ${pr.pe} 道，到组卷页还能改题数。</span></div>${prBtn('hbtn go')}</div>` : '';
  if(!ids.length) return `${head}<p class="muted">本章知识点还在制作。可以先做本章真题：点题号在右侧打开，答案默认收起。</p>
  ${rest.length?`<h2>选择题（${rest.length}）</h2>${rest.map(q=>qRow(q, true)).join('')}`:''}
  ${es.length?`<h2 id="essays">综合应用题（${es.length}）</h2>${es.map(q=>qRow(q, true)).join('')}`:''}${end}`;
  return `${head}
  ${ch.intro?`<ul class="intro">${li(ch.intro)}</ul>`:''}
  <div class="toc-inline">${ids.map((id,i)=>`<a href="#/learn/${cid}/${id}">${i+1}. ${inl(DB.kps[id].short||DB.kps[id].title)}</a>`).join('')}</div>
  <div class="toolbar">${tgl('quickOnly')}${tgl('weakOnly')}<span class="sp"></span><span class="muted" id="mstat">${statText(ids)}</span>${prBtn('tgl pgo')}</div>
  ${ids.map((id,i)=>kpSection(id, i+1)).join('')}
  ${es.length?`<h2 id="essays" class="endh">本章大题 <small>学完后按顺序独立做，先写卷面答案再对照</small></h2>${es.map(q=>qRow(q, true, true)).join('')}`:''}
  ${rest.length?`<h2 class="endh">本章其他选择题 <small>对应知识点还在制作</small></h2>${rest.map(q=>qRow(q, true)).join('')}`:''}${end}`;
}

/* ============ 真题页 ============ */
const DEFAULT_SRC = '题干：历年 408 统考真题（2020 年起为网络回忆版）；解析与卷面答案为本站整理的“规范作答示范”，非官方评分细则。';
const RAW_SRC = '题干与参考答案来源于历年 408 统考真题整理，以原卷为准。';
function qRow(q, pk, kps){
  const ks = kps ? (q.kps||[]).filter(k=>DB.kps[k]).map(k=>DB.kps[k].short).slice(0,3).join(' · ') : '';
  return `<a class="qrow qlink ${qMark(q.id)}${pk?' pk':''}" href="#/q/${q.id}"${q.mock?` title="${esc(mockName(q))}"`:''}><span class="y">${qTag(q)}</span><span class="s">${esc(q.gist||'')}</span>${ks?`<span class="kt">${esc(ks)}</span>`:''}${q.raw?'<span class="kt">原文</span>':''}</a>`;
}
/* 题号短标签：真题 2019-23 */
const qTag = q => !q.mock ? `${q.year}-${q.no}` : `${MSRC[q.src]||q.src}${q.set}-${q.no}`;
/* 列表顺序：选择在前；同类真题在前（新到旧），模拟题按套、题号 */
function byList(a,b){ return (a.kind==='综合')-(b.kind==='综合') || (!!a.mock)-(!!b.mock) || b.year-a.year || String(a.sk||'').localeCompare(String(b.sk||'')) || a.no-b.no; }
/* 演示折叠的标题写成具体疑问（ask），知道什么时候值得点开 */
function demoHtml(d){ return d ? `<details class="demo"><summary>${esc(d.ask||'动手看一遍')}</summary>${block({viz:d.viz, o:d.o})}</details>` : ''; }
function drawingHtml(d){
  return `${d.html||''}${d.order?`<p class="muted">画法顺序：${inl(d.order)}</p>`:''}${d.must?`<div class="note warn"><span class="lbl">不能省</span><ul>${li(d.must)}</ul></div>`:''}`;
}
function judgeHtml(q){
  return `<ul class="judge">${q.judge.map((t,i)=>`<li class="${t[0]==='✓'?'okc':'badc'}"><span class="jl">${'ABCD'[i]} ${t[0]}</span>${inl(t.slice(1).trim())}</li>`).join('')}</ul>`;
}
function qView(id, inDrawer){
  const q = getQ(id); if(!q) return notFound();
  const choice = q.kind==='选择', ch = chOf(q.ch), R = q.raw||q.rawOpt ? rawInl : inl, old = (window.SYL_OLD||{})[id];
  let h = `<div class="crumb">${q.mock?esc(MSRC[q.src]||'模拟'):'真题'} · ${ch?`${COURSE[ch.course]} ${esc(ch.title)} · `:''}${choice?'单项选择题':'综合应用题'}${q.score?` · ${q.score} 分`:''}${old?` · <span class="tag p1" title="${esc(old).replace(/"/g,'&quot;')}">考纲已删</span>`:''}</div>
  <h1>${q.mock ? esc(mockName(q)) : `${q.year} 年第 ${q.no} 题`}</h1>
  <div class="meta">${(q.kps||[]).filter(k=>DB.kps[k]).map(k=>`<span class="tag">${refLink('kp', k, DB.kps[k].short)}</span>`).join('')}</div>
  <div class="stem">${q.stem?blocks(q.stem):rawHtml(q.rawStem)}${q.options?`<ul class="opts${q.options.every(shortOpt)?' short':''}">${q.options.map((o,i)=>`<li>${'ABCD'[i]}. ${R(o)}</li>`).join('')}</ul>`:''}</div>`;
  const rawEx = q.explain ? `<div class="rawex"><div class="lbl">参考解析（转录原文，本站还没改写）</div>${rawHtml(q.explain)}</div>` : '';
  let L;
  if(choice){
    let body = `<p class="big">${esc(q.answer||'')}</p>`;
    if(q.why) body += `<p>${inl(q.why)}</p>`;
    if(q.calc) body += `<ol class="calc-steps">${li(q.calc)}</ol>`;
    if(q.wrong) body += `<div class="note warn"><span class="lbl">易错</span>${q.wrong.length===1?inl(q.wrong[0]):`<ul>${li(q.wrong)}</ul>`}</div>`;
    if(q.judge) body += `<details class="demo"><summary>逐项看 A—D</summary>${judgeHtml(q)}</details>`;
    if(q.raw) body += rawEx;
    body += demoHtml(q.demo);
    L = [['答案', '先自己做', body]];
  }else if(q.raw){
    L = [['参考答案', '转录原文，先自己写再对照', rawEx]];
  }else{
    L = [['① 卷面答案', '可以直接写在答题纸上', `<div class="paper">${blocks(q.paper)}</div>`]];
    if(q.drawing) L.push(['② 卷面画法', '该画什么、哪些标注不能省', drawingHtml(q.drawing)]);
    if(q.tips || q.demo) L.push([`${q.drawing?'③':'②'} 易错与图解`, '卡住时再看', `${q.tips?`<ul>${li(q.tips)}</ul>`:''}${demoHtml(q.demo)}`]);
  }
  h += L.map(([t, sub, body])=>`<details class="layer"><summary>${t} <small>${sub}</small></summary><div class="body">${body}</div></details>`).join('');
  h += markBar(id, inDrawer);
  h += `<div class="src">来源：${q.mock ? `${esc(MSRC_FULL[q.src]||'')}（题干、答案），解析为本站改写` : inl(q.src || (q.raw ? RAW_SRC : DEFAULT_SRC))}</div>`;
  return h;
}
/* 选项能否排多列：纯数字 / 公式 / 字母，或不超过 6 个汉字的短词；其余每项一行 */
function shortOpt(o){
  const t = String(o).replace(/\$([^$]*)\$/g, (_, m)=>m.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}_^\s]/g, '')).trim();
  const han = (t.match(/[一-鿿]/g)||[]).length;
  return han ? han<=6 && t.length<=12 : t.length<=16;
}
/* 下一题的队列：真题列表 / 搜索结果当前列出的题（按列表顺序），只存在本标签页。
   从列表点进来的题，“下一题”沿这个队列走；队列外的题（抽屉、直接打开）仍按同一章 / 同一套卷 */
let qQueue = null;
function getQueue(){ if(!qQueue){ try{ qQueue = JSON.parse(sessionStorage.getItem('r408:qq')); }catch(e){} qQueue = qQueue || {back:'#/q', ids:[]}; } return qQueue; }
function setQueue(back, ids){ qQueue = {back, ids}; try{ sessionStorage.setItem('r408:qq', JSON.stringify(qQueue)); }catch(e){} }
function markBar(id, inDrawer){
  const m = qMark(id), q = getQ(id), Q = getQueue(), i = inDrawer ? -1 : Q.ids.indexOf(id);
  let nx, pos = '';
  if(i>=0){ nx = getQ(Q.ids[i+1]); pos = `<span class="muted">当前筛选第 ${i+1} / ${Q.ids.length} 题</span>`; }
  else { const all = q.mock ? Object.values(DB.mq).filter(x=>x.sk===q.sk).sort((a,b)=>a.no-b.no) : qsOfCh(q.ch).sort(byKindYear); nx = all[all.findIndex(x=>x.id===id)+1]; }
  return `<div class="qmark"><span class="muted">这题我：</span>${[['ok','做对了'],['bad','做错了']].map(([v,t])=>`<button data-act="qmark" data-id="${id}" data-v="${v}" class="${m===v?'on':''}">${t}</button>`).join('')}
  <span class="sp"></span>${pos}${nx?`<a class="${inDrawer?'pk':''}" href="#/q/${nx.id}">下一题 ${qTag(nx)} →</a>`:i>=0?`<a href="${Q.back}">这组做完了，回列表 →</a>`:''}</div>`;
}
/* 真题列表：来源 / 题型 / 年份 → 课程 → 章 → 做题状态，都记在本机。
   来源默认只看真题；“全部”和“模拟题”把模拟卷的题也按章列出来（主要用于错题回看） */
const QSRC = [['real','真题'],['mock','模拟题'],['all','真题 + 模拟题']];
const Q_DEF = {qsrc:'real', qc:'co', qch:'all', qk:'all', qy:'all', qfilter:'all'};
const qGet = k => store.get(k, Q_DEF[k]);
function qSet(k, v){ store.set(k, v); render(); }
function qList(){
  const hasMock = Object.keys(DB.mq||{}).length > 0;
  const src = hasMock ? qGet('qsrc') : 'real', c = qGet('qc'), hc = qGet('qch'), kd = qGet('qk'), f = qGet('qfilter'), y = src==='mock' ? 'all' : qGet('qy');
  const base = src==='real' ? Object.values(DB.qs) : src==='mock' ? Object.values(DB.mq||{}) : Object.values(DB.qs).concat(Object.values(DB.mq||{}));
  const pool = base.filter(q=>(c==='all'||q.course===c) && (hc==='all'||q.ch===hc) && (kd==='all'||q.kind===kd) && (y==='all'||q.year===+y)).sort(byList);
  const nBad = pool.filter(q=>qMark(q.id)==='bad').length, nTodo = pool.filter(q=>!qMark(q.id)).length;
  const list = pool.filter(q=>f==='bad'?qMark(q.id)==='bad':f==='todo'?!qMark(q.id):true);
  const chs = DB.chapters.filter(x=>c==='all'||x.course===c), ch = chOf(hc);
  const byKd = L => ['选择','综合'].flatMap(k=>L.filter(q=>q.kind===k));   // 和页面上的分组顺序一致
  setQueue('#/q', (hc!=='all' ? byKd(list) : chs.flatMap(x=>byKd(list.filter(q=>q.ch===x.id)))).map(q=>q.id));
  const years = [...new Set(Object.values(DB.qs).map(q=>q.year))].sort((a,b)=>b-a);
  const btn = (act, v, t, on) => `<button class="${on?'on':''}" data-act="${act}" data-v="${v}">${t}</button>`;
  const group = L => ['选择','综合'].map(k=>{ const G = L.filter(q=>q.kind===k); return G.length?`<h3>${k==='选择'?'选择题':'综合应用题'}（${G.length}）</h3>${G.map(q=>qRow(q)).join('')}`:''; }).join('');
  const cond = [hasMock ? QSRC.find(x=>x[0]===src)[1] : '', c==='all'?'四门课':COURSE[c], ch?ch.title:'', kd==='all'?'':kd==='选择'?'选择题':'综合题', y==='all'?'':y+' 年', {todo:'还没做', bad:'做错的'}[f]||''].filter(Boolean);
  const dirty = Object.keys(Q_DEF).some(k=>k!=='qc' && (hasMock || k!=='qsrc') && qGet(k)!==Q_DEF[k]);
  return `<h1>真题</h1><p class="muted">先自己做，再展开对照；做完点“做对了 / 做错了”，记录只存在本机浏览器。${hasMock ? '模拟卷做错的题也能在这里按章回看。' : ''}</p>
  <div class="filters">${hasMock ? QSRC.map(([v,t])=>btn('qsrc',v,t,src===v)).join('')+'<span class="fsep"></span>' : ''}${btn('qk','all','全部题型',kd==='all')}${btn('qk','选择','选择题',kd==='选择')}${btn('qk','综合','综合题',kd==='综合')}
    ${src==='mock'?'':`<span class="fsep"></span><select class="fsel" onchange="qSet('qy',this.value)" title="年份只对真题有效"><option value="all">全部年份</option>${years.map(v=>`<option value="${v}"${String(v)===String(y)?' selected':''}>${v} 年</option>`).join('')}</select>`}</div>
  <div class="filters">${btn('qc','all','全部',c==='all')}${Object.keys(COURSE).map(k=>btn('qc',k,COURSE[k],c===k)).join('')}</div>
  ${c==='all'?'':`<div class="filters">${btn('qch','all','全部章',hc==='all')}${chs.map(x=>btn('qch',x.id,x.title.replace(/^第(\d+)章\s*/,'$1. '),hc===x.id)).join('')}</div>`}
  <div class="filters">${btn('qfilter','all',`全部 ${pool.length}`,f==='all')}${btn('qfilter','todo',`还没做 ${nTodo}`,f==='todo')}${btn('qfilter','bad',`做错的 ${nBad}`,f==='bad')}</div>
  <p class="qsum">当前：${esc(cond.join(' · '))}，共 <b>${list.length}</b> 题${list.length?'。点进去后“下一题”按这个列表往下走':''}${dirty?`<button class="lnkb" data-act="qreset">清空筛选</button>`:''}</p>
  ${hc!=='all' ? group(list) : chs.map(x=>{ const L = list.filter(q=>q.ch===x.id); return L.length?`<h2>${COURSE[x.course]} ${esc(x.title)}</h2>${group(L)}`:''; }).join('')}
  ${list.length?'':'<p class="muted">这个筛选下没有题。</p>'}`;
}

/* ============ 搜索 ============ */
function searchView(qs){
  const q = (qs||'').trim().toLowerCase(); if(!q) return '<h1>搜索</h1>';
  const hit = s => (s||'').toLowerCase().includes(q);
  const ks = Object.values(DB.kps).filter(k=>hit(k.title)||hit(JSON.stringify([k.quick,k.body,k.steps,k.traps])));
  const qhit = x=>hit(x.gist)||hit(JSON.stringify(x.stem))||hit(x.rawStem)||hit(x.id)||(x.mock&&(hit(mockName(x))||hit(qTag(x))));
  const qq = Object.values(DB.qs).filter(qhit).sort(byKindYear), mq = Object.values(DB.mq||{}).filter(qhit).sort(byList);
  setQueue(location.hash, qq.concat(mq).map(x=>x.id));
  return `<h1>搜索：${esc(qs)}</h1><h2>知识点 ${ks.length}</h2>${ks.map(k=>`<a class="qrow" href="#/kp/${k.id}"><span class="s">${inl(k.title)}</span></a>`).join('')}
  <h2>真题 ${qq.length}</h2>${qq.map(x=>qRow(x)).join('')}
  ${Object.keys(DB.mq||{}).length ? `<h2>模拟题 ${mq.length}</h2>${mq.map(x=>qRow(x)).join('')}` : ''}`;
}
/* ============ 首页总览 ============ */
/* 四本书各章的掌握标记（r408:kp:*）+ 错题（r408:q:* = bad，真题和模拟题一起算）；只读存储，不新增键 */
function homeView(){
  const last = chOf(store.get('lastCh', '')), lk = DB.kps[store.get('lastKp', '')], lkOn = last && lk && lk.chapter===last.id;
  const first = DB.chapters.find(c=>kpsOf(c.id).length) || DB.chapters[0];
  const MQ = Object.values(DB.mq||{}), bad = Object.values(DB.qs).concat(MQ).filter(q=>qMark(q.id)==='bad');
  const done = Object.values(DB.qs).filter(q=>qMark(q.id)).length, mdone = MQ.filter(q=>qMark(q.id)).length;
  const nbOf = cid => Object.values(DB.qs).concat(MQ).filter(q=>q.ch===cid && qMark(q.id)==='bad').length;
  const bar = c => { const t = c[0]+c[1]+c[2]+c[3] || 1; return `<span class="hbar">${c.map((n,i)=>n?`<i class="h${i}" style="width:${n/t*100}%"></i>`:'').join('')}</span>`; };
  const cnt = ids => { const c = [3,2,1].map(v=>ids.filter(id=>kpMark(id)===v).length); return [...c, ids.length-c[0]-c[1]-c[2]]; };
  /* 三张入口卡：继续学习（记到知识点）、继续做卷（最新一份没交的卷子）、错题回看 */
  const card = (tag, attr, lbl, t, sub, cls) => `<${tag} class="hcard${cls?' '+cls:''}" ${attr}><span class="hl">${lbl}</span><b>${t}</b><span class="hs">${sub}</span></${tag}>`;
  const up = drPapers().filter(p=>!p.done), p0 = up[0];
  const learnCard = last
    ? card('a', `href="#/learn/${last.id}${lkOn?'/'+lk.id:''}"`, '继续学习', `${COURSE[last.course]} · ${esc(last.title)}`, lkOn ? `上次看到：${kpsOf(last.id).indexOf(lk.id)+1}. ${inl(lk.short||lk.title)}` : '从本章开头看', 'pri')
    : card('a', `href="#/learn/${first.id}"`, '开始学习', `${COURSE[first.course]} · ${esc(first.title)}`, '一章一页：速记、公式、代表题', 'pri');
  const drillCard = p0
    ? card('a', `href="#/drill/${p0.id}"`, '继续做卷', esc(p0.name), `已答 ${drCount(p0)}/${p0.ids.length} · 用时 ${drFmt(p0.time)}${up.length>1?` · 还有 ${up.length-1} 份没交`:''}`)
    : card('a', 'href="#/drill"', '刷题', '组一份卷子', '按真题题位出整卷，或自选章节');
  const badCard = card('button', `data-act="badall"${bad.length?'':' disabled'}`, '错题回看', bad.length ? `${bad.length} 道` : '还没有', bad.length ? (MQ.length ? '真题和模拟题里标了“做错了”的，按章列出' : '标了“做错了”的真题，按章列出') : '做题时点“做错了”，会收在这里');
  return `<h1>总览</h1>
  <div class="hcards">${learnCard}${drillCard}${badCard}</div>
  <p class="muted hsum">已做真题 ${done} / ${Object.keys(DB.qs).length}${MQ.length ? ` · 模拟题 ${mdone} / ${MQ.length}` : ''}</p>
  <p class="muted hleg"><span class="hk h0"></span>会 <span class="hk h1"></span>模糊 <span class="hk h2"></span>不会 <span class="hk h3"></span>未标　（在学习页每个知识点右上角标记，只存本机）</p>
  ${Object.keys(COURSE).map(c=>{
    const chs = DB.chapters.filter(x=>x.course===c), all = cnt(chs.flatMap(x=>kpsOf(x.id)));
    return `<h2>${COURSE[c]} <small>${statText(chs.flatMap(x=>kpsOf(x.id)))}</small></h2><div class="tscroll"><table class="t htab">
    <tr><th>章</th><th>掌握</th><th>会</th><th>模糊</th><th>不会</th><th>未标</th><th>错题</th></tr>
    ${chs.map(x=>{ const k = cnt(kpsOf(x.id)), nb = nbOf(x.id);
      return `<tr><td><a href="#/learn/${x.id}">${esc(x.title)}</a></td><td>${bar(k)}</td>${k.map((n,i)=>`<td class="n${n&&i<3?' h'+i+'t':''}">${n||'·'}</td>`).join('')}<td class="n">${nb?`<a href="#/q" data-act="qpick" data-c="${c}" data-v="${x.id}" data-f="bad" data-s="all" class="badn">${nb}</a>`:'·'}</td></tr>`; }).join('')}
    </table></div>`; }).join('')}
  <h2>备份记录</h2>
  <p class="muted">所有标记、错题、刷题卷子和方案都只存在这台电脑的这个浏览器里。清缓存、换浏览器或换电脑前，先导出一份；导入时文件里的记录覆盖本机同名记录，本机其他记录保留。</p>
  <div class="hgo"><button class="hbtn" data-act="export">导出记录</button><button class="hbtn" data-act="import">导入记录</button>
    <span class="muted">本机现有 ${recKeys().length} 条记录</span></div>`;
}
/* ============ 备份：导出 / 导入全部 r408: 键 ============ */
function recKeys(){ const L = []; try{ for(let i=0; i<localStorage.length; i++){ const k = localStorage.key(i); if(k && k.startsWith('r408:')) L.push(k); } }catch(e){} return L; }
function exportRec(){
  const data = {}; recKeys().forEach(k=>{ data[k] = localStorage.getItem(k); });
  const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const blob = new Blob([JSON.stringify({app:'408复习', ver:1, at:d.toISOString(), data}, null, 1)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `408复习记录-${day}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href), 1000);
}
function importRec(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = ()=>{ const f = inp.files[0]; if(!f) return;
    f.text().then(t=>{
      let o; try{ o = JSON.parse(t); }catch(e){ alert('这个文件不是本站导出的记录（JSON 读不出来）。'); return; }
      const data = o && o.app==='408复习' && o.data;
      const keys = data ? Object.keys(data).filter(k=>k.startsWith('r408:') && typeof data[k]==='string') : [];
      if(!keys.length){ alert('这个文件里没有本站的记录。'); return; }
      if(!confirm(`文件导出于 ${String(o.at||'').slice(0,10)}，共 ${keys.length} 条记录。导入后，文件里有的记录会覆盖本机同名记录，本机其他记录保留。继续？`)) return;
      let bad = 0; keys.forEach(k=>{ try{ localStorage.setItem(k, data[k]); }catch(e){ bad++; } });
      if(bad){ saveFail(); alert(`有 ${bad} 条没写进去（浏览器存储满了）。`); } else alert(`已导入 ${keys.length} 条记录。`);
      document.documentElement.dataset.theme = store.get('theme', document.documentElement.dataset.theme);
      render();
    });
  };
  inp.click();
}
function notFound(){ return '<h1>没有找到</h1><p class="muted">这部分还没制作。</p>'; }

/* ============ 左栏 ============ */
/* 学习页左栏：四门课；当前课程展开到章，当前章展开到知识点 */
function navLearn(cid){
  const cur = chOf(cid) || DB.chapters[0];
  return Object.keys(COURSE).map(c=>{
    const chs = DB.chapters.filter(x=>x.course===c);
    if(c!==cur.course) return `<h4><a href="#/learn/${chs[0].id}">${COURSE[c]} ▸</a></h4>`;
    return `<h4>${COURSE[c]}</h4>` + chs.map(ch=>{
      const ids = kpsOf(ch.id);
      let h = `<a href="#/learn/${ch.id}" class="chl${ch.id===cid?' cur':''}${ids.length?'':' wip'}"><span class="t">${esc(ch.title)}</span><span class="n" title="真题数">${qsOfCh(ch.id).length}</span></a>`;
      if(ch.id!==cid) return h;
      ids.forEach((id,i)=>{ const k=DB.kps[id], p=prio(k);
        h += `<a href="#/learn/${ch.id}/${id}" data-kp="${id}" class="m${kpMark(id)}"><span class="no">${i+1}</span><span class="t">${inl(k.short||k.title)}</span><span class="pr p${p.lv}">${p.txt[0]}</span></a>`; });
      const es = essaysOf(ch.id);
      if(ids.length && es.length) h += `<a href="#/learn/${ch.id}/essays" class="sub">本章大题（${es.length} 道）</a>`;
      return h;
    }).join('');
  }).join('');
}
/* 真题页左栏：从列表 / 搜索点进来的题，列出当前筛选的整组题；否则列出同一章的题；列表页列出各章题数 */
function navQ(cur){
  const q = DB.qs[cur], Q = getQueue();
  if(cur && Q.ids.includes(cur)){
    const back = Q.back.startsWith('#/search') ? '← 回搜索结果' : '← 回列表';
    return `<a href="${esc(Q.back)}">${back}</a><h4>当前筛选 · ${Q.ids.length} 题</h4>` + Q.ids.map(id=>{ const x = getQ(id);
      return x?`<a href="#/q/${id}" class="qlink ${qMark(id)}${cur===id?' on':''}" title="${esc(x.gist||'')}">${x.mock?esc(mockName(x)):`${x.year} 年第 ${x.no} 题`}</a>`:''; }).join('');
  }
  if(!q && getQ(cur)) return '<a href="#/q">← 真题列表</a><a href="#/drill">刷题组卷</a>';
  if(q){
    const all = qsOfCh(q.ch).sort(byKindYear), ch = chOf(q.ch);
    return `<a href="#/q">← 真题列表</a><h4>${ch?COURSE[ch.course]+' '+esc(ch.title):''}</h4>` + ['选择','综合'].map(kd=>{ const L = all.filter(x=>x.kind===kd);
      return L.length?`<h4>${kd==='选择'?'选择题':'综合应用题'}</h4>`+L.map(x=>`<a href="#/q/${x.id}" class="qlink ${qMark(x.id)}${cur===x.id?' on':''}">${x.year} 年第 ${x.no} 题</a>`).join(''):''; }).join('');
  }
  const qc = store.get('qc','co'), qch = store.get('qch','all');
  return Object.keys(COURSE).map(c=>`<h4>${COURSE[c]}</h4>` + DB.chapters.filter(x=>x.course===c).map(x=>
    `<a href="#/q" data-act="qpick" data-c="${c}" data-v="${x.id}" class="chl${qc===c&&qch===x.id?' cur':''}"><span class="t">${esc(x.title)}</span><span class="n">${qsOfCh(x.id).length}</span></a>`).join('')).join('');
}

/* ============ 路由 ============ */
const $ = s=>document.querySelector(s);
let curKey = '', prevHash = '', navKind = null;
const listY = {};
function parse(h){
  const [path, query] = (h||'').replace(/^#/,'').split('?');
  return {seg: path.split('/').filter(Boolean), query: new URLSearchParams(query||'')};
}
function render(){
  const {seg, query} = parse(location.hash);
  const [a, b, c] = seg;
  const first = store.get('lastCh', '') || (DB.chapters.find(c=>kpsOf(c.id).length)||DB.chapters[0]||{}).id || '';
  if(a==='learn' && !b){ location.replace('#/learn/'+first); return; }
  if(a==='kp' && DB.kps[b]){ location.replace(`#/learn/${DB.kps[b].chapter}/${b}`); return; }
  drLeave();   // 离开做卷页：停计时并保存
  /* 列表页（真题列表 / 搜索）的滚动位置：离开时记下，从题目页回来时恢复 */
  const hash = location.hash || '#/', isList = h => /^#\/(q|search)(\?|$)/.test(h);
  if(prevHash!==hash && isList(prevHash)) listY[prevHash] = scrollY;
  const same = prevHash===hash, y0 = scrollY;   // 同一页重画（点筛选、导入记录）：不播入场动画，停在原处
  const backY = same ? y0 : isList(hash) && /^#\/q\/./.test(prevHash) ? listY[hash]||0 : 0;
  prevHash = hash;
  let mode = '', html, nav, key = seg.join('/');
  if(!a){ mode = 'home'; html = homeView(); nav = navLearn(first); }
  else if(a==='learn'){
    const cid = b || first; mode = 'learn'; key = 'learn/'+cid;
    if(curKey===key){ goTo(c, true); return; }          // 同一章内跳转：只滚动，不重绘（保留图解状态）
    html = learnView(cid); nav = navLearn(cid); if(chOf(cid)) store.set('lastCh', cid);
  }
  else if(a==='q'){ mode = 'q'; html = b ? qView(b) : qList(); nav = navQ(b); }
  else if(a==='drill'){ mode = 'drill'; html = b ? drPaper(b) : drHome(); nav = b ? drNav(b) : drHomeNav(); }
  else if(a==='search'){ html = searchView(query.get('s')); nav = navLearn(first); }
  else { html = notFound(); nav = navLearn(first); }
  curKey = key;
  document.querySelectorAll('.modes a').forEach(x=>x.classList.toggle('on', x.dataset.mode===mode));
  $('#nav').innerHTML = nav;
  const nk = ['learn','home',''].includes(mode) ? 'learn' : mode + (b ? 1 : 0);   // 左栏换了一种（学习目录 / 题目列表 / 答题卡…）才淡入
  if(nk!==navKind){ if(navKind!==null) replay($('#nav'), 'navin'); navKind = nk; }
  const cls = (mode==='learn' ? Object.keys(TGL).filter(tglOn).map(k=>' '+TGL[k][0]).join('') : '') + (same ? ' still' : '');
  $('#main').innerHTML = `<div class="inner${cls}">${html}</div>`;
  if(query.get('all')) $('#main').querySelectorAll('details').forEach(d=>d.open=true);  // ?all=1：全部展开
  mountViz($('#main'));
  if(mode==='drill' && b) drMount(b);
  if(mode==='learn' && c) goTo(c); else window.scrollTo(0, backY);
  const on = $('#nav a.on'), nv = $('#nav'); if(on && mode==='q') nv.scrollTop = on.offsetTop - nv.clientHeight/2;   // 左栏长列表：当前题滚到中间
  spy();
  const t = $('#main h1'); document.title = (t?t.textContent+' · ':'') + '408 复习';
}
function goTo(c, smooth){
  const t = c==='essays' ? $('#essays') : c ? $('#kp-'+c) : null;
  const behavior = smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto';
  if(t){ t.scrollIntoView({behavior}); replay(t, 'flash'); } else window.scrollTo({top:0, behavior});
}
/* 重新触发一次 CSS 动画 */
function replay(el, cls){ el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
/* 滚动时高亮左栏当前知识点 */
let lastKp = '';
function spy(){
  if(!curKey.startsWith('learn/')) return;
  let cur = null;
  for(const s of document.querySelectorAll('#main .kps')){
    if(!s.offsetParent) continue;
    if(s.getBoundingClientRect().top < 150) cur = s.id.slice(3); else break;
  }
  document.querySelectorAll('#nav a[data-kp]').forEach(a=>a.classList.toggle('on', a.dataset.kp===cur));
  if(cur && cur!==lastKp){ lastKp = cur; store.set('lastKp', cur); }   // 首页“继续学习”跳回这个知识点
}
let spyRaf = 0;
addEventListener('scroll', ()=>{ if(!spyRaf) spyRaf = requestAnimationFrame(()=>{ spyRaf = 0; spy(); }); }, {passive:true});

/* ============ 标记 ============ */
function setKpMark(id, v){
  store.set('kp:'+id, v);
  document.querySelectorAll(`[data-act=kpmark][data-id="${id}"]`).forEach(b=>b.classList.toggle('on', +b.dataset.v===v));
  document.querySelectorAll(`#kp-${id}, #nav a[data-kp="${id}"]`).forEach(x=>{ x.classList.remove('m0','m1','m2','m3'); x.classList.add('m'+v); });
  const st = $('#mstat'); if(st) st.textContent = statText(kpsOf(curKey.slice(6)));
  spy();
}
function setQMark(id, v){
  store.set('q:'+id, v);
  document.querySelectorAll(`[data-act=qmark][data-id="${id}"]`).forEach(b=>b.classList.toggle('on', b.dataset.v===v));
  document.querySelectorAll(`a.qlink[href="#/q/${id}"]`).forEach(a=>{ a.classList.remove('ok','bad'); if(v) a.classList.add(v); });
}

/* ============ 抽屉 ============ */
/* 抽屉里点链接会替换内容；之前的内容压栈（位置、滚动、展开状态），“← 返回”恢复。关闭时清空 */
const dStack = []; let dCur = '', dRet = null;   // dRet：打开抽屉前的焦点，关闭时还回去
function drawerName(href){
  const [a, b] = parse(href).seg;
  if(a==='kp' && DB.kps[b]) return DB.kps[b].short || DB.kps[b].title.replace(/\$[^$]*\$/g, '');
  return a==='q' ? b : '上一页';
}
function openDrawer(href, back){
  const d = $('#drawer'), body = $('#dbody');
  if(!d.classList.contains('open')) dStack.length = 0;
  else if(!back && dCur && dCur!==href) dStack.push({href:dCur, top:body.scrollTop, open:[...body.querySelectorAll('details')].map(x=>x.open)});
  const {seg} = parse(href); const [a,b] = seg;
  const swap = d.classList.contains('open');
  if(!swap) dRet = document.activeElement;
  body.innerHTML =a==='kp' ? kpSection(b, 0, true) : a==='q' ? qView(b, true) : notFound();
  body.classList.add('noanim');   // 恢复展开状态时不播放展开动画，否则滚动位置算不准
  if(back) body.querySelectorAll('details').forEach((x,i)=>{ if(i<back.open.length) x.open = back.open[i]; });
  dCur = href;
  $('#dopen').href = href;
  const bk = $('#dback'), top = dStack[dStack.length-1];
  bk.hidden = !top; if(top) bk.textContent = '← 返回 ' + drawerName(top.href);
  d.classList.add('open'); d.inert = false;
  mountViz(body);
  body.focus({preventScroll:true});   // 键盘焦点进抽屉：方向键 / 空格直接滚动抽屉
  body.scrollTop = back ? back.top : 0;
  requestAnimationFrame(()=>body.classList.remove('noanim'));
  body.classList.remove('in-fwd', 'in-back');
  if(swap) replay(body, back ? 'in-back' : 'in-fwd');
}
function drawerBack(){ const t = dStack.pop(); if(t) openDrawer(t.href, t); }
/* 关上的抽屉设 inert：不在 Tab 顺序里；焦点原来在抽屉里就还给打开它的链接 */
function closeDrawer(){
  const d = $('#drawer'), had = d.contains(document.activeElement);
  d.classList.remove('open'); d.inert = true; dStack.length = 0; dCur = '';
  if(had && dRet && dRet.isConnected) dRet.focus({preventScroll:true});
  dRet = null;
}
/* 抽屉宽度：拖左边缘调整，双击恢复默认；记在本机 */
function setDrawerW(w){
  const d = $('#drawer');
  if(!w){ d.style.width=''; store.set('drawerW', 0); return; }
  w = Math.max(320, Math.min(w, innerWidth - 40));
  d.style.width = w + 'px'; store.set('drawerW', w);
}
function initDrawerResize(){
  const g = $('#dgrip'), d = $('#drawer');
  const saved = store.get('drawerW', 0); if(saved) setDrawerW(saved);
  g.addEventListener('pointerdown', e=>{
    e.preventDefault(); g.setPointerCapture(e.pointerId);
    d.classList.add('resizing'); document.body.style.userSelect='none';
    const move = ev=>setDrawerW(innerWidth - ev.clientX);
    const up = ()=>{ g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); d.classList.remove('resizing'); document.body.style.userSelect=''; };
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', up);
  });
  g.addEventListener('dblclick', ()=>setDrawerW(0));
}

document.addEventListener('click', e=>{
  const a = e.target.closest('a.pk');
  if(a && !e.ctrlKey && !e.metaKey){ e.preventDefault(); openDrawer(a.getAttribute('href')); return; }
  if(e.target.closest('#dopen')){ closeDrawer(); return; }
  const na = e.target.closest('#nav a:not([data-act]), .toc-inline a');
  if(na && na.getAttribute('href')===location.hash){ e.preventDefault(); goTo(parse(location.hash).seg[2]); return; }
  const btn = e.target.closest('[data-act]');
  if(!btn){ if(isBlankClick(e)) closeDrawer(); return; }
  const act = btn.dataset.act, id = btn.dataset.id;
  if(act==='kpmark'){ const v = +btn.dataset.v; setKpMark(id, kpMark(id)===v?0:v); }
  if(act==='qmark'){ const v = btn.dataset.v; setQMark(id, qMark(id)===v?'':v); }
  if(act==='tgl'){ const k = btn.dataset.k, v = !tglOn(k); store.set(k, v); btn.classList.toggle('on', v); const inner = $('#main .inner'); if(inner) inner.classList.toggle(TGL[k][0], v); if(k==='quickOnly') document.querySelectorAll('#main details.more').forEach(d=>d.open=!v); spy(); }
  if(act==='qfilter' || act==='qch' || act==='qk' || act==='qsrc') qSet(act, btn.dataset.v);
  if(act==='qc'){ store.set('qch', 'all'); qSet('qc', btn.dataset.v); }
  if(act==='qreset'){ Object.keys(Q_DEF).forEach(k=>{ if(k!=='qc') store.set(k, Q_DEF[k]); }); render(); }
  if(act==='badall'){ ['qk','qy'].forEach(k=>store.set(k, 'all')); store.set('qsrc', 'all'); store.set('qc', 'all'); store.set('qch', 'all'); store.set('qfilter', 'bad'); location.hash = '#/q'; }
  if(act==='qpick'){ e.preventDefault(); store.set('qc', btn.dataset.c); store.set('qch', btn.dataset.v); if(btn.dataset.f) store.set('qfilter', btn.dataset.f); if(btn.dataset.s){ store.set('qsrc', btn.dataset.s); store.set('qk', 'all'); store.set('qy', 'all'); } if(location.hash==='#/q') render(); else location.hash = '#/q'; }
  if(act==='export') exportRec();
  if(act==='import') importRec();
  if(act==='close') closeDrawer();
  if(act==='dback') drawerBack();
  if(act==='theme'){ const d = document.documentElement, n = d.dataset.theme==='dark'?'light':'dark';
    d.classList.add('theming'); d.dataset.theme = n; store.set('theme', n); clearTimeout(d._tt); d._tt = setTimeout(()=>d.classList.remove('theming'), 400); }   // 换色时颜色渐变
});
/* 抽屉开着时：主区右键 / 点主区空白处 = 关闭抽屉（抽屉没开时右键照常） */
function drawerOpen(){ return $('#drawer').classList.contains('open'); }
function isBlankClick(e){
  if(!drawerOpen() || !e.target.closest('#main')) return false;
  if(e.target.closest('a,button,input,select,textarea,label,summary,details,.viz,.mark,svg')) return false;
  const sel = getSelection(); return !(sel && String(sel).length);
}
document.addEventListener('contextmenu', e=>{
  if(drawerOpen() && !e.target.closest('#drawer')){ e.preventDefault(); closeDrawer(); }
});
document.addEventListener('keydown', e=>{
  if(e.target.matches('input,select,textarea')) { if(e.key==='Enter' && e.target.id==='search') location.hash = '#/search?s='+encodeURIComponent(e.target.value); return; }
  if(e.key==='Escape') closeDrawer();
  if(e.key==='/'){ e.preventDefault(); $('#search').focus(); }
});
window.addEventListener('hashchange', ()=>{ closeDrawer(); render(); });
window.addEventListener('DOMContentLoaded', ()=>{
  mergeBank(); loadMock();
  initDrawerResize();
  const t = store.get('theme', null) || (matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  document.documentElement.dataset.theme = t;
  render();
});

/* ============ 图解小工具（供 viz 使用） ============ */
window.U = {
  log2: n => Math.log2(n),
  isPow2: n => n>0 && (n & (n-1))===0,
  fmtBytes(b){ if(b>=1<<30&&b%(1<<30)===0) return b/(1<<30)+'GB'; if(b>=1<<20&&b%(1<<20)===0) return b/(1<<20)+'MB'; if(b>=1024&&b%1024===0) return b/1024+'KB'; return b+'B'; },
  fmtBits(b){ if(b%(1024*1024)===0) return b/1048576+'M 位'; if(b%1024===0) return b/1024+'K 位'; return b+' 位'; },
  hex(n, w){ return (n>>>0).toString(16).toUpperCase().padStart(w||8,'0'); },
  esc, tex, inl,
  seg(name, items, cur){ return `<span class="seg" data-seg="${name}">${items.map(([v,t])=>`<button data-v="${v}" class="${String(v)===String(cur)?'on':''}">${t}</button>`).join('')}</span>`; },
  /* 参数输入默认收起，重绘时保持展开状态；lite = 题目里的演示，不显示参数 */
  params(el, o, inner){ return o.lite ? '' : `<details class="params"${el._pOpen?' open':''}><summary>改参数</summary><div class="ctl">${inner}</div></details>`; },
  keepParams(el){ el.addEventListener('toggle', e=>{ if(e.target.classList && e.target.classList.contains('params')) el._pOpen = e.target.open; }, true); },
  palette: ['--c0','--c1','--c2','--c3','--c4','--c5','--c6','--c7'].map(v=>`var(${v})`)
};
