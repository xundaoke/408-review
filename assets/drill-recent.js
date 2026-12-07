/* 用最近五份完整真题提供题位；题目和配套材料只来自已选题源。 */
const drIsRecent = c => c.mode==='paper' && c.recent===true;
function drRecentPoints(q){
  if(q.kind==='选择') return 2;
  return Number.isInteger(q.score) && q.score>0 ? q.score : DR_PRINTED_POINTS[q.id] || 0;
}
function drEssayRole(q){
  if(q.course==='ds') return drAlgo(q) ? '算法设计' : '';
  if(DR_PV_WRITING.has(q.id)) return '写 P/V 操作';
  if(DR_MUTEX_ANALYSIS.has(q.id)) return '分析互斥机制';
  if(q.course==='os' && q.ch==='os2' && /调度/.test(q.gist)) return '进程调度';
  return '';
}

function drSharedBlocks(q){
  const m = DR_SHARED[q.id];
  if(!m || m.independent) return [];
  const parent = getQ(m.parent);
  if(!parent) return [];
  if(m.text) return m.text;
  if(m.parts){
    if(!Array.isArray(parent.stem) || !m.parts.every(i=>parent.stem[i])) return [];
    return m.parts.map(i=>parent.stem[i]);
  }
  const s = parent.rawStem || parent.stem;
  const end = typeof s==='string' ? s.indexOf(m.before) : -1;
  return end>0 ? [{pre:s.slice(0,end).trim()}] : [];
}

function drRecentStem(q, numbers){
  const m = DR_SHARED[q.id], number = m && numbers[m.parent];
  let lead = '';
  if(m && !m.independent){
    lead = number ? '<p><button type="button" class="drb" data-dr="jump" data-n="'+number+'">共用材料见本卷第 ' + number + ' 题</button></p>'
      : '<div class="drmaterial"><b>本题共用材料</b>' + blocks(drSharedBlocks(q)) + '</div>';
  }
  const edit = s=>{
    if(typeof s!=='string') return s;
    if(m?.ref){
      const label = m.independent ? m.standalone : (number ? '本卷第 '+number+' 题' : '所附材料');
      s = s.replace(m.ref,label);
    }
    if(q.year===2016 && q.no>=33 && q.no<=41) s=s.replace(/2016 年第 33～41 题共用下图/g,'本题使用下图');
    // 原题号标在本题图/表上时，不让它指向重排后的另一道题。
    return s.replace(new RegExp('题\\s*'+q.no+'(?=\\s*(?:[（(][a-z][）)]|[-－][a-z])?\\s*[图表])','g'),'本题');
  };
  const content = Array.isArray(q.stem) ? blocks(q.stem.map(edit)) :
    q.stem ? blocks(edit(q.stem)) : rawHtml(edit(q.rawStem));
  return lead + content;
}

const drMaterialChecks = new WeakMap();
function drCanUseRecent(q){
  if(drMaterialChecks.has(q)) return drMaterialChecks.get(q);
  const body=JSON.stringify(q.stem || q.rawStem || '');
  const shared=DR_SHARED[q.id];
  // 新录入的题若明确引用另一题，须先核对材料。原题自带的图、表保留在题干里。
  const unresolved=!shared && (/\[\[q:|上(?:一)?题/.test(body) ||
    Array.from(body.matchAll(/(?:题\s*(\d{1,2})\s*(?:中|给出|所示|所述)|(\d{1,2})\s*题\s*(?:中|给出|所示|所述))/g))
      .some(m=>Number(m[1]||m[2])!==q.no));
  const choices=q.kind!=='选择' || (drAns(q) &&
    (q.options?.length===4 && q.options.every(o=>typeof o==='string' && o.trim()) ||
      ['A','B','C','D'].every(letter=>new RegExp('>'+letter+'(?:（示意重绘）)?</div>').test(body))));
  const ok=!!(choices && (q.stem||q.rawStem) && drRecentPoints(q) && !DR_UNSUITABLE.has(q.id) &&
    !unresolved && (!shared || shared.independent || drSharedBlocks(q).length));
  drMaterialChecks.set(q,ok);
  return ok;
}

function drRecentTemplates(){
  if(DR_ST.templates) return DR_ST.templates;
  const qs = Object.values(DB.qs);
  const complete = drYears().map(year=>qs.filter(q=>q.year===year).sort((a,b)=>a.no-b.no))
    .filter(p=>p.length===47 && p.every((q,i)=>q.no===i+1 && q.kind===(i<40?'选择':'综合'))
      && DR_ORDER.every(k=>['选择','综合'].every((kind,i)=>p.filter(q=>q.course===k && q.kind===kind).length===DR_SLOT[k][i])));
  return DR_ST.templates=complete.slice(-5);
}

// 按科枚举一或两道大题，按总分保留最贴合样板的组合。四科之间仅共享分值预算。
// 因此只需在很小的科目总分表上做动态规划，无须反复随机碰运气凑 70。
function drEssayBundles(refs, pool, slots){
  const ranks=refs.map((ref,i)=>{
    const peers=drRecentTemplates().map(t=>t.find(q=>q.no===ref.no && q.course===ref.course))
      .filter(Boolean).map(drRecentPoints).filter(Boolean).sort((a,b)=>a-b);
    // 只作题量近似的择优依据。入卷时使用的仍是候选题自己的分值。
    const target=drRecentPoints(ref) || peers[Math.floor(peers.length/2)];
    return pool.map(q=>{
      if(slots && (!drSimilarEssay(ref,q) || (slots[i].algorithm && drEssayRole(q)!=='算法设计'))) return Infinity;
      const targetRole=drEssayRole(ref), role=drEssayRole(q);
      const mismatch = targetRole!==role;
      const distance=target ? Math.max(0,Math.abs(drRecentPoints(q)-target)-2) : 0;
      const base=(mismatch ? 128 : 0) + (q.ch===ref.ch ? 0 : 16) + distance;
      if(!slots) return base;
      // “写 P/V”影响整组的作答方式；缺少互斥辨析题时优先换其他分析题。
      const changedPV=(role==='写 P/V 操作')!==(targetRole==='写 P/V 操作');
      return (changedPV?10000:0) + (mismatch && targetRole ? 12 : 0) + distance;
    });
  });
  const byPoints = new Map();
  function offer(points,cost,items){
    let bin=byPoints.get(points);
    if(!bin || cost<bin.cost){ bin={points,cost,items:[]}; byPoints.set(points,bin); }
    if(cost===bin.cost) bin.items.push(items);
  }
  for(let i=0;i<pool.length;i++){
    const a=pool[i], pa=drRecentPoints(a);
    if(!Number.isFinite(ranks[0][i])) continue;
    if(refs.length===1){ offer(pa,ranks[0][i],[a]); continue; }
    for(let j=0;j<pool.length;j++){
      const b=pool[j];
      if(!Number.isFinite(ranks[1][j]) || a===b || DR_SHARED[a.id]?.parent===b.id) continue;
      offer(pa+drRecentPoints(b),ranks[0][i]+ranks[1][j],[a,b]);
    }
  }
  return byPoints;
}

function drEssayBudget(bins, full){
  const stages=[new Map([[0,{cost:0,paths:[]}]])];
  for(const course of bins){
    const next=new Map();
    for(const [before,prev] of stages[stages.length-1]){
      for(const bin of course.values()){
        const total=before+bin.points;
        if(full && total>70) continue;
        const cost=prev.cost+bin.cost;
        let target=next.get(total);
        if(!target || cost<target.cost){ target={cost,paths:[]}; next.set(total,target); }
        if(cost===target.cost) target.paths.push({before,bin});
      }
    }
    stages.push(next);
  }
  const last=stages[stages.length-1];
  if(!last.size) return null;
  if(full) return last.has(70) ? {stages,totals:[70]} : null;
  const min=Math.min(...Array.from(last.values(),x=>x.cost));
  return {stages,totals:Array.from(last.keys()).filter(k=>last.get(k).cost===min)};
}
const drAny = xs=>xs[Math.floor(Math.random()*xs.length)];

function drRecentPrepare(cfg){
  const templates=drRecentTemplates();
  if(!templates.length) return {error:'题库中没有结构完整的真题样板。'};
  const books=DR_ORDER.filter(k=>cfg.books.includes(k));
  if(!books.length) return {error:'请先选择科目。'};
  const bands=Array.isArray(cfg.essayYears) ? drEssayBands(cfg.essayYears) : null;
  if(bands && !bands.length) return {error:'请至少选择一个大题风格参考年份。'};
  const pool=drPool(cfg);
  // ID 集合反映年份、来源、旧考点和实际未做状态；错题权重在抽取时读取。
  const key=(bands ? bands.flatMap(b=>b.years).join(',') : 'legacy')+'|'+books.join(',')+'|'+pool.map(q=>q.id).join(',');
  if(DR_ST.recentCache?.key===key) return DR_ST.recentCache.value;
  const sets={}, qs={}, style=bands ? drStylePlan(bands,books) : null;
  for(const k of books){
    qs[k]={};
    for(const [idx,kind] of ['选择','综合'].entries()){
      const chapters=new Set(templates.flat().filter(q=>q.course===k && q.kind===kind).map(q=>q.ch));
      const candidates=pool.filter(q=>q.course===k && q.kind===kind && drCanUseRecent(q) &&
        (style && idx ? style.slots[k].some(slot=>slot.refs.some(ref=>drSimilarEssay(ref,q))) : chapters.has(q.ch)));
      qs[k][kind]=candidates;
      if(candidates.length<DR_SLOT[k][idx]) return {error:COURSE[k]+kind+'题需 '+DR_SLOT[k][idx]+' 道，当前范围中符合参考考点或考法、材料完整'+(idx?'且分值明确':'')+'的只有 '+candidates.length+' 道。'};
    }
  }
  if(style){
    // 优先检查一个样式组合，稀疏题池才枚举其他年份的可行解。
    const probe=books.map(k=>drEssayHistory().get(style.years[0])[k]);
    if(!drStyleBudget(style,probe,qs) && !drRecoverStyle(style,probe,qs))
      return {error:'当前范围无法按各题位的知识点或考法配齐'+(books.length===4?' 70 分大题':'大题')+'，请扩大实际题源或大题参考年份。'};
  }
  for(const tpl of templates){
    const refs=tpl.filter(q=>books.includes(q.course)), essayRefs=refs.filter(q=>q.kind==='综合');
    if(style){ sets[tpl[0].year]={choices:refs.filter(q=>q.kind==='选择')}; continue; }
    const groups=books.map(k=>essayRefs.filter(q=>q.course===k));
    const bins=groups.map(group=>drEssayBundles(group,qs[group[0].course]['综合']));
    const budget=drEssayBudget(bins,books.length===4);
    if(!budget) return {error:'所选题源中的合格大题无法按各科题数凑足 70 分，请扩大年份或来源。'};
    sets[tpl[0].year]={choices:refs.filter(q=>q.kind==='选择'),groups,budget};
  }
  const value={sets,qs,style}; DR_ST.recentCache={key,value}; return value;
}

function drRecentDraw(cfg){
  const plan=drRecentPrepare(cfg);
  if(plan.error) return plan;
  const year=Number(drAny(Object.keys(plan.sets))), {choices}=plan.sets[year];
  const already=new Set(), chosen=[], reserved=new Set(), marks=new Map();
  const weight=q=>{
    if(cfg.status!=='bad') return 1;
    if(!marks.has(q.id)) marks.set(q.id,qMark(q.id)==='bad'?30:1);
    return marks.get(q.id);
  };
  const partner=q=>already.has(DR_SHARED[q.id]?.parent) || reserved.has(q.id);
  function remember(q){ already.add(q.id); if(DR_SHARED[q.id]) reserved.add(DR_SHARED[q.id].parent); }
  // 先满足各题位的同章配额，再为缺章题位补题，避免提前占用别章的唯一候选。
  const filled=new Map();
  for(const exact of [true,false]) for(const ref of choices){
    if(filled.has(ref.no)) continue;
    const available=plan.qs[ref.course]['选择'].filter(q=>!already.has(q.id) && (!exact || q.ch===ref.ch));
    if(!available.length) continue;
    const q=drW(available,q=>weight(q)*(ref.kps?.[0] && ref.kps[0]===q.kps?.[0]?4:1)*(partner(q)?8:1));
    remember(q); filled.set(ref.no,q);
  }
  choices.forEach(ref=>chosen.push(filled.get(ref.no)));
  let groups=plan.style ? drStyleGroups(plan.style) : plan.sets[year].groups;
  let requestedEssayRefs;
  let budget=plan.style ? drStyleBudget(plan.style,groups,plan.qs) : plan.sets[year].budget;
  if(!budget && plan.style){
    requestedEssayRefs=groups.flat().map(q=>q.id);
    groups=drRecoverStyle(plan.style,groups,plan.qs,true);
    if(!groups) return {error:'当前范围无法配齐符合参考考点或考法的大题。'};
    budget=drStyleBudget(plan.style,groups,plan.qs);
  }
  let total=drAny(budget.totals);
  const bins=[];
  for(let i=groups.length;i>0;i--){
    const path=drAny(budget.stages[i].get(total).paths);
    bins.unshift(path.bin); total=path.before;
  }
  bins.forEach((bin,i)=>{
    const refs=groups[i];
    const items=drW(bin.items,list=>{
      let w=1;
      for(let j=0;j<list.length;j++){
        const q=list[j];
        w*=weight(q)*(q.kps?.[0] && q.kps[0]===refs[j].kps?.[0]?2:1);
        if(partner(q) || list.some(other=>other.id===DR_SHARED[q.id]?.parent)) w*=plan.style ? 1.5 : 8;
        if(plan.style && drSharedTopic(refs[j],q)) w*=1.5;
      }
      return w;
    });
    items.forEach(q=>{remember(q);chosen.push(q);});
  });
  const draw={ids:chosen.map(q=>q.id),referenceYear:year};
  if(plan.style) draw.essayRefs=groups.flat().map(q=>q.id);
  if(requestedEssayRefs) draw.requestedEssayRefs=requestedEssayRefs;
  return draw;
}
