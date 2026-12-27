{
const $=s=>document.querySelector(s);
const p2=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const todayS=()=>fmt(new Date());
const nowS=()=>{const d=new Date();return p2(d.getHours())+':'+p2(d.getMinutes())};
const md=s=>s?(+s.slice(5,7))+'/'+(+s.slice(8,10)):'';
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const num=v=>{const n=parseFloat(String(v??'').replace(/[^\d.\-]/g,''));return isFinite(n)?n:0};
const addMonths=(s,m)=>{if(!s||!m)return'';const d=new Date(s+'T00:00'),day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+m);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(day,last));return fmt(d)};
const daysTo=s=>Math.round((new Date(s+'T00:00')-new Date(todayS()+'T00:00'))/864e5);
/* 成貓一般參考體重（公斤），僅供參考 */
const BR=[['米克斯（混種）',3,5.5],['玳瑁貓（毛色，用一般家貓範圍）',3,5.5],['英國短毛貓',4,8],['美國短毛貓',3.5,7],['蘇格蘭摺耳貓',2.7,6],['布偶貓',4.5,9],['波斯貓',3,5.5],['異國短毛貓（加菲貓）',3,6],['曼赤肯（短腿貓）',2.2,4],['緬因貓',4.5,11],['俄羅斯藍貓',3,5.5],['暹羅貓',2.5,5.5],['孟加拉貓',3.5,7],['阿比西尼亞貓',3,5],['挪威森林貓',4,9],['伯曼貓',3,6],['喜馬拉雅貓',3,5.5],['德文捲毛貓',2.5,4.5],['斯芬克斯（無毛貓）',3,5.5],['土耳其安哥拉貓',2.5,5],['其他',0,0]];
const AMT=['整罐','半罐','幾口','沒吃'],LIKE=['愛吃','可以','不愛','不吃'],ADD=['益生菌','磷蝦油'],CAT=['食物','砂','用品','醫療','美容','其他'];
const REASON=['看醫生','疫苗','結紮','血檢','換藥','驅蟲','晶片','藥品','其他'];
const KIND=['疫苗','體內驅蟲','體外驅蟲','其他'],EVERY=[['1 個月',1],['3 個月',3],['半年',6],['1 年',12],['不重複',0]];
const S={cats:[],w:[],c:[],m:[],r:[],v:[]};
let tab='w',sheet=null,lastDel=null,toastTimer=0,cur=null;
try{cur=localStorage.getItem('cat')}catch{}

/* ---------- cats ---------- */
const cats=()=>[...S.cats].sort((a,b)=>(a.n||0)-(b.n||0));
const curId=()=>{const l=cats();return l.find(c=>c.id===cur)?.id||l[0]?.id||'c1'};
const curCat=()=>S.cats.find(c=>c.id===curId())||{id:'c1'};
const mine=k=>S[k].filter(x=>(x.pet||'c1')===curId());
const setCur=id=>{cur=id;try{localStorage.setItem('cat',id)}catch{}render()};
function ageM(b){if(!b)return null;const t=new Date(),d=new Date(b+'T00:00');let m=(t.getFullYear()-d.getFullYear())*12+t.getMonth()-d.getMonth();if(t.getDate()<d.getDate())m--;return m<0?null:m}
const ageS=m=>m==null?'':m<12?m+' 個月':Math.floor(m/12)+' 歲'+(m%12?' '+m%12+' 個月':'');
const range=c=>{const b=BR.find(x=>x[0]===c.breed);return b&&b[1]?{lo:b[1],hi:b[2]}:null};
function renderTop(){
 const p=curCat();$('#name').textContent=p.name||'我的貓咪';
 const bits=[p.breed,ageS(ageM(p.bday))].filter(Boolean);$('#sub').textContent=bits.length?bits.join(' · '):'點右邊設定名字、生日和品種';
 const l=cats(),pets=$('#pets');pets.hidden=l.length<2;
 pets.innerHTML=l.length<2?'':l.map(c=>`<button type="button" data-cat="${esc(c.id)}" aria-pressed="${c.id===curId()}">${esc(c.name||'未命名')}</button>`).join('');
}
function renderDue(){
 const list=mine('r').filter(x=>x.next&&daysTo(x.next)<=14).sort((a,b)=>a.next.localeCompare(b.next));
 $('#due').innerHTML=list.map(x=>{const d=daysTo(x.next);return`<button type="button" class="${d<0?'over':''}" data-k="r" data-id="${esc(x.id)}"><span>${esc(x.name||x.kind)}</span><span>${d<0?'已過期 '+(-d)+' 天':d===0?'今天到期':'還有 '+d+' 天'}</span></button>`}).join('');
}

/* ---------- views ---------- */
let modes={w:'chart',c:'chart',m:'chart',r:'chart'},mSel='';
try{Object.assign(modes,JSON.parse(localStorage.getItem('modes')||'{}'))}catch{}
const modeBar=()=>`<div class="mode" role="group" aria-label="顯示方式">${[['chart','圖表'],['list','列表']].map(([v,l])=>`<button type="button" data-mode="${v}" aria-pressed="${modes[tab]===v}">${l}</button>`).join('')}</div>`;
const isChart=()=>modes[tab]!=='list';
function donut(parts,top,bottom){
 const tot=parts.reduce((a,p)=>a+p.v,0)||1,R=52,C=2*Math.PI*R;let off=0;
 const segs=parts.filter(p=>p.v>0).map(p=>{const len=p.v/tot*C,g=parts.filter(q=>q.v>0).length>1?3:0,s=`<circle r="${R}" cx="70" cy="70" fill="none" stroke="${p.color}" stroke-width="20" stroke-dasharray="${Math.max(len-g,0.01)} ${C}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)" stroke-linecap="butt"/>`;off+=len;return s}).join('');
 return`<svg class="donut" viewBox="0 0 140 140" role="img" aria-label="${esc(top)} ${esc(bottom)}"><circle r="${R}" cx="70" cy="70" fill="none" stroke="var(--card)" stroke-width="20"/>${segs}<text x="70" y="68" text-anchor="middle" class="dt">${esc(top)}</text><text x="70" y="88" text-anchor="middle" class="db">${esc(bottom)}</text></svg>`;
}
const legend=parts=>`<div class="legend">${parts.filter(p=>p.v>0).map(p=>`<div><i style="background:${p.color}"></i><span>${esc(p.label)}</span><b>${esc(p.show??p.v)}</b></div>`).join('')}</div>`;
const wSort=()=>mine('w').sort((a,b)=>(a.d+a.t).localeCompare(b.d+b.t));
function viewW(){
 const all=wSort();if(!all.length)return'<p class="empty">還沒有體重紀錄，按上面的「體重」開始記。</p>';
 const last=all[all.length-1],kg=all.map(x=>x.kg),c=curCat(),r=range(c),am=ageM(c.bday);
 const days={};all.forEach(x=>(days[x.d]=days[x.d]||[]).push(x));
 const keys=Object.keys(days).sort().reverse();
 let rl='';
 if(r)rl=am!=null&&am<12?'未滿一歲，成貓參考範圍先不適用':`建議 ${r.lo}–${r.hi} kg · <b>${last.kg<r.lo?'低於範圍':last.kg>r.hi?'高於範圍':'在範圍內'}</b>`;
 else rl=c.breed?'':'選了品種後會顯示建議體重範圍';
 const head=`<div class="big"><b>${esc(last.kg)} kg</b><span>最新 · ${esc(md(last.d))} ${esc(last.t||'')}</span></div>${rl?`<p class="range">${rl}</p>`:''}`;
 if(!isChart())return modeBar()+head+keys.map(k=>`<div class="day"><div class="d">${esc(md(k))}</div><div class="chips">${days[k].map(x=>`<button type="button" class="chip" data-k="w" data-id="${esc(x.id)}"><small>${esc(x.t||'')}</small>${esc(x.kg)}</button>`).join('')}</div></div>`).join('');
 const hi=all.reduce((a,x)=>x.kg>a.kg?x:a),lo=all.reduce((a,x)=>x.kg<a.kg?x:a),avg=kg.reduce((a,b)=>a+b,0)/kg.length;
 return modeBar()+head+`<svg class="chart" id="chart" role="img" aria-label="體重趨勢圖"></svg>
 <p class="range" style="text-align:center">線是每天平均${r&&!(am!=null&&am<12)?'，淡色帶是建議範圍':''}，點圓點可以修改</p>
 <div class="stats"><div><span>平均</span><b>${avg.toFixed(2)}</b><small>共 ${all.length} 筆</small></div><div><span>最高</span><b>${esc(hi.kg)}</b><small>${esc(md(hi.d))}</small></div><div><span>最低</span><b>${esc(lo.kg)}</b><small>${esc(md(lo.d))}</small></div></div>`;
}
function drawChart(){
 const svg=$('#chart');if(!svg)return;const W=svg.clientWidth||320,H=180,L=34,R=10,T=12,B=22;
 const all=wSort();if(!all.length){svg.innerHTML='';return}
 const tm=x=>new Date(x.d+'T'+(x.t||'12:00')).getTime();
 const days={};all.forEach(x=>(days[x.d]=days[x.d]||[]).push(x.kg));
 const avg=Object.keys(days).sort().map(d=>({x:new Date(d+'T12:00').getTime(),y:days[d].reduce((a,b)=>a+b,0)/days[d].length}));
 const xs=all.map(tm),ys=all.map(x=>x.kg);let x0=Math.min(...xs),x1=Math.max(...xs);if(x1===x0){x0-=864e5;x1+=864e5}
 const y0=Math.min(...ys)-.05,y1=Math.max(...ys)+.05;
 const X=v=>L+(v-x0)/(x1-x0)*(W-L-R),Y=v=>T+(1-(v-y0)/(y1-y0))*(H-T-B);
 const c=curCat(),r=range(c),am=ageM(c.bday);let band='';
 if(r&&!(am!=null&&am<12)){const a=Math.max(Y(Math.min(r.hi,y1)),T),b=Math.min(Y(Math.max(r.lo,y0)),H-B);if(r.hi>=y0&&r.lo<=y1&&b>a)band=`<rect x="${L}" y="${a}" width="${W-L-R}" height="${b-a}" rx="8" fill="var(--w)" opacity=".1"/>`}
 const grid=[y0+.05,(y0+y1)/2,y1-.05].map(v=>`<line x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L-6}" y="${Y(v)+4}" text-anchor="end">${v.toFixed(2)}</text>`).join('');
 const pts=avg.map(p=>X(p.x)+','+Y(p.y)).join(' ');
 const area=avg.length>1?`<polygon points="${X(avg[0].x)},${H-B} ${pts} ${X(avg[avg.length-1].x)},${H-B}" fill="var(--w)" opacity=".12"/>`:'';
 const line=`<polyline points="${pts}" fill="none" stroke="var(--w)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
 const dot=all.map(x=>`<g class="pt" data-k="w" data-id="${esc(x.id)}"><circle cx="${X(tm(x))}" cy="${Y(x.kg)}" r="11" fill="transparent"/><circle cx="${X(tm(x))}" cy="${Y(x.kg)}" r="3.4" fill="var(--panel)" stroke="var(--w)" stroke-width="2"/></g>`).join('');
 const lab=`<text x="${L}" y="${H-4}">${esc(md(all[0].d))}</text><text x="${W-R}" y="${H-4}" text-anchor="end">${esc(md(all[all.length-1].d))}</text>`;
 svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.innerHTML=band+grid+area+line+dot+lab;
}
const SCORE={愛吃:4,可以:3,不愛:2,不吃:1},LIKEC={愛吃:'var(--m)',可以:'var(--c)',不愛:'var(--w)',不吃:'var(--gray)'};
const hearts=n=>`<span class="hearts" aria-label="喜好 ${n} 顆愛心">${[1,2,3,4].map(i=>`<i class="${i<=n?'on':''}">♥</i>`).join('')}</span>`;
function viewC(){
 const l=mine('c');if(!l.length)return'<p class="empty">還沒有罐頭紀錄，按上面的「罐頭」開始記。</p>';
 const sorted=l.sort((a,b)=>(b.d||'').localeCompare(a.d||'')||(b.n||0)-(a.n||0));
 if(!isChart())return modeBar()+sorted.map(x=>`<button type="button" class="row" data-k="c" data-id="${esc(x.id)}"><div class="main"><div class="t">${esc(x.name)}</div>
 <div class="s">${x.like?`<span class="tag like-${esc(x.like)}">${esc(x.like)}</span>`:''}${esc([x.amt,...(x.add||[])].filter(Boolean).join(' · '))}${x.note?' — '+esc(x.note):''}</div></div>
 <div class="amt" style="font-weight:400;font-size:13px;color:var(--mute)">${x.d?esc(md(x.d)):'舊紀錄'}</div></button>`).join('');
 const g={};sorted.forEach(x=>{const k=x.name||'未命名';(g[k]=g[k]||[]).push(x)});
 const cards=Object.entries(g).map(([name,xs])=>{const sc=xs.filter(x=>SCORE[x.like]).map(x=>SCORE[x.like]);return{name,xs,score:sc.length?sc.reduce((a,b)=>a+b,0)/sc.length:0}}).sort((a,b)=>b.score-a.score);
 const parts=LIKE.map(k=>({label:k,v:l.filter(x=>x.like===k).length,color:LIKEC[k]}));
 const best=cards.filter(c=>c.score===cards[0].score&&c.score>0).map(c=>c.name);
 return modeBar()+`<div class="split">${donut(parts,l.length+' 筆','喜好比例')}${legend(parts)}</div>
 ${best.length?`<p class="fav">最愛 ♥ ${esc(best.slice(0,2).join('、'))}</p>`:''}
 <div class="cards">${cards.map(c=>{const x=c.xs[0];return`<button type="button" class="card" data-k="c" data-id="${esc(x.id)}"><b>${esc(c.name)}</b>${hearts(Math.round(c.score))}<small>${c.xs.length>1?'記了 '+c.xs.length+' 次 · ':''}${esc(x.like||'未評')}${x.amt?' · '+esc(x.amt):''}</small></button>`}).join('')}</div>`;
}
const paid=x=>num(x.price)-num(x.disc);
const CATC={食物:'var(--c)',砂:'var(--w)',用品:'var(--m)',醫療:'var(--teal)',美容:'#d9a5a0',其他:'var(--gray)'};
const mRow=x=>`<button type="button" class="row" data-k="${x._v?'v':'m'}" data-id="${esc(x.id)}"><div class="main"><div class="t">${esc(x.item)}</div><div class="s"><span class="tag">${esc(x.cat||'其他')}</span>${x.d?esc(md(x.d)):`<span class="tag todo">待補日期</span>${esc(x.hint||'')}`}${x.note?' — '+esc(x.note):''}</div></div><div class="amt">${money(paid(x))}${num(x.disc)?`<s>${money(num(x.price))}</s>`:''}</div></button>`;
function viewM(){
 const all=[...mine('m'),...mine('v').map(x=>({...x,item:'就醫：'+vTitle(x)+(x.hosp?' · '+x.hosp:''),cat:'醫療',_v:1}))];if(!all.length)return'<p class="empty">還沒有花費紀錄，按上面的「花費」開始記。</p>';
 const l=all.filter(x=>x.d),todo=all.filter(x=>!x.d),todoSum=todo.reduce((a,x)=>a+paid(x),0);
 const mon={};l.forEach(x=>{const k=x.d.slice(0,7);(mon[k]=mon[k]||[]).push(x)});
 const keys=Object.keys(mon).sort().reverse(),tot=k=>mon[k].reduce((a,x)=>a+paid(x),0);
 const ml=k=>(k.slice(0,4)!==String(new Date().getFullYear())?k.slice(2,4)+'年':'')+(+k.slice(5,7))+' 月';
 const todoBox=todo.length?`<button type="button" class="todo-box" data-mode="list"><b>${todo.length} 筆待補日期</b><span>共 ${money(todoSum)}，點這裡到列表補上</span></button>`:'';
 if(!isChart())return modeBar()+(todo.length?`<h3>待補日期 · ${todo.length} 筆 · 共 ${money(todoSum)}</h3><p class="hint">點一筆就能補日期。</p>${todo.map(mRow).join('')}`:'')+keys.map(k=>`<h3>${esc(ml(k))} · 共 ${money(tot(k))}</h3>${mon[k].sort((a,b)=>b.d.localeCompare(a.d)).map(mRow).join('')}`).join('');
 if(!keys.length)return modeBar()+todoBox;
 const sel=keys.includes(mSel)?mSel:keys[0],bars=keys.slice(0,12).reverse(),mx=Math.max(...bars.map(tot),1);
 const i=keys.indexOf(sel),prev=keys[i+1],diff=prev?tot(sel)-tot(prev):null;
 const parts=CAT.map(k=>{const v=mon[sel].filter(x=>(x.cat||'其他')===k).reduce((a,x)=>a+paid(x),0);return{label:k,v,color:CATC[k],show:money(v)}});
 const saved=mon[sel].reduce((a,x)=>a+num(x.disc),0);
 return modeBar()+todoBox+`<div class="big"><b style="color:var(--m)">${money(tot(sel))}</b><span>${esc(ml(sel))}花費${diff!=null?` · 比上個月${diff>=0?'多':'少'} ${money(Math.abs(diff))}`:''}</span></div>
 ${saved?`<p class="range">這個月折扣省了 <b>${money(saved)}</b></p>`:''}
 <div class="vbars" id="vbars">${bars.map(k=>`<button type="button" data-month="${esc(k)}" aria-pressed="${k===sel}"><em>${money(tot(k))}</em><div><i style="height:${Math.max(4,tot(k)/mx*100)}%"></i></div><span>${esc(ml(k))}</span></button>`).join('')}</div>
 <p class="range" style="text-align:center">點長條可以切換月份（可左右滑），明細在「列表」</p>
 <div class="split">${donut(parts,ml(sel),'分類')}${legend(parts)}</div>`;
}
const vTitle=x=>(x.rs||[]).join('、')||'就醫';
const vRow=x=>`<button type="button" class="row" data-k="v" data-id="${esc(x.id)}"><div class="main"><div class="t">${esc(vTitle(x))}${x.hosp?' · '+esc(x.hosp):''}</div><div class="s">${x.d?esc(md(x.d)):`<span class="tag todo">待補日期</span>${esc(x.hint||'')}`}${x.note?' — '+esc(x.note):''}</div></div><div class="amt" style="color:var(--teal)">${money(paid(x))}${num(x.disc)?`<s>${money(num(x.price))}</s>`:''}</div></button>`;
const RC={看醫生:'var(--teal)',疫苗:'var(--w)',血檢:'var(--c)',結紮:'var(--m)',換藥:'#d9a5a0',驅蟲:'#a7b8d9',晶片:'#c9b28a',藥品:'#b3a6c9',其他:'var(--gray)'};
function viewV(){
 const all=mine('v');if(!all.length)return'<p class="empty">還沒有就醫紀錄，按上面的「就醫」開始記。</p>';
 const dated=all.filter(x=>x.d).sort((a,b)=>b.d.localeCompare(a.d)),todo=all.filter(x=>!x.d),sum=all.reduce((a,x)=>a+paid(x),0);
 const todoBox=todo.length?`<button type="button" class="todo-box" data-mode="list"><b>${todo.length} 筆待補日期</b><span>點這裡到列表補上</span></button>`:'';
 if(!isChart()){const yr={};dated.forEach(x=>(yr[x.d.slice(0,4)]=yr[x.d.slice(0,4)]||[]).push(x));
  return modeBar()+(todo.length?`<h3>待補日期 · ${todo.length} 筆</h3>${todo.map(vRow).join('')}`:'')+Object.keys(yr).sort().reverse().map(y=>`<h3>${y} 年 · ${yr[y].length} 次 · 共 ${money(yr[y].reduce((a,x)=>a+paid(x),0))}</h3>${yr[y].map(vRow).join('')}`).join('')}
 const last=dated[0];
 const parts=REASON.map(k=>{const v=all.filter(x=>((x.rs&&x.rs.length?x.rs:['其他'])[0])===k).reduce((a,x)=>a+paid(x),0);return{label:k,v,color:RC[k],show:money(v)}});
 return modeBar()+todoBox+`<div class="stats"><div><span>就醫次數</span><b style="color:var(--teal)">${all.length}</b><small>次</small></div><div><span>總花費</span><b style="color:var(--teal);font-size:18px">${money(sum)}</b><small>已算進花費</small></div><div><span>上次就醫</span><b style="color:var(--teal);font-size:18px">${last?esc(md(last.d)):'—'}</b><small>${last?esc(vTitle(last)):'還沒有日期'}</small></div></div>
 <div class="split">${donut(parts,money(sum),'依原因')}${legend(parts)}</div>
 <p class="range" style="text-align:center">一筆有好幾個原因時，算在第一個原因</p>
 ${dated.length?`<h3>最近就醫</h3>${dated.slice(0,5).map(vRow).join('')}`:''}`;
}
function viewR(){
 const l=mine('r').sort((a,b)=>(a.next||'9').localeCompare(b.next||'9'));
 const add=`<button type="button" class="addcare" data-new="r">＋ 新增疫苗或驅蟲提醒</button>`;
 if(!l.length)return modeBar()+add+'<p class="empty">還沒有提醒。快到期（14 天內）時會顯示在最上面。</p>';
 if(!isChart())return modeBar()+add+l.map(x=>{const d=x.next?daysTo(x.next):null;const st=d==null?'不重複':d<0?`<span class="over-t">已過期 ${-d} 天</span>`:d<=14?`<span class="soon-t">還有 ${d} 天</span>`:`還有 ${d} 天`;
 return`<button type="button" class="row" data-k="r" data-id="${esc(x.id)}"><div class="main"><div class="t">${esc(x.name||x.kind)}</div><div class="s"><span class="tag">${esc(x.kind)}</span>${x.last?'上次 '+esc(md(x.last)):''}${x.note?' — '+esc(x.note):''}</div></div><div class="amt" style="font-weight:400;font-size:13px">${x.next?esc(md(x.next))+'<br>':''}${st}</div></button>`}).join('');
 return modeBar()+add+`<div class="cards">${l.map(x=>{const d=x.next?daysTo(x.next):null;let f=0;if(x.next&&x.last){const span=daysTo(x.next)-daysTo(x.last);f=span>0?Math.min(1,Math.max(0,-daysTo(x.last)/span)):1}else if(d!=null&&d<0)f=1;
 const col=d==null?'var(--gray)':d<0?'var(--red)':d<=14?'var(--amber)':'var(--w)',C=2*Math.PI*30;
 return`<button type="button" class="card ring" data-k="r" data-id="${esc(x.id)}"><svg viewBox="0 0 76 76" aria-hidden="true"><circle r="30" cx="38" cy="38" fill="none" stroke="var(--card)" stroke-width="8"/><circle r="30" cx="38" cy="38" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${f*C} ${C}" transform="rotate(-90 38 38)"/><text x="38" y="43" text-anchor="middle" class="dt" style="font-size:15px">${d==null?'—':d<0?'過期':d}</text></svg><b>${esc(x.name||x.kind)}</b><small>${esc(x.kind)}${x.next?' · '+esc(md(x.next))+' 到期':''}${d!=null&&d>=0?' · 還有 '+d+' 天':d!=null?' · 已過 '+(-d)+' 天':''}</small></button>`}).join('')}</div>`;
}
function render(){
 renderTop();renderDue();
 document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===tab));
 $('#view').innerHTML=({w:viewW,c:viewC,m:viewM,r:viewR,v:viewV})[tab]();
 if(tab==='w')drawChart();
 const vb=$('#vbars');if(vb)vb.scrollLeft=vb.scrollWidth;
}

/* ---------- sheet forms ---------- */
const opts=(name,list,val,multi)=>`<div class="chips">${list.map(o=>{const[lab,v]=Array.isArray(o)?o:[o,o];return`<label class="opt"><input type="${multi?'checkbox':'radio'}" name="${name}" value="${esc(v)}"${(multi?(val||[]).includes(v):String(val)===String(v))?' checked':''}><span>${esc(lab)}</span></label>`}).join('')}</div>`;
function formHTML(k,v){
 if(k==='w')return`<div class="two"><label class="l">日期<input type="date" name="d" value="${esc(v.d)}"></label><label class="l">時間<input type="time" name="t" value="${esc(v.t)}"></label></div>
 <label class="l">體重（公斤）<input type="number" name="kg" inputmode="decimal" step="0.01" min="0" value="${esc(v.kg??'')}" placeholder="例如 3.75"></label>`;
 if(k==='c'){const names=[...new Set(mine('c').map(x=>x.name).filter(Boolean))];
 return`<label class="l">品牌口味<input name="name" list="canNames" value="${esc(v.name||'')}" placeholder="例如 希爾斯 鮭魚&蔬菜" autocomplete="off"><datalist id="canNames">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></label>
 <fieldset><legend>吃多少</legend>${opts('amt',AMT,v.amt)}</fieldset>
 <fieldset><legend>喜好</legend>${opts('like',LIKE,v.like)}</fieldset>
 <fieldset><legend>加了</legend>${opts('add',ADD,v.add,1)}</fieldset>
 <div class="two"><label class="l">日期<input type="date" name="d" value="${esc(v.d||'')}"></label><label class="l">備註<input name="note" value="${esc(v.note||'')}" placeholder="例如 吃很慢"></label></div>`}
 if(k==='m')return`<label class="l">品項<input name="item" value="${esc(v.item||'')}" placeholder="例如 木薯砂 ×2" autocomplete="off"></label>
 <fieldset><legend>分類</legend>${opts('cat',CAT.filter(c=>c!=='醫療'||v.cat==='醫療'),v.cat||'食物')}</fieldset><p class="hint">看醫生、疫苗這類請記在「就醫」，金額會自動算進花費。</p>
 <div class="two"><label class="l">金額<input type="number" name="price" inputmode="decimal" min="0" value="${esc(v.price??'')}" placeholder="原價"></label><label class="l">折扣<input type="number" name="disc" inputmode="decimal" min="0" value="${esc(v.disc||'')}" placeholder="沒有可空白"></label></div>
 <div class="two"><label class="l">日期<input type="date" name="d" value="${esc(v.d||'')}"></label><label class="l">備註<input name="note" value="${esc(v.note||'')}"></label></div>
 ${v.d?'':`<p class="hint">不知道日期可以先空著，會放在「待補日期」。${v.hint?esc(v.hint):''}</p>${(v.sug||[]).length?`<div class="chips">${v.sug.map(x=>`<button type="button" class="chip" data-sug="${esc(x)}">用 ${esc(x.replace(/-/g,'/'))}</button>`).join('')}</div>`:''}`}`;
 if(k==='v'){const hs=[...new Set(mine('v').map(x=>x.hosp).filter(Boolean))];
 return`<fieldset><legend>原因（可複選）</legend>${opts('rs',REASON,v.rs||[],1)}</fieldset>
 <label class="l">醫院<input name="hosp" list="hosps" value="${esc(v.hosp||'')}" placeholder="例如 ○○動物醫院" autocomplete="off"><datalist id="hosps">${hs.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></label>
 <div class="two"><label class="l">金額<input type="number" name="price" inputmode="decimal" min="0" value="${esc(v.price??'')}"></label><label class="l">折扣<input type="number" name="disc" inputmode="decimal" min="0" value="${esc(v.disc||'')}" placeholder="沒有可空白"></label></div>
 <label class="l">日期<input type="date" name="d" value="${esc(v.d||'')}"></label>
 ${v.d?'':`<p class="hint">不知道日期可以先空著，會放在「待補日期」。${v.hint?esc(v.hint):''}</p>${(v.sug||[]).length?`<div class="chips">${v.sug.map(x=>`<button type="button" class="chip" data-sug="${esc(x)}">用 ${esc(x.replace(/-/g,'/'))}</button>`).join('')}</div>`:''}`}
 <label class="l">備註<input name="note" value="${esc(v.note||'')}" placeholder="例如 結紮、醫生說的話"></label>`}
 if(k==='r')return`<fieldset><legend>類型</legend>${opts('kind',KIND,v.kind||'疫苗')}</fieldset>
 <label class="l">名稱<input name="name" value="${esc(v.name||'')}" placeholder="例如 三合一疫苗" autocomplete="off"></label>
 <fieldset><legend>多久一次</legend>${opts('every',EVERY,v.every??12)}</fieldset>
 <div class="two"><label class="l">上次日期<input type="date" name="last" value="${esc(v.last||'')}"></label><label class="l">下次到期<input type="date" name="next" value="${esc(v.next||'')}"></label></div>
 <p class="hint">填上次日期會自動算下次到期，也可以自己改。</p>
 <label class="l">備註<input name="note" value="${esc(v.note||'')}"></label>`;
 const l=cats(),many=l.length>1,hasRec=['w','c','m','r'].some(x=>S[x].some(y=>(y.pet||'c1')===v.id));
 return`<label class="l">名字<input name="name" value="${esc(v.name||'')}" placeholder="貓咪的名字"></label>
 <label class="l">生日<input type="date" name="bday" value="${esc(v.bday||'')}"></label>
 <label class="l">品種<select name="breed"><option value="">請選擇</option>${BR.map(b=>`<option${v.breed===b[0]?' selected':''}>${esc(b[0])}</option>`).join('')}</select></label>
 <p class="hint">建議體重是成貓的一般參考範圍，實際請以獸醫建議為準。</p>
 ${v.isNew?'':`<button type="button" class="link" id="addCat">＋ 新增另一隻貓</button>`}
 ${!v.isNew&&many&&!hasRec?'<button type="button" class="link" id="delCat" style="color:#c0392b">刪除這隻貓</button>':''}`;
}
const TITLE={w:'體重',c:'罐頭',m:'花費',r:'提醒',v:'就醫',p:'貓咪檔案'};
function openSheet(k,id,vals){
 let old=null,v;
 if(k==='p'){const c=id?S.cats.find(x=>x.id===id):null,base=id==='new'?{isNew:1}:{...(c||curCat())};v=vals?{...base,...vals}:base;sheet={k,id:id==='new'?newId():(c||curCat()).id,isNew:id==='new'||v.isNew}}
 else{old=id?S[k].find(x=>x.id===id):null;v=vals||old||(k==='w'?{d:todayS(),t:nowS()}:k==='r'?{}:{d:todayS()});sheet={k,id:old||vals?id||null:null}}
 $('#sheetT').textContent=k==='p'?(sheet.isNew?'新增貓咪':'貓咪檔案'):(old?'修改':'新增')+TITLE[k];
 $('#form').innerHTML=formHTML(k,v)+`<p class="err" id="err"></p><div class="acts">${old?'<button type="button" class="del" id="del">刪除</button>':''}${old&&k==='r'&&old.every?'<button type="button" class="cancel" id="doneR">今天完成</button>':''}<button type="button" class="cancel" id="cancel">取消</button><button type="submit" class="save">儲存</button></div>`;
 $('#veil').hidden=false;
 const first=$('#form input[name=kg],#form input[name=item]');
 if(first&&!old)setTimeout(()=>first.focus(),60);
}
function closeSheet(){sheet=null;$('#veil').hidden=true;$('#form').innerHTML=''}
function readForm(){
 const f=$('#form'),o={};if(!f)return o;
 for(const e of f.elements){if(!e.name)continue;if(e.type==='checkbox'){if(e.checked)(o[e.name]=o[e.name]||[]).push(e.value)}else if(e.type==='radio'){if(e.checked)o[e.name]=e.value}else o[e.name]=e.value.trim()}
 return o;
}
function clean(k,o){
 if(k==='w'){const kg=num(o.kg);if(!o.d)return'請填日期';if(!(kg>0&&kg<30))return'請填體重（公斤）';return{d:o.d,t:o.t||'',kg:Math.round(kg*100)/100}}
 if(k==='c'){if(!o.name)return'請填品牌口味';return{d:o.d||'',name:o.name,amt:o.amt||'',like:o.like||'',add:o.add||[],note:o.note||''}}
 if(k==='m'){if(!o.item)return'請填品項';if(!(num(o.price)>0))return'請填金額';return{d:o.d||'',item:o.item,cat:o.cat||'其他',price:num(o.price),disc:num(o.disc),note:o.note||''}}
 if(k==='v'){if(!(num(o.price)>=0)||o.price==='')return'請填金額';return{d:o.d||'',rs:o.rs||[],hosp:o.hosp||'',price:num(o.price),disc:num(o.disc),note:o.note||''}}
 if(k==='r'){if(!o.name&&!o.kind)return'請填名稱';const every=num(o.every);return{kind:o.kind||'其他',name:o.name||'',every,last:o.last||'',next:o.next||addMonths(o.last,every),note:o.note||''}}
 return{name:o.name||'',bday:o.bday||'',breed:o.breed||''};
}
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function save(e){
 e.preventDefault();if(!sheet||sheet.k==='set')return;const{k,id}=sheet,r=clean(k,readForm());
 if(typeof r==='string'){$('#err').textContent=r;return}
 if(k==='p'){const old=S.cats.find(x=>x.id===id);r.n=old?.n??(S.cats.length?Date.now():0);const isNew=sheet.isNew;closeSheet();put('cats',id,r);if(isNew)setCur(id)}
 else{const old=id&&S[k].find(x=>x.id===id);r.pet=old?.pet||curId();if((k==='m'||k==='v')&&!r.d&&old){if(old.hint)r.hint=old.hint;if(old.sug)r.sug=old.sug}if(k==='c')r.n=old?.n??Date.now();closeSheet();put(k,id||newId(),r);if(tab!==k){tab=k;render()}}
 toast('已儲存');
}
function doneR(){
 if(!sheet)return;const old=S.r.find(x=>x.id===sheet.id);if(!old)return;
 const t=todayS(),{id:_,...body}=old;closeSheet();put('r',old.id,{...body,last:t,next:addMonths(t,old.every)});toast('已記下，下次到期 '+md(addMonths(t,old.every)));
}
function del(){
 if(!sheet)return;const{k,id}=sheet,old=S[k].find(x=>x.id===id);if(!old)return;
 closeSheet();const{id:_,...body}=old;drop(k,id);lastDel={col:k,id,body};toast('已刪除',true);
}
function delCat(){
 if(!sheet)return;const id=sheet.id,old=S.cats.find(x=>x.id===id);if(!old)return;
 closeSheet();const{id:_,...body}=old;cur=null;drop('cats',id);lastDel={col:'cats',id,body};toast('已刪除',true);
}
function toast(t,undo){$('#toastT').textContent=t;$('#undo').hidden=!undo;$('#toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('#toast').hidden=true;lastDel=null},undo?7000:2500)}

/* ---------- local data + cloud backup ---------- */
const LS='catlog.v1',Cloud=window.CatCloud;
let meta={code:'',rev:0,synced:0,dirty:false},syncT=0,syncing=false,confirmSwitch=false;
const snapshot=()=>({cats:S.cats,w:S.w,c:S.c,m:S.m,r:S.r,v:S.v});
const clean1=a=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&typeof x.id==='string'&&x.id.length<80):[];
const guessReason=t=>{const r=[];for(const[k,re]of[['看醫生',/看醫生|看診|門診/],['疫苗',/疫苗|預防針/],['結紮',/結紮/],['血檢',/血檢/],['換藥',/換藥/],['驅蟲',/驅蟲/],['晶片',/晶片/],['藥品',/(^|[^換])藥|針筒|頭套/]])if(re.test(t))r.push(k);return r.length?r:['其他']};
/* 舊的「醫療」花費搬到就醫，同一個 id，金額只算一次 */
function migrate(){let n=0;const keep=[];for(const x of S.m){if(x.cat==='醫療'){const{cat:_,item,...rest}=x;if(!S.v.some(y=>y.id===x.id))S.v.push({...rest,rs:guessReason(item||''),hosp:'',note:[item,x.note].filter(Boolean).join('；')});n++}else keep.push(x)}if(n)S.m=keep;return n}
function loadInto(d){for(const k of['cats','w','c','m','r','v'])S[k]=clean1(d?.[k]);return migrate()}
function mergeIn(d,remap){
 let n=0;const ids=new Set(S.cats.map(c=>c.id));
 for(const k of['cats','w','c','m','r','v'])for(const x of clean1(d?.[k])){const o={...x};if(remap&&k!=='cats'&&!ids.has(o.pet||'c1')&&!clean1(d?.cats).some(c=>c.id===(o.pet||'c1')))o.pet=curId();const i=S[k].findIndex(y=>y.id===o.id);if(i<0){S[k].push(o);n++}else S[k][i]=o}
 migrate();return n;
}
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify({meta,data:snapshot()}));return true}catch{toast('這支手機的空間不足，存不進去');return false}}
function commit(){meta.rev=Date.now();meta.dirty=true;saveLocal();render();queueSync()}
function put(col,id,body){const a=S[col],i=a.findIndex(x=>x.id===id),o={id,...body};if(i<0)a.push(o);else a[i]=o;commit()}
function drop(col,id){S[col]=S[col].filter(x=>x.id!==id);commit()}
function setStatus(t){$('#status').textContent=t}
function queueSync(ms=900){clearTimeout(syncT);syncT=setTimeout(syncNow,ms)}
async function syncNow(){
 if(!meta.code)return;
 if(!Cloud?.enabled){setStatus('雲端備份還沒設定，資料只存在這支手機');return}
 if(syncing){queueSync();return}
 syncing=true;setStatus('同步中…');
 try{
  const remote=await Cloud.get(meta.code);
  if(remote&&remote.rev>meta.rev){
   if(meta.dirty)mergeIn(remote.data);else{const mg=loadInto(remote.data);meta.rev=remote.rev;if(mg){meta.rev=Date.now();meta.dirty=true}}
  }
  if(meta.dirty||!remote||remote.rev<meta.rev){const rev=meta.rev;await Cloud.put(meta.code,snapshot(),rev);if(meta.rev===rev)meta.dirty=false}
  meta.synced=Date.now();saveLocal();render();setStatus('');
 }catch(err){setStatus(navigator.onLine===false?'目前離線，連上網路後會自動同步':'暫時同步不了，資料已先存在這支手機');queueSync(30000)}
 finally{syncing=false}
}
addEventListener('online',()=>queueSync(100));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')queueSync(100)});

/* ---------- welcome / recovery code ---------- */
const prettyCode=c=>c.replace(/(.{4})(?=.)/g,'$1-');
function welcome(step,msg){
 const w=$('#welcome'),box=$('#wStep');w.hidden=false;
 if(step==='code'){box.innerHTML=`<p>這是你的恢復碼</p><div class="code" id="codeT">${esc(prettyCode(meta.code||pending))}</div>
 <button type="button" class="btn alt" data-copy="1">複製恢復碼</button>
 <div class="warn">請截圖或存到備忘錄。換手機、清除瀏覽器資料時，要用這組恢復碼才能找回紀錄。別人拿到恢復碼也能看到你的紀錄，請不要外流。</div>
 <button type="button" class="btn" id="wGo">我存好了，開始使用</button><p class="hint">之後也可以在設定裡「用 Google 綁定」，換手機就不用記恢復碼。</p>`;return}
 if(step==='restore'){box.innerHTML=`<p>輸入之前存下的恢復碼</p><input type="text" id="wCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX">
 <p class="err" id="wErr">${esc(msg||'')}</p><button type="button" class="btn" id="wRestore">找回紀錄</button><button type="button" class="btn alt" id="wGoogle">改用 Google 找回</button><button type="button" class="btn alt" id="wBack">返回</button>`;setTimeout(()=>$('#wCode')?.focus(),60);return}
 box.innerHTML=`<p>記錄體重、罐頭、花費和疫苗驅蟲提醒。<br>不用註冊，打開就能用。</p>
 <button type="button" class="btn" id="wNew">開始使用</button>
 ${Cloud?.enabled?'<button type="button" class="btn alt" id="wHave">我有恢復碼</button><button type="button" class="btn alt" id="wGoogle">用 Google 找回</button>':''}`;
}
let pending='';
async function restore(code,inSettings){
 const c=Cloud.normalize(code);if(c.length!==20)return'恢復碼是 20 個字，請再檢查一次';
 try{const remote=await Cloud.get(c);if(!remote)return'找不到這組恢復碼的紀錄，請確認有沒有打錯';
  const mg=loadInto(remote.data);meta={code:c,rev:mg?Date.now():remote.rev,synced:Date.now(),dirty:!!mg};cur=null;saveLocal();render();setStatus('');if(mg)queueSync();return''}
 catch{return'現在連不到雲端，請確認網路後再試一次'}
}

/* ---------- settings ---------- */
function openSet(){
 sheet={k:'set'};confirmSwitch=false;
 const last=meta.synced?new Date(meta.synced):null;
 $('#sheetT').textContent='設定與備份';
 $('#form').innerHTML=`<div class="setbox">
 <h4>我的恢復碼</h4><div class="code" style="font-size:18px">${esc(prettyCode(meta.code))}</div>
 <button type="button" class="btn alt" data-copy="1">複製恢復碼</button>
 <p class="sync">${Cloud?.enabled?(last?`上次同步：${last.getMonth()+1}/${last.getDate()} ${p2(last.getHours())}:${p2(last.getMinutes())}`:'還沒同步過')+(meta.dirty?'（有還沒同步的修改）':''):'雲端備份還沒設定，資料只存在這支手機'}</p>
 ${Cloud?.enabled?'<button type="button" class="btn alt" id="syncNow">立即同步</button>':''}
 ${Cloud?.enabled?`<h4>Google 綁定</h4>${meta.google?`<p class="sync">已綁定：${esc(meta.google)}。換手機時在開頭畫面按「用 Google 找回」就好。</p><button type="button" class="btn alt" id="gUnbind">解除 Google 綁定</button>`:`<p class="hint">綁定後換手機只要用 Google 登入就能找回，不用記恢復碼。恢復碼會存在雲端，網站管理者在後台看得到。</p><button type="button" class="btn alt" id="gBind">用 Google 綁定</button>`}`:''}
 <h4>備份檔</h4>
 <button type="button" class="btn alt" id="exportB">下載備份檔</button>
 <label class="btn alt file" style="display:grid;place-items:center">匯入備份檔<input type="file" id="importB" accept=".json,application/json"></label>
 <p class="hint">匯入會把檔案裡的紀錄加進來，不會刪掉現有的紀錄。</p>
 ${Cloud?.enabled?`<h4>換成另一組恢復碼</h4><input type="text" id="swCode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"><button type="button" class="btn alt" id="swGo">用這組恢復碼找回紀錄</button><p class="hint">這支手機會改成顯示那組恢復碼的紀錄。目前的紀錄還留在雲端，用現在的恢復碼可以再找回來。</p>`:''}
 <h4>加到主畫面</h4><p class="hint">iPhone：用 Safari 打開，點分享按鈕，選「加入主畫面」。Android：用 Chrome 打開，點右上角選單，選「加到主畫面」。加了之後就像 App 一樣開。</p>
 <p class="err" id="err"></p>
 <button type="button" class="btn" id="cancel">關閉</button></div>`;
 $('#veil').hidden=false;
}
function exportFile(){
 const blob=new Blob([JSON.stringify({app:'catlog',v:1,exported:new Date().toISOString(),data:snapshot()},null,1)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='貓咪紀錄備份-'+todayS()+'.json';document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000);
}
async function importFile(file){
 try{const txt=file.text?await file.text():await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsText(file)});const j=JSON.parse(txt),d=j?.data||j;if(!d||typeof d!=='object')throw 0;
  const n=mergeIn(d,true);commit();closeSheet();toast(n?`已匯入 ${n} 筆`:'沒有新的紀錄可以匯入')}
 catch{const e=$('#err');if(e)e.textContent='這個檔案讀不出來，請選貓咪紀錄的備份檔'}
}

/* ---------- Google 綁定 ---------- */
const GP='catlog.gpending';
const gMsg=e=>e?.code==='auth/popup-closed-by-user'||e?.code==='auth/cancelled-popup-request'?'':e?.code==='auth/unauthorized-domain'?'這個網址還沒加進 Firebase 的授權網域':'Google 登入沒成功，請再試一次。若在主畫面 App 裡不行，請改用 Safari 或 Chrome 打開網站';
async function gUser(mode){const g=await Cloud.google();try{localStorage.setItem(GP,mode)}catch{}const u=await g.signIn();if(u)try{localStorage.removeItem(GP)}catch{}return u}
async function gDone(){try{(await Cloud.google()).signOut()}catch{}}
async function doBind(u){await Cloud.setKey(u,meta.code);meta.google=u.email||'Google 帳號';saveLocal();gDone()}
async function doUnbind(u){await Cloud.delKey(u);meta.google='';saveLocal();gDone()}
async function doGRestore(u){const code=await Cloud.getKey(u);gDone();if(!code)return'這個 Google 帳號還沒綁定過，請改用恢復碼找回';const m=await restore(code);if(!m){meta.google=u.email||'Google 帳號';saveLocal()}return m}
async function gFlow(mode,b){
 const old=b?.textContent;if(b){b.disabled=true;b.textContent='Google 登入中…'}
 try{const u=await gUser(mode);if(!u)return;
  if(mode==='bind'){await doBind(u);closeSheet();toast('已用 Google 綁定')}
  else if(mode==='unbind'){await doUnbind(u);closeSheet();toast('已解除 Google 綁定')}
  else{const m=await doGRestore(u);if(m)welcome('restore',m);else{$('#welcome').hidden=true;toast('紀錄已找回')}}
 }catch(e){try{localStorage.removeItem(GP)}catch{}const m=gMsg(e);if(mode==='restore'){if(m)welcome('restore',m)}else{const el=$('#err');if(el)el.textContent=m}}
 finally{if(b&&b.isConnected){b.disabled=false;b.textContent=old}}
}

/* ---------- events ---------- */
document.addEventListener('click',async e=>{
 const b=e.target.closest('button,[data-k]');if(!b)return;
 if(b.dataset.copy){const t=prettyCode(meta.code||pending);try{await navigator.clipboard.writeText(t);b.textContent='已複製 ✓'}catch{b.textContent='請長按恢復碼複製'}return}
 if(b.id==='wNew'){pending=Cloud?.newCode?.()||newId();welcome('code');return}
 if(b.id==='wHave')return welcome('restore');
 if(b.id==='wBack')return welcome('start');
 if(b.id==='wGo'){meta={code:pending,rev:Date.now(),synced:0,dirty:true};saveLocal();$('#welcome').hidden=true;render();queueSync(100);return}
 if(b.id==='wRestore'){b.disabled=true;b.textContent='找回中…';const m=await restore($('#wCode').value);if(m){welcome('restore',m)}else{$('#welcome').hidden=true;toast('紀錄已找回')}return}
 if(b.id==='wGoogle')return gFlow('restore',b);
 if(b.id==='gBind')return gFlow('bind',b);
 if(b.id==='gUnbind')return gFlow('unbind',b);
 if(b.id==='openSet')return openSet();
 if(b.id==='syncNow'){closeSheet();queueSync(10);return}
 if(b.id==='exportB')return exportFile();
 if(b.id==='swGo'){if(!confirmSwitch){confirmSwitch=true;b.textContent='再按一次確認切換';return}b.disabled=true;const m=await restore($('#swCode').value);if(m){$('#err').textContent=m;b.disabled=false;confirmSwitch=false;b.textContent='用這組恢復碼找回紀錄'}else{closeSheet();toast('已切換，紀錄已找回')}return}
 if(b.dataset.sug){const f=$('#form');if(f?.elements.d)f.elements.d.value=b.dataset.sug;return}
 if(b.dataset.new)return openSheet(b.dataset.new);
 if(b.dataset.mode){modes[tab]=b.dataset.mode;try{localStorage.setItem('modes',JSON.stringify(modes))}catch{}render();return}
 if(b.dataset.month){mSel=b.dataset.month;render();return}
 if(b.dataset.tab){tab=b.dataset.tab;render();return}
 if(b.dataset.cat)return setCur(b.dataset.cat);
 if(b.dataset.k)return openSheet(b.dataset.k,b.dataset.id);
 if(b.id==='editP')return openSheet('p');
 if(b.id==='addCat')return openSheet('p','new');
 if(b.id==='delCat')return delCat();
 if(b.id==='doneR')return doneR();
 if(b.id==='cancel')return closeSheet();
 if(b.id==='del')return del();
 if(b.id==='undo'&&lastDel){const{col,id,body}=lastDel;lastDel=null;$('#toast').hidden=true;put(col,id,body)}
});
document.addEventListener('change',e=>{if(e.target.id==='importB'&&e.target.files?.[0])importFile(e.target.files[0])});
$('#form').addEventListener('submit',save);
$('#form').addEventListener('change',e=>{
 if(sheet?.k!=='r'||!['last','every'].includes(e.target.name))return;
 const f=$('#form'),o=readForm(),n=addMonths(o.last,num(o.every));if(n)f.elements.next.value=n;else if(num(o.every)===0)f.elements.next.value='';
});
$('#veil').addEventListener('click',e=>{if(e.target.id==='veil')closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet)closeSheet()});
if(window.ResizeObserver){const ro=new ResizeObserver(()=>{if(tab==='w')drawChart()});ro.observe(document.body)}

/* ---------- start ---------- */
let mg0=0;try{const j=JSON.parse(localStorage.getItem(LS)||'null');if(j){mg0=loadInto(j.data);meta={...meta,...j.meta}}}catch{}
if(mg0){meta.rev=Date.now();meta.dirty=true;saveLocal()}
render();
if(!meta.code)welcome('start');else queueSync(50);
let gp=null;try{gp=localStorage.getItem(GP);localStorage.removeItem(GP)}catch{}
if(gp&&Cloud?.enabled)Cloud.google().then(g=>g.redirectResult()).then(async u=>{if(!u)return;
 if(gp==='bind'&&meta.code){await doBind(u);toast('已用 Google 綁定')}
 else if(gp==='unbind'){await doUnbind(u);toast('已解除 Google 綁定')}
 else if(gp==='restore'){const m=await doGRestore(u);if(m)welcome('restore',m);else{$('#welcome').hidden=true;toast('紀錄已找回')}}
}).catch(e=>{const m=gMsg(e);if(m)toast(m)});
if('serviceWorker' in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
