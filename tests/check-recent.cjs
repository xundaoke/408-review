// 从任意目录运行：node src/check-recent.cjs [随机种子]。仅使用内存中的作答记录。
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
const records = new Map();
const ctx = {console,assert,document:{addEventListener(){}},addEventListener(){},
  assetExists:relative=>fs.existsSync(path.join(root,relative)),
  localStorage:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)}};
ctx.window=ctx;
ctx.seed=Number(process.argv[2] || 4082027)>>>0;
vm.createContext(ctx);
for(const m of fs.readFileSync(path.join(root,'index.html'),'utf8').matchAll(/<script src="([^"]+)"/g)){
  vm.runInContext(fs.readFileSync(path.join(root,m[1]),'utf8'),ctx,{filename:m[1]});
}
function verify(){
  mergeBank(); loadMock();
  let state=seed;
  Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0; return state/4294967296;};
  // 第一组回归覆盖升级前保存的“近年风格”方案（没有 essayYears 字段）。
  const saved=drDefault(); delete saved.essayYears;
  const c=drFull(saved); c.years=drYears(); c.src=['real'];
  assert.equal(c.essayYears,null);
  assert(drIsRecent(c));
  const templates=drRecentTemplates();
  assert.deepEqual(Array.from(templates,t=>t[0].year),[2022,2023,2024,2025,2026]);
  assert.equal(drRecentPoints(getQ('2018-42')),12);
  assert.equal(drRecentPoints(getQ('2019-46')),7);
  assert.equal(drRecentPoints(getQ('2017-41')),15);
  assert(drCanUseRecent(getQ('2010-3'))); // 四幅带 A—D 图注的图本身就是选项
  for(const q of [...Object.values(DB.qs),...Object.values(DB.mq)].filter(drCanUseRecent)){
    const html=drRecentStem(q,{});
    for(const m of html.matchAll(/<img\b[^>]*?\bsrc="([^"]+)"/g)) assert(assetExists(m[1]),q.id+' 缺图 '+m[1]);
  }
  const counts={}, chapterReport={}, combined={};
  const unique=new Set();
  const osPoolRoles = new Set(drPool(c).filter(q=>q.course==='os' && q.kind==='综合' && drCanUseRecent(q)).map(drEssayRole));
  let pairs=0, inserts=0, allPV=0, allMutex=0;
  for(let i=0;i<1000;i++){
    const p=drGen(c);
    assert(p,DR_ST.drawError);
    const t=templates.find(t=>t[0].year===p.referenceYear);
    const {C,E,N}=drOrder(p);
    assert.equal(new Set(p.ids).size,47);
    assert.equal(C.length,40); assert.equal(E.length,7);
    assert.equal(C.reduce((a,q)=>a+drRecentPoints(q),0),80);
    assert.equal(E.reduce((a,q)=>a+drRecentPoints(q),0),70);
    assert.deepEqual(DR_ORDER.map(k=>[C.filter(q=>q.course===k).length,E.filter(q=>q.course===k).length]),
      [[11,2],[11,2],[10,2],[8,1]]);
    counts[p.referenceYear]=(counts[p.referenceYear]||0)+1;
    unique.add(p.ids.join(','));
    const expected=t.filter(q=>q.kind==='综合' && q.course==='os').map(drEssayRole);
    const os=E.filter(q=>q.course==='os').map(drEssayRole);
    if(expected.every(tag=>!tag || osPoolRoles.has(tag)))
      for(const tag of ['写 P/V 操作','分析互斥机制','进程调度']) assert.equal(os.includes(tag),expected.includes(tag));
    allPV+=Number(os.includes('写 P/V 操作')); allMutex+=Number(os.includes('分析互斥机制'));
    const ch=chapterReport[p.referenceYear]??={choice:0,essay:0,fromTo:{}};
    for(const [j,q] of [...C,...E].entries()){
      const ref=t[j];
      assert.equal(q.course,ref.course);
      assert(!DR_UNSUITABLE.has(q.id));
      assert(!drOldMap()[q.id]);
      assert(!q.mock && c.years.includes(q.year));
      if(q.ch===ref.ch) ch[q.kind==='选择'?'choice':'essay']++;
      else{
        assert(templates.some(tt=>tt.some(r=>r.course===q.course&&r.kind===q.kind&&r.ch===q.ch)));
        const k=ref.ch+'→'+q.ch; ch.fromTo[k]=(ch.fromTo[k]||0)+1;
      }
      const m=DR_SHARED[q.id];
      if(!m || m.independent) continue;
      const html=drRecentStem(q,N);
      if(N[m.parent]){
        pairs++; assert(html.includes('共用材料见本卷第 '+N[m.parent]+' 题'));
      }else{
        inserts++; assert(html.includes('本题共用材料')); assert(drSharedBlocks(q).length);
      }
      assert(!html.includes('[[q:') && !html.includes('对于上题'));
    }
    store.set('drill:papers',[]); // 逐卷验证，不对不断增长的模拟存档作性能测试
  }
  assert.equal(unique.size,1000); assert(pairs>0 && inserts>0);
  for(const t of templates){
    const yr=t[0].year,n=counts[yr]; assert(n>125 && n<275);
    assert.equal(chapterReport[yr].choice,40*n);
    combined[yr]={套数:n,选择题同章率:'100%',大题同章率:(100*chapterReport[yr].essay/(7*n)).toFixed(1)+'%',换章:chapterReport[yr].fromTo};
  }
  // 不靠抽样碰到边界：单独出题和重新编号必须产生可实际作答的材料。
  for(const [id,m] of Object.entries(DR_SHARED)){
    const q=getQ(id); assert(q && getQ(m.parent));
    const solo=drRecentStem(q,{}), together=drRecentStem(q,{[m.parent]:3});
    if(!m.independent){
      assert(solo.includes('本题共用材料'),id); assert(drSharedBlocks(q).length,id);
      assert(together.includes('本卷第 3 题'),id); assert(!together.includes('本题共用材料'),id);
    }
  }
  assert(drRecentStem(getQ('2019-46'),{}).includes('00401025'));
  assert(drRecentStem(getQ('2016-36'),{}).includes('<svg'));
  assert(!drRecentStem(getQ('2015-44'),{}).includes('下面的答案'));
  const old=drFull({mode:'paper',weight:'high',orig:0,books:[...DR_ORDER],years:c.years,src:['real']});
  assert(!drIsRecent(old)); assert.equal(drGen(old).referenceYear,undefined);
  assert.deepEqual(drPick({...c,mode:'orig',orig:2016}),Array.from({length:47},(_,i)=>'2016-'+(i+1)));
  assert.equal(drPick({...c,mode:'topic',chs:['ds2'],nC:3,nE:0}).length,3);
  const single=drGen({...c,books:['cn'],src:['real']});
  assert(single && single.ids.length===9 && single.ids.every(id=>!getQ(id).mock && getQ(id).course==='cn'));
  const real=drGen({...c,src:['real']}); assert(real && real.ids.every(id=>c.years.includes(getQ(id).year)));
  const empty={...c,years:[],src:['real']}; assert(!drHint(empty).ok); assert.equal(drGen(empty),null);
  const before=drPapers().length;
  const restricted={...c,src:['real'],years:[2019],status:'todo'};
  for(const q of Object.values(DB.qs)) if(q.year===2019 && q.kind==='综合') store.set('q:'+q.id,'ok');
  assert(!drHint(restricted).ok); assert.equal(drGen(restricted),null); assert.equal(drPapers().length,before);
  const fixed=new Set(['2019-41','2019-42','2017-43','2017-44','2019-43','2019-44','2018-47']);
  for(const q of Object.values(DB.qs)) if(q.kind==='综合') store.set('q:'+q.id,fixed.has(q.id)?'':'ok');
  const offBudget={...c,src:['real'],status:'todo'};
  assert.match(drHint(offBudget).html,/无法.*70 分/);
  assert.equal(drGen(offBudget),null); assert.equal(drPapers().length,before);
  console.log(JSON.stringify({seed,样本:1000,不同卷:unique.size,写PV:allPV,分析互斥机制:allMutex,同卷引用:pairs,单抽附材料:inserts,按样板:combined},null,2));
}
vm.runInContext('('+verify.toString()+')()',ctx,{filename:'check-recent'});
function verifyEssayYears(){
  const history=drEssayHistory(), all=[...history.keys()];
  assert.deepEqual(all,Array.from({length:18},(_,i)=>2009+i));
  for(const [year,courses] of history){
    const questions=Object.values(courses).flat();
    assert.equal(new Set(questions.map(q=>q.id)).size,7);
    assert(questions.every(q=>q.year===year));
    assert.equal(drEssayRole(courses.ds[0]),'算法设计');
  }
  for(const y of [2009,2010,2011,2012]) assert.equal(history.get(y).ds[0].no,42);
  assert.equal(history.get(2016).cn[0].no,41);
  assert.deepEqual(history.get(2019).co.map(q=>q.no),[45,46]);
  const cfg=drDefault();
  cfg.years=all; cfg.src=['real'];
  assert.deepEqual(cfg.essayYears,all);
  const allowed=drPool(cfg).filter(drCanUseRecent), allowedIds=new Set(allowed.map(q=>q.id));
  const gap=[2009,2012,2018,2022,2026];
  assert.deepEqual(drEssayBands(gap).map(b=>b.years),[[2026,2022],[2018,2012],[2009]]);
  assert.deepEqual(drEssayBands([2019,2026]).map(b=>b.mass),[2,1]);
  assert.equal(drHint({...cfg,essayYears:[]}).ok,false);
  assert.equal(drRecentDraw({...cfg,essayYears:[]}).ids,undefined);
  const singleStyle=drRecentDraw({...cfg,essayYears:[2016],books:['cn']});
  assert.deepEqual(singleStyle.essayRefs,['2016-41']); assert.equal(singleStyle.ids.length,9);
  const summary=[];
  for(const [n,mass] of [[5,[6,4,1]],[10,[12,8,2]],[18,[20,15,10,3]]]){
    let state=seed;
    Math.random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
    cfg.essayYears=all.slice(-n);
    const bands=drEssayBands(cfg.essayYears), total=mass.reduce((a,b)=>a+b,0);
    assert.deepEqual(bands.map(b=>b.mass),mass);
    const perPosition=Array.from({length:7},()=>mass.map(()=>0));
    const sampledYears=Array.from({length:7},()=>new Map());
    const seen=new Set();
    let wantPair=0,paired=0,sameChapter=0,methodOnly=0,adjusted=0,changedBand=0;
    for(let i=0;i<1000;i++){
      const p=drGen(cfg); assert(p,DR_ST.drawError);
      assert.deepEqual(drFind(p.id).essayRefs,p.essayRefs);
      const {C,E,N}=drOrder(p),refs=p.essayRefs.map(getQ),candidate=[...C,...E];
      assert.equal(C.length,40); assert.equal(E.length,7);
      assert.equal(new Set(p.ids).size,47); seen.add(p.ids.join(','));
      assert.deepEqual(DR_ORDER.map(k=>[C.filter(q=>q.course===k).length,E.filter(q=>q.course===k).length]),
        [[11,2],[11,2],[10,2],[8,1]]);
      assert.equal(C.reduce((s,q)=>s+drRecentPoints(q),0),80);
      assert.equal(E.reduce((s,q)=>s+drRecentPoints(q),0),70);
      assert(candidate.every(q=>allowedIds.has(q.id)));
      assert(candidate.every(q=>!q.mock && cfg.years.includes(q.year)));
      assert(candidate.every(q=>!drOldMap()[q.id]));
      const template=drRecentTemplates().find(t=>t[0].year===p.referenceYear);
      assert(template); assert(C.every((q,j)=>q.ch===template[j].ch));
      const usedBands=new Set();
      if(p.requestedEssayRefs) adjusted++;
      refs.forEach((ref,j)=>{
        const course=E[j].course,slot=[0,1,0,1,0,1,0][j];
        assert.equal(ref.id,history.get(ref.year)[course][slot].id);
        const band=bands.findIndex(b=>b.years.includes(ref.year));
        assert(band>=0); usedBands.add(band); perPosition[j][band]++;
        const requested=p.requestedEssayRefs ? getQ(p.requestedEssayRefs[j]) : ref;
        sampledYears[j].set(requested.year,1+(sampledYears[j].get(requested.year)||0));
        if(!bands[band].years.includes(requested.year)) changedBand++;
        assert(drSimilarEssay(ref,E[j]),ref.id+' 与 '+E[j].id+' 的考点、考法均不相同');
        if(!drSharedTopic(ref,E[j])) methodOnly++;
        if(ref.ch===E[j].ch) sameChapter++;
      });
      assert(usedBands.size>=2); assert.equal(refs[2].year,refs[3].year); assert.equal(refs[4].year,refs[5].year);
      if(DR_SHARED[refs[3].id]?.parent===refs[2].id){
        wantPair++; if(DR_SHARED[E[3].id]?.parent===E[2].id) paired++;
      }
      // 若从“互斥分析”换成写 P/V，必须仍考互斥本身；不能拿任意生产者消费者题补位。
      for(const j of [4,5]) if(DR_PV_WRITING.has(E[j].id) && !DR_PV_WRITING.has(refs[j].id)){
        assert(refs[j].kps.some(k=>E[j].kps.includes(k)) || drExamMethods(refs[j]).some(t=>drExamMethods(E[j]).includes(t)));
      }
      for(const q of candidate){
        const m=DR_SHARED[q.id];
        if(!m || m.independent) continue;
        const html=drRecentStem(q,N);
        assert(N[m.parent] ? html.includes('共用材料见本卷第 '+N[m.parent]+' 题') :
          html.includes('本题共用材料') && drSharedBlocks(q).length);
      }
      store.set('drill:papers',[]);
    }
    assert.equal(seen.size,1000); assert(paired<=wantPair); assert(methodOnly>0);
    // 相同知识点或同类解题动作均可，不要求同章或来自同一份材料。
    const ref=[getQ('2019-45'),getQ('2019-46')], slots=[{},{}];
    const alternate={...ref[1],id:'alternate',ch:'co5'};
    assert(drEssayBundles(ref,[...ref,alternate],slots).get(23).items.some(([,b])=>b===alternate));
    assert(drSimilarEssay(getQ('2019-46'),{...alternate,kps:['co3-tlb']}));
    assert(!drSimilarEssay(getQ('2019-46'),{...alternate,kps:['co3-disk'],ch:'co3'}));
    assert(!drSimilarEssay(getQ('2009-42'),getQ('2018-41'))); // 同挂“算法答题模板”不足以匹配
    assert(drSimilarEssay(getQ('2026-41'),getQ('2014-41'))); // 搜索树与带权路径长度均需遍历树
    perPosition.forEach((row,j)=>row.forEach((v,i)=>{
      const p=mass[i]/total;
      assert(Math.abs(v-1000*p)<5*Math.sqrt(1000*p*(1-p))+1,'题位 '+(41+j)+' 的年代分布异常');
      for(const y of bands[i].years){
        const py=p/bands[i].years.length;
        // 同档年份等概率参与；受限题源可能没有某一年的考点或同类考法。
        // 上面使用 perPosition 验证最终采用的年代档，分别报告不可实现的具体年份调整。
        assert(Math.abs((sampledYears[j].get(y)||0)-1000*py)<5*Math.sqrt(1000*py*(1-py))+1,'档内抽样年份分布异常');
      }
    }));
    const freq=mass.map((_,i)=>[0,1,2,4,6].reduce((s,j)=>s+perPosition[j][i],0)/50);
    summary.push({参考年数:n,卷数:1000,五组各年代实际百分比:freq,各题位各档次数:perPosition,计组配套:[paired,wantPair],仅考法相似题数:methodOnly,调整参考年份卷数:adjusted,跨档调整题位:changedBand,大题同章率:(sameChapter/70).toFixed(1)+'%'});
  }
  const refs=[...gap];
  const one=drGen({...cfg,essayYears:refs,src:['real'],books:['co']});
  assert(one && one.ids.every(id=>!getQ(id).mock && getQ(id).course==='co') && one.essayRefs.every(id=>refs.includes(getQ(id).year)));
  const limited={...cfg,status:'todo'};
  for(const q of allowed) if(q.kind==='综合') store.set('q:'+q.id,'ok');
  const count=drPapers().length; assert(!drHint(limited).ok); assert.equal(drGen(limited),null); assert.equal(drPapers().length,count);
  console.log(JSON.stringify({seed,分档抽样:summary},null,1));
}
records.clear();
vm.runInContext('('+verifyEssayYears.toString()+')()',ctx,{filename:'check-essay-years'});
