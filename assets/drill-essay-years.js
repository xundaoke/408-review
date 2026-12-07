/* 大题样式索引：题目的原题号/科目/材料关系保存在原对象里，展示时使用本卷编号。 */
function drEssayHistory(){
  if(DR_ST.essayHistory) return DR_ST.essayHistory;
  const history=new Map(), essays=Object.values(DB.qs).filter(q=>q.kind==='综合');
  for(const year of drYears()){
    const byCourse={};
    for(const k of DR_ORDER) byCourse[k]=essays.filter(q=>q.year===year && q.course===k).sort((a,b)=>a.no-b.no);
    if(!DR_ORDER.every(k=>byCourse[k].length===DR_SLOT[k][1])) continue;
    // 早期的算法设计排在数据结构第二题；两道都是算法设计时沿用原顺序。
    if(drEssayRole(byCourse.ds[0])!=='算法设计' && drEssayRole(byCourse.ds[1])==='算法设计') byCourse.ds.reverse();
    history.set(year,byCourse);
  }
  return DR_ST.essayHistory=history;
}
function drEssayBands(selected){
  const years=[...new Set(selected)].filter(y=>drEssayHistory().has(y)).sort((a,b)=>b-a);
  const size=years.length<=2 ? 1 : years.length<=5 ? 2 : years.length<=10 ? 4 : 5;
  const bands=[];
  for(let i=0;i<years.length;i+=size){
    const group=years.slice(i,i+size);
    bands.push({years:group,mass:group.length*Math.ceil((years.length-i)/size)});
  }
  return bands;
}
function drBandLabel(years){
  if(years.length===1) return String(years[0]);
  const ascending=[...years].sort((a,b)=>a-b);
  return ascending.at(-1)-ascending[0]+1===years.length ? ascending[0]+'–'+ascending.at(-1) : ascending.join('、');
}
function drBandSummary(bands){
  const total=bands.reduce((n,b)=>n+b.mass,0);
  return bands.map(b=>drBandLabel(b.years)+' 年 '+(100*b.mass/total).toFixed(1).replace(/\.0$/,'')+'%').join(' · ');
}

// 归并的是解题动作，而非整章。例如组号/标记位的拆分也出现在 TLB 题。
const DR_METHOD_TOPICS=[
  ['拆地址并定位条目','cache-addr co3-vmall co3-tlb co3-vm os3-page os3-seg'],
  ['沿访问序列判命中或替换','cache-array cache-repl co3-vmall os3-replace'],
  ['计算传输或处理开销','co7-cost co6-bw co6-tx co3-inter co1-perf'],
  ['解码指令字段与操作数','co4-fmt co4-addr'],
  ['跟踪机器指令的执行','co4-asm co4-endian'],
  ['从数据通路推出控制信号','co5-uop co5-dp'],
  ['画流水线与计算阻塞','co5-hazard co5-pipe'],
  ['判断机器数表示与溢出','co2-addsub co2-cast co2-float co2-int'],
  ['查索引或目录定位磁盘块','os4-index os4-dir'],
  ['跟踪阻塞、唤醒及内核切换','os2-state os1-mode os5-io'],
  ['推演窗口、确认与传输过程','cn3-arq cn5-tcp cn5-cwnd'],
  ['根据网络信息填写转发表','cn4-route cn4-fwd'],
  ['跟踪图中的路径和先后关系','ds6-shortest ds6-aoe ds6-topo'],
  ['推演归并与归并段变化','ds8-ext ds8-merge'],
  ['推演线性结构的出入操作与状态','ds3-stackseq ds3-queue'],
  ['建堆并维护堆顶元素','ds5-heap ds8-select']
].map(([name,topics])=>[name,new Set(topics.split(' '))]);
// ds2-algo 是整章共用的“算法大题答题模板”，不能单凭这个标签判两题相似。
const DR_ALGORITHM_METHODS=[
  ['移动链表指针并维护相对位置','2009-42 2012-42 2019-41'],
  ['扫描线性表并维护计数或极值','2013-41 2015-41 2018-41 2020-41 2025-41'],
  ['在有序序列中缩小查找区间','2011-42 2020-41'],
  ['在顺序表内分区或原地重排','2010-42 2016-43'],
  ['遍历树并汇总结点信息','2014-41 2017-41 2022-41 2026-41'],
  ['根据邻接结构统计或更新顶点度数','2021-41 2023-41 2024-41'],
  ['沿图的邻接关系搜索顶点','2024-41']
].map(([name,ids])=>[name,new Set(ids.split(' '))]);
const drMethodCache=new WeakMap();
function drExamMethods(q){
  if(!drMethodCache.has(q)){
    const methods=DR_METHOD_TOPICS.filter(([,topics])=>q.kps?.some(k=>topics.has(k))).map(([name])=>name);
    if(q.course==='ds'){
      for(const [name,ids] of DR_ALGORITHM_METHODS) if(ids.has(q.id)) methods.push(name);
    }else{
      const role=drEssayRole(q); if(role) methods.push(role);
    }
    drMethodCache.set(q,methods);
  }
  return drMethodCache.get(q);
}
function drSharedTopic(ref,q){
  return ref.kps?.find(k=>k!=='ds2-algo' && q.kps?.includes(k));
}
function drSimilarEssay(ref,q){
  return ref.course===q.course && (drSharedTopic(ref,q) ||
    drExamMethods(ref).some(m=>drExamMethods(q).includes(m)));
}
// 系统抽样再随机分派：每组的边际概率仍等于质量占比；完整卷的五组不会挤进同一档。
function drSampleEssayYears(bands,n){
  const total=bands.reduce((sum,b)=>sum+b.mass,0);
  const step=total/n, start=Math.random()*step, years=[];
  let bi=0, upper=bands[0].mass;
  for(let i=0;i<n;i++){
    while(bi<bands.length-1 && start+i*step>=upper) upper+=bands[++bi].mass;
    years.push(drAny(bands[bi].years));
  }
  for(let i=years.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [years[i],years[j]]=[years[j],years[i]];
  }
  return years;
}
function drStylePlan(bands,books){
  const history=drEssayHistory(), years=bands.flatMap(b=>b.years), slots={};
  for(const k of books){
    slots[k]=Array.from({length:DR_SLOT[k][1]},(_,i)=>{
      const refs=years.map(year=>history.get(year)[k][i]);
      return {refs,algorithm:k==='ds' && i===0};
    });
  }
  return {bands,years,books,slots,bins:new Map()};
}
function drStyleGroups(plan){
  const n=plan.books.length+Number(plan.books.includes('ds'));
  const years=drSampleEssayYears(plan.bands,n),history=drEssayHistory();
  let i=0;
  return plan.books.map(k=>{
    const group=history.get(years[i++])[k];
    return k==='ds' ? [group[0],history.get(years[i++]).ds[1]] : group;
  });
}
function drStyleBin(plan,refs,qs){
    const k=refs[0].course,key=refs.map(q=>q.id).join('/');
    if(!plan.bins.has(key)){
      // 数据结构两个位置独立选年，长期使用时限制缓存中的组合数。
      if(plan.bins.size>=96) plan.bins.delete(plan.bins.keys().next().value);
      plan.bins.set(key,drEssayBundles(refs,qs[k]['综合'],plan.slots[k]));
    }
    return plan.bins.get(key);
}
function drStyleBudget(plan,groups,qs){
  return drEssayBudget(groups.map(refs=>drStyleBin(plan,refs,qs)),plan.books.length===4);
}
// 小题池可能没有某年的对应考法。按科枚举可行样式和分值（不枚举整卷）。
// 恢复时先满足混档，其次最少换档，再最少换年。只记录最后真正匹配的参考题。
function drRecoverStyle(plan,preferred,qs,randomTies=false){
  if(!plan.options){
    plan.options=plan.books.map(k=>{
      const history=drEssayHistory(), opts=[];
      for(const y of plan.years){
        const rows=history.get(y)[k];
        const groups=k==='ds' ? plan.years.map(z=>[rows[0],history.get(z).ds[1]]) : [rows];
        for(const refs of groups){
          const points=[...drStyleBin(plan,refs,qs).keys()];
          if(points.length) opts.push({refs,points});
        }
      }
      return opts;
    });
  }
  const bandOf=y=>plan.bands.findIndex(b=>b.years.includes(y));
  const full=plan.books.length===4;
  // band=-1 尚未选，-2 已混档，其余为唯一已选档。相同状态只留代价最低的路径。
  let states=[{total:0,band:-1,cost:0,groups:[]}];
  for(const [i,opts] of plan.options.entries()){
    const next=new Map(),target=preferred[i];
    const offers=new Map();
    const order=randomTies ? [...opts] : opts;
    if(randomTies) for(let j=order.length-1;j>0;j--){
      const partner=Math.floor(Math.random()*(j+1));
      [order[j],order[partner]]=[order[partner],order[j]];
    }
    for(const {refs,points} of order){
      const years=refs[0].course==='ds' ? refs.map(q=>q.year) : [refs[0].year];
      const bands=years.map(bandOf),band=bands.every(b=>b===bands[0])?bands[0]:-2;
      const cost=years.reduce((sum,y,j)=>sum+(bands[j]!==bandOf(target[j].year)?16:0)+(y!==target[j].year?1:0),0);
      for(const pointsHere of points){
        const key=band+':'+pointsHere, prev=offers.get(key);
        if(!prev || cost<prev.cost) offers.set(key,{pointsHere,band,cost,refs});
      }
    }
    for(const s of states) for(const o of offers.values()){
      const total=s.total+o.pointsHere;
      if(full && total>70) continue;
      const band=s.band===-1 || s.band===o.band ? o.band : -2;
      const key=total+':'+band,cost=s.cost+o.cost;
      if(!next.has(key) || next.get(key).cost>cost) next.set(key,{total,band,cost,groups:[...s.groups,o.refs]});
    }
    states=[...next.values()];
  }
  const valid=states.filter(s=>!full || s.total===70);
  const mixed=full && plan.bands.length>1 ? valid.filter(s=>s.band===-2) : [];
  const best=(mixed.length?mixed:valid).sort((a,b)=>a.cost-b.cost)[0];
  return best?.groups;
}

function drEssayOrigins(p,choices,essays){
  const lines=p.essayRefs.map((id,i)=>{
    const ref=getQ(id),q=essays[i];
    const kp=ref && q && drSharedTopic(ref,q);
    const method=ref && q && drExamMethods(ref).find(m=>drExamMethods(q).includes(m));
    const reason=(kp && DB.kps[kp]?.title) || method || '';
    return '本卷第 '+(choices.length+i+1)+' 题参考 '+esc(id.split('-')[0])+' 年'+(reason?'（'+esc(reason)+'）':'');
  });
  const i=essays.findIndex(q=>q.course==='co');
  if(i>=0 && i+1<essays.length && DR_SHARED[p.essayRefs[i+1]]?.parent===p.essayRefs[i]){
    lines.push(DR_SHARED[essays[i+1].id]?.parent===essays[i].id ? '计组两题共用材料' : '计组样板共用材料，本卷两题各自提供所需条件');
  }
  if(p.requestedEssayRefs) lines.push('原抽样式未能同时配齐考点和分值，以上为实际采用的参考年份。');
  return '<details><summary>大题风格来源</summary><ul><li>'+lines.join('</li><li>')+'</li></ul></details>';
}
