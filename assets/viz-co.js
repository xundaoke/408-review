/* 计组（Cache 以外）的图解。每个图只画该知识点考场上真正要算/要看的东西。 */
'use strict';
(function(){
const {esc, tex, seg, params, keepParams} = U;

function presetBar(list, cur){
  return `<div class="presets"><span>真题参数：</span>${list.map((p,i)=>`<button data-preset="${i}" class="${cur===i?'on':''}">${esc(p.name)}</button>`).join('')}</div>`;
}
/* 通用：seg 按钮 / 预设 / 输入框 变更 → onChange(name, value)；重绘后把焦点放回原输入框 */
function wire(el, onChange){
  keepParams(el);
  el.addEventListener('click', e=>{
    const b = e.target.closest('.seg button'); if(b){ onChange(b.parentNode.dataset.seg, b.dataset.v); return; }
    const p = e.target.closest('[data-preset]'); if(p){ onChange('__preset', +p.dataset.preset); return; }
    const a = e.target.closest('[data-step]'); if(a){ onChange('__step', +a.dataset.step); }
  });
  el.addEventListener('input', e=>{
    const n = e.target.name; if(!n) return;
    onChange(n, e.target.type==='checkbox'?e.target.checked:e.target.value);
    const f = el.querySelector(`[name="${n}"]`); if(f && f!==document.activeElement){ f.focus(); try{ const L=f.value.length; f.setSelectionRange(L,L); }catch(x){} }
  });
}
const fmt = (x, d=4) => (+x.toPrecision(d)).toString();
/* 时间自动选单位 */
function fmtT(s){
  const U = [['s',1],['ms',1e-3],['μs',1e-6],['ns',1e-9]];
  for(const [u,v] of U) if(Math.abs(s) >= v) return fmt(s/v)+' '+u;
  return fmt(s/1e-9)+' ns';
}

/* ================= 第1章 · CPU 时间计算器 ================= */
const CPU_PRESETS = [
  {name:'2013-12 四类指令', f:1.2, N:0, mix:[[50,2],[20,3],[10,4],[20,5]]},
  {name:'2022-12 两类指令', f:1, N:10000, mix:[[80,1],[20,10]]},
  {name:'2023-12 平均 CPI', f:1.5, N:500000, mix:[[100,1.2]]},
];
VIZ.cpu = function(el, o){
  let pi = o.preset ?? 0, s = JSON.parse(JSON.stringify(CPU_PRESETS[pi]));
  function draw(){
    const tot = s.mix.reduce((a,r)=>a+ +r[0], 0);
    const cpi = s.mix.reduce((a,r)=>a + r[0]/100*r[1], 0);
    const mips = s.f*1000/cpi, T = s.N ? s.N*cpi/(s.f*1e9) : 0;
    const W = Math.max(...s.mix.map(r=>+r[1]));
    let h = `<div class="vt">CPU 时间 = 指令数 × CPI ÷ 主频 <small>条宽 = 占比，条高 = 这类指令的 CPI</small></div>
    ${o.lite?'':presetBar(CPU_PRESETS, pi)}
    ${params(el, o, `<label>主频 <input type="number" name="f" value="${s.f}" step="0.1" style="width:70px"> GHz</label>
      <label>指令条数 <input type="number" name="N" value="${s.N}" style="width:100px"></label>
      ${s.mix.map((r,i)=>`<label>第${i+1}类 <input type="number" name="p${i}" value="${r[0]}" style="width:52px">% CPI <input type="number" name="c${i}" value="${r[1]}" step="0.1" style="width:52px"></label>`).join('')}`)}
    <div style="display:flex;align-items:flex-end;height:110px;gap:2px;margin:8px 0 4px">${s.mix.map((r,i)=>`<div title="占 ${r[0]}%，CPI ${r[1]}" style="flex:${Math.max(+r[0],1)};height:${r[1]/W*100}%;background:${U.palette[i%8]};color:#fff;font-size:12px;display:flex;align-items:flex-start;justify-content:center;padding-top:3px;border-radius:3px 3px 0 0">${r[1]}</div>`).join('')}</div>
    <div style="display:flex;gap:2px;font-size:12px;color:var(--ink2)">${s.mix.map(r=>`<div style="flex:${Math.max(+r[0],1)};text-align:center">${r[0]}%</div>`).join('')}</div>
    <div class="calc"><ol>
      <li>平均 CPI = ${tex(s.mix.map(r=>`${r[0]/100}\\times${r[1]}`).join('+'))} = <b>${fmt(cpi)}</b>${tot!==100?` <span class="badc">（占比加起来是 ${tot}%，应为 100%）</span>`:''}</li>
      <li>MIPS = ${tex(`\\dfrac{${s.f*1000}\\,\\text{MHz}}{${fmt(cpi)}}`)} = <b>${fmt(mips)}</b>　（每秒 ${fmt(mips/1000)} G 条指令）</li>
      ${s.N?`<li>CPU 时间 = ${tex(`\\dfrac{${s.N}\\times ${fmt(cpi)}}{${s.f}\\times10^9}`)} = <b>${fmtT(T)}</b></li>`:''}
    </ol></div>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{
    if(k==='__preset'){ pi = v; s = JSON.parse(JSON.stringify(CPU_PRESETS[v])); }
    else if(/^[pc]\d$/.test(k)) s.mix[+k[1]][k[0]==='p'?0:1] = +v;
    else s[k] = +v;
    draw();
  });
  draw();
};

window.__vizco = {presetBar, wire, fmt, fmtT};
})();

/* ================= 第2章 · 数据的表示和运算 ================= */
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire, fmt} = window.__vizco;
/* 一排比特：每 4 位一组；color(i) 返回第 i 位（0 = 最高位）的底色 */
function bitRow(bits, color, opt={}){
  let h = '<div class="bitrow">';
  for(let i=0;i<bits.length;i+=4){
    h += `<span class="nib">${[...bits.slice(i,i+4)].map((b,j)=>{ const c=color?color(i+j):''; return `<span class="b" style="${c?`background:${c};color:#fff`:''}">${b}</span>`; }).join('')}${opt.hex&&bits.length%4===0?`<em>${parseInt(bits.slice(i,i+4),2).toString(16).toUpperCase()}</em>`:''}</span>`;
  }
  return h + '</div>';
}
const toBits = (v, n) => { let s=''; for(let i=n-1;i>=0;i--) s += Math.floor(v/2**i)%2; return s; };
const hexOf = (v, n) => Math.floor(v).toString(16).toUpperCase().padStart(n/4,'0');
/* 解析：十进制（可带负号）或十六进制（…H / 0x…）；返回 n 位机器数（无符号值） */
function parseInt2(s, n){
  s = String(s).trim().replace(/\s+/g,'');
  let v;
  if(/^-?0x[0-9a-f]+$/i.test(s)) v = parseInt(s,16);
  else if(/^[0-9a-f]+h$/i.test(s)) v = parseInt(s.slice(0,-1),16);
  else if(/^[01]+b$/i.test(s)) v = parseInt(s.slice(0,-1),2);
  else if(/^-?\d+$/.test(s)) v = parseInt(s,10);
  else return NaN;
  const M = 2**n; return ((v % M) + M) % M;
}
const sgn = (u, n) => u >= 2**(n-1) ? u - 2**n : u;
window.__vizco.bitRow = bitRow; window.__vizco.toBits = toBits; window.__vizco.hexOf = hexOf;

/* ---------- 整数：机器数、真值、C 语言类型转换 ---------- */
const TYPES = {char:[8,1], 'unsigned char':[8,0], short:[16,1], 'unsigned short':[16,0], int:[32,1], 'unsigned int':[32,0]};
const INT_PRESETS = [
  {name:'2009-12 short −9 → int', from:'short', v:'-9', to:'int'},
  {name:'2012-13 ushort 65530 → uint', from:'unsigned short', v:'65530', to:'unsigned int'},
  {name:'2016-13 short −32767 → ushort', from:'short', v:'-32767', to:'unsigned short'},
  {name:'2019-13 ushort 65535 → short', from:'unsigned short', v:'65535', to:'short'},
  {name:'2024-12 int 32777 → short', from:'int', v:'32777', to:'short'},
  {name:'2025-12 short −32767 → uint', from:'short', v:'-32767', to:'unsigned int'},
  {name:'2023-13 short −8190', from:'short', v:'-8190', to:'short'},
];
VIZ.cast = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, INT_PRESETS[pi]);
  function draw(){
    const [n1, s1] = TYPES[s.from], [n2, s2] = TYPES[s.to];
    const u = parseInt2(s.v, n1);
    let h = `<div class="vt">机器数不变，换个类型去“读” <small>转换只看两件事：位数变没变、原来带不带符号</small></div>
    ${o.lite?'':presetBar(INT_PRESETS, pi)}
    ${params(el, o, `<label>原类型 <select name="from">${Object.keys(TYPES).map(t=>`<option${t===s.from?' selected':''}>${t}</option>`).join('')}</select></label>
      <label>值 <input name="v" value="${esc(s.v)}" style="width:110px" placeholder="-9 / FFF7H"></label>
      <label>转成 <select name="to">${Object.keys(TYPES).map(t=>`<option${t===s.to?' selected':''}>${t}</option>`).join('')}</select></label>`)}`;
    if(isNaN(u)){ el.innerHTML = h + '<div class="note warn"><span class="lbl">输入有误</span>填十进制（可带负号）或 …H 十六进制</div>'; return; }
    const b1 = toBits(u, n1);
    let b2, how, cls = () => '';
    if(n2 > n1){ const fill = s1 && b1[0]==='1' ? '1' : '0'; b2 = fill.repeat(n2-n1) + b1; how = s1 ? `原类型带符号 → <b>符号扩展</b>：高 ${n2-n1} 位补符号位 ${b1[0]}` : `原类型无符号 → <b>零扩展</b>：高 ${n2-n1} 位补 0`; cls = i => i < n2-n1 ? 'var(--c3)' : ''; }
    else if(n2 < n1){ b2 = b1.slice(n1-n2); how = `位数变少 → <b>截断</b>：直接丢掉高 ${n1-n2} 位，剩下的按新类型解释`; }
    else { b2 = b1; how = s1===s2 ? '类型相同，机器数不变' : '位数相同 → <b>机器数一位不变</b>，只是换一种方式解释最高位'; }
    const u2 = parseInt(b2, 2), v1 = s1 ? sgn(u, n1) : u, v2 = s2 ? sgn(u2, n2) : u2;
    const signC = (sg) => i => sg && i===0 ? 'var(--c1)' : '';
    h += `<div class="calc"><div><b>${esc(s.from)}</b>（${n1} 位）值 ${v1}：</div>${bitRow(b1, signC(s1), {hex:1})}
      ${s.from!==s.to?`<div style="margin-top:8px">${how}</div><div style="margin-top:4px"><b>${esc(s.to)}</b>（${n2} 位）：</div>${bitRow(b2, i=>cls(i)||signC(s2)(i), {hex:1})}`:''}
      <ul style="margin-top:6px">
      <li>机器数 = <b>${hexOf(u2, n2)}H</b></li>
      <li>按 ${esc(s.to)} 解释 = <b>${v2}</b>${s2 && u2>=2**(n2-1) ? `　（最高位是 1 → 负数：${tex(`${u2} - 2^{${n2}} = ${v2}`)}）` : ''}</li>
      ${v1!==v2?`<li class="badc">值从 ${v1} 变成了 ${v2}</li>`:''}</ul></div>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, INT_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 加减运算器与标志位 ---------- */
const ALU_PRESETS = [
  {name:'2018-19 sub', n:32, x:'FFFFFFFFH', y:'FFFFFFF0H', op:'sub'},
  {name:'2023-16 10−(−20)', n:32, x:'10', y:'-20', op:'sub'},
  {name:'2025-14 A3H−75H', n:8, x:'A3H', y:'75H', op:'sub'},
  {name:'2011-43 m+n', n:8, x:'86H', y:'F6H', op:'add'},
  {name:'2014-13 x−y', n:8, x:'103', y:'-25', op:'sub'},
];
VIZ.alu = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, ALU_PRESETS[pi]);
  function draw(){
    const n = +s.n, M = 2**n, X = parseInt2(s.x, n), Y = parseInt2(s.y, n), sub = s.op==='sub';
    let h = `<div class="vt">一个加法器同时算出四个标志 <small>减法 = 加上“Y 取反”，最低位再 +1</small></div>
    ${o.lite?'':presetBar(ALU_PRESETS, pi)}
    ${params(el, o, `<label>位数 ${seg('n', [[8,'8'],[16,'16'],[32,'32']], n)}</label>
      <label>X <input name="x" value="${esc(s.x)}" style="width:110px"></label>
      <label>${seg('op', [['add','X + Y'],['sub','X − Y']], s.op)}</label>
      <label>Y <input name="y" value="${esc(s.y)}" style="width:110px"></label>`)}`;
    if(isNaN(X)||isNaN(Y)){ el.innerHTML = h + '<div class="note warn"><span class="lbl">输入有误</span>填十进制或 …H</div>'; return; }
    const Yp = sub ? M-1-Y : Y, cin = sub ? 1 : 0;
    const full = X + Yp + cin, R = full % M, Cout = full >= M ? 1 : 0;
    const low = (X % 2**(n-1)) + (Yp % 2**(n-1)) + cin, Cn1 = low >= 2**(n-1) ? 1 : 0;
    const OF = Cout ^ Cn1, SF = R >= 2**(n-1) ? 1 : 0, ZF = R===0 ? 1 : 0, CF = Cout ^ cin;
    const sx = sgn(X,n), sy = sgn(Y,n), exact = sub ? sx - sy : sx + sy;
    const msb = i => i===0 ? 'var(--c1)' : '';
    h += `<div class="calc">
      <div style="display:grid;grid-template-columns:auto 1fr;gap:4px 10px;align-items:center">
        <span>X</span>${bitRow(toBits(X,n), msb, {hex:1})}
        <span>${sub?'Y 取反':'Y'}</span>${bitRow(toBits(Yp,n), msb, {hex:1})}
        ${sub?'<span>+ 1</span><span class="muted">减法时最低位进位 = 1</span>':''}
        <span>结果</span>${bitRow(toBits(R,n), msb, {hex:1})}
      </div></div>
      <div class="tscroll"><table class="t" style="margin-top:8px"><tr><th>标志</th><th>值</th><th>怎么来</th><th>说明什么</th></tr>
      <tr><td>OF 溢出</td><td><b>${OF}</b></td><td>最高位进位 ${Cout} ⊕ 次高位进位 ${Cn1}</td><td>带符号：${sx} ${sub?'−':'+'} ${sy} = ${exact}${OF?'，<b class="badc">超出范围</b>':'，没超范围'}</td></tr>
      <tr><td>CF 进/借位</td><td><b>${CF}</b></td><td>${sub?`进位 ${Cout} ⊕ 1`:`最高位进位 ${Cout}`}</td><td>无符号：${X} ${sub?'−':'+'} ${Y}${sub?(CF?' → 不够减，有借位':' → 够减'):(CF?` → 超过 ${M-1}`:'')}</td></tr>
      <tr><td>SF 符号</td><td><b>${SF}</b></td><td>结果最高位</td><td>结果按带符号读 = ${sgn(R,n)}</td></tr>
      <tr><td>ZF 零</td><td><b>${ZF}</b></td><td>结果全 0？</td><td>两数相等</td></tr></table></div>
      <p class="muted" style="margin-top:4px">结果机器数 ${hexOf(R,n)}H。加法器不管有没有符号，结果和四个标志都同时产生：带符号数看 OF，无符号数看 CF。</p>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, ALU_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 移位 ---------- */
const SH_PRESETS = [
  {name:'2018-16 逻辑/算术右移 1', bits:'11011000', ops:'SHR1 | SAR1'},
  {name:'2026-13 算术右 3 再左 2', bits:'10100110', ops:'SAR3 SAL2'},
  {name:'2013-14 2x 与 y/2', bits:'11110100', ops:'SAL1 | 10110000: SAR1'},
];
VIZ.shift = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, SH_PRESETS[pi]);
  const NAME = {SHR:'逻辑右移', SAR:'算术右移', SHL:'逻辑左移', SAL:'算术左移'};
  function run(bits, t, k){
    const n = bits.length; k = Math.min(k, n);
    if(t==='SHR') return '0'.repeat(k) + bits.slice(0, n-k);
    if(t==='SAR') return bits[0].repeat(k) + bits.slice(0, n-k);
    return bits.slice(k) + '0'.repeat(k);
  }
  function draw(){
    let h = `<div class="vt">移位 <small>橙色 = 移进来的位：逻辑移位补 0，算术右移补符号位，左移补 0</small></div>
    ${o.lite?'':presetBar(SH_PRESETS, pi)}
    ${params(el, o, `<label>机器数 <input name="bits" value="${esc(s.bits)}" style="width:110px"></label>
      <label>操作 <input name="ops" value="${esc(s.ops)}" style="width:220px"></label><span class="muted">SHR/SAR/SHL/SAL + 位数；“|” 分开独立的两组</span>`)}<div class="calc">`;
    s.ops.split('|').forEach(chain=>{
      let b = s.bits, ops = chain.trim();
      const m = /^([01]+):\s*(.*)$/.exec(ops); if(m){ b = m[1]; ops = m[2]; }
      if(!/^[01]+$/.test(b)) return;
      const n = b.length;
      h += `<div style="display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;margin-bottom:8px"><span>原数</span>${bitRow(b, i=>i===0?'var(--c1)':'')}<span>${sgn(parseInt(b,2), n)}</span>`;
      ops.split(/\s+/).forEach(op=>{
        const mm = /^(SHL|SHR|SAL|SAR)(\d+)$/i.exec(op); if(!mm) return;
        const t = mm[1].toUpperCase(), k = +mm[2], r = run(b, t, k);
        const isNew = i => t[2]==='R' ? i < k : i >= n-k;
        const lost = t[2]==='L' ? b.slice(0, k+1) : '';
        const ovf = t==='SAL' && /01|10/.test(lost);
        h += `<span>${NAME[t]} ${k} 位</span>${bitRow(r, i=>isNew(i)?'var(--c3)':i===0?'var(--c1)':'')}<span>${sgn(parseInt(r,2), n)}${ovf?' <b class="badc">溢出</b>':''}</span>`;
        b = r;
      });
      h += '</div>';
    });
    el.innerHTML = h + '<p class="muted">算术左移 k 位不溢出的条件：移出去的 k 位和新的符号位都与原符号位相同。</p></div>';
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, SH_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- IEEE 754 单精度 ---------- */
const F_PRESETS = [
  {name:'2011-13 −8.25', v:'-8.25'},
  {name:'2013-13 C6400000H', v:'C6400000H'},
  {name:'2022-14 −0.4375', v:'-0.4375'},
  {name:'2025-13 47300000H', v:'47300000H'},
  {name:'2023-14 80200000H', v:'80200000H'},
  {name:'2026-14 12.1（要舍入）', v:'12.1'},
  {name:'2017-43 7F800000H', v:'7F800000H'},
];
VIZ.ieee = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, F_PRESETS[pi]);
  function draw(){
    let h = `<div class="vt">IEEE 754 单精度 <small>1 位符号 | 8 位阶码（偏置 127）| 23 位尾数（隐藏最高位的 1）</small></div>
    ${o.lite?'':presetBar(F_PRESETS, pi)}
    ${params(el, o, `<label>十进制或机器数 <input name="v" value="${esc(s.v)}" style="width:140px" placeholder="-8.25 或 C1040000H"></label>`)}`;
    const t = String(s.v).trim().replace(/\s+/g,'');
    const dv = new DataView(new ArrayBuffer(4));
    let fromDec = false;
    if(/^[0-9a-f]{1,8}h$/i.test(t) || /^0x[0-9a-f]{1,8}$/i.test(t)) dv.setUint32(0, parseInt(t.replace(/h$/i,'').replace(/^0x/i,''),16));
    else if(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)){ dv.setFloat32(0, +t); fromDec = true; }
    else { el.innerHTML = h + '<div class="note warn"><span class="lbl">输入有误</span>填十进制（如 -8.25）或 8 位十六进制加 H</div>'; return; }
    const w = dv.getUint32(0), bits = toBits(w, 32), S = +bits[0], E = parseInt(bits.slice(1,9),2), F = bits.slice(9);
    const col = i => i===0?'var(--c1)':i<9?'var(--c0)':'var(--c2)';
    const val = dv.getFloat32(0), fT = F.replace(/0+$/,'');
    let kind, line;
    if(E===255){ kind = F.includes('1') ? 'NaN（非数）' : (S?'−∞':'+∞'); line = '阶码全 1：尾数全 0 是无穷大，否则是 NaN'; }
    else if(E===0){ kind = F.includes('1') ? '非规格化数' : (S?'−0':'+0'); line = F.includes('1') ? `阶码全 0、尾数不全 0 → 非规格化：${tex(`(-1)^{${S}} \\times 0.${fT}_{(2)} \\times 2^{-126}`)}（隐藏位是 0，指数固定 −126，<b>不是</b> −127）` : '阶码、尾数全 0 → 零'; }
    else { kind = '规格化数'; line = tex(`(-1)^{${S}} \\times 1.${fT||'0'}_{(2)} \\times 2^{${E}-127} = ${S?'-':''}${fmt(1+parseInt(F,2)/2**23, 10)} \\times 2^{${E-127}}`); }
    h += `<div class="calc">${bitRow(bits, col, {hex:1})}
      <div style="display:flex;gap:14px;flex-wrap:wrap;font-size:12.5px;margin-top:4px"><span style="color:var(--c1)">■ 符号 S = ${S}</span><span style="color:var(--c0)">■ 阶码 E = ${bits.slice(1,9)} = ${E}</span><span style="color:var(--c2)">■ 尾数 .${fT||'0'}</span></div>
      <ol style="margin-top:6px">
        <li>机器数 <b>${hexOf(w,32).replace(/(.{4})/,'$1 ')}H</b>（${kind}）</li>
        <li>${line}</li>
        <li>真值 = <b>${Number.isFinite(val)?fmt(val, 9):String(val)}</b>${fromDec && +t!==val ? `　<span class="badc">${esc(t)} 存不精确，就近舍入成了这个数</span>` : ''}</li>
      </ol></div>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, F_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};
})();

/* ================= 第3章 · 主存、交叉编址、虚拟存储、磁盘 ================= */
(function(){
const {esc, tex, seg, params, log2, isPow2, fmtBytes} = U;
const {presetBar, wire, fmt, toBits, hexOf} = window.__vizco;
const K = n => { const u=[[2**30,'G'],[2**20,'M'],[2**10,'K']]; for(const [v,s] of u) if(n>=v && n%v===0) return n/v+s; return String(n); };
function parseNum(s){
  s = String(s).trim().replace(/\s+/g,'');
  if(/^[0-9a-f]+h$/i.test(s)) return parseInt(s.slice(0,-1),16);
  if(/^0x[0-9a-f]+$/i.test(s)) return parseInt(s,16);
  if(/^\d+$/.test(s)) return +s;
  const m = /^(\d+)([KMG])$/i.exec(s); if(m) return +m[1] * {K:1024,M:2**20,G:2**30}[m[2].toUpperCase()];
  return NaN;
}
/* 位段条：fields = [[名, 位数, class]]，从最高位 n-1 往下排 */
function fieldBar(n, fields){
  let hi = n - 1;
  return `<div class="bits">${fields.filter(f=>f[1]>0).map(([nm,w,c])=>{ const lo = hi - w + 1; const r = `<div class="${c}" style="flex:${Math.max(w,3)}"><span class="rng"><span>${hi}</span><span>${lo}</span></span><b>${nm}</b><span class="w">${w} 位</span></div>`; hi = lo - 1; return r; }).join('')}</div>`;
}
window.__vizco.fieldBar = fieldBar; window.__vizco.parseNum = parseNum;

/* ---------- 主存扩展：要几片、每组地址范围 ---------- */
const EXP_PRESETS = [
  {name:'2010-15 2K×4 组 8K×8', cw:'2K', cb:4, tw:'8K', tb:8, base:'0', addr:'0B1FH'},
  {name:'2009-15 RAM 60KB 用 4K×4', cw:'4K', cb:4, tw:'60K', tb:8, base:'1000H', addr:''},
  {name:'2016-16 RAM 56KB 用 8K×4', cw:'8K', cb:4, tw:'56K', tb:8, base:'0', addr:''},
  {name:'2021-15 4M 字×32 用 512K×8', cw:'512K', cb:8, tw:'4M', tb:32, base:'0', addr:''},
];
VIZ.expand = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, EXP_PRESETS[pi]);
  function draw(){
    const cw = parseNum(s.cw), tw = parseNum(s.tw), cb = +s.cb, tb = +s.tb, base = parseNum(s.base)||0;
    let h = `<div class="vt">用小芯片拼主存 <small>位扩展 = 并排凑够位数（同一组）；字扩展 = 多组凑够单元数</small></div>
    ${o.lite?'':presetBar(EXP_PRESETS, pi)}
    ${params(el, o, `<label>芯片 <input name="cw" value="${esc(s.cw)}" style="width:60px"> × <input type="number" name="cb" value="${cb}" style="width:50px"> 位</label>
      <label>要组成 <input name="tw" value="${esc(s.tw)}" style="width:60px"> × <input type="number" name="tb" value="${tb}" style="width:50px"> 位</label>
      <label>起始地址 <input name="base" value="${esc(s.base)}" style="width:80px"></label>
      <label>查地址 <input name="addr" value="${esc(s.addr)}" style="width:80px"></label>`)}`;
    if(!(cw>0&&tw>0&&cb>0&&tb>0)){ el.innerHTML = h+'<div class="note warn"><span class="lbl">参数有误</span>容量写成 2K、4M 或数字</div>'; return; }
    const per = Math.ceil(tb/cb), groups = Math.ceil(tw/cw), n = per*groups;
    const aw = Math.ceil(log2(base+tw)), w = Math.max(4, Math.ceil(aw/4)*4);
    h += `<div class="calc"><ol>
      <li>位扩展：每组 ${tex(`${tb} / ${cb} = ${per}`)} 片并排（地址线、片选共用，各管 ${cb} 位）</li>
      <li>字扩展：${tex(`${K(tw)} / ${K(cw)} = ${groups}`)} 组（每组管 ${K(cw)} 个连续单元）</li>
      <li>共 ${tex(`${per} \\times ${groups} = ${n}`)} 片${tex(`\\quad\\left(= \\frac{${K(tw)}\\times${tb}}{${K(cw)}\\times${cb}}\\right)`)}</li>
      <li>片内地址 ${tex(`\\log_2 ${K(cw)} = ${log2(cw)}`)} 位（低位）；剩下的高位译码选组</li></ol></div>`;
    const a = parseNum(s.addr), hit = isNaN(a) ? -1 : Math.floor((a-base)/cw);
    const show = groups <= 16 ? [...Array(groups).keys()] : [0,1,2,'…',groups-1];
    h += `<div class="tscroll"><table class="t"><tr><th>组</th><th>片数</th><th>地址范围</th></tr>${show.map(g=>g==='…'?'<tr><td colspan="3">…</td></tr>':`<tr${g===hit?' style="background:var(--accent-bg)"':''}><td>${g}</td><td>${per}</td><td style="font-family:var(--mono)">${hexOf(base+g*cw, w)}H ～ ${hexOf(base+(g+1)*cw-1, w)}H</td></tr>`).join('')}</table></div>
    ${hit>=0&&hit<groups?`<p>地址 <b>${esc(s.addr)}</b> 在第 ${hit} 组，这组芯片的最小地址 <b>${hexOf(base+hit*cw, w)}H</b></p>`:''}`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, EXP_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 低位交叉编址：地址落在哪个体、会不会冲突 ---------- */
const IL_PRESETS = [
  {name:'2015-18 4 体', m:4, seq:'8005 8006 8007 8008 8001 8002 8003 8004 8000', mode:'seq', a:'', len:8},
  {name:'2017-13 读 double', m:4, seq:'', mode:'read', a:'804001AH', len:8},
  {name:'2026-15 8 体', m:8, seq:'0018001DH 000001D5H 000FA020H 0018001EH', mode:'seq', a:'', len:8},
];
VIZ.interleave = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, IL_PRESETS[pi]);
  function draw(){
    const m = +s.m;
    let h = `<div class="vt">低位交叉编址 <small>体号 = 地址 mod 体数；同一个体在 ${m} 次访问之内被再次访问就冲突</small></div>
    ${o.lite?'':presetBar(IL_PRESETS, pi)}
    ${params(el, o, `<label>体数 <input type="number" name="m" value="${m}" style="width:50px"></label>
      <label>${seg('mode', [['seq','访问序列'],['read','读一个多字节数据']], s.mode)}</label>
      ${s.mode==='seq'?`<label>地址序列 <input name="seq" value="${esc(s.seq)}" style="width:300px"></label>`:`<label>起始地址 <input name="a" value="${esc(s.a)}" style="width:100px"></label><label>字节数 <input type="number" name="len" value="${s.len}" style="width:50px"></label>`}`)}`;
    if(s.mode==='seq'){
      const L = s.seq.split(/[\s,，]+/).filter(Boolean).map(t=>({t, v:/h$/i.test(t)?parseInt(t,16):+t}));
      const bad = new Set();
      L.forEach((x,i)=>{ for(let j=Math.max(0,i-m+1); j<i; j++) if(L[j].v%m===x.v%m){ bad.add(i); bad.add(j); x.with = L[j].t; } });
      h += `<div class="tscroll"><table class="t"><tr><th>第几次</th>${L.map((x,i)=>`<td>${i+1}</td>`).join('')}</tr><tr><th>地址</th>${L.map(x=>`<td style="font-family:var(--mono)">${esc(x.t)}</td>`).join('')}</tr><tr><th>体号</th>${L.map((x,i)=>`<td style="${bad.has(i)?'background:var(--bad-bg);font-weight:700':''}">${x.v%m}</td>`).join('')}</tr></table></div>
      <div class="calc">${[...L.entries()].filter(([i,x])=>x.with).map(([i,x])=>`<div class="badc">${esc(x.with)} 和 ${esc(x.t)} 都在体 ${x.v%m}，相隔不到 ${m} 次 → 可能冲突</div>`).join('') || '<div class="okc">相邻 '+m+' 次内没有落在同一个体的，不冲突</div>'}</div>`;
    }else{
      const a = parseNum(s.a), len = +s.len, first = a % m;
      const cells = []; for(let i=0;i<len;i++){ const x=a+i; cells.push({row:Math.floor(x/m)-Math.floor(a/m), col:x%m, i}); }
      const rows = Math.floor((a+len-1)/m) - Math.floor(a/m) + 1;
      h += `<div class="tscroll"><table class="t"><tr><th>存储周期</th>${[...Array(m).keys()].map(c=>`<th>体 ${c}</th>`).join('')}</tr>${[...Array(rows).keys()].map(r=>`<tr><td>第 ${r+1} 次</td>${[...Array(m).keys()].map(c=>{ const x = cells.find(e=>e.row===r&&e.col===c); return `<td style="${x?'background:var(--accent-bg);font-weight:600':''}">${x?'字节 '+x.i:''}</td>`; }).join('')}</tr>`).join('')}</table></div>
      <div class="calc">起始地址 mod ${m} = ${first}，从体 ${first} 开始放；一个存储周期每个体只能出 1 字节（总线一次读一整行 ${m} 字节）→ 共 <b>${rows}</b> 个存储周期${first?'（起点没对齐，多占一行）':''}</div>`;
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, IL_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 磁盘一次访问的时间 ---------- */
const DK_PRESETS = [
  {name:'2013-21', rpm:10000, seek:6, how:'rate', spt:0, rate:20, kb:4, ctl:0.2},
  {name:'2015-20', rpm:7200, seek:8, how:'spt', spt:1000, rate:0, kb:0, ctl:0},
  {name:'2022-44', rpm:7200, seek:5, how:'spt', spt:500, rate:0, kb:0, ctl:0},
];
VIZ.disk = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, DK_PRESETS[pi]);
  function draw(){
    const rev = 60000 / s.rpm, rot = rev/2, tr = s.how==='spt' ? rev/s.spt : s.kb/1024/s.rate*1000;
    const parts = [['寻道', +s.seek, 'var(--c0)'], ['旋转等待（半圈）', rot, 'var(--c2)'], ['传输', tr, 'var(--c3)'], ['控制器', +s.ctl, 'var(--c4)']].filter(p=>p[1]>0);
    const tot = parts.reduce((a,p)=>a+p[1],0);
    el.innerHTML = `<div class="vt">读一个扇区要多久 <small>条长 = 时间</small></div>
    ${o.lite?'':presetBar(DK_PRESETS, pi)}
    ${params(el, o, `<label>转速 <input type="number" name="rpm" value="${s.rpm}" style="width:70px"> rpm</label>
      <label>平均寻道 <input type="number" name="seek" value="${s.seek}" style="width:50px"> ms</label>
      <label>传输按 ${seg('how', [['spt','每道扇区数'],['rate','传输率']], s.how)}</label>
      ${s.how==='spt'?`<label>每道 <input type="number" name="spt" value="${s.spt}" style="width:60px"> 扇区</label>`:`<label>传输率 <input type="number" name="rate" value="${s.rate}" style="width:50px"> MB/s，扇区 <input type="number" name="kb" value="${s.kb}" style="width:40px"> KB</label>`}
      <label>控制器延迟 <input type="number" name="ctl" value="${s.ctl}" step="0.1" style="width:50px"> ms</label>`)}
    <div style="display:flex;height:26px;margin:8px 0;border-radius:3px;overflow:hidden">${parts.map(p=>`<div title="${p[0]} ${fmt(p[1])}ms" style="flex:${p[1]};min-width:3px;background:${p[2]};color:#fff;font-size:12px;line-height:26px;text-align:center;white-space:nowrap;overflow:hidden">${p[0]}</div>`).join('')}</div>
    <div class="calc"><ol>
      <li>转一圈 = ${tex(`60\\,000 / ${s.rpm}`)} = ${fmt(rev)} ms；平均旋转等待 = 半圈 = <b>${fmt(rot)}</b> ms</li>
      <li>传输 = ${s.how==='spt'?`一圈 / ${s.spt} 扇区 = ${fmt(tr)} ms`:`${s.kb}KB ÷ ${s.rate}MB/s = ${fmt(tr)} ms`}</li>
      <li>合计 = ${parts.map(p=>fmt(p[1])).join(' + ')} ≈ <b>${fmt(tot)} ms</b></li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, DK_PRESETS[v]); } else s[k]=isNaN(+v)?v:+v; draw(); });
  draw();
};

/* ---------- 虚拟地址 → TLB → 物理地址 → Cache ---------- */
const VA_PRESETS = [
  {name:'2011-44', va:24, pa:20, page:4096, tlbN:8, tlbK:4, C:256, B:32, k:1, addr:'001C60H', pt:'0:06 1:04 2:15 3:02 4:- 5:2B 6:- 7:32'},
  {name:'2016-45', va:32, pa:24, page:8192, tlbN:0, tlbK:'full', C:65536, B:64, k:2, addr:'', pt:''},
  {name:'2018-44', va:32, pa:28, page:4096, tlbN:0, tlbK:'full', C:512, B:32, k:2, addr:'0008C040H', pt:'0008C:0040 00324:F800'},
  {name:'2021-44', va:30, pa:24, page:4096, tlbN:16, tlbK:2, C:0, B:0, k:1, addr:'', pt:''},
  {name:'2024-17', va:32, pa:30, page:1024, tlbN:32, tlbK:4, C:0, B:0, k:1, addr:'', pt:''},
  {name:'2013-16', va:32, pa:28, page:4096, tlbN:4, tlbK:'full', C:0, B:0, k:1, addr:'03FFF180H', pt:'03FFF:0153 3FFF1:0035'},
];
VIZ.vaddr = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, VA_PRESETS[pi]);
  function draw(){
    const off = log2(+s.page), vpnW = s.va - off, ppnW = s.pa - off;
    const full = s.tlbK==='full', sets = full||!s.tlbN ? 1 : s.tlbN / s.tlbK, tIdx = log2(sets);
    let h = `<div class="vt">一次访存的地址怎么拆 <small>虚拟地址 → 查 TLB / 页表 → 物理地址 → 查 Cache</small></div>
    ${o.lite?'':presetBar(VA_PRESETS, pi)}
    ${params(el, o, `<label>虚拟地址 <input type="number" name="va" value="${s.va}" style="width:50px"> 位</label>
      <label>物理地址 <input type="number" name="pa" value="${s.pa}" style="width:50px"> 位</label>
      <label>页大小 <input type="number" name="page" value="${s.page}" style="width:70px"> B</label>
      <label>TLB <input type="number" name="tlbN" value="${s.tlbN}" style="width:50px"> 项 ${seg('tlbK', [['full','全相联'],[2,'2路'],[4,'4路']], s.tlbK)}</label>
      <label>Cache <input type="number" name="C" value="${s.C}" style="width:70px"> B，块 <input type="number" name="B" value="${s.B}" style="width:50px"> B，${seg('k', [[1,'直接'],[2,'2路'],[4,'4路'],[8,'8路']], s.k)}</label>
      <label>地址 <input name="addr" value="${esc(s.addr)}" style="width:100px"></label>
      <label>页表（虚页:页框，- 表示不在主存）<input name="pt" value="${esc(s.pt)}" style="width:260px"></label>`)}`;
    if(!isPow2(+s.page) || vpnW<=0 || ppnW<=0){ el.innerHTML = h+'<div class="note warn"><span class="lbl">参数有误</span></div>'; return; }
    h += `<div class="lbl" style="margin-top:6px">虚拟地址 ${s.va} 位</div>${fieldBar(+s.va, [['虚页号',vpnW,'f-tag'],['页内偏移',off,'f-off']])}`;
    if(s.tlbN || full) h += `<div class="lbl" style="margin-top:6px">查 TLB 时虚页号再拆</div>${fieldBar(+s.va, [['TLB 标记',vpnW-tIdx,'f-tag'],['TLB 组号',tIdx,'f-idx'],['页内偏移',off,'f-off']])}`;
    h += `<div class="lbl" style="margin-top:6px">物理地址 ${s.pa} 位</div>${fieldBar(+s.pa, [['页框号',ppnW,'f-v'],['页内偏移',off,'f-off']])}`;
    let cOff=0, cIdx=0;
    if(s.C && s.B){ cOff = log2(s.B); cIdx = log2(s.C/s.B/s.k); h += `<div class="lbl" style="margin-top:6px">查 Cache 时物理地址再拆</div>${fieldBar(+s.pa, [['Cache 标记',s.pa-cIdx-cOff,'f-tag'],[s.k==1?'行号':'组号',cIdx,'f-idx'],['块内',cOff,'f-off']])}`; }
    h += `<div class="calc"><ol><li>页内偏移 = ${tex(`\\log_2 ${s.page} = ${off}`)} 位；虚页号 ${tex(`${s.va}-${off}=${vpnW}`)} 位；页框号 ${tex(`${s.pa}-${off}=${ppnW}`)} 位</li>
      ${s.tlbN||full?`<li>TLB ${full?'全相联：<b>没有组号</b>，标记 = 整个虚页号':`${s.tlbN} 项 ÷ ${s.tlbK} 路 = ${sets} 组 → 组号 ${tIdx} 位（虚页号低位），标记 ${vpnW-tIdx} 位`}</li>`:''}
      ${s.C&&s.B?`<li>Cache：块内 ${cOff} 位，${s.C/s.B/s.k} ${s.k==1?'行':'组'} → ${cIdx} 位，标记 ${s.pa-cIdx-cOff} 位</li>`:''}</ol>`;
    const a = parseNum(s.addr);
    if(s.addr && !isNaN(a)){
      const vpn = Math.floor(a / s.page), po = a % s.page, w = Math.ceil(vpnW/4);
      const PT = {}; s.pt.split(/\s+/).filter(Boolean).forEach(t=>{ const [v,p] = t.split(':'); PT[parseInt(v,16)] = p; });
      h += `<ol start="${s.C&&s.B?4:3}"><li>地址 ${esc(s.addr)}：虚页号 <b>${hexOf(vpn, w*4)}H</b>，页内偏移 <b>${hexOf(po, Math.ceil(off/4)*4)}H</b>${sets>1?`，TLB 组号 = 虚页号 mod ${sets} = <b>${vpn % sets}</b>`:''}</li>`;
      const p = PT[vpn];
      if(p===undefined) h += '<li class="muted">页表里没给这一页</li>';
      else if(p==='-') h += '<li class="badc">该页有效位 = 0 → <b>缺页</b></li>';
      else {
        const pa = parseInt(p,16) * s.page + po;
        h += `<li>页框号 ${p}H 拼上页内偏移 → 物理地址 <b>${hexOf(pa, Math.ceil(s.pa/4)*4)}H</b></li>`;
        if(s.C&&s.B){ const blk = Math.floor(pa / s.B), set = blk % (s.C/s.B/s.k), tag = Math.floor(blk / (s.C/s.B/s.k)); h += `<li>Cache ${s.k==1?'行':'组'}号 = <b>${set}</b>，标记 = <b>${hexOf(tag, Math.ceil((s.pa-cIdx-cOff)/4)*4)}H</b>（拿去和该${s.k==1?'行':'组'}里的标记比）</li>`; }
      }
      h += '</ol>';
    }
    el.innerHTML = h + '</div>';
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, VA_PRESETS[v]); } else s[k]=(k==='addr'||k==='pt'||(k==='tlbK'&&v==='full'))?v:+v; draw(); });
  draw();
};
})();

/* ================= 第4章 · 寻址方式、结构体存放（大小端 + 对齐）、扩展操作码 ================= */
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire, hexOf, parseNum} = window.__vizco;
const H = (v, d=4) => (((v % 2**32) + 2**32) % 2**32).toString(16).toUpperCase().padStart(d,'0') + 'H';
const hx = s => { s = String(s).trim().replace(/h$/i,''); return parseInt(s,16); };

/* ---------- 寻址方式：同一组参数，各种方式算出来的 EA 和操作数 ---------- */
const AM_PRESETS = [
  {name:'2013-17 变址', mode:'ix', A:'2000', sbits:0, R:'1000', PC:'0', len:2, mem:'1000:2000 2000:3000 3000:4000'},
  {name:'2009-16 相对', mode:'rel', A:'06', sbits:8, R:'0', PC:'2000', len:2, mem:''},
  {name:'示例：先变址后间址', mode:'ixind', A:'0100', sbits:0, R:'0200', PC:'0', len:4, mem:'0300:5000 5000:1234'},
  {name:'2019-15 基址（偏移为负）', mode:'base', A:'FF12', sbits:16, R:'F0000000', PC:'0', len:4, mem:''},
];
const MODES = [
  ['imm','立即','操作数 = A', (p)=>({ea:null, v:p.A})],
  ['dir','直接','EA = A', (p)=>({ea:p.A})],
  ['ind','间接','EA = (A)', (p,m)=>({ea:m(p.A)})],
  ['reg','寄存器','操作数 = (R)', (p)=>({ea:null, v:p.R})],
  ['rind','寄存器间接','EA = (R)', (p)=>({ea:p.R})],
  ['rel','相对','EA = (PC) + A　（PC 已指向下一条）', (p)=>({ea:p.PC + p.len + p.As})],
  ['base','基址','EA = (BR) + A', (p)=>({ea:p.R + p.As})],
  ['ix','变址','EA = (IX) + A', (p)=>({ea:p.R + p.A})],
  ['ixind','先变址后间址','EA = ((IX) + A)', (p,m)=>({ea:m(p.R + p.A)})],
];
VIZ.amode = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, AM_PRESETS[pi]);
  function draw(){
    const A = hx(s.A)||0, sb = +s.sbits, As = sb && A >= 2**(sb-1) ? A - 2**sb : A;
    const p = {A, As, R:hx(s.R)||0, PC:hx(s.PC)||0, len:+s.len||0};
    const M = {}; s.mem.split(/\s+/).filter(Boolean).forEach(t=>{ const [a,v] = t.split(':'); M[hx(a)] = hx(v); });
    const m = a => a in M ? M[a] : NaN;
    const rows = MODES.map(([k,nm,f,fn])=>{ const r = fn(p, m); const v = r.v !== undefined ? r.v : (r.ea==null||isNaN(r.ea) ? NaN : m(r.ea)); return {k,nm,f,ea:r.ea,v}; });
    el.innerHTML = `<div class="vt">寻址方式对照 <small>同一条指令里的形式地址 A，换一种寻址方式，有效地址 EA 和操作数就不同</small></div>
    ${o.lite?'':presetBar(AM_PRESETS, pi)}
    ${params(el, o, `<label>形式地址 A <input name="A" value="${esc(s.A)}" style="width:80px">H，按 <input type="number" name="sbits" value="${s.sbits}" style="width:44px"> 位补码（0 = 无符号）</label>
      <label>寄存器 R / BR / IX <input name="R" value="${esc(s.R)}" style="width:90px">H</label>
      <label>本条指令地址 <input name="PC" value="${esc(s.PC)}" style="width:70px">H，长 <input type="number" name="len" value="${s.len}" style="width:44px"> 字节</label>
      <label>主存（地址:内容）<input name="mem" value="${esc(s.mem)}" style="width:260px"></label>`)}
    ${sb && As<0 ? `<p class="muted">A = ${esc(s.A)}H 按 ${sb} 位补码是负数：${As}（${'-'+H(-As)}）</p>` : ''}
    <div class="tscroll"><table class="t"><tr><th>方式</th><th>公式</th><th>EA</th><th>操作数</th></tr>${rows.map(r=>`<tr style="${r.k===s.mode?'background:var(--accent-bg);font-weight:600':''}"><td>${r.nm}</td><td>${r.f}</td><td style="font-family:var(--mono)">${r.ea==null?'—':isNaN(r.ea)?'?':H(r.ea)}</td><td style="font-family:var(--mono)">${isNaN(r.v)?'<span class="muted">（表里没给）</span>':H(r.v)}</td></tr>`).join('')}</table></div>
    <div class="calc">${(()=>{ const r = rows.find(x=>x.k===s.mode); if(!r) return ''; const ex = {
        ix:`EA = ${H(p.R)} + ${H(p.A)} = ${H(r.ea)}`,
        rel:`取指后 PC = ${H(p.PC)} + ${p.len} = ${H(p.PC+p.len)}；EA = ${H(p.PC+p.len)} ${p.As<0?'−':'+'} ${H(Math.abs(p.As))} = ${H(r.ea)}`,
        base:`EA = ${H(p.R,8)} ${p.As<0?'−':'+'} ${H(Math.abs(p.As))} = ${H(r.ea,8)}`,
        ixind:`先变址：${H(p.R)} + ${H(p.A)} = ${H(p.R+p.A)}；再间址：取该单元内容 ${isNaN(r.ea)?'?':H(r.ea)} 作为 EA`,
      }[r.k] || ''; return ex ? `<b>${r.nm}</b>：${ex}${isNaN(r.v)?'':'，操作数 = '+H(r.v)}` : ''; })()}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, AM_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 结构体 / 变量在主存中的字节分布：边界对齐 + 大小端 ---------- */
const SZ = {char:1, short:2, int:4, float:4, long:4, double:8, 'long long':8};
const LY_PRESETS = [
  {name:'2012-15', decl:'int a; char b; short c', base:'C008', idx:0, n:1, endian:'little', set:'a=00000111', find:''},
  {name:'2020-14', decl:'short x1; int x2', base:'2020FE00', idx:0, n:1, endian:'little', set:'x2=12340000', find:'34'},
  {name:'2025-15 数组第 1 个', decl:'int id; char name[10]; int salary', base:'0000A0B0', idx:1, n:2, endian:'little', set:'id=12345678', find:'56'},
  {name:'2016-14 double', decl:'double x', base:'00008040', idx:0, n:1, endian:'little', set:'x=1122334455667788', find:'22'},
  {name:'2019-15 大端', decl:'int x', base:'EFFFFF12', idx:0, n:1, endian:'big', set:'x=1234FF00', find:'00'},
];
function parseDecl(d){
  const out = [];
  d.split(/[;；]/).map(t=>t.trim()).filter(Boolean).forEach(t=>{
    const m = /^(unsigned\s+)?(long long|char|short|int|float|long|double)\s+(\w+)(?:\[(\d+)\])?$/.exec(t);
    if(m) out.push({name:m[3], size:SZ[m[2]], n:m[4]?+m[4]:1, type:m[2]});
  });
  let off = 0, al = 1;
  out.forEach(f=>{ off = Math.ceil(off / f.size) * f.size; f.off = off; off += f.size * f.n; al = Math.max(al, f.size); });
  return {fields:out, size:Math.ceil(off/al)*al, align:al};
}
VIZ.layout = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, LY_PRESETS[pi]);
  function draw(){
    const L = parseDecl(s.decl), base = hx(s.base)||0, n = Math.max(1, +s.n||1), idx = Math.min(+s.idx||0, n-1);
    let h = `<div class="vt">变量在主存里怎么放 <small>每个成员的起始地址是自身大小的倍数；整个结构体大小是最大成员的倍数</small></div>
    ${o.lite?'':presetBar(LY_PRESETS, pi)}
    ${params(el, o, `<label>成员 <input name="decl" value="${esc(s.decl)}" style="width:280px"></label>
      <label>首地址 <input name="base" value="${esc(s.base)}" style="width:90px">H</label>
      <label>数组长度 <input type="number" name="n" value="${n}" style="width:50px">，看第 <input type="number" name="idx" value="${idx}" style="width:44px"> 个</label>
      <label>${seg('endian', [['little','小端'],['big','大端']], s.endian)}</label>
      <label>赋值 <input name="set" value="${esc(s.set)}" style="width:200px"></label>
      <label>找字节 <input name="find" value="${esc(s.find)}" style="width:50px">H</label>`)}`;
    if(!L.fields.length){ el.innerHTML = h + '<div class="note warn"><span class="lbl">写法</span>如 short x1; int x2; char name[10]</div>'; return; }
    const start = base + idx * L.size, bytes = Array(L.size).fill(null);
    L.fields.forEach((f,fi)=>{ for(let i=0;i<f.size*f.n;i++) bytes[f.off+i] = {f:fi, nm:f.name}; });
    const [sn, sv] = s.set.split('='); const tf = L.fields.find(f=>f.name===(sn||'').trim());
    if(tf && sv){ const hs = sv.trim().replace(/h$/i,'').padStart(tf.size*2,'0').slice(-tf.size*2); for(let i=0;i<tf.size;i++){ const byte = hs.substr(i*2, 2).toUpperCase(); const pos = s.endian==='little' ? tf.size-1-i : i; bytes[tf.off+pos].v = byte; } }
    const per = L.size >= 8 ? 8 : 4, find = s.find.trim().toUpperCase();
    let found = null;
    h += `<div class="tscroll"><table class="t" style="font-family:var(--mono);font-size:12.5px">${[...Array(Math.ceil(L.size/per)).keys()].map(r=>`<tr><th>${hexOf(start + r*per, 32)}H</th>${[...Array(per).keys()].map(c=>{ const i = r*per+c; const b = bytes[i]; if(i>=L.size) return '<td></td>'; if(b && b.v===find && find) found = start+i; return `<td style="${b?`background:color-mix(in srgb, ${U.palette[b.f%8]} 22%, transparent)`:'color:var(--ink3)'};${b&&b.v===find&&find?'outline:2px solid var(--bad);':''}"><div style="font-size:11px;color:var(--ink3)">+${i}</div>${b?`${esc(b.nm)}${b.v?`<div><b>${b.v}</b></div>`:''}`:'空'}</td>`; }).join('')}</tr>`).join('')}</table></div>
    <div class="calc"><ol>
      ${L.fields.map(f=>`<li>${esc(f.type)} ${esc(f.name)}${f.n>1?`[${f.n}]`:''}：偏移 ${f.off}${f.size>1&&f.off>0?`（对齐到 ${f.size} 的倍数）`:''}，占 ${f.size*f.n} 字节</li>`).join('')}
      <li>结构体大小 = ${L.size}（最大成员 ${L.align} 字节的倍数）${n>1?`；第 ${idx} 个元素首地址 = ${hexOf(base,32)}H + ${idx}×${L.size} = <b>${hexOf(start,32)}H</b>`:''}</li>
      ${tf?`<li>${s.endian==='little'?'小端：<b>低位字节放低地址</b>':'大端：<b>高位字节放低地址</b>'}</li>`:''}
      ${found!=null?`<li>${find}H 在 <b>${hexOf(found,32)}H</b></li>`:''}
    </ol></div>`;
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, LY_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

/* ---------- 扩展操作码：每种格式还能剩多少编码 ---------- */
const OP_PRESETS = [
  {name:'2022-19', L:16, a:6, list:'2:12 1:254 0:?'},
  {name:'经典 16 位 4 位地址', L:16, a:4, list:'3:15 2:15 1:15 0:?'},
];
VIZ.opcode = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, OP_PRESETS[pi]);
  function draw(){
    const L = +s.L, a = +s.a;
    const lv = s.list.split(/\s+/).filter(Boolean).map(t=>{ const [k,n] = t.split(':'); return {k:+k, n:n==='?'?null:+n}; }).sort((x,y)=>y.k-x.k);
    let rows = [], cap = null, prevK = null, err = '';
    lv.forEach((x,i)=>{
      const opBits = L - x.k*a;
      if(i===0) cap = 2**opBits; else cap = cap * 2**((prevK - x.k)*a);
      const used = x.n==null ? cap : x.n;
      if(used > cap) err = `${x.k} 地址指令要 ${used} 条，但只剩 ${cap} 个编码`;
      rows.push({k:x.k, opBits, cap, used, q:x.n==null, left:cap-used});
      cap = cap - used; prevK = x.k;
    });
    el.innerHTML = `<div class="vt">扩展操作码 <small>地址多的先用；每少一个地址字段，剩下的每个编码就能再分出 2<sup>${a}</sup> 个</small></div>
    ${o.lite?'':presetBar(OP_PRESETS, pi)}
    ${params(el, o, `<label>指令长 <input type="number" name="L" value="${L}" style="width:50px"> 位</label>
      <label>地址码 <input type="number" name="a" value="${a}" style="width:50px"> 位</label>
      <label>各格式（地址数:条数，? = 求最多）<input name="list" value="${esc(s.list)}" style="width:200px"></label>`)}
    <div class="tscroll"><table class="t"><tr><th>格式</th><th>操作码位数</th><th>可用编码</th><th>用掉</th><th>留给下一级</th></tr>${rows.map(r=>`<tr${r.q?' style="background:var(--accent-bg);font-weight:600"':''}><td>${r.k} 地址</td><td>${r.opBits}</td><td>${r.cap}</td><td>${r.q?`<b>${r.used}</b>（最多）`:r.used}</td><td>${r.left} ${r!==rows[rows.length-1]?`× 2<sup>${a}</sup>`:''}</td></tr>`).join('')}</table></div>
    ${err?`<div class="note warn">${esc(err)}</div>`:''}
    <div class="calc">${rows.length>1?tex(`\\text{最后一级最多} = 2^{${L}} - ${rows.slice(0,-1).map(r=>`${r.used}\\times 2^{${r.k*a}}`).join(' - ')} = ${rows[rows.length-1].cap}`):''}</div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, OP_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};
})();

/* ================= 第5章 · 五段流水线时空图（数据冒险、转发、分支阻塞） ================= */
(function(){
const {esc, seg, params} = U;
const {presetBar, wire} = window.__vizco;
const PP_PRESETS = [
  {name:'2012-44 x=a+b', fwd:'no', same:'no', bst:0, code:'LOAD R1 ← [a]\nLOAD R2 ← [b]\nADD R2 ← R1,R2\nSTORE - ← R2,[x]'},
  {name:'2012-44 x=x*2+a', fwd:'no', same:'no', bst:0, code:'LOAD R1 ← [x]\nLOAD R2 ← [a]\nSHL R1 ← R1\nADD R2 ← R1,R2\nSTORE - ← R2,[x]'},
  {name:'2019-18', fwd:'no', same:'no', bst:0, code:'add s2 ← s1,s0\nload s3 ← t2\nadd s2 ← s2,s3\nstore - ← s2,t2'},
  {name:'2023-19 转发', fwd:'yes', same:'yes', bst:3, code:'add s2 ← s1,s0\nload s3 ← s2\nbeq - ← t2,s3\naddi t2 ← t2'},
  {name:'2014-44 循环体', fwd:'no', same:'no', bst:3, code:'sll R4 ← R2\nadd R4 ← R4,R3\nload R5 ← R4\nadd R1 ← R1,R5\nadd R2 ← R2\nbne - ← R2,R6\nsll R4 ← R2'},
];
function parse(code){
  return code.split('\n').map(l=>l.trim()).filter(Boolean).map((l,i)=>{
    const m = /^(\S+)\s+(\S+)\s*(?:←|<-|=)\s*(.*)$/.exec(l) || [null, l.split(/\s+/)[0], '-', ''];
    const op = m[1], dst = m[2]==='-'?null:m[2];
    const src = m[3].split(/[,，\s]+/).map(s=>s.trim()).filter(s=>s && !/^\[.*\]$/.test(s) && !/^-?\d+$/.test(s));
    const kind = /^(load|lw|lb|lh)$/i.test(op) ? 'load' : /^(store|sw|sb|sh)$/i.test(op) ? 'store' : /^(b|beq|bne|blt|bge|jmp|j|jle|jge)\w*$/i.test(op) ? 'branch' : 'alu';
    return {i, op, dst, src, kind, text:l};
  });
}
function schedule(I, fwd, same, bst){
  const S = [];
  I.forEach((x, k)=>{
    const p = S[k-1];
    let ifS = p ? p.idS : 1; const base = ifS;
    const br = S.slice(0,k).reverse().find(q=>q.kind==='branch');
    if(br && bst>0 && br===p) ifS = Math.max(ifS, br.idE + bst);
    let idS = Math.max(ifS + 1, p ? p.idE + 1 : 2);
    let need = idS, why = [];
    x.src.forEach(r=>{
      const w = S.slice().reverse().find(q=>q.dst===r); if(!w) return;
      let t;
      if(fwd){ t = (w.kind==='load' ? w.m : w.ex) ; /* 结果在该段末尾可转发，下一拍 EX 用 → ID 最晚在 t 结束 */ }
      else t = same ? w.wb : w.wb + 1;
      if(t > need){ need = t; }
      if(t >= idS) why.push({r, from:w, t});
    });
    const idE = Math.max(idS, need);
    const ex = Math.max(idE + 1, p ? p.ex + 1 : 0), m = ex + 1, wb = m + 1;
    S.push(Object.assign({}, x, {brWait: ifS - base, ifS, idS, idE, ex, m, wb, why, ifStall: idS - ifS - 1, idStall: idE - idS}));
  });
  return S;
}
VIZ.pipe = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, PP_PRESETS[pi]);
  function draw(){
    const I = parse(s.code), fwd = s.fwd==='yes', same = s.same==='yes', bst = +s.bst||0;
    const S = schedule(I, fwd, same, bst), T = S.length ? S[S.length-1].wb : 0;
    const cell = (q, t)=>{
      if(t>=q.ifS && t<q.idS) return [t===q.ifS?'IF':'IF', t>q.ifS];
      if(t>=q.idS && t<=q.idE) return ['ID', t<q.idE && q.idStall>0];
      if(t===q.ex) return ['EX']; if(t===q.m) return ['M']; if(t===q.wb) return ['WB'];
      return null;
    };
    const col = {IF:'var(--c0)', ID:'var(--c1)', EX:'var(--c2)', M:'var(--c3)', WB:'var(--c4)'};
    el.innerHTML = `<div class="vt">五段流水线时空图 <small>浅色格 = 被阻塞（原地等待）的时钟周期</small></div>
    ${o.lite?'':presetBar(PP_PRESETS, pi)}
    ${params(el, o, `<label>转发（旁路）${seg('fwd', [['no','无'],['yes','有']], s.fwd)}</label>
      <label>同一寄存器同周期先写后读 ${seg('same', [['no','不行'],['yes','可以']], s.same)}</label>
      <label>分支后阻塞 <input type="number" name="bst" value="${s.bst}" style="width:44px"> 个周期</label>
      <label style="flex-basis:100%">指令（每行：操作 目的 ← 源1,源2；无目的写 -）<textarea name="code" rows="${Math.max(4, I.length)}" style="width:100%;font-family:var(--mono)">${esc(s.code)}</textarea></label>`)}
    <div class="tscroll"><table class="t" style="font-size:12px;text-align:center"><tr><th style="text-align:left">指令</th>${[...Array(T).keys()].map(t=>`<th>${t+1}</th>`).join('')}</tr>
    ${S.map(q=>`<tr><td style="text-align:left;white-space:nowrap;font-family:var(--mono)">I${q.i+1} ${esc(q.op)}</td>${[...Array(T).keys()].map(t=>{ const c = cell(q, t+1); return c?`<td style="background:${col[c[0]]};color:#fff;${c[1]?'opacity:.35':''}">${c[0]}</td>`:'<td></td>'; }).join('')}</tr>`).join('')}</table></div>
    <div class="calc"><ol>
      ${S.filter(q=>q.idStall>0||q.ifStall>0||q.brWait>0).map(q=>`<li>I${q.i+1}：${[q.brWait>0?`前一条是分支，阻塞 ${bst} 拍后才取指`:'', q.ifStall>0?'前一条卡在 ID，本条只能停在 IF':'', q.why.length?q.why.map(w=>`要读 ${esc(w.r)}（I${w.from.i+1} 写，${fwd?(w.from.kind==='load'?'load 在 M 段末才拿到数据':'EX 段末可转发'):'WB 在第 '+w.from.wb+' 拍'+(same?'，同拍可读':'，下一拍才能读')}）`).join('；')+` → ID 等到第 ${q.idE} 拍`:''].filter(Boolean).join('；')}</li>`).join('') || '<li>没有阻塞</li>'}
      <li>共 <b>${T}</b> 个时钟周期（无阻塞时 ${S.length ? 5 + S.length - 1 : 0} 个）</li>
    </ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, PP_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};
})();

/* ================= 第6章 · 总线带宽与总线事务时间 ================= */
(function(){
const {esc, seg, params, tex} = U;
const {presetBar, wire, fmt} = window.__vizco;
const BUS_PRESETS = [
  {name:'2009-20', mode:'bw', w:32, f:10, n:0.5, ch:1, dup:1},
  {name:'2014-19 双沿', mode:'bw', w:32, f:66, n:2, ch:1, dup:1},
  {name:'2019-19 三通道', mode:'bw', w:64, f:1333, n:1, ch:3, dup:1},
  {name:'2020-19 QPI', mode:'bw', w:16, f:2400, n:2, ch:1, dup:2},
  {name:'2024-20', mode:'bw', w:64, f:420, n:2, ch:1, dup:1},
  {name:'2025-20 工作频率', mode:'bw', w:64, f:1333, n:1, ch:1, dup:1},
  {name:'2012-19 突发写', mode:'tx', w:32, f:100, size:16, prep:0, burst:'yes'},
  {name:'2023-20 无突发读', mode:'tx', w:64, f:1000, size:32, prep:6, burst:'no'},
];
const num = v => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
VIZ.bus = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, BUS_PRESETS[pi]);
  function draw(){
    let ctl, out;
    if(s.mode==='bw'){
      const w = num(s.w), f = num(s.f), n = num(s.n), ch = num(s.ch)||1, dup = num(s.dup)||1;
      const per = f * n, B = w / 8, bw = per * B * ch * dup;   // MB/s
      ctl = `<label>总线宽度 <input type="number" name="w" value="${s.w}" style="width:56px"> 位</label>
        <label>时钟频率 <input type="number" name="f" value="${s.f}" style="width:64px"> MHz</label>
        <label>每个时钟周期传 <input type="number" name="n" value="${s.n}" step="0.5" style="width:48px"> 次</label>
        <label>通道数 <input type="number" name="ch" value="${s.ch}" style="width:40px"></label>
        <label>方向 ${seg('dup', [['1','单向/半双工'],['2','全双工 ×2']], String(s.dup))}</label>`;
      out = `<div class="calc"><ol>
        <li>每秒传送次数 = 时钟频率 × 每周期次数 = ${fmt(f)}M × ${fmt(n)} = <b>${fmt(per)}M 次/秒</b>（即工作频率）</li>
        <li>每次传送 ${fmt(w)} 位 = <b>${fmt(B)} B</b></li>
        <li>带宽 = ${fmt(per)}M × ${fmt(B)} B${ch>1?` × ${ch} 通道`:''}${dup>1?' × 2 方向':''} = <b>${bw>=1000?fmt(bw/1000)+' GB/s':fmt(bw)+' MB/s'}</b></li>
      </ol></div>`;
    } else {
      const w = num(s.w), f = num(s.f), size = num(s.size), prep = num(s.prep), burst = s.burst==='yes';
      const T = 1000 / f, k = Math.ceil(size * 8 / w);
      const tot = burst ? T + prep + k * T : k * (T + prep + T);
      ctl = `<label>总线宽度 <input type="number" name="w" value="${s.w}" style="width:56px"> 位</label>
        <label>时钟频率 <input type="number" name="f" value="${s.f}" style="width:64px"> MHz</label>
        <label>传送数据量 <input type="number" name="size" value="${s.size}" style="width:48px"> B</label>
        <label>主存准备一个数据 <input type="number" name="prep" value="${s.prep}" style="width:48px"> ns</label>
        <label>突发传送 ${seg('burst', [['yes','支持'],['no','不支持']], s.burst)}</label>`;
      const row = (lab, t, cls) => `<span class="f-tag" style="display:inline-block;padding:2px 6px;margin:1px;${cls}">${lab} ${fmt(t)}ns</span>`;
      const bar = burst
        ? row('地址', T, '') + (prep ? row('准备', prep, 'opacity:.6') : '') + Array.from({length:k}, (_, i)=>row('数据'+(i+1), T, '')).join('')
        : Array.from({length:k}, (_, i)=>row('地址', T, '') + (prep ? row('准备', prep, 'opacity:.6') : '') + row('数据'+(i+1), T, '')).join('<br>');
      out = `<div style="margin:8px 0;line-height:2">${bar}</div><div class="calc"><ol>
        <li>时钟周期 ${tex(`T = 1000 / ${fmt(f)} = ${fmt(T)}`)} ns；共 ${fmt(size)}B ÷ ${fmt(w/8)}B = <b>${k}</b> 次数据</li>
        <li>${burst ? `突发：只送 1 次地址，数据连续传 → ${fmt(T)} + ${fmt(prep)} + ${k} × ${fmt(T)}` : `不突发：每个数据都要“送地址 + 准备 + 传数据” → ${k} × (${fmt(T)} + ${fmt(prep)} + ${fmt(T)})`} = <b>${fmt(tot)} ns</b></li>
      </ol></div>`;
    }
    el.innerHTML = `<div class="vt">总线计算器 <small>${s.mode==='bw'?'带宽 = 每秒传送次数 × 每次字节数':'一次总线事务要多久'}</small></div>
      ${o.lite?'':presetBar(BUS_PRESETS, pi)}
      ${params(el, o, `<label>算什么 ${seg('mode', [['bw','带宽'],['tx','事务时间']], s.mode)}</label>${ctl}`)}
      ${out}`;
  }
  wire(el, (k, v)=>{
    if(k==='__preset'){ pi=v; s=Object.assign({}, BUS_PRESETS[v]); }
    else if(k==='mode' && v!==s.mode){ const d = BUS_PRESETS.find(p=>p.mode===v); s = Object.assign({}, d); }
    else s[k]=v;
    draw();
  });
  draw();
};
})();

/* ================= 第7章 · 中断屏蔽字、I/O 方式的 CPU 开销 ================= */
(function(){
const {esc, seg, params, tex} = U;
const {presetBar, wire, fmt} = window.__vizco;

const MK_PRESETS = [
  {name:'2011-21', n:5, order:'L4,L0,L2,L1,L3', ask:'1'},
  {name:'处理顺序 = 响应顺序', n:4, order:'L0,L1,L2,L3', ask:'2'},
  {name:'示例 L1>L3>L0>L2', n:4, order:'L1,L3,L0,L2', ask:'0'},
];
VIZ.mask = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, MK_PRESETS[pi]);
  function draw(){
    const n = Math.max(2, Math.min(8, +s.n || 4));
    const ord = s.order.split(/[,，\s>→]+/).map(x=>parseInt(x.replace(/\D/g,''))).filter(x=>x>=0 && x<n);
    const ok = ord.length===n && new Set(ord).size===n;
    const rank = {}; ord.forEach((l, k)=>rank[l]=k);   // 越小越优先
    const ask = +s.ask;
    const bits = i => [...Array(n).keys()].reverse().map(j=>rank[j] >= rank[i] ? 1 : 0);
    el.innerHTML = `<div class="vt">中断屏蔽字 <small>屏蔽位 = 1 表示“我在处理时，不让它打断我”</small></div>
      ${o.lite?'':presetBar(MK_PRESETS, pi)}
      ${params(el, o, `<label>中断级数 <input type="number" name="n" value="${s.n}" min="2" max="8" style="width:44px"></label>
        <label>处理优先级（高 → 低）<input name="order" value="${esc(s.order)}" style="width:160px"></label>
        <label>看哪一级 <input type="number" name="ask" value="${s.ask}" min="0" max="${n-1}" style="width:44px"></label>`)}
      ${ok ? `<div class="tscroll"><table class="t" style="text-align:center"><tr><th>正在处理</th>${[...Array(n).keys()].reverse().map(j=>`<th>M${j}</th>`).join('')}<th>屏蔽字</th></tr>
        ${ord.map(i=>`<tr${i===ask?' style="outline:2px solid var(--c1)"':''}><td>L${i}</td>${bits(i).map(b=>`<td${b?' style="background:var(--c3);color:#fff"':''}>${b}</td>`).join('')}<td><b>${bits(i).join('')}</b></td></tr>`).join('')}</table></div>
        <div class="calc"><ol>
          <li>L${ask} 的处理优先级排第 ${rank[ask]+1}：比它<b>高</b>的 ${ord.slice(0, rank[ask]).map(x=>'L'+x).join('、')||'（无）'} 可以打断它 → 对应位填 0</li>
          <li>它自己 L${ask}，以及比它低的 ${ord.slice(rank[ask]+1).map(x=>'L'+x).join('、')||'（无）'} → 对应位填 1</li>
          <li>按 M${n-1}…M0 的顺序写出：<b>${bits(ask).join('')}</b></li>
        </ol></div>` : `<div class="note warn">处理优先级要把 L0～L${n-1} 每级恰好写一次</div>`}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, MK_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};

const IO_PRESETS = [
  {name:'2009-43 (1) 中断', mode:'int', f:500, rate:0.5, unit:4, cyc:100},
  {name:'2009-43 (2) DMA', mode:'dma', f:500, rate:5, unit:5000, cyc:500},
  {name:'2018-43 (1) 查询', mode:'poll', f:500, rate:2, unit:4, cyc:40},
  {name:'2018-43 (2) 中断', mode:'int', f:500, rate:40, unit:4, cyc:400},
  {name:'2018-43 (3) DMA', mode:'dma', f:500, rate:40, unit:1000, cyc:500},
  {name:'2019-21', mode:'int', f:1000, rate:0.05, unit:4, cyc:1000},
];
const num = v => { const x = parseFloat(v); return isFinite(x) ? x : 0; };
VIZ.iocost = function(el, o){
  let pi = o.preset ?? 0, s = Object.assign({}, IO_PRESETS[pi]);
  function draw(){
    const f = num(s.f), rate = num(s.rate), unit = num(s.unit), cyc = num(s.cyc);
    const per = unit / (rate * 1e6), times = rate * 1e6 / unit, used = times * cyc, pct = used / (f * 1e6) * 100;
    const tEvt = cyc / (f * 1e6);
    const name = {poll:'查询', int:'中断', dma:'DMA'}[s.mode];
    const unitName = s.mode==='dma' ? '数据块' : '缓冲寄存器';
    const late = s.mode!=='dma' && tEvt > per;
    const T = x => x>=1e-3 ? fmt(x*1e3)+' ms' : x>=1e-6 ? fmt(x*1e6)+' μs' : fmt(x*1e9)+' ns';
    const big = x => x>=1e6 ? fmt(x/1e6)+'M' : x>=1e3 ? fmt(x/1e3)+'K' : fmt(x);
    el.innerHTML = `<div class="vt">I/O 方式的 CPU 开销 <small>占比 = 每秒次数 × 每次周期数 ÷ 主频</small></div>
      ${o.lite?'':presetBar(IO_PRESETS, pi)}
      ${params(el, o, `<label>方式 ${seg('mode', [['poll','程序查询'],['int','中断'],['dma','DMA']], s.mode)}</label>
        <label>主频 <input type="number" name="f" value="${s.f}" style="width:60px"> MHz</label>
        <label>设备速率 <input type="number" name="rate" value="${s.rate}" step="any" style="width:60px"> MB/s</label>
        <label>每次传 <input type="number" name="unit" value="${s.unit}" style="width:60px"> B（${unitName}）</label>
        <label>每次 CPU 开销 <input type="number" name="cyc" value="${s.cyc}" style="width:60px"> 个时钟周期</label>`)}
      <div class="calc"><ol>
        <li>每准备好 ${fmt(unit)}B 需 ${tex(`${fmt(unit)}\\,\\text{B} / ${fmt(rate)}\\,\\text{MB/s}`)} = <b>${T(per)}</b>${s.mode==='poll'?'（最长查询间隔）':''}</li>
        <li>每秒${name}次数 = ${tex(`${fmt(rate)}\\,\\text{M} / ${fmt(unit)}`)} = <b>${big(times)}</b> 次</li>
        <li>每秒 CPU 花在这台设备上 ${big(times)} × ${fmt(cyc)} = <b>${big(used)}</b> 个时钟周期</li>
        <li>占比 = ${big(used)} ÷ ${fmt(f)}M = <b>${fmt(pct)}%</b>${pct>100?' <span class="badc">超过 100%，CPU 根本忙不过来</span>':''}</li>
        ${s.mode!=='dma'?`<li>每次${name}耗时 ${fmt(cyc)} ÷ ${fmt(f)}M = ${T(tEvt)} ${late?`<span class="badc">&gt; 准备一个数据的 ${T(per)} → 来不及，会丢数据，不能用${name}方式</span>`:`<span class="okc">≤ ${T(per)}，来得及</span>`}</li>`:''}
      </ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi=v; s=Object.assign({}, IO_PRESETS[v]); } else s[k]=v; draw(); });
  draw();
};
})();
