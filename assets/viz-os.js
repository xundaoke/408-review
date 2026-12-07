/* 操作系统的图解。每个图只画该知识点考场上真正要算/要看的东西。 */
'use strict';

/* ================= 第1章 · 系统调用 / 中断 / 异常：谁在做、在什么态 ================= */
(function(){
const {esc, seg, params} = U;
const {presetBar, wire} = window.__vizco;

const WHO = {u:['用户程序','var(--c1)'], h:['硬件','var(--c4)'], k:['操作系统','var(--c3)']};
const TRAP = {
  sys:{name:'系统调用 read()', rows:[
    ['u','用户','传递系统调用参数（放进寄存器 / 栈）'],
    ['u','用户','执行**陷入指令**（trap / int n）——这条指令本身在**用户态**执行'],
    ['h','→内核','**中断隐指令**：保存断点（PC）和 PSW → CPU 改为**内核态** → 按中断号查**中断向量表**取入口送 PC'],
    ['k','内核','保存现场（**通用寄存器**）、保存屏蔽字'],
    ['k','内核','执行系统调用**服务程序**（可能阻塞本进程、调度别的进程）'],
    ['k','内核','恢复现场'],
    ['k','→用户','执行**中断返回指令**（特权指令）：恢复 PC、PSW → 回到**用户态**，接着执行 trap 的下一条'],
  ]},
  irq:{name:'外部中断（时钟 / I/O 完成）', rows:[
    ['u','用户','用户程序正在执行；**一条指令执行完**后，硬件检查有无中断请求'],
    ['h','→内核','**中断隐指令**：关中断、保存断点（PC）和 PSW、改为内核态、查中断向量表'],
    ['k','内核','保存现场（通用寄存器）、屏蔽字；需要时开中断（允许嵌套）'],
    ['k','内核','执行中断服务（如时钟中断：时间片到 → 可能**进程调度**、进程切换）'],
    ['k','→用户','恢复现场，中断返回，回到被打断程序的**下一条指令**（或换成另一个进程）'],
  ]},
  pf:{name:'缺页异常', rows:[
    ['u','用户','执行 MOV R0, addr，访存时 MMU 发现页表项**有效位 = 0**'],
    ['h','→内核','**指令执行中**就产生异常：保存断点（= **这条指令本身**的地址）和 PSW，改为内核态'],
    ['k','内核','缺页处理程序：找空闲页框（没有就**置换**，脏页要写回）'],
    ['k','内核','启动磁盘读页面 → 本进程**阻塞**，调度别的进程'],
    ['k','内核','I/O 完成中断 → 修改页表（有效位 = 1、页框号）→ 进程变**就绪**'],
    ['k','→用户','异常返回：**重新执行**这条 MOV 指令'],
  ]},
};
const TR_PRESETS = [{name:'系统调用', k:'sys'},{name:'外部中断', k:'irq'},{name:'缺页异常', k:'pf'}];
VIZ.trap = function(el, o){
  let pi = o.preset ?? 0;
  function draw(){
    const sc = TRAP[TR_PRESETS[pi].k];
    const md = s => s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');
    el.innerHTML = `<div class="vt">${esc(sc.name)}：谁在做、CPU 处于什么态 <small>左列 = 执行者</small></div>
      ${o.lite?'':presetBar(TR_PRESETS, pi)}
      <div class="tscroll"><table class="t"><tr><th>#</th><th>谁做</th><th>CPU 态</th><th>做什么</th></tr>
      ${sc.rows.map((r,i)=>`<tr><td>${i+1}</td><td><span class="tag" style="background:${WHO[r[0]][1]};color:#fff;border-color:transparent">${WHO[r[0]][0]}</span></td>
        <td style="white-space:nowrap">${r[1].includes('→')?`<b>${r[1]}</b>`:r[1]+'态'}</td><td>${md(r[2])}</td></tr>`).join('')}
      </table></div>
      <div class="calc">考点口诀：<b>断点、PSW、切内核态 = 硬件</b>；<b>通用寄存器、服务程序、中断向量表初始化 = 操作系统</b>；陷入指令在用户态执行，中断返回指令在内核态执行。</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; draw(); } });
  draw();
};
})();

/* ================= 第2章 · 调度甘特图、银行家算法、竞争条件 ================= */
(function(){
const {esc, seg, params, tex} = U;
const {presetBar, wire, fmt} = window.__vizco;
const pal = i => U.palette[i % 8];

/* ---------- 调度：按 1 个时间单位推进的模拟器 ---------- */
const ALG = [['fcfs','先来先服务'],['sjf','短作业优先'],['srtf','最短剩余(抢占)'],['hrrn','高响应比'],['prio','优先级'],['rr','时间片轮转'],['fb2','两级反馈队列'],['prr','优先级+时间片']];
const SC_PRESETS = [
  {name:'2018-24 非抢占优先级 + 切换 1μs', alg:'prio', pre:0, big:1, q:10, sw:1, tick:10, start:0, procs:'P1 -30 12 10\nP2 -15 24 30\nP3 -18 36 20'},
  {name:'2022-25 抢占式优先级', alg:'prio', pre:1, big:0, q:10, sw:0, tick:10, start:0, procs:'P0 0 100 15\nP1 10 60 20\nP2 10 20 10\nP3 15 10 6'},
  {name:'2019-27 两级反馈队列', alg:'fb2', pre:1, big:0, q:10, sw:0, tick:10, start:0, procs:'P1 0 30\nP2 0 20'},
  {name:'2024-30 时间片轮转', alg:'rr', pre:0, big:0, q:5, sw:0, tick:10, start:0, procs:'A 0 25\nB 0 25\nC 0 25\nD 0 25\nE 0 25\nF 0 25\nG 0 25\nH 0 25\nI 0 25\nP 0 25'},
  {name:'2026-45 优先级 + 时间片 50', alg:'prr', pre:1, big:1, q:50, sw:0, tick:10, start:10, procs:'P1 10 95 3\nP2 10 20 4\nP3 12 40 2\nP4 14 60 5'},
  {name:'2017-23 t=2 开始调度', alg:'sjf', pre:0, big:0, q:10, sw:0, tick:10, start:2, procs:'J1 0 3\nJ2 1 3\nJ3 1 2\nJ4 3 1'},
  {name:'例：高响应比', alg:'hrrn', pre:0, big:0, q:2, sw:0, tick:10, start:0, procs:'A 0 3\nB 2 6\nC 4 4\nD 6 5\nE 8 2'},
];
function simSched(s){
  const P = s.procs.split('\n').map(l=>l.trim()).filter(Boolean).map((l,i)=>{ const w=l.split(/[\s,，]+/); return {i, n:w[0], a:+w[1]||0, b:Math.max(1,+w[2]||1), p:+(w[3]??0)}; });
  P.forEach(p=>{ p.rem=p.b; p.prio=p.p; p.lvl=0; p.in=0; p.first=null; p.fin=null; });
  const alg=s.alg, q=Math.max(1,+s.q||1), sw=Math.max(0,+s.sw||0), tick=Math.max(1,+s.tick||1), big=+s.big, pre=+s.pre;
  const start = isFinite(+s.start) ? +s.start : 0;
  const pk = p => big ? -p.prio : p.prio;
  const key = (p,t) => alg==='fcfs'||alg==='rr' ? [p.seq] : alg==='sjf' ? [p.b,p.seq] : alg==='srtf' ? [p.rem,p.seq]
    : alg==='hrrn' ? [-(t-p.a+p.b)/p.b, p.seq] : alg==='fb2' ? (p.lvl ? [1,p.rem,p.seq] : [0,p.seq]) : [pk(p), p.seq];
  const cmp = t => (x,y)=>{ const a=key(x,t), b=key(y,t); for(let k=0;k<a.length;k++) if(a[k]!==b[k]) return a[k]-b[k]; return 0; };
  const better = (x,y) => alg==='srtf' ? x.rem<y.rem : alg==='fb2' ? x.lvl<y.lvl : (alg==='prio'||alg==='prr') ? pk(x)<pk(y) : false;
  const preemptive = alg==='srtf' || alg==='fb2' || ((alg==='prio'||alg==='prr') && pre);
  let seq=0, ready=[], run=null, used=0, t=start, done=0, disp=0, guard=0;
  const units=[], log=[];
  const addArr = ()=>P.filter(p=>!p.in && p.a<=t).sort((x,y)=>x.a-y.a||x.i-y.i).forEach(p=>{ p.in=1; p.seq=seq++; ready.push(p); });
  while(done<P.length && guard++<20000){
    addArr();
    if(run){
      if(run.rem===0){ run.fin=t; done++; log.push([t, run.n+' 完成']); run=null; }
      else if((alg==='rr'||alg==='prr'||(alg==='fb2'&&run.lvl===0)) && used>=q){
        if(alg==='prr') run.prio += big ? -1 : 1;
        if(alg==='fb2') run.lvl=1;
        run.seq=seq++; ready.push(run); log.push([t, run.n+' 时间片用完'+(alg==='prr'?'，优先级变为 '+run.prio:'')+'，回到就绪队列']); run=null;
      } else if(preemptive && (alg!=='prr' || (t-start)%tick===0) && ready.some(p=>better(p,run))){
        log.push([t, run.n+' 被抢占']); run.seq=seq++; ready.push(run); run=null;
      }
    }
    if(done===P.length) break;
    if(!run && ready.length){
      ready.sort(cmp(t)); run=ready.shift(); used=0; disp++;
      if(run.first===null) run.first=t;
      log.push([t, '调度 '+run.n]);
      for(let k=0;k<sw;k++){ units.push('·'); t++; }
      addArr();
    }
    if(run){ units.push(run.n); run.rem--; used++; } else units.push('');
    t++;
  }
  const segs=[]; units.forEach((n,k)=>{ const tt=start+k; const L=segs[segs.length-1]; if(L && L.n===n) L.e=tt+1; else segs.push({n, s:tt, e:tt+1}); });
  const end = Math.max(...P.map(p=>p.fin??0));
  return {P, segs, disp, log, end, start, tick};
}
VIZ.sched = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, SC_PRESETS[pi]);
  function draw(){
    const R = simSched(s), {P, segs} = R;
    const idx = {}; P.forEach(p=>idx[p.n]=p.i);
    const span = Math.max(1, R.end - R.start);
    const usePrio = ['prio','prr'].includes(s.alg);
    const marks = [...new Set(segs.flatMap(g=>[g.s,g.e]))];
    const bar = `<div style="display:flex;height:30px;border:1px solid var(--line2);border-radius:4px;overflow:hidden;margin-top:8px">${segs.map(g=>`<div title="${esc(g.n||'空闲')} ${g.s}–${g.e}" style="flex:${g.e-g.s};background:${g.n===''?'var(--hover)':g.n==='·'?'var(--ink3)':pal(idx[g.n])};color:#fff;font-size:11px;display:flex;align-items:center;justify-content:center;overflow:hidden;border-right:1px solid var(--panel)">${g.n==='·'?'':esc(g.n)}</div>`).join('')}</div>
      <div style="position:relative;height:16px;font-size:10.5px;color:var(--ink3);margin:0 8px">${marks.map(x=>`<span style="position:absolute;left:${(x-R.start)/span*100}%;transform:translateX(-50%)">${x}</span>`).join('')}</div>`;
    const rows = P.map(p=>{ const T=p.fin-p.a; return {p, T, W:T-p.b, Wr:T/p.b}; });
    const avg = k => fmt(rows.reduce((a,r)=>a+r[k],0)/rows.length);
    el.innerHTML = `<div class="vt">调度甘特图 <small>周转 = 完成 − 到达；等待 = 周转 − 运行</small></div>
      ${o.lite?'':presetBar(SC_PRESETS, pi)}
      ${params(el, o, `<label style="flex-basis:100%">算法 ${seg('alg', ALG, s.alg)}</label>
        ${usePrio?`<label>${seg('pre',[['0','非抢占'],['1','抢占']],s.pre)}</label><label>${seg('big',[['0','数值小优先'],['1','数值大优先']],s.big)}</label>`:''}
        ${['rr','fb2','prr'].includes(s.alg)?`<label>时间片 <input type="number" name="q" value="${s.q}" style="width:50px"></label>`:''}
        ${s.alg==='prr'?`<label>时钟中断间隔 <input type="number" name="tick" value="${s.tick}" style="width:50px"></label>`:''}
        <label>调度开始时刻 <input type="number" name="start" value="${s.start}" style="width:50px"></label>
        <label>每次调度+切换开销 <input type="number" name="sw" value="${s.sw}" style="width:50px"></label>
        <label style="flex-basis:100%">进程（每行：名字 到达时刻 运行时间${usePrio?' 优先级':''}）<textarea name="procs" rows="${Math.min(10,P.length+1)}" style="width:100%;font-family:var(--mono)">${esc(s.procs)}</textarea></label>`)}
      ${bar}
      <div class="tscroll"><table class="t" style="text-align:center"><tr><th>进程</th><th>到达</th><th>运行</th>${usePrio?'<th>优先级</th>':''}<th>首次调度</th><th>完成</th><th>周转</th><th>带权周转</th><th>等待</th></tr>
      ${rows.map(r=>`<tr><td style="color:${pal(r.p.i)}"><b>${esc(r.p.n)}</b></td><td>${r.p.a}</td><td>${r.p.b}</td>${usePrio?`<td>${r.p.p}</td>`:''}<td>${r.p.first}</td><td>${r.p.fin}</td><td>${r.T}</td><td>${fmt(r.Wr,3)}</td><td>${r.W}</td></tr>`).join('')}
      <tr><td colspan="${usePrio?6:5}">平均</td><td><b>${avg('T')}</b></td><td>${avg('Wr')}</td><td><b>${avg('W')}</b></td></tr></table></div>
      <div class="calc">调度次数 <b>${R.disp}</b>${s.alg==='prr'?`；时钟中断（从 ${R.start} 起每 ${R.tick}）共 <b>${Math.floor((R.end-1-R.start)/R.tick)+1}</b> 次`:''}${+s.sw?'；深灰 = 调度 + 切换开销':''}
      <details><summary>逐个时刻发生了什么</summary><ol>${R.log.map(([t,m])=>`<li>t = ${t}：${esc(m)}</li>`).join('')}</ol></details></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, SC_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 银行家算法：安全性检查 ---------- */
const BK_PRESETS = [
  {name:'2020-27', mode:'max', av:'total', vec:'6 6', procs:'P1 | 2 3 | 4 4\nP2 | 2 1 | 3 1\nP3 | 1 2 | 3 4', chk:'P2 P1 P3'},
  {name:'2011-27', mode:'need', av:'avail', vec:'0 2 1', procs:'P1 | 2 0 0 | 0 0 1\nP2 | 1 2 0 | 1 3 2\nP3 | 0 1 1 | 1 3 1\nP4 | 0 0 1 | 2 0 0', chk:'P1 P4 P3 P2'},
  {name:'2012-27', mode:'max', av:'total', vec:'18 6 22', procs:'P0 | 3 2 3 | 5 5 10\nP1 | 4 0 3 | 5 3 6\nP2 | 4 0 5 | 4 0 11\nP3 | 2 0 4 | 4 2 5\nP4 | 3 1 4 | 4 2 4', chk:'P3 P4 P2 P1 P0'},
  {name:'2018-26', mode:'max', av:'total', vec:'4', procs:'P1 | 2 | 4\nP2 | 1 | 3\nP3 | 0 | 1', chk:''},
  {name:'2022-26', mode:'need', av:'avail', vec:'1 3 2', procs:'P0 | 2 0 1 | 0 2 1\nP1 | 0 2 0 | 1 2 3\nP2 | 1 0 1 | 0 1 3', chk:''},
];
VIZ.banker = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, BK_PRESETS[pi]);
  function draw(){
    const nums = x => (x||'').trim().split(/[\s,，]+/).filter(Boolean).map(Number);
    const P = s.procs.split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(r=>r.length>=3&&r[0]).map(r=>({n:r[0], al:nums(r[1]), x:nums(r[2])}));
    const m = Math.max(1, ...P.map(p=>p.al.length));
    const V = nums(s.vec);
    P.forEach(p=>{ p.need = s.mode==='max' ? p.x.map((v,k)=>v-(p.al[k]||0)) : p.x; });
    const sumAl = [...Array(m).keys()].map(k=>P.reduce((a,p)=>a+(p.al[k]||0),0));
    const avail = s.av==='total' ? V.map((v,k)=>v-(sumAl[k]||0)) : V;
    const le = (a,b) => a.every((v,k)=>v<=(b[k]??0));
    const add = (a,b) => a.map((v,k)=>v+(b[k]||0));
    const vs = a => '(' + a.join(', ') + ')';
    let work = avail.slice(), fin = P.map(()=>false), steps=[], order=[];
    for(;;){ const i = P.findIndex((p,j)=>!fin[j] && le(p.need, work)); if(i<0) break;
      steps.push(`Work ${vs(work)} ≥ Need<sub>${esc(P[i].n)}</sub> ${vs(P[i].need)} → ${esc(P[i].n)} 做完，归还 ${vs(P[i].al)}，Work = <b>${vs(add(work,P[i].al))}</b>`);
      work = add(work, P[i].al); fin[i]=true; order.push(P[i].n); }
    const safe = fin.every(Boolean);
    const all=[]; (function dfs(w, used, sq){ if(all.length>200) return; if(sq.length===P.length){ all.push(sq.join('→')); return; }
      P.forEach((p,j)=>{ if(!used[j] && le(p.need,w)){ used[j]=1; dfs(add(w,p.al), used, [...sq,p.n]); used[j]=0; } }); })(avail.slice(), [], []);
    let chk='';
    if(s.chk && s.chk.trim()){ const names = s.chk.split(/[\s,，→>]+/).filter(Boolean); let w=avail.slice(), out=[], ok=true;
      for(const nm of names){ const p=P.find(q=>q.n===nm); if(!p){ out.push(`没有 ${esc(nm)}`); ok=false; break; }
        if(!le(p.need,w)){ out.push(`<span class="badc">${esc(nm)}：Need ${vs(p.need)} &gt; Work ${vs(w)}，卡住</span>`); ok=false; break; }
        w=add(w,p.al); out.push(`${esc(nm)} ✓ ${vs(w)}`); }
      chk = `<li>检查序列 ${esc(s.chk)}：${out.join('；')} ${ok?'<span class="okc">→ 安全</span>':''}</li>`; }
    el.innerHTML = `<div class="vt">银行家算法 · 安全性检查 <small>Need = Max − Allocation；能满足谁就让谁做完、归还它占的资源</small></div>
      ${o.lite?'':presetBar(BK_PRESETS, pi)}
      ${params(el, o, `<label>第三列是 ${seg('mode',[['need','尚需 Need'],['max','最大需求 Max']],s.mode)}</label>
        <label>${seg('av',[['avail','可用 Available'],['total','资源总数']],s.av)} <input name="vec" value="${esc(s.vec)}" style="width:90px"></label>
        <label style="flex-basis:100%">进程（每行：名字 | 已分配 | ${s.mode==='max'?'最大需求':'尚需'}）<textarea name="procs" rows="${P.length+1}" style="width:100%;font-family:var(--mono)">${esc(s.procs)}</textarea></label>
        <label>检查某个序列 <input name="chk" value="${esc(s.chk)}" style="width:150px"></label>`)}
      <div class="tscroll"><table class="t" style="text-align:center"><tr><th>进程</th><th>Allocation</th>${s.mode==='max'?'<th>Max</th>':''}<th>Need</th></tr>
        ${P.map(p=>`<tr><td><b>${esc(p.n)}</b></td><td>${p.al.join(' ')}</td>${s.mode==='max'?`<td>${p.x.join(' ')}</td>`:''}<td><b>${p.need.join(' ')}</b></td></tr>`).join('')}
        <tr><td>Available</td><td colspan="${s.mode==='max'?3:2}">${s.av==='total'?`${vs(V)} − ${vs(sumAl)} = `:''}<b>${vs(avail)}</b></td></tr></table></div>
      <div class="calc"><ol>${steps.map(x=>`<li>${x}</li>`).join('')}
        ${safe?`<li class="okc">全部做完 → 安全，一个安全序列：<b>${order.map(esc).join(' → ')}</b></li>`:`<li class="badc">剩下 ${P.filter((p,j)=>!fin[j]).map(p=>esc(p.n)).join('、')} 的 Need 都超过 Work ${vs(work)} → <b>不安全</b>，不存在安全序列</li>`}
        ${chk}
        <li>全部安全序列共 <b>${all.length}</b> 个${all.length&&all.length<=12?'：'+all.map(esc).join('；'):''}</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, BK_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 竞争条件：两段 读 / 运算 / 写回 的所有交错 ---------- */
const RC_PRESETS = [
  {name:'2011-32 加 1 与减 1', x:1, d1:1, d2:-1},
  {name:'2018-25 两个线程各加 1', x:0, d1:1, d2:1},
];
VIZ.race = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, RC_PRESETS[pi]);
  function draw(){
    const x0=+s.x||0, d=[+s.d1||0, +s.d2||0];
    const res = {};
    (function gen(a, b, sq){
      if(a===3 && b===3){
        let x=x0, R=[0,0], pc=[0,0];
        for(const c of sq){ const k=c==='A'?0:1; const st=pc[k]++; if(st===0) R[k]=x; else if(st===1) R[k]+=d[k]; else x=R[k]; }
        (res[x] = res[x] || []).push(sq); return;
      }
      if(a<3) gen(a+1, b, sq+'A'); if(b<3) gen(a, b+1, sq+'B');
    })(0, 0, '');
    const lab = q => { const c=[0,0]; return [...q].map(ch=>{ const k=ch==='A'?0:1; return `<span style="color:${k?'var(--c3)':'var(--c1)'}">${ch}${++c[k]}</span>`; }).join(' '); };
    const vals = Object.keys(res).map(Number).sort((a,b)=>a-b);
    const op = v => v>=0 ? '+'+v : String(v);
    el.innerHTML = `<div class="vt">两个线程交错执行 <small>A1/B1 = 读 x 到寄存器；A2/B2 = 寄存器 ${op(d[0])} / ${op(d[1])}；A3/B3 = 写回 x</small></div>
      ${o.lite?'':presetBar(RC_PRESETS, pi)}
      ${params(el, o, `<label>x 初值 <input type="number" name="x" value="${s.x}" style="width:50px"></label>
        <label>线程 A 加 <input type="number" name="d1" value="${s.d1}" style="width:50px"></label>
        <label>线程 B 加 <input type="number" name="d2" value="${s.d2}" style="width:50px"></label>`)}
      <div class="tscroll"><table class="t"><tr><th>最终 x</th><th>序列数</th><th>例子</th></tr>
      ${vals.map(v=>`<tr><td style="text-align:center"><b>${v}</b></td><td style="text-align:center">${res[v].length}</td><td style="font-family:var(--mono)">${res[v].slice(0,3).map(lab).join('<br>')}${res[v].length>3?'<br>…':''}</td></tr>`).join('')}</table></div>
      <div class="calc">共 ${tex('C_6^3 = 20')} 种交错。只有一个线程整段做完另一个才开始（AAABBB、BBBAAA）才得到正确结果 <b>${x0+d[0]+d[1]}</b>；其余交错都会丢掉某一次修改。</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, RC_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};
})();

/* ================= 第3章 · 页面置换、地址拆分 ================= */
(function(){
const {esc, seg, params, tex} = U;
const {presetBar, wire} = window.__vizco;

/* ---------- 页面置换：FIFO / LRU / OPT / CLOCK ---------- */
const RP_PRESETS = [
  {name:'2019-29 LRU 4 页框', alg:'lru', n:4, seq:'0 1 2 7 0 5 3 5 0 2 7 6', init:'', lab:''},
  {name:'2025-26 LRU 已装 0 1 2', alg:'lru', n:3, seq:'0 1 2 0 5 1 4 3 0 2 3 2 0', init:'0 1 2', lab:''},
  {name:'2015-27 LRU 淘汰谁', alg:'lru', n:4, seq:'2 0 2 9 3 4 2 8 2 4 8 4 5 7', init:'', lab:''},
  {name:'2010-46 FIFO', alg:'fifo', n:4, seq:'5', init:'0 2 1 3', lab:'7 2 4 9'},
  {name:'2010-46 CLOCK', alg:'clock', n:4, seq:'5', init:'2 1 0 3', lab:'2 4 7 9'},
  {name:'Belady：FIFO 3 页框', alg:'fifo', n:3, seq:'1 2 3 4 1 2 5 1 2 3 4 5', init:'', lab:''},
  {name:'Belady：FIFO 4 页框', alg:'fifo', n:4, seq:'1 2 3 4 1 2 5 1 2 3 4 5', init:'', lab:''},
];
VIZ.replace = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, RP_PRESETS[pi]);
  function draw(){
    const toks = x => (x||'').trim().split(/[\s,，]+/).filter(Boolean);
    const seq = toks(s.seq), n = Math.max(1, Math.min(8, +s.n||3));
    const labs = toks(s.lab);
    let fr = toks(s.init).slice(0, n), use = fr.map(()=>1), ptr = 0;
    while(fr.length < n){ fr.push(null); use.push(0); }
    let order = fr.filter(x=>x!==null);   // FIFO：装入顺序；LRU：最近使用顺序（末尾最新）
    const cols = []; let miss = 0, rep = 0;
    seq.forEach((pg, t)=>{
      let hit = fr.indexOf(pg) >= 0, victim = null, slot = -1, note = '';
      if(hit){
        slot = fr.indexOf(pg); use[slot] = 1;
        if(s.alg==='lru'){ order = order.filter(x=>x!==pg); order.push(pg); }
      } else {
        miss++;
        slot = fr.indexOf(null);
        if(slot < 0){
          rep++;
          if(s.alg==='fifo' || s.alg==='lru'){ victim = order[0]; slot = fr.indexOf(victim); }
          else if(s.alg==='opt'){
            let far = -1;
            fr.forEach((p, k)=>{ const nx = seq.indexOf(p, t+1); const d = nx<0 ? 1e9 : nx; if(d > far){ far = d; slot = k; } });
            victim = fr[slot];
          } else {
            const sc = [];
            for(;;){ if(use[ptr]){ use[ptr] = 0; sc.push(labs[ptr]||ptr); ptr = (ptr+1)%n; } else break; }
            slot = ptr; victim = fr[slot]; ptr = (ptr+1)%n;
            note = sc.length ? `清零 ${sc.join('、')}` : '';
          }
          order = order.filter(x=>x!==victim);
        } else if(s.alg==='clock'){ ptr = (slot+1)%n; }
        fr[slot] = pg; use[slot] = 1; order.push(pg);
      }
      cols.push({pg, hit, victim, slot, note, fr:fr.slice(), use:use.slice(), ptr});
    });
    const name = {fifo:'先进先出 FIFO', lru:'最近最久未使用 LRU', opt:'最佳 OPT', clock:'简单 CLOCK'}[s.alg];
    const rows = [...Array(n).keys()].map(k=>`<tr><th>${labs[k]?esc(labs[k])+' 号页框':'页框 '+(k+1)}</th>${cols.map(c=>{
      const v = c.fr[k]; const nw = c.slot===k && !c.hit;
      return `<td style="text-align:center;${nw?'background:var(--warn-bg);font-weight:600':''}">${v===null?'':esc(v)}${s.alg==='clock'&&v!==null?`<sup>${c.use[k]}</sup>`:''}${s.alg==='clock'&&c.ptr===k?'◂':''}</td>`; }).join('')}</tr>`).join('');
    el.innerHTML = `<div class="vt">页面置换 · ${name} <small>${{fifo:'淘汰最早装入的',lru:'淘汰最久没被访问的',opt:'淘汰以后最久才用到（或不再用）的',clock:'指针转圈：访问位 1 → 清 0 跳过，0 → 淘汰'}[s.alg]}</small></div>
      ${o.lite?'':presetBar(RP_PRESETS, pi)}
      ${params(el, o, `<label>${seg('alg',[['fifo','FIFO'],['lru','LRU'],['opt','OPT'],['clock','CLOCK']],s.alg)}</label>
        <label>页框数 <input type="number" name="n" value="${s.n}" min="1" max="8" style="width:46px"></label>
        <label>已装入 <input name="init" value="${esc(s.init)}" style="width:80px"></label>
        <label style="flex-basis:100%">访问序列 <input name="seq" value="${esc(s.seq)}" style="width:100%;font-family:var(--mono)"></label>
        <label>页框编号（可空）<input name="lab" value="${esc(s.lab)}" style="width:80px"></label>`)}
      <div class="tscroll"><table class="t"><tr><th>访问</th>${cols.map(c=>`<th>${esc(c.pg)}</th>`).join('')}</tr>${rows}
        <tr><th>缺页</th>${cols.map(c=>`<td style="text-align:center">${c.hit?'':'<b class="badc">✗</b>'}</td>`).join('')}</tr>
        <tr><th>淘汰</th>${cols.map(c=>`<td style="text-align:center;font-size:12px">${c.victim!==null?esc(c.victim):''}${c.note?`<br><span style="color:var(--ink3)">${esc(c.note)}</span>`:''}</td>`).join('')}</tr></table></div>
      <div class="calc">缺页 <b>${miss}</b> 次，其中页面置换 <b>${rep}</b> 次（页框还有空时的缺页不算置换）${s.alg==='clock'?'；上标 = 访问位，◂ = 指针位置':''}。
        ${s.alg==='lru'?'<br>手算 LRU：从当前位置往回数，数到第 n 个不同页号，就是要淘汰的页。':''}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, RP_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 地址拆分：十六进制地址按位段切开 ---------- */
const PA_PRESETS = [
  {name:'2019-31 二级页表', addr:'20501225', w:'10 10 12', names:'页目录号 页号 页内偏移', base:'', es:4},
  {name:'2020-46 a[1][2]', addr:'10801008', w:'10 10 12', names:'页目录号 页号 页内偏移', base:'00201000', es:4},
  {name:'2010-46 17CAH', addr:'17CA', w:'6 10', names:'页号 页内偏移', base:'', es:4},
  {name:'2009-46 1565H', addr:'1565', w:'4 12', names:'页号 页内偏移', base:'', es:4},
  {name:'2024-45 4MB 页', addr:'12345678', w:'10 22', names:'页号 页内偏移', base:'B8C00000', es:4},
  {name:'2015-46 0111 2048H', addr:'01112048', w:'10 10 12', names:'页目录号 页表索引 页内偏移', base:'', es:4},
];
VIZ.paddr = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, PA_PRESETS[pi]);
  function draw(){
    const w = (s.w||'').trim().split(/\s+/).map(Number).filter(x=>x>0);
    const names = (s.names||'').trim().split(/\s+/);
    const total = w.reduce((a,b)=>a+b, 0);
    let v = 0n; try { v = BigInt('0x' + ((s.addr||'0').replace(/[^0-9a-fA-F]/g,'')||'0')); } catch(e){}
    const bin = v.toString(2).padStart(total, '0').slice(-total);
    let p = 0; const F = w.map((b, i)=>{ const bits = bin.slice(p, p+b); p += b; const val = parseInt(bits||'0', 2);
      return {name:names[i]||('字段'+(i+1)), b, bits, val}; });
    const hx = x => x.toString(16).toUpperCase();
    const grp = b => b.replace(/(.{4})(?=.)/g, '$1 ').trim();
    const colr = i => ['var(--c1)','var(--c3)','var(--c4)','var(--c2)'][i%4];
    let pte = '';
    if(s.base && s.base.trim() && F.length>1){
      const B = parseInt(s.base.replace(/[^0-9a-fA-F]/g,''), 16) || 0, es = +s.es||4;
      pte = `<li>第一级表项地址 = 表起始地址 + ${esc(F[0].name)} × 表项大小 = ${hx(B)}H + ${hx(F[0].val)}H × ${es} = <b>${hx(B + F[0].val*es).padStart(8,'0')}H</b></li>`;
    }
    const pageBits = w[w.length-1];
    el.innerHTML = `<div class="vt">把地址按位切开 <small>先写成二进制，再从高位起按字段宽度截取；每段高位补 0 再读成十六进制</small></div>
      ${o.lite?'':presetBar(PA_PRESETS, pi)}
      ${params(el, o, `<label>地址（十六进制）<input name="addr" value="${esc(s.addr)}" style="width:100px;font-family:var(--mono)"></label>
        <label>各字段位数（高→低）<input name="w" value="${esc(s.w)}" style="width:90px"></label>
        <label>字段名 <input name="names" value="${esc(s.names)}" style="width:200px"></label>
        <label>第一级表起始地址 <input name="base" value="${esc(s.base)}" style="width:90px;font-family:var(--mono)"></label>
        <label>表项大小 <input type="number" name="es" value="${s.es}" style="width:46px"> B</label>`)}
      <div style="font-family:var(--mono);font-size:15px;margin:8px 0;word-break:break-all">${F.map((f,i)=>`<span style="color:${colr(i)};font-weight:600">${grp(f.bits)}</span>`).join(' │ ')}</div>
      <div class="tscroll"><table class="t" style="text-align:center"><tr><th>字段</th><th>位数</th><th>二进制</th><th>十六进制</th><th>十进制</th></tr>
        ${F.map((f,i)=>`<tr><td style="color:${colr(i)}"><b>${esc(f.name)}</b></td><td>${f.b}</td><td style="font-family:var(--mono)">${grp(f.bits)}</td><td><b>${hx(f.val)}H</b></td><td>${f.val}</td></tr>`).join('')}</table></div>
      <div class="calc"><ol><li>地址共 ${total} 位；页内偏移 ${pageBits} 位 → 页大小 ${tex('2^{'+pageBits+'}')} B</li>
        <li>页内偏移是十六进制的低 ${pageBits%4===0?pageBits/4+' 位，直接照抄':pageBits+' 个二进制位，不是整数个十六进制位，要先转二进制'}</li>${pte}</ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, PA_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};
})();

/* ================= 第4章 · 混合索引、位图；第5章 · 磁盘调度 ================= */
(function(){
const {esc, seg, params, tex} = U;
const {presetBar, wire} = window.__vizco;
const kbx = n => { for(const [u,v] of [['TB',1024**4],['GB',1024**3],['MB',1024**2],['KB',1024]]) if(n>=v && n%v===0) return n/v+u; return n+'B'; };
const kb = n => n >= 1024**4 ? +(n/1024**4).toFixed(2)+'TB' : n >= 1024**3 ? +(n/1024**3).toFixed(2)+'GB' : n >= 1024**2 ? +(n/1024**2).toFixed(2)+'MB' : n >= 1024 ? +(n/1024).toFixed(2)+'KB' : n+'B';

/* ---------- 混合索引：最大文件长度 + 某偏移落在哪一级 ---------- */
const IN_PRESETS = [
  {name:'2010-30 4直+2一级+1二级', blk:256, ptr:4, d:4, i1:2, i2:1, i3:0, off:''},
  {name:'2015-29 偏移 1234', blk:1024, ptr:4, d:10, i1:1, i2:1, i3:0, off:'1234'},
  {name:'2015-29 偏移 307400', blk:1024, ptr:4, d:10, i1:1, i2:1, i3:0, off:'307400'},
  {name:'2018-46 8直+一二三级', blk:4096, ptr:4, d:8, i1:1, i2:1, i3:1, off:'40959'},
  {name:'2022-45 6MB 用到哪级', blk:4096, ptr:4, d:10, i1:1, i2:1, i3:1, off:'6291455'},
  {name:'2026-46 偏移 21460', blk:4096, ptr:4, d:5, i1:1, i2:1, i3:1, off:'21460'},
];
VIZ.inode = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, IN_PRESETS[pi]);
  function draw(){
    const B = +s.blk||1024, P = +s.ptr||4, k = Math.floor(B/P);
    const lv = [
      {name:'直接', cnt:+s.d||0, per:1, reads:0},
      {name:'一级间接', cnt:+s.i1||0, per:k, reads:1},
      {name:'二级间接', cnt:+s.i2||0, per:k*k, reads:2},
      {name:'三级间接', cnt:+s.i3||0, per:k*k*k, reads:3},
    ];
    let acc = 0; lv.forEach(L=>{ L.from = acc; L.blocks = L.cnt*L.per; acc += L.blocks; L.to = acc-1; });
    const total = acc;
    const off = s.off===''||s.off==null ? null : Math.max(0, Math.floor(+s.off||0));
    let hitRow = -1, info = '';
    if(off!==null){
      const lb = Math.floor(off/B), inb = off % B;
      hitRow = lv.findIndex(L=>L.blocks>0 && lb>=L.from && lb<=L.to);
      if(hitRow<0) info = `<li>逻辑块号 ${lb} 超出最大块数 ${total}，文件放不下</li>`;
      else {
        const L = lv[hitRow], r = lb - L.from;
        let path = '';
        if(hitRow===0) path = `第 ${r} 个直接地址项`;
        else {
          const which = Math.floor(r / L.per), rr = r % L.per;
          const idx = []; let x = rr; for(let j=hitRow-1;j>=0;j--){ idx.push(Math.floor(x / k**j)); x %= k**j; }
          path = `第 ${which} 个${L.name}地址项 → ${idx.map((v,j)=>`第 ${j+1} 层索引块的第 ${v} 项`).join(' → ')}`;
        }
        info = `<li>逻辑块号 = ⌊${off} / ${B}⌋ = <b>${lb}</b>，块内偏移 ${inb}</li>
          <li>落在<b>${L.name}</b>范围（逻辑块 ${L.from}～${L.to}）：${path}</li>
          <li>索引节点已在内存时读盘 = 索引块 ${L.reads} 个 + 数据块 1 个 = <b>${L.reads+1}</b> 次</li>`;
      }
    }
    el.innerHTML = `<div class="vt">混合索引 <small>一个索引块放 块大小 ÷ 地址项大小 = ${B} / ${P} = <b>${k}</b> 个地址；每多一级，乘一次 ${k}</small></div>
      ${o.lite?'':presetBar(IN_PRESETS, pi)}
      ${params(el, o, `<label>块大小 <input type="number" name="blk" value="${s.blk}" style="width:70px"> B</label>
        <label>地址项 <input type="number" name="ptr" value="${s.ptr}" style="width:40px"> B</label>
        <label>直接 <input type="number" name="d" value="${s.d}" style="width:40px"></label>
        <label>一级 <input type="number" name="i1" value="${s.i1}" style="width:40px"></label>
        <label>二级 <input type="number" name="i2" value="${s.i2}" style="width:40px"></label>
        <label>三级 <input type="number" name="i3" value="${s.i3}" style="width:40px"></label>
        <label>字节偏移（可空）<input name="off" value="${esc(s.off)}" style="width:90px"></label>`)}
      <div class="tscroll"><table class="t" style="text-align:center"><tr><th>地址项</th><th>个数</th><th>每项管几块</th><th>共几块</th><th>逻辑块号范围</th><th>数据量</th><th>额外读索引块</th></tr>
        ${lv.filter(L=>L.cnt>0).map(L=>{ const i = lv.indexOf(L); return `<tr style="${i===hitRow?'background:var(--warn-bg);font-weight:600':''}"><td>${L.name}</td><td>${L.cnt}</td><td>${i===0?1:tex(k+(i>1?'^'+i:''))}</td><td>${L.blocks}</td><td>${L.from}～${L.to}</td><td>${kb(L.blocks*B)}</td><td>${L.reads}</td></tr>`; }).join('')}
        <tr><th colspan="3">合计</th><td><b>${total}</b></td><td></td><td><b>${kb(total*B)}</b></td><td></td></tr></table></div>
      <div class="calc"><ol><li>最大文件长度 = (${lv.filter(L=>L.cnt>0).map((L,i)=>L.cnt+(L.per>1?'×'+k+(L.reads>1?'<sup>'+L.reads+'</sup>':''):'')).join(' + ')}) × ${B} B = ${lv.filter(L=>L.cnt>0).map(L=>kbx(L.blocks*B)).join(' + ')}${lv.filter(L=>L.cnt>0).length>1?` = <b>${kbx(total*B)}</b>${total*B>=1024**3?'（≈ '+kb(total*B)+'）':''}`:''}</li>${info}</ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, IN_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 位图：盘块号 ↔ 位图中的块号、字节、位 ---------- */
const BM_PRESETS = [
  {name:'2015-31 释放 409612', blk:1024, start:32, no:'409612', total:''},
  {name:'2014-27 10GB / 4KB 簇', blk:4096, start:0, no:'', total:'2621440'},
  {name:'2010-45 16384 块', blk:2048, start:0, no:'', total:'16384'},
];
VIZ.bitmap = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, BM_PRESETS[pi]);
  function draw(){
    const B = +s.blk||1024, bitsPer = B*8, st = +s.start||0;
    let out = '';
    if(s.no!==''){
      const n = Math.floor(+s.no||0);
      const b = Math.floor(n / bitsPer), r = n % bitsPer;
      out += `<li>一个位图块有 ${B} × 8 = <b>${bitsPer}</b> 位</li>
        <li>块：⌊${n} / ${bitsPer}⌋ = ${b}，加上位图起始块 ${st} → 第 <b>${st+b}</b> 块</li>
        <li>块内：${n} mod ${bitsPer} = ${r} 位 → 第 <b>${Math.floor(r/8)}</b> 字节的第 <b>${r%8}</b> 位</li>`;
    }
    if(s.total!==''){
      const t = Math.floor(+s.total||0), bytes = Math.ceil(t/8);
      out += `<li>${t} 个块 → 位图 ${t} 位 = ${bytes} B = ${kb(bytes)}，占 ⌈${bytes} / ${B}⌉ = <b>${Math.ceil(bytes/B)}</b> 块</li>`;
    }
    el.innerHTML = `<div class="vt">位示图定位 <small>一个盘块对应一位；位图块按 块大小 × 8 位 切开</small></div>
      ${o.lite?'':presetBar(BM_PRESETS, pi)}
      ${params(el, o, `<label>块大小 <input type="number" name="blk" value="${s.blk}" style="width:70px"> B</label>
        <label>位图起始块号 <input type="number" name="start" value="${s.start}" style="width:60px"></label>
        <label>要找的盘块号 <input name="no" value="${esc(s.no)}" style="width:90px"></label>
        <label>总块数（求位图大小）<input name="total" value="${esc(s.total)}" style="width:90px"></label>`)}
      <div class="calc"><ol>${out||'<li>填入盘块号或总块数</li>'}</ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, BM_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 磁盘调度：FCFS / SSTF / SCAN / C-SCAN / LOOK / C-LOOK ---------- */
const DK_PRESETS = [
  {name:'2009-29 SCAN', alg:'scan', start:105, dir:'up', seq:'35 45 12 68 110 180 170 195', max:199, edge:0},
  {name:'2015-32 SCAN', alg:'scan', start:58, dir:'up', seq:'130 42 180 15 199', max:199, edge:1},
  {name:'2021-26 SSTF', alg:'sstf', start:184, dir:'up', seq:'184 187 176 182 199', max:199, edge:0},
  {name:'2024-32 C-SCAN', alg:'cscan', start:200, dir:'down', seq:'300 120 110 0 160 210 399', max:399, edge:1},
  {name:'2010-45 C-SCAN', alg:'cscan', start:100, dir:'up', seq:'50 90 30 120', max:199, edge:0},
  {name:'FCFS 对照', alg:'fcfs', start:100, dir:'up', seq:'55 58 39 18 90 160 150 38 184', max:199, edge:0},
];
VIZ.dsched = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, DK_PRESETS[pi]);
  function draw(){
    const req = (s.seq||'').trim().split(/[\s,，]+/).filter(Boolean).map(Number);
    const st = +s.start||0, up = s.dir==='up', M = +s.max||199, edge = +s.edge===1;
    const path = [{t:st, req:false}]; let cur = st;
    const go = (t, isReq)=>{ path.push({t, req:isReq}); cur = t; };
    const hi = req.filter(t=>t>=st).sort((a,b)=>a-b), lo = req.filter(t=>t<st).sort((a,b)=>b-a);
    if(s.alg==='fcfs') req.forEach(t=>go(t, true));
    else if(s.alg==='sstf'){ const left = req.slice(); while(left.length){ let bi = 0; left.forEach((t,i)=>{ if(Math.abs(t-cur) < Math.abs(left[bi]-cur)) bi = i; }); go(left.splice(bi,1)[0], true); } }
    else {
      const A = up ? hi : lo.concat(req.filter(t=>t===st)).filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>b-a);
      const Bs = up ? lo : hi.filter(t=>t!==st);
      const A2 = up ? A : A, end1 = up ? M : 0, end2 = up ? 0 : M;
      A2.forEach(t=>go(t, true));
      if(Bs.length){
        if(s.alg==='scan'){ if(edge && cur!==end1) go(end1, false); Bs.slice().sort((a,b)=>up?b-a:a-b).forEach(t=>go(t, true)); }
        else if(s.alg==='look'){ Bs.slice().sort((a,b)=>up?b-a:a-b).forEach(t=>go(t, true)); }
        else if(s.alg==='cscan'){ if(edge){ if(cur!==end1) go(end1, false); go(end2, false); } Bs.slice().sort((a,b)=>up?a-b:b-a).forEach(t=>{ if(!(edge && t===end2 && cur===end2)) go(t, true); else path[path.length-1].req = true; }); }
        else { Bs.slice().sort((a,b)=>up?a-b:b-a).forEach(t=>go(t, true)); }
      }
    }
    const moves = path.slice(1).map((p,i)=>({to:p.t, req:p.req, d:Math.abs(p.t-path[i].t)}));
    const sum = moves.reduce((a,m)=>a+m.d, 0);
    const W = 520, H = Math.max(120, 26*path.length+20), X = t => 20 + (W-40)*t/M, Y = i => 14 + i*26;
    const svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;display:block">
      <line x1="20" y1="6" x2="${W-20}" y2="6" stroke="var(--line2)"/>
      <text x="20" y="${H-2}" font-size="10" fill="var(--ink3)">0</text><text x="${W-20}" y="${H-2}" font-size="10" fill="var(--ink3)" text-anchor="end">${M}</text>
      <polyline fill="none" stroke="var(--c1)" stroke-width="2" points="${path.map((p,i)=>X(p.t)+','+Y(i)).join(' ')}"/>
      ${path.map((p,i)=>`<circle cx="${X(p.t)}" cy="${Y(i)}" r="4" fill="${i===0?'var(--c3)':p.req?'var(--c1)':'var(--panel)'}" stroke="var(--c1)"/><text x="${X(p.t)+(p.t>M*0.8?-8:8)}" y="${Y(i)+4}" font-size="11" fill="var(--ink2)" text-anchor="${p.t>M*0.8?'end':'start'}">${p.t}</text>`).join('')}
    </svg>`;
    const nm = {fcfs:'先来先服务 FCFS', sstf:'最短寻道 SSTF', scan:'扫描 SCAN', cscan:'循环扫描 C-SCAN', look:'LOOK', clook:'C-LOOK'}[s.alg];
    el.innerHTML = `<div class="vt">磁盘调度 · ${nm} <small>${{fcfs:'按请求到达顺序',sstf:'每次去离当前最近的，可能饥饿',scan:'一个方向扫到头再折返（电梯）',cscan:'只在一个方向服务，到头后直接回另一端再同向扫',look:'SCAN 不走到磁盘端点，到最远请求就折返',clook:'C-SCAN 不走到端点，回到最远一端的请求'}[s.alg]}</small></div>
      ${o.lite?'':presetBar(DK_PRESETS, pi)}
      ${params(el, o, `<label>${seg('alg',[['fcfs','FCFS'],['sstf','SSTF'],['scan','SCAN'],['cscan','C-SCAN'],['look','LOOK'],['clook','C-LOOK']],s.alg)}</label>
        <label>起点 <input type="number" name="start" value="${s.start}" style="width:56px"></label>
        <label>${seg('dir',[['up','磁道号增大'],['down','磁道号减小']],s.dir)}</label>
        <label>最大磁道号 <input type="number" name="max" value="${s.max}" style="width:56px"></label>
        <label>${seg('edge',[[0,'不走到端点'],[1,'走到端点']],+s.edge)}</label>
        <label style="flex-basis:100%">请求序列 <input name="seq" value="${esc(s.seq)}" style="width:100%;font-family:var(--mono)"></label>`)}
      ${svg}
      <div class="calc">访问顺序：<b>${moves.filter(m=>m.req).map(m=>m.to).join(' → ')}</b><br>
        移动：${moves.map(m=>m.req?m.d:`<span style="color:var(--ink3)">${m.d}（到 ${m.to}）</span>`).join(' + ')} = <b>${sum}</b> 个磁道
        ${s.alg==='cscan'||s.alg==='clook'?'<br>C-SCAN 的“回程”也要算进移动距离（2010-45、2024-32 都算了）。':''}
        ${(s.alg==='scan'||s.alg==='cscan')&&+s.edge!==1?'<br>题目没说“到端点”时，408 的答案一般按到最远请求折返计算；题中请求本身就在端点时两者一样。':''}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, DK_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};
})();
