// node src/check-drill-sprint.cjs；使用实际题库，存档和剪贴板均在内存中。
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const records = new Map(), listeners = {};
const nodes = {'#drcomp':{}, '#drhint':{}, '#drgo':{}, '#drawer':{classList:{contains:()=>false}}};
const ctx = {console, assert, addEventListener(){},
  document:{addEventListener(k,fn){ (listeners[k] ??= []).push(fn); },
    querySelector:s=>nodes[s] || null},
  localStorage:{getItem:k=>records.get(k)??null, setItem:(k,v)=>records.set(k,v)},
  navigator:{clipboard:{writeText:async t=>{ ctx.written=t; }}},
  fire(k,target){ for(const fn of listeners[k]) fn({target}); }};
ctx.window = ctx;
vm.createContext(ctx);
for(const m of fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<script src="([^"]+)"/g)){
  vm.runInContext(fs.readFileSync(path.join(root,m[1]),'utf8'),ctx,{filename:m[1]});
}
async function verify(){
  mergeBank(); loadMock();
  let seed=4082027;
  Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;};
  const cfg={...drDefault(),mode:'topic',src:['real'],years:drYears().filter(y=>y>=2009 && y<=2019),
    chs:DB.chapters.map(c=>c.id),nE:0,old:false};
  store.set('drill:draft',cfg);
  const all={dataset:{dr:'allC'},closest:s=>s==='[data-dr]' ? all : null};
  // 用真实表单事件填数，避免只测抽题器、漏掉输入框和草稿的上限。
  fire('click',all);
  assert.equal(drCfg().nC,436);
  assert.match(document.querySelector('#drcomp').innerHTML,/data-dr="nC" value="436"/);
  for(const n of [436,9999]){
    fire('input',{dataset:{dr:'nC'},value:String(n)});
    const c=drCfg();
    assert.equal(c.nC,n); assert.equal(drAvail(c).c,436);
    const p=drGen(c), {C,E}=drOrder(p);
    assert.equal(p.ids.length,436); assert.equal(new Set(p.ids).size,436); assert.equal(E.length,0);
    assert(C.every(q=>!q.mock && q.year>=2009 && q.year<=2019 && !window.SYL_OLD[q.id]));
    assert.deepEqual([p.flag,p.copied],[{},{}]);
  }
  fire('input',{dataset:{dr:'nE'},value:'99'}); assert.equal(drCfg().nE,20);
  console.log('组卷通过：2009–2019 年 436 道选择题，0 道大题，无重复、无考纲已删题；输入 9999 实得 436 道。');

  const [wrong,correct,miss,plain,mock,essay]=['2015-35','2010-1','2011-3','2012-4','2013-5','2015-41'].map(getQ);
  const diff=q=>'ABCD'.split('').find(v=>v!==drAns(q));
  const p={id:'sprint',name:'测试卷',ids:[wrong.id,essay.id,correct.id,miss.id,plain.id,mock.id],
    ans:{[wrong.id]:diff(wrong),[correct.id]:drAns(correct),[plain.id]:drAns(plain)},
    self:{[essay.id]:'bad'},time:123,done:0,score:0,instant:true};
  const before=JSON.stringify(p);
  assert.deepEqual(drReport(p,true).ids,[wrong.id]);
  assert.equal(JSON.stringify(p),before,'读取旧卷不应写回或改变任何字段');
  const old=drClear(JSON.parse(before));
  assert.deepEqual([old.flag,old.copied,old.ans,old.self],[{},{},{},{}]);
  p.flag={[wrong.id]:true,[correct.id]:true,[mock.id]:true,[essay.id]:true};
  function line(q,a,r,mark){
    return `${q.mock?mockName(q):q.id} ${COURSE[q.course]}｜你选 ${a}｜答案 ${r}｜${mark}`;
  }
  const hidden='交卷后显示', header=n=>`测试卷｜已答 3/5｜本次 ${n} 道`;
  const wrongLine=line(wrong,diff(wrong),drAns(wrong),'✗？');
  const correctLine=line(correct,drAns(correct),drAns(correct),'✓？');
  assert.deepEqual(drReport(p,false).text.split('\n'),[header(3),wrongLine,correctLine,line(mock,'没答',hidden,'？')]);
  p.instant=false;
  assert.deepEqual(drReport(p,true).text.split('\n'),[header(3),line(wrong,diff(wrong),hidden,'？'),
    line(correct,drAns(correct),hidden,'？'),line(mock,'没答',hidden,'？')]);
  delete p.flag[wrong.id];
  assert.deepEqual(drReport(p,true).ids,[correct.id,mock.id],'即时对错关闭时，未标记的错题不应泄露');
  p.done=1;
  const final=drReport(p,true);
  assert.deepEqual(final.text.split('\n'),[header(4),line(wrong,diff(wrong),drAns(wrong),'✗'),correctLine,
    line(miss,'没答',drAns(miss),'没答'),line(mock,'没答',drAns(mock),'没答？')]);

  DR_ST.p=p; store.set('drill:papers',[p]);
  await drCopy(p,false,{}); assert.equal(written,final.text); assert(!('copied' in p));
  p.copied={[wrong.id]:true};
  const fresh=drReport(p,true); assert.deepEqual(fresh.ids,[correct.id,miss.id,mock.id]);
  await drCopy(p,true,{}); assert.equal(written,fresh.text);
  const saved=drFind(p.id);
  assert.deepEqual(drReport(saved,true),{text:'没有需要复制的题',ids:[]});
  assert.deepEqual(drReport(saved,false),final);
  assert.deepEqual(Object.keys(saved.copied),final.ids);
  drClear(saved); assert.deepEqual([saved.flag,saved.copied,saved.ans,saved.self],[{},{},{},{}]);
  assert.deepEqual(saved.ids,p.ids); assert.equal(drReport(saved,false).ids.length,0);
  // 剪贴板权限异步返回：离开后仍记入原卷，不能覆盖别的修改或带入重做。
  let allow;
  navigator.clipboard.writeText=()=>new Promise(resolve=>{allow=resolve;});
  p.copied={}; drSave();
  const leaving=drCopy(p,true,{}); DR_ST.p=null;
  const latest=drFind(p.id); latest.time++; store.set('drill:papers',[latest]);
  allow(); await leaving;
  assert.equal(drFind(p.id).time,latest.time); assert.deepEqual(Object.keys(drFind(p.id).copied),final.ids);
  DR_ST.p=p;
  const resetting=drCopy(p,true,{}); drClear(p); drSave(); allow(); await resetting;
  assert.deepEqual(drFind(p.id).copied,{});
  console.log('清单通过：即时对错开关、交卷前后、模拟题名、增量去重和全量复制。');
  console.log('旧卷与重做通过：旧卷可直接读取，重做清除标记和复制记录。');
}
vm.runInContext('('+verify.toString()+')()',ctx,{filename:'check-drill-sprint'})
  .catch(e=>{ console.error(e); process.exitCode=1; });
