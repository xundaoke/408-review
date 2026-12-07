/* 408 复习 · 刷题组卷：#/drill 组卷页、#/drill/<id> 做卷页。全局名一律 dr / DR_ 前缀，避免和 core.js 冲突 */
'use strict';
const DR_ORDER = ['ds','co','os','cn'];                       // 卷面顺序
const DR_SLOT = { ds:[11,2], co:[11,2], os:[10,2], cn:[8,1] };   // 每本书的题位数：选择 / 大题（题号 1—40、41—47 按这个顺序分）
const DR_ST = { p:null, o:null, paused:false, timer:0 };       // 当前做的卷子、题序、计时状态
const drYears = () => DR_ST.ys || (DR_ST.ys = [...new Set(Object.values(DB.qs).map(q=>q.year))].sort((a,b)=>a-b));
const drOldMap = () => window.SYL_OLD || {};
const drQ = s => esc(s).replace(/"/g, '&quot;');
const drDefault = () => ({ mode:'paper', books:[...DR_ORDER], chs:[], years:[...drYears()], essayYears:[...drEssayHistory().keys()], nC:20, nE:2, weight:'high', recent:true, status:'all', old:false, pname:'', src:['real'], orig:0 });
function drCfg(){
  const draft=store.get('drill:draft', {});
  // 新建卷沿用上次的范围。命名方案和历史卷则走 drFull，保留原抽法。
  return drFull({essayYears:[...drEssayHistory().keys()],...draft,recent:draft.recent ?? true});
}
const drPapers = () => store.get('drill:papers', []);
const drAns = q => ((q.answer||'').match(/[A-D]/)||[])[0];
const drSrc = q => (window.BANK && BANK[q.id] && BANK[q.id].s) || '';
const drAlgo = q => q.mock ? !!q.algo : /设计.{0,10}算法|算法.{0,6}设计|描述算法/.test(drSrc(q));
const drPV = q => q.mock ? !!q.pv : /信号量|P、V|PV|wait\(|signal\(|互斥/.test(drSrc(q));
const drLv = q => Math.max(1, ...(q.kps||[]).map(k=>DB.kps[k] ? prio(DB.kps[k]).lv : 0));
const drChNo = c => (c.title.match(/^第(\d+)章/)||[])[1];
/* 排序：课程卷面顺序 → 章 → 年份 → 题号 */
const drCmp = (a, b) => DR_ORDER.indexOf(a.course)-DR_ORDER.indexOf(b.course) || DB.chapters.findIndex(c=>c.id===a.ch)-DB.chapters.findIndex(c=>c.id===b.ch) || a.year-b.year || (a.set||0)-(b.set||0) || a.no-b.no;
/* 来源：real 真题 + 可选扩展模拟题（MSRC 注册） */
const drMsrcAll = () => [...new Set(Object.values(DB.mq||{}).map(q=>q.src))];
const drSrcs = cfg => { const ms = drMsrcAll(), s = (cfg.src && cfg.src.length ? cfg.src : ['real']).flatMap(x=>x==='mock'?ms:x==='real'||ms.includes(x)?[x]:[]); return s.length ? [...new Set(s)] : ['real']; };
const drMsrc = cfg => drSrcs(cfg).filter(s=>s!=='real');
const drHas = s => Object.values(DB.mq||{}).some(q=>q.src===s);
const drReal = cfg => drSrcs(cfg).includes('real'), drMock = cfg => drMsrc(cfg).length>0;
/* 可整套做的模拟卷：四本书都有题（单科月考只当题源） */
const drMsets = cfg => { const all = drMsrcAll(), Q = Object.values(DB.mq||{}).filter(q=>drMsrc(cfg).includes(q.src)), full = sk => new Set(Q.filter(q=>q.sk===sk).map(q=>q.course)).size===DR_ORDER.length;
  return [...new Set(Q.sort((a,b)=>all.indexOf(a.src)-all.indexOf(b.src) || (a.set>b.set)-(a.set<b.set)).map(q=>q.sk))].filter(full); };
const drMsetName = sk => { const q = Object.values(DB.mq||{}).find(x=>x.sk===sk); return q ? msetName(q.src, q.set) : sk; };
const drMnames = cfg => drMsrc(cfg).map(s=>MSRC[s]||s).join('+');
/* 原卷模式（mode 'orig'）：orig = 年份（数字）或模拟卷套号（如 'wd3'），按原题号出整套 */
const drOrig = cfg => cfg.mode==='orig' ? cfg.orig || 0 : 0;
const drOne = cfg => typeof drOrig(cfg)==='number' ? drOrig(cfg) : 0;
const drMset = cfg => typeof drOrig(cfg)==='string' ? drOrig(cfg) : 0;
/* 旧方案 / 旧卷子：整卷里只选一年真题、或只选模拟并点了某一套，当时就是出原卷 → 转成原卷模式 */
function drNorm(c, old){
  if(old && c.mode==='paper'){
    const y = drReal(c) && !drMock(c) && c.years.length===1 ? c.years[0] : 0, ms = !y && drOnly(c) && c.mset && drMsets(c).includes(c.mset) ? c.mset : 0;
    if(y || ms){ c.mode = 'orig'; c.orig = y || ms; }
  }
  delete c.mset; return c;
}
/* 只转没有 orig 字段的旧数据；新数据里整卷只选一年就是只从那年抽，不是原卷 */
const drFull = c => {
  const saved=!!c && Object.keys(c).length>0;
  return drNorm(Object.assign(drDefault(), saved ? {recent:false,essayYears:null} : {}, JSON.parse(JSON.stringify(c || {}))), saved && !('orig' in c));
};
const drSkSrc = sk => (Object.values(DB.mq||{}).find(q=>q.sk===sk)||{}).src;
const drOnly = cfg => drMock(cfg) && !drReal(cfg);

/* ============ 抽题 ============ */
function drBase(cfg){   // 来源 / 年份（只管真题）/ 考纲过滤后的题
  const ys = new Set(cfg.years), old = drOldMap();
  return [...(drReal(cfg) ? Object.values(DB.qs).filter(q=>ys.has(q.year)) : []), ...Object.values(DB.mq||{}).filter(q=>drMsrc(cfg).includes(q.src))].filter(q=>cfg.old || !old[q.id]);
}
function drPool(cfg){
  let L = drBase(cfg);
  if(cfg.mode==='paper') L = L.filter(q=>cfg.books.includes(q.course));
  else L = L.filter(q=>cfg.chs.includes(q.ch));
  if(!drIsRecent(cfg) && cfg.weight==='only') L = L.filter(q=>drLv(q)===3);
  if(cfg.status==='todo') L = L.filter(q=>!qMark(q.id));
  return L;
}
/* 题位：按 DR_SLOT 把 1—40、41—47 分给各书，统计历年真题在每个题位考的章（ch）、主知识点（kp）、
   以及算法 / PV 题数（sp）；chx = 不算算法 / PV 题的章分布。pos = 章、知识点在选择题里的平均题号，专题卷排序用 */
const drSp = k => k==='ds' ? drAlgo : k==='os' ? drPV : null;
function drPos(){
  if(DR_ST.pos) return DR_ST.pos;
  const S = [], add = (o, k) => { if(k) o[k] = (o[k]||0)+1; }, pos = {}, pn = {};
  ['选择','综合'].forEach((kind, j)=>DR_ORDER.forEach(k=>{ for(let i=0; i<DR_SLOT[k][j]; i++) S.push({no:S.length+1, course:k, kind, n:0, ch:{}, chx:{}, kp:{}, sp:0}); }));
  Object.values(DB.qs).forEach(q=>{
    const s = S[q.no-1], k = (q.kps||[])[0];
    if(q.kind==='选择') [q.ch, k].forEach(x=>{ if(x){ pos[x] = (pos[x]||0)+q.no; pn[x] = (pn[x]||0)+1; } });
    if(!s || s.course!==q.course || s.kind!==q.kind) return;   // 早年个别卷题号错位，不算
    const sp = drSp(q.course), isSp = !!(sp && q.kind==='综合' && sp(q));
    s.n++; add(s.ch, q.ch); add(s.kp, k); if(isSp) s.sp++; else add(s.chx, q.ch);
  });
  Object.keys(pos).forEach(x=>pos[x] /= pn[x]);
  return DR_ST.pos = {S, pos};
}
/* 加权随机抽一个；全为 0 返回 undefined */
function drW(L, wf){
  let t = 0; const c = L.map(x=>t += Math.max(0, wf(x)));
  if(!(t>0)) return; const r = Math.random()*t;
  return L[c.findIndex(x=>x>r)];
}
/* 题的权重：按重要性 = 高频 4 / 中频 2 / 低频 1，这个题位真题考过的知识点再 ×2；随机 = 都一样；错题优先时错题 ×30 */
const drImp = (q, cfg, s) => (cfg.status==='bad' && qMark(q.id)==='bad' ? 30 : 1) * (cfg.weight==='even' ? 1 : [0,1,2,4][drLv(q)] * (s && s.kp[(q.kps||[])[0]] ? 2 : 1));
/* 从 L 抽一道没用过的题，尽量不重复主知识点 */
function drOneQ(L, U, cfg, s){
  const a = L.filter(q=>!U.ids.has(q.id)), b = a.filter(q=>!U.kps.has((q.kps||[])[0]));
  const q = drW(b.length ? b : a, q=>drImp(q, cfg, s));
  if(q){ U.ids.add(q.id); if(q.kps && q.kps[0]) U.kps.add(q.kps[0]); }
  return q;
}
/* 整卷：每个题位先按真题的章分布抽一章（每章题数超过历年期望就压低权重），再在这章里抽题；
   这章抽不到就换章，整本书都没题就空着。数据结构、操作系统大题先在算法 / PV 最多的题位放一道算法 / PV 题 */
function drSlots(P, cfg){
  const {S} = drPos(), U = {ids:new Set(), kps:new Set()}, out = [];
  DR_ORDER.filter(k=>cfg.books.includes(k)).forEach(k=>['选择','综合'].forEach(kind=>{
    const SS = S.filter(s=>s.course===k && s.kind===kind), L = P.filter(q=>q.course===k && q.kind===kind), sp = kind==='综合' && drSp(k), exp = {}, cnt = {}, got = {};
    SS.forEach(s=>Object.entries(s.ch).forEach(([c,v])=>exp[c] = (exp[c]||0) + v/s.n));
    if(sp && SS.length>1){
      const s = SS.reduce((a,b)=>b.sp>a.sp ? b : a), q = drOneQ(L.filter(sp), U, cfg, s);
      if(q){ got[s.no] = q; cnt[q.ch] = 1; }
    }
    SS.forEach(s=>{
      if(got[s.no]) return;
      const prof = sp ? s.chx : s.ch, M = sp ? L.filter(q=>!sp(q)) : L;
      let chs = [...new Set(M.map(q=>q.ch))], q;
      while(!q && chs.length){
        const c = drW(chs, c=>((prof[c]||0) + 0.1) * ((cnt[c]||0) >= Math.ceil(exp[c]||0) + (kind==='选择' ? 1 : 0) ? 0.05 : 1));
        q = drOneQ(M.filter(x=>x.ch===c), U, cfg, s);
        if(!q) chs = chs.filter(x=>x!==c);
      }
      if(!q) q = drOneQ(L, U, cfg, s);
      if(q){ got[s.no] = q; cnt[q.ch] = (cnt[q.ch]||0)+1; }
    });
    SS.forEach(s=>{ if(got[s.no]) out.push(got[s.no]); });
  }));
  return [...out.filter(q=>q.kind==='选择'), ...out.filter(q=>q.kind!=='选择')];
}
/* 按比例分 n 个名额：题够时每项至少 1 个，其余按权重用 Sainte-Laguë 分；不超过每项的 cap */
function drAlloc(n, items){
  const L = items.filter(x=>x.cap>0), out = {};
  L.forEach(x=>out[x.key] = 0);
  let left = Math.min(n, L.reduce((a,x)=>a+x.cap, 0));
  if(left>=L.length){ L.forEach(x=>out[x.key] = 1); left -= L.length; }
  for(; left>0; left--){
    const x = L.filter(x=>out[x.key]<x.cap).map(x=>({x, v:x.w/(2*out[x.key]+1) + Math.random()*1e-6})).sort((a,b)=>b.v-a.v)[0];
    if(!x) break; out[x.x.key]++;
  }
  return out;
}
/* 专题卷：题数先按卷面比例（选择 11:11:10:8、大题 2:2:2:1）分给各书，再按各章在真题里的题量分给选中的章；
   章内按重要性抽，最后按真题题位顺序排（书 → 章的平均题号 → 知识点的平均题号） */
function drTopic(P, cfg){
  const {pos} = drPos(), U = {ids:new Set(), kps:new Set()}, real = {}, out = [];
  Object.values(DB.qs).forEach(q=>{ const k = q.kind+q.ch; real[k] = (real[k]||0)+1; });
  ['选择','综合'].forEach((kind, j)=>{
    const L = P.filter(q=>q.kind===kind);
    const bk = drAlloc(j ? cfg.nE : cfg.nC, DR_ORDER.map(k=>({key:k, w:DR_SLOT[k][j], cap:L.filter(q=>q.course===k).length})));
    Object.entries(bk).forEach(([k, n])=>{
      const chs = [...new Set(L.filter(q=>q.course===k).map(q=>q.ch))];
      const per = drAlloc(n, chs.map(c=>({key:c, w:(real[kind+c]||0) + (j ? 0.3 : 0.5), cap:L.filter(q=>q.ch===c).length})));
      Object.entries(per).forEach(([c, m])=>{ const M = L.filter(q=>q.ch===c); for(let i=0; i<m; i++){ const q = drOneQ(M, U, cfg); if(q) out.push(q); } });
    });
  });
  const ps = x => pos[x]==null ? 99 : pos[x];
  return out.sort((a,b)=>(a.kind==='综合')-(b.kind==='综合') || DR_ORDER.indexOf(a.course)-DR_ORDER.indexOf(b.course) || ps(a.ch)-ps(b.ch) || ps((a.kps||[])[0])-ps((b.kps||[])[0]) || drCmp(a,b));
}
function drPick(cfg){
  if(drIsRecent(cfg)) return drRecentDraw(cfg).ids || [];
  const y = drOne(cfg), ms = drMset(cfg);
  if(cfg.mode==='orig') return !(y || ms) ? [] : Object.values(y ? DB.qs : DB.mq||{}).filter(q=>(y ? q.year===y : q.sk===ms) && cfg.books.includes(q.course)).sort((a,b)=>(a.kind==='综合')-(b.kind==='综合') || a.no-b.no || drCmp(a,b)).map(q=>q.id);
  const P = drPool(cfg);
  return (cfg.mode==='paper' ? drSlots(P, cfg) : drTopic(P, cfg)).map(q=>q.id);
}
/* 当前条件实际能出多少 */
function drAvail(cfg){
  const P = drPool(cfg), pc = P.filter(q=>q.kind==='选择').length, pe = P.length - pc;
  if(cfg.mode==='topic') return {c:Math.min(cfg.nC, pc), e:Math.min(cfg.nE, pe), pc, pe};
  let c = 0, e = 0;
  DR_ORDER.filter(k=>cfg.books.includes(k)).forEach(k=>{ const L = P.filter(q=>q.course===k), n = L.filter(q=>q.kind==='选择').length;
    c += Math.min(DR_SLOT[k][0], n); e += Math.min(DR_SLOT[k][1], L.length-n); });
  return {c, e, pc, pe};
}

/* 学习页“练本章”：沿用组卷页上次的来源、年份、抽法、题目状态，换成只含这一章的专题卷，题数按题池封顶（选择 20、大题 2） */
function drChCfg(cid){
  const c = drCfg(); Object.assign(c, {mode:'topic', chs:[cid], orig:0, pname:''});
  if(!c.years.length) c.years = [...drYears()];
  const P = drPool(c), pc = P.filter(q=>q.kind==='选择').length, pe = P.length - pc;
  c.nC = Math.min(20, pc); c.nE = Math.min(2, pe);
  return {c, pc, pe};
}
function drChInfo(cid){
  const {c, pc, pe} = drChCfg(cid);
  return {n:pc+pe, pc, pe, tip:`按组卷页上次的来源、年份和抽法，出一份只含本章的专题卷：选择 ${c.nC} + 大题 ${c.nE}（题池 ${pc} + ${pe}）`};
}

/* ============ 卷名 ============ */
function drYearsText(ys){
  const s = [...ys].sort((a,b)=>a-b);
  if(s.length===drYears().length) return '全部年份';
  return s.length>1 && s[s.length-1]-s[0]===s.length-1 ? `${s[0]}—${s[s.length-1]}` : `${s.length} 个年份`;
}
function drName(cfg){
  const ms = drMset(cfg), sr = drMock(cfg) ? (drReal(cfg) ? '真题+模拟 · ' : '') : '';
  const bk = cfg.books.length===4 || !cfg.books.length ? '' : `（${DR_ORDER.filter(k=>cfg.books.includes(k)).map(k=>COURSE[k]).join('+')}）`;
  if(cfg.mode==='orig') return drOne(cfg) ? `${drOne(cfg)} 年原卷${bk}` : ms ? `${drMsetName(ms)}${bk}` : '原卷 · 还没选';
  if(cfg.mode==='paper'){
    if(drIsRecent(cfg)) return '近年风格整卷 · ' + (drOnly(cfg) ? drMnames(cfg) : sr+drYearsText(cfg.years)) + bk;
    if(drOnly(cfg)) return `整卷 · ${drMnames(cfg)}模拟题${bk}`;
    return `整卷 · ${sr}${drYearsText(cfg.years)}${bk}`;
  }
  const parts = DR_ORDER.map(k=>{
    const L = DB.chapters.filter(x=>x.course===k), s = L.filter(x=>cfg.chs.includes(x.id));
    return !s.length ? '' : s.length===L.length ? COURSE[k] : `${COURSE[k]} ${s.map(drChNo).join('、')} 章`;
  }).filter(Boolean);
  return '专题 · ' + (drOnly(cfg) ? drMnames(cfg)+' · ' : sr) + (parts.join(' + ') || '未选章节');
}
function drSum(cfg){   // 方案的条件摘要
  const a = [drName(cfg)];
  if(drIsRecent(cfg) && Array.isArray(cfg.essayYears)) a.push('大题参考 '+(drBandSummary(drEssayBands(cfg.essayYears)) || '未选年份'));
  if(cfg.mode==='topic') a.push(`选择 ${cfg.nC} + 大题 ${cfg.nE}`, {even:'随机', high:'按重要性', only:'只要高频'}[cfg.weight]);
  else if(cfg.mode==='paper' && !drIsRecent(cfg)) a.push('按真题题位', {even:'随机', high:'按重要性', only:'只要高频'}[cfg.weight]);
  if(cfg.mode==='topic' && drReal(cfg) && cfg.years.length!==drYears().length) a.push(drYearsText(cfg.years));
  if(cfg.mode==='orig') return a.join(' · ');
  if(cfg.status!=='all') a.push(cfg.status==='todo' ? '只抽没做过的' : '错题优先');
  if(cfg.old) a.push('含旧考点');
  return a.join(' · ');
}
function drGen(cfg, name){
  const c = JSON.parse(JSON.stringify(cfg)); delete c.pname;
  const draw = drIsRecent(c) ? drRecentDraw(c) : {ids:drPick(c)};
  DR_ST.drawError = draw.error || '';
  const ids = draw.ids; if(!ids || !ids.length) return null;
  const p = { id:Date.now().toString(36)+Math.random().toString(36).slice(2,5), name:name||drName(c), at:Date.now(), cfg:c, ids, ans:{}, self:{}, flag:{}, copied:{}, time:0, done:0, score:0, instant:c.mode==='topic' };
  if(draw.referenceYear) p.referenceYear=draw.referenceYear;
  if(draw.essayRefs) p.essayRefs=draw.essayRefs;
  if(draw.requestedEssayRefs) p.requestedEssayRefs=draw.requestedEssayRefs;
  const L = drPapers(); L.unshift(p); store.set('drill:papers', L);
  return p;
}
function drDate(t){ const d = new Date(t), z = n=>String(n).padStart(2,'0'); return `${d.getMonth()+1}/${d.getDate()} ${z(d.getHours())}:${z(d.getMinutes())}`; }
function drFmt(s){ const z = n=>String(n).padStart(2,'0'); return `${Math.floor(s/3600)}:${z(Math.floor(s/60)%60)}:${z(s%60)}`; }
function drOrder(p){   // 选择在前、大题在后；N = 题 id → 编号
  const Q = p.ids.map(getQ).filter(Boolean), C = Q.filter(q=>q.kind==='选择'), E = Q.filter(q=>q.kind!=='选择'), N = {};
  [...C, ...E].forEach((q,i)=>N[q.id] = i+1);
  return {C, E, N};
}
const drCount = p => p.ids.filter(id=>p.ans[id] || p.self[id]).length;
function drStat(p){   // 选择题数、大题数、大题没评 / 评对的数
  const Q = p.ids.map(getQ).filter(Boolean), E = Q.filter(q=>q.kind!=='选择');
  return {nc:Q.length-E.length, ne:E.length, un:E.filter(q=>!p.self[q.id]).length, ok:E.filter(q=>p.self[q.id]==='ok').length};
}
const drProg = p => { if(!p.done) return `已答 ${drCount(p)}/${p.ids.length}`;
  const s = drStat(p); return [s.nc ? `选择 ${p.score}/${s.nc*2} 分` : '', s.ne ? (s.un ? `大题待评 ${s.un}` : `大题做对 ${s.ok}/${s.ne}`) : ''].filter(Boolean).join(' · '); };

/* ============ 组卷页 ============ */
/* 按钮：单选（方式、卷型、抽法…）选中是实心；多选（书、章、来源、年份，class ms）选中是浅底，满屏年份不会一片深蓝 */
function drHome(){
  const hasMock = drMsrcAll().length > 0;
  return `<h1>刷题组卷</h1><p class="muted">${hasMock ? '按真题题位或自选章节组一份卷子（题从真题和模拟题里抽），' : '按真题题位或自选章节组一份卷子，'}做完交卷自动记对错；进度、成绩只存在本机浏览器。</p>
  <div id="drcomp">${drForm(drCfg())}</div><div id="drlists">${drLists()}</div>`;
}
function drHint(c){
  const bad = t => ({ok:false, html:`<span class="drbad">${t}</span>`});
  if(c.mode==='orig'){
    const y = drOne(c), ms = drMset(c);
    if(!y && !ms) return bad('请先在上面选一份卷子');
    if(!c.books.length) return bad('请先选至少一本书');
    const L = drPick(c).map(getQ), n = L.filter(q=>q.kind==='选择').length;
    return L.length ? {ok:true, html:`${y ? y+' 年真题' : drMsetName(ms)}，按原题号：选择 <b>${n}</b> 道 · 大题 <b>${L.length-n}</b> 道`} : bad('这份卷子在所选的书里没有题');
  }
  if(c.mode==='topic' && !c.chs.length) return bad('请先在“范围”里选至少一章');
  if(c.mode==='paper' && !c.books.length) return bad('请先选至少一本书');
  if(drReal(c) && !drMock(c) && !c.years.length) return bad(drMsrcAll().length ? '请至少选一个年份，或在“来源”里加上模拟题' : '请至少选一个年份');
  if(c.mode==='topic' && !(c.nC+c.nE)) return bad('题数都是 0：请填要几道选择题、几道大题');
  if(drIsRecent(c)){
    const plan=drRecentPrepare(c);
    if(plan.error) return bad(plan.error);
    const tpl=plan.sets[Object.keys(plan.sets)[0]];
    const n=c.books.reduce((sum,k)=>sum+DR_SLOT[k][1],0);
    return {ok:true, html:(plan.style?'选择题参考 ':'参考 ')+Object.keys(plan.sets).join('、')+' 年原卷 · 选择 '+tpl.choices.length+' 道＋大题 '+n+' 道'+(c.books.length===4?' · 80＋70 分':'')};
  }
  const v = drAvail(c);
  if(!(v.c+v.e)) return bad(c.status==='todo' ? '这些条件下的题都做过了，把“题目状态”改成“全部”试试' : c.weight==='only' ? '这些条件下没有高频题，把“抽法”改成“按重要性”试试' : '按当前条件抽不到题，换个条件试试');
  const want = c.mode==='topic' ? [c.nC, c.nE] : DR_ORDER.filter(k=>c.books.includes(k)).reduce((a,k)=>[a[0]+DR_SLOT[k][0], a[1]+DR_SLOT[k][1]], [0,0]);
  const short = v.c<want[0] || v.e<want[1];
  return {ok:true, html:`当前条件可抽：选择 <b>${v.c}</b> 道 · 大题 <b>${v.e}</b> 道 <span class="muted">（题池 ${v.pc} + ${v.pe}）</span>`
    + (short ? `<br><span class="drwarn">题不够：想要选择 ${want[0]} + 大题 ${want[1]}，实际只能出 ${v.c} + ${v.e}</span>` : '')};
}
function drForm(c){
  const btn = (k, v, t, on, x) => `<button data-dr="${k}" data-v="${v}" class="${on?'on ':''}${x||''}">${t}</button>`;
  const row = (l, h) => `<div class="drrow"><span class="drl">${l}</span><div class="filters">${h}</div></div>`;
  const topic = c.mode==='topic', orig = c.mode==='orig', ys = drYears(), hint = drHint(c), nOld = Object.keys(drOldMap()).length;
  const books = row('范围', DR_ORDER.map(k=>btn('book',k,`${COURSE[k]} ${DR_SLOT[k].join('+')}`,c.books.includes(k),'ms')).join(''));
  const go = `<div class="drhint" id="drhint">${hint.html}</div>
  <div class="drgo"><button class="hbtn go" id="drgo" data-dr="go"${hint.ok?'':' disabled'}>${orig ? '开始做 →' : '组卷 →'}</button>
    <span class="drplan"><label for="drpname">方案名称</label><input type="text" id="drpname" data-dr="pname" placeholder="${drQ(drName(c))}" value="${drQ(c.pname||'')}"><button class="hbtn" data-dr="save">保存为方案</button></span></div>`;
  let h = row('卷型', btn('mode','paper','整卷（按真题题位 40+7）',c.mode==='paper') + btn('mode','topic','专题卷（自选章节）',topic) + btn('mode','orig','原卷（整套不抽）',orig)
    + `<span class="muted drsep2">${orig ? (drMsrcAll().length ? '某一年真题或某一套模拟卷，按原题号整套出' : '某一年真题，按原题号整套出') : (drMsrcAll().length ? '从真题和模拟题里按条件抽题' : '按条件从历年真题里抽题')}</span>`);
  if(orig){
    const o = drOrig(c), ms = drMsrcAll(), S = drMsets({src:ms});
    h += row('真题', [...ys].reverse().map(y=>btn('orig',y,y,o===y)).join(''));
    ms.forEach(s=>{ const L = S.filter(k=>drSkSrc(k)===s);
      if(L.length) h += row(MSRC[s]||s, L.map(k=>btn('orig',k,drMsetName(k).replace(/^.*· /,''),o===k)).join('')); });
    return h + books + go;
  }
  if(!topic) h += books;
  else{
    const cnt = {}; drBase(c).forEach(q=>cnt[q.ch] = (cnt[q.ch]||0)+1);
    h += DR_ORDER.map((k,i)=>{
      const L = DB.chapters.filter(x=>x.course===k), n = L.filter(x=>c.chs.includes(x.id)).length;
      return row(i?'':'范围', btn('bk',k,COURSE[k],n===L.length,(n&&n<L.length?'part ':'')+'bk ms') + L.map(x=>btn('ch',x.id,`${drChNo(x)}. ${esc(x.title.replace(/^第\d+章\s*/,''))} ${cnt[x.id]||0}`,c.chs.includes(x.id),'ms')).join(''));
    }).join('');
    h += row('题数', `<label>选择题 <input type="number" min="0" max="9999" data-dr="nC" value="${c.nC}"> 道</label><button data-dr="allC" title="填入当前条件下的全部选择题数">全部</button><label>大题 <input type="number" min="0" max="20" data-dr="nE" value="${c.nE}"> 道</label>`);
  }
  h += row('抽法', (topic?'':btn('w','recent','近年真题风格',drIsRecent(c))) + [['high','按重要性'],['even','随机'],['only','只要高频']].map(([v,t])=>btn('w',v,t,!drIsRecent(c) && c.weight===v)).join('') + `<span class="muted drsep2">${drIsRecent(c) ? '选择题参考近五年；大题可单独选择参考年份' : topic ? '题数按真题各书、各章的比例分' : '每个题位按历年真题考的章抽'}</span>`);
  const ms = drMsrcAll();
  if(ms.length) h += row('来源', btn('src','real','真题',drReal(c),'ms') + ms.map(s=>btn('src',s,MSRC[s]||s,drSrcs(c).includes(s),'ms')).join('') + `<span class="muted drsep2">模拟题不看年份</span>`);
  if(!drOnly(c)) h += row('真题抽题年份', [['all','全部'],['10','近 10 年'],['5','近 5 年'],['none','清空']].map(([v,t])=>btn('yrq',v,t)).join('') + '<span class="drsep"></span>' + ys.map(y=>btn('yr',y,y,c.years.includes(y),'ms')).join(''));
  if(drIsRecent(c)){
    const selected=c.essayYears, years=[...drEssayHistory().keys()];
    const summary=Array.isArray(selected) ? drBandSummary(drEssayBands(selected)) || '尚未选择参考年份' :
      '此旧方案沿用近五年单卷样板。选择年份后改为分档抽取。';
    h+=row('大题风格参考年份',
      [['all','全部'],['10','近 10 年'],['5','近 5 年'],['none','清空']].map(([v,t])=>btn('styleQuick',v,t)).join('') +
      '<span class="drsep"></span>'+years.map(y=>btn('styleYear',y,y,selected?.includes(y),'ms')).join('')+
      '<small class="drweights muted">'+summary+'</small>');
  }
  h += row('题目状态', [['all','全部'],['todo','只抽没做过的'],['bad','错题优先']].map(([v,t])=>btn('st',v,t,c.status===v)).join(''));
  h += row('考纲', `<label class="drck"><input type="checkbox" data-dr="old"${c.old?' checked':''}> 包含考纲已删考点的旧题（${nOld} 道）</label>`);
  return h + go;
}
function drLists(){
  const plans = store.get('drill:plans', []), ps = drPapers();
  const b = (k, id, t) => `<button class="drb" data-dr="${k}" data-id="${id}">${t}</button>`;
  return `<h2>我的方案</h2>${plans.length ? plans.map(x=>`<div class="drli"><span class="nm">${esc(x.name)}</span><span class="sm muted">${esc(drSum(drFull(x.cfg)))}</span>${b('pgo',x.id,'组一份')}${b('pfill',x.id,'放进表单')}${b('pdel',x.id,'删除')}</div>`).join('')
    : '<p class="muted">还没有方案。在上面设好条件，点「保存为方案」，以后一键再组。</p>'}
  <h2>我的卷子</h2>${ps.length ? ps.map(p=>`<div class="drli"><a class="nm" href="#/drill/${p.id}">${esc(p.name)}</a><span class="sm muted">${drDate(p.at)} · ${drProg(p)}</span><a class="drb" href="#/drill/${p.id}">${p.done?'查看':'继续'}</a>${b('predo',p.id,'重做')}${b('pdelp',p.id,'删除')}</div>`).join('')
    : '<p class="muted">还没有卷子。组一份试试。</p>'}`;
}
function drHomeNav(){
  return `<a href="#/drill" class="on">组卷</a><h4>最近的卷子</h4>` + (drPapers().slice(0, 15).map(p=>`<a href="#/drill/${p.id}"><span class="t">${esc(p.name)}</span><span class="n">${p.done ? p.score+'/'+drStat(p).nc*2 : drCount(p)+'/'+p.ids.length}</span></a>`).join('') || '<span class="muted" style="padding:3px 8px;display:block;font-size:12.5px">还没有</span>');
}

/* ============ 做卷页 ============ */
const drFind = id => drPapers().find(p=>p.id===id);
function drSave(){
  const p = DR_ST.p; if(!p) return;
  const L = drPapers(), i = L.findIndex(x=>x.id===p.id);
  if(i>=0){ L[i] = p; store.set('drill:papers', L); }
}
function drLeave(){ clearInterval(DR_ST.timer); DR_ST.timer = 0; drSave(); DR_ST.p = DR_ST.o = null; }
function drPaper(id){
  const p = drFind(id);
  if(!p){ DR_ST.p = DR_ST.o = null; return notFound(); }
  DR_ST.p = p; DR_ST.o = drOrder(p); DR_ST.paused = false;
  return drPaperHtml(p);
}
const drShow = (p, q) => p.done || (p.instant && p.ans[q.id]);
/* 按卷面顺序生成清单；读取旧卷子时无需补写任何字段。 */
function drReport(p, onlyNew){
  const {C} = drOrder(p), ids = [], lines = [];
  let answered = 0;
  for(const q of C){
    const id = q.id, a = p.ans[id], flag = p.flag?.[id], show = drShow(p,q);
    if(a) answered++;
    if(onlyNew && p.copied?.[id]) continue;
    const right = drAns(q);
    if(!flag && !(show && (!a || a!==right))) continue;
    const result = !show ? '' : !a ? '没答' : a===right ? '✓' : '✗';
    ids.push(id);
    lines.push(`${q.mock ? mockName(q) : id} ${COURSE[q.course]}｜你选 ${a||'没答'}｜答案 ${show ? right||'?' : '交卷后显示'}｜${result}${flag?'？':''}`);
  }
  if(lines.length) lines.unshift(`${p.name}｜已答 ${answered}/${C.length}｜本次 ${ids.length} 道`);
  return {text:lines.join('\n') || '没有需要复制的题', ids};
}
function drCopyNotice(msg){
  const el = $('#drcopymsg'); if(!el) return;
  el.textContent = msg; clearTimeout(el._t);
  el._t = setTimeout(()=>el.textContent='', 3000);
}
// 浏览器可能在询问剪贴板权限时切页。只合并本次成功的题号，重做则作废。
const DR_COPY_PENDING = new Map();
async function drCopy(p, onlyNew, b){
  if(DR_COPY_PENDING.has(p.id)) return;
  const {text, ids} = drReport(p, onlyNew);
  if(!ids.length){ drCopyNotice(text); return; }
  const attempt = p.ans;
  DR_COPY_PENDING.set(p.id, attempt);
  const finish = ()=>{
    const active = DR_ST.p?.id===p.id;
    if(onlyNew){
      const papers = active ? null : drPapers(), dest = active ? DR_ST.p : papers.find(x=>x.id===p.id);
      if(!dest) return;
      dest.copied ??= {}; ids.forEach(id=>dest.copied[id]=true);
      if(active) drSave(); else store.set('drill:papers', papers);
    }
    if(active) drCopyNotice(`已复制 ${ids.length} 道`);
  };
  b.disabled = true;
  try{
    try{ await navigator.clipboard.writeText(text); }
    catch{
      if(!b.isConnected) return;
      const box = document.createElement('textarea');
      box.value = text; box.readOnly = true; box.className = 'drcopytmp';
      b.after(box); box.select();
      let ok = false;
      try{ ok = document.execCommand('copy'); }catch{} finally{ box.remove(); }
      if(!ok){
        const dlg = $('#drmanual'), input = dlg.querySelector('textarea');
        input.value = text; dlg.returnValue = '';
        dlg.onclose = ()=>{ if(dlg.returnValue==='copied' && p===DR_ST.p && attempt===p.ans) finish(); };
        dlg.showModal(); input.select(); return;
      }
    }
    if(DR_COPY_PENDING.get(p.id)===attempt) finish();
  }finally{
    if(DR_COPY_PENDING.get(p.id)===attempt) DR_COPY_PENDING.delete(p.id);
    b.disabled = false;
  }
}
function drOptCls(p, q, v){
  const a = p.ans[q.id], show = drShow(p, q), r = drAns(q);
  return 'dro' + (a===v?' sel':'') + (show && v===r ? ' right' : '') + (show && a===v && v!==r ? ' wrong' : '');
}
function drRes(p, q){   // 选择题的文字结果：你的答案 / 正确答案
  if(!drShow(p, q)) return '';
  const a = p.ans[q.id], r = drAns(q) || '?';
  return !a ? `<span class="miss">— 没答 · 正确答案 ${r}</span>` : a===r ? `<span class="ok">✓ 你的答案 ${a}，答对了</span>` : `<span class="bad">✗ 你的答案 ${a} · 正确答案 ${r}</span>`;
}
function drCell(p, q){   // 答题卡格子状态
  if(q.kind!=='选择') return p.self[q.id] || '';
  const a = p.ans[q.id];
  const state = !a ? (p.done ? 'miss' : '') : drShow(p,q) ? (a===drAns(q) ? 'ok' : 'bad') : 'on';
  return [state, p.flag?.[q.id] && 'flag'].filter(Boolean).join(' ');
}
function drQHtml(p, q, n){
  const choice = q.kind==='选择', old = drOldMap()[q.id], sc = p.referenceYear ? drRecentPoints(q) : q.score || (choice ? 2 : 0);
  const flag = !!p.flag?.[q.id];
  let h = `<section class="drq" id="drq-${n}"><div class="drqh"><b>${n}.</b>${COURSE[q.course]} · ${q.mock ? esc(mockName(q)) : `${q.year} 年第 ${q.no} 题`}${sc?` · ${sc} 分`:''}${old?` <span class="tag p1" title="${drQ(old)}">考纲已删</span>`:''}
  ${choice ? `<button class="drb drflag${flag?' on':''}" data-dr="flag" data-q="${q.id}" aria-pressed="${flag}"${p.done?' disabled':''}>？没把握</button>` : ''}</div>
  ${p.done && p.referenceYear && !choice && drEssayRole(q) ? `<span class="muted">${drEssayRole(q)}</span>` : ''}
  <div class="drstem">${p.referenceYear ? drRecentStem(q,DR_ST.o.N) : q.stem ? blocks(q.stem) : rawHtml(q.rawStem)}</div>`;
  if(choice){
    const R = q.raw || q.rawOpt ? rawInl : inl, op = q.options;
    const tg = p.done ? 'div' : 'button';   // 交卷后是复盘：选项不再是按钮
    h += `<div class="dropts${op && op.every(shortOpt) ? ' short' : ''}${p.done ? ' rv' : ''}">${'ABCD'.split('').map((v,i)=>`<${tg} class="${drOptCls(p,q,v)}"${p.done ? '' : ` data-dr="ans" data-q="${q.id}"`} data-v="${v}"><b>${v}.</b>${op ? R(op[i]) : ''}</${tg}>`).join('')}</div>
    <div class="drres">${drRes(p, q)}</div>
    <details class="drans"><summary>看答案</summary><p class="big">${esc(q.answer||'')}</p>${q.why ? `<p>${inl(q.why)}</p>` : q.calc ? '' : q.judge ? judgeHtml(q) : q.explain ? `<div class="rawex">${rawHtml(q.explain)}</div>` : ''}${q.calc ? `<ol class="calc-steps">${li(q.calc)}</ol>` : ''}<a class="pk" href="#/q/${q.id}">完整解析 →</a></details>`;
  }else{
    h += `<details class="drans"><summary>看卷面答案</summary>${q.paper ? `<div class="paper">${blocks(q.paper)}</div>` : q.explain ? `<div class="rawex">${rawHtml(q.explain)}</div>` : ''}${q.drawing ? drawingHtml(q.drawing) : ''}<a class="pk" href="#/q/${q.id}">易错与图解 →</a></details>
    <div class="qmark"><span class="muted">这题我：</span>${[['ok','做对了'],['bad','做错了']].map(([v,t])=>`<button data-dr="self" data-q="${q.id}" data-v="${v}" class="${p.self[q.id]===v?'on':''}">${t}</button>`).join('')}</div>`;
  }
  return h + '</section>';
}
function drScore(p){
  const {C, E, N} = DR_ST.o, right = C.filter(q=>p.ans[q.id]===drAns(q));
  const bk = DR_ORDER.filter(k=>C.some(q=>q.course===k)).map(k=>{ const L = C.filter(q=>q.course===k); return `${COURSE[k]} ${L.filter(q=>right.includes(q)).length}/${L.length}`; }).join(' · ');
  const ok = E.filter(q=>p.self[q.id]==='ok').length, bad = E.filter(q=>p.self[q.id]==='bad').length;
  const errs = C.filter(q=>!right.includes(q)).concat(E.filter(q=>p.self[q.id]==='bad')).sort((a,b)=>N[a.id]-N[b.id]);
  const jumps = list => list.map(q=>`<button class="drb" data-dr="jump" data-n="${N[q.id]}">${N[q.id]}</button>`).join('');
  return `<div class="sc">${p.score}<small> / ${C.length*2} 分（选择题）</small></div><div class="dsl">
    <div>选择题 对 <b>${right.length}/${C.length}</b>${bk ? ` <span class="muted">（${bk}）</span>` : ''}</div>
    ${E.length ? `<div>大题自评：做对 <b>${ok}</b> · 做错 <b>${bad}</b> · 没评 ${E.length-ok-bad}</div>` : ''}
    <div>用时 <b>${drFmt(p.time)}</b>${p.done ? ` · 交卷于 ${drDate(p.done)}` : ''}</div>
    ${errs.length ? `<div class="drerr"><span class="muted">错题 / 没答：</span>${jumps(errs)}</div>` : ''}
    ${C.length ? `<div class="drerr"><span class="muted">没把握：</span>${jumps(C.filter(q=>p.flag?.[q.id])) || '无'}</div>` : ''}</div>`;
}
function drPaperHtml(p){
  const {C, E, N} = DR_ST.o;
  const key = `<details class="drkey"><summary class="drb">答案速查</summary><div class="drkb"><div class="drkg">${C.map(q=>`<span><i>${N[q.id]}</i>${drAns(q)||'?'}</span>`).join('')}</div>${E.length ? `<div class="drke">${E.map(q=>`<a class="pk" href="#/q/${q.id}">${N[q.id]} 卷面答案</a>`).join('')}</div>` : ''}</div></details>`;
  const pc = drFull(p.cfg);
  return `<div class="crumb"><a href="#/drill">刷题</a> · ${{topic:'专题卷', orig:'原卷'}[pc.mode] || (drOnly(pc)?'模拟题整卷':'整卷')} · ${drDate(p.at)}</div><h1>${esc(p.name)}</h1>
  ${p.referenceYear ? `<p class="muted">${p.essayRefs?'选择题样板':'命题样板'}：${p.referenceYear} 年 · 选择 ${C.length*2} 分 · 综合 ${E.reduce((n,q)=>n+drRecentPoints(q),0)} 分</p>` : ''}
  ${p.essayRefs ? drEssayOrigins(p,C,E) : ''}
  ${p.done ? `<div class="drscore" id="drsc">${drScore(p)}</div>` : ''}
  <div class="toolbar drbar"><span>用时 <b id="drt">${drFmt(p.time)}</b></span>${p.done ? '' : `<button class="drb" data-dr="pause">${DR_ST.paused?'继续':'暂停'}</button>`}
    <span>已答 <b id="drdone">${drCount(p)}</b>/${p.ids.length}</span><button class="drb${p.instant?' on':''}" data-dr="inst" id="drinst">即时对错：${p.instant?'开':'关'}</button>${key}<span class="sp"></span>
    <button class="drb" data-dr="copyNew">复制新增清单</button><button class="drb" data-dr="copyAll">复制全部清单</button><span id="drcopymsg" role="status"></span>
    ${p.done ? '<span class="drrv">已交卷 · 复盘中，答案不能再改</span><button class="drb" data-dr="again">同条件再抽一份</button><button class="drb" data-dr="redo">重做这份</button>' : '<button class="hbtn go" data-dr="submit">交卷</button>'}</div>
  <dialog id="drmanual" aria-labelledby="drmanualtitle"><form method="dialog"><label id="drmanualtitle" for="drmanualtext">手动复制清单（Ctrl+C）</label><textarea id="drmanualtext" readonly></textarea><button class="drb" value="cancel">取消</button> <button class="drb" value="copied">我已复制</button></form></dialog>
  ${C.length ? `<h2>一、单项选择题（共 ${C.length} 题，每题 2 分）</h2>${C.map(q=>drQHtml(p, q, N[q.id])).join('')}` : ''}
  ${E.length ? `<h2>${C.length?'二':'一'}、综合应用题（共 ${E.length} 题）</h2>${E.map(q=>drQHtml(p, q, N[q.id])).join('')}` : ''}`;
}
function drNav(){
  const p = DR_ST.p; if(!p) return '<a href="#/drill">← 组卷页</a>';
  const {C, E, N} = DR_ST.o, cell = q => `<button class="drc ${drCell(p,q)}" data-dr="jump" data-n="${N[q.id]}">${N[q.id]}</button>`;
  return `<a href="#/drill">← 组卷页</a><h4>答题卡</h4><div class="drgrid">${C.map(cell).join('')}</div>
  ${E.length ? `<h4>大题</h4><div class="drgrid">${E.map(cell).join('')}</div>` : ''}
  <div class="drlg"><i class="on"></i>已答<i class="ok"></i>对<i class="bad"></i>错<i class="miss"></i>没答<span>？没把握</span></div>`;
}
/* 只改一道题的 class、左栏格子和已答数，不重绘（保留展开状态） */
function drPaintQ(q){
  const p = DR_ST.p, n = DR_ST.o.N[q.id], sec = $('#drq-'+n); if(!sec) return;
  if(q.kind==='选择'){
    sec.querySelectorAll('.dro').forEach(b=>{ b.className = drOptCls(p, q, b.dataset.v); });
    const r = sec.querySelector('.drres'); if(r) r.innerHTML = drRes(p, q);
    const f = sec.querySelector('.drflag'), flag = !!p.flag?.[q.id];
    f.classList.toggle('on', flag); f.setAttribute('aria-pressed', flag);
  }
  else sec.querySelectorAll('.qmark button').forEach(b=>b.classList.toggle('on', p.self[q.id]===b.dataset.v));
  const c = $(`#nav [data-n="${n}"]`); if(c) c.className = 'drc ' + drCell(p, q);
  const d = $('#drdone'); if(d) d.textContent = drCount(p);
  if(p.done){ const s = $('#drsc'); if(s) s.innerHTML = drScore(p); }
}
/* 整体局部刷新：换掉 .inner 和左栏，保持滚动位置 */
function drRefresh(toTop){
  const y = scrollY; drSave();
  $('#main .inner').innerHTML = drPaperHtml(DR_ST.p); $('#nav').innerHTML = drNav();
  mountViz($('#main')); drClock(); scrollTo(0, toTop ? 0 : y);
}
function drTick(){
  const p = DR_ST.p; if(!p || p.done || DR_ST.paused) return;
  p.time++; const t = $('#drt'); if(t) t.textContent = drFmt(p.time);
  if(p.time%10===0) drSave();
}
function drClock(){ clearInterval(DR_ST.timer); DR_ST.timer = DR_ST.p && !DR_ST.p.done ? setInterval(drTick, 1000) : 0; }
function drMount(){ drClock(); }
function drSubmit(){
  const p = DR_ST.p, {C, E} = DR_ST.o, miss = C.filter(q=>!p.ans[q.id]).length;
  if(!confirm(miss ? `还有 ${miss} 道选择题没答，确定交卷？` : '确定交卷？')) return;
  p.done = Date.now(); p.score = C.filter(q=>p.ans[q.id]===drAns(q)).length*2;
  C.forEach(q=>{ if(p.ans[q.id]) setQMark(q.id, p.ans[q.id]===drAns(q) ? 'ok' : 'bad'); });
  E.forEach(q=>{ if(p.self[q.id]) setQMark(q.id, p.self[q.id]); });
  drRefresh(true);
}
function drClear(p){
  DR_COPY_PENDING.delete(p.id);
  return Object.assign(p, {ans:{}, self:{}, flag:{}, copied:{}, time:0, done:0, score:0});
}
function drJump(n){
  const el = $('#drq-'+n); if(!el) return;
  el.scrollIntoView({behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'}); replay(el, 'flash');
}
/* 删除要点两次：第一次变成确认字样，3 秒内再点才执行 */
function drArm(b, fn, msg){
  if(b._t){ clearTimeout(b._t); b._t = 0; fn(); return; }
  const t0 = b.textContent; b.textContent = msg || '再点确认删除'; b.classList.add('arm');
  b._t = setTimeout(()=>{ b._t = 0; b.textContent = t0; b.classList.remove('arm'); }, 3000);
}

/* ============ 事件 ============ */
function drSet(fn){ const c = drCfg(); fn(c); drNorm(c); store.set('drill:draft', c); $('#drcomp').innerHTML = drForm(c); }
function drHintUpdate(){
  const c = drCfg(), h = drHint(c), g = $('#drgo'), n = $('#drpname');
  $('#drhint').innerHTML = h.html; if(g) g.disabled = !h.ok; if(n) n.placeholder = drName(c);
}
const drRedraw = () => { $('#drlists').innerHTML = drLists(); $('#nav').innerHTML = drHomeNav(); };
document.addEventListener('click', e=>{
  const b = e.target.closest('[data-dr]'); if(!b) return;
  const d = b.dataset, k = d.dr, v = d.v, id = d.id, p = DR_ST.p;
  const toggle = (a, x) => a.includes(x) ? a.filter(y=>y!==x) : [...a, x];
  if(k==='mode') drSet(c=>c.mode = v);
  else if(k==='book') drSet(c=>c.books = toggle(c.books, v));
  else if(k==='bk') drSet(c=>{ const L = DB.chapters.filter(x=>x.course===v).map(x=>x.id), all = L.every(x=>c.chs.includes(x)); c.chs = all ? c.chs.filter(x=>!L.includes(x)) : [...new Set([...c.chs, ...L])]; });
  else if(k==='ch') drSet(c=>c.chs = toggle(c.chs, v));
  else if(k==='allC') drSet(c=>c.nC = drAvail(c).pc);
  else if(k==='w') drSet(c=>{ if(c.mode==='paper') c.recent=v==='recent'; if(v!=='recent') c.weight=v; });
  else if(k==='src') drSet(c=>{ const s = toggle(drSrcs(c), v); c.src = s.length ? s : drSrcs(c); });
  else if(k==='orig') drSet(c=>c.orig = /^\d+$/.test(v) ? +v : v);
  else if(k==='st') drSet(c=>c.status = v);
  else if(k==='yr') drSet(c=>c.years = toggle(c.years, +v).sort((a,b)=>a-b));
  else if(k==='styleYear') drSet(c=>c.essayYears=toggle(c.essayYears || [],+v).sort((a,b)=>a-b));
  else if(k==='styleQuick') drSet(c=>{
    const years=[...drEssayHistory().keys()];
    c.essayYears=v==='all'?years:v==='none'?[]:years.slice(-Number(v));
  });
  else if(k==='yrq') drSet(c=>{ const ys = drYears(); c.years = v==='all' ? [...ys] : v==='none' ? [] : ys.filter(y=>y>ys[ys.length-1]-(+v)); });
  else if(k==='go'){ const np = drGen(drCfg()); if(np) location.hash = '#/drill/'+np.id; else drHintUpdate(); }
  else if(k==='save'){
    const c = drCfg(), plans = store.get('drill:plans', []), cfg = JSON.parse(JSON.stringify(c)); delete cfg.pname;
    plans.unshift({id:Date.now().toString(36), name:(c.pname||'').trim() || drName(c), cfg}); store.set('drill:plans', plans);
    drSet(x=>x.pname = ''); drRedraw();
  }
  else if(k==='pgo'){ const x = store.get('drill:plans', []).find(y=>y.id===id), np = x && drGen(drFull(x.cfg), x.name); if(np) location.hash = '#/drill/'+np.id; else alert(DR_ST.drawError || '这个方案按当前数据抽不到题。'); }
  else if(k==='pfill'){ const x = store.get('drill:plans', []).find(y=>y.id===id); if(x){ drSet(c=>Object.assign(c, drFull(x.cfg), {pname:''})); $('#drcomp').scrollIntoView({behavior:'smooth'}); } }
  else if(k==='chgo'){ store.set('drill:draft', drChCfg(d.ch).c); location.hash = '#/drill'; }
  else if(k==='pdel') drArm(b, ()=>{ store.set('drill:plans', store.get('drill:plans', []).filter(y=>y.id!==id)); drRedraw(); });
  else if(k==='pdelp') drArm(b, ()=>{ store.set('drill:papers', drPapers().filter(y=>y.id!==id)); drRedraw(); });
  else if(k==='predo') drArm(b, ()=>{ const L = drPapers(), x = L.find(y=>y.id===id); if(x){ drClear(x); store.set('drill:papers', L); } drRedraw(); }, '再点确认重做');
  else if(!p) return;
  else if(k==='copyNew' || k==='copyAll') drCopy(p, k==='copyNew', b);
  else if(k==='flag'){
    const q = getQ(d.q); if(p.done || q?.kind!=='选择') return;
    p.flag ??= {}; if(p.flag[q.id]) delete p.flag[q.id]; else p.flag[q.id] = true;
    drSave(); drPaintQ(q);
  }
  else if(k==='ans'){
    if(p.done) return;
    const q = getQ(d.q); if(p.ans[q.id]===v) delete p.ans[q.id]; else p.ans[q.id] = v;
    drSave(); drPaintQ(q);
  }
  else if(k==='self'){
    const q = getQ(d.q); if(p.self[q.id]===v) delete p.self[q.id]; else p.self[q.id] = v;
    if(p.done) setQMark(q.id, p.self[q.id] || '');
    drSave(); drPaintQ(q);
  }
  else if(k==='jump') drJump(d.n);
  else if(k==='pause'){ DR_ST.paused = !DR_ST.paused; b.textContent = DR_ST.paused ? '继续' : '暂停'; b.classList.toggle('on', DR_ST.paused); }
  else if(k==='inst'){
    p.instant = !p.instant; drSave(); b.classList.toggle('on', p.instant); b.textContent = '即时对错：' + (p.instant ? '开' : '关');
    DR_ST.o.C.forEach(drPaintQ);
  }
  else if(k==='submit') drSubmit();
  else if(k==='redo') drArm(b, ()=>{ drClear(p); drRefresh(true); }, '再点确认重做');
  else if(k==='again'){ const np = drGen(drFull(p.cfg), p.name); if(np) location.hash = '#/drill/'+np.id; else alert(DR_ST.drawError || '按这份卷子的条件抽不到题了。'); }
});
document.addEventListener('input', e=>{
  const t = e.target, k = t.dataset && t.dataset.dr;
  if(!$('#drcomp') || (k!=='nC' && k!=='nE' && k!=='pname')) return;
  const c = drCfg();
  if(k==='pname') c.pname = t.value; else c[k] = Math.max(0, Math.min(k==='nC' ? 9999 : 20, parseInt(t.value)||0));
  store.set('drill:draft', c); drHintUpdate();   // 不重绘表单，免得输入框丢焦点
});
document.addEventListener('change', e=>{
  const t = e.target; if($('#drcomp') && t.dataset && t.dataset.dr==='old') drSet(c=>c.old = t.checked);
});
document.addEventListener('visibilitychange', ()=>{ if(document.hidden) drSave(); });
addEventListener('pagehide', drSave);
