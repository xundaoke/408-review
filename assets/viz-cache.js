/* Cache 一节的专用图解。每个图只画该知识点考场上真正要算/要看的东西。 */
'use strict';
(function(){
const {esc, tex, inl, seg, log2, isPow2, hex, fmtBytes, fmtBits, params, keepParams} = U;
const COL = U.palette;

/* 通用：给容器绑定 seg 按钮与输入的变更 */
function wire(el, onChange){
  el.addEventListener('click', e=>{
    const b = e.target.closest('.seg button'); if(b){ const s=b.parentNode; s.querySelectorAll('button').forEach(x=>x.classList.toggle('on', x===b)); onChange(s.dataset.seg, b.dataset.v); return; }
    const p = e.target.closest('[data-preset]'); if(p){ onChange('__preset', p.dataset.preset); }
  });
  el.addEventListener('input', e=>{ if(e.target.name) onChange(e.target.name, e.target.type==='checkbox'?e.target.checked:e.target.value); });
}
function parseAddr(s){
  s = String(s).trim().replace(/\s+/g,'');
  if(/^0x[0-9a-f]+$/i.test(s)) return parseInt(s,16);
  if(/^[0-9a-f]+h$/i.test(s)) return parseInt(s.slice(0,-1),16);
  if(/^[01]+b$/i.test(s)) return parseInt(s.slice(0,-1),2);
  if(/^\d+$/.test(s)) return parseInt(s,10);
  return NaN;
}
function presetBar(list, cur){
  return `<div class="presets"><span>真题参数：</span>${list.map((p,i)=>`<button data-preset="${i}" class="${cur===i?'on':''}">${esc(p.name)}</button>`).join('')}</div>`;
}

/* ================= ① 地址划分（含地址 → 组号、VA 能否当索引） ================= */
const ADDR_PRESETS = [
  {name:'2015-15 直接映射', n:32, C:16384, B:16, k:1, page:0, addr:''},
  {name:'2021-16 直接映射', n:32, C:32768, B:32, k:1, page:0, addr:''},
  {name:'2010-44 直接·8行', n:28, C:512, B:64, k:1, page:0, addr:'444'},
  {name:'2022-16 / 2020-44 8路', n:32, C:32768, B:64, k:8, page:0, addr:'00010003H'},
  {name:'2023-43 4路', n:32, C:8192, B:32, k:4, page:4096, addr:'00422100H'},
  {name:'2025-43 8路', n:32, C:32768, B:64, k:8, page:4096, addr:'018001B0H'},
  {name:'2019-46 4路', n:32, C:4096, B:64, k:4, page:4096, addr:'00401025H'},
];
VIZ.addr = function(el, o){
  let s = Object.assign({}, ADDR_PRESETS[o.preset ?? 3], o), pi = o.preset ?? 3;
  function draw(){
    const lines = s.C / s.B, k = s.k==='full' ? lines : +s.k, sets = lines / k;
    const err = [];
    if(!isPow2(s.B)) err.push('块大小必须是 2 的幂');
    if(!isPow2(s.C) || s.C < s.B) err.push('Cache 数据区必须是 2 的幂且不小于块大小');
    if(!isPow2(k) || k>lines) err.push('路数必须是 2 的幂且不超过行数');
    const off = log2(s.B), idx = err.length?0:log2(sets), tag = s.n - off - idx;
    if(tag<=0) err.push('地址位数太少');
    const kind = k===1?'直接映射':k===lines?'全相联':`${k} 路组相联`;
    let h = `<div class="vt">地址划分 <small>主存地址 = 标记 Tag | ${k===1?'行号':'组号'} | 块内偏移</small></div>
    ${o.lite?'':presetBar(ADDR_PRESETS, pi)}
    ${params(el, o, `<label>主存地址 <input type="number" name="n" value="${s.n}" min="8" max="64"> 位</label>
    <label>Cache 数据区 <input type="number" name="C" value="${s.C}"> B</label><span class="muted">${fmtBytes(s.C)}</span>
    <label>块大小 <input type="number" name="B" value="${s.B}"> B</label>
    <label>映射 ${seg('k', [[1,'直接'],[2,'2路'],[4,'4路'],[8,'8路'],['full','全相联']], s.k)}</label>`)}`;
    if(err.length){ el.innerHTML = h + `<div class="note warn"><span class="lbl">参数有误</span>${err.join('；')}</div>`; return; }
    // 位段条
    const fields = [['Tag 标记', tag, 'f-tag'], ...(idx?[[k===1?'行号':'组号', idx, 'f-idx']]:[]), ['块内偏移', off, 'f-off']];
    let hi = s.n - 1;
    const bar = fields.map(([nm,w,c])=>{ const lo = hi - w + 1; const r = `<div class="${c}" style="flex:${Math.max(w,3)}"><span class="rng"><span>${hi}</span><span>${lo}</span></span><b>${nm}</b><span class="w">${w} 位</span></div>`; hi = lo - 1; return r; }).join('');
    h += `<div class="bits">${bar}</div>`;
    // 页内偏移括号
    if(s.page && isPow2(+s.page)){
      const po = log2(+s.page), need = off + idx, pct = po / s.n * 100;
      h += `<div style="display:flex;justify-content:flex-end;font-size:12px;margin-top:2px"><div style="width:${pct}%;border:1.5px solid var(--ink3);border-top:0;height:8px"></div></div>
      <div style="text-align:right;font-size:12.5px" class="${need<=po?'okc':'badc'}">页内偏移 ${po} 位（虚、实地址相同）${need<=po?`⊇ 组号+块内 ${need} 位 → 可直接用虚拟地址的第 ${need-1}～0 位找组`:`⊉ 组号+块内 ${need} 位 → 组号有 ${need-po} 位要等地址转换`}</div>`;
    }
    h += `<div class="calc"><ol>
      <li>块内偏移 = ${tex(`\\log_2 ${s.B} = ${off}`)} 位</li>
      <li>Cache 行数 = ${tex(`\\frac{${fmtBytes(s.C)}}{${s.B}\\text{B}} = ${lines}`)} 行</li>
      ${k===1?`<li>直接映射：1 行 1 组 → 行号 = ${tex(`\\log_2 ${lines} = ${idx}`)} 位</li>`:k===lines?`<li>全相联：只有 1 组，<b>没有组号字段</b></li>`:`<li>组数 = ${tex(`\\frac{${lines}}{${k}} = ${sets}`)} 组 → 组号 = ${tex(`\\log_2 ${sets} = ${idx}`)} 位</li>`}
      <li>Tag = ${tex(`${s.n} - ${idx} - ${off} = ${tag}`)} 位</li>
      <li>比较器：<b>${k} 个</b>（每组有几行就并行比几次），每个 <b>${tag} 位</b>（比的是 Tag）</li></ol></div>`;
    // 地址 → 组号
    if(o.lite){ el.innerHTML = h; return; }
    h += `<hr style="margin:10px 0"><div class="ctl"><label>查一个地址落在哪组：<input type="text" name="addr" value="${esc(s.addr)}" placeholder="如 00010003H / 0x1B0 / 129" style="width:170px"></label><span class="muted">支持 …H、0x…、十进制</span></div>`;
    const a = parseAddr(s.addr);
    if(s.addr && !isNaN(a)){
      const bin = a.toString(2).padStart(s.n,'0').slice(-s.n);
      const tagB = bin.slice(0,tag), idxB = bin.slice(tag, tag+idx), offB = bin.slice(tag+idx);
      const grp = t => t.replace(/(.{4})(?=.)/g,'$1 ');
      const blk = Math.floor(a / s.B);
      h += `<div class="binrow"><span class="f-tag">${grp(tagB)}</span> ${idx?`<span class="f-idx">${idxB}</span> `:''}<span class="f-off">${offB}</span></div>
      <div class="calc"><ul>
        <li>${k===1?'行号':'组号'} = <b>${idx?parseInt(idxB,2):'—'}</b>${idx?`（${idxB}B）`:''}　块内偏移 = <b>${parseInt(offB,2)}</b>　Tag = <b>${parseInt(tagB,2).toString(16).toUpperCase()}H</b></li>
        <li>另一种算法（十进制题常用）：块号 = ${tex(`\\lfloor ${a} / ${s.B} \\rfloor = ${blk}`)}，${idx?`${k===1?'行号':'组号'} = ${tex(`${blk} \\bmod ${sets} = ${blk % sets}`)}`:'全相联无组号'}</li></ul></div>`;
    } else if(s.addr) h += `<p class="badc">地址格式没认出来</p>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{
    if(k==='__preset'){ pi=+v; s = Object.assign({}, ADDR_PRESETS[pi]); }
    else { pi=-1; s[k] = (k==='addr'||k==='k')? (k==='k'&&v!=='full'?+v:v) : +v; }
    const focus = document.activeElement && document.activeElement.name;
    draw();
    if(focus){ const f = el.querySelector(`[name="${focus}"]`); if(f){ f.focus(); const L=f.value.length; try{f.setSelectionRange(L,L);}catch(e){} } }
  });
  keepParams(el);
  draw();
};

/* ================= ② 映射关系：主存块能放进哪几行 ================= */
VIZ.map = function(el, o){
  let k = o.k || 2, sel = o.sel ?? 13;
  const L = 8, M = 32;
  function draw(){
    const S = L / k;
    const W = 740, cw = 50, chh = 30, mx = 310, my = 40, lh = 28, cx = 56, cy = 40;
    const setOf = j => j % S;
    let svg = `<svg viewBox="0 0 ${W} 300" width="100%" style="max-width:${W}px;font-size:12px;font-family:var(--sans)">`;
    svg += `<text x="${cx}" y="22" font-weight="700" fill="currentColor">Cache（8 行）</text><text x="${mx}" y="22" font-weight="700" fill="currentColor">主存（32 块，每格 = 1 块，格内数字 = 块号）</text>`;
    // Cache 行
    for(let r=0;r<L;r++){
      const s = Math.floor(r / k), y = cy + r*lh, on = setOf(sel)===s;
      svg += `<rect x="${cx}" y="${y}" width="150" height="${lh-3}" rx="3" fill="${COL[s%8]}" fill-opacity="${on?0.9:0.22}" stroke="${on?'currentColor':'none'}" stroke-width="1.5"/>`;
      svg += `<text x="${cx+8}" y="${y+17}" fill="currentColor">行 ${r}</text>`;
      if(r % k===0 && k<L) svg += `<text x="${cx-8}" y="${y + (k*lh)/2 + 1}" text-anchor="end" fill="currentColor" font-size="11">组 ${s}</text>`;
      if(r % k===0 && k>1 && k<L) svg += `<path d="M${cx-2} ${y+1} h-4 v${k*lh-6} h4" fill="none" stroke="currentColor" stroke-opacity=".5"/>`;
    }
    if(k===L) svg += `<text x="${cx-8}" y="${cy+L*lh/2}" text-anchor="end" fill="currentColor" font-size="11">1 组</text>`;
    // 主存格
    for(let j=0;j<M;j++){
      const r = Math.floor(j/8), c = j%8, x = mx + c*(cw+4), y = my + r*(chh+18), s = setOf(j), same = s===setOf(sel);
      svg += `<g data-j="${j}" style="cursor:pointer"><rect x="${x}" y="${y}" width="${cw}" height="${chh}" rx="3" fill="${COL[s%8]}" fill-opacity="${j===sel?1:same?0.55:0.15}" stroke="${j===sel?'currentColor':'var(--line2)'}" stroke-width="${j===sel?2:1}"/>
      <text x="${x+cw/2}" y="${y+19}" text-anchor="middle" fill="currentColor" font-weight="${j===sel?700:400}">${j}</text></g>`;
    }
    for(let r=0;r<4;r++) svg += `<text x="${mx-6}" y="${my + r*(chh+18)+19}" text-anchor="end" fill="currentColor" font-size="11" opacity=".6">第${r}区</text>`;
    // 连线：sel → 它所在组的每一行
    // 走行间空隙：块顶 → 上方通道 → 向左出网格 → 弯到目标行
    const s0 = setOf(sel), bx = mx + (sel%8)*(cw+4) + cw/2, by = my + Math.floor(sel/8)*(chh+18), lane = by - 9;
    for(let r=s0*k; r<s0*k+k; r++){
      const ty = cy + r*lh + 12, ex = cx + 152;
      svg += `<path d="M${bx} ${by} V${lane} H${mx-50} C ${mx-90} ${lane}, ${ex+40} ${ty}, ${ex} ${ty}" fill="none" stroke="var(--accent)" stroke-width="1.6" marker-end="url(#ah)"/>`;
    }
    svg += `<defs><marker id="ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L8 4 L0 8z" fill="var(--accent)"/></marker></defs></svg>`;
    const rivals = []; for(let j=s0;j<M;j+=S) rivals.push(j);
    const name = k===1?'直接映射':k===L?'全相联':`${k} 路组相联`;
    el.innerHTML = `<div class="vt">映射关系 <small>点主存里任意一块，看它能进 Cache 哪几行</small></div>
    <div class="ctl">${seg('k', [[1,'直接映射'],[2,'2 路组相联'],[4,'4 路组相联'],[8,'全相联']], k)}<span class="muted">颜色 = 组号；同色的主存块抢同一组</span></div>
    ${svg}
    <div class="calc"><ul>
      <li><b>${name}</b>：${S} 组 × 每组 ${k} 行。块 ${sel} → 组号 = ${tex(`${sel} \\bmod ${S} = ${s0}`)} → 可放入 <b>${k===1?'唯一的行 '+s0:`组 ${s0} 的任意 1 行（行 ${s0*k}～${s0*k+k-1}）`}</b></li>
      <li>和它抢这 ${k} 行的主存块：${rivals.length>12?rivals.slice(0,12).join(', ')+' …':rivals.join(', ')}（共 ${rivals.length} 块）</li>
      <li>查找时要并行比较 <b>${k}</b> 个 Tag → ${k} 个比较器；${k===1?'冲突最多，硬件最简单':k===L?'冲突最少，比较器最多（成本最高）':'折中'}</li></ul></div>`;
  }
  el.addEventListener('click', e=>{
    const g = e.target.closest('[data-j]'); if(g){ sel = +g.dataset.j; draw(); return; }
    const b = e.target.closest('.seg button'); if(b){ k = +b.dataset.v; draw(); }
  });
  draw();
};

/* ================= ③ Cache 行结构与总容量 ================= */
const LINE_PRESETS = [
  {name:'2015-15', tag:18, data:16, lines:1024, v:true, d:true, r:0, ask:'总容量'},
  {name:'2021-16', tag:17, data:32, lines:1024, v:true, d:true, r:0, ask:'每行位数'},
  {name:'2010-44(1)', tag:19, data:64, lines:8, v:true, d:false, r:0, ask:'总容量（不计一致性与替换控制位）'},
  {name:'2020-44(1)', tag:20, data:64, lines:512, v:true, d:false, r:8, ask:'Tag、LRU 位、修改位'},
];
VIZ.line = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, LINE_PRESETS[pi]);
  function draw(){
    const rb = s.r>1 ? log2(s.r) : 0, db = s.data*8;
    const per = (s.v?1:0) + (s.d?1:0) + rb + s.tag + db;
    const segs = [];
    if(s.v) segs.push(['有效位', 1, 'f-v', '恒有']);
    if(s.d) segs.push(['脏位', 1, 'f-d', '回写才有']);
    if(rb) segs.push(['LRU', rb, 'f-lru', `log₂${s.r}`]);
    segs.push(['Tag', s.tag, 'f-tag', '由地址划分得']);
    segs.push([`数据 ${s.data}B`, db, 'f-data', '= 块大小']);
    const tot = per * s.lines;
    let h = `<div class="vt">一行 Cache 里有什么 <small>标记阵列（左） + 数据（右）</small></div>${o.lite?'':presetBar(LINE_PRESETS, pi)}
    ${params(el, o, `<label>Tag <input type="number" name="tag" value="${s.tag}"> 位</label><label>块大小 <input type="number" name="data" value="${s.data}"> B</label><label>行数 <input type="number" name="lines" value="${s.lines}"></label>
    <label><input type="checkbox" name="v" ${s.v?'checked':''}> 有效位</label><label><input type="checkbox" name="d" ${s.d?'checked':''}> 脏位（回写法）</label>
    <label>替换控制位：路数 <input type="number" name="r" value="${s.r}" title="0 = 不计"> <span class="muted">(0=不计)</span></label>`)}
    <div class="bits">${segs.map(([n,w,c,why])=>`<div class="${c}" style="flex:${c==='f-data'?Math.min(Math.max(30,s.tag*2),60):Math.max(w,4)}"><b>${n}</b><span class="w">${w} 位</span><div class="muted" style="font-size:11px">${why}</div></div>`).join('')}</div>
    <div class="calc"><ul>
      <li>每行 = ${tex(segs.map(x=>x[1]).join(' + ') + ` = ${per}`)} 位</li>
      <li>总容量 = ${tex(`${s.lines} \\times ${per} = ${tot}`)} 位 = <b>${fmtBits(tot)}</b>${tot%8===0?`（= ${tot/8} B）`:''}</li>
      ${s.ask?`<li class="muted">该题问的是：${esc(s.ask)}</li>`:''}</ul></div>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{
    if(k==='__preset'){ pi=+v; s=Object.assign({}, LINE_PRESETS[pi]); }
    else { pi=-1; s.ask=''; s[k] = typeof v==='boolean'? v : +v; }
    const f0 = document.activeElement && document.activeElement.name; draw();
    if(f0 && f0!=='v' && f0!=='d'){ const f = el.querySelector(`[name="${f0}"]`); if(f) f.focus(); }
  });
  keepParams(el);
  draw();
};

/* ================= ④ 替换算法状态表 ================= */
VIZ.repl = function(el, o){
  let s = Object.assign({seq:'0 4 8 2 0 6 8 6 4 8', S:2, k:2, alg:'LRU', conv:'mod', step:99}, o);
  function run(){
    const seq = s.seq.split(/[\s,，]+/).filter(Boolean).map(Number).filter(x=>!isNaN(x));
    const S = Math.max(1,+s.S), k = Math.max(1,+s.k);
    const sets = Array.from({length:S}, ()=>Array.from({length:k}, ()=>({b:null, use:-1, load:-1})));
    const cols = [];
    seq.forEach((b, t)=>{
      const g = s.conv==='mod' ? b % S : Math.floor(b / k) % S;
      const set = sets[g];
      let slot = set.findIndex(x=>x.b===b), hit = slot>=0, out = null;
      if(!hit){
        slot = set.findIndex(x=>x.b===null);
        if(slot<0){ // 选牺牲者
          const key = s.alg==='LRU'?'use':'load';
          slot = set.reduce((m,x,i)=>x[key]<set[m][key]?i:m, 0);
          out = set[slot].b;
        }
        set[slot] = {b, use:t, load:t};
      } else set[slot].use = t;
      cols.push({b, g, slot, hit, out, snap: sets.map(st=>st.map(x=>x.b))});
    });
    return {seq, S, k, cols};
  }
  function draw(){
    const R = run(), n = Math.min(s.step, R.cols.length);
    const hits = R.cols.slice(0,n).filter(c=>c.hit).length;
    let t = `<table class="st"><tr><td class="lbl">访问块号</td>${R.cols.map((c,i)=>`<th style="${i<n?'':'opacity:.35'}">${c.b}</th>`).join('')}</tr>
      <tr><td class="lbl">→ 组号</td>${R.cols.map((c,i)=>`<td style="${i<n?'':'opacity:.35'}">${c.g}</td>`).join('')}</tr>`;
    for(let g=0; g<R.S; g++) for(let r=0; r<R.k; r++){
      t += `<tr class="${r===0?'sep':''}"><td class="lbl">组${g} · 行${r}</td>${R.cols.map((c,i)=>{
        if(i>=n) return '<td></td>';
        const v = c.snap[g][r], here = c.g===g && c.slot===r;
        return `<td class="${here?(c.hit?'hit':'miss'):''} ${here&&i===n-1?'cur':''}">${v==null?'':v}</td>`; }).join('')}</tr>`;
    }
    t += `<tr class="sep"><td class="lbl">结果</td>${R.cols.map((c,i)=>i<n?`<td class="${c.hit?'hit':'miss'}">${c.hit?'中':'缺'}</td>`:'<td></td>').join('')}</tr>
      <tr><td class="lbl">换出</td>${R.cols.map((c,i)=>`<td class="muted">${i<n&&c.out!=null?c.out:''}</td>`).join('')}</tr></table>`;
    const cur = R.cols[n-1];
    el.innerHTML = `<div class="vt">替换过程状态表 <small>绿 = 命中，红 = 缺失（填入/替换的位置），每列是访问后的状态</small></div>
    <div class="ctl">${seg('alg', [['LRU','LRU'],['FIFO','FIFO']], s.alg)}
      ${seg('conv', [['mod','组号 = 块号 mod 组数（通用）'],['old','组号 = ⌊块号/路数⌋ mod 组数（2012 原题）']], s.conv)}</div>
    ${params(el, o, `<label>访问序列 <input type="text" name="seq" value="${esc(s.seq)}" style="width:230px"></label>
      <label>组数 <input type="number" name="S" value="${s.S}" min="1"></label><label>每组行数 <input type="number" name="k" value="${s.k}" min="1"></label>
      <button class="iconbtn" data-preset="2012">恢复 2012-17 原题</button>`)}
    <div class="ctl"><button class="iconbtn" data-st="-1">◀ 上一次</button><button class="iconbtn" data-st="1">下一次 ▶</button><button class="iconbtn" data-st="all">全部</button>
      <span>第 ${n}/${R.cols.length} 次访问 · 命中 <b class="okc">${hits}</b> 次</span></div>
    <div class="tscroll">${t}</div>
    ${cur?`<p class="calc">第 ${n} 次：访问块 ${cur.b} → 组 ${cur.g} → ${cur.hit?'<b class="okc">命中</b>，更新它的最近使用时间':cur.out!=null?`<b class="badc">缺失</b>，组满，按 ${s.alg} 换出块 <b>${cur.out}</b>（${s.alg==='LRU'?'最久没被访问':'最早调入'}）`:'<b class="badc">缺失</b>，组里有空行，直接装入'}</p>`:''}`;
  }
  el.addEventListener('click', e=>{
    const b = e.target.closest('[data-st]');
    if(b){ const v=b.dataset.st, L = run().cols.length; s.step = v==='all'?L:Math.max(1, Math.min(L, Math.min(s.step, L) + (+v))); draw(); return; }
    if(e.target.closest('[data-preset]')){ s = {seq:'0 4 8 2 0 6 8 6 4 8', S:2, k:2, alg:'LRU', conv:'mod', step:99}; draw(); return; }
    const sg = e.target.closest('.seg button'); if(sg){ s[sg.parentNode.dataset.seg] = sg.dataset.v; draw(); }
  });
  el.addEventListener('change', e=>{ if(e.target.name){ s[e.target.name] = e.target.value; s.step = 99; draw(); } });
  keepParams(el);
  draw();
};

/* ================= ⑤ 数组遍历 × Cache 命中 ================= */
const ARR_PRESETS = [
  {name:'2010-44 程序A（按行）', R:256, C:256, es:4, base:'320', B:64, lines:8, k:1, order:'row', rw:1},
  {name:'2010-44 程序B（按列）', R:256, C:256, es:4, base:'320', B:64, lines:8, k:1, order:'col', rw:1},
  {name:'2023-43 按行', R:24, C:64, es:4, base:'00422000H', B:32, lines:256, k:4, order:'row', rw:1},
  {name:'2023-43 按列', R:24, C:64, es:4, base:'00422000H', B:32, lines:256, k:4, order:'col', rw:1},
  {name:'2020-44 s[k]=2*s[k]', R:1, C:1024, es:4, base:'008000C0H', B:64, lines:512, k:8, order:'row', rw:2},
  {name:'2025-43 d[i]=d[i]/x', R:1, C:2048, es:4, base:'01800020H', B:64, lines:512, k:8, order:'row', rw:2},
];
VIZ.arr = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, ARR_PRESETS[pi]), t = 0, timer = null;
  let sim = null;
  function simulate(){
    const base = parseAddr(s.base), S = s.lines / s.k;
    const sets = Array.from({length:S}, ()=>[]); // LRU：数组尾 = 最近使用
    const acc = []; let miss = 0;
    const R = +s.R, C = +s.C;
    const visit = (i,j)=>{
      const addr = base + (i*C + j)*s.es, b = Math.floor(addr / s.B), g = b % S, set = sets[g];
      for(let r=0;r<s.rw;r++){
        const p = set.indexOf(b); let hit = p>=0, out = null;
        if(hit) set.splice(p,1); else { miss++; if(set.length>=s.k) out = set.shift(); }
        set.push(b);
        acc.push({i,j,b,g,hit,out,rw:r, addr});
      }
    };
    if(s.order==='row'){ for(let i=0;i<R;i++) for(let j=0;j<C;j++) visit(i,j); }
    else { for(let j=0;j<C;j++) for(let i=0;i<R;i++) visit(i,j); }
    const firstB = Math.floor(base/s.B), lastB = Math.floor((base + R*C*s.es - 1)/s.B);
    return {acc, miss, base, S, blocks: lastB-firstB+1, firstB, off: base % s.B};
  }
  function draw(){
    sim = sim || simulate();
    const {acc, miss, base, S, blocks, firstB, off} = sim, N = acc.length;
    t = Math.max(0, Math.min(t, N));
    const R = +s.R, C = +s.C, oneD = R===1;
    const VR = oneD ? Math.min(12, Math.ceil(C/32)) : Math.min(R, 12), VC = oneD ? Math.min(C,32) : Math.min(C, 32);
    const status = new Map();
    // 元素任一次访问缺失则标 ×
    for(let x=0;x<t;x++){ const a=acc[x], key=a.i+','+a.j; status.set(key, (status.get(key)==='miss' || !a.hit) ? 'miss' : 'hit'); }
    const cur = t>0 ? acc[t-1] : null;
    let grid = `<div class="agrid-wrap"><div class="agrid" style="grid-template-columns:repeat(${VC},var(--cell,15px))">`;
    for(let r=0;r<VR;r++) for(let c=0;c<VC;c++){
      const i = oneD?0:r, j = oneD? r*32+c : c;
      if(j>=C){ grid += '<div style="background:transparent"></div>'; continue; }
      const addr = base + (i*C+j)*s.es, b = Math.floor(addr/s.B);
      const st = status.get(i+','+j);
      const now = cur && cur.i===i && cur.j===j;
      grid += `<div class="${now?'now':''}" title="${oneD?`d[${j}]`:`a[${i}][${j}]`} 块${b} 组${b%S}" style="background:${COL[(b-firstB)%8]};opacity:${st?1:.35}">${st==='miss'?'×':st==='hit'?'':''}</div>`;
    }
    grid += '</div></div>';
    const rowB = C*s.es, rowBlocks = rowB / s.B;
    const per = s.B / s.es;
    // 自动给出的“为什么”
    const why = [];
    why.push(`每块装 ${tex(`\\frac{${s.B}}{${s.es}} = ${per}`)} 个元素；数组共 ${R*C} 个元素，起点在块内偏移 ${off} B → 共占 <b>${blocks}</b> 块${off?'（不对齐，多跨 1 块）':''}`);
    if(s.order==='row') why.push(`按存放顺序访问：每块只有第一次碰到时缺失 → 缺失 = 块数 = ${blocks}`);
    else {
      why.push(`按列访问：相邻两次访问 a[i][j]、a[i+1][j] 相差一行 = ${rowB} B = ${rowBlocks} 块 → 组号相差 ${rowBlocks % S}${rowBlocks % S===0?'（<b>同一组</b>）':''}`);
      // 计算一列的 R 个元素落到的组的最大拥挤度
      const cnt = {}; for(let i=0;i<R;i++){ const b=Math.floor((base+i*rowB)/s.B); const g=b%S; (cnt[g]=cnt[g]||new Set()).add(b); }
      const mx = Math.max(...Object.values(cnt).map(x=>x.size));
      why.push(`一列 ${R} 个元素分属 ${R} 个不同块，挤到同一组里的最多 ${mx} 块，每组只有 ${s.k} 行 → ${mx>s.k?'<b class="badc">装不下，回到下一列前已被换出</b>':'<b class="okc">装得下，下一列还能命中</b>'}`);
    }
    if(s.rw===2) why.push('每个元素先读后写 = 2 次访问；写的那次一定命中（块刚读进来）');
    el.innerHTML = `<div class="vt">数组访问 × Cache <small>格子颜色 = 所在主存块（相邻块不同色）；× = 该元素的访问发生缺失</small></div>
    ${o.lite?'':presetBar(ARR_PRESETS, pi)}
    ${params(el, o, `<label>行 <input type="number" name="R" value="${s.R}"></label><label>列 <input type="number" name="C" value="${s.C}"></label>
     <label>元素 <input type="number" name="es" value="${s.es}"> B</label><label>首地址 <input type="text" name="base" value="${esc(s.base)}" style="width:100px"></label>
     <label>块 <input type="number" name="B" value="${s.B}"> B</label><label>Cache <input type="number" name="lines" value="${s.lines}"> 行</label><label>每组 <input type="number" name="k" value="${s.k}"> 行</label>
     ${seg('order', [['row','按行遍历'],['col','按列遍历']], s.order)} ${seg('rw', [[1,'只读'],[2,'读+写']], s.rw)}`)}
    <div class="ctl"><button class="iconbtn" data-t="-1">◀</button><button class="iconbtn" data-t="1">▶ 一次</button><button class="iconbtn" data-t="${s.rw*(oneD?32:(s.order==='row'?C:R))}">▶ 一${s.order==='row'?'行':'列'}</button><button class="iconbtn" data-play>${timer?'暂停':'自动播放'}</button><button class="iconbtn" data-t="all">跳到结束</button><button class="iconbtn" data-t="reset">重来</button>
     <span>访问 ${t}/${N}</span></div>
    ${cur?`<p class="calc" style="margin:2px 0">当前：${oneD?`d[${cur.j}]`:`a[${cur.i}][${cur.j}]`}${s.rw===2?(cur.rw?'（写）':'（读）'):''} 地址 ${hex(cur.addr, 8)}H → 块 ${cur.b} → 组 ${cur.g} → ${cur.hit?'<b class="okc">命中</b>':`<b class="badc">缺失</b>${cur.out!=null?`，换出块 ${cur.out}`:''}`}</p>`:'<p class="calc muted" style="margin:2px 0">点 ▶ 逐次观察；先看前几次的规律。</p>'}
    <div class="tscroll">${grid}</div>
    <div class="muted" style="font-size:12px">${oneD?`显示前 ${VR*VC} 个元素（每行 32 个）`:`显示左上 ${VR}×${VC} 个元素`}，统计按整个数组计算。</div>
    <div class="calc"><p class="big">全程：访问 ${N} 次，缺失 ${miss} 次，命中率 ${tex(`\\frac{${N-miss}}{${N}}`)} = ${((N-miss)/N*100).toFixed(2)}%</p><ul>${why.map(w=>`<li>${w}</li>`).join('')}</ul></div>`;
  }
  function stop(){ if(timer){ clearInterval(timer); timer=null; } }
  el.addEventListener('click', e=>{
    const b = e.target.closest('[data-t]');
    if(b){ const v=b.dataset.t; stop(); t = v==='all'?Infinity:v==='reset'?0:t+(+v); draw(); return; }
    if(e.target.closest('[data-play]')){ if(timer) stop(); else timer = setInterval(()=>{ if(!el.isConnected||t>=sim.acc.length){ stop(); } t++; draw(); }, 120); draw(); return; }
    const p = e.target.closest('[data-preset]'); if(p){ stop(); pi=+p.dataset.preset; s=Object.assign({}, ARR_PRESETS[pi]); sim=null; t=0; draw(); return; }
    const sg = e.target.closest('.seg button'); if(sg){ stop(); const k=sg.parentNode.dataset.seg; s[k] = k==='rw'?+sg.dataset.v:sg.dataset.v; pi=-1; sim=null; t=0; draw(); }
  });
  el.addEventListener('change', e=>{ if(e.target.name){ stop(); const k=e.target.name; s[k] = k==='base'?e.target.value:+e.target.value; pi=-1; sim=null; t=0; draw(); } });
  keepParams(el);
  draw();
};

/* ================= ⑥ 平均访问时间：两种访问方式的时间条 ================= */
VIZ.amat = function(el, o){
  let s = Object.assign({h:0.95, tc:1, tm:10, mode:'serial'}, o);
  function draw(){
    const h = +s.h, tc = +s.tc, tm = +s.tm;
    const missT = s.mode==='serial' ? tc + tm : tm;
    const Ta = h*tc + (1-h)*missT;
    const mx = Math.max(missT, 1), W = 460;
    const bar = (lab, segs) => `<div style="display:flex;align-items:center;gap:8px;margin:4px 0;font-size:12.5px"><span style="width:82px;flex:none;color:var(--ink2)">${lab}</span><div style="display:flex;height:22px;flex:1;min-width:0;max-width:${W}px">${segs.map(([v,c,t])=>`<div style="width:${v/mx*100}%;background:${c};color:#fff;font-size:11.5px;line-height:22px;text-align:center;overflow:hidden;white-space:nowrap;border-radius:2px">${t}</div>`).join('')}</div></div>`;
    el.innerHTML = `<div class="vt">一次访存要多久 <small>条长 = 时间</small></div>
    <div class="ctl">${seg('mode', [['serial','先查 Cache，缺失再访主存'],['para','同时访问 Cache 和主存']], s.mode)}</div>
    <div class="ctl"><label>命中率 h <input type="range" name="h" min="0.5" max="1" step="0.01" value="${h}"> <b>${(h*100).toFixed(0)}%</b></label>
      <label>${tex('t_c')} <input type="number" name="tc" value="${tc}"></label><label>${tex('t_m')} <input type="number" name="tm" value="${tm}"></label></div>
    ${bar('命中一次', [[tc,'var(--c2)', 't_c']])}
    ${bar('缺失一次', s.mode==='serial'?[[tc,'var(--c2)','t_c'],[tm,'var(--c3)','t_m']]:[[tm,'var(--c3)','t_m']])}
    ${bar('平均', [[Ta,'var(--c0)', Ta.toFixed(2)]])}
    <div class="calc">${tex(`T_a = h \\cdot t_c + (1-h)\\cdot ${s.mode==='serial'?'(t_c + t_m)':'t_m'} = ${h}\\times ${tc} + ${(1-h).toFixed(2)}\\times ${missT} = ${Ta.toFixed(3)}`)}
    <span class="muted">　效率 ${tex(`e = t_c / T_a`)} = ${(tc/Ta*100).toFixed(1)}%</span></div>`;
  }
  el.addEventListener('click', e=>{ const sg=e.target.closest('.seg button'); if(sg){ s.mode=sg.dataset.v; draw(); } });
  el.addEventListener('input', e=>{ if(e.target.name){ s[e.target.name]=+e.target.value; const n=e.target.name; draw(); const f=el.querySelector(`[name=${n}]`); if(f) f.focus(); } });
  draw();
};
})();
