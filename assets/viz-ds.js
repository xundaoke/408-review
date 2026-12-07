/* 数据结构的图解 + 题图（DSFIG）。每个图只画该知识点考场上真正要推的东西。 */
'use strict';
(function(){
const {esc, tex, seg, params, inl} = U;
const {presetBar, wire, fmt} = window.__vizco;
const clone = o => JSON.parse(JSON.stringify(o));
const Tx = (x,y,s,a='middle',cls='') => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" text-anchor="${a}"${cls?` class="${cls}"`:''}>${esc(s)}</text>`;
const stepBar = (cur, max) => `<div class="stepbar"><button data-step="-1"${cur<=0?' disabled':''}>◀ 上一步</button><span>第 <b>${cur}</b> / ${max} 步</span><button data-step="1"${cur>=max?' disabled':''}>下一步 ▶</button><button data-step="0">重置</button></div>`;
const stepTo = (cur, d, max) => d===0 ? 0 : Math.max(0, Math.min(max, cur+d));
const svgWrap = (w, h, body, note) => `<div class="cnfig dsfig"><svg viewBox="0 0 ${w} ${h}" style="max-width:${w}px">${body}</svg>${note?`<div class="cnnote">${(Array.isArray(note)?note:[note]).map(inl).join('<br>')}</div>`:''}</div>`;
const arrowDefs = id => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ah"/></marker></defs>`;
let mk = 0; const mid = () => 'dsa' + (++mk);
const nums = s => String(s).split(/[\s,，、]+/).filter(x=>x!=='').map(x=>isNaN(+x)?x:+x);
const DS = window.__ds = {clone, Tx, stepBar, stepTo, svgWrap, arrowDefs, mid, nums};
const DSFIG = window.DSFIG = {};

/* ================= 第1章 · 时间复杂度：数一数循环体执行了几次 ================= */
const BIGO = [
  {name:'2011-1 x 每次翻倍', code:'x = 2;\nwhile (x < n / 2)\n    x = 2 * x;', ans:'log',
    cnt:n=>{ let c=0, x=2; while(x<n/2){ x*=2; c++; } return c; },
    d:['设循环体执行 $t$ 次，执行完 $x=2^{t+1}$', '退出条件 $2^{t+1}\\ge n/2$ → $t\\approx\\log_2 n-2$', '→ $O(\\log_2 n)$']},
  {name:'2014-1 外层翻倍 × 内层 n', code:'for (k = 1; k <= n; k *= 2)\n    for (j = 1; j <= n; j++)\n        count++;', ans:'nlog',
    cnt:n=>{ let c=0; for(let k=1;k<=n;k*=2) c+=n; return c; },
    d:['外层 $k=1,2,4,\\ldots$ 共 $\\lfloor\\log_2 n\\rfloor+1$ 次', '内层与 $k$ 无关，每次都是 $n$ 次', '相乘 → $O(n\\log_2 n)$']},
  {name:'2022-1 内层次数 = i', code:'for (int i = 1; i < n; i *= 2)\n    for (int j = 0; j < i; j++)\n        sum++;', ans:'n',
    cnt:n=>{ let c=0; for(let i=1;i<n;i*=2) c+=i; return c; },
    d:['内层执行 $i$ 次，$i=1,2,4,\\ldots,2^{k-1}<n$', '总次数 $1+2+\\cdots+2^{k-1}=2^k-1<2n$', '等比数列求和 → $O(n)$（不是 $n\\log n$！）']},
  {name:'2017-1 sum += ++i', code:'int i = 0, sum = 0;\nwhile (sum < n)\n    sum += ++i;', ans:'sqrt',
    cnt:n=>{ let i=0, s=0; while(s<n){ s+=++i; } return i; },
    d:['第 $k$ 次后 $sum=1+2+\\cdots+k=k(k+1)/2$', '退出 $k(k+1)/2\\ge n$ → $k\\approx\\sqrt{2n}$', '→ $O(n^{1/2})$']},
  {name:'2019-1 (x+1)² ≤ n', code:'x = 0;\nwhile (n >= (x + 1) * (x + 1))\n    x = x + 1;', ans:'sqrt',
    cnt:n=>{ let x=0; while(n>=(x+1)*(x+1)) x++; return x; },
    d:['循环结束时 $x=\\lfloor\\sqrt n\\rfloor$，每次 $x$ 加 1', '执行 $\\lfloor\\sqrt n\\rfloor$ 次 → $O(n^{1/2})$']},
  {name:'2025-1 i² < n，内层 i 次', code:'for (int i = 0; i * i < n; i++)\n    for (int j = 0; j < i; j++)\n        count++;', ans:'n',
    cnt:n=>{ let c=0; for(let i=0;i*i<n;i++) c+=i; return c; },
    d:['外层 $i$ 从 0 到约 $\\sqrt n$', '总次数 $0+1+\\cdots+(\\sqrt n-1)\\approx(\\sqrt n)^2/2=n/2$', '→ $O(n)$']},
  {name:'2012-1 递归求阶乘', code:'int fact(int n) {\n    if (n <= 1) return 1;\n    return n * fact(n - 1);\n}', ans:'n',
    cnt:n=>Math.max(1,n),
    d:['$T(n)=T(n-1)+1$，$T(1)=1$', '展开 $T(n)=n$，一共调用 $n$ 层 → $O(n)$', '递归深度也是 $n$ → 空间 $O(n)$（递归工作栈）']},
];
const GROW = {log:['O(log₂n)', 'n ×4 → 次数 +2'], sqrt:['O(√n)', 'n ×4 → 次数 ×2'], n:['O(n)', 'n ×4 → 次数 ×4'], nlog:['O(n log₂n)', 'n ×4 → 次数略多于 ×4'], n2:['O(n²)', 'n ×4 → 次数 ×16']};
VIZ.bigo = function(el, o){
  let pi = o.preset ?? 0, n = 1000;
  function draw(){
    const P = BIGO[pi], Ns = [16, 64, 256, 1024, 4096, 16384];
    const rows = Ns.map((x,i)=>{ const c = P.cnt(x), prev = i ? P.cnt(Ns[i-1]) : null;
      return `<tr><td>${x}</td><td><b>${c}</b></td><td>${prev==null?'—':prev?(c-prev>=0&&P.ans==='log'?'+'+(c-prev):'×'+fmt(c/prev,3)):'—'}</td></tr>`; }).join('');
    el.innerHTML = `<div class="vt">数循环体执行了几次 <small>n 每变 4 倍，看次数怎么变</small></div>
      ${o.lite?'':presetBar(BIGO, pi)}
      <div class="dsrow"><pre class="dscode">${esc(P.code)}</pre>
      <table class="st"><tr><th>n</th><th>执行次数</th><th>比上一行</th></tr>${rows}</table></div>
      ${params(el, o, `<label>自己试 n = <input type="number" name="n" value="${n}" style="width:90px"></label> → 执行 <b>${P.cnt(Math.max(0,Math.min(1e7,+n||0)))}</b> 次`)}
      <div class="calc"><ol>${P.d.map(x=>`<li>${inl(x)}</li>`).join('')}</ol>
      判断：<b>${GROW[P.ans][0]}</b>（${GROW[P.ans][1]}）。对照：${Object.entries(GROW).filter(([k])=>k!==P.ans).map(([,v])=>v[0]+' '+v[1].replace('n ×4 → 次数','')).join('；')}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; } else if(k==='n') n = v; draw(); });
  draw();
};

/* ================= 第2章 · 链表指针操作：一句一句执行 ================= */
/* 迷你 C 解释器：赋值、free、if/else、while；表达式只有 a->b->c、NULL、==、!=、&&、||、! */
function lexC(src){
  const re = /\s*(->|==|!=|&&|\|\||[A-Za-z_]\w*|[=;(){}!])/y; const out = []; let m; re.lastIndex = 0;
  while(re.lastIndex < src.length){ const p = re.lastIndex; m = re.exec(src); if(!m){ const r = src.slice(p).trim(); if(r) throw new Error('看不懂：'+r.slice(0,12)); break; } out.push(m[1]); }
  return out;
}
function parseC(src){
  const tk = lexC(src); let i = 0;
  const peek = () => tk[i], eat = t => { if(tk[i]!==t) throw new Error(`这里应该是 ${t}`); i++; };
  function expr(){ if(peek()==='NULL'){ i++; return ['NULL']; } const ch = [tk[i++]]; while(peek()==='->'){ i++; ch.push(tk[i++]); } return ch; }
  const etext = e => e[0]==='NULL' ? 'NULL' : e.join('->');
  function term(){
    if(peek()==='!'){ i++; const t = term(); return {not:t, s:'!'+t.s}; }
    if(peek()==='('){ i++; const c = cond(); eat(')'); return {...c, s:'('+c.s+')'}; }
    const a = expr(); if(peek()==='=='||peek()==='!='){ const op = tk[i++], b = expr(); return {op, a, b, s:`${etext(a)} ${op} ${etext(b)}`}; }
    return {op:'!=', a, b:['NULL'], s:etext(a)};
  }
  function cond(){ let c = term(); while(peek()==='&&'||peek()==='||'){ const op = tk[i++], d = term(); c = {bin:op, l:c, r:d, s:`${c.s} ${op} ${d.s}`}; } return c; }
  function block(){ if(peek()==='{'){ i++; const b = []; while(peek()!=='}') b.push(stmt()); eat('}'); return b; } return [stmt()]; }
  function stmt(){
    const t = peek();
    if(t==='if'){ i++; eat('('); const c = cond(); eat(')'); const y = block(); let n = null; if(peek()==='else'){ i++; n = block(); } return {k:'if', c, y, n}; }
    if(t==='while'){ i++; eat('('); const c = cond(); eat(')'); return {k:'while', c, b:block()}; }
    if(t==='free'){ i++; eat('('); const e = expr(); eat(')'); eat(';'); return {k:'free', e, s:`free(${etext(e)});`}; }
    if(t==='{'){ return {k:'blk', b:block()}; }
    const l = expr(); eat('='); const r = expr(); eat(';'); return {k:'set', l, r, s:`${etext(l)} = ${etext(r)};`};
  }
  const prog = []; while(i < tk.length) prog.push(stmt()); return prog;
}
function runC(prog, init, cap=80){
  const st = clone(init), snaps = [{st:clone(st), s:'初始状态', hot:null}];
  const nm = id => id==null ? 'NULL' : st.nodes[id].lab;
  function ev(e){
    if(e[0]==='NULL') return null;
    if(!(e[0] in st.vars)) throw new Error(`变量 ${e[0]} 没定义`);
    let v = st.vars[e[0]];
    for(let k=1;k<e.length;k++){
      if(v==null) throw new Error(`${e.slice(0,k).join('->')} 是 NULL，不能再取 ->${e[k]}（空指针，程序崩溃）`);
      if(st.nodes[v].freed) throw new Error(`${e.slice(0,k).join('->')} 指向已释放的结点`);
      v = st.nodes[v].f[e[k]] ?? null;
    }
    return v;
  }
  function evc(c){ if(c.not) return !evc(c.not); if(c.bin) return c.bin==='&&' ? evc(c.l)&&evc(c.r) : evc(c.l)||evc(c.r); const a = ev(c.a), b = ev(c.b); return c.op==='==' ? a===b : a!==b; }
  function exec(list){
    for(const s of list){
      if(snaps.length > cap) throw new Error('步数太多，停下（可能死循环）');
      if(s.k==='set'){
        const v = ev(s.r);
        if(s.l.length===1){ st.vars[s.l[0]] = v; snaps.push({st:clone(st), s:s.s, hot:{v:s.l[0]}, msg:`${s.l[0]} 指向 ${nm(v)}`}); }
        else { const n = ev(s.l.slice(0,-1)); if(n==null) throw new Error(`${s.l.slice(0,-1).join('->')} 是 NULL，不能赋值`); const f = s.l[s.l.length-1];
          st.nodes[n].f[f] = v; snaps.push({st:clone(st), s:s.s, hot:{n, f}, msg:`${nm(n)}.${f} 改为指向 ${nm(v)}`}); }
      } else if(s.k==='free'){ const v = ev(s.e); if(v!=null) st.nodes[v].freed = 1; snaps.push({st:clone(st), s:s.s, hot:{free:v}, msg:`释放 ${nm(v)}`}); }
      else if(s.k==='if'){ const r = evc(s.c); snaps.push({st:clone(st), s:`if (${s.c.s})`, msg:`条件为${r?'真':'假'}`}); exec(r ? s.y : (s.n||[])); }
      else if(s.k==='while'){ for(;;){ const r = evc(s.c); snaps.push({st:clone(st), s:`while (${s.c.s})`, msg:r?'条件为真，进入循环体':'条件为假，退出循环'}); if(!r) break; exec(s.b); } }
      else if(s.k==='blk') exec(s.b);
    }
  }
  try{ exec(prog); }catch(e){ snaps.push({st:clone(st), s:'✗ 出错', err:e.message}); }
  return snaps;
}
const FSTY = {next:{side:-1, c:'var(--c0)'}, link:{side:-1, c:'var(--c0)'}, p1:{side:-1, c:'var(--c0)'}, prev:{side:1, c:'var(--c1)'}, p2:{side:1, c:'var(--c2)'}};
function drawLinks(sn, P){
  const st = sn.st, ids = Object.keys(st.nodes), X = id => 30 + st.nodes[id].x*96, Y = id => 70 + st.nodes[id].y*92;
  const W = 60 + Math.max(...ids.map(id=>st.nodes[id].x))*96 + 40, H = 70 + Math.max(...ids.map(id=>st.nodes[id].y))*92 + 70;
  const am = mid(); let svg = arrowDefs(am), labs = {};
  for(const [v, id] of Object.entries(st.vars)) if(id!=null) (labs[id] = labs[id]||[]).push(v);
  ids.forEach(id=>{ const N = st.nodes[id];
    Object.entries(N.f).forEach(([f, to])=>{
      const sty = FSTY[f] || {side:-1, c:'var(--ink2)'}, hot = sn.hot && sn.hot.n===id && sn.hot.f===f, cls = `class="lk${hot?' hot':''}" style="stroke:${hot?'var(--accent)':sty.c}"`;
      const x0 = X(id), y0 = Y(id), dy = sty.side*7;
      if(to==null){ svg += Tx(x0 + (sty.side<0?27:-27), y0 + dy + 4, '∧', 'middle', 'dim'); return; }
      const x1 = X(to), y1 = Y(to);
      if(to===id){ svg += `<path d="M${x0-8},${y0+sty.side*13} C${x0-26},${y0+sty.side*48} ${x0+26},${y0+sty.side*48} ${x0+8},${y0+sty.side*13}" ${cls} fill="none" marker-end="url(#${am})"/>`; return; }
      if(y0===y1 && Math.abs(x1-x0)<100 && Math.sign(x1-x0)===-sty.side){ const s = Math.sign(x1-x0); svg += `<line x1="${x0+s*23}" y1="${y0+dy}" x2="${x1-s*24}" y2="${y1+dy}" ${cls} marker-end="url(#${am})"/>`; return; }
      if(y0!==y1){ const o2 = sty.side*6; svg += `<line x1="${x0+o2}" y1="${y0+(y1>y0?13:-13)}" x2="${x1+o2+(x1>x0?-10:x1<x0?10:0)}" y2="${y1+(y1>y0?-14:14)}" ${cls} marker-end="url(#${am})"/>`; return; }
      const h = 26 + Math.abs(x1-x0)/96*10, sx = x0 + (x1>x0?8:-8), ex = x1 + (x1>x0?-8:8);
      svg += `<path d="M${sx},${y0+sty.side*13} C${sx},${y0+sty.side*(13+h)} ${ex},${y1+sty.side*(13+h)} ${ex},${y1+sty.side*14}" ${cls} fill="none" marker-end="url(#${am})"/>`;
    });
  });
  ids.forEach(id=>{ const N = st.nodes[id], x = X(id), y = Y(id), hot = sn.hot && (sn.hot.n===id || sn.hot.free===id);
    svg += `<rect x="${x-22}" y="${y-13}" width="44" height="26" rx="4" class="nd${N.head?' sw':''}${N.freed?' freed':''}${hot?' hot':''}"/>` + Tx(x, y+4, N.lab, 'middle', 'nm');
    if(N.freed) svg += Tx(x+24, y-10, '✗', 'middle', 'bad');
    (labs[id]||[]).forEach((v,k)=>{ const hv = sn.hot && sn.hot.v===v; svg += Tx(x - 18 + k*16, y - 44 - (N.y?0:0), v, 'middle', hv?'acc vb':'vb'); });
    if(labs[id]) svg += `<line x1="${x}" y1="${y-40}" x2="${x}" y2="${y-15}" class="vptr"/>`;
  });
  const nul = Object.entries(st.vars).filter(([,id])=>id==null).map(([v])=>v);
  if(nul.length) svg += Tx(8, H-8, nul.join('、') + ' = NULL', 'start', 'dim');
  return svgWrap(W, H, svg);
}
const LP = [
  {name:'2016-2 D 双向循环链表删 p', code:'p->next->prev = p->prev;\np->prev->next = p->next;\nfree(p);', fields:['next','prev'],
    nodes:[['L','头',0,0,1],['a','a',1,0],['b','b',2,0],['c','c',3,0]], ring:1, vars:{L:'L', p:'b'}},
  {name:'2016-2 A（错）', code:'p->next->prev = p->prev;\np->prev->next = p->prev;\nfree(p);', fields:['next','prev'],
    nodes:[['L','头',0,0,1],['a','a',1,0],['b','b',2,0],['c','c',3,0]], ring:1, vars:{L:'L', p:'b'}},
  {name:'2023-2 C 双链表 p 后插 s', code:'s->next = p->next;\np->next = s;\ns->prev = s->next->prev;\ns->next->prev = s;', fields:['next','prev'],
    nodes:[['a','a',0,0],['p','b',1,0],['c','c',2.6,0],['d','d',3.6,0],['s','s',1.8,1]], chain:['a','p','c','d'], vars:{p:'p', s:'s'}},
  {name:'2024-1 把 q 摘下来插到表头', code:'q = p->next;\np->next = q->next;\nq->next = h->next;\nh->next = q;', fields:['next'],
    nodes:[['h','头',0,0,1],['a1','a1',1,0],['a2','a2',2,0],['a3','a3',3,0],['a4','a4',4,0]], chain:['h','a1','a2','a3','a4'], vars:{h:'h', p:'a2', q:null}},
  {name:'2021-1 D 循环单链表只剩 1 个元素', code:'q = h->next;\nh->next = q->next;\nif (p == q) p = h;\nfree(q);', fields:['next'],
    nodes:[['h','头',0,0,1],['x','x',1,0]], ring:1, vars:{h:'h', p:'x', q:null}},
  {name:'2021-1 D 有 3 个元素', code:'q = h->next;\nh->next = q->next;\nif (p == q) p = h;\nfree(q);', fields:['next'],
    nodes:[['h','头',0,0,1],['x','x',1,0],['y','y',2,0],['z','z',3,0]], ring:1, vars:{h:'h', p:'z', q:null}},
  {name:'2026-2 D 每个结点 p2 指向“后继的后继”', code:'while (cu != NULL) {\n    if (cu->p1 != NULL) cu->p2 = cu->p1->p1;\n    else cu->p2 = NULL;\n    cu = cu->p1;\n}', fields:['p1','p2'],
    nodes:[['a','a',0,0],['b','b',1,0],['c','c',2,0],['d','d',3,0]], chain:['a','b','c','d'], vars:{cu:'a'}},
  {name:'2026-2 A（错）', code:'while (cu != NULL) {\n    cu->p2 = cu->p1->p1;\n    cu = cu->p1;\n}', fields:['p1','p2'],
    nodes:[['a','a',0,0],['b','b',1,0],['c','c',2,0],['d','d',3,0]], chain:['a','b','c','d'], vars:{cu:'a'}},
];
function lpInit(P){
  const nodes = {}; P.nodes.forEach(([id, lab, x, y, head])=>{ nodes[id] = {lab, x, y, head:!!head, f:{}}; });
  const order = P.chain || P.nodes.map(n=>n[0]), nx = P.fields[0], pv = P.fields.includes('prev') ? 'prev' : null;
  order.forEach((id, i)=>{ const nxt = order[i+1] ?? (P.ring ? order[0] : null), prv = order[i-1] ?? (P.ring ? order[order.length-1] : null);
    nodes[id].f[nx] = nxt; if(pv) nodes[id].f[pv] = prv; if(P.fields.includes('p2')) nodes[id].f.p2 = null; });
  P.nodes.forEach(([id])=>{ if(!order.includes(id)){ nodes[id].f[nx] = null; if(pv) nodes[id].f[pv] = null; } });
  return {nodes, vars:{...P.vars}};
}
VIZ.linkop = function(el, o){
  let pi = o.preset ?? 0, code = LP[pi].code, st = 0;
  function draw(){
    const P = LP[pi]; let snaps, perr = '';
    try{ snaps = runC(parseC(code), lpInit(P)); }catch(e){ perr = e.message; snaps = [{st:lpInit(P), s:'初始状态'}]; }
    st = Math.min(st, snaps.length-1); const sn = snaps[st];
    el.innerHTML = `<div class="vt">链表指针：一句一句执行 <small>上方箭头 = ${P.fields[0]}${P.fields[1]?`，下方箭头 = ${P.fields[1]}`:''}；∧ = NULL</small></div>
      ${o.lite?'':presetBar(LP, pi)}
      ${drawLinks(sn, P)}
      ${stepBar(st, snaps.length-1)}
      <div class="calc ${sn.err?'badc':''}">${sn.err?`<b>✗ ${esc(sn.err)}</b>`:`<code>${esc(sn.s)}</code>${sn.msg?' → '+esc(sn.msg):''}`}</div>
      <details class="params"${el._pOpen?' open':''}><summary>改代码（支持赋值、free、if/else、while）</summary><textarea name="code" rows="5" spellcheck="false" class="dscodein">${esc(code)}</textarea>${perr?`<div class="badc">${esc(perr)}</div>`:''}</details>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; code = LP[v].code; st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else if(k==='code'){ code = v; st = 0; } draw(); });
  draw();
};
/* 题图：两个单词共享后缀的链表（Y 形） */
DSFIG.ylist = function({a, b, c, na, nb, p, note}){
  const am = mid(), gx = 54, L = Math.max(a.length, b.length), W = 70 + (L + c.length)*gx + 40;
  let svg = arrowDefs(am);
  const box = (x, y, t) => `<rect x="${x-19}" y="${y-13}" width="38" height="26" rx="3" class="nd"/>` + Tx(x, y+4, t, 'middle', 'nm');
  const row = (word, y, name) => { const x0 = 70 + (L - word.length)*gx; svg += Tx(x0 - 46, y+4, name, 'end', 'nm') + `<line x1="${x0-42}" y1="${y}" x2="${x0-38}" y2="${y}" class="ln" marker-end="url(#${am})"/>`;
    svg += `<rect x="${x0-38}" y="${y-13}" width="20" height="26" class="nd sw"/>`;
    [...word].forEach((ch,i)=>{ const x = x0 + i*gx + 8; svg += box(x, y, ch) + `<line x1="${x+19}" y1="${y}" x2="${x+gx-19}" y2="${i===word.length-1?78:y}" class="ln" marker-end="url(#${am})"/>`; }); };
  row(a, 30, na); row(b, 126, nb);
  [...c].forEach((ch,i)=>{ const x = 70 + (L+i)*gx + 8 + 2; svg += box(x, 78, ch) + (i<c.length-1?`<line x1="${x+19}" y1="78" x2="${x+gx-19}" y2="78" class="ln" marker-end="url(#${am})"/>`:Tx(x+28, 82, '∧', 'middle')); if(i===0&&p) svg += Tx(x, 112, p, 'middle', 'acc'); });
  return svgWrap(W, 156, svg, note);
};

/* ================= 第2章（大题）· 算法逐步跟踪：数组 / 链表 + 指针 ================= */
/* 每个预设 gen(输入) 返回步骤数组：{rows:[{name, kind:'arr'|'list', v:[…], ptr:{名:下标}, hi:{下标:'cur'|'ok'|'bad'|'dim'}, base}], vars:{…}, msg} */
const S = (rows, vars, msg) => ({rows:clone(rows), vars:{...vars}, msg});
const AP = [
  {name:'2009-42 倒数第 k 个结点', inputs:[['链表','3,8,1,6,9,4,7'],['k','3']], gen([L, K]){
    const k = +K[0] || 1, out = [], n = L.length; let p = 0, q = 0, count = 0;
    const R = () => [{name:'list', kind:'list', v:L, ptr:{p, q}, hi:{[q]:'ok'}}];
    out.push(S(R(), {count, k}, 'p、q 都指向第一个结点，count = 0'));
    while(p < n){ if(count < k){ count++; p++; out.push(S(R(), {count, k}, `count < k：只有 p 走，count = ${count}`)); }
      else { q++; p++; out.push(S(R(), {count, k}, 'count = k：p、q 一起走一步（两者始终相差 k 个结点）')); } }
    out.push(S([{name:'list', kind:'list', v:L, ptr:{q}, hi:{[q]:'ok'}}], {count, k}, count<k ? '链表不足 k 个结点 → 返回 0' : `p 走到 NULL，q 就是倒数第 ${k} 个：输出 ${L[q]}，返回 1`));
    return out; }},
  {name:'2010-42 循环左移 p 位（三次逆置）', inputs:[['R','a,b,c,d,e,f,g,h'],['p','3']], gen([R, Pp]){
    const a = R.slice(), n = a.length, p = ((+Pp[0]||0) % n + n) % n, out = [];
    const seg = (l, r, i, j, t) => [{name:'R', kind:'arr', v:a, ptr:{i, j}, hi:Object.fromEntries(a.map((_,x)=>[x, x>=l&&x<=r?(x===i||x===j?'cur':''):'dim']))}];
    out.push(S(seg(0, n-1), {n, p}, `把 R 看成 AB：A = 前 ${p} 个，B = 后 ${n-p} 个；目标 BA`));
    for(const [l, r, t] of [[0, p-1, '① 逆置 A'], [p, n-1, '② 逆置 B'], [0, n-1, '③ 整体逆置']]){
      let i = l, j = r; out.push(S(seg(l, r, i, j), {n, p}, `${t}：reverse(${l}, ${r})`));
      while(i < j){ [a[i], a[j]] = [a[j], a[i]]; out.push(S(seg(l, r, i, j), {n, p}, `${t}：交换 R[${i}] 和 R[${j}]`)); i++; j--; }
    }
    out.push(S([{name:'R', kind:'arr', v:a, hi:{}}], {n, p}, '完成：时间 O(n)，空间 O(1)'));
    return out; }},
  {name:'2011-42 两个等长升序序列的中位数', inputs:[['A','11,13,15,17,19'],['B','2,4,6,8,20']], gen([A, B]){
    const n = Math.min(A.length, B.length), out = []; let s1 = 0, d1 = n-1, s2 = 0, d2 = n-1;
    const R = (m1, m2) => [{name:'A', kind:'arr', v:A.slice(0,n), ptr:{s1, d1, ...(m1!=null?{m1}:{})}, hi:Object.fromEntries(A.slice(0,n).map((_,x)=>[x, x<s1||x>d1?'dim':x===m1?'cur':'']))},
      {name:'B', kind:'arr', v:B.slice(0,n), ptr:{s2, d2, ...(m2!=null?{m2}:{})}, hi:Object.fromEntries(B.slice(0,n).map((_,x)=>[x, x<s2||x>d2?'dim':x===m2?'cur':'']))}];
    out.push(S(R(), {}, '分别看 A、B 的中位数 a、b'));
    let guard = 0;
    while((s1 !== d1 || s2 !== d2) && guard++ < 40){
      const m1 = (s1+d1) >> 1, m2 = (s2+d2) >> 1;
      if(A[m1] === B[m2]){ out.push(S(R(m1, m2), {a:A[m1], b:B[m2]}, `a = b = ${A[m1]}，就是中位数`)); return out; }
      if(A[m1] < B[m2]){ const odd = (s1+d1)%2===0; out.push(S(R(m1, m2), {a:A[m1], b:B[m2]}, `a < b：中位数在 a、b 之间 → 舍 A 的较小一半、B 的较大一半（${odd?'个数为奇数，保留中点':'个数为偶数，A 连中点一起舍'}）`));
        if(odd){ s1 = m1; d2 = m2; } else { s1 = m1+1; d2 = m2; } }
      else { const odd = (s2+d2)%2===0; out.push(S(R(m1, m2), {a:A[m1], b:B[m2]}, `a > b：舍 A 的较大一半、B 的较小一半（${odd?'个数为奇数，保留中点':'个数为偶数，B 连中点一起舍'}）`));
        if(odd){ d1 = m1; s2 = m2; } else { d1 = m1; s2 = m2+1; } }
      out.push(S(R(), {}, `两边各剩 ${d1-s1+1} 个，长度仍相等`));
    }
    out.push(S(R(), {}, `各剩 1 个：较小者 ${Math.min(A[s1], B[s2])} 就是中位数。每轮规模减半 → O(log₂n)，空间 O(1)`));
    return out; }},
  {name:'2013-41 主元素（候选 + 计数）', inputs:[['A','0,5,5,3,5,7,5,5']], gen([A]){
    const out = [], n = A.length; let c = A[0], cnt = 1;
    const R = i => [{name:'A', kind:'arr', v:A, ptr:{i}, hi:{[i]:'cur'}}];
    out.push(S(R(0), {候选:c, count:cnt}, '① 第一个数作候选 c，count = 1'));
    for(let i=1;i<n;i++){
      let m;
      if(A[i]===c){ cnt++; m = `${A[i]} == c → count + 1`; }
      else if(cnt > 0){ cnt--; m = `${A[i]} ≠ c 且 count > 0 → count − 1（一个 c 和一个“别的数”互相抵消）`; }
      else { c = A[i]; cnt = 1; m = `count 已是 0 → 换 ${A[i]} 当候选，count = 1`; }
      out.push(S(R(i), {候选:c, count:cnt}, m));
    }
    const m = A.filter(x=>x===c).length;
    out.push(S([{name:'A', kind:'arr', v:A, hi:Object.fromEntries(A.map((x,i)=>[i, x===c?'ok':'dim']))}], {候选:c, 出现:m, 'n/2':n/2},
      m > n/2 ? `② 再扫一遍数 c 出现几次：${m} > n/2 → 主元素是 ${c}` : `② 再扫一遍：${c} 只出现 ${m} 次，不超过 n/2 → 没有主元素，输出 −1`));
    return out; }},
  {name:'2018-41 未出现的最小正整数', inputs:[['A','-5,3,2,3']], gen([A]){
    const n = A.length, B = Array(n).fill(0), out = [], lab = B.map((_,i)=>'B['+i+']');
    const R = (i, hiB) => [{name:'A', kind:'arr', v:A, ptr:i!=null?{i}:{}, hi:i!=null?{[i]:'cur'}:{}}, {name:'B（是否出现 1~n）', kind:'arr', v:B, base:1, hi:hiB||{}}];
    out.push(S(R(), {n}, `开一个长 n = ${n} 的标记数组 B，B[k−1] = 1 表示正整数 k 出现过；答案只可能是 1 ~ n+1`));
    A.forEach((x, i)=>{ if(x>0 && x<=n){ B[x-1] = 1; out.push(S(R(i, {[x-1]:'ok'}), {n}, `${x} 在 1~n 内 → B[${x-1}] = 1`)); } else out.push(S(R(i), {n}, `${x} ≤ 0 或 > n，不可能影响答案，跳过`)); });
    const k = B.indexOf(0);
    out.push(S(R(null, k<0?{}:{[k]:'bad'}), {n}, k<0 ? `B 全是 1 → 答案 n+1 = ${n+1}` : `从左扫 B，第一个 0 在 B[${k}] → 答案 ${k+1}`));
    return out; }},
  {name:'2020-41 三元组最小距离', inputs:[['S1','-1,0,9'],['S2','-25,-10,10,11'],['S3','2,9,17,30,41']], gen([A, B, C]){
    const out = []; let i = 0, j = 0, k = 0, best = Infinity, bt = '';
    const R = () => [{name:'S1', kind:'arr', v:A, ptr:{i}, hi:{[i]:'cur'}}, {name:'S2', kind:'arr', v:B, ptr:{j}, hi:{[j]:'cur'}}, {name:'S3', kind:'arr', v:C, ptr:{k}, hi:{[k]:'cur'}}];
    while(i < A.length && j < B.length && k < C.length){
      const a = A[i], b = B[j], c = C[k], D = Math.abs(a-b)+Math.abs(b-c)+Math.abs(c-a);
      if(D < best){ best = D; bt = `(${a}, ${b}, ${c})`; }
      const mn = Math.min(a, b, c), who = mn===a?'i':mn===b?'j':'k';
      out.push(S(R(), {D, Dmin:best, 最优:bt}, `D = 2 ×（最大 − 最小）= 2 × (${Math.max(a,b,c)} − ${mn}) = ${D}；最小的是 ${mn} → ${who}++（只有让最小值变大才可能缩短距离）`));
      if(who==='i') i++; else if(who==='j') j++; else k++;
    }
    out.push(S([{name:'S1', kind:'arr', v:A, hi:{}}, {name:'S2', kind:'arr', v:B, hi:{}}, {name:'S3', kind:'arr', v:C, hi:{}}], {Dmin:best, 最优:bt}, `有一个下标越界就结束：最小距离 ${best}，三元组 ${bt}。时间 O(n)，空间 O(1)`));
    return out; }},
  {name:'2025-41 res[i] = A[i]·A[j] 最大（j ≥ i）', inputs:[['A','1,4,-9,6']], gen([A]){
    const n = A.length, res = Array(n).fill(''), out = []; let mx = -Infinity, mn = Infinity;
    for(let i=n-1;i>=0;i--){
      mx = Math.max(mx, A[i]); mn = Math.min(mn, A[i]);
      res[i] = A[i] >= 0 ? A[i]*mx : A[i]*mn;
      out.push(S([{name:'A', kind:'arr', v:A, ptr:{i}, hi:Object.fromEntries(A.map((_,x)=>[x, x===i?'cur':x<i?'dim':'']))}, {name:'res', kind:'arr', v:res, hi:{[i]:'ok'}}], {max:mx, min:mn},
        `从右往左：A[${i}..${n-1}] 的最大 ${mx}、最小 ${mn}；A[${i}] = ${A[i]} ${A[i]>=0?'≥ 0 → 乘最大':'< 0 → 乘最小'} = ${res[i]}`));
    }
    out.push(S([{name:'A', kind:'arr', v:A, hi:{}}, {name:'res', kind:'arr', v:res, hi:{}}], {}, '一趟扫描：时间 O(n)，空间 O(1)'));
    return out; }},
  {name:'2012-42 共同后缀的起点', inputs:[['str1','l,o,a,d,i,n,g'],['str2','b,e,i,n,g'],['公共后缀长','3']], gen([X, Y, Cc]){
    const c = Math.min(+Cc[0]||0, X.length, Y.length), out = [], m = X.length, n = Y.length;
    const sh = (L) => Object.fromEntries(L.map((_,i)=>[i, i >= L.length - c ? 'ok' : '']));
    let p = 0, q = 0;
    const R = () => [{name:'str1', kind:'list', v:X, ptr:{p}, hi:{...sh(X), [p]:'cur'}, pad:Math.max(0, n-m)}, {name:'str2', kind:'list', v:Y, ptr:{q}, hi:{...sh(Y), [q]:'cur'}, pad:Math.max(0, m-n)}];
    out.push(S(R(), {m, n}, `① 先各扫一遍求长度：m = ${m}，n = ${n}（绿色 = 两条链共享的结点）`));
    while(m - p > n - q){ p++; out.push(S(R(), {m, n}, `② 长链先走 |m − n| = ${m-n} 步，让两条链“尾部对齐”`)); }
    while(n - q > m - p){ q++; out.push(S(R(), {m, n}, `② 长链先走 |m − n| = ${n-m} 步，让两条链“尾部对齐”`)); }
    while(p < m && (m - p) > c){ p++; q++; out.push(S(R(), {m, n}, '③ p、q 同步后移，直到指向同一个结点')); }
    out.push(S(R(), {m, n}, p < m ? `p == q：共同后缀从“${X[p]}”开始。时间 O(m + n)` : '没有共同后缀，返回 NULL'));
    return out; }},
  {name:'2015-41 删除绝对值重复的结点', inputs:[['链表','21,-15,-15,-7,15'],['n（|data| ≤ n）','21']], gen([L, N]){
    const n = Math.min(+N[0]||0, 40), q = Array(n+1).fill(0), out = [], keep = [];
    const R = (i, hiq) => [{name:'head', kind:'list', v:L, ptr:i!=null?{p:i}:{}, hi:Object.fromEntries(L.map((_,x)=>[x, x===i?'cur':keep.includes(x)?'':x<(i??L.length)?'bad':'']))}, {name:'q[0..n]', kind:'arr', v:q, hi:hiq||{}, small:1}];
    out.push(S(R(), {n}, `开辅助数组 q[0..${n}]，全 0；q[|x|] = 1 表示绝对值 |x| 出现过`));
    L.forEach((x, i)=>{ const a = Math.abs(x);
      if(a > n){ out.push(S(R(i), {n}, `|${x}| 超过 n，输入有误`)); return; }
      if(!q[a]){ q[a] = 1; keep.push(i); out.push(S(R(i, {[a]:'ok'}), {n}, `q[${a}] = 0 → 第一次出现，保留，q[${a}] = 1`)); }
      else out.push(S(R(i, {[a]:'bad'}), {n}, `q[${a}] = 1 → 已出现过，删除这个结点（前驱的 link 跳过它）`)); });
    out.push(S([{name:'head', kind:'list', v:keep.map(i=>L[i]), hi:{}}, {name:'q[0..n]', kind:'arr', v:q, hi:{}, small:1}], {n}, '一趟扫描：时间 O(m)，空间 O(n)'));
    return out; }},
  {name:'2019-41 重排为 a1,an,a2,an−1,…', inputs:[['L','1,2,3,4,5,6,7']], gen([L]){
    const out = [], n = L.length; let p = -1, q = -1;
    const R = () => [{name:'L', kind:'list', v:L, ptr:{...(p>=0?{p}:{}), ...(q>=0?{q}:{})}, hi:p>=0?{[p]:'cur'}:{}}];
    out.push(S(R(), {}, '① 找中间结点：p、q 从头结点出发，p 每次走 1 步，q 每次走 2 步'));
    while(q < n-1){ p++; q++; if(q < n-1) q++; out.push(S(R(), {}, q===n-1 ? `q 到了最后一个结点，p 停在中间：${L[p]}` : `p → ${L[p]}，q → ${L[q]}`)); }
    const front = L.slice(0, p+1), back = L.slice(p+1).reverse();
    out.push(S([{name:'前半', kind:'list', v:front, hi:{[p]:'cur'}}, {name:'后半（逆置后）', kind:'list', v:back, hi:{}}], {}, `② 把 p 之后的结点原地逆置（逐个头插到 p 后面），O(1) 空间`));
    const res = []; let i = 0, j = 0;
    while(i < front.length || j < back.length){
      if(i < front.length) res.push(front[i++]); if(j < back.length) res.push(back[j++]);
      out.push(S([{name:'结果', kind:'list', v:res.slice(), hi:{[res.length-1]:'ok'}}, {name:'前半剩', kind:'list', v:front.slice(i), hi:{}}, {name:'后半剩', kind:'list', v:back.slice(j), hi:{}}], {}, '③ 前半取一个、后半取一个，把后半的结点插到前半结点后面'));
    }
    out.push(S([{name:'L′', kind:'list', v:res, hi:{}}], {}, '三步都是 O(n)，整体时间 O(n)，空间 O(1)'));
    return out; }},
];
window.__ds.AP = AP;
function drawRows(rows){
  return rows.map(r=>{
    const cells = r.v.map((x,i)=>{ const h = (r.hi||{})[i]||'', ps = Object.entries(r.ptr||{}).filter(([,v])=>v===i).map(([k])=>k).join(' ');
      return `<div class="dc ${h}"><div class="dv">${esc(x===''?' ':x)}</div>${r.kind==='arr'?`<div class="di">${i+(r.base||0)}</div>`:''}<div class="dp">${esc(ps)}</div></div>${r.kind==='list'?`<span class="dla">${i===r.v.length-1?'∧':'→'}</span>`:''}`; }).join('');
    const pend = Object.entries(r.ptr||{}).filter(([,v])=>v>=r.v.length).map(([k])=>k);
    return `<div class="drow${r.small?' sm':''}"><span class="dn">${esc(r.name)}</span>${r.pad?`<span class="dpad" style="width:${r.pad*42}px"></span>`:''}${cells}${pend.length?`<div class="dc"><div class="dv nul">NULL</div><div class="dp">${esc(pend.join(' '))}</div></div>`:''}</div>`;
  }).join('');
}
VIZ.algo = function(el, o){
  let pi = o.preset ?? 0, inp = AP[pi].inputs.map(x=>x[1]), st = 0;
  function draw(){
    const P = AP[pi]; let steps;
    try{ steps = P.gen(inp.map(nums)); }catch(e){ steps = [{rows:[], vars:{}, msg:'输入有误：'+e.message}]; }
    st = Math.min(st, steps.length-1); const s = steps[st];
    el.innerHTML = `<div class="vt">算法逐步跟踪 <small>${esc(P.name)}</small></div>
      ${o.lite?'':presetBar(AP, pi)}
      ${params(el, o, P.inputs.map((x,i)=>`<label>${esc(x[0])} <input name="in${i}" value="${esc(inp[i])}" style="width:${Math.max(60, Math.min(260, inp[i].length*9+20))}px"></label>`).join(''))}
      <div class="drows">${drawRows(s.rows)}</div>
      ${Object.keys(s.vars).length?`<div class="dvars">${Object.entries(s.vars).map(([k,v])=>`<span>${esc(k)} = <b>${esc(v===Infinity?'∞':v)}</b></span>`).join('')}</div>`:''}
      ${stepBar(st, steps.length-1)}
      <div class="calc">${esc(s.msg||'')}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; inp = AP[v].inputs.map(x=>x[1]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else if(/^in\d$/.test(k)){ inp[+k[2]] = v; st = 0; } draw(); });
  draw();
};
DS.drawRows = drawRows;

/* ================= 第4章 · KMP：next / nextval 与匹配过程 ================= */
function kmpTabs(t){
  const m = t.length, next = Array(m).fill(-1), nv = Array(m).fill(-1), pm = Array(m).fill(0);
  for(let i=1;i<m;i++){ let k = pm[i-1]; while(k>0 && t[i]!==t[k]) k = pm[k-1]; if(t[i]===t[k]) k++; pm[i] = k; }
  for(let j=1;j<m;j++) next[j] = pm[j-1];
  for(let j=1;j<m;j++) nv[j] = t[next[j]]===t[j] ? nv[next[j]] : next[j];
  return {next, nv, pm};
}
const KP = [
  {name:'2019-9 数比较次数', s:'abaabaabcabaabc', t:'abaabc', use:'next'},
  {name:'2015-8 第一次失配后 i、j', s:'abaabaabacacaabaabcc', t:'abaabc', use:'next', stopAt:1},
  {name:'2024-6 nextval 最大右滑', s:'aabaacaabaab', t:'aabaab', use:'nv', slide:1},
  {name:'例：nextval 少比较', s:'aaabaaaab', t:'aaaab', use:'nv'},
];
VIZ.kmp = function(el, o){
  let pi = o.preset ?? 0, s = clone(KP[pi]);
  function draw(){
    const t = s.t.slice(0, 20), S2 = s.s.slice(0, 40), {next, nv, pm} = kmpTabs(t), A = s.use==='nv' ? nv : next;
    const trips = []; let i = 0, j = 0, cur = null, total = 0, found = -1;
    while(i < S2.length && j < t.length){
      if(j === -1){ i++; j = 0; cur = null; continue; }
      if(!cur){ cur = {off:i-j, cmp:[]}; trips.push(cur); }
      const ok = S2[i]===t[j]; cur.cmp.push([i, j, ok]); total++;
      if(ok){ i++; j++; } else { cur.fail = [i, j, A[j]]; j = A[j]; cur = null; if(s.stopAt && trips.length>=s.stopAt) break; }
    }
    if(j >= t.length) found = i - t.length;
    const cell = (c, cls) => `<span class="kc ${cls||''}">${esc(c)}</span>`;
    const tripHtml = trips.map((tr, k)=>{
      const m = new Map(tr.cmp.map(([ii, jj, ok])=>[ii, ok?'ok':'bad']));
      return `<div class="krow"><span class="kl">第 ${k+1} 趟 · 比 ${tr.cmp.length} 次</span><div class="kline">${[...S2].map((c, x)=>cell(c, m.get(x)?'s':'dim')).join('')}</div>
        <div class="kline">${[...S2].map((_, x)=>{ const jj = x - tr.off; return jj>=0 && jj<t.length ? cell(t[jj], m.get(x)||'') : cell(' ', 'e'); }).join('')}</div>
        ${tr.fail?`<div class="kmsg">主串 i = ${tr.fail[0]}、模式 j = ${tr.fail[1]} 失配 → i 不动，j = ${s.use==='nv'?'nextval':'next'}[${tr.fail[1]}] = ${tr.fail[2]}${tr.fail[2]===-1?'（−1：i、j 都后移一位，模式串从头开始）':''}，模式串右滑 ${tr.fail[1]-tr.fail[2]} 位</div>`:''}</div>`; }).join('');
    el.innerHTML = `<div class="vt">KMP：主串指针 i 不回退 <small>下标从 0 开始（教材从 1 开始时 next 全部 +1）</small></div>
      ${o.lite?'':presetBar(KP, pi)}
      ${params(el, o, `<label>主串 <input name="s" value="${esc(s.s)}" style="width:220px"></label><label>模式串 <input name="t" value="${esc(s.t)}" style="width:110px"></label>${seg('use', [['next','用 next'],['nv','用 nextval']], s.use)}`)}
      <table class="st kt"><tr><th>j</th>${[...t].map((_,j)=>`<td>${j}</td>`).join('')}</tr>
        <tr><th>模式</th>${[...t].map(c=>`<td><b>${esc(c)}</b></td>`).join('')}</tr>
        <tr><th>PM（前 j+1 个字符的最长相等前后缀）</th>${pm.map(x=>`<td>${x}</td>`).join('')}</tr>
        <tr><th>next[j]（= PM 右移一位，首位 −1）</th>${next.map(x=>`<td${s.use==='next'?' class="on"':''}>${x}</td>`).join('')}</tr>
        <tr><th>nextval[j]（t[j] = t[next[j]] 时再往前跳）</th>${nv.map(x=>`<td${s.use==='nv'?' class="on"':''}>${x}</td>`).join('')}</tr>
        ${s.slide?`<tr><th>在 j 失配时右滑 j − nextval[j]</th>${nv.map((x,j)=>`<td>${j-x}</td>`).join('')}</tr>`:''}</table>
      <div class="kmp">${tripHtml}</div>
      <div class="calc">${s.stopAt?'只看到第一次失配为止。':`共比较 <b>${total}</b> 次；${found>=0?`在主串下标 ${found} 处匹配成功`:'没有匹配成功'}。`}${s.slide?` 最长右滑 = max(j − nextval[j]) = <b>${Math.max(...nv.map((x,j)=>j-x))}</b>。`:''}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(KP[v]); } else s[k] = v; draw(); });
  draw();
};
})();

/* ================= 第3章 · 栈、队列、表达式、特殊矩阵 ================= */
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire} = window.__vizco;
const {clone, Tx, stepBar, stepTo, svgWrap, arrowDefs, mid, drawRows} = window.__ds;
const items = s => String(s).split(/[\s,，、]+/).filter(Boolean);

/* ---------- 出栈序列：贪心模拟（能弹就弹，否则继续压） ---------- */
function simStack(inp, out, mode, limit){
  const st = [], res = [], steps = [], ops = []; let i = 0, maxD = 0, run = 0, why = '';
  const snap = m => steps.push({st:st.slice(), q:inp.slice(i), res:res.slice(), m});
  snap('开始');
  for(const t of out){
    if(!inp.includes(t)){ why = `${t} 不在入栈序列里`; break; }
    if(mode==='q'){
      while(st[st.length-1]!==t && inp[i]!==t && inp.indexOf(t) >= i){ st.push(inp[i]); i++; ops.push('②'); maxD = Math.max(maxD, st.length); snap(`② ${st[st.length-1]} 出队后入栈`); }
      if(st[st.length-1]===t){ st.pop(); res.push(t); ops.push('③'); snap(`③ ${t} 出栈并输出`); }
      else if(inp[i]===t){ i++; res.push(t); ops.push('①'); snap(`① ${t} 出队直接输出`); }
      else { why = `${t} 已被压在栈里 ${st[st.length-1]} 的下面，取不出来`; break; }
      continue;
    }
    while(st[st.length-1]!==t && inp.indexOf(t) >= i){ st.push(inp[i]); i++; ops.push('入'); run = 0; maxD = Math.max(maxD, st.length); snap(`${st[st.length-1]} 入栈`); }
    if(st[st.length-1]===t){ st.pop(); res.push(t); ops.push('出'); run++; snap(`${t} 出栈`);
      if(limit && run > limit){ why = `这里连续第 ${run} 次出栈，超过题目允许的 ${limit} 次`; break; } }
    else { why = `要出 ${t}，但栈顶是 ${st[st.length-1]}，${t} 被压在下面`; break; }
  }
  return {ok:!why, why, steps, ops, maxD};
}
function allSeqs(inp){
  const out = [], n = inp.length;
  (function go(i, st, res){ if(res.length===n){ out.push(res.slice()); return; }
    if(st.length){ const x = st.pop(); res.push(x); go(i, st, res); res.pop(); st.push(x); }
    if(i < n){ st.push(inp[i]); go(i+1, st, res); st.pop(); } })(0, [], []);
  return out;
}
const SQ = [
  {name:'2009-2 栈容量至少几', inp:'a b c d e f g', cands:'b d c f e a g', mode:'s', limit:0},
  {name:'2010-1 不许连续 3 次出栈', inp:'a b c d e f', cands:'d c e b f a\nc b d a e f\nb c a e f d\na f e d c b', mode:'s', limit:2},
  {name:'2011-2 以 d 开头的有几个', inp:'a b c d e', cands:'', pat:'d', mode:'s', limit:0},
  {name:'2013-2 p2 = 3 时 p3 的取值', inp:'1 2 3 4 5 6', cands:'', pat:'? 3 ?', mode:'s', limit:0},
  {name:'2018-2 队列 + 栈', inp:'1 2 3 4 5 6', cands:'1 2 5 6 4 3\n2 3 4 5 6 1\n3 4 5 6 1 2\n6 5 4 3 2 1', mode:'q', limit:0},
  {name:'2020-2 只出了 3 个', inp:'a b c d e', cands:'b c e', mode:'s', limit:0},
  {name:'2026-42 (1)', inp:'1 2 3 4 5 6 7 8 9', cands:'2 3 1 6 4 7 5 8 9\n2 3 1 4 6 5 7 8 9', mode:'s', limit:0},
  {name:'2026-42 (3) n=4 以 2 开头', inp:'1 2 3 4', cands:'', pat:'2', mode:'s', limit:0},
];
VIZ.stackseq = function(el, o){
  let pi = o.preset ?? 0, s = clone(SQ[pi]), sel = 0, st = 0;
  function draw(){
    const inp = items(s.inp).slice(0, 12), C = String(s.cands).split('\n').map(items).filter(x=>x.length);
    let h = `<div class="vt">${s.mode==='q'?'队列 Q → 栈 S → 输出':'出栈序列'}：贪心模拟 <small>要出的正好在栈顶 → 出；否则继续${s.mode==='q'?'出队入栈':'入栈'}；要出的被压在下面 → 不可能</small></div>
      ${o.lite?'':presetBar(SQ, pi)}
      ${params(el, o, `<label>入栈次序 <input name="inp" value="${esc(s.inp)}" style="width:150px"></label>
        <label>不许连续出栈超过 <input type="number" name="limit" value="${s.limit}" style="width:44px"> 次（0 = 不限）</label>
        <label>枚举：前缀 / 模式（? 表示任意） <input name="pat" value="${esc(s.pat||'')}" style="width:90px"></label>
        <label style="width:100%">候选出栈序列（每行一个）<textarea name="cands" rows="3" style="width:100%">${esc(s.cands)}</textarea></label>`)}`;
    if(C.length){
      const R = C.map(c=>simStack(inp, c, s.mode, +s.limit||0));
      sel = Math.min(sel, C.length-1);
      if(C.length > 1) h += `<table class="st"><tr><th>候选（点一下看过程）</th><th>结果</th><th>原因 / 操作</th></tr>${C.map((c,k)=>`<tr${k===sel?' class="on"':''}><td><button class="lnkb" data-sel="${k}">${esc(c.join(','))}</button></td><td>${R[k].ok?'<b class="okc">✓ 可以</b>':'<b class="badc">✗ 不可能</b>'}</td><td style="text-align:left">${R[k].ok?esc(R[k].ops.join(' ')):esc(R[k].why)}</td></tr>`).join('')}</table>`;
      const r = R[sel], S = r.steps; st = Math.min(st, S.length-1); const x = S[st];
      h += `<div class="drows">${drawRows([{name:s.mode==='q'?'队列 Q（左为队头）':'还没入栈', kind:'arr', v:x.q.length?x.q:['—'], hi:{}},
        {name:'栈（底 → 顶）', kind:'arr', v:x.st.length?x.st:[' '], hi:x.st.length?{[x.st.length-1]:'cur'}:{}},
        {name:'已输出', kind:'arr', v:x.res.length?x.res:[' '], hi:x.res.length?{[x.res.length-1]:'ok'}:{}}])}</div>
        ${stepBar(st, S.length-1)}
        <div class="calc">${esc(x.m)}${st===S.length-1?`<br>${r.ok?`<b class="okc">✓ 能得到</b>，栈里最多同时有 <b>${r.maxD}</b> 个元素（容量至少 ${r.maxD}）；操作：${esc(r.ops.join(' '))}`:`<b class="badc">✗ ${esc(r.why)}</b>`}`:''}</div>`;
    }
    if(s.pat){
      const pat = items(s.pat), all = allSeqs(inp.slice(0, 9)), hit = all.filter(q=>pat.every((p,k)=>p==='?'||q[k]===p));
      const qs = pat.map((p,k)=>p==='?'?k:-1).filter(k=>k>=0 && pat.slice(0,k).some(x=>x!=='?'));
      h += `<div class="calc">${Math.min(inp.length,9)} 个元素的合法出栈序列共 <b>${all.length}</b> 个（卡特兰数 ${tex('\\dfrac{1}{n+1}C_{2n}^{n}')}）；符合 “${esc(pat.join(','))}${pat.length<inp.length?',…':''}” 的有 <b>${hit.length}</b> 个${qs.map(k=>{ const V = [...new Set(hit.map(q=>q[k]))].sort(); return `；第 ${k+1} 个位置可能取 <b>${V.join('、')}</b>（${V.length} 种）`; }).join('')}：</div>
        <div class="seqs">${hit.slice(0, 42).map(q=>`<code>${esc(q.join(''))}</code>`).join(' ')}${hit.length>42?' …':''}</div>`;
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(SQ[v]); sel = 0; st = 0; } else if(k==='__step') st = stepTo(st, v, 99); else { s[k] = v; st = 0; } draw(); });
  el.addEventListener('click', e=>{ const b = e.target.closest('[data-sel]'); if(b){ sel = +b.dataset.sel; st = 0; draw(); } });
  draw();
};

/* ---------- 受限双端队列 / 多条轨道 ---------- */
function dequeCan(inp, out, kind){
  // kind 'out'：两端都能入，只从左端出；'in'：只从右端入，两端都能出
  const seen = new Set(), Q = [[0, [], 0, []]];
  while(Q.length){
    const [i, d, k, path] = Q.shift(); if(k===out.length) return path;
    const kk = i+'|'+d.join(',')+'|'+k; if(seen.has(kk)) continue; seen.add(kk);
    const t = out[k];
    if(d[0]===t) Q.push([i, d.slice(1), k+1, [...path, `${t} 左出`]]);
    if(kind==='in' && d.length>1 && d[d.length-1]===t) Q.push([i, d.slice(0,-1), k+1, [...path, `${t} 右出`]]);
    if(i < inp.length){
      Q.push([i+1, [...d, inp[i]], k, [...path, `${inp[i]} 右入`]]);
      if(kind==='out' && d.length) Q.push([i+1, [inp[i], ...d], k, [...path, `${inp[i]} 左入`]]);
    }
  }
  return null;
}
function tracks(seq){
  const T = [], log = [];
  seq.forEach(x=>{ let best = -1; T.forEach((t,k)=>{ if(+t[t.length-1] < +x && (best<0 || +T[best][T[best].length-1] < +t[t.length-1])) best = k; });
    if(best < 0){ T.push([x]); log.push(`${x}：比每条轨道末尾的车号都小，只能新开第 ${T.length} 条`); }
    else { T[best].push(x); log.push(`${x}：接到第 ${best+1} 条后面（末尾 ${T[best][T[best].length-2]} < ${x}，选末尾最接近的）`); } });
  return {T, log};
}
const QS = [
  {name:'2010-2 两端入、一端出', kind:'out', inp:'a b c d e', cands:'b a c d e\nd b a c e\nd b c a e\ne c b a d'},
  {name:'2021-2 一端只入、另一端能入能出', kind:'out', inp:'1 2 3 4 5', cands:'5 4 3 1 2\n5 3 1 2 4\n4 2 1 3 5\n4 1 3 2 5'},
  {name:'对照：一端入、两端出', kind:'in', inp:'1 2 3 4', cands:'4 1 3 2\n4 2 1 3\n4 2 3 1\n4 1 2 3'},
  {name:'2016-3 至少几条轨道', kind:'tr', inp:'8 4 2 5 3 9 1 6 7', cands:''},
];
VIZ.qsim = function(el, o){
  let pi = o.preset ?? 0, s = clone(QS[pi]);
  function draw(){
    const inp = items(s.inp).slice(0, 10);
    let h = `<div class="vt">${s.kind==='tr'?'多条轨道（每条轨道都是一个队列）':'受限的双端队列'} <small>${s.kind==='out'?'输出受限：两端都能入，只能从左端出':s.kind==='in'?'输入受限：只能从右端入，两端都能出':'同一条轨道里车号必须前小后大，出口才能按 1~n 驶出'}</small></div>
      ${o.lite?'':presetBar(QS, pi)}
      ${params(el, o, `<label>进入次序 <input name="inp" value="${esc(s.inp)}" style="width:160px"></label>${seg('kind', [['out','两端入一端出'],['in','一端入两端出'],['tr','多条轨道']], s.kind)}
        ${s.kind==='tr'?'':`<label style="width:100%">候选输出（每行一个）<textarea name="cands" rows="3" style="width:100%">${esc(s.cands)}</textarea></label>`}`)}`;
    if(s.kind==='tr'){
      const {T, log} = tracks(inp);
      h += `<div class="drows">${drawRows(T.map((t,k)=>({name:`轨道 ${k+1}`, kind:'arr', v:t, hi:{}})))}</div>
        <div class="calc"><ol>${log.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>至少 <b>${T.length}</b> 条（= 进入次序里<b>最长递减子序列</b>的长度，这里是 ${esc(T.map(t=>t[0]).join(' > '))} 这类）</div>`;
    } else {
      const C = String(s.cands).split('\n').map(items).filter(x=>x.length);
      h += `<table class="st"><tr><th>输出序列</th><th>结果</th><th>一种做法</th></tr>${C.map(c=>{ const p = dequeCan(inp, c, s.kind);
        return `<tr><td>${esc(c.join(','))}</td><td>${p?'<b class="okc">✓ 可以</b>':'<b class="badc">✗ 不可能</b>'}</td><td style="text-align:left">${p?esc(p.join(' → ')):'所有入队 / 出队方式都试过，得不到'}</td></tr>`; }).join('')}</table>
        <div class="calc">${s.kind==='out'?'口诀：只有一端出 → <b>先入队的元素在队里一定“挨着”</b>（新来的只能贴在左边或右边）。所以第一个出队的元素之前入队的那些，出队时 2 必须紧挨 1、3 必须紧挨 {1,2} 这一块……':'口诀：只有一端入 → 队内保持入队次序，每次只能从两头取'}</div>`;
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(QS[v]); } else s[k] = v; draw(); });
  draw();
};

/* ---------- 循环队列：front / rear 两种约定 ---------- */
const CQ = [
  {name:'约定一：rear 指队尾的下一位（牺牲一个单元）', conv:'A', M:8, f:'front', r:'rear'},
  {name:'2011-3 rear 指队尾元素本身', conv:'B', M:8, f:'front', r:'rear'},
  {name:'2014-3 end1 / end2', conv:'A', M:8, f:'end1', r:'end2'},
];
VIZ.cqueue = function(el, o){
  let pi = o.preset ?? 0, s = clone(CQ[pi]), q, msg;
  function reset(){ const M = s.M; q = {a:Array(M).fill(''), front:0, rear:s.conv==='A'?0:M-1, k:0};
    msg = s.conv==='A' ? `初始 ${s.f} = ${s.r} = 0` : `初始 ${s.f} = 0、${s.r} = M − 1 = ${M-1}：第一个元素入队时 ${s.r} 先 +1 变成 0，正好存到 A[0]`; }
  const empty = () => s.conv==='A' ? q.front===q.rear : (q.rear+1)%s.M===q.front;
  const full = () => s.conv==='A' ? (q.rear+1)%s.M===q.front : (q.rear+2)%s.M===q.front;
  function op(v){
    const M = s.M;
    if(v==='enq'){ if(full()){ msg = '队满，不能再入队（还空着一格，是故意留的）'; return; } const x = String.fromCharCode(97 + q.k++ % 26);
      if(s.conv==='A'){ q.a[q.rear] = x; q.rear = (q.rear+1)%M; msg = `${x} 存到 A[${(q.rear-1+M)%M}]，然后 ${s.r} = (${s.r}+1) % M = ${q.rear}`; }
      else { q.rear = (q.rear+1)%M; q.a[q.rear] = x; msg = `先 ${s.r} = (${s.r}+1) % M = ${q.rear}，再把 ${x} 存到 A[${q.rear}]`; } }
    if(v==='deq'){ if(empty()){ msg = '队空，不能出队'; return; } const x = q.a[q.front]; q.a[q.front] = ''; q.front = (q.front+1)%M; msg = `${x} 出队，${s.f} = (${s.f}+1) % M = ${q.front}`; }
    if(v==='reset') reset();
  }
  function draw(){
    const M = s.M, R = 92, cx = 130, cy = 120, am = mid(); let svg = arrowDefs(am);
    const P = (r, a) => `${(cx+r*Math.cos(a)).toFixed(1)},${(cy+r*Math.sin(a)).toFixed(1)}`;
    for(let i=0;i<M;i++){ const a0 = (i/M)*2*Math.PI - Math.PI/2, a1 = ((i+1)/M)*2*Math.PI - Math.PI/2, r0 = R-26, r1 = R, ac = (a0+a1)/2;
      svg += `<path d="M${P(r0,a0)} L${P(r1,a0)} A${r1},${r1} 0 0 1 ${P(r1,a1)} L${P(r0,a1)} A${r0},${r0} 0 0 0 ${P(r0,a0)} z" class="nd${q.a[i]?' sw':''}"/>`;
      svg += Tx(cx+(R-13)*Math.cos(ac), cy+(R-13)*Math.sin(ac)+4, q.a[i], 'middle', 'nm') + Tx(cx+(R+12)*Math.cos(ac), cy+(R+12)*Math.sin(ac)+4, i, 'middle', 'ip'); }
    const ptr = (i, lab, k) => { const a = ((i+.5)/M)*2*Math.PI - Math.PI/2, b = a + (k?.25:-.25);
      return `<line x1="${(cx+16*Math.cos(b)).toFixed(1)}" y1="${(cy+16*Math.sin(b)).toFixed(1)}" x2="${(cx+(R-30)*Math.cos(a)).toFixed(1)}" y2="${(cy+(R-30)*Math.sin(a)).toFixed(1)}" class="ln${k?' hot':''}" marker-end="url(#${am})"/>` + Tx(cx+40*Math.cos(b), cy+40*Math.sin(b)+4, lab, 'middle', 'vb'); };
    svg += ptr(q.front, s.f, 0) + ptr(q.rear, s.r, 1);
    const len = s.conv==='A' ? `(${s.r} − ${s.f} + M) % M` : `(${s.r} − ${s.f} + 1 + M) % M`, lenV = s.conv==='A' ? (q.rear-q.front+M)%M : (q.rear-q.front+1+M)%M;
    el.innerHTML = `<div class="vt">循环队列（M = ${M}） <small>${s.conv==='A'?`${s.f} 指队头元素，${s.r} 指队尾元素的<b>下一个</b>位置`:`${s.f} 指队头元素，${s.r} 指队尾元素<b>本身</b>`}</small></div>
      ${o.lite?'':presetBar(CQ, pi)}
      <div class="dsrow">${svgWrap(260, 240, svg)}
      <div style="flex:1 1 240px">${seg('op', [['enq','入队'],['deq','出队'],['reset','清空']], '')}
      <table class="st" style="margin-top:8px"><tr><th>判断</th><th>条件</th><th>现在</th></tr>
        <tr${empty()?' class="on"':''}><td>队空</td><td><code>${s.conv==='A'?`${s.f} == ${s.r}`:`(${s.r}+1) % M == ${s.f}`}</code></td><td>${empty()?'是':'否'}</td></tr>
        <tr${full()?' class="on"':''}><td>队满</td><td><code>${s.conv==='A'?`(${s.r}+1) % M == ${s.f}`:`(${s.r}+2) % M == ${s.f}`}</code></td><td>${full()?'是':'否'}</td></tr>
        <tr><td>长度</td><td><code>${len}</code></td><td>${lenV}</td></tr></table>
      <div class="calc">${esc(msg)}<br>${s.f} = ${q.front}，${s.r} = ${q.rear}。最多存 M − 1 = ${M-1} 个：空出一格，队空和队满才不会是同一个条件</div></div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(CQ[v]); reset(); } else if(k==='op') op(v); draw(); });
  reset(); draw();
};

/* ---------- 中缀 → 后缀 / 括号匹配 ---------- */
const PR = {'+':1, '-':1, '−':1, '*':2, '×':2, '∗':2, '/':2, '÷':2};
function infix(expr){
  const st = [], out = [], rows = []; let maxD = 0;
  for(const c of expr.replace(/\s+/g,'')){
    let act;
    if(/[A-Za-z0-9]/.test(c)){ out.push(c); act = '操作数直接输出'; }
    else if(c==='('){ st.push(c); act = '“(” 直接入栈'; }
    else if(c===')'){ const p = []; while(st.length && st[st.length-1]!=='('){ const x = st.pop(); out.push(x); p.push(x); } st.pop(); act = `弹出 ${p.join('')||'（无）'}，直到“(”，括号丢掉`; }
    else if(PR[c]){ const p = []; while(st.length && PR[st[st.length-1]] >= PR[c]){ const x = st.pop(); out.push(x); p.push(x); } st.push(c); act = p.length ? `先弹出优先级 ≥ ${c} 的 ${p.join('')}，再压入 ${c}` : `栈顶比 ${c} 低（或是“(”、栈空）→ 直接压入`; }
    else continue;
    maxD = Math.max(maxD, st.length); rows.push([c, act, st.join(' '), out.join(''), st.length]);
  }
  const p = []; while(st.length){ const x = st.pop(); out.push(x); p.push(x); }
  if(p.length) rows.push(['结束', `依次弹出 ${p.join('')}`, '', out.join(''), 0]);
  return {rows, out:out.join(''), maxD};
}
function brackets(expr){
  const st = [], rows = []; let maxD = 0, err = '';
  for(const c of expr){ if('([{'.includes(c)){ st.push(c); maxD = Math.max(maxD, st.length); rows.push([c, st.join(' '), st.length]); }
    else if(')]}'.includes(c)){ const t = st.pop(); if(!err && '([{'.indexOf(t)!==')]}'.indexOf(c)) err = `${c} 与 ${t||'（空栈）'} 不匹配`; rows.push([c, st.join(' '), st.length]); } }
  if(st.length && !err) err = '还有左括号没配对';
  return {rows, maxD, err};
}
const IX = [
  {name:'2012-2 栈中最多几个', e:'a+b-a*((c+d)/e-f)+g', mode:'post', at:''},
  {name:'2014-2 扫到 f 时栈里是什么', e:'a/b+(c*d-e*f)/g', mode:'post', at:'f'},
  {name:'2024-2 x+y*(z-u)/v', e:'x+y*(z-u)/v', mode:'post', at:''},
  {name:'2025-2 D：括号最深几层', e:'[a-(b+[c*(d+e)-f]+g+h)]', mode:'br', at:''},
  {name:'2025-2 A', e:'(a+[b+(c+d)e]+f)+g-h', mode:'br', at:''},
];
VIZ.infix = function(el, o){
  let pi = o.preset ?? 0, s = clone(IX[pi]);
  function draw(){
    let h = `<div class="vt">${s.mode==='br'?'括号匹配：左括号入栈，右括号弹栈':'中缀 → 后缀：只有运算符和“(”进栈'} <small>${s.mode==='br'?'栈的最大深度 = 括号嵌套最深的层数':'压入前，先弹出所有优先级 ≥ 自己的；“(” 只在遇到“)”时才弹出'}</small></div>
      ${o.lite?'':presetBar(IX, pi)}
      ${params(el, o, `<label>表达式 <input name="e" value="${esc(s.e)}" style="width:240px"></label>${seg('mode', [['post','转后缀'],['br','括号匹配']], s.mode)}`)}`;
    if(s.mode==='br'){
      const r = brackets(s.e);
      h += `<table class="st"><tr><th>读到</th><th>栈（底 → 顶）</th></tr>${r.rows.map(x=>`<tr${x[2]===r.maxD?' class="on"':''}><td>${esc(x[0])}</td><td style="text-align:left"><code>${esc(x[1])}</code></td></tr>`).join('')}</table>
        <div class="calc">最大深度 <b>${r.maxD}</b>${r.maxD>3?'（容量为 3 的栈装不下）':''}${r.err?`；<b class="badc">${esc(r.err)}</b>`:''}</div>`;
    } else {
      const r = infix(s.e), atRow = s.at ? r.rows.findIndex(x=>x[0]===s.at) : -1;
      h += `<div class="tscroll"><table class="st"><tr><th>读到</th><th>动作</th><th>运算符栈（底 → 顶）</th><th>已输出</th></tr>${r.rows.map((x,k)=>`<tr${k===atRow||(atRow<0&&x[4]===r.maxD)?' class="on"':''}><td>${esc(x[0])}</td><td style="text-align:left">${esc(x[1])}</td><td style="text-align:left"><code>${esc(x[2])}</code></td><td style="text-align:left"><code>${esc(x[3])}</code></td></tr>`).join('')}</table></div>
        <div class="calc">后缀表达式 <b><code>${esc(r.out)}</code></b>；栈中同时最多有 <b>${r.maxD}</b> 个（“(”也算）${atRow>=0?`；扫到 ${esc(s.at)} 时栈里（底 → 顶）是 <b><code>${esc(r.rows[atRow][2])}</code></b>`:''}</div>`;
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(IX[v]); } else { s[k] = v; if(k==='e') s.at = ''; } draw(); });
  draw();
};

/* ---------- 特殊矩阵压缩存储：数“前面存了几个” ---------- */
const MX = {
  up_row:{t:'上三角按行（i ≤ j）', in:(i,j)=>i<=j},
  lo_row:{t:'下三角按行（i ≥ j）', in:(i,j)=>i>=j},
  up_col:{t:'上三角按列（i ≤ j）', in:(i,j)=>i<=j},
  lo_col:{t:'下三角按列（i ≥ j）', in:(i,j)=>i>=j},
  tri:{t:'三对角按行（|i − j| ≤ 1）', in:(i,j)=>Math.abs(i-j)<=1},
};
function mxBefore(k, n, i, j){
  const parts = [];
  if(k==='up_row'){ for(let r=1;r<i;r++) parts.push(n-r+1); return {parts, off:j-i, unit:'行'}; }
  if(k==='lo_row'){ for(let r=1;r<i;r++) parts.push(r); return {parts, off:j-1, unit:'行'}; }
  if(k==='up_col'){ for(let c=1;c<j;c++) parts.push(c); return {parts, off:i-1, unit:'列'}; }
  if(k==='lo_col'){ for(let c=1;c<j;c++) parts.push(n-c+1); return {parts, off:i-j, unit:'列'}; }
  for(let r=1;r<i;r++) parts.push(r===1?2:3); return {parts, off:j-(i===1?1:i-1), unit:'行'};
}
const MP = [
  {name:'2018-3 12 阶对称，上三角按行，m6,6', k:'up_row', n:12, i:6, j:6, sym:1, base:0},
  {name:'2020-1 10 阶对称，上三角按列，m7,2', k:'up_col', n:10, i:7, j:2, sym:1, base:0},
  {name:'2016-4 100 阶三对角按行，m30,30', k:'tri', n:100, i:30, j:30, sym:0, base:0},
];
VIZ.matidx = function(el, o){
  let pi = o.preset ?? 0, s = clone(MP[pi]);
  function draw(){
    const n = Math.max(2, Math.min(200, +s.n||2)), K = MX[s.k]; let i = Math.max(1, Math.min(n, +s.i||1)), j = Math.max(1, Math.min(n, +s.j||1)), sw = '';
    if(!K.in(i,j)){ if(+s.sym && K.in(j,i)){ sw = `m${i},${j} 不在存的那一半；对称矩阵 m${i},${j} = m${j},${i}，改查 m${j},${i}`; [i, j] = [j, i]; } else sw = `m${i},${j} 不在存储范围内（是 0 或常数，不单独存）`; }
    const ok = K.in(i,j), b = ok ? mxBefore(s.k, n, i, j) : null, sum = b ? b.parts.reduce((a,x)=>a+x, 0) : 0, idx = sum + (b?b.off:0) + (+s.base||0);
    const V = Math.min(n, 12), cs = 22, num = {}; let g = '', c0 = 0;
    if(n <= 12){ for(let a=1;a<=n;a++) for(let c=1;c<=n;c++){ const [r, cc] = s.k.endsWith('col') ? [c, a] : [a, c]; if(K.in(r,cc)) num[r+','+cc] = c0++; } }
    for(let r=1;r<=V;r++) for(let c=1;c<=V;c++){ const inn = K.in(r,c), hit = r===i && c===j, key = r+','+c;
      g += `<rect x="${20+(c-1)*cs}" y="${20+(r-1)*cs}" width="${cs-1}" height="${cs-1}" class="nd${hit?' rt':inn?' sw':''}"${inn?'':' style="opacity:.35"'}/>`;
      if(num[key]!=null) g += Tx(20+(c-1)*cs+cs/2-.5, 20+(r-1)*cs+15, num[key] + (+s.base||0), 'middle', hit?'nm':'ip'); }
    g += Tx(20+V*cs/2, 13, n<=12?'格内数字 = 一维数组下标':`只画左上角 ${V}×${V}（实际 ${n} 阶）`, 'middle', 'dim');
    el.innerHTML = `<div class="vt">特殊矩阵压缩存储：数一数它前面存了几个 <small>${esc(K.t)}；矩阵下标从 1 开始</small></div>
      ${o.lite?'':presetBar(MP, pi)}
      ${params(el, o, `<select name="k">${Object.entries(MX).map(([k,v])=>`<option value="${k}"${k===s.k?' selected':''}>${esc(v.t)}</option>`).join('')}</select>
        <label>n <input type="number" name="n" value="${s.n}" style="width:56px"></label><label>i <input type="number" name="i" value="${s.i}" style="width:50px"></label><label>j <input type="number" name="j" value="${s.j}" style="width:50px"></label>
        <label><input type="checkbox" name="sym"${+s.sym?' checked':''}> 对称矩阵</label><label>数组起始下标 <input type="number" name="base" value="${s.base}" style="width:44px"></label>`)}
      <div class="dsrow">${svgWrap(30+V*cs, 30+V*cs, g)}
      <div class="calc" style="flex:1 1 240px">${sw?`<p>${esc(sw)}</p>`:''}${ok?`<ol>
        <li>m${i},${j} 前面的整${b.unit}：${b.parts.length?(b.parts.length>8?`${b.parts.slice(0,4).join(' + ')} + … + ${b.parts.slice(-2).join(' + ')}`:b.parts.join(' + '))+` = <b>${sum}</b> 个`:'没有'}</li>
        <li>同一${b.unit}里排在它前面的：<b>${b.off}</b> 个</li>
        <li>下标 = ${sum} + ${b.off}${+s.base?` + ${s.base}`:''} = <b>${idx}</b>${s.k==='tri'?`（公式 ${tex('k=2i+j-3')} = ${2*i+j-3}）`:''}</li></ol>`:''}</div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(MP[v]); } else s[k] = typeof v==='boolean' ? (v?1:0) : v; draw(); });
  draw();
};
})();

/* 第3章题图：2019-42 循环链式队列、2016-3 火车轨道 */
(function(){
const {Tx, svgWrap, arrowDefs, mid} = window.__ds;
DSFIG.ringq = function({n, data, front, rear, note}){
  const am = mid(), gx = 76, W = 40 + n*gx, y = 70; let svg = arrowDefs(am);
  for(let i=0;i<n;i++){ const x = 30 + i*gx;
    svg += `<rect x="${x}" y="${y-14}" width="34" height="28" class="nd${data[i]?' sw':''}"/><rect x="${x+34}" y="${y-14}" width="16" height="28" class="nd"/>` + Tx(x+17, y+5, data[i]||'', 'middle', 'nm');
    if(i<n-1) svg += `<line x1="${x+42}" y1="${y}" x2="${x+gx-2}" y2="${y}" class="ln" marker-end="url(#${am})"/>`; }
  const xe = 30 + (n-1)*gx + 42;
  svg += `<path d="M${xe},${y+14} L${xe},${y+40} L${18},${y+40} L${18},${y} L${28},${y}" fill="none" class="ln" marker-end="url(#${am})"/>`;
  const lab = (i, t, up) => { const x = 30 + i*gx + 17; return Tx(x, up?y-38:y-38+(up===0?0:0), t, 'middle', 'vb') + `<line x1="${x}" y1="${y-32}" x2="${x}" y2="${y-16}" class="ln" marker-end="url(#${am})"/>`; };
  svg += front===rear ? lab(front, 'front  rear', 1) : lab(front, 'front', 1) + lab(rear, 'rear', 1);
  return svgWrap(W, 126, svg, note);
};
DSFIG.rails = function({wait, k, note}){
  const am = mid(), W = 560, H = 60 + k*34; let svg = arrowDefs(am);
  const top = 30, ys = [...Array(k)].map((_,i)=>top + 16 + i*34);
  svg += Tx(60, top-10, '入口', 'middle', 'dim') + Tx(W-50, top-10, '出口', 'middle', 'dim');
  wait.forEach((x,i)=>{ svg += `<rect x="${8+i*14}" y="${H/2-9}" width="13" height="18" class="nd"/>` + Tx(14.5+i*14, H/2+4, x, 'middle', 'ip'); });
  const xi = 8 + wait.length*14 + 8;
  ys.forEach((yy,i)=>{ svg += `<path d="M${xi},${H/2} L${xi+40},${yy} L${W-150},${yy} L${W-110},${H/2}" fill="none" class="ln"/>` + Tx(xi+120, yy-4, `轨道 ${i<k-1?i+1:'n'}`, 'middle', 'dim'); });
  svg += `<line x1="${W-110}" y1="${H/2}" x2="${W-60}" y2="${H/2}" class="ln" marker-end="url(#${am})"/>`;
  svg += Tx(W-30, H/2+4, '1 2 … 9', 'middle', 'ip');
  return svgWrap(W, H, svg, note);
};
})();

/* ================= 第5章 · 树与二叉树 ================= */
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire} = window.__vizco;
const {clone, Tx, stepBar, stepTo, svgWrap, arrowDefs, mid, drawRows} = window.__ds;
const items = s => String(s).split(/[\s,，、]+/).filter(Boolean);

/* ---------- 解析：二叉树 "a(b(,d),c)"、顺序存储 "[1,2,-1,3]"、一般树/森林 "a(b,c) d(e)" ---------- */
function parseBT(str){
  const s = String(str).replace(/\s+/g,''); let i = 0, id = 0;
  function node(){ let lab = ''; while(i < s.length && !'(),'.includes(s[i])) lab += s[i++];
    if(!lab) return null; const n = {v:lab, id:id++, l:null, r:null};
    if(s[i]==='('){ i++; n.l = node(); if(s[i]===','){ i++; n.r = node(); } if(s[i]===')') i++; }
    return n; }
  return node();
}
function arrBT(str){
  const a = String(str).replace(/[\[\]{}\s]/g,'').split(/[,，]/).filter(x=>x!==''), N = a.map((v,i)=>v==='-1'||v==='^'||v==='#' ? null : {v, id:i, l:null, r:null});
  const orph = [];
  N.forEach((n,i)=>{ if(!n) return; if(i>0 && !N[(i-1)>>1]) orph.push(i); else if(i>0){ const p = N[(i-1)>>1]; if(i%2) p.l = n; else p.r = n; } });
  return {root:N[0]||null, arr:a, orph};
}
function treeOf(str){ const t = String(str).trim(); if(/^[\[{]/.test(t)) return arrBT(t); return {root:parseBT(t), arr:null, orph:[]}; }
function parseForest(str){
  const s = String(str).replace(/\s*\(\s*/g,'(').replace(/\s*\)\s*/g,')').replace(/\s*,\s*/g,','); let i = 0, id = 0;
  function node(){ let lab = ''; while(i < s.length && !'(), ;'.includes(s[i])) lab += s[i++];
    if(!lab) return null; const n = {v:lab, id:id++, ch:[]};
    if(s[i]==='('){ i++; while(i < s.length && s[i]!==')'){ const c = node(); if(c) n.ch.push(c); if(s[i]===',') i++; else if(s[i]!==')') i++; } i++; }
    return n; }
  const out = []; while(i < s.length){ const n = node(); if(n) out.push(n); else i++; }
  return out;
}
const nodesOf = r => { const L = []; (function go(n){ if(!n) return; L.push(n); go(n.l); go(n.r); })(r); return L; };
const height = n => n ? 1 + Math.max(height(n.l), height(n.r)) : 0;
function trav(root, ord){
  const out = [];
  if(ord==='lv'){ const q = root ? [root] : []; while(q.length){ const n = q.shift(); out.push(n); if(n.l) q.push(n.l); if(n.r) q.push(n.r); } return out; }
  (function go(n){ if(!n) return; for(const c of ord){ if(c==='N') out.push(n); else if(c==='L') go(n.l); else go(n.r); } })(root);
  return out;
}
function exprStr(root){
  function go(n, dep){ if(!n) return ''; const leaf = !n.l && !n.r; if(leaf) return n.v;
    const s = go(n.l, dep+1) + n.v + go(n.r, dep+1); return dep>1 ? '(' + s + ')' : s; }
  return go(root, 1);
}

/* ---------- 画二叉树：x 取中序位次，y 取层次 ---------- */
function drawBT(root, o={}){
  const L = [], dx = o.dx||40, dy = o.dy||52, R = 14; let k = 0;
  (function go(n, d){ if(!n) return; go(n.l, d+1); n._x = 24 + R + (k++)*dx; n._y = 22 + R + d*dy; L.push(n); go(n.r, d+1); })(root, 0);
  const W = Math.max(120, 48 + R*2 + (k-1)*dx), H = 44 + R*2 + (Math.max(1, height(root))-1)*dy + (o.sub?14:0) + (o.thr?18:0);
  const am = mid(); let svg = arrowDefs(am);
  L.forEach(n=>{ [n.l, n.r].forEach(c=>{ if(c) svg += `<line x1="${n._x}" y1="${n._y}" x2="${c._x}" y2="${c._y}" class="ln${o.hotE&&o.hotE[c.id]?' hot':''}"/>`; }); });
  (o.thr||[]).forEach(([n, t, side])=>{
    if(!t){ const x2 = n._x + (side==='l'?-46:46); svg += `<path d="M${n._x+(side==='l'?-R:R)},${n._y+4} L${x2},${n._y+4}" class="ln d" style="stroke:var(--c6)" marker-end="url(#${am})"/>` + Tx(x2 + (side==='l'?-2:2), n._y-2, 'NULL', side==='l'?'end':'start', 'dim'); return; }
    const mx = (n._x + t._x)/2, my = (n._y + t._y)/2, ddx = t._x - n._x, ddy = t._y - n._y, len = Math.hypot(ddx, ddy)||1, bend = (side==='l'?-1:1) * 26;
    const cx = mx - ddy/len*bend, cy = my + ddx/len*bend, ang = Math.atan2(t._y - cy, t._x - cx);
    svg += `<path d="M${n._x},${n._y} Q${cx.toFixed(1)},${cy.toFixed(1)} ${(t._x - Math.cos(ang)*(R+2)).toFixed(1)},${(t._y - Math.sin(ang)*(R+2)).toFixed(1)}" fill="none" class="ln d" style="stroke:var(--c6)" marker-end="url(#${am})"/>`;
  });
  L.forEach(n=>{ const c = (o.hi||{})[n.id]||'';
    svg += `<circle cx="${n._x}" cy="${n._y}" r="${R}" class="nd${c?' '+c:''}"/>` + Tx(n._x, n._y+4, o.blank?'':n.v, 'middle', 'nm');
    if(o.sub && o.sub[n.id]!=null) svg += Tx(n._x, n._y+R+12, o.sub[n.id], 'middle', 'ip'); });
  return {svg, W, H};
}
/* ---------- 画一般树 / 森林 ---------- */
function drawGT(roots, o={}){
  const dx = o.dx||38, dy = o.dy||50, R = 14; let k = 0, maxD = 0; const all = [];
  function lay(n, d){ n._y = 22 + R + d*dy; maxD = Math.max(maxD, d); all.push(n);
    if(!n.ch.length){ n._x = 22 + R + (k++)*dx; return; } n.ch.forEach(c=>lay(c, d+1)); n._x = (n.ch[0]._x + n.ch[n.ch.length-1]._x)/2; }
  roots.forEach((r, i)=>{ if(i) k += .6; lay(r, 0); });
  const W = Math.max(120, 44 + R*2 + (k-1)*dx), H = 44 + R*2 + maxD*dy + (o.sub?14:0);
  let svg = '';
  all.forEach(n=>n.ch.forEach((c,j)=>{ svg += `<line x1="${n._x}" y1="${n._y}" x2="${c._x}" y2="${c._y}" class="ln"/>`;
    if(o.edge) svg += Tx((n._x+c._x)/2 + (c._x<n._x?-6:c._x>n._x?6:7), (n._y+c._y)/2, o.edge(j, n), 'middle', 'okc'); }));
  all.forEach(n=>{ const c = (o.hi||{})[n.id]||''; svg += `<circle cx="${n._x}" cy="${n._y}" r="${R}" class="nd${c?' '+c:''}"/>` + Tx(n._x, n._y+4, n.v, 'middle', 'nm');
    if(o.sub && o.sub(n)!=null) svg += Tx(n._x, n._y+R+12, o.sub(n), 'middle', 'ip'); });
  return {svg, W, H};
}
Object.assign(window.__ds, {parseBT, arrBT, treeOf, parseForest, trav, drawBT, drawGT, nodesOf, height});
DSFIG.bt = (str, note, o={}) => { const {root} = treeOf(str); const d = drawBT(root, o); return svgWrap(d.W, d.H, d.svg, note); };
DSFIG.btThr = (str, spec, note) => { const {root} = treeOf(str), N = nodesOf(root), F = v => N.find(n=>n.v===v)||null;
  const thr = spec.map(([a, t, side])=>[F(a), t ? F(t) : null, side]); const d = drawBT(root, {thr}); return svgWrap(d.W + 110, d.H, `<g transform="translate(55,0)">${d.svg}</g>`, note); };
DSFIG.forest = (str, note) => { const d = drawGT(parseForest(str)); return svgWrap(d.W, d.H, d.svg, note); };

/* ---------- VIZ.bt：遍历 / 线索 / 顺序存储 ---------- */
const ORD = [['NLR','先序'],['LNR','中序'],['LRN','后序'],['lv','层序'],['RNL','RNL'],['NRL','NRL'],['RLN','RLN'],['expr','加括号中序']];
const BTP = [
  {name:'2009-3 哪种遍历得 3,1,7,5,6,2,4', t:'1(2(4,5(6,7)),3)', mode:'trav', ord:'RNL'},
  {name:'2017-5 后序 e,a,c,b,d,g,f', t:'f(c(,a(e,)),g(d(,b),))', mode:'trav', ord:'LRN'},
  {name:'2023-5 求先序', t:'a(e(d(,f),b),c)', mode:'trav', ord:'NLR'},
  {name:'2017-4 只有右子树：先序 = 中序', t:'a(,b(,c(,d)))', mode:'trav', ord:'LNR'},
  {name:'2014-4 中序线索', t:'a(b(d(,e),x),c)', mode:'thr', ord:'LNR'},
  {name:'2010-3 后序线索', t:'a(b(,d),c)', mode:'thr', ord:'LRN'},
  {name:'2022-41 T1 顺序存储', t:'[40,25,60,-1,30,-1,80,-1,-1,27]', mode:'arr', ord:'LNR'},
  {name:'2022-41 T2', t:'[40,50,60,-1,30,-1,-1,-1,-1,-1,35]', mode:'arr', ord:'LNR'},
  {name:'2025-3 D 能否表示二叉树', t:'[17,20,35,-1,18,45,-1,-1,19,27]', mode:'arr', ord:'LNR'},
  {name:'2017-41 表达式树 → 中缀', t:'*(+(a,b),*(c,-(,d)))', mode:'trav', ord:'expr'},
  {name:'2014-41 叶子权值求 WPL', t:'15(8(3,5),7(3(1,2),4))', mode:'trav', ord:'lv'},
];
VIZ.bt = function(el, o){
  let pi = o.preset ?? 0, s = clone(BTP[pi]), st = 0;
  function draw(){
    const T = treeOf(s.t), root = T.root, N = nodesOf(root);
    let h = `<div class="vt">${s.mode==='thr'?'线索二叉树：空指针改指前驱 / 后继':s.mode==='arr'?'顺序存储：下标 i 的孩子是 2i+1、2i+2（从 0 开始）':'二叉树遍历：一步访问一个结点'} <small>输入格式 a(b(,d),c)：括号里“左,右”，空着就是没有；或 [40,25,-1,…] 顺序存储</small></div>
      ${o.lite?'':presetBar(BTP, pi)}
      ${params(el, o, `<label>二叉树 <input name="t" value="${esc(s.t)}" style="width:240px"></label>${seg('mode', [['trav','遍历'],['thr','线索化'],['arr','顺序存储']], s.mode)}
        ${seg('ord', (s.mode==='thr'?ORD.slice(0,3):ORD), s.ord)}`)}`;
    if(!root){ el.innerHTML = h + '<div class="calc">树为空或格式不对</div>'; return; }
    const allNum = N.every(n=>!isNaN(+n.v));
    if(s.mode==='trav'){
      if(s.ord==='expr'){
        const e = exprStr(root), d = drawBT(root, {});
        h += svgWrap(d.W, d.H, d.svg) + `<div class="calc">中序遍历，进入非根的分支结点时先输出“(”，离开时输出“)”；叶子（操作数）和根不加括号：<br><b><code>${esc(e)}</code></b></div>`;
      } else {
        const seq = trav(root, s.ord); st = Math.min(st, seq.length); const hi = {};
        seq.slice(0, st).forEach(n=>hi[n.id] = 'sw'); if(st) hi[seq[st-1].id] = 'rt';
        const d = drawBT(root, {hi});
        const leaves = N.filter(n=>!n.l && !n.r), dep = {}; (function go(n, k){ if(!n) return; dep[n.id] = k; go(n.l, k+1); go(n.r, k+1); })(root, 0);
        h += svgWrap(d.W, d.H, d.svg) + `<div class="drows">${drawRows([{name:(ORD.find(x=>x[0]===s.ord)||[,''])[1]+'序列', kind:'arr', v:seq.map(n=>n.v), hi:Object.fromEntries(seq.map((n,i)=>[i, i<st-1?'ok':i===st-1?'cur':'dim']))}])}</div>
          ${stepBar(st, seq.length)}
          <div class="calc">${st?`访问 <b>${esc(seq[st-1].v)}</b>`:'按“'+(s.ord==='lv'?'一层一层、从左到右':s.ord.replace('N','根').replace('L','左').replace('R','右').split('').join(' → '))+'”递归访问'}${s.ord!=='lv'?`；${s.ord} 的含义：N 根、L 左子树、R 右子树`:''}
          <br>先序 <code>${esc(trav(root,'NLR').map(n=>n.v).join(''))}</code>　中序 <code>${esc(trav(root,'LNR').map(n=>n.v).join(''))}</code>　后序 <code>${esc(trav(root,'LRN').map(n=>n.v).join(''))}</code>　层序 <code>${esc(trav(root,'lv').map(n=>n.v).join(''))}</code>
          ${allNum&&leaves.length>1?`<br>WPL = ${leaves.map(n=>`${n.v}×${dep[n.id]}`).join(' + ')} = <b>${leaves.reduce((a,n)=>a + +n.v*dep[n.id], 0)}</b>（叶子权值 × 到根的边数）`:''}</div>`;
      }
    } else if(s.mode==='thr'){
      const seq = trav(root, s.ord), pos = new Map(seq.map((n,i)=>[n, i])), thr = [], rows = [];
      seq.forEach((n,i)=>{ const pre = seq[i-1]||null, suc = seq[i+1]||null;
        if(!n.l) thr.push([n, pre, 'l']); if(!n.r) thr.push([n, suc, 'r']);
        rows.push(`<tr><td>${esc(n.v)}</td><td>${n.l?'0':'<b>1</b>'}</td><td>${n.l?esc(n.l.v)+'（孩子）':`<b>${pre?esc(pre.v):'NULL'}</b>（前驱）`}</td><td>${n.r?'0':'<b>1</b>'}</td><td>${n.r?esc(n.r.v)+'（孩子）':`<b>${suc?esc(suc.v):'NULL'}</b>（后继）`}</td></tr>`); });
      const d = drawBT(root, {thr});
      h += svgWrap(d.W, d.H, d.svg, '虚线 = 线索') + `<div class="calc">${{NLR:'先序',LNR:'中序',LRN:'后序'}[s.ord]}序列：<b><code>${esc(seq.map(n=>n.v).join(' '))}</code></b>　——线索就是在这个序列里找左右邻居</div>
        <table class="st"><tr><th>结点</th><th>ltag</th><th>lchild</th><th>rtag</th><th>rchild</th></tr>${rows.join('')}</table>`;
    } else {
      const arr = T.arr || (()=>{ const a = []; (function go(n, i){ if(!n) return; a[i] = n.v; go(n.l, 2*i+1); go(n.r, 2*i+2); })(root, 0); return [...a].map(x=>x==null?'-1':x); })();
      const byIdx = {}; if(T.arr) N.forEach(n=>byIdx[n.id] = n.id); else (function go(n, i){ if(!n) return; byIdx[n.id] = i; go(n.l, 2*i+1); go(n.r, 2*i+2); })(root, 0);
      const d = drawBT(root, {sub:byIdx}), hh = height(root), ino = trav(root, 'LNR');
      const inc = ino.every((n,i)=>!i || +ino[i-1].v < +n.v);
      h += svgWrap(d.W, d.H, d.svg, '结点下方小字 = 数组下标') + `<div class="drows">${drawRows([{name:'数组', kind:'arr', v:arr, hi:Object.fromEntries(arr.map((x,i)=>[i, T.orph.includes(i)?'bad':x==='-1'?'dim':'']))}])}</div>
        <div class="calc">${T.orph.length?`<b class="badc">下标 ${T.orph.join('、')} 有结点，但它的双亲 ${T.orph.map(i=>(i-1)>>1).join('、')} 是 −1</b> → 不能表示一棵二叉树<br>`:''}
        高度 ${hh}：按“任意形状都放得下”要预留 ${tex(`2^{${hh}}-1=${2**hh-1}`)} 个单元；本树实际用到下标 0～${arr.length-1}
        ${allNum?`<br>中序序列 <code>${esc(ino.map(n=>n.v).join(', '))}</code> ${inc?'<b class="okc">严格递增 → 是二叉搜索树</b>':'<b class="badc">不是递增 → 不是二叉搜索树</b>'}`:''}</div>`;
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(BTP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 99); else { s[k] = v; st = 0; if(k==='mode' && v==='thr' && !['NLR','LNR','LRN'].includes(s.ord)) s.ord = 'LNR'; } draw(); });
  draw();
};

/* ---------- VIZ.rebuild：由两种遍历序列重建二叉树 ---------- */
function rebuild(kind, A, I){
  const log = []; let id = 0, err = '';
  function byIn(ins, pick){ // pick(set) → 根的值
    if(!ins.length) return null; const rv = pick(ins); const k = ins.indexOf(rv);
    if(k < 0){ err = `${rv} 不在中序片段 ${ins.join('')} 里，两个序列对不上`; return null; }
    const n = {v:rv, id:id++, l:null, r:null};
    log.push({n, msg:`片段 {${ins.join(' ')}} 的根是 ${rv}；中序里 ${rv} 左边 {${ins.slice(0,k).join(' ')||'空'}} 是左子树，右边 {${ins.slice(k+1).join(' ')||'空'}} 是右子树`});
    n.l = byIn(ins.slice(0,k), pick); n.r = byIn(ins.slice(k+1), pick); return n;
  }
  if(kind==='pre'){ let p = 0; const root = byIn(I, ins=>{ const v = A[p++]; return v; }); return {root, log, err}; }
  if(kind==='post'){ let p = A.length-1; const pickR = []; // 后序从后往前取：根 → 右 → 左
    function go(ins){ if(!ins.length) return null; const rv = A[p--], k = ins.indexOf(rv);
      if(k < 0){ err = `${rv} 不在中序片段 ${ins.join('')} 里`; return null; }
      const n = {v:rv, id:id++, l:null, r:null}; log.push({n, msg:`片段 {${ins.join(' ')}} 的根是 ${rv}（后序从后往前取）；左 {${ins.slice(0,k).join(' ')||'空'}}，右 {${ins.slice(k+1).join(' ')||'空'}}`});
      n.r = go(ins.slice(k+1)); n.l = go(ins.slice(0,k)); return n; }
    return {root:go(I), log, err}; }
  if(kind==='lv'){ const root = byIn(I, ins=>A.find(x=>ins.includes(x))); return {root, log, err}; }
  // 先序 + 后序：只能确定祖先关系；只有一个孩子时左右不定
  function pp(pre, post){ if(!pre.length) return null; const n = {v:pre[0], id:id++, l:null, r:null};
    if(pre.length===1){ log.push({n, msg:`${pre[0]} 是叶子`}); return n; }
    const lr = pre[1], k = post.indexOf(lr); if(k < 0){ err = '两个序列对不上'; return n; }
    const ls = k + 1;
    if(ls === pre.length-1){ n.amb = 1; log.push({n, msg:`${pre[0]} 后面先序紧跟 ${lr}、后序紧挨在 ${pre[0]} 前的也是 ${lr} → ${pre[0]} 只有一个孩子 ${lr}，<b>左右无法确定</b>`}); n.l = pp(pre.slice(1), post.slice(0,-1)); return n; }
    log.push({n, msg:`${pre[0]} 有两个孩子：${lr}（${ls} 个结点）和 ${pre[1+ls]}（${pre.length-1-ls} 个结点）`});
    n.l = pp(pre.slice(1, 1+ls), post.slice(0, ls)); n.r = pp(pre.slice(1+ls), post.slice(ls, -1)); return n; }
  return {root:pp(A, I), log, err};
}
const RBP = [
  {name:'2026-3 层序 + 中序', kind:'lv', a:'a b g c d e f', b:'b e d f c a g'},
  {name:'2020-4 先序 + 中序', kind:'pre', a:'a b c d e f', b:'b a d f e c'},
  {name:'2021-4 先序 + 中序', kind:'pre', a:'a b d c e g f', b:'b d a e g c f'},
  {name:'2012-3 先序 + 后序', kind:'pp', a:'a e b d c', b:'b c d e a'},
  {name:'2011-5 先序 1234 + 后序 4321', kind:'pp', a:'1 2 3 4', b:'4 3 2 1'},
  {name:'后序 + 中序 示例', kind:'post', a:'d b e c a', b:'d b a e c'},
];
VIZ.rebuild = function(el, o){
  let pi = o.preset ?? 0, s = clone(RBP[pi]), st = 99;
  function draw(){
    const A = items(s.a), B = items(s.b), r = rebuild(s.kind, A, B), K = {pre:'先序',post:'后序',lv:'层序',pp:'先序'}[s.kind];
    st = Math.min(st, r.log.length); const shown = new Set(r.log.slice(0, st).map(x=>x.n.id));
    const hide = n => { if(!n) return null; if(!shown.has(n.id)) return null; return {...n, l:hide(n.l), r:hide(n.r)}; };
    const vis = hide(r.root), hi = {}; if(st && r.log[st-1]) hi[r.log[st-1].n.id] = 'rt';
    nodesOf(r.root).forEach(n=>{ if(n.amb && shown.has(n.id) && !hi[n.id]) hi[n.id] = 'hub'; });
    const d = vis ? drawBT(vis, {hi}) : null;
    let h = `<div class="vt">由两种遍历序列重建二叉树 <small>${s.kind==='pp'?'先序 + 后序：确定不了唯一的树（只有一个孩子时分不清左右）':`${K}定根，中序分左右，递归`}</small></div>
      ${o.lite?'':presetBar(RBP, pi)}
      ${params(el, o, `${seg('kind', [['pre','先序+中序'],['post','后序+中序'],['lv','层序+中序'],['pp','先序+后序']], s.kind)}
        <label>${s.kind==='pp'?'先序':K} <input name="a" value="${esc(s.a)}" style="width:150px"></label><label>${s.kind==='pp'?'后序':'中序'} <input name="b" value="${esc(s.b)}" style="width:150px"></label>`)}
      ${d?svgWrap(d.W, d.H, d.svg, s.kind==='pp'?'黄色结点只有一个孩子，画在左边只是示意，放右边也成立':''):''}
      ${stepBar(st, r.log.length)}
      <div class="calc">${st?r.log[st-1].msg:'从整个序列开始'}${r.err?`<br><b class="badc">${esc(r.err)}</b>`:''}
      ${st===r.log.length&&r.root&&s.kind!=='pp'?`<br>完成：先序 <code>${trav(r.root,'NLR').map(n=>n.v).join('')}</code>　中序 <code>${trav(r.root,'LNR').map(n=>n.v).join('')}</code>　后序 <b><code>${trav(r.root,'LRN').map(n=>n.v).join('')}</code></b>　层序 <code>${trav(r.root,'lv').map(n=>n.v).join('')}</code>
        <br>若这是森林对应的二叉树：根沿右孩子一路走共 <b>${(()=>{ let c = 0, n = r.root; while(n){ c++; n = n.r; } return c; })()}</b> 个结点 = 森林有几棵树`:''}</div>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(RBP[v]); st = 99; } else if(k==='__step') st = stepTo(st, v, 99); else { s[k] = v; st = 99; } draw(); });
  draw();
};

/* ---------- VIZ.forest：森林 ⇄ 二叉树（左孩子右兄弟） ---------- */
function f2b(F){ let id = 0; function conv(list){ if(!list.length) return null; const [h, ...rest] = list; const n = {v:h.v, id:id++, l:conv(h.ch), r:conv(rest), src:h}; return n; } return conv(F); }
function b2f(B){ let id = 0; const out = []; let n = B; while(n){ out.push(tr(n)); n = n.r; }
  function tr(x){ const t = {v:x.v, id:id++, ch:[]}; let c = x.l; while(c){ t.ch.push(tr(c)); c = c.r; } return t; } return out; }
const FP = [
  {name:'森林 → 二叉树 示例', mode:'f2b', t:'a(b,c,d) e(f(g)) h(i,j)'},
  {name:'2021-4 二叉树 → 森林', mode:'b2f', t:'a(b(,d),c(e(,g),f))'},
  {name:'2020-4 二叉树 → 森林', mode:'b2f', t:'a(b,c(d(,e(f,)),))'},
  {name:'2019-2 树的后根 = 二叉树中序', mode:'f2b', t:'a(b(e,f),c,d(g))'},
];
VIZ.forest = function(el, o){
  let pi = o.preset ?? 0, s = clone(FP[pi]);
  function draw(){
    let F, B;
    if(s.mode==='f2b'){ F = parseForest(s.t); B = f2b(F); } else { B = parseBT(s.t); F = b2f(B); }
    const fAll = []; (function go(L){ L.forEach(n=>{ fAll.push(n); go(n.ch); }); })(F);
    const fLeaf = fAll.filter(n=>!n.ch.length).length, bN = nodesOf(B), hotE = {}; bN.forEach(n=>{ if(n.r) hotE[n.r.id] = 1; });
    const df = drawGT(F), db = drawBT(B, {hotE});
    const fpre = [], fpost = []; (function go(L){ L.forEach(n=>{ fpre.push(n.v); go(n.ch); fpost.push(n.v); }); })(F);
    el.innerHTML = `<div class="vt">森林 ⇄ 二叉树：左孩子、右兄弟 <small>每个结点的<b>第一个孩子</b>变成左孩子，<b>右边的兄弟</b>变成右孩子；各棵树的根互为兄弟</small></div>
      ${o.lite?'':presetBar(FP, pi)}
      ${params(el, o, `${seg('mode', [['f2b','森林 → 二叉树'],['b2f','二叉树 → 森林']], s.mode)}<label>${s.mode==='f2b'?'森林（树之间空格）':'二叉树'} <input name="t" value="${esc(s.t)}" style="width:240px"></label>`)}
      <div class="dsrow"><div style="flex:1 1 260px"><div class="cnnote">森林 F（${F.length} 棵树）</div>${svgWrap(df.W, df.H, df.svg)}</div>
      <div style="flex:1 1 260px"><div class="cnnote">二叉树 T（粗线 = 右孩子 = 原来的兄弟）</div>${svgWrap(db.W, db.H, db.svg)}</div></div>
      <table class="st"><tr><th>森林 F</th><th>二叉树 T</th><th>本例</th></tr>
        <tr><td>先根遍历</td><td>先序遍历</td><td><code>${esc(fpre.join(''))}</code></td></tr>
        <tr><td>后根遍历（也叫中根）</td><td><b>中序遍历</b></td><td><code>${esc(fpost.join(''))}</code></td></tr>
        <tr><td>叶子数 ${fLeaf}</td><td>左指针为空的结点数</td><td>${bN.filter(n=>!n.l).length}</td></tr>
        <tr><td>非叶结点数 + 1 = ${fAll.length - fLeaf + 1}</td><td>右指针为空的结点数</td><td>${bN.filter(n=>!n.r).length}</td></tr>
        <tr><td>树的棵数 ${F.length}</td><td>根沿右孩子链的结点数</td><td>${(()=>{ let c = 0, n = B; while(n){ c++; n = n.r; } return c; })()}</td></tr>
        <tr><td>结点 ${fAll.length}、边 ${fAll.length - F.length}</td><td>结点数 − 边数 = 树的棵数</td><td>${fAll.length} − ${fAll.length - F.length} = ${F.length}</td></tr></table>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(FP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ---------- VIZ.huffman：构造、WPL、编码；前缀码检查与译码 ---------- */
function huff(ws, k){
  let id = 0; const leaves = ws.map(([nm, w])=>({v:String(w), w:+w, nm, id:id++, ch:[], leaf:1}));
  let pool = leaves.slice(); const steps = [], add = [];
  if(k > 2){ const u = (pool.length - 1) % (k - 1); if(u){ for(let i=0;i<k-1-u;i++){ const z = {v:'0', w:0, nm:'虚', id:id++, ch:[], leaf:1, virt:1}; pool.push(z); add.push(z); } } }
  steps.push({pool:pool.slice(), msg:add.length?`三叉哈夫曼树要求 (n−1) % (k−1) = 0：补 ${add.length} 个权为 0 的虚结点`:'每次从森林里选权值最小的 '+k+' 棵合并'});
  while(pool.length > 1){
    pool.sort((a,b)=>a.w-b.w || a.id-b.id); const pick = pool.slice(0, k), n = {w:pick.reduce((a,x)=>a+x.w, 0), id:id++, ch:pick, leaf:0}; n.v = String(n.w);
    pool = [...pool.slice(k), n]; steps.push({pool:pool.slice(), pick, n, msg:`选最小的 ${pick.map(x=>x.w).join('、')} 合并成 ${n.w}`});
  }
  const root = pool[0], code = {}; let wpl = 0;
  (function go(n, c, d){ n.code = c; n.dep = d; if(n.leaf){ if(!n.virt){ code[n.id] = c; wpl += n.w * d; } return; } n.ch.forEach((x,j)=>go(x, c + j, d+1)); })(root, '', 0);
  return {root, steps, leaves, wpl, sum:leaves.reduce((a,x)=>a+x.w, 0), total:id};
}
function prefixCheck(codes){
  const bad = []; codes.forEach((a,i)=>codes.forEach((b,j)=>{ if(i!==j && b.startsWith(a) && !(a===b && j<i)) bad.push([i,j]); })); return bad;
}
const HP = [
  {name:'2021-5 WPL', mode:'build', k:2, w:'10 12 16 21 30', codes:'', bits:''},
  {name:'2023-4 平均长度', mode:'build', k:2, w:'3 4 5 6 8 10', codes:'', bits:''},
  {name:'2025-5 编码长度 ≥ 3 的个数', mode:'build', k:2, w:'2 3 4 6 8 10 11', codes:'', bits:''},
  {name:'2026-5 与 e 同层的', mode:'build', k:2, w:'a:1 b:2 c:4 d:5 e:8 f:10 g:12', codes:'', bits:''},
  {name:'2018-5 a~f 出现次数', mode:'build', k:2, w:'a:6 b:3 c:8 d:2 e:10 f:4', codes:'', bits:''},
  {name:'2013-4 三叉树最小 WPL', mode:'build', k:3, w:'2 3 4 5 6 7', codes:'', bits:''},
  {name:'2014-6 哪个不是前缀码', mode:'code', k:2, w:'', codes:'0 100 110 1110 1100', bits:''},
  {name:'2017-6 译码', mode:'code', k:2, w:'', codes:'a:0100 b:10 c:0000 d:0101 e:001 f:011 g:11 h:0001', bits:'0100011001001011110101'},
];
VIZ.huffman = function(el, o){
  let pi = o.preset ?? 0, s = clone(HP[pi]), st = 99;
  function draw(){
    let h = `<div class="vt">${s.mode==='code'?'前缀码：编码画成 0/1 二叉树，字符只能在叶子上':'哈夫曼树：每次合并权值最小的两棵'} <small>${s.mode==='code'?'某个编码走到半路就遇到别的字符 → 不是前缀码':'WPL = Σ 叶子权值 × 路径长度 = 所有非叶结点权值之和'}</small></div>
      ${o.lite?'':presetBar(HP, pi)}
      ${params(el, o, `${seg('mode', [['build','构造哈夫曼树'],['code','前缀码 / 译码']], s.mode)}${s.mode==='build'?`<label>权值（可写 a:6） <input name="w" value="${esc(s.w)}" style="width:220px"></label>${seg('k', [[2,'二叉'],[3,'三叉']], s.k)}`:`<label>编码（可写 a:0100） <input name="codes" value="${esc(s.codes)}" style="width:280px"></label><label>要译的 0/1 串 <input name="bits" value="${esc(s.bits)}" style="width:200px"></label>`}`)}`;
    if(s.mode==='build'){
      const ws = items(s.w).map((x,i)=>{ const m = x.split(/[:=：]/); return m.length>1 ? [m[0], +m[1]] : [String.fromCharCode(97+i), +m[0]]; }).filter(x=>!isNaN(x[1])).slice(0, 16);
      if(ws.length < 2){ el.innerHTML = h + '<div class="calc">至少两个权值</div>'; return; }
      const H = huff(ws, +s.k), S = H.steps; st = Math.min(st, S.length-1); const x = S[st];
      const hi = {}; if(x.n) hi[x.n.id] = 'rt';
      const d = drawGT(x.pool.slice().sort((a,b)=>a.w-b.w), {hi, sub:n=>n.leaf&&!n.virt?n.nm:null, edge:st===S.length-1?(j=>j):null});
      const lv = H.leaves.slice().sort((a,b)=>a.dep-b.dep || a.w-b.w);
      h += svgWrap(d.W, d.H, d.svg, st===S.length-1?'边上数字 = 编码位（左 0 右 1，示意）；结点下方 = 字符':'当前森林（按权值从小到大排）') + stepBar(st, S.length-1) + `<div class="calc">${esc(x.msg)}</div>`;
      if(st===S.length-1) h += `<table class="st"><tr><th>字符</th>${lv.map(n=>`<td>${esc(n.nm)}</td>`).join('')}</tr><tr><th>权值</th>${lv.map(n=>`<td>${n.w}</td>`).join('')}</tr><tr><th>码长 / 层</th>${lv.map(n=>`<td>${n.dep}</td>`).join('')}</tr>${+s.k===2?`<tr><th>编码</th>${lv.map(n=>`<td>${n.code}</td>`).join('')}</tr>`:''}</table>
        <div class="calc">WPL = ${lv.map(n=>`${n.w}×${n.dep}`).join(' + ')} = <b>${H.wpl}</b>；加权平均码长 = ${H.wpl} / ${H.sum} = <b>${+(H.wpl/H.sum).toFixed(3)}</b>
        <br>结点总数 ${+s.k===2?`2n − 1 = ${2*ws.length-1}`:H.total}（${+s.k===2?'没有度为 1 的结点':'含虚结点'}）；码长 ≥ 3 的有 ${lv.filter(n=>n.dep>=3).length} 个</div>`;
    } else {
      const C = items(s.codes).map((x,i)=>{ const m = x.split(/[:=：]/); return m.length>1 ? [m[0], m[1]] : [String.fromCharCode(97+i), m[0]]; });
      const bad = prefixCheck(C.map(c=>c[1]));
      let id = 0; const root = {v:'', id:id++, l:null, r:null}, mark = {};
      C.forEach(([nm, c])=>{ let n = root; for(const b of c){ const k = b==='0'?'l':'r'; if(!n[k]) n[k] = {v:'', id:id++, l:null, r:null}; n = n[k]; } n.v = n.v ? n.v + '/' + nm : nm; mark[n.id] = (n.l||n.r) ? 'hub' : 'sw'; });
      nodesOf(root).forEach(n=>{ if(n.v && (n.l||n.r)) mark[n.id] = 'hub'; });
      const d = drawBT(root, {hi:mark, dx:30, dy:40});
      h += svgWrap(d.W, d.H, d.svg, '左 0 右 1；有字符的结点：绿色 = 叶子，黄色 = 下面还挂着别的编码（违反前缀特性）');
      h += `<div class="calc">${bad.length?`<b class="badc">不是前缀码</b>：${bad.map(([i,j])=>`${esc(C[i][0])} 的编码 ${esc(C[i][1])} 是 ${esc(C[j][0])} 的编码 ${esc(C[j][1])} 的前缀`).join('；')}`:'<b class="okc">是前缀码</b>：每个字符都在叶子上，没有谁是谁的前缀'}`;
      if(s.bits){ const out = []; let i = 0, cur = '', seg2 = []; const m = new Map(C.map(c=>[c[1], c[0]]));
        for(const b of s.bits){ cur += b; if(m.has(cur)){ out.push(m.get(cur)); seg2.push(cur); cur = ''; } }
        h += `<br>译码：从根出发按位走，到叶子就输出并回到根 → ${seg2.map((c,i)=>`<code>${c}</code>=${esc(out[i])}`).join(' ')}${cur?` <span class="badc">剩余 ${cur} 无法译出</span>`:''}<br>结果 <b>${esc(out.join(' '))}</b>`; }
      h += '</div>';
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(HP[v]); st = 99; } else if(k==='__step') st = stepTo(st, v, 99); else { s[k] = v; st = 99; } draw(); });
  draw();
};

/* ---------- VIZ.heap：建堆、插入、删除，逐次比较 ---------- */
function heapRun(arr0, type, ops){
  const a = arr0.slice(), steps = [], gt = (x, y) => type==='max' ? x > y : x < y; let cmp = 0;
  const snap = (hi, msg) => steps.push({a:a.slice(), hi:{...hi}, cmp, msg});
  function down(i, n){
    while(2*i+1 < n){ let c = 2*i+1;
      if(c+1 < n){ cmp++; snap({[c]:'cur', [c+1]:'cur'}, `比较两个孩子 ${a[c]} 和 ${a[c+1]}`); if(gt(a[c+1], a[c])) c++; }
      cmp++; snap({[i]:'cur', [c]:'cur'}, `${type==='max'?'较大':'较小'}的孩子 ${a[c]} 与 ${a[i]} 比较`);
      if(gt(a[c], a[i])){ [a[i], a[c]] = [a[c], a[i]]; snap({[i]:'ok', [c]:'ok'}, `交换 → ${a[c]} 继续往下筛`); i = c; } else { snap({[i]:'ok'}, `${a[i]} 不用动，本次调整结束`); break; } }
  }
  function up(i){ while(i > 0){ const p = (i-1)>>1; cmp++; snap({[i]:'cur', [p]:'cur'}, `${a[i]} 与双亲 ${a[p]} 比较`);
      if(gt(a[i], a[p])){ [a[i], a[p]] = [a[p], a[i]]; snap({[i]:'ok', [p]:'ok'}, '交换，继续向上'); i = p; } else { snap({[i]:'ok'}, '不用交换，结束'); break; } } }
  snap({}, '初始');
  for(const op of ops){
    if(op==='build'){ for(let i = (a.length>>1)-1; i>=0; i--){ snap({[i]:'cur'}, `从第 ${i+1} 个结点（下标 ${i}，值 ${a[i]}）开始向下筛`); down(i, a.length); } snap({}, `建堆完成：${a.join(', ')}`); }
    else if(op.startsWith('ins')){ const x = op.split(/[:\s]/)[1]; a.push(isNaN(+x)?x:+x); snap({[a.length-1]:'cur'}, `插入 ${x}：先放到末尾，再向上调整`); up(a.length-1); snap({}, `插入后：${a.join(', ')}`); }
    else if(op==='del'){ const top = a[0], last = a.pop(); if(a.length){ a[0] = last; snap({0:'cur'}, `删除堆顶 ${top}：末尾的 ${last} 移到堆顶，再向下筛`); down(0, a.length); } snap({}, `删除后：${a.join(', ')}`); }
  }
  return steps;
}
const HPP = [
  {name:'2018-11 建大根堆', type:'max', a:'6 1 5 9 8 4 7', ops:'build'},
  {name:'2021-11 逐个插入大根堆', type:'max', a:'', ops:'ins:6 ins:9 ins:1 ins:5 ins:8 ins:4 ins:7'},
  {name:'2009-9 小根堆插入 3', type:'min', a:'5 8 12 19 28 20 15 22', ops:'ins:3'},
  {name:'2011-11 大根堆插入 18', type:'max', a:'25 13 10 12 9', ops:'ins:18'},
  {name:'2015-10 小根堆删除 8', type:'min', a:'8 15 10 21 34 16 12', ops:'del'},
  {name:'2024-9 大根堆删两次', type:'max', a:'28 22 20 19 8 12 15 5', ops:'del del'},
];
VIZ.heap = function(el, o){
  let pi = o.preset ?? 0, s = clone(HPP[pi]), st = 0;
  function draw(){
    const a0 = items(s.a).map(x=>isNaN(+x)?x:+x).slice(0, 31), ops = items(s.ops.replace(/(ins)\s*[:：]\s*/g, '$1:')).filter(x=>x==='build'||x==='del'||/^ins:/.test(x));
    const S = heapRun(a0, s.type, ops); st = Math.min(st, S.length-1); const x = S[st];
    let id = 0; const nodes = x.a.map((v,i)=>({v:String(v), id:i, l:null, r:null})); nodes.forEach((n,i)=>{ n.l = nodes[2*i+1]||null; n.r = nodes[2*i+2]||null; });
    const hi = {}; Object.entries(x.hi).forEach(([i,c])=>hi[i] = c==='cur'?'rt':'sw');
    const d = nodes.length ? drawBT(nodes[0], {hi, sub:Object.fromEntries(nodes.map(n=>[n.id, n.id]))}) : null;
    el.innerHTML = `<div class="vt">${s.type==='max'?'大':'小'}根堆 <small>完全二叉树 + 数组存储；双亲 ${s.type==='max'?'≥':'≤'} 孩子。建堆从最后一个分支结点往前逐个向下筛；插入向上调；删除把末尾移到堆顶再向下筛</small></div>
      ${o.lite?'':presetBar(HPP, pi)}
      ${params(el, o, `${seg('type', [['max','大根堆'],['min','小根堆']], s.type)}<label>初始序列 <input name="a" value="${esc(s.a)}" style="width:180px"></label><label>操作（build / ins:x / del） <input name="ops" value="${esc(s.ops)}" style="width:220px"></label>`)}
      <div class="dsrow">${d?svgWrap(d.W, d.H, d.svg):''}<div style="flex:1 1 260px"><div class="drows">${drawRows([{name:'数组', kind:'arr', v:x.a.length?x.a:[' '], hi:x.hi}])}</div>
      ${stepBar(st, S.length-1)}
      <div class="calc">${esc(x.msg)}<br>累计比较 <b>${x.cmp}</b> 次${st===S.length-1?`（全部操作共 ${x.cmp} 次）`:''}</div></div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(HPP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};
})();

/* ================= 第6章 · 图 ================= */
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire} = window.__vizco;
const {clone, Tx, stepBar, stepTo, svgWrap, arrowDefs, mid, drawRows} = window.__ds;

/* ---------- 真题用到的图：边 "u>v:权=名"（有向）/ "u-v:权"（无向），pos 为示意坐标 ---------- */
const GR = {
  g10_8:{e:'a>b a>c a>e b>c c>d e>d', pos:{a:[40,90], b:[130,35], c:[200,90], e:[130,145], d:[290,90]}},
  g12_6:{e:'1>2 1>3 2>4 3>4', pos:{1:[40,100], 2:[150,40], 3:[150,160], 4:[260,100]}},
  g12_7:{e:'a>b:2 a>c:5 b>c:1 b>d:3 c>d:3 c>e:4 c>f:1 d>e:1 d>f:4 e>f:1', pos:{a:[40,100], b:[140,40], c:[140,160], d:[260,40], f:[260,160], e:[360,100]}},
  g12_8:{e:'a-b:1 b-c:1 c-d:1 d-a:1', pos:{a:[40,40], b:[170,40], c:[170,150], d:[40,150]}},
  g13_7:{e:'v1>v2 v1>v4 v2>v3 v2>v4 v3>v2 v4>v1', pos:{v1:[40,40], v2:[190,40], v3:[190,160], v4:[40,160]}},
  g13_8:{e:'a-b a-h a-e b-c b-d c-d c-h e-f e-g', pos:{a:[180,40], b:[80,100], c:[130,200], d:[40,200], e:[290,40], f:[390,40], g:[290,140], h:[180,140]}},
  g13_9:{e:'1>2:3=a 1>3:8=b 3>2:4=d 2>4:9=c 2>5:6=e 3>5:10=f 4>6:6=g 5>6:9=h', pos:{1:[40,110], 2:[170,40], 3:[170,180], 4:[310,40], 5:[310,180], 6:[440,110]}},
  g14_7:{e:'3>1 3>6 1>2 1>4 4>2 4>6 2>5 6>5', pos:{1:[130,40], 2:[310,40], 3:[40,100], 4:[220,100], 5:[400,100], 6:[310,160]}},
  g14_42:{e:'R1-R2:3 R1-R3:2 R2-R4:4 R3-R4:6 R1-N1:1 R2-N6:1 R3-N5:1 R4-N7:1', pos:{R1:[120,110], R2:[250,40], R3:[250,180], R4:[380,110], N1:[40,40], N6:[380,30], N5:[120,190], N7:[490,110]}},
  g15_5:{e:'v0>v1 v0>v2 v0>v3 v1>v3', pos:{v0:[40,90], v1:[150,30], v2:[150,150], v3:[260,90]}},
  g15_6:{e:'V1-V2:10 V1-V3:8 V1-V4:5 V2-V3:8 V2-V4:11 V3-V4:8', pos:{V1:[40,100], V2:[170,30], V3:[300,100], V4:[170,170]}},
  g15_42:{e:'0-1 0-2 0-4 1-3 1-4 2-3 3-4', pos:{0:[60,40], 1:[330,110], 2:[60,180], 3:[220,180], 4:[220,40]}},
  g16_6:{e:'V1>V2 V1>V3 V1>V5 V3>V2 V2>V5 V5>V4 V4>V3', pos:{V1:[40,90], V2:[160,30], V3:[160,150], V4:[280,190], V5:[280,90]}},
  g16_8:{e:'1>2:5 1>5:4 2>3:2 2>4:9 4>1:2 5>2:6 3>5:6 5>4:7 5>6:5 6>3:2', pos:{1:[40,110], 2:[160,40], 3:[300,40], 4:[40,250], 5:[160,180], 6:[300,180]}},
  g17_42:{e:'A-B:6 A-E:5 A-D:4 B-C:4 C-E:5 E-D:4 C-D:6', pos:{A:[40,110], B:[170,30], C:[300,110], D:[170,190], E:[170,110]}},
  g18_7:{e:'1>3 1>2 5>2 5>4 2>3 2>6 3>4 6>4', pos:{1:[40,40], 2:[150,100], 3:[260,40], 4:[370,100], 5:[40,160], 6:[260,160]}},
  g18_42:{e:'XA-BJ:2 BJ-TL:3 XA-WH:2 BJ-WH:3 BJ-JN:4 TL-JN:2 WH-CS:4 WH-QD:3 JN-QD:2 JN-NJ:3 CS-QD:3 QD-NJ:2', pos:{XA:[40,40], BJ:[160,40], TL:[280,40], WH:[40,130], JN:[280,130], CS:[40,220], QD:[160,220], NJ:[280,220]}},
  g19_5:{e:'1>2:3=a 1>3:8=c 3>2:4=b 2>4:7=d 2>5:6=e 3>5:10=f 4>6:6=g 5>6:9=h', pos:{1:[40,110], 2:[170,40], 3:[170,180], 4:[310,40], 5:[310,180], 6:[440,110]}},
  g19_6:{e:'*>+ *>/ />+ />x +>x +>y', pos:{'*':[120,30], '+':[60,110], '/':[190,110], y:[30,190], x:[130,190]}},
  g20_7:{e:'a-b:20 a-e:9 a-c:12 b-e:11 b-f:5 b-d:6 c-e:10 c-d:18 e-d:14 d-f:7', pos:{a:[40,40], b:[220,40], c:[40,190], d:[220,190], e:[130,115], f:[320,115]}},
  g21_7:{e:'A>B A>F B>F B>C B>D C>D D>F D>E E>F', pos:{A:[40,100], B:[140,100], C:[240,30], D:[340,100], E:[440,100], F:[240,190]}},
  g21_8:{e:'1>5:6 1>2:26 1>3:3 5>2:15 5>4:8 5>3:6 4>2:1 4>3:6 3>2:22', pos:{1:[40,110], 2:[330,190], 3:[180,190], 4:[330,40], 5:[180,40]}},
  g21_41:{e:'a-b b-c c-d d-a a-c', pos:{a:[40,40], b:[180,40], c:[180,160], d:[40,160]}},
  g22_7:{e:'1>2:2=a 1>3:5=b 2>3:1=c 2>4:3=d 3>4:3=e 3>5:4=f 3>6:1=g 4>5:1=h 4>6:4=i 5>6:1=j', pos:{1:[40,110], 2:[160,40], 3:[160,180], 4:[300,40], 5:[300,180], 6:[430,110]}},
  g23_41:{e:'a>b a>d b>d b>c c>d', pos:{a:[110,30], b:[40,100], c:[110,170], d:[180,100]}},
  g24_4:{e:'a-b a-d b-d c-a d-c e-c e-d', pos:{a:[40,40], b:[180,40], c:[40,150], d:[180,150], e:[110,230]}},
  g25_42:{e:'1>2:5=b 1>3:2=a 1>4:3=d 3>4:3=e 3>6:1=c 4>2:4=f 4>5:1=j 4>6:1=g 4>7:4=m 6>7:1=h 2>5:2=k 7>5:3=n', pos:{1:[150,40], 2:[330,40], 3:[40,120], 4:[240,120], 5:[440,120], 6:[150,200], 7:[330,200]}},
  g09a:{e:'1-2:1 2-3:2 1-3:2', pos:{1:[40,110], 2:[150,40], 3:[260,110]}},
  g09b:{e:'1>2:1 1>3:3 2>4:1', pos:{1:[40,110], 2:[150,40], 3:[150,180], 4:[260,40]}},
};

function parseG(str, pos={}){
  const seen = [], E = [];
  const add = v => { if(!seen.includes(v)) seen.push(v); };
  String(str).split(/[\s,，;；]+/).filter(Boolean).forEach(t=>{
    const m = t.match(/^([^>\-:=]+)([>\-])([^>\-:=]+)(?::(\d+(?:\.\d+)?))?(?:=([^>\-:=]+))?$/);
    if(!m){ if(/^[^>\-:=]+$/.test(t)) add(t); return; }
    if(m[1]===m[3]) return;
    add(m[1]); add(m[3]);
    E.push({u:m[1], v:m[3], w:m[4]!=null ? +m[4] : null, n:m[5]||'', d:m[2]==='>', i:E.length});
  });
  const keys = Object.keys(pos);
  const V = [...keys.filter(k=>seen.includes(k)), ...seen.filter(k=>!keys.includes(k))];
  return {V, E, dir:E.some(e=>e.d)};
}
function layout(G, pos={}){
  const P = {}, miss = G.V.filter(v=>!pos[v]);
  G.V.forEach(v=>{ if(pos[v]) P[v] = pos[v]; });
  const xs = Object.values(P).map(p=>p[0]), cx = xs.length ? Math.max(...xs) + 150 : 140;
  miss.forEach((v,i)=>{ const a = -Math.PI/2 + 2*Math.PI*i/miss.length; P[v] = [cx + 100*Math.cos(a), 130 + 100*Math.sin(a)]; });
  return P;
}
/* 邻接点：按顶点编号顺序（考试默认“编号小的先访问”） */
const nb = (G, u) => G.E.filter(e=>e.u===u || (!e.d && e.v===u)).map(e=>({to:e.u===u?e.v:e.u, e}))
  .sort((a,b)=>G.V.indexOf(a.to) - G.V.indexOf(b.to) || a.e.i - b.e.i);
const uniq = a => [...new Set(a)];
const elab = e => e.n ? e.n : `${e.d?'<':'('}${e.u},${e.v}${e.d?'>':')'}`;
const ewl = e => elab(e) + (e.w!=null && !e.n ? e.w : e.n && e.w!=null ? '=' + e.w : '');

function drawG(G, P, o={}){
  const R = 15, am = mid(), xs = G.V.map(v=>P[v][0]), ys = G.V.map(v=>P[v][1]);
  if(!G.V.length) return {svg:'', W:120, H:60};
  const ox = R + 24 - Math.min(...xs), oy = R + 14 - Math.min(...ys), Q = {};
  G.V.forEach(v=>Q[v] = [P[v][0] + ox, P[v][1] + oy]);
  const W = Math.max(...xs) + ox + R + 28, H = Math.max(...ys) + oy + R + 14 + (o.sub ? 16 : 0);
  let lines = '', labs = '';
  const nodesAt = G.V.map(v=>Q[v]), labAt = [];
  G.E.forEach(e=>{
    const [x1,y1] = Q[e.u], [x2,y2] = Q[e.v], L = Math.hypot(x2-x1, y2-y1)||1, nx = -(y2-y1)/L, ny = (x2-x1)/L;
    const rev = e.d && G.E.some(f=>f!==e && f.d && f.u===e.v && f.v===e.u);
    const c = (o.hiE||{})[e.i]||'', tip = e.d ? R+2 : R;
    let at, path;
    if(rev){
      const cx = (x1+x2)/2 + nx*26, cy = (y1+y2)/2 + ny*26;
      const a1 = Math.atan2(cy-y1, cx-x1), a2 = Math.atan2(cy-y2, cx-x2);
      const sx = x1 + Math.cos(a1)*R, sy = y1 + Math.sin(a1)*R, ex = x2 + Math.cos(a2)*tip, ey = y2 + Math.sin(a2)*tip;
      path = `<path d="M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}" fill="none"`;
      at = t => [(1-t)*(1-t)*x1 + 2*t*(1-t)*cx + t*t*x2, (1-t)*(1-t)*y1 + 2*t*(1-t)*cy + t*t*y2];
    } else {
      const ux = (x2-x1)/L, uy = (y2-y1)/L;
      path = `<line x1="${(x1+ux*R).toFixed(1)}" y1="${(y1+uy*R).toFixed(1)}" x2="${(x2-ux*tip).toFixed(1)}" y2="${(y2-uy*tip).toFixed(1)}"`;
      at = t => [x1 + (x2-x1)*t, y1 + (y2-y1)*t];
    }
    lines += `${path} class="ln${c?' '+c:''}"${e.d?` marker-end="url(#${am})"`:''}/>`;
    const txt = e.n ? (e.w!=null ? `${e.n}=${e.w}` : e.n) : (e.w!=null ? String(e.w) : '');
    if(txt){
      const off = rev ? 9 : 10; let best = null;
      for(const t of [.5,.36,.64,.27,.73]){ const [px,py] = at(t), lx = px - nx*off, ly = py - ny*off;
        if(nodesAt.every(([qx,qy])=>Math.hypot(qx-lx, qy-ly) > 22) && labAt.every(([qx,qy])=>Math.hypot(qx-lx, qy-ly) > 18)){ best = [lx,ly]; break; } }
      if(!best){ const [px,py] = at(.5); best = [px - nx*off, py - ny*off]; }
      labAt.push(best); labs += Tx(best[0], best[1]+4, txt, 'middle', 'ew' + (c==='hot'?' hot':c==='d'?' dim':''));
    }
  });
  let nodes = '';
  G.V.forEach(v=>{ const [x,y] = Q[v], c = (o.hiV||{})[v]||'';
    nodes += `<circle cx="${x}" cy="${y}" r="${R}" class="nd${c?' '+c:''}"/>` + Tx(x, y+4, v, 'middle', 'nm');
    if(o.sub && o.sub[v]!=null) nodes += Tx(x, y+R+13, o.sub[v], 'middle', 'ip'); });
  return {svg: arrowDefs(am) + lines + labs + nodes, W, H};
}
function gOf(s){ const G = parseG(s.e, s.pos||{}); return {G, P:layout(G, s.pos||{})}; }
function fromKey(p){ const x = clone(p); if(x.g && GR[x.g]){ x.e = GR[x.g].e; x.pos = clone(GR[x.g].pos); } return x; }
Object.assign(window.__ds, {GR, parseG, drawG, nb});
DSFIG.graph = (key, note, o={}) => { const g = typeof key==='string' ? GR[key] : key; const G = parseG(g.e, g.pos||{}); const d = drawG(G, layout(G, g.pos||{}), o); return svgWrap(d.W, d.H, d.svg, note); };
const gIn = s => `<label>边 <input name="e" value="${esc(s.e)}" style="width:330px"></label>`;
const gHelp = '<small>边的写法：a>b 有向、a-b 无向，:5 是权值，=x 是活动名；顶点按编号顺序访问</small>';
const ckList = s => String(s||'').split(/[|｜]/).map(x=>x.trim()).filter(Boolean).map(x=>x.split(/[\s,，、]+/).filter(Boolean));

/* ---------- VIZ.gstore：邻接矩阵 / 邻接表 / 矩阵的幂 / 邻接多重表 ---------- */
const GSP = [
  {name:'2013-7 由邻接矩阵求各顶点的度', g:'g13_7', mode:'mat'},
  {name:'2023-41 K 顶点（出度 > 入度）', g:'g23_41', mode:'mat'},
  {name:'2015-42 A² 的含义', g:'g15_42', mode:'pow', m:2},
  {name:'2024-4 邻接多重表求度', g:'g24_4', mode:'multi'},
  {name:'2021-41 奇度顶点个数判 EL 路径', g:'g21_41', mode:'mat'},
  {name:'2026-6 邻接表求入度', g:'g10_8', mode:'list'},
];
const matOf = G => { const n = G.V.length, A = Array.from({length:n}, ()=>Array(n).fill(0));
  G.E.forEach(e=>{ const i = G.V.indexOf(e.u), j = G.V.indexOf(e.v); A[i][j] = 1; if(!e.d) A[j][i] = 1; }); return A; };
const mmul = (A, B) => A.map((r,i)=>B[0].map((_,j)=>r.reduce((s,x,k)=>s + x*B[k][j], 0)));
VIZ.gstore = function(el, o){
  let pi = o.preset ?? 0, s = fromKey(GSP[pi]);
  function draw(){
    const {G, P} = gOf(s), A = matOf(G), n = G.V.length;
    const outd = A.map(r=>r.reduce((a,b)=>a+b, 0)), ind = G.V.map((_,j)=>A.reduce((a,r)=>a + r[j], 0));
    let hiV = {}, body = '';
    if(s.mode==='mat'){
      const K = G.dir ? G.V.filter((v,i)=>outd[i] > ind[i]) : [];
      const odd = G.dir ? [] : G.V.filter((v,i)=>outd[i] % 2);
      (G.dir ? K : odd).forEach(v=>hiV[v] = 'hub');
      body = `<table class="st"><tr><th></th>${G.V.map(v=>`<th>${esc(v)}</th>`).join('')}<th>${G.dir?'行和 = 出度':'行和 = 度'}</th></tr>
        ${A.map((r,i)=>`<tr><th>${esc(G.V[i])}</th>${r.map(x=>`<td${x?' class="hit"':''}>${x}</td>`).join('')}<td><b>${outd[i]}</b></td></tr>`).join('')}
        ${G.dir?`<tr><th>列和 = 入度</th>${ind.map(x=>`<td><b>${x}</b></td>`).join('')}<td></td></tr>`:''}</table>
        <div class="calc">${G.dir
          ? `有向图：<b>出度 = 该行 1 的个数，入度 = 该列 1 的个数</b>，度 = 出度 + 入度：${G.V.map((v,i)=>`${esc(v)} ${outd[i]}+${ind[i]}=<b>${outd[i]+ind[i]}</b>`).join('，')}
             <br>出度 > 入度的顶点（K 顶点）：<b>${K.length?K.map(esc).join('、'):'无'}</b>，共 ${K.length} 个（图中黄色）`
          : `无向图的矩阵对称，<b>度 = 该行 1 的个数</b>：${G.V.map((v,i)=>`${esc(v)}:${outd[i]}`).join('，')}；度之和 ${outd.reduce((a,b)=>a+b,0)} = 2 × 边数 ${G.E.length}
             <br>度为奇数的顶点：<b>${odd.length?odd.map(esc).join('、'):'无'}</b>（${odd.length} 个）→ ${odd.length===0||odd.length===2?'<b class="okc">0 或 2 个，连通图存在经过每条边恰好一次的 EL 路径</b>':'<b class="badc">不是 0 或 2 个，不存在 EL 路径</b>'}`}
          <br>邻接矩阵空间 ${tex('O(n^2)')}，求一个顶点的度扫一行（无向）或一行 + 一列（有向）：${tex('O(n)')}</div>`;
    } else if(s.mode==='list'){
      const rows = G.V.map(v=>({name:v + ' →', kind:'list', v:nb(G, v).filter(x=>x.e.u===v || !x.e.d).map(x=>x.to + (x.e.w!=null?`(${x.e.w})`:'')), hi:{}}));
      body = `<div class="drows">${drawRows(rows.map(r=>r.v.length?r:{...r, v:['∧']}))}</div>
        <div class="calc">邻接表：每个顶点一条边表，${G.dir?'有向图只记<b>出边</b>，表长 = 出度':'无向图每条边在两端各记一次，表长 = 度'}；空间 ${tex('O(|V|+|E|)')}
        ${G.dir?`<br>求某顶点的<b>入度</b>：出边表里查不到，只能把<b>所有</b>顶点的边表都扫一遍数“指向它”的结点 → ${tex('O(|V|+|E|)')}，即 ${tex('O(\\max(|V|,|E|))')}（想快就另建逆邻接表）
          <br>入度：${G.V.map((v,i)=>`${esc(v)} ${ind[i]}`).join('，')}`:''}</div>`;
    } else if(s.mode==='pow'){
      const m = Math.max(1, Math.min(6, +s.m||2)); let M = A; for(let k=1; k<m; k++) M = mmul(M, A);
      body = `<table class="st"><tr><th>${tex('A^{'+m+'}')}</th>${G.V.map(v=>`<th>${esc(v)}</th>`).join('')}</tr>
        ${M.map((r,i)=>`<tr><th>${esc(G.V[i])}</th>${r.map(x=>`<td${x?' class="hit"':''}>${x}</td>`).join('')}</tr>`).join('')}</table>
        <div class="calc">${tex('A^2[i][j]=\\sum_k A[i][k]\\cdot A[k][j]')}：只有 i→k 和 k→j 都有边时乘积为 1，所以它数的是“从 i 出发、经过一个中间点 k 到 j”的走法数
        <br>⇒ ${tex('A^{m}[i][j]')} = 从 i 到 j <b>长度为 m 的路径条数</b>${n>3?`；例如 ${tex(`A^{${m}}[${G.V[0]}][${G.V[3]}]=${M[0][3]}`)}：${m===2?`中间点可取 ${G.V.filter((_,k)=>A[0][k]&&A[k][3]).map(esc).join('、')||'无'}`:''}`:''}</div>
`;
    } else {
      const E = G.E, link = (k, x) => { for(let t=k+1; t<E.length; t++) if(E[t].u===x || E[t].v===x) return t; return null; };
      const first = v => { const t = E.findIndex(e=>e.u===v || e.v===v); return t<0 ? null : t; };
      body = `<table class="st"><tr><th>边结点</th><th>ivex</th><th>ilink</th><th>jvex</th><th>jlink</th></tr>
        ${E.map((e,k)=>{ const il = link(k, e.u), jl = link(k, e.v); return `<tr><td>#${k}</td><td>${G.V.indexOf(e.u)}（${esc(e.u)}）</td><td>${il==null?'∧':'#'+il}</td><td>${G.V.indexOf(e.v)}（${esc(e.v)}）</td><td>${jl==null?'∧':'#'+jl}</td></tr>`; }).join('')}</table>
        <table class="st"><tr><th>顶点</th><th>firstedge 起的链</th><th>度</th></tr>
        ${G.V.map(v=>{ const ch = []; let t = first(v); while(t!=null){ ch.push(t); t = link(t, v); } return `<tr><td>${esc(v)}</td><td>${ch.map(k=>`#${k}(${esc(E[k].u)},${esc(E[k].v)})`).join(' → ')||'∧'}</td><td><b>${ch.length}</b></td></tr>`; }).join('')}</table>
        <div class="calc">邻接多重表（无向图）：<b>每条边只存一个边结点</b>，同时挂在两个端点的链上——ivex 的下一条边沿 ilink 走，jvex 的下一条边沿 jlink 走
        <br>求度：从 firstedge 出发，<b>看当前顶点是这个结点的 ivex 还是 jvex，就沿对应的 link 走</b>，数一共经过几个边结点。更快的办法：把每个边结点还原成一条边，直接数出现次数
        <br>（这里链中的边按编号排列，原题图中的次序可能不同，度数不受影响）</div>`;
    }
    const d = drawG(G, P, {hiV});
    el.innerHTML = `<div class="vt">图的存储 ${gHelp}</div>
      ${o.lite?'':presetBar(GSP, pi)}
      ${params(el, o, `${gIn(s)}${seg('mode', [['mat','邻接矩阵'],['list','邻接表'],['pow','矩阵的幂'],['multi','邻接多重表']], s.mode)}<label>幂次 m <input name="m" type="number" min="1" max="6" value="${esc(s.m||2)}" style="width:60px"></label>`)}
      <div class="dsrow">${svgWrap(d.W, d.H, d.svg)}<div style="flex:1 1 320px">${body}</div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = fromKey(GSP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ---------- VIZ.gtrav：BFS / DFS 手动推进 + 列出全部可能序列 + 检验选项 ---------- */
const GTP = [
  {name:'2013-8 哪个不是 BFS 序列', g:'g13_8', mode:'bfs', start:'a', chk:'h c a b d e g f | e a f g b h c d | d b c a h e f g | a b c d h e f g'},
  {name:'2016-6 哪个不是 DFS 序列', g:'g16_6', mode:'dfs', start:'V1', chk:'V1 V5 V4 V3 V2 | V1 V3 V2 V5 V4 | V1 V2 V5 V4 V3 | V1 V2 V3 V4 V5'},
  {name:'2015-5 不同 DFS 序列的个数', g:'g15_5', mode:'dfs', start:'v0', chk:''},
  {name:'2023-6 边权都为 1：BFS 层数就是最短路径', g:'g13_8', mode:'bfs', start:'a', chk:''},
];
function travRun(G, s0, mode){
  const S = [], vis = new Set(), seq = [], tree = [], post = [], lev = {};
  const snap = (ds, cur, msg, back) => S.push({seq:[...seq], ds:[...ds], cur, tree:[...tree], msg, back, lev:{...lev}});
  for(const r of [s0, ...G.V.filter(v=>v!==s0)]){
    if(vis.has(r) || !G.V.includes(r)) continue;
    vis.add(r); seq.push(r); lev[r] = 0;
    if(mode==='bfs'){
      const q = [r]; snap(q, r, `${r===s0?'':'前面的顶点访问完了，图不连通，'}访问 ${r} 并入队`);
      while(q.length){ const u = q.shift(); const nx = nb(G, u).filter(x=>!vis.has(x.to));
        if(!nx.length){ snap(q, u, `${u} 出队，它没有未访问的邻接点`); continue; }
        uniq(nx.map(x=>x.to)).forEach(v=>{ const x = nx.find(y=>y.to===v); vis.add(v); seq.push(v); tree.push(x.e.i); lev[v] = lev[u] + 1; q.push(v);
          snap(q, v, `${u} 出队（或正在处理），访问它的未访问邻接点 ${v}，入队；${v} 在第 ${lev[v]} 层`); }); }
    } else {
      const st = [r]; snap(st, r, `${r===s0?'':'图不连通，'}访问 ${r}，入栈（进入递归）`);
      while(st.length){ const u = st[st.length-1], x = nb(G, u).find(y=>!vis.has(y.to));
        if(x){ vis.add(x.to); seq.push(x.to); tree.push(x.e.i); lev[x.to] = lev[u] + 1; st.push(x.to); snap(st, x.to, `${u} 的第一个未访问邻接点是 ${x.to} → 访问，入栈`); }
        else { st.pop(); post.push(u); snap(st, st[st.length-1], `${u} 的邻接点都访问过了 → ${u} 出栈（递归返回）${st.length?'，回溯到 '+st[st.length-1]:''}`, u); } }
    }
  }
  return {S, post};
}
function allSeq(G, s, mode, cap=3000){
  const out = [];
  if(mode==='dfs') (function go(seq, st, vis){ if(out.length>=cap) return;
    let k = st.length; while(k && !nb(G, st[k-1]).some(x=>!vis.has(x.to))) k--;
    if(!k){ out.push(seq.join(' ')); return; }
    uniq(nb(G, st[k-1]).filter(x=>!vis.has(x.to)).map(x=>x.to)).forEach(v=>{ vis.add(v); go([...seq, v], [...st.slice(0,k), v], vis); vis.delete(v); });
  })([s], [s], new Set([s]));
  else (function go(seq, h, vis){ if(out.length>=cap) return;
    while(h < seq.length && !nb(G, seq[h]).some(x=>!vis.has(x.to))) h++;
    if(h>=seq.length){ out.push(seq.join(' ')); return; }
    const c = uniq(nb(G, seq[h]).filter(x=>!vis.has(x.to)).map(x=>x.to));
    const perms = a => a.length<=1 ? [a] : a.flatMap((x,i)=>perms([...a.slice(0,i), ...a.slice(i+1)]).map(p=>[x, ...p]));
    perms(c).forEach(p=>{ p.forEach(v=>vis.add(v)); go([...seq, ...p], h+1, vis); p.forEach(v=>vis.delete(v)); });
  })([s], 0, new Set([s]));
  return uniq(out);
}
function judge(all, seq){
  const str = seq.join(' '); if(all.includes(str)) return {ok:true};
  let k = 0; while(k < seq.length && all.some(a=>a.split(' ').slice(0, k+1).join(' ')===seq.slice(0, k+1).join(' '))) k++;
  const nx = uniq(all.filter(a=>a.split(' ').slice(0, k).join(' ')===seq.slice(0, k).join(' ')).map(a=>a.split(' ')[k]).filter(Boolean));
  return {ok:false, k, nx};
}
VIZ.gtrav = function(el, o){
  let pi = o.preset ?? 0, s = fromKey(GTP[pi]), st = 0;
  function draw(){
    const {G, P} = gOf(s), start = G.V.includes(s.start) ? s.start : G.V[0];
    if(!start){ el.innerHTML = '<div class="calc">图为空</div>'; return; }
    const R = travRun(G, start, s.mode); st = Math.min(st, R.S.length-1); const x = R.S[st];
    const hiV = {}; x.seq.forEach(v=>hiV[v] = 'sw'); if(x.back) hiV[x.back] = 'cl'; if(x.cur) hiV[x.cur] = 'rt';
    const hiE = {}; x.tree.forEach(i=>hiE[i] = 'hot');
    const d = drawG(G, P, {hiV, hiE, sub:s.mode==='bfs'?Object.fromEntries(Object.entries(x.lev).map(([k,v])=>[k, '层'+v])):null});
    const all = allSeq(G, start, s.mode), cks = ckList(s.chk);
    const ckHtml = cks.map((q,i)=>{ const al = q[0]===start ? all : allSeq(G, q[0], s.mode), r = judge(al, q);
      return `<li>${String.fromCharCode(65+i)}. <code>${esc(q.join(','))}</code> ${r.ok?'<b class="okc">✓ 是</b>':`<b class="badc">✗ 不是</b>：前 ${r.k} 个都对，第 ${r.k+1} 个只能是 ${r.nx.map(esc).join(' / ')||'（序列已结束）'}，却写了 ${esc(q[r.k]||'—')}`}</li>`; }).join('');
    el.innerHTML = `<div class="vt">${s.mode==='bfs'?'广度优先 BFS：队列，一层一层':'深度优先 DFS：栈（递归），一条路走到底再回溯'} ${gHelp}</div>
      ${o.lite?'':presetBar(GTP, pi)}
      ${params(el, o, `${gIn(s)}${seg('mode', [['bfs','BFS'],['dfs','DFS']], s.mode)}<label>起点 <input name="start" value="${esc(s.start)}" style="width:50px"></label><label>检验序列（用 | 分隔） <input name="chk" value="${esc(s.chk)}" style="width:330px"></label>`)}
      <div class="dsrow">${svgWrap(d.W, d.H, d.svg, '绿 = 已访问，蓝 = 当前，粗线 = 遍历树的边')}<div style="flex:1 1 280px">
      <div class="drows">${drawRows([{name:'访问序列', kind:'arr', v:x.seq, hi:{[x.seq.length-1]:'cur'}}, {name:s.mode==='bfs'?'队列（左出右进）':'栈（右端是栈顶）', kind:'arr', v:x.ds.length?x.ds:[' '], hi:{}}])}</div>
      ${stepBar(st, R.S.length-1)}
      <div class="calc">${esc(x.msg)}${s.mode==='dfs'&&st===R.S.length-1?`<br>出栈（递归返回）次序：<code>${esc(R.post.join(' '))}</code>——有向无环图里，它的逆序就是一个拓扑序列（2020-6）`:''}
      ${s.mode==='bfs'&&st===R.S.length-1?`<br>BFS 的层号就是从 ${esc(start)} 出发的<b>最少边数</b>：边权全为 1 时 BFS 就能求单源最短路径；Prim / Kruskal 求的是生成树，不保证最短路径（2023-6）`:''}</div>
      </div></div>
      <div class="calc">从 ${esc(start)} 出发，邻接点次序任意时，${s.mode==='bfs'?'BFS':'DFS'} 序列一共 <b>${all.length}</b> 种${all.length<=12?'：<br>'+all.map(a=>`<code>${esc(a)}</code>`).join('　'):'（太多，不一一列出）'}
      <br>判断方法：${s.mode==='bfs'?'先访问的顶点，它的邻接点必须<b>先于</b>后访问顶点的邻接点出现——逐个出队，看接下来的几个是不是它的全部未访问邻接点':'下一个顶点必须是“栈中最靠上、还有未访问邻接点的顶点”的邻接点；栈顶没有未访问邻接点时才能回溯'}
      ${ckHtml?`<ul>${ckHtml}</ul>`:''}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = fromKey(GTP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.mst：Prim / Kruskal 逐步 + 最小生成树是否唯一 ---------- */
const MSP = [
  {name:'2017-42 Prim 从 A 出发', g:'g17_42', alg:'prim', start:'A'},
  {name:'2015-6 Kruskal 第 2 条边', g:'g15_6', alg:'kruskal', start:'V4'},
  {name:'2015-6 Prim 从 V4 出发', g:'g15_6', alg:'prim', start:'V4'},
  {name:'2020-7 Kruskal 加边次序', g:'g20_7', alg:'kruskal', start:'a'},
  {name:'2018-42 光缆铺设（两种方案）', g:'g18_42', alg:'kruskal', start:'TL'},
  {name:'2012-8 权值全相等的环', g:'g12_8', alg:'prim', start:'a'},
];
function primRun(G, s){
  const S = [s], ch = [], out = [{S:[...S], ch:[], cand:[], msg:`从 ${s} 出发：S = {${s}}`}];
  while(S.length < G.V.length){
    const cand = G.E.filter(e=>S.includes(e.u) !== S.includes(e.v)); if(!cand.length){ out.push({S:[...S], ch:[...ch], cand:[], msg:'没有跨越 S 内外的边了：图不连通，没有生成树'}); break; }
    const mn = Math.min(...cand.map(e=>e.w)), best = cand.filter(e=>e.w===mn), e = best[0], nv = S.includes(e.u) ? e.v : e.u;
    S.push(nv); ch.push(e.i);
    out.push({S:[...S], ch:[...ch], cand:cand.map(c=>c.i), pick:e.i, nv,
      msg:`候选边（一端在 S 内、一端在 S 外）：${cand.map(ewl).join('，')}；最小的是 ${mn}${best.length>1?`（并列 ${best.length} 条：${best.map(ewl).join('、')}，选哪条都对）`:''} → 选 ${ewl(e)}，把 ${nv} 加入 S`});
  }
  return out;
}
function kruskalRun(G){
  const par = {}; G.V.forEach(v=>par[v] = v); const f = v => par[v]===v ? v : (par[v] = f(par[v]));
  const sorted = [...G.E].sort((a,b)=>a.w - b.w || a.i - b.i), ch = [], rej = [];
  const out = [{ch:[], rej:[], msg:`把边按权值从小到大排好：${sorted.map(ewl).join('，')}`}];
  for(const e of sorted){
    if(ch.length===G.V.length-1) break;
    const a = f(e.u), b = f(e.v);
    if(a===b){ rej.push(e.i); out.push({ch:[...ch], rej:[...rej], cur:e.i, msg:`${ewl(e)}：${e.u} 和 ${e.v} 已经连通，加进来会成环 → 舍弃`}); continue; }
    const ties = sorted.filter(x=>x!==e && x.w===e.w && !ch.includes(x.i) && !rej.includes(x.i) && f(x.u)!==f(x.v));
    par[a] = b; ch.push(e.i);
    out.push({ch:[...ch], rej:[...rej], cur:e.i, msg:`${ewl(e)} 是剩下的最短边，两端不连通 → 选入${ties.length?`（同样权值 ${e.w} 的 ${ties.map(ewl).join('、')} 此刻也可以先选）`:''}`});
  }
  return out;
}
function allMST(G){
  const n = G.V.length, E = G.E; if(E.length > 18 || n < 2) return null;
  let best = Infinity, sets = [];
  (function go(k, pick){ if(pick.length===n-1){
      const par = {}; G.V.forEach(v=>par[v] = v); const f = v => par[v]===v ? v : (par[v] = f(par[v]));
      for(const i of pick){ const a = f(E[i].u), b = f(E[i].v); if(a===b) return; par[a] = b; }
      const c = pick.reduce((s,i)=>s + E[i].w, 0); if(c < best){ best = c; sets = [pick.slice()]; } else if(c===best) sets.push(pick.slice()); return; }
    if(k>=E.length || E.length - k < n-1 - pick.length) return;
    pick.push(k); go(k+1, pick); pick.pop(); go(k+1, pick); })(0, []);
  return {best, sets};
}
VIZ.mst = function(el, o){
  let pi = o.preset ?? 0, s = fromKey(MSP[pi]), st = 0;
  function draw(){
    const {G, P} = gOf(s); G.E.forEach(e=>{ if(e.w==null) e.w = 1; });
    const start = G.V.includes(s.start) ? s.start : G.V[0];
    const R = s.alg==='prim' ? primRun(G, start) : kruskalRun(G); st = Math.min(st, R.length-1); const x = R[st];
    const hiE = {}, hiV = {};
    (x.cand||[]).forEach(i=>hiE[i] = 'in'); (x.rej||[]).forEach(i=>hiE[i] = 'd'); x.ch.forEach(i=>hiE[i] = 'hot');
    if(s.alg==='prim'){ x.S.forEach(v=>hiV[v] = 'sw'); if(x.nv) hiV[x.nv] = 'rt'; }
    else { x.ch.forEach(i=>{ hiV[G.E[i].u] = 'sw'; hiV[G.E[i].v] = 'sw'; }); if(x.cur!=null && !x.rej.includes(x.cur)){ hiV[G.E[x.cur].u] = 'rt'; hiV[G.E[x.cur].v] = 'rt'; } }
    if(s.alg==='prim' && x.pick!=null) hiE[x.pick] = 'hot';
    const d = drawG(G, P, {hiE, hiV}), M = allMST(G), cost = x.ch.reduce((a,i)=>a + G.E[i].w, 0);
    const picked = x.ch.map((i,k)=>`<span>${k+1}. ${esc(ewl(G.E[i]))}</span>`).join('　');
    el.innerHTML = `<div class="vt">最小生成树：${s.alg==='prim'?'Prim —— 从一个顶点长大，每次加“连到树外的最短边”':'Kruskal —— 从最短的边开始挑，成环就跳过'} ${gHelp}</div>
      ${o.lite?'':presetBar(MSP, pi)}
      ${params(el, o, `${gIn(s)}${seg('alg', [['prim','Prim'],['kruskal','Kruskal']], s.alg)}<label>Prim 起点 <input name="start" value="${esc(s.start)}" style="width:50px"></label>`)}
      <div class="dsrow">${svgWrap(d.W, d.H, d.svg, s.alg==='prim'?'粗蓝 = 已选边，黄 = 本步候选边，绿 = 已在树中的顶点':'粗蓝 = 已选边，虚线 = 因成环舍弃')}<div style="flex:1 1 300px">
      ${stepBar(st, R.length-1)}
      <div class="calc">${esc(x.msg)}<br>已选：${picked||'—'}　当前代价 <b>${cost}</b></div>
      ${M&&M.sets.length?`<div class="calc">最小代价 <b>${M.best}</b>；不同的最小生成树共 <b>${M.sets.length}</b> 棵${M.sets.length>1?'（有等权边可以互换，树形不唯一，但代价唯一）':'（唯一）'}
        ${M.sets.length>1&&M.sets.length<=6?'<br>'+M.sets.map((t,k)=>`方案 ${k+1}：${t.map(i=>esc(ewl(G.E[i]))).join(' ')}`).join('<br>'):''}</div>`:''}
      </div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = fromKey(MSP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.dijk：Dijkstra 表格逐趟 + 2009-41 的“贪心走最近邻”反例 ---------- */
const DJP = [
  {name:'2012-7 从 a 出发', g:'g12_7', mode:'dij', src:'a', tgt:''},
  {name:'2016-8 从 1 出发', g:'g16_8', mode:'dij', src:'1', tgt:''},
  {name:'2021-8 求第二条后 dist', g:'g21_8', mode:'dij', src:'1', tgt:''},
  {name:'2014-42 R1 到各子网（N 表示子网）', g:'g14_42', mode:'dij', src:'R1', tgt:''},
  {name:'2009-41 反例 1：走最近邻不是最短', g:'g09a', mode:'greedy', src:'1', tgt:'3'},
  {name:'2009-41 反例 2：走进死路', g:'g09b', mode:'greedy', src:'1', tgt:'3'},
];
function dijRun(G, s){
  const d = {}, p = {}, fin = {[s]:true}, cols = [];
  G.V.forEach(v=>{ d[v] = Infinity; p[v] = null; }); d[s] = 0;
  nb(G, s).forEach(x=>{ if(x.e.w < d[x.to]){ d[x.to] = x.e.w; p[x.to] = s; } });
  while(true){
    const rest = G.V.filter(v=>!fin[v] && d[v] < Infinity); if(!rest.length) break;
    const u = rest.reduce((a,b)=>d[b] < d[a] ? b : a), col = {d:{...d}, p:{...p}, pick:u, fin:{...fin}};
    fin[u] = true; const upd = [];
    nb(G, u).forEach(x=>{ if(!fin[x.to] && d[u] + x.e.w < d[x.to]){ upd.push(`${x.to}：${d[x.to]===Infinity?'∞':d[x.to]} → ${d[u]}+${x.e.w}=${d[u]+x.e.w}`); d[x.to] = d[u] + x.e.w; p[x.to] = u; } });
    col.upd = upd; col.after = {...d}; cols.push(col);
  }
  return {cols, d, p};
}
const pathOf = (p, v) => { const a = []; let x = v; while(x!=null){ a.unshift(x); x = p[x]; } return a; };
VIZ.dijk = function(el, o){
  let pi = o.preset ?? 0, s = fromKey(DJP[pi]), st = 0;
  function draw(){
    const {G, P} = gOf(s); G.E.forEach(e=>{ if(e.w==null) e.w = 1; });
    const src = G.V.includes(s.src) ? s.src : G.V[0], R = dijRun(G, src), others = G.V.filter(v=>v!==src);
    let body = '', hiV = {}, hiE = {};
    if(s.mode==='dij'){
      st = Math.min(st, R.cols.length); const shown = R.cols.slice(0, st), last = shown[shown.length-1];
      hiV[src] = 'sw'; shown.forEach(c=>hiV[c.pick] = 'sw'); if(last) hiV[last.pick] = 'rt';
      const pp = last ? {...last.p} : {}; shown.forEach(c=>{ const v = c.pick; const pr = c.p[v]; const e = G.E.find(e=>(e.u===pr && e.v===v) || (!e.d && e.u===v && e.v===pr)); if(e) hiE[e.i] = 'hot'; });
      const cell = (c, v) => { if(c.fin[v]) return '<td></td>'; const dv = c.d[v]; return `<td${c.pick===v?' class="hit"':''}>${dv===Infinity?'∞':`${dv}<br><small>${esc(pathOf(c.p, v).join('→'))}</small>`}</td>`; };
      body = `<table class="st"><tr><th>顶点</th>${R.cols.map((_,k)=>`<th>第 ${k+1} 趟</th>`).join('')}</tr>
        ${others.map(v=>`<tr><th>${esc(v)}</th>${R.cols.map((c,k)=>k<st?cell(c, v):'<td></td>').join('')}</tr>`).join('')}
        <tr><th>集合 S</th>${R.cols.map((c,k)=>`<td>${k<st?'{'+esc([src, ...R.cols.slice(0,k+1).map(x=>x.pick)].join(','))+'}':''}</td>`).join('')}</tr></table>
        ${stepBar(st, R.cols.length)}
        <div class="calc">${!st?`初始：S = {${esc(src)}}，dist 取 ${esc(src)} 的出边权值，其余 ∞`
          :`第 ${st} 趟：S 外 dist 最小的是 <b>${esc(last.pick)}</b>（${last.d[last.pick]}，路径 ${esc(pathOf(last.p, last.pick).join('→'))}）→ 加入 S，它的最短路径就此确定
          <br>用 ${esc(last.pick)} 更新其余顶点：${last.upd.length?last.upd.map(esc).join('；'):'没有变短的'}
          <br>dist[${others.map(esc).join(', ')}] = [${others.map(v=>last.after[v]===Infinity?'∞':last.after[v]).join(', ')}]`}
          <br>确定次序：${R.cols.slice(0, st).map(c=>`<b>${esc(c.pick)}</b>(${c.d[c.pick]})`).join(' → ')||'—'}</div>`;
    } else {
      const tgt = G.V.includes(s.tgt) ? s.tgt : G.V[G.V.length-1], path = [src]; let u = src, len = 0, stuck = false;
      while(u!==tgt){ const c = nb(G, u).filter(x=>!path.includes(x.to)); if(!c.length){ stuck = true; break; }
        const x = c.reduce((a,b)=>b.e.w < a.e.w ? b : a); path.push(x.to); len += x.e.w; hiE[x.e.i] = 'hot'; u = x.to; }
      path.forEach(v=>hiV[v] = 'sw'); hiV[path[path.length-1]] = stuck ? 'hub' : 'rt';
      const best = R.d[tgt];
      body = `<div class="calc">题中的方法：每次从当前顶点 u 走到<b>离 u 最近</b>且不在路径中的顶点
        <br>走出的路径：<b>${esc(path.join(' → '))}</b>${stuck?`，到 ${esc(u)} 后没有可走的顶点了 → <b class="badc">根本到不了 ${esc(tgt)}</b>`:`，长度 <b>${len}</b>`}
        <br>真正的最短路径（Dijkstra）：${best===Infinity?'不可达':`<b>${esc(pathOf(R.p, tgt).join(' → '))}</b>，长度 <b>${best}</b>`}
        <br>${!stuck&&len>best?'<b class="badc">局部最近 ≠ 全局最短</b>：它只看一步，Dijkstra 每次比较的是“从源点出发的总距离”':''}
        <br><small>（自拟反例，作用与官方答案的图相同）</small></div>`;
    }
    const d = drawG(G, P, {hiV, hiE});
    el.innerHTML = `<div class="vt">${s.mode==='dij'?'Dijkstra：每趟确定一个离源点最近的顶点，再用它去更新别人':'2009-41：“每步走最近的邻居”能求最短路径吗'} ${gHelp}</div>
      ${o.lite?'':presetBar(DJP, pi)}
      ${params(el, o, `${gIn(s)}${seg('mode', [['dij','Dijkstra'],['greedy','走最近邻']], s.mode)}<label>源点 <input name="src" value="${esc(s.src)}" style="width:50px"></label><label>终点（走最近邻用） <input name="tgt" value="${esc(s.tgt)}" style="width:50px"></label>`)}
      <div class="dsrow">${svgWrap(d.W, d.H, d.svg, s.mode==='dij'?'绿 = 已确定最短路径，蓝 = 本趟确定，粗线 = 最短路径树':'粗线 = 题中方法走出的路径')}<div style="flex:1 1 340px">${body}</div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = fromKey(DJP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.topo：入度表逐步删点 + 全部拓扑序列 + 检验选项 ---------- */
const TPP = [
  {name:'2010-8 不同拓扑序列的个数', g:'g10_8', chk:''},
  {name:'2014-7 可能的拓扑序列', g:'g14_7', chk:'3 1 2 4 5 6 | 3 1 2 4 6 5 | 3 1 4 2 5 6 | 3 1 4 2 6 5'},
  {name:'2018-7 不是拓扑序列的是', g:'g18_7', chk:'1 5 2 3 6 4 | 5 1 2 6 3 4 | 5 1 2 3 6 4 | 5 2 1 6 3 4'},
  {name:'2021-7 拓扑序列个数', g:'g21_7', chk:''},
  {name:'2012-6 上三角邻接矩阵', g:'g12_6', chk:''},
];
function allTopo(G, cap=2000){
  const ind = {}; G.V.forEach(v=>ind[v] = 0); G.E.forEach(e=>ind[e.v]++);
  const out = [], used = new Set();
  (function go(seq){ if(out.length>=cap) return; if(seq.length===G.V.length){ out.push(seq.join(' ')); return; }
    G.V.filter(v=>!used.has(v) && ind[v]===0).forEach(v=>{ used.add(v); G.E.forEach(e=>{ if(e.u===v) ind[e.v]--; }); go([...seq, v]); G.E.forEach(e=>{ if(e.u===v) ind[e.v]++; }); used.delete(v); }); })([]);
  return out;
}
VIZ.topo = function(el, o){
  let pi = o.preset ?? 0, s = fromKey(TPP[pi]), st = 0;
  function draw(){
    const {G, P} = gOf(s); G.E.forEach(e=>e.d = true);
    const ind = {}; G.V.forEach(v=>ind[v] = 0); G.E.forEach(e=>ind[e.v]++);
    const S = [{ind:{...ind}, out:[], z:G.V.filter(v=>ind[v]===0), msg:'先数每个顶点的入度'}], done = new Set();
    while(done.size < G.V.length){
      const z = G.V.filter(v=>!done.has(v) && ind[v]===0);
      if(!z.length){ S.push({ind:{...ind}, out:[...done], z:[], cycle:true, msg:`剩下的顶点 ${G.V.filter(v=>!done.has(v)).join('、')} 入度都不为 0 → 有回路，不存在拓扑序列`}); break; }
      const v = z[0]; done.add(v); const dec = G.E.filter(e=>e.u===v).map(e=>e.v); dec.forEach(w=>ind[w]--);
      S.push({ind:{...ind}, out:[...done], z, v, msg:`入度为 0 的顶点：${z.join('、')}${z.length>1?'（不止一个 → 拓扑序列不唯一，这里取编号最小的）':'（只有一个，别无选择）'} → 输出 ${v}，删去它的出边${dec.length?'，'+dec.join('、')+' 的入度各减 1':''}`});
    }
    st = Math.min(st, S.length-1); const x = S[st];
    const hiV = {}, hiE = {}; x.out.forEach(v=>hiV[v] = 'cl'); x.z.forEach(v=>{ if(!x.out.includes(v)) hiV[v] = 'hub'; }); if(x.v) hiV[x.v] = 'rt';
    G.E.forEach(e=>{ if(x.out.includes(e.u)) hiE[e.i] = 'd'; });
    const d = drawG(G, P, {hiV, hiE}), all = allTopo(G);
    const post = [], vis = new Set(); (function(){ const go = u => { vis.add(u); nb(G, u).forEach(y=>{ if(!vis.has(y.to)) go(y.to); }); post.push(u); }; G.V.forEach(v=>{ if(!vis.has(v)) go(v); }); })();
    const ck = ckList(s.chk).map((q,i)=>{ let why = '';
      if(q.length!==G.V.length || uniq(q).length!==q.length || q.some(v=>!G.V.includes(v))) why = '顶点不全或有重复';
      else { const bad = G.E.find(e=>q.indexOf(e.u) > q.indexOf(e.v)); if(bad) why = `有边 <${bad.u},${bad.v}>，${bad.v} 却排在 ${bad.u} 前面`; }
      return `<li>${String.fromCharCode(65+i)}. <code>${esc(q.join(','))}</code> ${why?`<b class="badc">✗ 不是</b>：${esc(why)}`:'<b class="okc">✓ 是</b>'}</li>`; }).join('');
    el.innerHTML = `<div class="vt">拓扑排序：反复输出一个入度为 0 的顶点，并删掉它的出边 ${gHelp}</div>
      ${o.lite?'':presetBar(TPP, pi)}
      ${params(el, o, `${gIn(s)}<label>检验序列（用 | 分隔） <input name="chk" value="${esc(s.chk)}" style="width:330px"></label>`)}
      <div class="dsrow">${svgWrap(d.W, d.H, d.svg, '灰 = 已输出，黄 = 当前入度为 0 的候选，蓝 = 本步输出，虚线 = 已删除的边')}<div style="flex:1 1 300px">
      <table class="st"><tr><th>顶点</th>${G.V.map(v=>`<th>${esc(v)}</th>`).join('')}</tr><tr><th>入度</th>${G.V.map(v=>`<td${x.out.includes(v)?' class="lbl"':x.ind[v]===0?' class="hit"':''}>${x.out.includes(v)?'—':x.ind[v]}</td>`).join('')}</tr></table>
      <div class="drows">${drawRows([{name:'输出', kind:'arr', v:x.out.length?x.out:[' '], hi:{[x.out.length-1]:'cur'}}])}</div>
      ${stepBar(st, S.length-1)}
      <div class="calc">${esc(x.msg)}</div></div></div>
      <div class="calc">${all.length?`全部拓扑序列共 <b>${all.length}</b> 种${all.length<=12?'：'+all.map(a=>`<code>${esc(a)}</code>`).join('　'):''}${all.length===1?'——每一步都只有一个入度为 0 的顶点，所以唯一':''}`:'<b class="badc">有回路，没有拓扑序列</b>'}
        <br>DFS 退出递归的次序：<code>${esc(post.join(' '))}</code>，倒过来 <code>${esc([...post].reverse().join(' '))}</code>${all.length?' 是一个拓扑序列（在退出递归时输出 = 逆拓扑序列，2020-6）':''}
        ${ck?`<ul>${ck}</ul>`:''}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = fromKey(TPP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.aoe：ve 正推、vl 逆推、e/l/余量、全部关键路径 ---------- */
const AOP = [
  {name:'2013-9 加快哪些活动能缩短工期', g:'g13_9'},
  {name:'2019-5 活动 d 的 e 和 l', g:'g19_5'},
  {name:'2022-7 时间余量最大的活动', g:'g22_7'},
  {name:'2011-41 关键路径与长度', g:'g11_41'},
  {name:'2025-42 12 个活动的 AOE 网', g:'g25_42'},
];
GR.g11_41 = {e:'0>1:4 0>2:6 1>2:5 2>3:4 2>4:3 3>5:3 4>5:3', pos:{0:[40,110], 1:[150,40], 2:[260,110], 3:[370,40], 4:[370,180], 5:[480,110]}};
VIZ.aoe = function(el, o){
  let pi = o.preset ?? 0, s = fromKey(AOP[pi]), st = 0;
  function draw(){
    const {G, P} = gOf(s); G.E.forEach(e=>{ e.d = true; if(e.w==null) e.w = 0; });
    const order = (allTopo(G, 1)[0]||'').split(' ').filter(Boolean);
    if(order.length!==G.V.length){ el.innerHTML = '<div class="calc">图中有回路，不是 AOE 网</div>'; return; }
    const ve = {}, vl = {}, S = [{msg:'先按拓扑序列正推 ve（事件最早发生时间），再按逆拓扑序列反推 vl（最迟发生时间）：拓扑序列 ' + order.join(' ')}];
    order.forEach(v=>{ const inn = G.E.filter(e=>e.v===v);
      ve[v] = inn.length ? Math.max(...inn.map(e=>ve[e.u] + e.w)) : 0;
      S.push({ph:'ve', v, msg:inn.length?`ve(${v}) = max{ ${inn.map(e=>`ve(${e.u})+${elab(e)}=${ve[e.u]}+${e.w}`).join('，')} } = ${ve[v]}——所有前驱活动都完成，事件才能发生，所以取最大`:`ve(${v}) = 0（源点）`}); });
    const T = Math.max(...order.map(v=>ve[v]));
    [...order].reverse().forEach(v=>{ const outE = G.E.filter(e=>e.u===v);
      vl[v] = outE.length ? Math.min(...outE.map(e=>vl[e.v] - e.w)) : T;
      S.push({ph:'vl', v, msg:outE.length?`vl(${v}) = min{ ${outE.map(e=>`vl(${e.v})−${elab(e)}=${vl[e.v]}−${e.w}`).join('，')} } = ${vl[v]}——不能耽误任何一个后继，所以取最小`:`vl(${v}) = ve(${v}) = ${T}（汇点，工期 ${T}）`}); });
    const A = G.E.map(e=>({e, ee:ve[e.u], l:vl[e.v] - e.w})); A.forEach(a=>a.sl = a.l - a.ee);
    S.push({ph:'act', msg:`活动 <u,v>：e = ve(u)，l = vl(v) − 持续时间，余量 = l − e；余量为 0 的是关键活动`});
    st = Math.min(st, S.length-1); const x = S[st], upto = S.slice(1, st+1);
    const veS = {}, vlS = {}; upto.forEach(y=>{ if(y.ph==='ve') veS[y.v] = ve[y.v]; if(y.ph==='vl') vlS[y.v] = vl[y.v]; });
    const crit = A.filter(a=>a.sl===0).map(a=>a.e), hiE = {}, hiV = {};
    if(x.ph==='act') crit.forEach(e=>hiE[e.i] = 'hot');
    if(x.v) hiV[x.v] = 'rt';
    const paths = []; const srcs = order.filter(v=>!G.E.some(e=>e.v===v));
    srcs.forEach(r=>{ const go = (u, acc) => { if(paths.length > 30) return; const nx = crit.filter(e=>e.u===u); if(!nx.length){ if(ve[u]===T) paths.push(acc); return; } nx.forEach(e=>go(e.v, [...acc, e])); }; go(r, []); });
    const common = crit.filter(e=>paths.every(p=>p.includes(e)));
    const maxSl = Math.max(...A.map(a=>a.sl));
    const d = drawG(G, P, {hiE, hiV, sub:Object.fromEntries(G.V.map(v=>[v, (veS[v]!=null?veS[v]:'?') + ' / ' + (vlS[v]!=null?vlS[v]:'?')]))});
    el.innerHTML = `<div class="vt">AOE 网与关键路径：边 = 活动（带持续时间），顶点 = 事件 ${gHelp}</div>
      ${o.lite?'':presetBar(AOP, pi)}
      ${params(el, o, gIn(s))}
      <div class="dsrow">${svgWrap(d.W, d.H, d.svg, '顶点下方 = ve / vl；最后一步粗线 = 关键活动')}<div style="flex:1 1 320px">
      <table class="st"><tr><th>事件</th>${order.map(v=>`<th>${esc(v)}</th>`).join('')}</tr>
        <tr><th>ve</th>${order.map(v=>`<td${x.ph==='ve'&&x.v===v?' class="cur"':''}>${veS[v]??''}</td>`).join('')}</tr>
        <tr><th>vl</th>${order.map(v=>`<td${x.ph==='vl'&&x.v===v?' class="cur"':''}${vlS[v]!=null&&vlS[v]===ve[v]&&x.ph==='act'?' class="hit"':''}>${vlS[v]??''}</td>`).join('')}</tr></table>
      ${stepBar(st, S.length-1)}
      <div class="calc">${x.ph==='act'?x.msg:esc(x.msg)}</div></div></div>
      ${x.ph==='act'?`<table class="st"><tr><th>活动</th>${A.map(a=>`<th>${esc(elab(a.e))}</th>`).join('')}</tr>
        <tr><th>持续</th>${A.map(a=>`<td>${a.e.w}</td>`).join('')}</tr>
        <tr><th>e = ve(u)</th>${A.map(a=>`<td>${a.ee}</td>`).join('')}</tr>
        <tr><th>l = vl(v) − 持续</th>${A.map(a=>`<td>${a.l}</td>`).join('')}</tr>
        <tr><th>余量 l − e</th>${A.map(a=>`<td class="${a.sl===0?'hit':a.sl===maxSl?'miss':''}">${a.sl}</td>`).join('')}</tr></table>
      <div class="calc">工期（最短完成时间）= ve(汇点) = <b>${T}</b>；关键活动：<b>${crit.map(e=>esc(elab(e))).join('、')}</b>；余量最大：${A.filter(a=>a.sl===maxSl).map(a=>esc(elab(a.e))).join('、')}（${maxSl}）
        <br>关键路径共 <b>${paths.length}</b> 条：${paths.map(p=>`<code>${esc(p.map(elab).join(' '))}</code>`).join('　')}
        <br>${paths.length>1?`有多条关键路径时，<b>只缩短一条路径上的活动不能缩短工期</b>；要选一组能“覆盖每一条关键路径”的活动同时加快。所有关键路径都经过的活动：${common.length?common.map(e=>esc(elab(e))).join('、'):'无'}`:'只有一条关键路径：缩短其中任一关键活动（在它仍是关键路径的范围内）都能缩短工期'}</div>`:''}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = fromKey(AOP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};
})();

/* ================= 第7章 · 查找 ================= */
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire} = window.__vizco;
const {clone, Tx, stepBar, stepTo, svgWrap, drawRows, parseBT, drawBT, nodesOf, height} = window.__ds;
const items = s => String(s).split(/[\s,，、]+/).filter(Boolean);
const numv = x => isNaN(+x) ? x : +x;
const cmpv = (a, b) => (typeof a==='number' && typeof b==='number') ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
const frac = (s, n) => n ? `${s}/${n} ≈ ${(s/n).toFixed(2)}` : '—';
const ckSeqs = s => String(s||'').split(/[|｜]/).map(x=>items(x).map(numv)).filter(x=>x.length);

/* ---------- VIZ.bsearch：折半查找 + 判定树 ---------- */
const BSP = [
  {name:'2010-9 n=16 查找失败最多比较几次', a:'', n:16, key:'17', rnd:'floor'},
  {name:'2017-8 n=10 向下取整', a:'', n:10, key:'7', rnd:'floor'},
  {name:'2017-8 n=10 向上取整', a:'', n:10, key:'7', rnd:'ceil'},
  {name:'2013-42 4 个元素折半查找', a:'do for repeat while', n:4, key:'while', rnd:'floor'},
  {name:'2023-8 n=600 最多比较次数', a:'', n:600, key:'601', rnd:'floor'},
];
function bsTree(vals, rnd){
  function go(l, r, d){ if(l > r) return null; const m = rnd==='ceil' ? Math.ceil((l+r)/2) : (l+r)>>1;
    const n = {v:String(vals[m]), id:m, d, l:null, r:null}; n.l = go(l, m-1, d+1); n.r = go(m+1, r, d+1); return n; }
  return go(0, vals.length-1, 1);
}
function bsRun(vals, key, rnd){
  let lo = 0, hi = vals.length-1, c = 0; const S = [{lo, hi, m:null, c, path:[], msg:`low = 0，high = ${hi}`}], path = [];
  const mf = (l, h, m) => `mid = ${rnd==='ceil'?'⌈':'⌊'}(${l}+${h})/2${rnd==='ceil'?'⌉':'⌋'} = ${m}`;
  while(lo <= hi){ const m = rnd==='ceil' ? Math.ceil((lo+hi)/2) : (lo+hi)>>1; c++; path.push(m); const r = cmpv(key, vals[m]);
    if(r===0){ S.push({lo, hi, m, c, path:path.slice(), ok:1, msg:`${mf(lo, hi, m)}，A[${m}] = ${vals[m]} 等于 key，查找成功，共比较 ${c} 次`}); return S; }
    S.push({lo, hi, m, c, path:path.slice(), msg:`${mf(lo, hi, m)}，key ${r<0?'<':'>'} A[${m}] = ${vals[m]} → ${r<0?`high = ${m-1}`:`low = ${m+1}`}`});
    if(r<0) hi = m-1; else lo = m+1; }
  S.push({lo, hi, m:null, c, path:path.slice(), fail:1, msg:`low = ${lo} > high = ${hi}，查找失败，共比较 ${c} 次`});
  return S;
}
VIZ.bsearch = function(el, o){
  let pi = o.preset ?? 0, s = clone(BSP[pi]), st = 0;
  function draw(){
    const A = items(s.a), n = A.length ? A.length : Math.max(1, Math.min(2000, +s.n||1));
    const vals = A.length ? A.map(numv) : Array.from({length:n}, (_,i)=>i+1);
    const key = numv(String(s.key).trim()), S = bsRun(vals, key, s.rnd); st = Math.min(st, S.length-1); const x = S[st];
    const T = bsTree(vals, s.rnd), N = nodesOf(T);
    let succ = 0, fail = 0; N.forEach(nd=>{ succ += nd.d; if(!nd.l) fail += nd.d; if(!nd.r) fail += nd.d; });
    const h = Math.ceil(Math.log2(n+1));
    let fig = '';
    if(n <= 31){ const hiN = {}; x.path.forEach(i=>hiN[i] = 'sw'); if(x.m!=null) hiN[x.m] = x.ok ? 'hot' : 'rt';
      const d = drawBT(T, {hi:hiN, sub:Object.fromEntries(N.map(nd=>[nd.id, '['+nd.id+']'])), dx:n>20?32:40}); fig = svgWrap(d.W, d.H, d.svg, '判定树：结点里是关键字，下方是下标；第 k 层的结点要比较 k 次'); }
    else fig = `<div class="calc">n = ${n} 太大，不画判定树，直接用公式</div>`;
    const hiA = {}; vals.forEach((_,i)=>{ if(i<x.lo || i>x.hi) hiA[i] = 'dim'; }); if(x.m!=null) hiA[x.m] = x.ok ? 'ok' : 'cur';
    const ptr = {}; if(x.lo<=x.hi || x.fail){ if(x.lo < n) ptr.low = x.lo; if(x.hi >= 0) ptr.high = x.hi; } if(x.m!=null) ptr.mid = x.m;
    el.innerHTML = `<div class="vt">折半查找 <small>mid = ${s.rnd==='ceil'?'⌈(low+high)/2⌉':'⌊(low+high)/2⌋'}；key 小往左、大往右；low > high 失败</small></div>
      ${o.lite?'':presetBar(BSP, pi)}
      ${params(el, o, `<label>有序表（空则用 1~n） <input name="a" value="${esc(s.a)}" style="width:200px"></label><label>n <input name="n" value="${esc(s.n)}" style="width:60px"></label><label>key <input name="key" value="${esc(s.key)}" style="width:70px"></label>${seg('rnd', [['floor','向下取整'],['ceil','向上取整']], s.rnd)}`)}
      ${n <= 40 ? `<div class="drows">${drawRows([{name:'A', kind:'arr', v:vals, hi:hiA, ptr}])}</div>` : ''}
      ${stepBar(st, S.length-1)}
      <div class="calc">${esc(x.msg)}</div>
      <div class="dsrow">${fig}<div style="flex:1 1 240px"><table class="st"><tr><th>项目</th><th>值</th></tr>
        <tr><td>表长 n</td><td>${n}</td></tr>
        <tr><td>判定树高 = 最多比较次数</td><td>⌈log₂(n+1)⌉ = ${h}</td></tr>
        ${n<=2000?`<tr><td>ASL 成功</td><td>${frac(succ, n)}</td></tr><tr><td>ASL 失败（n+1 个失败区间）</td><td>${frac(fail, n+1)}</td></tr>`:''}
      </table><div class="cnnote">失败时比较的是到达“空位置”之前经过的结点，比较次数 = 该空位置双亲的层号</div></div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(BSP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.bstop：二叉排序树 建树 / 删除 / 查找路径判断 ---------- */
const BTO = [
  {name:'2020-5 哪个序列生成不了这棵树', mode:'build', seqs:'4 5 2 1 3 | 4 5 1 2 3 | 4 2 5 3 1 | 4 2 1 3 5', target:'4(2(1,3),5)'},
  {name:'2013-6 删叶结点再插回', mode:'build', seqs:'50 30 70 20 40 del:20 20 | 50 30 70 20 40 del:30 30', target:''},
  {name:'2011-7 判断查找路径', mode:'path', seqs:'95 22 91 24 94 71 | 92 20 91 34 88 35 | 21 89 77 29 36 38 | 12 25 71 68 33 34', target:''},
  {name:'2015-7 折半查找比较序列', mode:'path', seqs:'500 200 450 180 | 500 450 200 180 | 180 500 200 450 | 180 200 500 450', target:''},
];
const sig = n => n ? `${n.v}(${sig(n.l)},${sig(n.r)})` : '';
function bstRun(tokens){
  let root = null, id = 0, t1 = null; const S = [];
  const snap = (hi, msg) => S.push({t:clone(root), hi, msg});
  snap({}, '空树');
  for(const tk of tokens){
    const m = /^del[:：](.+)$/.exec(tk);
    if(m){ if(!t1) t1 = sig(root); const k = numv(m[1]); let p = null, n = root;
      while(n && cmpv(k, n.v)){ p = n; n = cmpv(k, n.v) < 0 ? n.l : n.r; }
      if(!n){ snap({}, `${k} 不在树中`); continue; }
      const put = c => { if(!p) root = c; else if(p.l===n) p.l = c; else p.r = c; };
      if(!n.l || !n.r){ snap({[n.id]:'rt'}, `删除 ${k}：${!n.l&&!n.r?'叶结点，直接删除':'只有一棵子树，让子树替代它的位置'}`); put(n.l || n.r); snap({}, `删除 ${k} 后`); }
      else { let q = n.r, qp = n; while(q.l){ qp = q; q = q.l; }
        snap({[n.id]:'rt', [q.id]:'hot'}, `删除 ${k}：左右子树都有，用直接后继 ${q.v}（右子树最左下）替代，再删掉原来的 ${q.v}`);
        if(qp===n) qp.r = q.r; else qp.l = q.r; n.v = q.v; snap({[n.id]:'hot'}, `删除 ${k} 后`); }
      continue; }
    const k = numv(tk); const nd = {v:k, id:id++, l:null, r:null};
    if(!root){ root = nd; snap({[nd.id]:'rt'}, `插入 ${k}：空树，作为根`); continue; }
    let n = root, path = []; while(true){ path.push(n.v); const c = cmpv(k, n.v); if(!c){ snap({[n.id]:'rt'}, `${k} 已存在`); break; }
      const side = c < 0 ? 'l' : 'r'; if(!n[side]){ n[side] = nd; snap({[nd.id]:'rt'}, `插入 ${k}：依次比较 ${path.join(' → ')}，成为 ${n.v} 的${side==='l'?'左':'右'}孩子`); break; } n = n[side]; }
  }
  return {S, final:sig(root), t1};
}
function pathCheck(seq){
  let lo = -Infinity, hi = Infinity; const rows = [];
  for(let i = 1; i < seq.length; i++){
    const prev = seq[i-1], x = seq[i];
    if(cmpv(x, prev) < 0) hi = cmpv(prev, hi) < 0 ? prev : hi; else lo = cmpv(prev, lo) > 0 ? prev : lo;
    const ok = (lo===-Infinity || cmpv(x, lo) > 0) && (hi===Infinity || cmpv(x, hi) < 0);
    rows.push({x, prev, lo, hi, ok, dir:cmpv(x, prev) < 0 ? '左' : '右'}); if(!ok) return {ok:false, rows, bad:i};
  }
  return {ok:true, rows};
}
VIZ.bstop = function(el, o){
  let pi = o.preset ?? 0, s = clone(BTO[pi]), sel = 0, st = 0;
  function draw(){
    const C = ckSeqs(s.seqs); sel = Math.min(sel, Math.max(0, C.length-1));
    let h = `<div class="vt">${s.mode==='path'?'查找路径判断：每走一步，后面的关键字都要落在一个越来越窄的区间里':'二叉排序树：左 < 根 < 右，新结点总是插成叶子'} <small>多个序列用 | 分隔${s.mode==='build'?'；del:x 表示删除 x':''}</small></div>
      ${o.lite?'':presetBar(BTO, pi)}
      ${params(el, o, `${seg('mode', [['build','建树 / 删除'],['path','查找路径']], s.mode)}<label>序列 <input name="seqs" value="${esc(s.seqs)}" style="width:420px"></label>${s.mode==='build'?`<label>目标树 <input name="target" value="${esc(s.target)}" style="width:120px"></label>`:''}`)}
      ${C.length>1?seg('sel', C.map((c,i)=>[String(i), String.fromCharCode(65+i) + '：' + c.slice(0,6).join(',') + (c.length>6?'…':'')]), String(sel)):''}`;
    if(!C.length){ el.innerHTML = h + '<div class="calc">请输入序列</div>'; return; }
    if(s.mode==='path'){
      const R = C.map(pathCheck), r = R[sel], seq = C[sel];
      let root = null, prev = null; seq.forEach((v, i)=>{ const n = {v:String(v), id:i, l:null, r:null}; if(!prev) root = n; else prev[cmpv(v, seq[i-1]) < 0 ? 'l' : 'r'] = n; prev = n; });
      const hi = {}; seq.forEach((_,i)=>hi[i] = r.bad===i ? 'rt' : r.bad!=null && i > r.bad ? '' : 'sw');
      const d = drawBT(root, {hi, dx:36});
      const fmt = v => v===-Infinity ? '−∞' : v===Infinity ? '+∞' : v;
      h += `<div class="dsrow">${svgWrap(d.W, d.H, d.svg, '按序列把每个关键字挂在上一个的左 / 右边')}<div style="flex:1 1 300px"><table class="st"><tr><th>上一个</th><th>当前</th><th>方向</th><th>后面必须落在</th><th></th></tr>
        ${r.rows.map(x=>`<tr><td>${x.prev}</td><td>${x.x}</td><td>${x.dir}</td><td>(${fmt(x.lo)}, ${fmt(x.hi)})</td><td class="${x.ok?'hit':'miss'}">${x.ok?'✓':'✗'}</td></tr>`).join('')}</table>
        <div class="calc">${R.map((x,i)=>`${String.fromCharCode(65+i)}：<span class="${x.ok?'okc':'badc'}">${x.ok?'可以':'不可能'}</span>${x.ok?'':`（${C[i][x.bad]} 越界）`}`).join('<br>')}</div></div></div>`;
    } else {
      const R = C.map(bstRun), r = R[sel], S = r.S; st = Math.min(st, S.length-1); const x = S[st];
      const tgt = s.target ? sig(parseBT(s.target)) : '';
      const d = x.t ? drawBT(x.t, {hi:x.hi}) : null;
      const cmpLine = R.map((y,i)=>{ const ref = tgt || y.t1; if(!ref) return '';
        const same = y.final===ref; return `${String.fromCharCode(65+i)}：<span class="${same?'okc':'badc'}">${same?'相同':'不同'}</span>`; }).filter(Boolean);
      h += `${stepBar(st, S.length-1)}<div class="calc">${esc(x.msg)}</div>
        <div class="dsrow">${d?svgWrap(d.W, d.H, d.svg):'<div class="calc">（空树）</div>'}<div style="flex:1 1 260px">${tgt?(()=>{ const t = drawBT(parseBT(s.target)); return svgWrap(t.W, t.H, t.svg, '目标树'); })():''}
        ${cmpLine.length?`<div class="calc">${tgt?'最终的树与目标树':'最终的树与删除前'}：<br>${cmpLine.join('<br>')}</div>`:''}</div></div>`;
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(BTO[v]); sel = 0; st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else if(k==='sel'){ sel = +v; st = 0; } else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.avl：平衡二叉树插入 / 删除与旋转 ---------- */
const AVP = [
  {name:'2010-4 插入 48（RL）', init:'24(13,53(37,90))', ops:'48'},
  {name:'2021-6 插入 23（RL）', init:'20(16,30(25,40))', ops:'23'},
  {name:'2013-3 依次插入 1~7', init:'', ops:'1 2 3 4 5 6 7'},
  {name:'2019-4 删叶结点再插回', init:'1(0,2(,3))', ops:'del:0 0'},
  {name:'自拟 LR 型', init:'', ops:'50 20 60 10 30 25'},
];
const ht = n => n ? 1 + Math.max(ht(n.l), ht(n.r)) : 0;
const bfOf = n => ht(n.l) - ht(n.r);
const rotR = a => { const b = a.l; a.l = b.r; b.r = a; return b; };
const rotL = a => { const b = a.r; a.r = b.l; b.l = a; return b; };
function toAVL(n){ return n ? {v:numv(n.v), l:toAVL(n.l), r:toAVL(n.r)} : null; }
function avlRun(init, ops){
  let root = init ? toAVL(parseBT(init)) : null; const S = []; let t1 = null;
  const snap = (hiV, msg) => S.push({t:clone(root), hiV, msg});
  const replace = (path, i, nn) => { if(i===0) root = nn; else { const p = path[i-1]; if(p.l===path[i]) p.l = nn; else p.r = nn; } };
  const rot = (A, type) => { if(type==='LL') return rotR(A); if(type==='RR') return rotL(A); if(type==='LR'){ A.l = rotL(A.l); return rotR(A); } A.r = rotR(A.r); return rotL(A); };
  const how = {LL:'右单旋转：A 的左孩子 B 上升为根', RR:'左单旋转：A 的右孩子 B 上升为根', LR:'先左旋再右旋：A 的左孩子的右孩子 C 上升为根', RL:'先右旋再左旋：A 的右孩子的左孩子 C 上升为根'};
  snap({}, root ? '初始平衡二叉树（结点下方是平衡因子 = 左高 − 右高）' : '空树');
  for(const tk of items(ops)){
    const m = /^del[:：](.+)$/.exec(tk);
    if(m){ if(t1==null) t1 = sig2(root); const k = numv(m[1]); const path = []; let n = root;
      while(n && cmpv(k, n.v)){ path.push(n); n = cmpv(k, n.v) < 0 ? n.l : n.r; }
      if(!n){ snap({}, `${k} 不在树中`); continue; }
      if(n.l && n.r){ path.push(n); let q = n.r; while(q.l){ path.push(q); q = q.l; } snap({[n.v]:'rt', [q.v]:'hot'}, `删除 ${k}：有两棵子树，用直接后继 ${q.v} 替代`); const p = path[path.length-1]; n.v = q.v; if(p===n) p.r = q.r; else p.l = q.r; }
      else { snap({[k]:'rt'}, `删除 ${k}：${!n.l&&!n.r?'叶结点直接删除':'用它唯一的子树替代'}`); const c = n.l || n.r; if(!path.length) root = c; else { const p = path[path.length-1]; if(p.l===n) p.l = c; else p.r = c; } }
      snap({}, `删除 ${k} 后，沿路径向上检查平衡因子`);
      for(let i = path.length-1; i >= 0; i--){ const A = path[i], b = bfOf(A); if(Math.abs(b) < 2) continue;
        const B = b > 0 ? A.l : A.r, type = b > 0 ? (bfOf(B) >= 0 ? 'LL' : 'LR') : (bfOf(B) <= 0 ? 'RR' : 'RL');
        snap({[A.v]:'rt'}, `${A.v} 的平衡因子为 ${b}，失衡；较高子树一侧的孩子 ${B.v} 平衡因子为 ${bfOf(B)} → ${type} 型`);
        const nn = rot(A, type); replace(path, i, nn); snap({[nn.v]:'hot'}, `${type}：${how[type]}，调整后以 ${nn.v} 为根`); }
      continue; }
    const k = numv(tk); const nd = {v:k, l:null, r:null};
    if(!root){ root = nd; snap({[k]:'hot'}, `插入 ${k}：作为根`); continue; }
    const path = [], dir = []; let n = root, dup = false;
    while(n){ path.push(n); const c = cmpv(k, n.v); if(!c){ dup = true; break; } const sd = c < 0 ? 'l' : 'r'; dir.push(sd); if(!n[sd]){ n[sd] = nd; break; } n = n[sd]; }
    if(dup){ snap({}, `${k} 已存在`); continue; }
    let A = -1; for(let i = path.length-1; i >= 0; i--) if(Math.abs(bfOf(path[i])) >= 2){ A = i; break; }
    if(A < 0){ snap({[k]:'hot'}, `插入 ${k}：比较 ${path.map(x=>x.v).join(' → ')} 后成为叶子，路径上各结点仍平衡`); continue; }
    const type = (dir[A]==='l'?'L':'R') + (dir[A+1]==='l'?'L':'R'), An = path[A];
    snap({[k]:'hot', [An.v]:'rt'}, `插入 ${k} 后，离它最近的失衡结点是 ${An.v}（平衡因子 ${bfOf(An)}）；新结点插在 ${An.v} 的${dir[A]==='l'?'左':'右'}孩子的${dir[A+1]==='l'?'左':'右'}子树中 → ${type} 型`);
    const nn = rot(An, type); replace(path, A, nn); snap({[nn.v]:'hot'}, `${type}：${how[type]}，调整后以 ${nn.v} 为根的子树恢复平衡`);
  }
  return {S, t1, final:sig2(root)};
}
const sig2 = n => n ? `${n.v}(${sig2(n.l)},${sig2(n.r)})` : '';
const forDraw = n => n ? {v:String(n.v), id:String(n.v), l:forDraw(n.l), r:forDraw(n.r), _b:bfOf(n)} : null;
VIZ.avl = function(el, o){
  let pi = o.preset ?? 0, s = clone(AVP[pi]), st = 0;
  function draw(){
    const R = avlRun(s.init, s.ops), S = R.S; st = Math.min(st, S.length-1); const x = S[st];
    const T = forDraw(x.t), N = nodesOf(T), hi = {}; N.forEach(n=>{ if(Math.abs(n._b) >= 2) hi[n.id] = 'rt'; }); Object.entries(x.hiV).forEach(([v,c])=>hi[v] = c);
    const d = T ? drawBT(T, {hi, sub:Object.fromEntries(N.map(n=>[n.id, n._b]))}) : null;
    el.innerHTML = `<div class="vt">平衡二叉树（AVL） <small>插入后从新结点往上找第一个 |平衡因子| = 2 的结点 A；看新结点在 A 的哪个孩子的哪棵子树里 → LL / RR / LR / RL</small></div>
      ${o.lite?'':presetBar(AVP, pi)}
      ${params(el, o, `<label>初始树 <input name="init" value="${esc(s.init)}" style="width:200px"></label><label>操作（数字插入，del:x 删除） <input name="ops" value="${esc(s.ops)}" style="width:220px"></label>`)}
      ${stepBar(st, S.length-1)}
      <div class="calc">${esc(x.msg)}</div>
      <div class="dsrow">${d?svgWrap(d.W, d.H, d.svg, '红色：失衡结点 A；绿色：新插入或调整后的根'):'<div class="calc">（空树）</div>'}
      <div style="flex:1 1 240px"><table class="st"><tr><th>类型</th><th>新结点位置</th><th>调整</th></tr>
        <tr><td>LL</td><td>A 左孩子的左子树</td><td>右旋 1 次</td></tr><tr><td>RR</td><td>A 右孩子的右子树</td><td>左旋 1 次</td></tr>
        <tr><td>LR</td><td>A 左孩子的右子树</td><td>先左旋后右旋</td></tr><tr><td>RL</td><td>A 右孩子的左子树</td><td>先右旋后左旋</td></tr></table>
        ${R.t1!=null && st===S.length-1?`<div class="calc">删除再插回后，与原树<span class="${R.final===R.t1?'okc':'badc'}">${R.final===R.t1?'相同':'不同'}</span></div>`:''}</div></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(AVP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- B 树：解析、绘制、插入分裂、删除借 / 合并 ---------- */
function btParse(str){
  const s = String(str||'').replace(/\s+/g,''); let i = 0;
  function node(){ if(s[i]!=='[') return null; i++; let t = ''; while(i < s.length && s[i]!==']') t += s[i++]; i++;
    const n = {k:t.split(/[,，]/).filter(x=>x!=='').map(numv), c:[]};
    if(s[i]==='('){ i++; while(i < s.length && s[i]!==')'){ const c = node(); if(c) n.c.push(c); if(s[i]===',') i++; else if(s[i]!==')') i++; } i++; }
    return n; }
  return s ? node() : null;
}
function btDraw(root){
  if(!root) return {svg:Tx(70, 30, '（空树）', 'middle', 'dim'), W:140, H:50};
  const KW = 30, PAD = 5, GAP = 16, DY = 64; let x = 10, maxD = 0; const all = [];
  const wOf = n => PAD*2 + Math.max(1, n.k.length)*KW;
  (function lay(n, d){ n._d = d; maxD = Math.max(maxD, d); all.push(n);
    if(!n.c.length){ n._x = x; x += wOf(n) + GAP; return; }
    n.c.forEach(c=>lay(c, d+1)); const a = n.c[0], b = n.c[n.c.length-1]; n._x = (a._x + b._x + wOf(b))/2 - wOf(n)/2; })(root, 0);
  const minX = Math.min(...all.map(n=>n._x)); if(minX < 10) all.forEach(n=>n._x += 10 - minX);
  const W = Math.max(...all.map(n=>n._x + wOf(n))) + 10, H = 14 + maxD*DY + 26 + 12;
  let svg = '';
  all.forEach(n=>{ const y = 14 + n._d*DY; n.c.forEach((c,i)=>{ svg += `<line x1="${n._x + PAD + i*KW}" y1="${y+26}" x2="${c._x + wOf(c)/2}" y2="${y+DY}" class="ln"/>`; }); });
  all.forEach(n=>{ const y = 14 + n._d*DY, w = wOf(n);
    svg += `<rect x="${n._x}" y="${y}" width="${w}" height="26" rx="4" class="nd${n._h?' '+n._h:''}"/>`;
    n.k.forEach((k,i)=>{ svg += Tx(n._x + PAD + i*KW + KW/2, y+18, k, 'middle', 'nm'); if(i) svg += `<line x1="${n._x+PAD+i*KW}" y1="${y+5}" x2="${n._x+PAD+i*KW}" y2="${y+21}" class="ln d"/>`; }); });
  return {svg, W, H};
}
DSFIG.btree = (str, note) => { const d = btDraw(btParse(str)); return svgWrap(d.W, d.H, d.svg, note); };
function btRun(init, m, ops, rep, pref){
  let root = btParse(init); const S = [], minK = Math.ceil(m/2) - 1;
  const snap = (marks, msg) => { marks.forEach(([n,c])=>{ if(n) n._h = c; }); S.push({t:clone(root), msg}); marks.forEach(([n])=>{ if(n) delete n._h; }); };
  const L = a => '[' + a.join(', ') + ']';
  const idxIn = (n, key) => { let i = 0; while(i < n.k.length && cmpv(key, n.k[i]) > 0) i++; return i; };
  snap([], root ? `初始 ${m} 阶 B 树：每个结点至多 ${m-1} 个关键字；非根结点至少 ⌈m/2⌉−1 = ${minK} 个` : `空的 ${m} 阶 B 树：每个结点至多 ${m-1} 个关键字；非根结点至少 ⌈m/2⌉−1 = ${minK} 个`);
  function ins(key){
    if(!root){ root = {k:[key], c:[]}; snap([[root,'rt']], `插入 ${key}：空树，新建根结点`); return; }
    const path = []; let n = root;
    while(true){ path.push(n); if(n.k.some(x=>!cmpv(x, key))){ snap([[n,'rt']], `${key} 已存在`); return; } if(!n.c.length) break; n = n.c[idxIn(n, key)]; }
    n.k.splice(idxIn(n, key), 0, key);
    if(n.k.length <= m-1){ snap([[n,'rt']], `插入 ${key}：放进终端结点 ${L(n.k)}，关键字数 ${n.k.length} ≤ ${m-1}，不用分裂`); return; }
    snap([[n,'bad']], `插入 ${key}：终端结点变成 ${L(n.k)}，${n.k.length} 个 > ${m-1}，上溢，要分裂`);
    let d = path.length - 1;
    while(n.k.length > m-1){
      const mi = Math.ceil(m/2) - 1, up = n.k[mi], A = {k:n.k.slice(0, mi), c:n.c.slice(0, mi+1)}, B = {k:n.k.slice(mi+1), c:n.c.slice(mi+1)}, p = path[d-1];
      if(!p){ root = {k:[up], c:[A, B]}; snap([[root,'rt'],[A,'hot'],[B,'hot']], `从第 ⌈m/2⌉ = ${mi+1} 个关键字 ${up} 处分裂：左 ${L(A.k)}、右 ${L(B.k)}，${up} 上移成为新根，树高 +1`); break; }
      const j = p.c.indexOf(n); p.c.splice(j, 1, A, B); p.k.splice(j, 0, up); const over = p.k.length > m-1;
      snap([[p, over?'bad':'rt'],[A,'hot'],[B,'hot']], `从第 ⌈m/2⌉ = ${mi+1} 个关键字 ${up} 处分裂：左 ${L(A.k)}、右 ${L(B.k)}，${up} 上移到双亲${over?`；双亲变成 ${p.k.length} 个关键字，也上溢，继续分裂`:''}`);
      n = p; d--;
    }
  }
  function del(key){
    const path = []; let n = root, at = -1;
    while(n){ path.push(n); at = n.k.findIndex(x=>!cmpv(x, key)); if(at >= 0) break; if(!n.c.length){ n = null; break; } n = n.c[idxIn(n, key)]; }
    if(!n){ snap([], `${key} 不在树中`); return; }
    if(n.c.length){
      let q, idx;
      if(rep==='succ'){ q = n.c[at+1]; path.push(q); while(q.c.length){ q = q.c[0]; path.push(q); } idx = 0; }
      else { q = n.c[at]; path.push(q); while(q.c.length){ q = q.c[q.c.length-1]; path.push(q); } idx = q.k.length-1; }
      const y = q.k[idx];
      snap([[n,'rt'],[q,'hot']], `${key} 在非终端结点：用直接${rep==='succ'?'后继':'前驱'} ${y}（${rep==='succ'?'右子树最左':'左子树最右'}）替代它，转为删除终端结点中的 ${y}`);
      n.k[at] = y; q.k.splice(idx, 1); n = q;
    } else n.k.splice(at, 1);
    if(n===root){ if(!root.k.length) root = root.c[0] || null; snap([[root,'rt']], `从根结点删除 ${key}`); return; }
    let d = path.length - 1;
    if(n.k.length >= minK){ snap([[n,'rt']], `删除后结点 ${L(n.k)} 还有 ${n.k.length} 个关键字 ≥ ${minK}，直接删除即可`); return; }
    snap([[n,'bad']], `删除后结点只剩 ${n.k.length} 个关键字 < ⌈m/2⌉−1 = ${minK}，下溢，要调整`);
    while(n!==root && n.k.length < minK){
      const p = path[d-1], i = p.c.indexOf(n), Ls = p.c[i-1], Rs = p.c[i+1];
      const order = pref==='r' ? [['r',Rs],['l',Ls]] : [['l',Ls],['r',Rs]];
      const lend = order.find(([,x])=>x && x.k.length > minK);
      if(lend){ const [side, sb] = lend;
        if(side==='l'){ const up = sb.k[sb.k.length-1], dn = p.k[i-1]; n.k.unshift(dn); p.k[i-1] = sb.k.pop(); if(sb.c.length) n.c.unshift(sb.c.pop());
          snap([[p,'hot'],[n,'rt'],[sb,'hot']], `左兄弟有 ${sb.k.length+1} 个 > ${minK}，兄弟够借：左兄弟最大的 ${up} 上移到双亲，双亲中的 ${dn} 下移到本结点`); }
        else { const up = sb.k[0], dn = p.k[i]; n.k.push(dn); p.k[i] = sb.k.shift(); if(sb.c.length) n.c.push(sb.c.shift());
          snap([[p,'hot'],[n,'rt'],[sb,'hot']], `右兄弟有 ${sb.k.length+1} 个 > ${minK}，兄弟够借：右兄弟最小的 ${up} 上移到双亲，双亲中的 ${dn} 下移到本结点`); }
        return; }
      const [side, sb] = order.find(([,x])=>x);
      if(side==='l'){ const sep = p.k[i-1]; sb.k = sb.k.concat([sep], n.k); sb.c = sb.c.concat(n.c); p.k.splice(i-1, 1); p.c.splice(i, 1);
        snap([[p,'rt'],[sb,'hot']], `左右兄弟都只有 ${minK} 个，不够借：与左兄弟合并，双亲中的分隔关键字 ${sep} 一起下移 → ${L(sb.k)}`); }
      else { const sep = p.k[i]; n.k = n.k.concat([sep], sb.k); n.c = n.c.concat(sb.c); p.k.splice(i, 1); p.c.splice(i+1, 1);
        snap([[p,'rt'],[n,'hot']], `左右兄弟都只有 ${minK} 个，不够借：与右兄弟合并，双亲中的分隔关键字 ${sep} 一起下移 → ${L(n.k)}`); }
      n = p; d--;
      if(n===root && !root.k.length){ root = root.c[0]; snap([[root,'hot']], '根结点的关键字被拿空：删去根，合并后的结点成为新根，树高 −1'); return; }
      if(n!==root && n.k.length < minK) snap([[n,'bad']], `双亲只剩 ${n.k.length} 个关键字，也下溢，继续向上调整`);
    }
  }
  for(const tk of items(ops)){ const mm = /^del[:：](.+)$/.exec(tk); if(mm) del(numv(mm[1])); else ins(numv(tk)); }
  return S;
}
const BTP7 = [
  {name:'2020-10 4 阶依次插入', m:4, init:'', ops:'5 6 9 13 8 2 12 15', rep:'pred', pref:'l'},
  {name:'2012-9 3 阶删除 78', m:3, init:'[45]([17,35]([10],[21],[37]),[55,65]([47],[60,62],[78]))', ops:'del:78', rep:'pred', pref:'l'},
  {name:'2022-8 删 260：前驱替代', m:5, init:'[60,90,260,350]([30,50],[70,80,85],[100,110],[280,300],[400,500])', ops:'del:260', rep:'pred', pref:'l'},
  {name:'2022-8 后继替代 + 与左兄弟合并', m:5, init:'[60,90,260,350]([30,50],[70,80,85],[100,110],[280,300],[400,500])', ops:'del:260', rep:'succ', pref:'l'},
  {name:'2022-8 后继替代 + 与右兄弟合并', m:5, init:'[60,90,260,350]([30,50],[70,80,85],[100,110],[280,300],[400,500])', ops:'del:260', rep:'succ', pref:'r'},
  {name:'自拟 3 阶插入 1~10', m:3, init:'', ops:'1 2 3 4 5 6 7 8 9 10', rep:'pred', pref:'l'},
];
VIZ.btree = function(el, o){
  let pi = o.preset ?? 0, s = clone(BTP7[pi]), st = 0;
  function draw(){
    const m = Math.max(3, Math.min(9, +s.m||3)), S = btRun(s.init, m, s.ops, s.rep, s.pref); st = Math.min(st, S.length-1); const x = S[st];
    const d = btDraw(x.t);
    let keys = 0, nodes = 0, hgt = 0; (function go(n, h){ if(!n) return; nodes++; keys += n.k.length; hgt = Math.max(hgt, h); n.c.forEach(c=>go(c, h+1)); })(x.t, 1);
    el.innerHTML = `<div class="vt">${m} 阶 B 树 <small>插入：落到终端结点，超过 m−1 个就从第 ⌈m/2⌉ 个处分裂、中间关键字上移；删除：非终端先换成前驱 / 后继，下溢时先借兄弟、借不到再合并</small></div>
      ${o.lite?'':presetBar(BTP7, pi)}
      ${params(el, o, `<label>阶 m <input name="m" value="${esc(s.m)}" style="width:50px"></label><label>初始树 <input name="init" value="${esc(s.init)}" style="width:300px"></label><label>操作 <input name="ops" value="${esc(s.ops)}" style="width:180px"></label>${seg('rep', [['pred','前驱替代'],['succ','后继替代']], s.rep)}${seg('pref', [['l','先找左兄弟'],['r','先找右兄弟']], s.pref)}`)}
      ${stepBar(st, S.length-1)}
      <div class="calc">${esc(x.msg)}</div>
      ${svgWrap(d.W, d.H, d.svg, '红框：上溢 / 下溢的结点；绿框：刚变化的结点')}
      <div class="calc">当前：高度 ${hgt}（不含失败结点），结点 ${nodes} 个，关键字 ${keys} 个${x.t?`；根结点 [${x.t.k.join(', ')}]`:''}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(BTP7[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.hash：散列表构造与 ASL ---------- */
const HSP = [
  {name:'2010-41 (3key) mod 7，表长 10', L:10, a:3, b:0, p:7, keys:'7 8 30 11 18 9 14', probe:'lin', del:'', find:''},
  {name:'2018-9 key mod 7，表长 7', L:7, a:1, b:0, p:7, keys:'22 43 15', probe:'lin', del:'', find:''},
  {name:'2019-8 key mod 7，表长 11', L:11, a:1, b:0, p:7, keys:'87 40 30 6 11 22 98 20', probe:'lin', del:'', find:''},
  {name:'2023-9 (key+4) mod 5，删除 25', L:5, a:1, b:4, p:5, keys:'2022 12 25', probe:'lin', del:'25', find:''},
  {name:'2024-42 平方探测 H₀+k²', L:11, a:3, b:0, p:11, keys:'20 3 11 18 9 14 7', probe:'quad', del:'', find:'14 8'},
  {name:'自拟 拉链法（2019-8 的数据）', L:7, a:1, b:0, p:7, keys:'87 40 30 6 11 22 98 20', probe:'chain', del:'', find:''},
];
function hashRun(s){
  const L = Math.max(1, Math.min(40, +s.L||1)), p = Math.max(1, +s.p||1), a = +s.a||1, b = +s.b||0;
  const keys = items(s.keys).map(Number).filter(x=>!isNaN(x));
  const H = k => ((a*k + b) % p + p) % p, hs = k => `(${a===1?'':a+'×'}${k}${b?' + '+b:''}) mod ${p}`;
  const at = (h0, i) => s.probe==='lin' ? (h0 + i) % L : s.probe==='quad' ? (h0 + i*i) % L : ((h0 + (i%2 ? 1 : -1) * Math.ceil(i/2)**2) % L + L) % L;
  const S = [];
  if(s.probe==='chain'){
    const B = Array.from({length:L}, ()=>[]);
    const snap = (hb, msg) => S.push({B:B.map(x=>x.slice()), hb, msg});
    snap(-1, `空表：${L} 个链表头，H(key) = ${hs('key')}`);
    keys.forEach(k=>{ const h = H(k); if(h >= L){ snap(-1, `${k}：H = ${h} 超出表长`); return; } B[h].push(k); snap(h, `插入 ${k}：H = ${hs(k)} = ${h}，接到第 ${h} 号链表末尾（第 ${B[h].length} 个）`); });
    let su = 0, n = 0; B.forEach(c=>c.forEach((_,i)=>{ su += i+1; n++; }));
    const fl = Array.from({length:Math.min(p, L)}, (_,h)=>B[h].length);
    return {S, chain:true, L, su, n, fl, H, hs};
  }
  const T = Array(L).fill(null), snap = (hi, msg) => S.push({T:T.slice(), hi, msg});
  snap({}, `空表：表长 ${L}，H(key) = ${hs('key')}，${s.probe==='lin'?'线性探测 Hᵢ = (H₀ + i) mod '+L:s.probe==='quad'?'平方探测 Hᵢ = (H₀ + i²) mod '+L:'平方探测 Hᵢ = (H₀ ± i²) mod '+L}`);
  const probe = (k, forIns) => { const h0 = H(k), seq = []; for(let i = 0; i < L*2; i++){ const x = at(h0, i); seq.push(x); const c = T[x];
      if(c===null) return {h0, seq, pos:forIns ? x : -1}; if(!forIns && typeof c==='number' && c===k) return {h0, seq, pos:x}; }
    return {h0, seq, pos:-1}; };
  keys.forEach(k=>{ const r = probe(k, true); if(r.pos < 0){ snap({}, `${k}：探测不到空位，插入失败`); return; } T[r.pos] = k;
    const hi = {}; r.seq.forEach(x=>hi[x] = 'bad'); hi[r.pos] = 'ok';
    snap(hi, `插入 ${k}：H₀ = ${hs(k)} = ${r.h0}${r.seq.length>1?`，冲突，依次探测 ${r.seq.join(' → ')}，放入 ${r.pos}`:`，直接放入 ${r.pos}`}`); });
  items(s.del).map(Number).forEach(k=>{ const r = probe(k, false); if(r.pos < 0){ snap({}, `删除 ${k}：表中没有`); return; } T[r.pos] = {d:k};
    snap({[r.pos]:'dim'}, `删除 ${k}：不能直接置空（会截断后面关键字的探测路径），只做删除标记`); });
  items(s.find).map(Number).forEach(k=>{ const r = probe(k, false), hi = {}; r.seq.forEach(x=>hi[x] = 'cur'); if(r.pos >= 0) hi[r.pos] = 'ok';
    snap(hi, `查找 ${k}：H₀ = ${hs(k)} = ${r.h0}，依次比较地址 ${r.seq.join(' → ')}，${r.pos >= 0 ? `找到，共比较 ${r.seq.length} 次` : `地址 ${r.seq[r.seq.length-1]} 为空，确认查找失败`}`); });
  const live = T.filter(x=>typeof x==='number'), sc = live.map(k=>({k, h0:H(k), c:probe(k, false).seq.length}));
  const fl = Array.from({length:Math.min(p, L)}, (_,h)=>{ let c = 0; for(let i = 0; i < L; i++){ c++; if(T[at(h, i)]===null) break; } return c; });
  return {S, chain:false, L, sc, fl, H, hs};
}
VIZ.hash = function(el, o){
  let pi = o.preset ?? 0, s = clone(HSP[pi]), st = 0;
  function draw(){
    const R = hashRun(s), S = R.S; st = Math.min(st, S.length-1); const x = S[st];
    let main = '', stat = '';
    if(R.chain){
      main = `<div class="drows">${x.B.map((c,i)=>drawRows([{name:String(i), kind:'list', v:c.length?c:['∧'], hi:i===x.hb?{[c.length-1]:'ok'}:{}}])).join('')}</div>`;
      stat = `<div class="calc">ASL 成功 = 各关键字在链中的位置之和 / 个数 = ${frac(R.su, R.n)}<br>ASL 失败 = 各链长之和 / ${R.fl.length} = (${R.fl.join(' + ')}) / ${R.fl.length} = ${frac(R.fl.reduce((a,b)=>a+b, 0), R.fl.length)}<br><small>拉链法查找失败通常只数与关键字的比较，不数空指针（个别教材算空指针，题目会说明）</small></div>`;
    } else {
      const v = x.T.map(c=>c===null ? '' : typeof c==='number' ? c : '×' + c.d);
      main = `<div class="drows">${drawRows([{name:'散列表', kind:'arr', v, hi:x.hi}])}</div>`;
      const sum = R.sc.reduce((a,b)=>a+b.c, 0), fs = R.fl.reduce((a,b)=>a+b, 0);
      stat = `<div class="dsrow"><div><table class="st"><tr><th>关键字</th>${R.sc.map(r=>`<th>${r.k}</th>`).join('')}</tr><tr><td class="lbl">H₀</td>${R.sc.map(r=>`<td>${r.h0}</td>`).join('')}</tr><tr><td class="lbl">成功比较</td>${R.sc.map(r=>`<td${r.c>1?' class="miss"':''}>${r.c}</td>`).join('')}</tr></table>
        <div class="calc">ASL 成功 = (${R.sc.map(r=>r.c).join(' + ')}) / ${R.sc.length} = ${frac(sum, R.sc.length)}</div></div>
        <div><table class="st"><tr><th>H₀</th>${R.fl.map((_,i)=>`<th>${i}</th>`).join('')}</tr><tr><td class="lbl">失败比较</td>${R.fl.map(c=>`<td>${c}</td>`).join('')}</tr></table>
        <div class="calc">ASL 失败 = (${R.fl.join(' + ')}) / ${R.fl.length} = ${frac(fs, R.fl.length)}<br><small>分母是散列函数能取到的地址个数（mod ${s.p} → ${R.fl.length} 个），不是表长；比较到空位置也算 1 次</small></div></div></div>`;
    }
    el.innerHTML = `<div class="vt">散列表 <small>H₀ 冲突就按探测序列往后找；查找成功 = 找到它比较的次数；查找失败 = 从每个可能的 H₀ 出发直到遇到空位置</small></div>
      ${o.lite?'':presetBar(HSP, pi)}
      ${params(el, o, `<label>表长 <input name="L" value="${esc(s.L)}" style="width:44px"></label><label>H = (a·key + b) mod p：a <input name="a" value="${esc(s.a)}" style="width:36px"></label><label>b <input name="b" value="${esc(s.b)}" style="width:36px"></label><label>p <input name="p" value="${esc(s.p)}" style="width:40px"></label><label>关键字 <input name="keys" value="${esc(s.keys)}" style="width:200px"></label>${seg('probe', [['lin','线性探测'],['quad','平方 +i²'],['quad2','平方 ±i²'],['chain','拉链法']], s.probe)}<label>删除 <input name="del" value="${esc(s.del)}" style="width:60px"></label><label>查找 <input name="find" value="${esc(s.find)}" style="width:60px"></label>`)}
      ${stepBar(st, S.length-1)}
      <div class="calc">${esc(x.msg)}</div>
      ${main}${stat}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(HSP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};
})();

/* ================= 第8章 · 排序 ================= */
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire} = window.__vizco;
const {clone, Tx, stepBar, stepTo, svgWrap, drawRows, drawGT} = window.__ds;
const items = s => String(s).split(/[\s,，、]+/).filter(Boolean);
/* 元素：v 数值，s 原写法（保留 007 这类前导 0），t 重复值的撇号（看稳定性） */
function elems(str){ const seen = {}; return items(str).map(x=>{ const v = isNaN(+x) ? x : +x; seen[v] = (seen[v]||0) + 1; return {v, s:x, t:seen[v]>1 ? '′'.repeat(seen[v]-1) : ''}; }); }
const show = e => e.s + e.t;
const V = a => a.map(e=>e.v);
const same = (a, b) => a.length===b.length && a.every((x,i)=>x===b[i]);
const sortedV = a => V(a).slice().sort((x,y)=>x<y?-1:x>y?1:0);

/* ---------- 各算法逐趟快照：{a, hi, msg, cmp, mov, rows?, html?} ---------- */
const ALG = {
  ins(A){ const a = A.slice(), S = []; let cmp = 0, mov = 0;
    S.push({a:a.slice(), hi:{0:'ok'}, msg:'初始：第 1 个元素自成有序区', cmp, mov});
    for(let i = 1; i < a.length; i++){ const x = a[i]; let j = i-1, c = 0;
      while(j >= 0){ c++; if(a[j].v > x.v){ a[j+1] = a[j]; mov++; j--; } else break; }
      a[j+1] = x; cmp += c;
      const hi = {}; for(let k = 0; k <= i; k++) hi[k] = 'dim'; hi[j+1] = 'cur';
      S.push({a:a.slice(), hi, msg:`第 ${i} 趟：插入 ${show(x)}，从后往前比较 ${c} 次${j<0?'（比到开头为止）':''}，放到下标 ${j+1}；前 ${i+1} 个有序（不一定是最终位置）`, cmp, mov}); }
    return S; },
  bins(A){ const a = A.slice(), S = []; let cmp = 0, mov = 0;
    S.push({a:a.slice(), hi:{0:'ok'}, msg:'初始：第 1 个元素自成有序区', cmp, mov});
    for(let i = 1; i < a.length; i++){ const x = a[i]; let lo = 0, hi_ = i-1, c = 0;
      while(lo <= hi_){ const m = (lo+hi_)>>1; c++; if(a[m].v > x.v) hi_ = m-1; else lo = m+1; }
      for(let j = i-1; j >= lo; j--){ a[j+1] = a[j]; mov++; } a[lo] = x; cmp += c;
      const hi = {}; for(let k = 0; k <= i; k++) hi[k] = 'dim'; hi[lo] = 'cur';
      S.push({a:a.slice(), hi, msg:`第 ${i} 趟：折半查找插入位置比较 ${c} 次（相等时往右，保证稳定），后移 ${i-lo} 个，${show(x)} 放到下标 ${lo}`, cmp, mov}); }
    return S; },
  shell(A, s){ const a = A.slice(), n = a.length, S = []; let cmp = 0, mov = 0;
    const gaps = items(s.gaps).map(Number).filter(d=>d>0 && d<n+1); if(gaps[gaps.length-1]!==1) gaps.push(1);
    S.push({a:a.slice(), hi:{}, msg:`增量序列 ${gaps.join(', ')}；每趟把相隔 d 的元素分成一组，组内直接插入排序`, cmp, mov});
    gaps.forEach((d, t)=>{
      for(let i = d; i < n; i++){ const x = a[i]; let j = i-d;
        while(j >= 0){ cmp++; if(a[j].v > x.v){ a[j+d] = a[j]; mov++; j -= d; } else break; } a[j+d] = x; }
      const groups = []; for(let g = 0; g < Math.min(d, n); g++){ const G = []; for(let k = g; k < n; k += d) G.push(show(a[k])); groups.push('(' + G.join(', ') + ')'); }
      S.push({a:a.slice(), hi:{}, msg:`第 ${t+1} 趟 d = ${d}：各组排好后 ${groups.join(' ')}`, cmp, mov}); });
    return S; },
  bub(A, s){ const a = A.slice(), n = a.length, S = [], up = s.dir==='min'; let cmp = 0, mov = 0; const fin = {};
    S.push({a:a.slice(), hi:{}, msg:up ? '从后往前两两比较，每趟把最小的“冒”到前面' : '从前往后两两比较，每趟把最大的“沉”到最后', cmp, mov});
    for(let t = 0; t < n-1; t++){ let sw = false;
      if(up){ for(let j = n-1; j > t; j--){ cmp++; if(a[j-1].v > a[j].v){ [a[j-1], a[j]] = [a[j], a[j-1]]; mov += 3; sw = true; } } fin[t] = 'ok'; }
      else { for(let j = 0; j < n-1-t; j++){ cmp++; if(a[j].v > a[j+1].v){ [a[j], a[j+1]] = [a[j+1], a[j]]; mov += 3; sw = true; } } fin[n-1-t] = 'ok'; }
      S.push({a:a.slice(), hi:{...fin}, msg:`第 ${t+1} 趟：${up?`${show(a[t])} 到达最终位置 ${t}`:`${show(a[n-1-t])} 沉到最终位置 ${n-1-t}`}${sw?'':'；本趟没有交换 → 已有序，提前结束'}`, cmp, mov});
      if(!sw) break; }
    return S; },
  quick(A){ const a = A.slice(), n = a.length, S = []; let cmp = 0, mov = 0; const fin = {};
    let segs = n > 1 ? [[0, n-1]] : []; if(n===1) fin[0] = 'ok';
    S.push({a:a.slice(), hi:{}, msg:'每趟对所有尚未定位的子序列各划分一次；枢轴取子序列第一个元素，high 从右往左找小的、low 从左往右找大的', cmp, mov});
    let t = 0;
    while(segs.length){ t++; const next = [], piv = [];
      segs.forEach(([l, r])=>{ const p = a[l]; let lo = l, hi = r;
        while(lo < hi){ while(lo < hi){ cmp++; if(a[hi].v >= p.v) hi--; else break; } a[lo] = a[hi]; mov++;
          while(lo < hi){ cmp++; if(a[lo].v <= p.v) lo++; else break; } a[hi] = a[lo]; mov++; }
        a[lo] = p; fin[lo] = 'ok'; piv.push(show(p));
        [[l, lo-1], [lo+1, r]].forEach(([x, y])=>{ if(y > x) next.push([x, y]); else if(y===x) fin[x] = 'ok'; }); });
      segs = next;
      S.push({a:a.slice(), hi:{...fin}, msg:`第 ${t} 趟：枢轴 ${piv.join('、')} 到达最终位置${segs.length?`；剩下待排子序列 ${segs.map(([l,r])=>`[${l}..${r}]`).join(' ')}`:'；全部有序'}`, cmp, mov}); }
    return S; },
  sel(A){ const a = A.slice(), n = a.length, S = []; let cmp = 0, mov = 0; const fin = {};
    S.push({a:a.slice(), hi:{}, msg:'每趟从无序区选最小的，与无序区第一个交换', cmp, mov});
    for(let i = 0; i < n-1; i++){ let m = i; for(let j = i+1; j < n; j++){ cmp++; if(a[j].v < a[m].v) m = j; }
      if(m !== i){ [a[i], a[m]] = [a[m], a[i]]; mov += 3; } fin[i] = 'ok';
      S.push({a:a.slice(), hi:{...fin, ...(m!==i?{[m]:'cur'}:{})}, msg:`第 ${i+1} 趟：最小值 ${show(a[i])}${m!==i?`与下标 ${i} 交换（被换走的 ${show(a[m])} 可能跳到相同关键字后面 → 不稳定）`:'就在原位，不交换'}`, cmp, mov}); }
    if(n) fin[n-1] = 'ok'; S[S.length-1].hi = {...fin};
    return S; },
  heap(A){ const a = A.slice(), n = a.length, S = []; let cmp = 0, mov = 0; const fin = {};
    const sift = (k, len) => { while(2*k+1 < len){ let c = 2*k+1; if(c+1 < len){ cmp++; if(a[c+1].v > a[c].v) c++; } cmp++; if(a[c].v > a[k].v){ [a[c], a[k]] = [a[k], a[c]]; mov += 3; k = c; } else break; } };
    S.push({a:a.slice(), hi:{}, msg:'升序用大根堆：先建堆，然后每趟把堆顶（最大）换到末尾，再向下调整', cmp, mov});
    for(let k = (n>>1)-1; k >= 0; k--) sift(k, n);
    S.push({a:a.slice(), hi:{0:'cur'}, msg:`建堆：从最后一个分支结点 ${(n>>1)-1} 往前逐个向下筛，堆顶 ${n?show(a[0]):''} 最大`, cmp, mov});
    for(let e = n-1; e > 0; e--){ [a[0], a[e]] = [a[e], a[0]]; mov += 3; fin[e] = 'ok'; sift(0, e);
      S.push({a:a.slice(), hi:{...fin, 0:'cur'}, msg:`第 ${n-e} 趟：堆顶 ${show(a[e])} 换到下标 ${e}（最终位置），剩下 ${e} 个重新调整成堆`, cmp, mov}); }
    if(n) fin[0] = 'ok'; S[S.length-1].hi = {...fin};
    return S; },
  merge(A, s){ let runs = s.runs.length ? s.runs.map(r=>r.slice()) : A.map(x=>[x]); const S = []; let cmp = 0, mov = 0, t = 0;
    const br = R => R.map(r=>'(' + r.map(show).join(', ') + ')').join(' ');
    S.push({a:runs.flat(), hi:{}, msg:`初始有序段：${br(runs)}；每趟从左往右两两归并`, cmp, mov});
    while(runs.length > 1){ t++; const nx = [], det = [];
      for(let i = 0; i < runs.length; i += 2){ if(i+1 >= runs.length){ nx.push(runs[i]); det.push(`${br([runs[i]])} 落单，直接留到下一趟`); continue; }
        const x = runs[i], y = runs[i+1], m = []; let p = 0, q = 0, c = 0;
        while(p < x.length && q < y.length){ c++; if(x[p].v <= y[q].v) m.push(x[p++]); else m.push(y[q++]); }
        while(p < x.length) m.push(x[p++]); while(q < y.length) m.push(y[q++]); cmp += c; mov += m.length; nx.push(m);
        det.push(`${br([x])} + ${br([y])} 比较 ${c} 次`); }
      runs = nx; S.push({a:runs.flat(), hi:{}, msg:`第 ${t} 趟：${det.join('；')} → ${br(runs)}`, cmp, mov}); }
    return S; },
  radix(A){ let a = A.slice(); const S = []; let mov = 0;
    const D = Math.max(1, ...a.map(e=>String(Math.abs(e.v)).length)), dig = (e, k) => Math.floor(Math.abs(e.v) / 10**k) % 10;
    S.push({a:a.slice(), hi:{}, msg:`最低位优先（LSD），共 ${D} 趟：每趟按一位“分配”到 10 个队列，再按 0～9 依次“收集”`, cmp:0, mov});
    for(let k = 0; k < D; k++){ const B = Array.from({length:10}, ()=>[]); a.forEach(e=>B[dig(e, k)].push(e)); a = B.flat(); mov += a.length;
      const html = `<table class="st"><tr>${B.map((_,i)=>`<td class="lbl">${i}</td>`).join('')}</tr><tr>${B.map(b=>`<td>${b.map(show).join('<br>')||'·'}</td>`).join('')}</tr></table>`;
      S.push({a:a.slice(), hi:{}, msg:`第 ${k+1} 趟：按${['个','十','百','千','万'][k]||`第 ${k+1} `}位分配、收集（同一队列先进先出 → 稳定）`, cmp:0, mov, html}); }
    return S; },
  count(A, s){ const a = A.slice(), n = a.length, cnt = Array(n).fill(0), S = [], le = s.eq==='le'; let cmp = 0;
    S.push({a, hi:{}, msg:`count[i] = 比 a[i] 小的元素个数，最后 b[count[i]] = a[i]；条件写的是 a[i] ${le?'<=':'<'} a[j]`, cmp, mov:0, rows:[{name:'count', kind:'arr', v:cnt.slice()}]});
    for(let i = 0; i < n-1; i++){ for(let j = i+1; j < n; j++){ cmp++; if(le ? a[i].v <= a[j].v : a[i].v < a[j].v) cnt[j]++; else cnt[i]++; }
      S.push({a, hi:{[i]:'cur'}, msg:`i = ${i}：a[${i}] = ${show(a[i])} 与后面 ${n-1-i} 个元素各比 1 次${!le?'（相等时 count[i]++，前面的反而排到后面）':''}`, cmp, mov:0, rows:[{name:'count', kind:'arr', v:cnt.slice(), hi:{[i]:'cur'}}]}); }
    const b = Array(n).fill(null); a.forEach((x, i)=>{ b[cnt[i]] = x; });
    const stable = b.every((x, i)=>!x || !b.slice(0, i).some(y=>y && y.v===x.v && y.t.length > x.t.length));
    S.push({a, hi:{}, msg:`b[count[i]] = a[i]。共比较 n(n−1)/2 = ${cmp} 次。${stable?'相等元素保持原次序 → 稳定':'相等元素次序颠倒（带 ′ 的跑到前面）→ 不稳定，把 < 改成 <= 即可'}`, cmp, mov:n, rows:[{name:'count', kind:'arr', v:cnt.slice()}, {name:'b', kind:'arr', v:b.map(x=>x?show(x):'')}]});
    return S; },
};
const ALGN = [['ins','直接插入'],['bins','折半插入'],['shell','希尔'],['bub','冒泡'],['quick','快速'],['sel','简单选择'],['heap','堆'],['merge','二路归并'],['radix','基数'],['count','计数（2021-42）']];
const PROP = {ins:'时间 O(n²)，最好 O(n)；空间 O(1)；稳定', bins:'比较 O(n log₂n) 与初态无关，移动 O(n²)；稳定', shell:'约 O(n^1.3)，最坏 O(n²)；空间 O(1)；不稳定', bub:'最好 O(n)（一趟无交换就停），平均 / 最坏 O(n²)；稳定',
  quick:'平均 O(n log₂n)，最坏 O(n²)（基本有序时）；栈空间 O(log₂n)～O(n)；不稳定', sel:'比较总是 n(n−1)/2，移动 O(n)；不稳定', heap:'建堆 O(n)，总 O(n log₂n)；空间 O(1)；不稳定',
  merge:'O(n log₂n)，与初态无关；空间 O(n)；稳定', radix:'O(d(n + r))，与初态无关；空间 O(r)；稳定', count:'比较 n(n−1)/2；空间 O(n)；写成 <= 时稳定'};
const SRP = [
  {name:'2026-9 B 直接插入', algo:'ins', a:'31 43 26 55 63 99 77'},
  {name:'2012-11 同一序列折半插入', algo:'bins', a:'31 43 26 55 63 99 77'},
  {name:'2018-10 希尔 d = 5, 3', algo:'shell', a:'8 3 9 11 2 1 4 7 5 10 6', gaps:'5 3 1'},
  {name:'2025-11 希尔 d = 3, 2', algo:'shell', a:'5 25 40 30 10 20 45 15 35', gaps:'3 2 1'},
  {name:'2010-11 冒泡（大的沉底）', algo:'bub', a:'2 12 16 88 5 10', dir:'max'},
  {name:'快速排序（自拟）', algo:'quick', a:'46 79 56 38 40 84 50 42'},
  {name:'简单选择不稳定（自拟）', algo:'sel', a:'5 8 5 2 9'},
  {name:'堆排序（自拟）', algo:'heap', a:'53 17 78 9 45 65 87 32'},
  {name:'2024-10 三个有序段二路归并', algo:'merge', a:'3 5 | 7 9 | 6'},
  {name:'2013-11 基数排序', algo:'radix', a:'110 119 007 911 114 120 122'},
  {name:'2021-10 基数排序第 1 趟', algo:'radix', a:'93 946 372 9 146 151 301 485 236 327 43 892'},
  {name:'2021-42 原算法（<）', algo:'count', a:'25 -10 25 10 11 19', eq:'lt'},
  {name:'2021-42 改为 <=', algo:'count', a:'25 -10 25 10 11 19', eq:'le'},
];
VIZ.sort = function(el, o){
  let pi = o.preset ?? 0, s = {gaps:'5 3 1', dir:'max', eq:'lt', ...clone(SRP[pi])}, st = 0;
  function draw(){
    const parts = String(s.a).split('|'), A = elems(parts.join(' ')); let runs = [];
    if(parts.length > 1){ let k = 0; runs = parts.map(p=>items(p).map(()=>A[k++])).filter(r=>r.length); }
    let S; try{ S = A.length ? ALG[s.algo](A, {...s, runs}) : [{a:[], hi:{}, msg:'请输入序列', cmp:0, mov:0}]; }catch(e){ S = [{a:[], hi:{}, msg:'输入有误：'+e.message, cmp:0, mov:0}]; }
    st = Math.min(st, S.length-1); const x = S[st];
    el.innerHTML = `<div class="vt">内部排序逐趟跟踪 <small>${esc(ALGN.find(z=>z[0]===s.algo)[1])}排序：${esc(PROP[s.algo])}</small></div>
      ${o.lite?'':presetBar(SRP, pi)}
      ${params(el, o, `${seg('algo', ALGN, s.algo)}<label>序列（| 分隔初始有序段） <input name="a" value="${esc(s.a)}" style="width:240px"></label>
        ${s.algo==='shell'?`<label>增量 <input name="gaps" value="${esc(s.gaps)}" style="width:80px"></label>`:''}
        ${s.algo==='bub'?seg('dir', [['max','大的沉底'],['min','小的上浮']], s.dir):''}${s.algo==='count'?seg('eq', [['lt','a[i] < a[j]'],['le','a[i] <= a[j]']], s.eq):''}`)}
      <div class="drows">${drawRows([{name:'序列', kind:'arr', v:x.a.length?x.a.map(show):[' '], hi:x.hi}, ...(x.rows||[])])}</div>
      ${x.html||''}
      ${stepBar(st, S.length-1)}
      <div class="calc">${esc(x.msg)}<br>累计比较 <b>${x.cmp}</b> 次${s.algo!=='radix'&&s.algo!=='count'?`，移动 <b>${x.mov}</b> 次${['bub','sel','heap'].includes(s.algo)?'（一次交换记 3 次移动）':''}`:''}</div>
      <div class="cnnote">绿色：已到最终位置；蓝色：本趟刚插入 / 刚换过的位置；灰色：有序区（还不是最终位置）。带 ′ 的是重复关键字中靠后的那个，用来观察稳定性</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = {gaps:'5 3 1', dir:'max', eq:'lt', ...clone(SRP[v])}; st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};

/* ---------- VIZ.sortjudge：根据中间结果判断排序方法 ---------- */
/* 快排 k 趟可行：每个长度 ≥ 2 的待排段里都要有一个“枢轴候选”（已在最终位置、左边都小、右边都大） */
function pivots(v, srt, l, r){ const P = []; for(let p = l; p <= r; p++){ if(v[p]!==srt[p]) continue; let ok = true;
  for(let i = l; i < p && ok; i++) if(v[i] >= v[p]) ok = false; for(let i = p+1; i <= r && ok; i++) if(v[i] <= v[p]) ok = false; if(ok) P.push(p); } return P; }
function qFeas(v, srt, l, r, k){ if(k <= 0 || r - l < 1) return true; return pivots(v, srt, l, r).some(p=>qFeas(v, srt, l, p-1, k-1) && qFeas(v, srt, p+1, r, k-1)); }
function shellGaps(v){ const n = v.length, G = []; for(let d = 2; d < n; d++){ let ok = true; for(let i = d; i < n && ok; i++) if(v[i-d] > v[i]) ok = false; if(ok) G.push(d); } return G; }
function groupSort(v, d){ const r = v.slice(); for(let g = 0; g < d; g++){ const idx = []; for(let i = g; i < r.length; i += d) idx.push(i); const vs = idx.map(i=>r[i]).sort((x,y)=>x-y); idx.forEach((i,j)=>r[i] = vs[j]); } return r; }
function features(v, k){ const srt = v.slice().sort((x,y)=>x<y?-1:x>y?1:0), n = v.length;
  let pre = 1; while(pre < n && v[pre-1] <= v[pre]) pre++;
  let fe = 0; while(fe < n && v[fe]===srt[fe]) fe++;
  let be = 0; while(be < n && v[n-1-be]===srt[n-1-be]) be++;
  const L = 2**k; let mg = true; for(let s = 0; s < n && mg; s += L) for(let i = s+1; i < Math.min(n, s+L); i++) if(v[i-1] > v[i]) mg = false;
  const P = pivots(v, srt, 0, n-1).map(p=>v[p]);
  return {pre, fe, be, mg, L, P, q:qFeas(v, srt, 0, n-1, k), G:shellGaps(v)}; }
const JDP = [
  {name:'2009-10 第 2 趟后', seqs:'11 12 13 7 8 9 23 4 5', init:'0', k:'2'},
  {name:'2010-11 给出前三趟', seqs:'2 12 16 88 5 10 | 2 12 16 5 10 88 | 2 12 5 10 16 88 | 2 5 10 12 16 88', init:'1', k:'1'},
  {name:'2014-10 希尔第 1 趟', seqs:'9 1 4 13 7 8 20 23 15', init:'0', k:'1'},
  {name:'2018-10 希尔两趟', seqs:'8 3 9 11 2 1 4 7 5 10 6 | 1 3 7 5 2 6 4 9 11 10 8 | 1 2 6 4 3 7 5 8 11 10 9', init:'1', k:'1'},
  {name:'2025-11 哪种排序', seqs:'5 25 40 30 10 20 45 15 35 | 5 10 20 30 15 35 45 25 40 | 5 10 15 25 20 30 40 35 45', init:'1', k:'1'},
  {name:'2019-10 快排第 2 趟', seqs:'5 2 16 12 28 60 32 72 | 2 16 5 28 12 60 32 72 | 2 12 16 5 28 32 72 60 | 5 2 12 28 16 32 72 60', init:'0', k:'2'},
  {name:'2014-11 快排第 2 趟', seqs:'2 3 5 4 6 7 9 | 2 7 5 6 4 3 9 | 3 2 5 4 7 6 9 | 4 2 3 5 7 6 9', init:'0', k:'2'},
  {name:'2023-11 一次划分的枢轴', seqs:'68 11 70 23 80 77 48 81 93 88', init:'0', k:'1'},
];
const yes = (b, t='') => `<td class="${b?'hit':'miss'}">${b?'✓':'✗'}${t?' '+esc(t):''}</td>`;
VIZ.sortjudge = function(el, o){
  let pi = o.preset ?? 0, s = clone(JDP[pi]);
  function draw(){
    const seqs = String(s.seqs).split('|').map(p=>items(p).map(Number)).filter(x=>x.length), k = Math.max(1, +s.k||1);
    let body = '';
    if(s.init==='1' && seqs.length > 1){
      const A0 = seqs[0].map((v,i)=>({v, s:String(v), t:''})), sims = [['ins','直接插入'],['bub','冒泡（大的沉底）'],['bubmin','冒泡（小的上浮）'],['sel','简单选择'],['quick','快速（首元素作枢轴）'],['merge','二路归并'],['radix','基数（LSD）']].map(([key, nm])=>{
        const S = key==='bubmin' ? ALG.bub(A0, {dir:'min'}) : key==='merge' ? ALG.merge(A0, {runs:[]}) : ALG[key](A0, {dir:'max'}); return [nm, S.map(x=>V(x.a))]; });
      body = `<table class="st"><tr><td class="lbl">算法</td>${seqs.slice(1).map((_,i)=>`<td class="lbl">给出的第 ${i+1} 个结果</td>`).join('')}</tr>
        ${sims.map(([nm, snaps])=>`<tr><td class="lbl">${esc(nm)}</td>${seqs.slice(1).map((v, i)=>yes(same(snaps[i+1]||[], v), same(snaps[i+1]||[], v)?'':'')).join('')}</tr>`).join('')}
        <tr><td class="lbl">希尔（找增量 d）</td>${seqs.slice(1).map((v, i)=>{ const prev = seqs[i], D = []; for(let d = 1; d < v.length; d++) if(same(groupSort(prev, d), v)) D.push(d); return yes(D.length, D.length?`d = ${D.slice(0,3).join(' / ')}`:''); }).join('')}</tr></table>
        <div class="calc">用给出的初始序列把每种算法真的跑一遍，逐趟对照。✓ 表示该算法第 i 趟的结果恰好等于给出的第 i 个结果；希尔一栏表示“上一个结果按增量 d 分组、组内排好”能得到这一个</div>`;
    } else {
      const rows = seqs.map(v=>[v, features(v, k)]);
      body = `<table class="st"><tr><td class="lbl">序列</td><td class="lbl">直接插入：前 ${k+1} 个有序</td><td class="lbl">冒泡 / 选择：首或尾 ${k} 个已就位</td><td class="lbl">二路归并：每 ${2**k} 个一段有序</td><td class="lbl">快速：第 ${k} 趟可能</td><td class="lbl">希尔：可能的增量</td></tr>
        ${rows.map(([v, f])=>`<tr><td>${v.join(', ')}</td>${yes(f.pre >= k+1, `有序前缀 ${f.pre}`)}${yes(f.fe >= k || f.be >= k, `首 ${f.fe} / 尾 ${f.be}`)}${yes(f.mg)}${yes(f.q, f.P.length?`枢轴候选 ${f.P.join('、')}`:'无枢轴候选')}<td>${f.G.length?esc(f.G.filter(d=>d<=Math.ceil(v.length/2)+1).join('、')||'（只有很大的 d）'):'—'}</td></tr>`).join('')}</table>
        <div class="calc">“枢轴候选”：已在最终位置、左边都比它小、右边都比它大。快排第 1 趟后至少 1 个候选；第 2 趟时第 1 趟分出的每个长度 ≥ 2 的子序列里都还要再有 1 个（枢轴落在一端时只分出一个子序列）</div>`;
    }
    el.innerHTML = `<div class="vt">判断是哪种排序 <small>每种排序“一趟之后”留下的痕迹不同：插入 → 前面有序；冒泡 / 选择 / 堆 → 一端已就位；快排 → 枢轴就位且左小右大；归并 → 等长段内有序；希尔 → 相隔 d 的元素有序</small></div>
      ${o.lite?'':presetBar(JDP, pi)}
      ${params(el, o, `<label>序列（| 分隔） <input name="seqs" value="${esc(s.seqs)}" style="width:340px"></label>${seg('init', [['0','各自独立判断'],['1','第一个是初始序列']], s.init)}${s.init==='0'?`<label>第几趟 k <input name="k" value="${esc(s.k)}" style="width:40px"></label>`:''}`)}
      ${body}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(JDP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ---------- VIZ.sortcmp：内部排序性质总表 ---------- */
const CMP = [
  ['直接插入','O(n)','O(n²)','O(n²)','O(1)', {stable:1, link:1}],
  ['折半插入','O(n log₂n)','O(n²)','O(n²)','O(1)', {stable:1}],
  ['希尔','—','≈O(n^1.3)','O(n²)','O(1)', {}],
  ['冒泡','O(n)','O(n²)','O(n²)','O(1)', {stable:1, fix:1, link:1}],
  ['快速','O(n log₂n)','O(n log₂n)','O(n²)','O(log₂n)', {fix:1}],
  ['简单选择','O(n²)','O(n²)','O(n²)','O(1)', {fix:1, tind:1, link:1}],
  ['堆','O(n log₂n)','O(n log₂n)','O(n log₂n)','O(1)', {fix:1, tind:1}],
  ['二路归并','O(n log₂n)','O(n log₂n)','O(n log₂n)','O(n)', {stable:1, tind:1, mind:1, link:1}],
  ['基数','O(d(n+r))','O(d(n+r))','O(d(n+r))','O(r)', {stable:1, tind:1, mind:1, link:1}],
];
const CMPC = [['stable','稳定'],['fix','每趟至少一个到最终位置'],['tind','时间与初态无关'],['mind','移动次数与初态无关'],['link','换成链式存储不变慢']];
VIZ.sortcmp = function(el, o){
  let h = o.hl || 'stable';
  function draw(){
    el.innerHTML = `<div class="vt">内部排序性质总表 <small>点上面的按钮，高亮具备该性质的算法</small></div>
      ${seg('hl', CMPC, h)}
      <table class="st"><tr><td class="lbl">算法</td><td class="lbl">最好</td><td class="lbl">平均</td><td class="lbl">最坏</td><td class="lbl">辅助空间</td>${CMPC.map(c=>`<td class="lbl">${esc(c[1])}</td>`).join('')}</tr>
      ${CMP.map(r=>`<tr><td class="${r[5][h]?'hit':''}"><b>${esc(r[0])}</b></td>${r.slice(1,5).map(x=>`<td>${esc(x)}</td>`).join('')}${CMPC.map(c=>`<td class="${c[0]===h?(r[5][c[0]]?'hit':'miss'):''}">${r[5][c[0]]?'✓':'✗'}</td>`).join('')}</tr>`).join('')}</table>
      <div class="cnnote">口诀：不稳定的是“<b>快些（希）选一堆（堆）</b>”——快速、希尔、简单选择、堆。时间与初态无关的是“选择、堆、归并、基数”。希尔和堆依赖随机存取（下标跳着访问），换成链表会变慢；快排虽可用双向链表实现，但教材按顺序存储讨论（2011-10）</div>`;
  }
  wire(el, (k, v)=>{ if(k==='hl') h = v; draw(); });
  draw();
};

/* ---------- VIZ.extsort：置换选择 / 最佳归并树 / 败者树 ---------- */
function rsRun(data, m){ const inp = data.slice(), wa = [], runs = [[]], S = []; let last = -Infinity;
  while(wa.length < m && inp.length) wa.push(inp.shift());
  S.push({wa:wa.slice(), last, runs:runs.map(r=>r.slice()), msg:`工作区读入前 ${wa.length} 个记录`});
  while(wa.length){ const cand = wa.map((v,i)=>[v,i]).filter(([v])=>v >= last);
    if(!cand.length){ last = -Infinity; runs.push([]); S.push({wa:wa.slice(), last, runs:runs.map(r=>r.slice()), msg:`工作区里的记录都比刚输出的小（被“冻结”），第 ${runs.length-1} 个归并段结束，开始第 ${runs.length} 个`}); continue; }
    const [v, i] = cand.reduce((a, b)=>b[0] < a[0] ? b : a); last = v; runs[runs.length-1].push(v);
    const nx = inp.length ? inp.shift() : null; if(nx!==null) wa[i] = nx; else wa.splice(i, 1);
    S.push({wa:wa.slice(), last, runs:runs.map(r=>r.slice()), msg:`输出 ≥ ${S.length===1?'−∞':'上次输出'}的最小值 ${v}${nx!==null?`，读入 ${nx}${nx < v?`（${nx} < ${v}，本段不能再输出它，冻结）`:''}`:'，输入已读完'}`}); }
  return S; }
function omtRun(ws, k){ const n0 = ws.length, r = (n0-1) % (k-1), add = r ? (k-1) - r : 0; let id = 0;
  let pool = ws.map(w=>({v:String(w), w, id:id++, ch:[], leaf:1})).concat(Array.from({length:add}, ()=>({v:'0', w:0, id:id++, ch:[], leaf:1, dummy:1})));
  const steps = [];
  while(pool.length > 1){ pool.sort((a, b)=>a.w - b.w); const take = pool.splice(0, k), w = take.reduce((s, x)=>s + x.w, 0);
    const nd = {v:String(w), w, id:id++, ch:take}; pool.push(nd); steps.push({take:take.map(x=>x.w), w}); }
  return {root:pool[0], add, steps, r}; }
function ltBuild(heads, k){ /* 结点 1..k-1 内部，k..2k-1 对应叶 0..k-1；返回败者数组 ls[0..k-1]（ls[0] 为冠军） */
  const win = t => { if(t >= k) return t - k; const a = win(2*t), b = win(2*t+1); const [w, l] = heads[a] <= heads[b] ? [a, b] : [b, a]; ls[t] = l; return w; };
  const ls = Array(k).fill(0); ls[0] = win(1); return ls; }
const EXP = [
  {name:'2023-42 置换选择 m = 4', mode:'rs', m:'4', data:'51 94 37 92 14 63 15 99 48 56 23 60 31 17 43 8 90 166 100'},
  {name:'2012-41 六个表两两合并', mode:'omt', k:'2', w:'10 35 40 50 60 200'},
  {name:'3 路最佳归并树（自拟）', mode:'omt', k:'3', w:'2 3 6 9 12 17 18 24'},
  {name:'2019-11 120 段 12 路', mode:'omt', k:'12', w:'120×1'},
  {name:'5 路败者树（自拟）', mode:'lt', runs:'10 15 16 | 9 20 38 | 20 30 | 6 15 25 | 8 12 37'},
];
VIZ.extsort = function(el, o){
  let pi = o.preset ?? 0, s = {m:'4', k:'2', ...clone(EXP[pi])}, st = 0;
  function draw(){
    let main = '', max = 0;
    if(s.mode==='rs'){
      const S = rsRun(items(s.data).map(Number), Math.max(1, +s.m||1)); max = S.length-1; st = Math.min(st, max); const x = S[st];
      main = `<div class="drows">${drawRows([{name:'工作区', kind:'arr', v:x.wa.length?x.wa:[' '], hi:Object.fromEntries(x.wa.map((v,i)=>[i, v < x.last ? 'dim' : '']))}])}</div>
        <table class="st">${x.runs.map((r, i)=>`<tr><td class="lbl">归并段 ${i+1}</td><td>${r.join(', ')||'…'}</td></tr>`).join('')}</table>
        ${stepBar(st, max)}<div class="calc">${esc(x.msg)}${st===max?`<br>共生成 <b>${x.runs.filter(r=>r.length).length}</b> 个初始归并段，长度 ${x.runs.filter(r=>r.length).map(r=>r.length).join('、')}。第一个归并段最短 m（逆序输入时），最长 n（已有序时）；平均约 2m`:''}</div>
        <div class="cnnote">灰色：比刚输出的值小，被“冻结”，留给下一个归并段</div>`;
    } else if(s.mode==='omt'){
      const k = Math.max(2, +s.k||2); let ws = [];
      String(s.w).split(/[\s,，]+/).filter(Boolean).forEach(t=>{ const m = t.match(/^(\d+)[×xX*](\d+)$/); if(m) for(let i = 0; i < Math.min(+m[1], 2000); i++) ws.push(+m[2]); else if(!isNaN(+t)) ws.push(+t); });
      const R = omtRun(ws, k), wpl = R.steps.reduce((a, x)=>a + x.w, 0); max = 0;
      const big = ws.length + R.add > 40, d = big ? null : drawGT([R.root], {hi:Object.fromEntries((function f(n){ return [[n.id, n.dummy?'freed':n.leaf?'':'sw'], ...n.ch.flatMap(f)]; })(R.root)), dx:k>3?30:40});
      main = `${d?svgWrap(d.W, d.H, d.svg, k===2?'哈夫曼树：每次合并最短的两个表':'虚线结点 0 是补的虚段'):''}
        <div class="calc">${esc(`初始归并段 n₀ = ${ws.length}，k = ${k}：(n₀ − 1) mod (k − 1) = ${(ws.length-1)} mod ${k-1} = ${R.r}`)}${R.r?`，不为 0，补 <b>${R.add}</b> 个长度为 0 的虚段`:'，不用补虚段'}
        <br>${!big?R.steps.map((x, i)=>`第 ${i+1} 次：${x.take.join(' + ')} = ${x.w}${k===2?`（最坏比较 ${x.take.join(' + ')} − 1 = ${x.w-1} 次）`:''}`).join('<br>'):`共 ${R.steps.length} 次归并`}
        <br>带权路径长度 WPL = 所有非叶结点之和 = <b>${wpl}</b>${k===2?`；两两合并最坏比较总次数 = WPL − 合并次数 = ${wpl} − ${R.steps.length} = <b>${wpl - R.steps.length}</b>`:`；读写记录次数 = 2 × WPL = ${2*wpl}`}</div>`;
    } else {
      const runs = String(s.runs).split('|').map(p=>items(p).map(Number)).filter(r=>r.length), k = runs.length;
      if(k < 2){ main = '<div class="calc">至少输入 2 个归并段（用 | 分隔）</div>'; }
      else { const pos = runs.map(()=>0), outs = [], snaps = [];
        const heads = () => runs.map((r, i)=>pos[i] < r.length ? r[pos[i]] : Infinity);
        let ls = ltBuild(heads(), k); snaps.push({ls, h:heads(), out:[], path:[], msg:'初始：k 个段的第一个记录比赛，内部结点记“败者”所在段号，ls[0] 记冠军段号'});
        let guard = 0;
        while(guard++ < 200){ const h = heads(), w = ls[0]; if(h[w]===Infinity) break; outs.push(h[w]); pos[w]++;
          const path = []; for(let t = (w + k) >> 1; t >= 1; t >>= 1) path.push(t);
          ls = ltBuild(heads(), k); snaps.push({ls, h:heads(), out:outs.slice(), path, w, msg:`输出冠军段 ${w} 的 ${h[w]}，段 ${w} 补上下一个（${pos[w] < runs[w].length ? runs[w][pos[w]] : '∞，该段已空'}），只沿它到根的路径重赛：比较 ${path.length} 次`}); }
        max = snaps.length-1; st = Math.min(st, max); const x = snaps[st];
        const mk = t => t >= k ? {v:`b${t-k}`, id:'L'+(t-k), ch:[]} : {v:String(x.ls[t]), id:t, ch:[mk(2*t), mk(2*t+1)]};
        const root = {v:String(x.ls[0]), id:0, ch:[mk(1)]};
        const hi = {0:'rt'}; (x.path||[]).forEach(t=>hi[t] = 'hot'); if(x.w!=null) hi['L'+x.w] = 'hot';
        const d = drawGT([root], {hi, dx:44, sub:n=>typeof n.id==='string' ? (x.h[+n.id.slice(1)]===Infinity?'∞':String(x.h[+n.id.slice(1)])) : n.id===0 ? '冠军' : `ls[${n.id}]`});
        main = `${svgWrap(d.W, d.H, d.svg, '结点里是段号：根上方的 ls[0] 是冠军（当前最小关键字所在的段号），内部结点是败者段号；叶 bᵢ 下面是该段当前的关键字')}
          <div class="drows">${drawRows([{name:'已输出', kind:'arr', v:x.out.length?x.out:[' ']}])}</div>
          ${stepBar(st, max)}<div class="calc">${esc(x.msg)}<br>k 路败者树每输出一个记录比较 ⌈log₂k⌉ = ${Math.ceil(Math.log2(k))} 次，与 k 无关地抵消了“k 越大比较越多”</div>`; }
    }
    el.innerHTML = `<div class="vt">外部排序 <small>生成初始归并段（置换选择）→ 多路归并（败者树）→ 安排归并次序（最佳归并树）；归并趟数 d = ⌈log_k r⌉</small></div>
      ${o.lite?'':presetBar(EXP, pi)}
      ${params(el, o, `${seg('mode', [['rs','置换选择'],['omt','最佳归并树'],['lt','败者树']], s.mode)}
        ${s.mode==='rs'?`<label>工作区 m <input name="m" value="${esc(s.m)}" style="width:40px"></label><label>输入记录 <input name="data" value="${esc(s.data||'')}" style="width:300px"></label>`:''}
        ${s.mode==='omt'?`<label>k 路 <input name="k" value="${esc(s.k)}" style="width:40px"></label><label>各段长度（可写 120×1） <input name="w" value="${esc(s.w||'')}" style="width:220px"></label>`:''}
        ${s.mode==='lt'?`<label>各归并段（| 分隔） <input name="runs" value="${esc(s.runs||'')}" style="width:300px"></label>`:''}`)}
      ${main}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = {m:'4', k:'2', ...clone(EXP[v])}; st = 0; } else if(k==='__step') st = stepTo(st, v, 999); else { s[k] = v; st = 0; } draw(); });
  draw();
};
})();
