/* 计算机网络的图解 + 题图（CNFIG）。每个图只画该知识点考场上真正要算 / 要看的东西。 */
'use strict';
(function(){
const {esc, tex, seg, params} = U;
const {presetBar, wire, fmt, fmtT} = window.__vizco;
const clone = o => JSON.parse(JSON.stringify(o));
const tw = s => [...String(s)].reduce((a,c)=>a+(c.charCodeAt(0)>255?12:6.6),0);
const T = (x,y,s,a='middle',cls='') => `<text x="${(+x).toFixed(1)}" y="${(+y).toFixed(1)}" text-anchor="${a}"${cls?` class="${cls}"`:''}>${esc(s)}</text>`;
const stepBar = (cur, max) => `<div class="stepbar"><button data-step="-1"${cur<=0?' disabled':''}>◀ 上一步</button><span>第 <b>${cur}</b> / ${max} 步</span><button data-step="1"${cur>=max?' disabled':''}>下一步 ▶</button><button data-step="0">重置</button></div>`;
const stepTo = (cur, d, max) => d===0 ? 0 : Math.max(0, Math.min(max, cur+d));
const num = v => { const x = parseFloat(v); return isFinite(x) ? x : 0; };

/* ================= 题图：拓扑图 + 时序图 ================= */
const CNFIG = window.CNFIG = {};
function wrap(w, h, svg, note){
  return `<div class="cnfig"><svg viewBox="0 0 ${w} ${h}" style="max-width:${w}px">${svg}</svg>${note?`<div class="cnnote">${(Array.isArray(note)?note:[note]).map(U.inl).join('<br>')}</div>`:''}</div>`;
}
/* g = {w,h, n:{key:{x,y,t,n?,s?:[...],lp?}}, l:[[a,b,mid,{a,b,d,at,bt}]], note}
   t: host | srv | router | sw | hub | ap | cloud | net | txt */
CNFIG.topo = function(g){
  const N = g.n, w = g.w||640, h = g.h||260;
  let s = '';
  for(const l of g.l||[]){
    const A = N[l[0]], B = N[l[1]], o = l[3]||{};
    if(!A || !B) continue;
    s += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" class="ln${o.d?' d':''}"/>`;
    const dx = B.x-A.x, dy = B.y-A.y, L = Math.hypot(dx,dy)||1, nx = -dy/L*9, ny = dx/L*9;
    const side = o.side||1;
    if(l[2]) s += T((A.x+B.x)/2+(o.mo?nx*side:0), (A.y+B.y)/2+4+(o.mo?ny*side:0), l[2], 'middle', 'h lk');
    if(o.a) s += T(A.x+dx*(o.at||.28)+nx*side, A.y+dy*(o.at||.28)+ny*side+4, o.a, 'middle', 'h ip');
    if(o.b) s += T(B.x-dx*(o.bt||.28)+nx*side, B.y-dy*(o.bt||.28)+ny*side+4, o.b, 'middle', 'h ip');
  }
  for(const [k, v] of Object.entries(N)){
    const name = v.n ?? k, x = v.x, y = v.y, t = v.t||'host';
    let hw = 15, hh = 10, lines = [...(v.s||[])];
    if(t==='router'){ hw = hh = 17; s += `<circle cx="${x}" cy="${y}" r="17" class="nd rt"/>`+T(x, y+4, name, 'middle', 'nm'); }
    else if(t==='host'){ s += `<rect x="${x-15}" y="${y-10}" width="30" height="20" rx="3" class="nd"/><line x1="${x-7}" y1="${y+13}" x2="${x+7}" y2="${y+13}" class="ln"/>`; hh = 13; lines.unshift(name); }
    else if(t==='srv'){ s += `<rect x="${x-11}" y="${y-15}" width="22" height="30" rx="2" class="nd"/><line x1="${x-6}" y1="${y-7}" x2="${x+6}" y2="${y-7}" class="ln"/><line x1="${x-6}" y1="${y-1}" x2="${x+6}" y2="${y-1}" class="ln"/>`; hw = 11; hh = 15; lines.unshift(name); }
    else if(t==='txt'){ s += T(x, y+4, name, 'middle', 'h'); hh = 6; hw = tw(name)/2; }
    else if(t==='cloud'){ hw = Math.max(40, tw(name)/2+14); hh = 16; s += `<ellipse cx="${x}" cy="${y}" rx="${hw}" ry="16" class="nd cl"/>`+T(x, y+4, name, 'middle', 'nm'); }
    else { const W = Math.max(44, tw(name)+14); hw = W/2; hh = 11;
      s += `<rect x="${x-hw}" y="${y-11}" width="${W}" height="22" rx="${t==='ap'?11:t==='net'?7:3}" class="nd ${t}"/>`+T(x, y+4, name, 'middle', 'nm'); }
    const lp = v.lp||'b';
    lines.forEach((ln, i)=>{
      if(lp==='b') s += T(x, y+hh+13+i*13, ln, 'middle', 'h'+(i||t!=='host'&&t!=='srv'?' ip':''));
      else if(lp==='t') s += T(x, y-hh-6-(lines.length-1-i)*13, ln, 'middle', 'h'+(i||t!=='host'&&t!=='srv'?' ip':''));
      else { const yy = y+4-(lines.length-1)*6.5+i*13;
        s += T(lp==='r'?x+hw+5:x-hw-5, yy, ln, lp==='r'?'start':'end', 'h'+(i||t!=='host'&&t!=='srv'?' ip':'')); }
    });
  }
  return wrap(w, h, s, g.note);
};
/* g = {w,h, lanes:[{n,x}], msgs:[{f,t,y0,y1,lab,lost,lt}], marks:[{lane,y,lab,side}], spans:[{lane,y0,y1,lab,side}], note} */
CNFIG.seq = function(g){
  const w = g.w||520, h = g.h||300, X = g.lanes.map(l=>l.x);
  let s = `<defs><marker id="cna" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L8,4 L0,8 z" class="ah"/></marker></defs>`;
  g.lanes.forEach(l=>{ s += T(l.x, 15, l.n, 'middle', 'nm')+`<line x1="${l.x}" y1="22" x2="${l.x}" y2="${h-6}" class="lane"/>`; });
  for(const m of g.msgs||[]){
    const x0 = X[m.f], x1 = X[m.t], y0 = m.y0, y1 = m.y1;
    if(m.lost){ const r = m.lost===true?.55:m.lost, xm = x0+(x1-x0)*r, ym = y0+(y1-y0)*r;
      s += `<line x1="${x0}" y1="${y0}" x2="${xm}" y2="${ym}" class="ms"/>`+T(xm, ym+5, '✕', 'middle', 'bad')+T(xm+(x1>x0?14:-14), ym+5, '丢失', x1>x0?'start':'end', 'h bad'); }
    else s += `<line x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" class="ms${m.d?' d':''}" marker-end="url(#cna)"/>`;
    if(m.lab){ const r = m.lt ?? (m.lost?.25:.5), xl = x0+(x1-x0)*r, yl = y0+(y1-y0)*r; s += T(xl, yl-5, m.lab, 'middle', 'h'); }
  }
  for(const k of g.marks||[]){ const x = X[k.lane], left = (k.side||'l')==='l';
    s += `<line x1="${x-5}" y1="${k.y}" x2="${x+5}" y2="${k.y}" class="ln"/>`+T(left?x-9:x+9, k.y+4, k.lab, left?'end':'start', 'h'); }
  for(const k of g.spans||[]){ const x = X[k.lane]+((k.side||'l')==='l'?-12:12), left = (k.side||'l')==='l';
    s += `<path d="M${x+(left?4:-4)},${k.y0} H${x} V${k.y1} H${x+(left?4:-4)}" class="ln" fill="none"/>`+T(left?x-4:x+4, (k.y0+k.y1)/2+4, k.lab, left?'end':'start', 'h ip'); }
  return wrap(w, h, s, g.note);
};
/* 2016 年第 33～41 题共用的网络图 */
CNFIG.y2016 = () => CNFIG.topo({w:680, h:340,
  n:{
    S:{x:40, y:50, t:'srv', n:'Web 服务器 S', s:['130.18.10.1']},
    Internet:{x:160, y:50, t:'cloud'},
    R1:{x:300, y:50, t:'router'},
    R2:{x:300, y:165, t:'router', s:['NAT'], lp:'r'},
    R3:{x:480, y:165, t:'router'},
    N2:{x:610, y:165, t:'net', n:'201.1.2.0/25'},
    N1:{x:150, y:165, t:'net', n:'201.1.1.0/24'},
    DNS:{x:40, y:165, t:'srv', n:'DNS 服务器', s:['201.1.1.1']},
    Switch:{x:240, y:240, t:'sw'},
    Hub:{x:450, y:240, t:'hub'},
    H1:{x:180, y:290, s:['192.168.3.2']}, H2:{x:270, y:290, s:['192.168.3.3']},
    H3:{x:410, y:290, s:['192.168.3.251']}, H4:{x:500, y:290, s:['192.168.3.252']},
  },
  l:[['S','Internet'],['Internet','R1'],['R1','R2','',{a:'201.1.3.9',b:'L0'}],['R2','R3','',{a:'L1',b:'201.1.3.1'}],['R1','R3'],['R3','N2'],
     ['R2','N1','',{a:'E0'}],['N1','DNS'],['R2','Switch','',{a:'E1  192.168.3.254',at:.45}],['Switch','H1'],['Switch','H2'],['Switch','Hub'],['Hub','H3'],['Hub','H4']],
  note:'R1～R3 是路由器；Switch 为 100BaseT 交换机；Hub 为 100BaseT 集线器；主机 H1～H4 的默认域名服务器均配置为 201.1.1.1'});

/* ================= 第1章 · 分层：设备工作到哪层 / 封装开销 ================= */
const L5 = ['物理层','数据链路层','网络层','传输层','应用层'];
const L7 = ['物理层','数据链路层','网络层','传输层','会话层','表示层','应用层'];
const DEV = [['主机 A',99],['集线器',1],['交换机',2],['路由器',3],['主机 B',99]];
const DEVSAY = [
  '发送方：应用数据自上而下每层加首部（封装），到物理层变成比特流',
  '集线器只认比特：把信号再生后从**其他所有端口**发出（物理层，不隔离冲突域）',
  '交换机拆到**帧**：看目的 MAC 查交换表转发（链路层，隔离冲突域，不隔离广播域）',
  '路由器拆到**分组**：看目的 IP 查路由表，换上新的帧首部再发（网络层，隔离广播域）',
  '接收方：自下而上逐层去首部（解封装），按端口号交给应用进程',
];
const LP = [
  {name:'设备工作到哪层（2016-33）', mode:'path', model:5},
  {name:'OSI 七层（2019-33）', mode:'path', model:7},
  {name:'2017-33 封装开销', mode:'encap', D:400, n:5, h:20, hn:'表示层,会话层,传输层,网络层,数据链路层'},
  {name:'2021-39 UDP', mode:'encap', D:12, n:1, h:8, hn:'UDP 首部'},
  {name:'2021-39 TCP', mode:'encap', D:12, n:1, h:20, hn:'TCP 首部（最短）'},
];
VIZ.layers = function(el, o){
  let pi = o.preset ?? 0, s = clone(LP[pi]), st = 0;
  function draw(){
    let h = '';
    if(s.mode==='path'){
      const names = s.model==7?L7:L5, n = names.length, cw = 92, gap = 36, lh = 22, top = 28;
      const xs = DEV.map((d,i)=>14+i*(cw+gap)), W = xs[4]+cw+14, yb = top+n*lh+8, Hh = yb+12;
      let svg = '';
      DEV.forEach((d,i)=>{
        const tp = Math.min(d[1], n);
        svg += T(xs[i]+cw/2, 16, d[0], 'middle', 'nm'+(i===st?' acc':''));
        names.forEach((nm,j)=>{ const y = top+(n-1-j)*lh;
          svg += `<rect x="${xs[i]}" y="${y}" width="${cw}" height="${lh-3}" rx="3" class="${j<tp?'lyon':'lyoff'}${i===st&&j<tp?' cur':''}"/>`+T(xs[i]+cw/2, y+lh/2+2, nm, 'middle', j<tp?'':'dim'); });
      });
      const yT = i => top+(n-Math.min(DEV[i][1],n))*lh+8;
      let pts = [[xs[0]+cw+6, yT(0)], [xs[0]+cw+6, yb]];
      for(let i=1;i<4;i++) pts.push([xs[i]-6, yb],[xs[i]-6, yT(i)],[xs[i]+cw+6, yT(i)],[xs[i]+cw+6, yb]);
      pts.push([xs[4]-6, yb],[xs[4]-6, yT(4)]);
      svg += `<polyline points="${pts.map(p=>p.join(',')).join(' ')}" class="path"/>`;
      h += `<div class="vt">数据经过各设备时“拆”到第几层 <small>彩色 = 该设备用到的层；蓝线 = 数据走过的路径</small></div>
        ${o.lite?'':presetBar(LP, pi)}
        <div class="ctl">${seg('model', [[5,'五层（教学）'],[7,'OSI 七层']], s.model)}</div>
        <div class="cnfig"><svg viewBox="0 0 ${W} ${Hh}" style="max-width:${W}px">${svg}</svg></div>
        ${stepBar(st, 4)}
        <div class="calc"><ol><li><b>${DEV[st][0]}</b>：${U.inl(DEVSAY[st])}</li></ol></div>
        <table class="st"><tr><th>设备</th><th>最高层</th><th>隔离冲突域</th><th>隔离广播域</th></tr>
          <tr><td class="lbl">集线器 / 中继器</td><td>1 物理层</td><td>✗</td><td>✗</td></tr>
          <tr><td class="lbl">交换机 / 网桥</td><td>2 链路层</td><td>✓</td><td>✗</td></tr>
          <tr><td class="lbl">路由器</td><td>3 网络层</td><td>✓</td><td>✓</td></tr></table>`;
    } else {
      const D = num(s.D), n = Math.max(0, Math.round(num(s.n))), hd = num(s.h), tot = D+n*hd;
      const hn = String(s.hn||'').split(/[,，]/).map(x=>x.trim());
      const Wd = 520, sc = Wd/Math.max(tot,1);
      let rows = '';
      for(let k=0;k<=n;k++){
        const hdrs = Array.from({length:k}, (_,i)=>hn[k-1-i]||`首部${k-i}`);
        rows += `<div class="encrow"><span class="enclbl">${k?esc(hn[k-1]||`第 ${k} 次封装`):'应用数据'}</span><span class="encbar">${hdrs.map((x,i)=>`<i class="hd" style="width:${hd*sc}px;background:${U.palette[(k-1-i)%8]}" title="${esc(x)} ${hd}B"></i>`).join('')}<i class="dt" style="width:${D*sc}px">${D}B</i></span></div>`;
      }
      h += `<div class="vt">每层加一个首部，有效数据占比越来越小 <small>效率 = 数据 ÷ 最终 PDU 总长</small></div>
        ${o.lite?'':presetBar(LP, pi)}
        ${params(el, o, `<label>应用数据 <input type="number" name="D" value="${s.D}" style="width:70px"> B</label>
          <label>加首部的层数 <input type="number" name="n" value="${s.n}" style="width:50px"></label>
          <label>每个首部 <input type="number" name="h" value="${s.h}" style="width:60px"> B</label>`)}
        <div class="enc">${rows}</div>
        <div class="calc"><ol><li>总长 = ${tex(`${D}+${n}\\times${hd}=${tot}`)} B</li>
          <li>效率 = ${tex(`\\dfrac{${D}}{${tot}}`)} = <b>${fmt(D/tot*100)}%</b></li>
          <li>物理层只传比特、应用层是数据本身，<b>都不加首部</b>（2017-33 只算中间 5 层）</li></ol></div>`;
    }
    el.innerHTML = h;
  }
  wire(el, (k, v)=>{
    if(k==='__preset'){ pi = v; s = clone(LP[v]); st = 0; }
    else if(k==='__step') st = stepTo(st, v, 4);
    else if(k==='model') s.model = +v;
    else s[k] = v;
    draw();
  });
  draw();
};

/* ================= 第1、2章 · 时延：电路 / 报文 / 分组交换 ================= */
const DP = [
  {name:'2010-34 三段等速', L:980000, pay:980, hdr:20, rates:'100,100,100', prop:0, setup:0, mode:'ps'},
  {name:'2023-33 含传播时延', L:1000000, pay:1000, hdr:0, rates:'100,100', prop:0.01, setup:0, mode:'ps'},
  {name:'2013-35 报文 vs 分组', L:1000000, pay:1250, hdr:0, rates:'10,10', prop:0, setup:0, mode:'ms'},
  {name:'2025-33 三种交换', L:2000000, pay:400, hdr:0, rates:'10,100,1000', prop:0, setup:32, mode:'cs'},
];
VIZ.delay = function(el, o){
  let pi = o.preset ?? 0, s = clone(DP[pi]);
  function draw(){
    const R = String(s.rates).split(/[,，\s]+/).map(Number).filter(x=>x>0).map(x=>x*1e6);
    const k = R.length||1, Lb = num(s.L)*8, pay = num(s.pay), n = pay>0 ? Math.ceil(num(s.L)/pay) : 1;
    const P = (pay>0 ? pay+num(s.hdr) : num(s.L)+num(s.hdr))*8, prop = num(s.prop)/1000, setup = num(s.setup)/1e6;
    const tx = R.map(r=>P/r), mx = Math.max(...tx), minR = Math.min(...R);
    const Tps = tx.reduce((a,b)=>a+b,0)+(n-1)*mx+k*prop;
    const Tms = R.reduce((a,r)=>a+Lb/r,0)+k*prop;
    const Tcs = setup+Lb/minR+k*prop;
    const Tt = s.mode==='ps'?Tps:s.mode==='ms'?Tms:Tcs;
    /* 甘特图：每段链路一行 */
    const W = 560, x0 = 70, sc = (W-x0-10)/Math.max(Tt,1e-12), rowH = 30;
    let svg = '', rows = s.mode==='cs' ? 2 : k;
    if(s.mode==='ps'){
      let pre = 0, mxs = 0;
      R.forEach((r,i)=>{ mxs = Math.max(mxs, tx[i]);
        const st0 = pre, f1 = pre+tx[i], fl = pre+tx[i]+(n-1)*mxs, y = 10+i*rowH;
        svg += T(x0-6, y+16, `链路 ${i+1}`, 'end')+`<rect x="${x0+st0*sc}" y="${y+4}" width="${Math.max((fl-st0)*sc,2)}" height="18" class="gspan"/>`
          +`<rect x="${x0+st0*sc}" y="${y+4}" width="${Math.max(tx[i]*sc,2)}" height="18" class="gfirst"/>`
          +`<rect x="${x0+(fl-tx[i])*sc}" y="${y+4}" width="${Math.max(tx[i]*sc,2)}" height="18" class="glast"/>`;
        pre = f1+prop;
      });
    } else if(s.mode==='ms'){
      let t = 0;
      R.forEach((r,i)=>{ const y = 10+i*rowH, d = Lb/r;
        svg += T(x0-6, y+16, `链路 ${i+1}`, 'end')+`<rect x="${x0+t*sc}" y="${y+4}" width="${Math.max(d*sc,2)}" height="18" class="gfirst"/>`; t += d+prop; });
    } else {
      svg += T(x0-6, 26, '建立连接', 'end')+`<rect x="${x0}" y="14" width="${Math.max(setup*sc,2)}" height="18" class="glast"/>`
        +T(x0-6, 56, '端到端', 'end')+`<rect x="${x0+setup*sc}" y="44" width="${Math.max(Lb/minR*sc,2)}" height="18" class="gfirst"/>`;
    }
    const Hh = 10+rows*rowH+18;
    svg += `<line x1="${x0}" y1="${Hh-14}" x2="${W-10}" y2="${Hh-14}" class="ln"/>`+T(x0, Hh-2, '0', 'middle', 'ip')+T(W-10, Hh-2, fmtT(Tt), 'end', 'ip');
    const rs = R.map(r=>fmt(r/1e6)+'M');
    el.innerHTML = `<div class="vt">存储转发：一个分组必须<b>整个收完</b>才能往下一段发 <small>深色 = 第一个 / 最后一个分组，浅色 = 这段链路忙的区间</small></div>
      ${o.lite?'':presetBar(DP, pi)}
      <div class="ctl">${seg('mode', [['ps','分组交换'],['ms','报文交换'],['cs','电路交换']], s.mode)}</div>
      ${params(el, o, `<label>数据 <input type="number" name="L" value="${s.L}" style="width:100px"> B</label>
        <label>每分组数据 <input type="number" name="pay" value="${s.pay}" style="width:70px"> B</label>
        <label>分组头 <input type="number" name="hdr" value="${s.hdr}" style="width:50px"> B</label>
        <label>各段速率 <input name="rates" value="${esc(s.rates)}" style="width:110px"> Mbps</label>
        <label>每段传播 <input type="number" name="prop" value="${s.prop}" step="0.01" style="width:60px"> ms</label>
        <label>电路建立 <input type="number" name="setup" value="${s.setup}" style="width:60px"> μs</label>`)}
      <div class="cnfig"><svg viewBox="0 0 ${W} ${Hh}" style="max-width:${W}px">${svg}</svg></div>
      <div class="calc"><ol>
        <li>分组数 ${tex(`n=\\lceil ${num(s.L)}/${pay||num(s.L)}\\rceil=${n}`)}，每个分组 ${fmt(P)} bit，${k} 段链路，速率 ${rs.join(' / ')}bps</li>
        <li class="${s.mode==='ps'?'on':''}">分组交换：第一个分组走完全程 ${tex(`\\sum P/R_i`)} = ${fmtT(tx.reduce((a,b)=>a+b,0))}，后面 ${n-1} 个分组按<b>最慢一段</b> ${fmtT(mx)} 一个跟上 → <b>${fmtT(Tps)}</b></li>
        <li class="${s.mode==='ms'?'on':''}">报文交换：整个报文每段都要完整发一次 ${tex('\\sum L/R_i')} → <b>${fmtT(Tms)}</b></li>
        <li class="${s.mode==='cs'?'on':''}">电路交换：建立 ${fmtT(setup)} + 按最慢速率一次发完 ${fmtT(Lb/minR)} → <b>${fmtT(Tcs)}</b></li>
        ${prop?`<li>以上都已含传播时延 ${k} × ${fmtT(prop)}</li>`:''}
        <li>端到端吞吐量受<b>瓶颈链路</b>限制：${fmt(minR/1e6)} Mbps</li>
      </ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(DP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第2章 · 信道极限速率：奈氏 / 香农 ================= */
const CP = [
  {name:'2009-34 QAM-16', W:3, V:16, sm:'none', snr:0, rate:0, pct:100, pkt:0},
  {name:'2011-34 求波特率', W:0, V:4, sm:'none', snr:0, rate:2400, pct:100, pkt:0},
  {name:'2016-34 30dB 取一半', W:8, V:0, sm:'dB', snr:30, rate:0, pct:50, pkt:0},
  {name:'2017-34 奈氏 ≥ 香农', W:1, V:32, sm:'dB', snr:30, rate:0, pct:100, pkt:0},
  {name:'2022-34 4 幅值 ASK', W:200, V:4, sm:'none', snr:0, rate:0, pct:100, pkt:0},
  {name:'2023-34 反推 QAM', W:4000, V:0, sm:'none', snr:0, rate:48000000, pct:100, pkt:0},
  {name:'2026-34 S/N=1023', W:200, V:0, sm:'ratio', snr:1023, rate:0, pct:100, pkt:12000},
];
VIZ.chcap = function(el, o){
  let pi = o.preset ?? 0, s = clone(CP[pi]);
  function draw(){
    const W = num(s.W)*1000, V = num(s.V), sn = s.sm==='dB' ? Math.pow(10, num(s.snr)/10) : s.sm==='ratio' ? num(s.snr) : 0;
    const CN = W>0 && V>1 ? 2*W*Math.log2(V) : 0, CS = W>0 && sn>0 ? W*Math.log2(1+sn) : 0;
    const C = CN && CS ? Math.min(CN, CS) : (CN||CS), act = C*num(s.pct)/100;
    const bps = x => x>=1e6 ? fmt(x/1e6)+' Mbps' : x>=1e3 ? fmt(x/1e3)+' kbps' : fmt(x)+' bps';
    const mx = Math.max(CN, CS, 1);
    const bar = (lbl, v, c) => v ? `<div class="encrow"><span class="enclbl">${lbl}</span><span class="encbar"><i class="dt" style="width:${v/mx*420}px;background:${c};color:#fff">${bps(v)}</i></span></div>` : '';
    let li = [];
    if(W>0) li.push(`码元速率上限（奈氏）${tex(`2W = ${fmt(2*W)}`)} 波特：带宽决定每秒最多几个码元`);
    if(CN) li.push(`奈氏准则（无噪声）：${tex(`C = 2W\\log_2 V = 2\\times ${fmt(W)}\\times\\log_2 ${V}`)} = <b>${bps(CN)}</b>　（每个码元 ${fmt(Math.log2(V))} bit）`);
    if(s.sm==='dB') li.push(`分贝换比值：${tex(`S/N = 10^{${num(s.snr)}/10} = ${fmt(sn)}`)}`);
    if(CS) li.push(`香农公式（有噪声）：${tex(`C = W\\log_2(1+S/N) = ${fmt(W)}\\times\\log_2 ${fmt(1+sn)}`)} ≈ <b>${bps(CS)}</b>`);
    if(CN && CS) li.push(`两个上限同时成立，取小的：<b>${bps(C)}</b>；要让奈氏 ≥ 香农需 ${tex(`V \\ge \\sqrt{1+S/N}\\approx ${fmt(Math.sqrt(1+sn))}`)}`);
    if(num(s.pct)!==100 && C) li.push(`实际只达到 ${s.pct}%：${bps(act)}`);
    if(num(s.rate)>0 && V>1 && !W) li.push(`已知数据率求波特率：${tex(`B = R/\\log_2 V = ${num(s.rate)}/${fmt(Math.log2(V))}`)} = <b>${fmt(num(s.rate)/Math.log2(V))} 波特</b>`);
    if(num(s.rate)>0 && W>0) li.push(`反推：每个码元 ${tex(`\\log_2 V = R/2W = ${fmt(num(s.rate)/(2*W))}`)} bit → ${tex(`V = 2^{${fmt(num(s.rate)/(2*W))}} = ${fmt(Math.pow(2, num(s.rate)/(2*W)))}`)}`);
    if(num(s.pkt)>0 && act) li.push(`发送 ${num(s.pkt)} bit 至少要 ${tex(`${num(s.pkt)}/${fmt(act)}`)} = <b>${fmtT(num(s.pkt)/act)}</b>`);
    el.innerHTML = `<div class="vt">信道能跑多快：奈氏管“码元数”，香农管“噪声” <small>V = 码元状态数（电平 / 相位 × 振幅的组合数）</small></div>
      ${o.lite?'':presetBar(CP, pi)}
      ${params(el, o, `<label>带宽 W <input type="number" name="W" value="${s.W}" style="width:70px"> kHz</label>
        <label>状态数 V <input type="number" name="V" value="${s.V}" style="width:60px"></label>
        <label>信噪比 ${seg('sm', [['none','无'],['dB','dB'],['ratio','比值']], s.sm)} <input type="number" name="snr" value="${s.snr}" style="width:60px"></label>
        <label>已知速率 <input type="number" name="rate" value="${s.rate}" style="width:100px"> bps</label>
        <label>实际占 <input type="number" name="pct" value="${s.pct}" style="width:50px"> %</label>
        <label>分组 <input type="number" name="pkt" value="${s.pkt}" style="width:70px"> bit</label>`)}
      <div class="enc">${bar('奈氏上限', CN, 'var(--c0)')}${bar('香农上限', CS, 'var(--c2)')}</div>
      <div class="calc"><ol>${li.map(x=>`<li>${x}</li>`).join('')}</ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(CP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第2章 · 编码波形 ================= */
const WCODE = {nrz:'NRZ', nrzi:'NRZI', man:'曼彻斯特', dman:'差分曼彻斯特'};
const WP = [
  {name:'四种编码对比', bits:'10110010', rows:['nrz','nrzi','man','dman']},
  {name:'2013-34 曼彻斯特', bits:'00110110', rows:['man']},
  {name:'2015-34 编码1 / 编码2', bits:'01100111', rows:['nrz','man']},
  {name:'2021-34 差分曼彻斯特', bits:'10111001', rows:['dman']},
];
function encode(code, bits){
  const out = []; let lv = 0, prev = 1;
  for(const c of bits){ const b = c==='1'?1:0;
    if(code==='nrz') out.push(b, b);
    else if(code==='nrzi'){ if(b) lv ^= 1; out.push(lv, lv); }
    else if(code==='man') out.push(b?0:1, b?1:0);
    else { const f = b ? prev : prev^1; out.push(f, f^1); prev = f^1; }
  }
  return out;
}
VIZ.wave = function(el, o){
  let pi = o.preset ?? 0, s = clone(WP[pi]), show = o.quiz && !o.bits ? 0 : 1;
  function draw(){
    const bits = String(s.bits).replace(/[^01]/g,'').slice(0, 16), n = bits.length, bw = 44, x0 = o.quiz?60:96, rh = 46;
    const W = x0+n*bw+10, rows = s.rows, Hh = 26+rows.length*rh;
    let svg = '';
    for(let i=0;i<=n;i++) svg += `<line x1="${x0+i*bw}" y1="18" x2="${x0+i*bw}" y2="${Hh-4}" class="grid"/>`;
    if(show) [...bits].forEach((b,i)=> svg += T(x0+i*bw+bw/2, 14, b, 'middle', 'nm acc'));
    rows.forEach((r,j)=>{
      const lv = encode(r, bits), y = 26+j*rh, hi = y+6, lo = y+rh-12;
      svg += T(x0-8, y+rh/2, o.quiz ? `编码${rows.length>1?j+1:''}` : WCODE[r], 'end', 'nm');
      let pts = [], cur = null;
      lv.forEach((v,i)=>{ const x = x0+i*bw/2, yy = v?hi:lo; if(cur!==null && cur!==yy) pts.push([x, cur]); pts.push([x, yy], [x+bw/2, yy]); cur = yy; });
      svg += `<polyline points="${pts.map(p=>p.join(',')).join(' ')}" class="wave" style="stroke:${U.palette[j%8]}"/>`;
    });
    el.innerHTML = `<div class="vt">${o.quiz?'信号波形':'比特串 → 波形'} <small>${o.quiz?'虚线 = 码元边界':'曼彻斯特：1 = 前低后高（中间上跳），0 相反；差分曼彻斯特：码元开头<b>有跳变 = 0</b>，无跳变 = 1'}</small></div>
      ${o.lite?'':presetBar(WP, pi)}
      ${o.quiz&&o.lite?'':`<div class="ctl"><label>比特串 <input name="bits" value="${esc(s.bits)}" style="width:150px"></label>${seg('show', [[1,'显示比特'],[0,'遮住比特（自测）']], show)}</div>`}
      <div class="cnfig"><svg viewBox="0 0 ${W} ${Hh}" style="max-width:${W}px">${svg}</svg></div>
      ${o.quiz?'':`<div class="calc"><ol>
        <li>NRZ：高 = 1，低 = 0，一个码元一个电平，<b>没有自同步</b></li>
        <li>NRZI：电平<b>翻转表示 1</b>、不变表示 0（2015-34 官方解析的约定；USB 等资料反过来用翻转表示 0，题目会说明）</li>
        <li>曼彻斯特（10BaseT）：每个码元中间必跳，跳变方向就是数据；波特率 = 2 × 比特率</li>
        <li>差分曼彻斯特：中间必跳只作时钟，看<b>码元开头</b>有没有跳；第 1 位缺前一码元，通常靠选项排除</li></ol></div>`}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(WP[v]); } else if(k==='show') show = +v; else s[k] = v; draw(); });
  draw();
};

/* ================= 第3章 · 停等 / GBN / SR ================= */
const AP = [
  {name:'2009-35 GBN 重传几帧', p:'gbn', bits:4, W:8, L:1000, R:1000, prop:10, ack:0, tgt:0, N:8, acks:'0,2,3', tout:''},
  {name:'2011-35 SR 重传几帧', p:'sr', bits:3, W:4, L:1000, R:1000, prop:10, ack:0, tgt:0, N:4, acks:'1', tout:'0,2'},
  {name:'2012-36 GBN 序号位数', p:'gbn', bits:4, W:11, L:128, R:16, prop:270, ack:128, tgt:100, N:0, acks:'', tout:''},
  {name:'2014-36 GBN 吞吐量', p:'gbn', bits:10, W:1000, L:1000, R:100000, prop:50, ack:0, tgt:0, N:0, acks:'', tout:''},
  {name:'2015-35 利用率 ≥ 80%', p:'gbn', bits:4, W:8, L:1000, R:128, prop:250, ack:0, tgt:80, N:0, acks:'', tout:''},
  {name:'2017-47 捎带确认', p:'gbn', bits:3, W:7, L:1000, R:100000, prop:0.48, ack:1000, tgt:0, N:0, acks:'', tout:''},
  {name:'2018-36 停等求帧长', p:'sw', bits:1, W:1, L:100, R:3, prop:200, ack:0, tgt:40, N:0, acks:'', tout:''},
  {name:'2020-36 停等利用率', p:'sw', bits:1, W:1, L:1000, R:10, prop:200, ack:1000, tgt:0, N:0, acks:'', tout:''},
  {name:'2024-37 SR 时刻 t1/t2', p:'sr', bits:3, W:4, L:1000, R:1000, prop:10, ack:0, tgt:0, N:4, acks:'0,2', tout:'1'},
  {name:'2025-47 卫星 SLP', p:'gbn', bits:4, W:8, L:1500, R:200, prop:240, ack:0, tgt:80, N:0, acks:'', tout:''},
];
VIZ.arq = function(el, o){
  let pi = o.preset ?? 0, s = clone(AP[pi]);
  function draw(){
    const p = s.p, n = Math.max(1, Math.round(num(s.bits))), M = 2**n;
    const Wmax = p==='sw'?1 : p==='gbn'?M-1 : M/2, W = p==='sw'?1:Math.max(1, Math.round(num(s.W)));
    const R = num(s.R)*1000, Td = num(s.L)*8/R, Ta = num(s.ack)*8/R, RTT = 2*num(s.prop)/1000, cyc = Td+RTT+Ta;
    const U0 = Math.min(1, W*Td/cyc);
    let li = [`发一帧 ${tex(`T_d = ${num(s.L)}\\times8/${fmt(R)}`)} = ${fmtT(Td)}；RTT = ${fmtT(RTT)}${Ta?`；确认帧 ${fmtT(Ta)}`:''}；一个周期 ${tex('T_d+RTT+T_a')} = ${fmtT(cyc)}`,
      `利用率 ${tex(`U=\\dfrac{W\\,T_d}{T_d+RTT+T_a}=\\dfrac{${W}\\times${fmt(Td*1e3)}}{${fmt(cyc*1e3)}}`)} = <b>${fmt(U0*100)}%</b>（超过 100% 按 100% 算）→ 吞吐量 ${fmt(U0*R/1e3)} kbps`];
    if(W>Wmax) li.push(`<span class="badc">窗口 ${W} 超过 ${n} 位序号允许的最大值 ${Wmax}</span>`);
    if(num(s.tgt)>0){ const need = Math.ceil(num(s.tgt)/100*cyc/Td - 1e-9);
      const nb = p==='sr' ? Math.ceil(Math.log2(2*need)) : Math.ceil(Math.log2(need+1));
      li.push(`要 U ≥ ${s.tgt}%：${tex(`W \\ge ${fmt(num(s.tgt)/100)}\\times\\dfrac{${fmt(cyc*1e3)}}{${fmt(Td*1e3)}} = ${fmt(num(s.tgt)/100*cyc/Td)}`)} → W 至少 <b>${need}</b>${p==='sw'?'':`，序号至少 <b>${nb}</b> 位（${p==='sr'?tex('2^n\\ge 2W'):tex('2^n\\ge W+1')}）`}`);
    }
    /* 场景：已发 0..N-1，收到哪些确认、哪些超时 */
    let sc = '';
    const N = Math.round(num(s.N));
    if(N>0){
      const acks = String(s.acks).split(/[,，\s]+/).filter(x=>x!=='').map(Number);
      let st = Array(N).fill('wait'), resend = [], base;
      if(p==='sr'){
        acks.forEach(a=>{ if(a<N) st[a] = 'ok'; });
        const to = String(s.tout).trim() ? String(s.tout).split(/[,，\s]+/).map(Number) : st.map((x,i)=>x==='ok'?-1:i).filter(i=>i>=0);
        to.forEach(i=>{ if(st[i]!=='ok'){ st[i] = 'to'; resend.push(i); } });
        base = st.indexOf('ok')===-1 && !acks.length ? 0 : (st.findIndex(x=>x!=='ok')+N+1)%(N+1);
        if(base===N) base = N; else if(base<0) base = 0;
      } else {
        const hi = acks.length ? Math.max(...acks) : -1;
        for(let i=0;i<N;i++) st[i] = i<=hi ? 'ok' : (i===hi+1 ? 'to' : 'go');
        for(let i=hi+1;i<N;i++) resend.push(i);
        base = hi+1;
      }
      const lab = {ok:'已确认', wait:'等待中', to:'超时 → 重发', go:'跟着重发'};
      const fresh = []; for(let i=N;i<base+W;i++) fresh.push(i);
      sc = `<div class="vt" style="margin-top:8px">场景：已发 ${N} 帧，收到确认 {${acks.join(', ')}} <small>${p==='gbn'?'GBN 累积确认：ACKk 表示 k 及以前都收到了':'SR 逐帧确认：ACK 只说明这一帧'}</small></div>
        <div class="frames">${st.map((x,i)=>`<span class="fr ${x}"><b>F${i%M}</b><em>${lab[x]}</em></span>`).join('')}${fresh.map(i=>`<span class="fr new"><b>F${i%M}</b><em>窗口内新帧</em></span>`).join('')}</div>
        <div class="calc"><ol><li>需要重发 <b>${resend.length}</b> 帧：${resend.map(i=>'F'+i%M).join('、')||'无'}</li>
          <li>窗口左沿移到 F${base%M}，窗口 [${base}, ${base+W-1}]（模 ${M}）${fresh.length?`，还可以发新帧 ${fresh.map(i=>'F'+i%M).join('、')}`:''}</li></ol></div>`;
    }
    el.innerHTML = `<div class="vt">滑动窗口：一个往返周期里能发几帧 <small>停等 W = 1；GBN W ≤ 2ⁿ − 1；SR W ≤ 2ⁿ⁻¹</small></div>
      ${o.lite?'':presetBar(AP, pi)}
      <div class="ctl">${seg('p', [['sw','停等'],['gbn','GBN'],['sr','SR']], p)}</div>
      ${params(el, o, `<label>序号位数 <input type="number" name="bits" value="${s.bits}" style="width:50px"></label>
        <label>发送窗口 <input type="number" name="W" value="${s.W}" style="width:60px"></label>
        <label>帧长 <input type="number" name="L" value="${s.L}" style="width:70px"> B</label>
        <label>速率 <input type="number" name="R" value="${s.R}" style="width:80px"> kbps</label>
        <label>单程传播 <input type="number" name="prop" value="${s.prop}" style="width:60px"> ms</label>
        <label>确认帧 <input type="number" name="ack" value="${s.ack}" style="width:60px"> B</label>
        <label>目标利用率 <input type="number" name="tgt" value="${s.tgt}" style="width:50px"> %</label>
        <label>已发帧数 <input type="number" name="N" value="${s.N}" style="width:50px"></label>
        <label>收到确认 <input name="acks" value="${esc(s.acks)}" style="width:70px"></label>
        <label>超时帧 <input name="tout" value="${esc(s.tout)}" style="width:60px"></label>`)}
      <table class="st"><tr><th>${n} 位序号</th><th>发送窗口上限</th><th>接收窗口</th></tr>
        <tr><td class="lbl">停等</td><td>1</td><td>1</td></tr>
        <tr><td class="lbl">GBN</td><td>${M-1}</td><td>1</td></tr>
        <tr><td class="lbl">SR</td><td>${M/2}</td><td>${M/2}（发 + 收 ≤ ${M}）</td></tr></table>
      <div class="calc"><ol>${li.map(x=>`<li>${x}</li>`).join('')}</ol></div>${sc}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(AP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第3章 · CSMA/CD：最短帧长、检测冲突、退避 ================= */
const CDP = [
  {name:'2010-47 甲乙相距 2km', R:10, d:2000, v:2e8, Lmin:0, ex:0, dL:0, k:0, slot:51.2, sc:'worst'},
  {name:'2009-37 帧长减 800bit', R:1000, d:0, v:2e8, Lmin:0, ex:0, dL:800, k:0, slot:51.2, sc:'worst'},
  {name:'2016-36 Hub 再生延时', R:100, d:0, v:2e8, Lmin:512, ex:1.535, dL:0, k:0, slot:51.2, sc:'worst'},
  {name:'2019-36 最小帧 128B', R:100, d:0, v:2e8, Lmin:1024, ex:0, dL:0, k:0, slot:51.2, sc:'worst'},
  {name:'2022-47 设备2 延时 1.51μs', R:100, d:0, v:2e8, Lmin:512, ex:1.51, dL:0, k:0, slot:51.2, sc:'worst'},
  {name:'2023-36 连续 4 次冲突', R:10, d:0, v:2e8, Lmin:0, ex:0, dL:0, k:4, slot:51.2, sc:'worst'},
  {name:'2025-35 连续 11 次冲突', R:10, d:0, v:2e8, Lmin:0, ex:0, dL:0, k:11, slot:51.2, sc:'worst'},
];
VIZ.csma = function(el, o){
  let pi = o.preset ?? 0, s = clone(CDP[pi]);
  function draw(){
    const R = num(s.R)*1e6, v = num(s.v), ex = num(s.ex)*1e-6, Lmin = num(s.Lmin), d0 = num(s.d), k = Math.round(num(s.k));
    let li = [];
    let tau;
    if(Lmin>0){ tau = Lmin/(2*R); const dmax = (tau-ex)*v;
      li.push(`最短帧发完的时间必须 ≥ 争用期 ${tex('2\\tau')}：${tex(`\\tau \\le \\dfrac{L_{min}}{2R} = \\dfrac{${Lmin}}{2\\times${fmt(R)}}`)} = <b>${fmtT(tau)}</b>`);
      if(ex) li.push(`单程时延 = 传播 + 设备延时：传播部分最多 ${fmtT(tau)} − ${fmtT(ex)} = ${fmtT(tau-ex)}`);
      li.push(`最远距离 ${tex('d = v\\times')} 传播时延 = <b>${fmt(dmax)} m</b>`);
    } else if(d0>0){ tau = d0/v+ex;
      li.push(`单程传播时延 ${tex(`\\tau = ${d0}/${fmt(v)}`)} = <b>${fmtT(tau)}</b>`);
      li.push(`最短帧长 ${tex(`L_{min} = 2\\tau R`)} = <b>${fmt(2*tau*R)} bit</b>（${fmt(2*tau*R/8)} B）`);
      li.push(`两站都检测到冲突：同时发送最短 <b>${fmtT(tau)}</b>（在中点相撞，各再走半程）；一方刚要到达对方时对方才发，最长 <b>${fmtT(2*tau)}</b>`);
    }
    if(num(s.dL)>0) li.push(`帧长变化 ${num(s.dL)} bit ⇔ 发送时间变化 ${fmtT(num(s.dL)/R)} = 往返传播变化 → 距离变化 ${tex(`\\Delta d = \\dfrac{\\Delta L}{2R}v`)} = <b>${fmt(num(s.dL)/(2*R)*v)} m</b>（帧长减则距离减）`);
    if(k>0){ const m = Math.min(k, 10), r = 2**m-1;
      li.push(`第 ${k} 次冲突后：${tex(`r \\in \\{0,1,\\dots,2^{\\min(k,10)}-1\\} = \\{0,\\dots,${r}\\}`)}${k>10?'（k 超过 10 按 10 算）':''}`);
      li.push(`最长等 ${r} × ${s.slot}μs = <b>${fmt(r*num(s.slot))} μs</b>；重传 16 次仍失败就放弃并报错`); }
    /* 时空图 */
    let fig = '';
    if(tau){
      const Wd = 460, Hh = 190, xa = 70, xb = 390, sc = 140/(2*tau), y0 = 30;
      const worst = s.sc==='worst', tb = worst ? tau*0.92 : 0;
      const meet = worst ? (tau+tb)/2 : tau/2, xm = worst ? xa+(xb-xa)*(meet/tau) : (xa+xb)/2;
      const ta = worst ? 2*tau - (tau-tb) + 0 : tau; /* A 检测：B 的信号到达 A 的时刻 = tb+τ */
      const tA = tb+tau, tB = worst ? tau : tau;
      fig = `<div class="cnfig"><svg viewBox="0 0 ${Wd} ${Hh}" style="max-width:${Wd}px">
        ${T(xa, 18, 'A', 'middle', 'nm')}${T(xb, 18, 'B', 'middle', 'nm')}
        <line x1="${xa}" y1="${y0}" x2="${xa}" y2="${Hh-8}" class="lane"/><line x1="${xb}" y1="${y0}" x2="${xb}" y2="${Hh-8}" class="lane"/>
        <line x1="${xa}" y1="${y0}" x2="${xb}" y2="${y0+tau*sc}" class="ms" style="stroke:var(--c0)"/>
        <line x1="${xb}" y1="${y0+tb*sc}" x2="${xa}" y2="${y0+tA*sc}" class="ms" style="stroke:var(--c2)"/>
        <circle cx="${xm}" cy="${y0+meet*sc}" r="5" class="bad"/>
        ${T(xa-8, y0+4, '0', 'end', 'ip')}${T(xb+8, y0+tb*sc+4, worst?'τ−ε 才发':'0', 'start', 'ip')}
        ${T(xb+8, y0+tB*sc+16, `B 检测 ${fmtT(tB)}`, 'start', 'h')}${T(xa-8, y0+tA*sc+4, `A 检测 ${fmtT(tA)}`, 'end', 'h')}
      </svg></div>`;
    }
    el.innerHTML = `<div class="vt">CSMA/CD：先听再发，边发边听 <small>争用期 2τ：发出去 2τ 内没听到冲突，这帧就安全了</small></div>
      ${o.lite?'':presetBar(CDP, pi)}
      ${tau?`<div class="ctl">${seg('sc', [['same','同时发送（最短）'],['worst','对方快收到时才发（最长）']], s.sc)}</div>`:''}
      ${params(el, o, `<label>速率 <input type="number" name="R" value="${s.R}" style="width:70px"> Mbps</label>
        <label>距离 <input type="number" name="d" value="${s.d}" style="width:70px"> m</label>
        <label>传播速度 <input type="number" name="v" value="${s.v}" style="width:80px"> m/s</label>
        <label>最短帧 <input type="number" name="Lmin" value="${s.Lmin}" style="width:70px"> bit</label>
        <label>设备延时 <input type="number" name="ex" value="${s.ex}" step="0.001" style="width:60px"> μs</label>
        <label>帧长变化 <input type="number" name="dL" value="${s.dL}" style="width:60px"> bit</label>
        <label>冲突次数 <input type="number" name="k" value="${s.k}" style="width:50px"></label>
        <label>争用期 <input type="number" name="slot" value="${s.slot}" style="width:60px"> μs</label>`)}
      ${fig}
      <div class="calc"><ol>${li.map(x=>`<li>${x}</li>`).join('')}</ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(CDP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第3章 · 802.11 CSMA/CA 时间线与 NAV ================= */
const FP = [
  {name:'2020-37 哪个 IFS 最长', difs:50, sifs:10, rts:20, cts:20, B:0, rate:0, data:80, ack:20, useRts:1},
  {name:'2024-36 隐藏站的 NAV', difs:120, sifs:28, rts:3, cts:2, B:1998, rate:54, data:0, ack:2, useRts:1},
  {name:'2026-35 发数据到确认', difs:128, sifs:28, rts:0, cts:0, B:1500, rate:300, data:0, ack:0, useRts:0},
];
VIZ.wifi = function(el, o){
  let pi = o.preset ?? 0, s = clone(FP[pi]);
  function draw(){
    const g = k => num(s[k]), D = g('B')>0 && g('rate')>0 ? g('B')*8/g('rate') : g('data'), ur = +s.useRts;
    const seq = [['DIFS', g('difs'), 0, 'ifs']];
    if(ur) seq.push(['RTS', g('rts'), 0, 'fr'], ['SIFS', g('sifs'), 1, 'ifs'], ['CTS', g('cts'), 1, 'fr'], ['SIFS', g('sifs'), 0, 'ifs']);
    seq.push(['DATA', D, 0, 'fr'], ['SIFS', g('sifs'), 1, 'ifs'], ['ACK', g('ack'), 1, 'fr']);
    const tot = seq.reduce((a,x)=>a+x[1],0), Wd = 600, x0 = 70, sc = (Wd-x0-10)/tot;
    let t = 0, svg = T(x0-6, 30, '发送方 A', 'end', 'nm')+T(x0-6, 64, '接收方 AP', 'end', 'nm');
    const at = {};
    seq.forEach(([n, d, row, c], i)=>{ const y = row?48:14, w = Math.max(d*sc, 3);
      svg += `<rect x="${x0+t*sc}" y="${y}" width="${w}" height="24" class="${c==='ifs'?'gspan':'gfirst'}"/>`;
      if(w>22) svg += T(x0+t*sc+w/2, y+16, o.quiz?(c==='ifs'?`IFS${seq.slice(0,i+1).filter(x=>x[3]==='ifs').length}`:n):n, 'middle', c==='ifs'?'ip':'wt');
      at[n+'@'+i] = t; t += d; });
    const navR = 3*g('sifs')+g('cts')+D+g('ack'), navC = 2*g('sifs')+D+g('ack'), navD = g('sifs')+g('ack');
    const tR = g('difs')+g('rts'), tC = tR+g('sifs')+g('cts');
    if(ur && !o.quiz){ svg += T(x0-6, 98, '其他站 NAV', 'end', 'nm')+`<rect x="${x0+tR*sc}" y="86" width="${navR*sc}" height="10" class="glast"/>`+`<rect x="${x0+tC*sc}" y="100" width="${navC*sc}" height="10" class="gfirst"/>`; }
    const Hh = ur&&!o.quiz?118:82;
    if(o.quiz){ el.innerHTML = `<div class="cnfig"><svg viewBox="0 0 ${Wd} ${Hh}" style="max-width:${Wd}px">${svg}</svg></div>`; return; }
    el.innerHTML = `<div class="vt">802.11：等 DIFS 再抢信道，之后每一步只等 SIFS <small>NAV = 帧里“持续时间”字段：从这帧结束到 ACK 结束</small></div>
      ${o.lite?'':presetBar(FP, pi)}
      <div class="ctl">${seg('useRts', [[1,'RTS/CTS 预约'],[0,'不预约']], s.useRts)}</div>
      ${params(el, o, `<label>DIFS <input type="number" name="difs" value="${s.difs}" style="width:55px"></label>
        <label>SIFS <input type="number" name="sifs" value="${s.sifs}" style="width:55px"></label>
        <label>RTS <input type="number" name="rts" value="${s.rts}" style="width:45px"></label>
        <label>CTS <input type="number" name="cts" value="${s.cts}" style="width:45px"></label>
        <label>ACK <input type="number" name="ack" value="${s.ack}" style="width:45px"> μs</label>
        <label>数据帧 <input type="number" name="B" value="${s.B}" style="width:60px"> B ÷ <input type="number" name="rate" value="${s.rate}" style="width:50px"> Mbps</label>`)}
      <div class="cnfig"><svg viewBox="0 0 ${Wd} ${Hh}" style="max-width:${Wd}px">${svg}</svg></div>
      <div class="calc"><ol>
        <li>DIFS 最长（优先级最低，开始竞争用）；SIFS 最短（CTS、DATA、ACK 前都只等 SIFS，保证这次交换不被打断）</li>
        ${g('B')>0?`<li>数据帧发送时间 ${tex(`${g('B')}\\times8/${g('rate')}`)} = <b>${fmt(D)} μs</b></li>`:''}
        ${ur?`<li>RTS 里的 NAV = 3 SIFS + CTS + DATA + ACK = <b>${fmt(navR)} μs</b></li>
        <li>CTS 里的 NAV = 2 SIFS + DATA + ACK = ${tex(`2\\times${g('sifs')}+${fmt(D)}+${g('ack')}`)} = <b>${fmt(navC)} μs</b>（隐藏站只听得到 CTS）</li>`:''}
        <li>从开始发 DATA 到收到 ACK：DATA + SIFS + ACK = <b>${fmt(D+navD)} μs</b></li>
        <li>802.11 用确认帧：<b>收不到 ACK 就认为冲突 / 出错</b>（无线无法边发边听）</li>
      </ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(FP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第3章 · 差错控制与组帧：CRC / 0 比特填充 / CDMA / 海明距离 ================= */
const EP = [
  {name:'2023-37 CRC 校验', m:'crc', data:'101111100', gen:'10011', chk:1},
  {name:'CRC 求余数（教材例）', m:'crc', data:'1101011011', gen:'10011', chk:0},
  {name:'2013-37 0 比特填充', m:'stuff', data:'0111110001111110'},
  {name:'2014-37 CDMA 解码', m:'cdma', chips:'1,1,1,1', recv:'2,0,2,0,0,-2,0,-2,0,2,0,2'},
  {name:'2025-34 海明距离', m:'ham', codes:'10011010,01011100,11110000,00001111'},
];
VIZ.crc = function(el, o){
  let pi = o.preset ?? 0, s = clone(EP[pi]);
  function draw(){
    let body = '', ctl = '';
    if(s.m==='crc'){
      const d = String(s.data).replace(/[^01]/g,''), g = String(s.gen).replace(/[^01]/g,'').replace(/^0+/,''), r = g.length-1;
      if(r<1||!d){ body = '<div class="calc">请输入数据和生成多项式</div>'; }
      else {
        const a = (+s.chk ? d : d+'0'.repeat(r)).split('').map(Number), steps = [];
        for(let i=0;i+r<a.length;i++){ if(!a[i]) continue;
          const before = a.join(''); for(let j=0;j<=r;j++) a[i+j] ^= +g[j];
          steps.push([i, before, a.join('')]); }
        const rem = a.slice(-r).join('');
        body = `<div class="tscroll"><table class="st"><tr><th>步</th><th>当前被除数（异或前）</th><th>在第 ${'几'} 位异或 ${g}</th></tr>
          ${steps.map(([i,b,f],k)=>`<tr><td>${k+1}</td><td style="text-align:left">${b.slice(0,i)}<b class="acc">${b.slice(i,i+r+1)}</b>${b.slice(i+r+1)}</td><td>${i+1} → ${f.slice(i,i+r+1)}</td></tr>`).join('')}</table></div>
          <div class="calc"><ol>${+s.chk
            ? `<li>接收端把收到的 ${d} 直接除以 ${g}，余数 <b>${rem}</b> → ${/1/.test(rem)?'<span class="badc">非 0，有错</span>':'<span class="okc">为 0，判为无错</span>'}</li>`
            : `<li>生成多项式 ${r+1} 位 → 在数据后补 <b>${r}</b> 个 0 再做模 2 除法</li><li>余数（FCS）= <b>${rem}</b>，发送 ${d}<b>${rem}</b></li>`}
            <li>模 2 除法：够位（最高位为 1）就异或，不借位不进位</li></ol></div>`;
      }
      ctl = `<label>${+s.chk?'收到的比特串':'数据'} <input name="data" value="${esc(s.data)}" style="width:150px"></label><label>生成多项式 G <input name="gen" value="${esc(s.gen)}" style="width:80px"></label>${seg('chk', [[0,'发送端求余数'],[1,'接收端校验']], s.chk)}`;
    } else if(s.m==='stuff'){
      const d = String(s.data).replace(/[^01]/g,''); let out = '', c = 0;
      for(const b of d){ out += b; if(b==='1'){ if(++c===5){ out += '<b class="acc">0</b>'; c = 0; } } else c = 0; }
      body = `<div class="calc"><ol><li>原数据：<code>${d}</code></li><li>发送端每遇到<b>连续 5 个 1</b> 就插一个 0：<code>${out}</code></li>
        <li>帧定界标志 01111110 两端各一个；接收端看到 5 个 1 后面的 0 就删掉</li></ol></div>`;
      ctl = `<label>数据 <input name="data" value="${esc(s.data)}" style="width:180px"></label>`;
    } else if(s.m==='cdma'){
      const c = String(s.chips).split(/[,，\s]+/).map(Number), rv = String(s.recv).split(/[,，\s]+/).map(Number), m = c.length, out = [];
      for(let i=0;i+m<=rv.length;i+=m){ const grp = rv.slice(i,i+m), ip = grp.reduce((a,x,j)=>a+x*c[j],0)/m; out.push([grp, ip]); }
      body = `<table class="st"><tr><th>收到的一组</th><th>与码片内积 ÷ ${m}</th><th>结果</th></tr>
        ${out.map(([gp,ip])=>`<tr><td>(${gp.join(',')})</td><td>${fmt(ip)}</td><td>${ip===1?'1':ip===-1?'0':ip===0?'没发':'?'}</td></tr>`).join('')}</table>
        <div class="calc"><ol><li>站的码片序列 (${c.join(',')})，码片两两正交</li><li>规格化内积 = +1 → 发了 1；−1 → 发了 0；0 → 这站没发 → 收到 <b>${out.map(x=>x[1]===1?'1':x[1]===-1?'0':'·').join('')}</b></li></ol></div>`;
      ctl = `<label>码片序列 <input name="chips" value="${esc(s.chips)}" style="width:110px"></label><label>收到 <input name="recv" value="${esc(s.recv)}" style="width:220px"></label>`;
    } else {
      const cs = String(s.codes).split(/[,，\s]+/).filter(Boolean); let dmin = Infinity, rows = '';
      for(let i=0;i<cs.length;i++) for(let j=i+1;j<cs.length;j++){ let d = 0; for(let k=0;k<Math.max(cs[i].length,cs[j].length);k++) if(cs[i][k]!==cs[j][k]) d++; dmin = Math.min(dmin, d); rows += `<tr><td>${cs[i]}</td><td>${cs[j]}</td><td>${d}</td></tr>`; }
      body = `<table class="st"><tr><th>码字</th><th>码字</th><th>距离</th></tr>${rows}</table>
        <div class="calc"><ol><li>最小海明距离 d = <b>${dmin}</b></li><li>可检 d − 1 = <b>${dmin-1}</b> 位错；可纠 ⌊(d − 1)/2⌋ = <b>${Math.floor((dmin-1)/2)}</b> 位错</li></ol></div>`;
      ctl = `<label>码字集 <input name="codes" value="${esc(s.codes)}" style="width:260px"></label>`;
    }
    el.innerHTML = `<div class="vt">链路层的比特级操作 <small>CRC 检错 · 0 比特填充 · CDMA 内积 · 海明距离</small></div>
      ${o.lite?'':presetBar(EP, pi)}${o.lite?'':`<div class="ctl">${ctl}</div>`}${body}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(EP[v]); } else s[k] = k==='chk'?+v:v; draw(); });
  draw();
};

/* ================= 第3章 · 交换机自学习 + VLAN ================= */
const SP = [
  {name:'2014-34 自学习', hosts:[['a1','00-e1-d5-00-23-a1',1,1],['b1','00-e1-d5-00-23-b1',2,1],['c1','00-e1-d5-00-23-c1',3,1]], init:[['b1',2]], frames:[['a1','c1','数据帧'],['c1','a1','确认帧']]},
  {name:'2021-47 t1 时的交换表', hosts:[['DNS','00-11-22-33-44-bb',1,1],['R','00-11-22-33-44-aa',2,1],['H2','00-11-22-33-44-dd',3,1],['H1','00-11-22-33-44-cc',4,1]], init:[],
    frames:[['H1','FF','ARP 请求：谁是 192.168.1.126'],['DNS','H1','ARP 响应'],['H1','DNS','DNS 查询'],['DNS','H1','DNS 响应'],['H1','FF','ARP 请求：谁是 192.168.1.1'],['R','H1','ARP 响应'],['H1','R','HTTP 请求（t1）']]},
  {name:'2024-35 VLAN 与 ARP', hosts:[['H2','00-18-A2-3B-36-21',1,1],['H3','00-E5-78-4A-09-B2',2,1],['H4','00-35-6A-B1-4C-92',4,1],['H5','00-1A-39-5B-E4-45',8,2],['H6','00-08-6E-05-A7-82',9,3],['H7','00-51-48-C9-63-A3',12,3],['H1','00-3E-C2-39-12-B5',13,1]], init:[],
    frames:[['H4','FF','H4 广播 ARP 请求（查 .129）']]},
  {name:'2026-36 VLAN 帧 F1～F4', hosts:[['H2','00-1A-2B-3C-4D-02',2,1],['H3','00-1A-2B-3C-4D-03',5,1],['H4','00-1A-2B-3C-4D-04',8,2],['H5','00-1A-2B-3C-4D-05',9,2],['H6','00-1A-2B-3C-4D-06',12,2],['H1','00-1A-2B-3C-4D-01',13,1]], init:[],
    frames:[['H1','H3','F1'],['H5','H4','F2'],['H2','FF','F3（广播）'],['H3','H6','F4']]},
];
VIZ.swlearn = function(el, o){
  let pi = o.preset ?? 0, s = clone(SP[pi]), st = 0;
  function run(upto){
    const tab = new Map(s.init.map(([h,p])=>[h,p])), byN = Object.fromEntries(s.hosts.map(h=>[h[0],h])), log = [];
    for(let i=0;i<upto;i++){
      const [src, dst, lab] = s.frames[i], S = byN[src], vl = S[3], inP = S[2];
      const isNew = !tab.has(src); tab.set(src, inP);
      let out = [], how;
      const same = s.hosts.filter(h=>h[3]===vl && h[2]!==inP);
      if(dst==='FF'){ out = same.map(h=>h[2]); how = `广播帧：在 VLAN${vl} 内除入口外全部转发`; }
      else if(tab.has(dst) && byN[dst][3]===vl){ const p = tab.get(dst); if(p===inP){ out = []; how = '目的在同一端口：丢弃（过滤）'; } else { out = [p]; how = `表中有 ${dst} → 只从端口 ${p} 转发`; } }
      else { out = same.map(h=>h[2]); how = `表中没有 ${dst}${byN[dst]&&byN[dst][3]!==vl?`（而且它在 VLAN${byN[dst][3]}）`:''} → 在 VLAN${vl} 内泛洪`; }
      const recv = s.hosts.filter(h=>out.includes(h[2])).map(h=>h[0]);
      log.push({src, dst, lab, inP, isNew, out, how, recv});
    }
    return {tab, log};
  }
  function draw(){
    const max = s.frames.length, {tab, log} = run(st), cur = log[st-1];
    const hs = s.hosts, gap = Math.max(70, Math.min(96, 640/hs.length)), Wd = hs.length*gap+20, Hh = 150;
    let svg = `<rect x="10" y="10" width="${Wd-20}" height="30" rx="4" class="nd sw"/>`+T(Wd/2, 30, '交换机', 'middle', 'nm');
    hs.forEach((h,i)=>{ const x = 10+gap/2+i*gap, hot = cur && (cur.out.includes(h[2]) || cur.inP===h[2]);
      svg += `<line x1="${x}" y1="40" x2="${x}" y2="92" class="ln${hot?' hot':''}${cur&&cur.inP===h[2]?' in':''}"/>`
        +T(x+4, 60, `端口${h[2]}`, 'start', 'h ip')
        +`<rect x="${x-26}" y="92" width="52" height="24" rx="4" class="nd" style="stroke:${U.palette[(h[3]-1)%8]};stroke-width:2"/>`+T(x, 108, h[0], 'middle', 'nm')
        +T(x, 132, `VLAN${h[3]}`, 'middle', 'ip')
        +(cur && cur.recv.includes(h[0]) ? T(x, 146, '收到 ✓', 'middle', 'okc') : cur && cur.inP===h[2] ? T(x, 146, '发送', 'middle', 'acc') : ''); });
    el.innerHTML = `<div class="vt">交换机自学习：记“源”，查“目的” <small>颜色 = VLAN；不同 VLAN 之间帧不转发</small></div>
      ${o.lite?'':presetBar(SP, pi)}
      <div class="cnfig"><svg viewBox="0 0 ${Wd} ${Hh}" style="max-width:${Wd}px">${svg}</svg></div>
      ${stepBar(st, max)}
      <div class="calc"><ol>${log.map((x,i)=>`<li${i===st-1?' class="on"':''}>${esc(x.lab)}：${x.src} → ${x.dst==='FF'?'FF-FF-FF-FF-FF-FF':x.dst}；${x.isNew?`学到 <b>${x.src} 在端口 ${x.inP}</b>；`:''}${esc(x.how)}${x.recv.length?`；收到：${x.recv.join('、')}`:''}</li>`).join('')||'<li>点“下一步”逐帧看交换表怎么变</li>'}</ol></div>
      <table class="st"><tr><th>MAC 地址</th><th>端口</th></tr>${[...tab].map(([h,p])=>`<tr><td>${esc(s.hosts.find(x=>x[0]===h)[1])}（${h}）</td><td>${p}</td></tr>`).join('')||'<tr><td colspan="2">（空）</td></tr>'}</table>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(SP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, s.frames.length); draw(); });
  draw();
};

/* ================= 第4章 · IP 地址：子网、聚合、划分 ================= */
const ip2n = s => String(s).trim().split('.').reduce((a,x)=>a*256+(+x||0), 0);
const n2ip = n => [24,16,8,0].map(b=>Math.floor(n/2**b)%256).join('.');
const bin8 = x => x.toString(2).padStart(8,'0');
const maskN = p => p===0 ? 0 : (2**32 - 2**(32-p));
const netOf = (n, p) => n - n % 2**(32-p);
function bitBar(n, p, mark){
  const b = Array.from({length:32}, (_,i)=>Math.floor(n/2**(31-i))%2);
  return `<div class="ipbar">${[0,1,2,3].map(o=>`<span class="oct">${b.slice(o*8,o*8+8).map((x,i)=>{ const k = o*8+i; return `<i class="${k<p?'nb':'hb'}${mark!=null&&k>=mark&&k<p?' sb':''}">${x}</i>`; }).join('')}<em>${Math.floor(n/2**(24-o*8))%256}</em></span>`).join('')}</div>`;
}
const SNP = [
  {name:'2012-39 求广播地址', m:'calc', ip:'180.80.77.55', p:22},
  {name:'2022-35 求网络地址', m:'calc', ip:'183.80.72.48', p:18},
  {name:'2023-39 可分配范围', m:'calc', ip:'168.16.84.24', p:20},
  {name:'2011-38 /30 的广播', m:'calc', ip:'192.168.4.3', p:30},
  {name:'2018-38 4 条 /21 聚合', m:'agg', list:'35.230.32.0/21, 35.230.40.0/21, 35.230.48.0/21, 35.230.56.0/21'},
  {name:'2011-37 两个 /25 聚合', m:'agg', list:'192.168.2.0/25, 192.168.2.128/25'},
  {name:'2026-39 均分 32 个子网', m:'split', ip:'123.4.4.0', p:22, k:32, find:'123.4.5.11'},
  {name:'2017-38 均分 128 个', m:'split', ip:'21.3.0.0', p:16, k:128, find:''},
  {name:'2010-37 掩码 /29', m:'split', ip:'192.168.5.0', p:24, k:32, find:''},
  {name:'2009-47 分 2 个子网', m:'split', ip:'202.118.1.0', p:24, k:2, find:''},
];
VIZ.subnet = function(el, o){
  let pi = o.preset ?? 0, s = clone(SNP[pi]);
  function draw(){
    let body = '', ctl = '';
    if(s.m==='calc'){
      const p = Math.max(0, Math.min(32, Math.round(num(s.p)))), n = ip2n(s.ip), net = netOf(n, p), bc = net + 2**(32-p) - 1;
      body = bitBar(n, p)+`<div class="calc"><ol>
        <li>/${p} → 掩码 <b>${n2ip(maskN(p))}</b>（前 ${p} 位为 1）</li>
        <li>网络地址 = 主机号全 0：<b>${n2ip(net)}</b>　广播地址 = 主机号全 1：<b>${n2ip(bc)}</b></li>
        <li>可分配 ${n2ip(net+1)} ～ ${n2ip(bc-1)}，共 ${tex(`2^{${32-p}}-2`)} = <b>${Math.max(0, 2**(32-p)-2)}</b> 个</li>
        <li>技巧：只看“被切开”的那个字节，块大小 = ${2**((32-p)%8||8)}，网络号是块大小的整数倍</li></ol></div>`;
      ctl = `<label>IP <input name="ip" value="${esc(s.ip)}" style="width:120px"></label><label>/ <input type="number" name="p" value="${s.p}" style="width:50px"></label>`;
    } else if(s.m==='agg'){
      const L = String(s.list).split(/[,，;\s]+/).filter(x=>x.includes('/')).map(x=>{ const [a,b] = x.split('/'); return [ip2n(a), +b, x]; });
      if(L.length){
        let p = Math.min(...L.map(x=>x[1]));
        while(p>0 && !L.every(x=>netOf(x[0],p)===netOf(L[0][0],p))) p--;
        const net = netOf(L[0][0], p);
        body = `${L.map(x=>`<div class="aggl"><code>${esc(x[2])}</code>${bitBar(x[0], x[1], p)}</div>`).join('')}
          <div class="calc"><ol><li>从左往右找所有网络<b>都相同</b>的位：共 <b>${p}</b> 位（彩色斜纹之前）</li>
          <li>聚合结果 <b>${n2ip(net)}/${p}</b>（掩码 ${n2ip(maskN(p))}）</li>
          <li>聚合后可能多包含别的地址；只要那些地址另有更长前缀的路由，最长前缀匹配会把它们分开</li></ol></div>`;
      }
      ctl = `<label>网络列表 <input name="list" value="${esc(s.list)}" style="width:360px"></label>`;
    } else {
      const p = Math.round(num(s.p)), k = Math.max(1, Math.round(num(s.k))), b = Math.ceil(Math.log2(k)), np = p+b, sz = 2**(32-np), base = netOf(ip2n(s.ip), p);
      const total = 2**b, show = Math.min(total, 6), f = String(s.find).trim() ? ip2n(s.find) : null;
      let rows = ''; for(let i=0;i<show;i++){ const nn = base+i*sz; rows += `<tr${f!=null&&f>=nn&&f<nn+sz?' class="on"':''}><td>${i}</td><td>${n2ip(nn)}/${np}</td><td>${n2ip(nn+1)} ～ ${n2ip(nn+sz-2)}</td><td>${n2ip(nn+sz-1)}</td></tr>`; }
      let hit = '';
      if(f!=null){ const idx = Math.floor((f-base)/sz); if(idx>=0 && idx<total) hit = `<li>${esc(s.find)} 在第 ${idx} 个子网：<b>${n2ip(base+idx*sz)}/${np}</b>（${n2ip(f)} 与 /${np} 掩码相与）</li>`; }
      body = `<table class="st"><tr><th>#</th><th>子网</th><th>可分配</th><th>广播</th></tr>${rows}${total>show?`<tr><td colspan="4">…… 共 ${total} 个</td></tr>`:''}</table>
        <div class="calc"><ol><li>${k} 个子网 → 借 ${tex(`\\lceil\\log_2 ${k}\\rceil = ${b}`)} 位，前缀 /${p} → <b>/${np}</b></li>
        <li>每个子网 ${tex(`2^{${32-np}} = ${sz}`)} 个地址，可分配 <b>${Math.max(0,sz-2)}</b> 个</li>${hit}</ol></div>`;
      ctl = `<label>网络 <input name="ip" value="${esc(s.ip)}" style="width:110px"></label><label>/ <input type="number" name="p" value="${s.p}" style="width:45px"></label>
        <label>子网数 <input type="number" name="k" value="${s.k}" style="width:55px"></label><label>找 IP <input name="find" value="${esc(s.find)}" style="width:110px"></label>`;
    }
    el.innerHTML = `<div class="vt">IP 地址 = 网络号 | 主机号 <small>蓝 = 网络位，灰 = 主机位</small></div>
      ${o.lite?'':presetBar(SNP, pi)}
      ${o.lite?'':`<div class="ctl">${seg('m', [['calc','求网络 / 广播'],['agg','路由聚合'],['split','均分子网']], s.m)} ${ctl}</div>`}${body}`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(SNP[v]); } else if(k==='m'){ s = Object.assign({ip:'192.168.1.0', p:24, k:4, find:'', list:'192.168.0.0/24, 192.168.1.0/24'}, s, {m:v}); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第4章 · 最长前缀匹配 ================= */
const LMP = [
  {name:'2015-38 四条路由', dst:'169.96.40.5', tab:'169.96.40.0/23 S1\n169.96.40.0/25 S2\n169.96.40.0/27 S3\n0.0.0.0/0 S4'},
  {name:'2013-47 R2 转发 .200', dst:'194.17.20.200', tab:'153.14.5.0/24 S0\n194.17.20.0/23 S1\n194.17.20.128/25 E0'},
  {name:'2014-43 R1 转发', dst:'192.1.7.211', tab:'192.1.1.0/24 E0\n192.1.6.0/23 L0\n192.1.5.0/24 L1'},
  {name:'2009-47 主机路由', dst:'202.118.3.2', tab:'202.118.1.0/25 E1\n202.118.1.128/25 E2\n202.118.3.2/32 L0\n0.0.0.0/0 L0'},
];
VIZ.lpm = function(el, o){
  let pi = o.preset ?? 0, s = clone(LMP[pi]);
  function draw(){
    const d = ip2n(s.dst), rows = String(s.tab).split(/\n/).map(x=>x.trim()).filter(Boolean).map(x=>{ const [pf, ...rest] = x.split(/\s+/); const [a,b] = pf.split('/'); const p = +b; return {pf, p, ok: netOf(d,p)===netOf(ip2n(a),p), out: rest.join(' ')}; });
    const best = rows.filter(r=>r.ok).sort((a,b)=>b.p-a.p)[0];
    el.innerHTML = `<div class="vt">最长前缀匹配：能匹配的里面，前缀最长的赢 <small>默认路由 0.0.0.0/0 前缀长 0，谁都能匹配，所以总是最后选</small></div>
      ${o.lite?'':presetBar(LMP, pi)}
      ${params(el, o, `<label>目的 IP <input name="dst" value="${esc(s.dst)}" style="width:120px"></label><label>路由表 <textarea name="tab" rows="4" style="width:240px">${esc(s.tab)}</textarea></label>`)}
      <div style="margin:4px 0">目的 ${esc(s.dst)}：</div>${bitBar(d, 32)}
      <table class="st"><tr><th>表项</th><th>前缀长</th><th>前 p 位相同？</th><th>接口 / 下一跳</th></tr>
        ${rows.map(r=>`<tr${r===best?' class="on"':''}><td>${esc(r.pf)}</td><td>${r.p}</td><td class="${r.ok?'hit':'miss'}">${r.ok?'✓':'✗'}</td><td>${esc(r.out)}</td></tr>`).join('')}</table>
      <div class="calc"><ol><li>${best?`选 <b>${esc(best.pf)}</b> → <b>${esc(best.out)}</b>`:'没有能匹配的表项 → 丢弃，回 ICMP 终点不可达'}</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(LMP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第4章 · IP 分片 ================= */
const FRP = [
  {name:'2018-47 1500B 过 MTU 800', tot:1500, hdr:20, mtu:800},
  {name:'2021-36 1580B 过 MTU 800', tot:1580, hdr:20, mtu:800},
];
VIZ.frag = function(el, o){
  let pi = o.preset ?? 0, s = clone(FRP[pi]);
  function draw(){
    const tot = num(s.tot), hd = num(s.hdr), mtu = num(s.mtu), data = tot-hd, mx = Math.floor((mtu-hd)/8)*8;
    const fr = []; for(let off=0; off<data && mx>0; off+=mx){ const d = Math.min(mx, data-off); fr.push({off, d, mf: off+d<data?1:0}); }
    const sc = 520/Math.max(data,1);
    el.innerHTML = `<div class="vt">分片：数据部分按 8 字节对齐切，每片重新带一个首部 <small>片偏移以 8B 为单位；MF = 1 表示后面还有</small></div>
      ${o.lite?'':presetBar(FRP, pi)}
      ${params(el, o, `<label>总长度 <input type="number" name="tot" value="${s.tot}" style="width:70px"> B</label><label>首部 <input type="number" name="hdr" value="${s.hdr}" style="width:50px"> B</label><label>MTU <input type="number" name="mtu" value="${s.mtu}" style="width:60px"> B</label>`)}
      <div class="encbar" style="margin:8px 0">${fr.map((f,i)=>`<i class="dt" style="width:${f.d*sc}px;background:${U.palette[i%8]};color:#fff">${f.d}B</i>`).join('')}</div>
      <table class="st"><tr><th>片</th><th>数据字节</th><th>总长度</th><th>片偏移</th><th>MF</th></tr>
        ${fr.map((f,i)=>`<tr><td>${i+1}</td><td>${f.off} ～ ${f.off+f.d-1}</td><td>${f.d+hd}</td><td>${f.off}/8 = <b>${f.off/8}</b></td><td>${f.mf}</td></tr>`).join('')}</table>
      <div class="calc"><ol><li>原数据部分 ${tot} − ${hd} = ${data} B</li>
        <li>每片最多装 ${tex(`\\lfloor(${mtu}-${hd})/8\\rfloor\\times8 = ${mx}`)} B（必须是 8 的倍数，最后一片除外）</li>
        <li>共 ${tex(`\\lceil ${data}/${mx}\\rceil = ${fr.length}`)} 片；各片 DF = 0，标识字段相同；只在目的主机重组</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(FRP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第4章 · 距离向量更新 ================= */
const DVP = [
  {name:'2021-37 E 更新到 Net1～4', me:'E', rip:0, dests:'Net1,Net2,Net3,Net4', nb:'A:8:1,12,24,36\nB:10:23,35,18,30\nC:12:20,30,16,8\nD:6:22,28,36,24'},
  {name:'2016-37 RIP 坏消息', me:'R2', rip:1, dests:'201.1.2.0/25', nb:'R3:1:16\nR1:1:2'},
  {name:'2010-35 收到 <net1,16>', me:'R1', rip:1, dests:'net1', nb:'R2:1:16'},
];
VIZ.dv = function(el, o){
  let pi = o.preset ?? 0, s = clone(DVP[pi]);
  function draw(){
    const ds = String(s.dests).split(/[,，]/).map(x=>x.trim()).filter(Boolean);
    const nb = String(s.nb).split(/\n/).map(x=>x.trim()).filter(Boolean).map(x=>{ const [n,c,v] = x.split(':'); return {n, c:+c, v:String(v||'').split(/[,，]/).map(Number)}; });
    const inf = +s.rip ? 16 : Infinity, cap = x => +s.rip ? Math.min(16, x) : x;
    const res = ds.map((d,i)=>{ const opts = nb.map(b=>cap(b.c+(b.v[i]??Infinity))); const m = Math.min(...opts); return {d, opts, m, via: nb[opts.indexOf(m)]?.n}; });
    el.innerHTML = `<div class="vt">距离向量：到每个目的 = min（到邻居的代价 + 邻居报的距离） <small>${+s.rip?'RIP：每条链路算 1 跳，16 = 不可达':'每列是“经过这个邻居”的总代价'}</small></div>
      ${o.lite?'':presetBar(DVP, pi)}
      ${params(el, o, `<label>目的 <input name="dests" value="${esc(s.dests)}" style="width:180px"></label><label>邻居:代价:距离向量 <textarea name="nb" rows="4" style="width:240px">${esc(s.nb)}</textarea></label>${seg('rip', [[0,'一般 DV'],[1,'RIP 跳数']], s.rip)}`)}
      <table class="st"><tr><th>${esc(s.me)} 到</th>${nb.map(b=>`<th>经 ${esc(b.n)}（${b.c}）</th>`).join('')}<th>结果</th></tr>
        ${res.map(r=>`<tr><td class="lbl">${esc(r.d)}</td>${r.opts.map((x,j)=>`<td class="${x===r.m&&x<inf?'hit':''}">${x>=inf?'∞':x}</td>`).join('')}<td><b>${r.m>=inf?'不可达':r.m}</b>${r.m<inf?`（经 ${esc(r.via)}）`:''}</td></tr>`).join('')}</table>
      <div class="calc"><ol><li>只和<b>邻居</b>交换整张距离向量；每过一个更新周期，信息向外传一跳</li>
        ${+s.rip?'<li>坏消息传得慢：R3 报 16，但 R1 还报着旧的 2，R2 就改走 R1（3 跳）——这就是“无穷计数”的开始</li>':''}</ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(DVP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第5章 · TCP 拥塞窗口 ================= */
const CWP = [
  {name:'2009-39 超时后 4 个 RTT', c0:16, ss:64, rw:0, buf:0, file:0, ev:'0:to', N:5, unit:'KB'},
  {name:'2014-38 超时后 10 个 RTT', c0:8, ss:64, rw:10, buf:0, file:0, ev:'0:to', N:11, unit:'KB'},
  {name:'2015-39 缓存不取走', c0:1, ss:32, rw:0, buf:16, file:0, ev:'', N:5, unit:'KB'},
  {name:'2016-41 20KB 接收缓存', c0:1, ss:32, rw:0, buf:20, file:0, ev:'', N:6, unit:'KB'},
  {name:'2017-39 发送窗口到 32KB', c0:1, ss:64, rw:64, buf:0, file:0, ev:'', N:6, unit:'KB'},
  {name:'2020-38 8KB→32KB 最长', c0:8, ss:8, rw:0, buf:0, file:0, ev:'', N:25, unit:'KB'},
  {name:'2022-38 超时后回到 16KB', c0:16, ss:64, rw:0, buf:0, file:0, ev:'0:to', N:12, unit:'KB'},
  {name:'2023-47 上传 18 个 MSS', c0:1, ss:4, rw:0, buf:0, file:18, ev:'', N:5, unit:'MSS'},
  {name:'2026-47 rwnd = 2 MSS', c0:1, ss:8, rw:2, buf:0, file:4, ev:'', N:3, unit:'MSS'},
  {name:'超时 vs 3 个重复确认', c0:1, ss:16, rw:0, buf:0, file:0, ev:'7:3dup,11:to', N:16, unit:'MSS'},
];
VIZ.cwnd = function(el, o){
  let pi = o.preset ?? 0, s = clone(CWP[pi]);
  function sim(){
    const ev = {}; String(s.ev).split(/[,，\s]+/).filter(Boolean).forEach(x=>{ const [r,t] = x.split(':'); ev[+r] = t; });
    let c = num(s.c0), ss = num(s.ss), sent = 0; const rows = [], N = Math.min(60, Math.round(num(s.N))), file = num(s.file), buf = num(s.buf);
    for(let r=0;r<N;r++){
      const rw = buf>0 ? Math.max(0, buf-sent) : (num(s.rw)>0 ? num(s.rw) : Infinity);
      const sw = Math.min(c, rw), send = file>0 ? Math.min(sw, file-sent) : sw;
      const ph = c<ss ? '慢开始' : '拥塞避免';
      rows.push({r, c, ss, rw, sw, send, ph, e:ev[r]});
      sent += send;
      if(ev[r]==='to'){ ss = Math.max(c/2, 1); c = 1; }
      else if(ev[r]==='3dup'){ ss = Math.max(c/2, 1); c = ss; }
      else if(c<ss) c = Math.min(c*2, ss);
      else c += 1;
      if(file>0 && sent>=file) { rows.push({r:r+1, c, ss, rw: buf>0?Math.max(0,buf-sent):(num(s.rw)>0?num(s.rw):Infinity), sw:0, send:0, ph:'传完', e:''}); break; }
    }
    return rows;
  }
  function draw(){
    const rows = sim(), u = s.unit, mx = Math.max(...rows.map(x=>Math.max(x.c, x.ss<1e3?x.ss:0, isFinite(x.rw)?x.rw:0)), 1);
    const bw = Math.max(10, Math.min(30, 560/rows.length)), Hh = 150, sc = 120/mx, Wd = rows.length*bw+40;
    let svg = '', ssl = [], rwl = [];
    rows.forEach((x,i)=>{ const X = 30+i*bw;
      svg += `<rect x="${X+1}" y="${Hh-18-x.c*sc}" width="${bw-2}" height="${x.c*sc}" class="${x.ph==='慢开始'?'gfirst':'gspan'}"/>`+(bw>=16?T(X+bw/2, Hh-21-x.c*sc, fmt(x.c), 'middle', 'ip'):'')+T(X+bw/2, Hh-5, i, 'middle', 'ip');
      if(x.e) svg += T(X+bw/2, 12, x.e==='to'?'超时':'3 ACK', 'middle', 'bad');
      if(x.ss<1e3) ssl.push(`${X},${Hh-18-x.ss*sc} ${X+bw},${Hh-18-x.ss*sc}`);
      if(isFinite(x.rw)) rwl.push(`${X},${Hh-18-x.rw*sc} ${X+bw},${Hh-18-x.rw*sc}`); });
    svg += `<polyline points="${ssl.join(' ')}" class="ssl"/>`+(rwl.length?`<polyline points="${rwl.join(' ')}" class="rwl"/>`:'');
    el.innerHTML = `<div class="vt">拥塞窗口按 RTT 轮次变化 <small>深色柱 = 慢开始（翻倍），浅色柱 = 拥塞避免（+1）；红虚线 = ssthresh，绿线 = 接收窗口</small></div>
      ${o.lite?'':presetBar(CWP, pi)}
      ${params(el, o, `<label>初始 cwnd <input type="number" name="c0" value="${s.c0}" style="width:50px"></label>
        <label>ssthresh <input type="number" name="ss" value="${s.ss}" style="width:50px"></label>
        <label>rwnd <input type="number" name="rw" value="${s.rw}" style="width:50px">（0 = 不限）</label>
        <label>接收缓存只进不出 <input type="number" name="buf" value="${s.buf}" style="width:50px">（0 = 不用）</label>
        <label>要发总量 <input type="number" name="file" value="${s.file}" style="width:50px"></label>
        <label>事件 <input name="ev" value="${esc(s.ev)}" style="width:110px" title="轮次:to 超时 / 轮次:3dup 三个重复确认">（如 5:to）</label>
        <label>轮数 <input type="number" name="N" value="${s.N}" style="width:50px"></label>`)}
      <div class="cnfig"><svg viewBox="0 0 ${Wd} ${Hh}" style="max-width:${Wd}px">${svg}</svg></div>
      <div class="tscroll"><table class="st"><tr><th>轮次</th>${rows.map(x=>`<th>${x.r}</th>`).join('')}</tr>
        <tr><td class="lbl">cwnd</td>${rows.map(x=>`<td>${fmt(x.c)}</td>`).join('')}</tr>
        <tr><td class="lbl">ssthresh</td>${rows.map(x=>`<td>${x.ss<1e3?fmt(x.ss):'—'}</td>`).join('')}</tr>
        <tr><td class="lbl">rwnd</td>${rows.map(x=>`<td>${isFinite(x.rw)?fmt(x.rw):'—'}</td>`).join('')}</tr>
        <tr><td class="lbl">发送窗口</td>${rows.map(x=>`<td class="${x.sw===0&&x.ph!=='传完'?'miss':''}">${isFinite(x.sw)?fmt(x.sw):'—'}</td>`).join('')}</tr>
        ${num(s.file)>0||num(s.buf)>0?`<tr><td class="lbl">本轮发</td>${rows.map(x=>`<td>${fmt(x.send)}</td>`).join('')}</tr>`:''}
        <tr><td class="lbl">事件</td>${rows.map(x=>`<td class="${x.e?'miss':''}">${x.e==='to'?'超时':x.e==='3dup'?'3ACK':''}</td>`).join('')}</tr></table></div>
      <div class="calc"><ol><li>单位：${u}；每轮结束（这一轮全被确认）更新一次 cwnd</li>
        <li>慢开始：cwnd &lt; ssthresh 时每轮翻倍，<b>翻倍超过门限就停在门限</b>；之后拥塞避免每轮 +1</li>
        <li>超时：ssthresh = cwnd/2，cwnd = 1 重新慢开始；3 个重复确认：ssthresh = cwnd/2，cwnd = ssthresh（快恢复）</li>
        <li>发送窗口 = min(cwnd, rwnd)</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(CWP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第5章 · TCP 连接管理：握手、数据、挥手 ================= */
const TCP = [
  {name:'2019-39 三次握手', x:2018, y:2046, data:''},
  {name:'2020-39 SYN 1000 → FIN 5001', x:1000, y:3000, data:'4000'},
  {name:'2026-47 上传 2000B', x:1000, y:2000, data:'500,500,500,500'},
  {name:'2023-47 FTP 数据连接', x:100, y:5000, data:'18000'},
];
VIZ.tcpconn = function(el, o){
  let pi = o.preset ?? 0, s = clone(TCP[pi]), st = 0;
  function build(){
    const x = num(s.x), y = num(s.y), segs = String(s.data).split(/[,，\s]+/).filter(Boolean).map(Number);
    const L = [];
    L.push({d:1, f:'SYN=1', seq:x, ack:null, c:'SYN-SENT', sv:'LISTEN → SYN-RCVD', note:'SYN 不带数据，但消耗 1 个序号'});
    L.push({d:-1, f:'SYN=1, ACK=1', seq:y, ack:x+1, c:'ESTABLISHED', sv:'SYN-RCVD', note:'确认号 = 对方序号 + 1'});
    L.push({d:1, f:'ACK=1', seq:x+1, ack:y+1, c:'ESTABLISHED', sv:'ESTABLISHED', note:'第三次握手可以携带数据；不带数据就不消耗序号'});
    let q = x+1;
    segs.forEach((n,i)=>{ L.push({d:1, f:'ACK=1', seq:q, ack:y+1, len:n, c:'ESTABLISHED', sv:'ESTABLISHED', note:`数据 ${n}B：序号 ${q} ～ ${q+n-1}`}); q += n;
      L.push({d:-1, f:'ACK=1', seq:y+1, ack:q, c:'ESTABLISHED', sv:'ESTABLISHED', note:'确认号 = 期望收到的下一个字节'}); });
    L.push({d:1, f:'FIN=1, ACK=1', seq:q, ack:y+1, c:'FIN-WAIT-1', sv:'ESTABLISHED → CLOSE-WAIT', note:'FIN 也消耗 1 个序号'});
    L.push({d:-1, f:'ACK=1', seq:y+1, ack:q+1, c:'FIN-WAIT-2', sv:'CLOSE-WAIT', note:'服务器可能还有数据要发（半关闭）'});
    L.push({d:-1, f:'FIN=1, ACK=1', seq:y+1, ack:q+1, c:'FIN-WAIT-2', sv:'LAST-ACK', note:'服务器的 FIN，确认号不变'});
    L.push({d:1, f:'ACK=1', seq:q+1, ack:y+2, c:'TIME-WAIT（等 2MSL）', sv:'CLOSED', note:'客户再等 2MSL 才 CLOSED；服务器收到即 CLOSED'});
    return L;
  }
  function draw(){
    const L = build(), max = L.length, Wd = 520, xa = 110, xb = 410, dy = 26, Hh = 34+max*dy;
    let svg = `<defs><marker id="cnt" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" class="ah"/></marker></defs>`
      +T(xa, 15, '客户 C', 'middle', 'nm')+T(xb, 15, '服务器 S', 'middle', 'nm')
      +`<line x1="${xa}" y1="22" x2="${xa}" y2="${Hh-4}" class="lane"/><line x1="${xb}" y1="22" x2="${xb}" y2="${Hh-4}" class="lane"/>`;
    L.forEach((m,i)=>{ if(i>=Math.max(st,0) && st!==max && i>=st) return;
      const y0 = 28+i*dy, y1 = y0+dy-6, [a,b] = m.d>0?[xa,xb]:[xb,xa];
      svg += `<line x1="${a}" y1="${y0}" x2="${b}" y2="${y1}" class="ms${i===st-1?' hot':''}" marker-end="url(#cnt)"/>`
        +T((xa+xb)/2, (y0+y1)/2-3, `${m.f}${m.len?`, ${m.len}B`:''}  seq=${m.seq}${m.ack!=null?`, ack=${m.ack}`:''}`, 'middle', 'h'+(i===st-1?' acc':''));
      if(i===st-1){ svg += T(xa-8, y1+4, m.c, 'end', 'h ip')+T(xb+8, y1+4, m.sv, 'start', 'h ip'); } });
    const cur = L[st-1];
    el.innerHTML = `<div class="vt">TCP 报文段逐条看 seq / ack <small>seq = 本段第一个字节的编号；ack = 期望收到的下一个字节</small></div>
      ${o.lite?'':presetBar(TCP, pi)}
      ${params(el, o, `<label>客户初始序号 <input type="number" name="x" value="${s.x}" style="width:80px"></label><label>服务器初始序号 <input type="number" name="y" value="${s.y}" style="width:80px"></label><label>客户发的数据段 <input name="data" value="${esc(s.data)}" style="width:150px"> B</label>`)}
      ${stepBar(st, max)}
      <div class="cnfig"><svg viewBox="0 0 ${Wd} ${Hh}" style="max-width:${Wd}px">${svg}</svg></div>
      <div class="calc"><ol>${cur?`<li>${esc(cur.note)}</li><li>此后状态：客户 <b>${esc(cur.c)}</b>；服务器 <b>${esc(cur.sv)}</b></li>`:'<li>点“下一步”从第一次握手开始</li>'}
        <li>时间：握手 1 RTT 后客户可发数据；从客户发 FIN 起，服务器 1.5 RTT 后 CLOSED，客户 1 RTT + 2MSL 后 CLOSED</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(TCP[v]); st = 0; } else if(k==='__step') st = stepTo(st, v, build().length); else s[k] = v; draw(); });
  draw();
};

/* ================= 第6章 · DNS 查询路径 ================= */
const DNP = [
  {name:'2010-40 全递归', lm:'rec', depth:3, cache:'none', rtt:10, http:0},
  {name:'2016-40 全迭代 最多几次', lm:'iter', depth:4, cache:'none', rtt:10, http:0},
  {name:'2020-40 最长时间', lm:'iter', depth:3, cache:'none', rtt:10, http:1},
  {name:'2020-40 最短时间', lm:'iter', depth:3, cache:'host', rtt:10, http:1},
];
VIZ.dns = function(el, o){
  let pi = o.preset ?? 0, s = clone(DNP[pi]);
  function draw(){
    const dep = Math.max(2, Math.min(4, Math.round(num(s.depth)))), names = ['主机', '本地域名服务器', '根', '顶级 com', ...(dep>=4?['xyz.com']:[]), '权限 abc'+(dep>=4?'.xyz':'')+'.com'].slice(0, 2+dep);
    const Wd = 600, gap = (Wd-60)/(names.length-1), X = names.map((_,i)=>30+i*gap);
    const arr = [];
    if(s.cache==='host'){}
    else { arr.push([0,1,'查询']);
      if(s.cache!=='local'){
        if(s.lm==='iter'){ for(let i=2;i<names.length;i++){ arr.push([1,i,'查询']); arr.push([i,1,i<names.length-1?'下一个找谁':'IP 地址']); } }
        else { for(let i=1;i<names.length-1;i++) arr.push([i,i+1,'查询']); for(let i=names.length-1;i>1;i--) arr.push([i,i-1,'回答']); }
      }
      arr.push([1,0,'IP 地址']); }
    const dy = 22, Hh = 40+Math.max(arr.length,1)*dy;
    let svg = `<defs><marker id="cnd" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" class="ah"/></marker></defs>`;
    names.forEach((n,i)=>{ svg += T(X[i], 15, n, 'middle', 'nm')+`<line x1="${X[i]}" y1="22" x2="${X[i]}" y2="${Hh-4}" class="lane"/>`; });
    arr.forEach(([a,b,l],i)=>{ const y = 32+i*dy; svg += `<line x1="${X[a]}" y1="${y}" x2="${X[b]}" y2="${y+dy-8}" class="ms" marker-end="url(#cnd)"/>`+T((X[a]+X[b])/2, y+(dy-8)/2-2, `${i+1} ${l}`, 'middle', 'h ip'); });
    const q = s.cache==='host'?0 : s.cache==='local'?0 : (s.lm==='iter'?dep:1);
    const rttN = s.cache!=='none' ? 0 : (s.lm==='iter'?dep:dep); /* 本地服务器在 Internet 上往返 */
    const tot = (rttN + (+s.http?2:0))*num(s.rtt);
    el.innerHTML = `<div class="vt">域名解析：主机 → 本地域名服务器一般是<b>递归</b>，本地 → 其他服务器一般是<b>迭代</b> <small>箭头编号 = 报文先后</small></div>
      ${o.lite?'':presetBar(DNP, pi)}
      <div class="ctl">${seg('lm', [['iter','本地服务器迭代'],['rec','本地服务器递归']], s.lm)} ${seg('cache', [['none','无缓存'],['local','本地服务器有缓存'],['host','主机有缓存']], s.cache)}</div>
      ${params(el, o, `<label>域名层数（根下面几级服务器） <input type="number" name="depth" value="${s.depth}" style="width:50px"></label><label>Internet RTT <input type="number" name="rtt" value="${s.rtt}" style="width:50px"> ms</label>${seg('http', [[0,'只解析'],[1,'+ TCP 连接 + HTTP 请求']], s.http)}`)}
      <div class="cnfig"><svg viewBox="0 0 ${Wd} ${Hh}" style="max-width:${Wd}px">${svg}${!arr.length?T(Wd/2, 34, '主机本地有缓存：不发 DNS 查询', 'middle', 'h acc'):''}</svg></div>
      <div class="calc"><ol><li>本地域名服务器发出的查询：<b>${q}</b> 次${s.lm==='rec'&&s.cache==='none'?'（递归：它只问根一次，后面由根往下问）':''}</li>
        <li>解析耗时 ${rttN} 个 Internet RTT${+s.http?`，再加 TCP 建立 1 RTT + 请求响应 1 RTT`:''} → <b>${fmt(tot)} ms</b></li>
        <li>主机与本地域名服务器在同一局域网，这段时间题目常让忽略</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(DNP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第6章 · HTTP 用几个 RTT ================= */
const HP = [
  {name:'2024-40 HTTP/1.0 非持久', ver:'np', n:7, par:1, conn:0},
  {name:'2011-47 持久非流水线', ver:'p', n:5, par:1, conn:1},
  {name:'持久 + 流水线', ver:'pp', n:5, par:1, conn:0},
  {name:'非持久 + 5 个并行连接', ver:'np', n:10, par:5, conn:0},
];
VIZ.http = function(el, o){
  let pi = o.preset ?? 0, s = clone(HP[pi]);
  function draw(){
    const n = Math.max(0, Math.round(num(s.n))), par = Math.max(1, Math.round(num(s.par))), c = +s.conn;
    let segs = [], tot;
    if(s.ver==='np'){ segs.push(['TCP',1],['主页',1]); for(let i=0;i<Math.ceil(n/par);i++) segs.push(['TCP',1],[par>1?`对象×${Math.min(par,n-i*par)}`:`对象 ${i+1}`,1]); }
    else if(s.ver==='p'){ if(!c) segs.push(['TCP',1]); segs.push(['主页',1]); for(let i=0;i<n;i++) segs.push([`对象 ${i+1}`,1]); }
    else { if(!c) segs.push(['TCP',1]); segs.push(['主页',1]); if(n) segs.push([`${n} 个对象一起`,1]); }
    tot = segs.length;
    el.innerHTML = `<div class="vt">取一个网页要几个 RTT <small>每格 = 1 个 RTT；TCP 握手前两次占 1 个 RTT，请求随第三次握手发出</small></div>
      ${o.lite?'':presetBar(HP, pi)}
      <div class="ctl">${seg('ver', [['np','非持久（HTTP/1.0）'],['p','持久·非流水线'],['pp','持久·流水线（1.1 默认）']], s.ver)}</div>
      ${params(el, o, `<label>引用对象数 <input type="number" name="n" value="${s.n}" style="width:50px"></label><label>并行连接 <input type="number" name="par" value="${s.par}" style="width:50px"></label>${seg('conn', [[0,'从建立 TCP 算'],[1,'连接已建立']], s.conn)}`)}
      <div class="rttrow">${segs.map(([l],i)=>`<span class="${l==='TCP'?'tcp':''}">${esc(l)}</span>`).join('')}</div>
      <div class="calc"><ol><li>共 <b>${tot}</b> 个 RTT${s.ver==='np'?`：每个对象都要“建连接 1 + 请求响应 1”= 2 个`:s.ver==='p'?'：连接复用，但每个对象要等上一个响应回来才请求':'：所有对象的请求连续发出，一个 RTT 收齐'}</li>
        <li>没解析域名时再加 DNS 的时间；传输时延题目一般忽略</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(HP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第6章 · 电子邮件三段路 ================= */
const MLP = [
  {name:'2012-40 客户端收发', snd:'ua', rcv:'pop3', att:'txt'},
  {name:'网页邮箱', snd:'web', rcv:'web', att:'txt'},
  {name:'带附件（MIME）', snd:'ua', rcv:'imap', att:'bin'},
];
VIZ.mail = function(el, o){
  let pi = o.preset ?? 0, s = clone(MLP[pi]);
  function draw(){
    const P1 = s.snd==='web'?'HTTP':'SMTP', P3 = s.rcv==='web'?'HTTP':s.rcv==='imap'?'IMAP':'POP3';
    const X = [70, 240, 410, 570], nm = ['用户 1', '用户 1 的邮件服务器', '用户 2 的邮件服务器', '用户 2'];
    let svg = `<defs><marker id="cnm" viewBox="0 0 8 8" refX="7.5" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L8,4 L0,8 z" class="ah"/></marker></defs>`;
    nm.forEach((n,i)=>{ svg += `<rect x="${X[i]-65}" y="40" width="130" height="34" rx="6" class="nd"/>`+T(X[i], 62, n, 'middle', 'nm'); });
    [[0,1,'① '+P1,'推'],[1,2,'② SMTP','推'],[3,2,'③ '+P3,'拉']].forEach(([a,b,l,d])=>{
      const x1 = X[a]+(a<b?65:-65), x2 = X[b]+(a<b?-67:67);
      svg += `<line x1="${x1}" y1="57" x2="${x2}" y2="57" class="ms" marker-end="url(#cnm)"/>`+T((X[a]+X[b])/2, 30, l, 'middle', 'h acc')+T((X[a]+X[b])/2, 96, d==='推'?'发送方主动推送':'收件人主动拉取', 'middle', 'h');
    });
    el.innerHTML = `<div class="vt">一封邮件走三段路 <small>SMTP 只负责“推”，收信要用 POP3 / IMAP “拉”</small></div>
      ${o.lite?'':presetBar(MLP, pi)}
      <div class="ctl">${seg('snd', [['ua','用客户端发'],['web','用浏览器发']], s.snd)} ${seg('rcv', [['pop3','POP3 收'],['imap','IMAP 收'],['web','浏览器收']], s.rcv)} ${seg('att', [['txt','纯 ASCII 文本'],['bin','图片 / 视频 / exe 附件']], s.att)}</div>
      <div class="cnfig"><svg viewBox="0 0 640 110" style="max-width:640px">${svg}</svg></div>
      <div class="calc"><ol><li>①${P1}　②SMTP　③${P3}：服务器之间<b>永远是 SMTP</b>${s.snd==='web'||s.rcv==='web'?'；浏览器与服务器之间换成 HTTP':''}</li>
        <li>${s.att==='bin'?'SMTP 只能传 7 位 ASCII，附件要先经 <b>MIME</b> 编码成 ASCII 再传':'7 位 ASCII 文本可由 SMTP 直接传输'}</li>
        <li>全部基于 TCP：SMTP 25、POP3 110、IMAP 143；${P3==='POP3'?'POP3 一条连接可收多封，默认“下载并删除”':P3==='IMAP'?'IMAP 邮件留在服务器上，可按文件夹管理':'网页邮箱对用户只用 HTTP'}</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(MLP[v]); } else s[k] = v; draw(); });
  draw();
};

/* ================= 第6章 · C/S 与 P2P 分发时间 ================= */
const DSP = [
  {name:'10 个用户', N:10, F:100, us:20, u:2, d:10},
  {name:'100 个用户', N:100, F:100, us:20, u:2, d:10},
];
VIZ.distrib = function(el, o){
  let pi = o.preset ?? 0, s = clone(DSP[pi]);
  function draw(){
    const N = Math.max(1, Math.round(num(s.N))), F = num(s.F), us = num(s.us), u = num(s.u), d = num(s.d);
    const cs = Math.max(N*F/us, F/d), p2p = Math.max(F/us, F/d, N*F/(us+N*u)), mx = Math.max(cs, p2p) || 1;
    const bar = (l, v, c)=>`<div class="tbar"><span>${l}</span><i style="width:${(v/mx*78).toFixed(1)}%" class="${c}"></i><b>${fmt(v)} s</b></div>`;
    el.innerHTML = `<div class="vt">把一个文件发给 N 个用户 <small>C/S 全靠服务器上传；P2P 每个拿到数据的用户也帮忙上传</small></div>
      ${o.lite?'':presetBar(DSP, pi)}
      ${params(el, o, `<label>用户数 N <input type="number" name="N" value="${s.N}" style="width:60px"></label><label>文件 F <input type="number" name="F" value="${s.F}" style="width:60px"> Mb</label><label>服务器上传 <input type="number" name="us" value="${s.us}" style="width:50px"> Mb/s</label><label>每个用户上传 <input type="number" name="u" value="${s.u}" style="width:50px"> / 下载 <input type="number" name="d" value="${s.d}" style="width:50px"> Mb/s</label>`)}
      ${bar('C/S', cs, '')}${bar('P2P', p2p, 'acc')}
      <div class="calc"><ol><li>C/S：max(N·F / 服务器上传, F / 下载) = <b>${fmt(cs)} s</b>，N 越大越慢（线性增长）</li>
        <li>P2P：max(F / 服务器上传, F / 下载, N·F / 总上传能力) = <b>${fmt(p2p)} s</b>，用户越多总上传能力也越大，增长很慢</li>
        <li>结论：<b>分发给多用户时 P2P 通常比 C/S 快</b>；C/S 中客户之间不直接通信</li></ol></div>`;
  }
  wire(el, (k, v)=>{ if(k==='__preset'){ pi = v; s = clone(DSP[v]); } else s[k] = v; draw(); });
  draw();
};

})();
