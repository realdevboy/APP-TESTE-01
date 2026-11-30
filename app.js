let pend;
'use strict';
const KEY='pfo.v0',$=s=>document.querySelector(s),dlg=$('#dlg');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>(n<0?'-':'')+'R$ '+Math.abs(n).toLocaleString('pt-BR',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2});
const num=s=>{s=String(s||'').trim();return parseFloat(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s)||0};
const uid=()=>Math.random().toString(36).slice(2,9);
const iso=d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const dim=(y,m)=>new Date(y,m+1,0).getDate();
const ORIG=['Salário PJ','Freela','Outros'];

// Valores iniciais são EXEMPLOS editáveis (Caixinhas > toque na caixinha)
const seed=()=>({v:1,cycleDay:30,mei:{on:true,limit:0,dasDay:20},hints:{},incomes:[],expenses:[],adv:[],boxes:[
 {id:'free',name:'Pode gastar',free:1,bal:0,r:{}},
 {id:'tax',name:'Impostos do MEI',bal:0,r:{'Salário PJ':['fixed',120]}},
 {id:'bills',name:'Contas fixas',bal:0,r:{'Salário PJ':['fixed',2400]}},
 {id:'card',name:'Fatura do cartão',bal:0,r:{'Salário PJ':['fixed',1380]}},
 {id:'emg',name:'Reserva de emergência',goal:3000,bal:0,r:{'Salário PJ':['percent',10],'Freela':['percent',40]}},
 {id:'trip',name:'Viagem',goal:1800,bal:0,r:{'Salário PJ':['fixed',350],'Freela':['percent',30]}}]});
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
S=S&&S.boxes?S:seed();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){alert('Não consegui salvar neste aparelho.')}};
const box=id=>S.boxes.find(b=>b.id===id);

// "Seu mês": do dia configurado até o dia anterior do mês seguinte (meses curtos tratados)
function cycle(){const t=new Date(),d0=new Date(t.getFullYear(),t.getMonth(),t.getDate());
 let y=t.getFullYear(),m=t.getMonth(),st=new Date(y,m,Math.min(S.cycleDay,dim(y,m)));
 if(st>d0){st=new Date(y,m-1,Math.min(S.cycleDay,dim(y,m-1)))}
 y=st.getFullYear();m=st.getMonth()+1;
 const nx=new Date(y,m,Math.min(S.cycleDay,dim(y,m))),en=new Date(nx.getFullYear(),nx.getMonth(),nx.getDate()-1);
 return{st,en,s:iso(st),e:iso(en),days:Math.floor((d0-st)/864e5)}}
function calc(){const c=cycle(),inc=S.incomes.filter(x=>x.date>=c.s&&x.date<=c.e),
 ex=S.expenses.filter(x=>x.date>=c.s&&x.date<=c.e&&x.box==='free'&&!x.out),
 alloc=inc.reduce((a,x)=>a+x.free,0),spent=ex.reduce((a,x)=>a+x.amt,0),wk=Math.min(4,Math.floor(c.days/7)+1);
 return{c,inc,alloc,spent,wk,per:alloc/4,avail:alloc*wk/4-spent,held:alloc-alloc*wk/4}}
function split(amt,o){let left=amt;const p={};
 for(const b of S.boxes){const r=!b.free&&b.r[o];if(!r)continue;
  const v=Math.min(Math.round((r[0]==='percent'?amt*r[1]/100:r[1])*100)/100,left);if(v>0){p[b.id]=v;left-=v}}
 p.free=Math.round(left*100)/100;return p}

const ruleText=b=>(Object.entries(b.r).map(([o,[m,v]])=>`${o}: ${m==='fixed'?brl(v):v+'%'}`).join(' · ')||(b.free?'Recebe o que sobra de cada entrada':'Sem regra ainda'))+(b.goal?` · meta ${brl(b.goal)}`:'');
const BILL_IDS=['tax','bills','card'];
const isBill=b=>BILL_IDS.includes(b.id)||b.type==='bill';
const boxRow=b=>{const g=b.goal,p=g?Math.min(100,Math.max(0,b.bal/g*100)):0;
 return `<button class="card box" data-a="editBox" data-v="${b.id}"><span class="row"><b>${esc(b.name)}</b><span>${brl(b.free?Math.max(calc().avail,0):b.bal)}</span></span><span class="m">${esc(ruleText(b))}</span>${g?`<span class="bar"><i style="width:${p}%"></i></span>`:''}</button>`};
const billRow=b=>`<button class="card box payable" data-a="editBox" data-v="${b.id}"><span class="row"><b>${esc(b.name)}</b><span>${brl(b.bal)}</span></span><span class="m">${esc(ruleText(b))}</span><span class="m">Valor separado para esta conta</span></button>`;


function notes(){const n=[],d=new Date();
 if(S.mei.on){const diff=S.mei.dasDay-d.getDate();if(diff>=0&&diff<=5)n.push(`O DAS vence dia ${S.mei.dasDay}. ${diff?`Faltam ${diff} dia${diff>1?'s':''}.`:'É hoje.'}`);
  if(S.mei.limit>0){const y=String(d.getFullYear()),fat=S.incomes.filter(x=>x.mei&&x.date.startsWith(y)).reduce((a,x)=>a+x.amt,0),p=Math.round(fat/S.mei.limit*100);
   n.push(`Limite do MEI: ${brl(fat)} de ${brl(S.mei.limit)} (${p}%).`+(p>=70?' Veja suas opções com seu contador.':''))}}
 const a=S.adv.filter(x=>x.date>=cycle().s);
 if(a.length)n.push(`Neste mês você adiantou ${a.length} ${a.length>1?'vezes':'vez'}, somando ${brl(a.reduce((s,x)=>s+x.amt,0))}. Quer rever os valores das caixinhas?`);
 return n.map(t=>`<p class="card note">${esc(t)}</p>`).join('')}

const V={
 home(){const k=calc(),c=k.c,f=d=>d.toLocaleDateString('pt-BR',{day:'numeric',month:'short'}),dest=S.boxes.filter(b=>!b.free&&!isBill(b)).reduce((a,b)=>a+b.bal,0),bills=S.boxes.filter(isBill).reduce((a,b)=>a+b.bal,0);
 return `<header class="page-head"><div><span class="eyebrow">VISÃO GERAL</span><h1>Seu dinheiro</h1><p class="m">${f(c.st)} a ${f(c.en)}</p></div></header>
 <section class="hero home-hero"><span class="eyebrow light">DISPONÍVEL PARA GASTAR</span><div class="big">${brl(Math.max(k.avail,0))}</div><p>${!k.alloc?'Registre uma entrada para começar.':k.avail<0?'Você ultrapassou o valor liberado desta semana.':`Liberação semanal · Ainda reservado: ${brl(k.held)}`}</p></section>
 <div class="summary-grid"><button class="summary-card saved" data-a="tab" data-v="reserve"><span class="summary-icon">↗</span><span class="summary-label">DINHEIRO GUARDADO</span><strong>${brl(dest)}</strong><span class="summary-foot">Reservas e objetivos <span>→</span></span></button><button class="summary-card paid" data-a="tab" data-v="bills"><span class="summary-icon">▤</span><span class="summary-label">DINHEIRO PARA PAGAR</span><strong>${brl(bills)}</strong><span class="summary-foot">Contas e compromissos <span>→</span></span></button></div>
 ${notes()}<section class="home-section"><div class="section-head"><div><span class="eyebrow">SEUS OBJETIVOS</span><h2>Reservas</h2></div><button class="link" data-a="tab" data-v="reserve">Ver tudo →</button></div>${S.boxes.filter(b=>!b.free&&!isBill(b)).slice(0,3).map(boxRow).join('')||'<p class="empty">Suas reservas aparecerão aqui.</p>'}</section>
 <section class="home-section"><div class="section-head"><div><span class="eyebrow">COMPROMISSOS</span><h2>Contas a pagar</h2></div><button class="link" data-a="tab" data-v="bills">Ver tudo →</button></div>${S.boxes.filter(isBill).slice(0,3).map(billRow).join('')}</section><div class="action-stack"><button class="btn" data-a="newExp">+ Registrar gasto</button><button class="btn s" data-a="newInc">+ Nova entrada</button></div>`},
 reserve(){const list=S.boxes.filter(b=>!b.free&&!isBill(b)),total=list.reduce((a,b)=>a+b.bal,0);return `<header class="page-head"><div><span class="eyebrow">SEUS OBJETIVOS</span><h1>Guardar</h1><p class="m">Dinheiro acumulado para o futuro.</p></div><button class="btn new-mini" data-a="newBox">+ Nova</button></header><section class="hero reserve-hero"><span class="eyebrow light">TOTAL GUARDADO</span><div class="big">${brl(total)}</div><p>Separado para metas e planos.</p></section>${list.map(boxRow).join('')||'<p class="empty card">Ainda não há reservas. Crie sua primeira meta.</p>'}<button class="btn s" data-a="newBox">+ Criar reserva</button>`},
 bills(){const list=S.boxes.filter(isBill),total=list.reduce((a,b)=>a+b.bal,0);return `<div><h1>Pagar</h1><p class="m">Valores separados para despesas e contas.</p></div><div class="card bill-summary"><div class="m">Total destinado a pagamentos</div><b>${brl(total)}</b></div><div class="row"><h2>Suas contas</h2></div>${list.map(billRow).join('')||'<p class="card m">Nenhuma conta cadastrada.</p>'}<button class="btn s" data-a="newBill">+ Adicionar conta fixa</button><button class="btn add-expense" data-a="newExp">+ Adicionar gasto</button><p class="m">Esses valores são destinados a compromissos, não a objetivos de poupança.</p>`},
 boxes(){return V.reserve()},
 hist(){const L=[...S.incomes.map(x=>({...x,t:'in'})),...S.expenses.map(x=>({...x,t:'ex'}))].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,40);return `<header class="page-head"><span class="eyebrow">MOVIMENTAÇÕES</span><h1>Histórico</h1></header>`+(L.length?L.map(x=>`<div class="card row"><div><b>${x.t==='in'?esc(x.orig):esc(x.note||'Gasto')}</b><div class="m">${x.date.split('-').reverse().slice(0,2).join('/')} · ${x.t==='in'?'Entrada':esc(box(x.box)?.name||'')+(x.card?' · cartão':'')+(x.out?' · fora do plano':'')}</div></div><div style="text-align:right"><b class="${x.t==='in'?'pos':''}">${x.t==='in'?'+':'-'}${brl(x.amt)}</b><br><button class="link" data-a="undo" data-v="${x.id}">Desfazer</button></div></div>`).join(''):'<p class="empty card">Nada por aqui ainda.</p>')},
 set(){return `<header class="page-head"><span class="eyebrow">PERSONALIZAÇÃO</span><h1>Ajustes</h1></header><form data-f="set" class="card col"><label>Dia em que seu mês começa<input type="text" name="cd" inputmode="numeric" value="${S.cycleDay}"></label><label class="chip" style="flex-direction:row;gap:8px;align-items:center;color:var(--ink);font-size:15px"><input type="checkbox" name="mei" ${S.mei.on?'checked':''} style="position:static;opacity:1;width:24px;height:24px">Sou MEI</label><label>Limite anual do MEI<input type="text" name="lim" inputmode="decimal" value="${S.mei.limit||''}"></label><label>Dia de vencimento do DAS<input type="text" name="das" inputmode="numeric" value="${S.mei.dasDay}"></label><button class="btn">Salvar</button></form><div class="card col"><b>Seus dados</b><p class="m">Ficam só neste aparelho.</p><button class="btn s" data-a="exp">Exportar meus dados</button><button class="btn s" data-a="wipe">Apagar todos os dados</button></div>`}

};
let tab='home';const TABS=[['home','Início'],['reserve','Guardar'],['bills','Pagar'],['hist','Histórico'],['set','Ajustes']];
function render(){$('#nav').innerHTML=TABS.map(([i,l])=>`<button data-a="tab" data-v="${i}"${i===tab?' class="a" aria-current="page"':''}>${l}</button>`).join('');$('#app').innerHTML=V[tab]()}
const open=h=>{dlg.innerHTML=h;if(!dlg.open)dlg.showModal()};
const chips=(n,items,ck)=>`<div class="chips">${items.map(([v,l])=>`<label class="chip"><input type="radio" name="${n}" value="${esc(v)}"${v===ck?' checked':''}><span>${esc(l)}</span></label>`).join('')}</div>`;
const incomeBasis=()=>{const c=cycle(),totals={};for(const o of ORIG)totals[o]=S.incomes.filter(x=>x.orig===o&&x.date>=c.s&&x.date<=c.e).reduce((a,x)=>a+x.amt,0);return totals};
const goalSuggestion=goal=>{const totals=incomeBasis(),sum=Object.values(totals).reduce((a,x)=>a+x,0),monthly=goal/12;return{totals,sum,monthly,percent:sum>0?monthly/sum*100:0,parts:Object.fromEntries(ORIG.map(o=>[o,sum>0?monthly*totals[o]/sum:0]))}};
const cancel='<button type="button" class="btn s" data-a="close">Cancelar</button>';

const act={
 tab:el=>{tab=el.dataset.v;render();scrollTo(0,0)},close:()=>dlg.close(),
 newInc(){open(`<form data-f="inc" id="f"><h2>Nova entrada</h2><label>Quanto entrou?<input type="text" class="big" name="amt" inputmode="decimal" placeholder="0,00" autocomplete="off" required></label>
  <div class="m">De onde veio?</div>${chips('o',ORIG.map(o=>[o,o]),'Salário PJ')}
  ${S.mei.on?'<label class="chip" style="flex-direction:row;gap:8px;align-items:center;color:var(--ink);font-size:15px"><input type="checkbox" name="mei" checked style="position:static;opacity:1;width:24px;height:24px">Dinheiro da empresa (conta para o limite do MEI)</label>':''}
  <label>Dia<input type="text" name="d" value="${iso(new Date())}"></label>
  <div class="card col"><b>Como vai ser dividido</b><div id="pv" class="col" style="gap:8px"></div><div class="m">Você muda os valores em Caixinhas.</div></div>
  <button class="btn">Dividir o dinheiro</button>${cancel}</form>`);preview()},
 newExp(){open(`<form data-f="exp" id="f"><h2>Novo gasto</h2><label>Valor e descrição (ex.: 45 mercado)<input type="text" class="big" name="q" autocomplete="off" required></label>
  <div class="m">De qual caixinha?</div>${chips('b',S.boxes.filter(b=>b.free||!isBill(b)).map(b=>[b.id,b.name]),'free')}
  <div class="m">Como pagou?</div>${chips('p',[['pix','Pix ou débito'],['card','Cartão']],'pix')}
  <button class="btn">Lançar gasto</button>${cancel}</form>`)},
 newBox(){const b={id:uid(),name:'Nova caixinha',bal:0,r:{}};S.boxes.push(b);save();act.editBox({dataset:{v:b.id}})}, newBill(){open(`<form data-f="bill"><h2>Nova conta fixa</h2><label>Nome da conta<input type="text" name="n" placeholder="Ex.: Academia, telefone" required></label><label>Meta mensal (opcional)<input type="text" name="g" inputmode="decimal" placeholder="Valor mensal"></label><div class="m">Quando entra: fontes de renda</div>${ORIG.map((o,i)=>`<fieldset><legend>${o}</legend><select name="m${i}"><option value="">Não recebe</option><option value="fixed">Valor fixo</option><option value="percent">Porcentagem</option></select><input type="text" name="v${i}" inputmode="decimal" placeholder="Valor ou %"></fieldset>`).join('')}<button class="btn">Salvar conta</button>${cancel}</form>`)},
applyGoal(el){const f=$('#dlg form'),g=num(f.querySelector('[name=g]').value),p=goalSuggestion(g);if(p.sum<=0)return alert('Registre uma entrada primeiro.');ORIG.forEach((o,i)=>{if(p.totals[o]>0){f.querySelector('[name=m'+i+']').value='percent';f.querySelector('[name=v'+i+']').value=(p.parts[o]/p.totals[o]*100).toFixed(2).replace('.',',')}});alert('Percentuais sugeridos preenchidos. Confira e salve.');},
 editBox(el){const b=box(el.dataset.v),sel=(v,x)=>v===x?' selected':'';
  open(`<form data-f="box" data-id="${b.id}"><h2>${esc(b.name)}</h2>${b.free?'<p class="m">Recebe o que sobra depois das outras caixinhas e libera por semana.</p>':
  `<label>Nome<input type="text" name="n" value="${esc(b.name)}" required></label><label>Meta (opcional)<input type="text" name="g" inputmode="decimal" value="${b.goal||''}" placeholder="Quanto quer guardar"></label><div id="goalAdvice" class="goal-advice" aria-live="polite"></div>`+
  ORIG.map((o,i)=>{const r=b.r[o]||['',''];return `<fieldset><legend>Quando entra: ${o}</legend><select name="m${i}" aria-label="Tipo"><option value="">Não recebe</option><option value="fixed"${sel(r[0],'fixed')}>Valor fixo</option><option value="percent"${sel(r[0],'percent')}>Porcentagem</option></select><input type="text" name="v${i}" inputmode="decimal" aria-label="Valor" value="${r[1]}"></fieldset>`}).join('')+'<button class="btn">Salvar</button>'}${cancel}</form>`)},
 pick(el){const v=el.dataset.v,{e,k}=pend,over=e.amt-Math.max(k.avail,0);
  if(v==='next')return commit(e,{adv:1},over);
  if(v==='out')return commit(e,{out:1},over);
  if(v==='no')return dlg.close();
  open(`<form data-f="other"><h2>Tirar de qual caixinha?</h2>${chips('b',S.boxes.filter(b=>!b.free).map(b=>[b.id,`${b.name} (${brl(b.bal)})`]),'')}<button class="btn">Confirmar</button>${cancel}</form>`)},
 undo(el){const id=el.dataset.v;let i=S.incomes.findIndex(x=>x.id===id);
  if(i>=0){for(const[b,v]of Object.entries(S.incomes[i].parts))if(b!=='free'&&box(b))box(b).bal-=v;S.incomes.splice(i,1)}
  else{i=S.expenses.findIndex(x=>x.id===id);if(i<0)return;const x=S.expenses[i];
   if(!x.out){if(box(x.box)&&!box(x.box).free)box(x.box).bal+=x.amt;if(x.card&&x.box!=='card')box('card').bal-=x.amt}
   S.expenses.splice(i,1);S.adv=S.adv.filter(a=>a.eid!==id)}
  save();render()},
 exp(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='pfo-dados.json';a.click()},
 wipe(){if(confirm('Apagar todos os dados deste aparelho? Isso não pode ser desfeito.')){localStorage.removeItem(KEY);S=seed();render()}}
};

function addExpense(e){if(e.box==='free'){const k=calc();if(e.amt>k.avail)return warn(e,k)}commit(e)}
function commit(e,x={},over=0){const r={id:uid(),date:iso(new Date()),...e,...x};S.expenses.push(r);
 if(!r.out){const b=box(r.box);if(b&&!b.free)b.bal-=r.amt;if(r.card&&r.box!=='card')box('card').bal+=r.amt}
 if(x.adv||x.out)S.adv.push({date:r.date,amt:over,eid:r.id});
 const w=(r.note||'').split(/\s+/)[0].toLowerCase();if(w)S.hints[w]=r.box;
 save();dlg.close();render()}
function warn(e,k){pend={e,k};const av=Math.max(k.avail,0),over=e.amt-av,o=(v,t,d)=>`<button type="button" class="card opt" data-a="pick" data-v="${v}"><b>${t}</b><div class="m">${d}</div></button>`;
 open(`<div class="col"><h2>Esse gasto passa do que está liberado nesta semana</h2><p class="m">Gasto: ${brl(e.amt)} · Liberado agora: ${brl(av)} · Faltam ${brl(over)}. O que você prefere?</p>
 ${k.wk<4?o('next','Usar da próxima semana',`A próxima semana fica com ${brl(k.per-over)}.`):''}
 ${o('other','Tirar de outra caixinha','Você escolhe qual. O saldo dela diminui.')}${o('out','Registrar fora do plano','Entra no histórico, sem ajuste automático.')}${o('no','Deixar para depois','Nada é lançado.')}</div>`)}
function preview(){const f=$('#f'),p=split(num(f.amt.value),f.o.value);
 $('#pv').innerHTML=S.boxes.filter(b=>p[b.id]).map(b=>`<div class="row"><span>${esc(b.name)}</span><b>${brl(p[b.id])}</b></div>`).join('')+`<div class="row tot"><b>Pode gastar</b><b>${brl(p.free)}</b></div>`}

const forms={
 inc(fd){const amt=num(fd.get('amt')),o=fd.get('o');if(amt<=0)return alert('Digite um valor maior que zero.');
  const parts=split(amt,o);for(const[b,v]of Object.entries(parts))if(b!=='free')box(b).bal+=v;
  S.incomes.push({id:uid(),date:fd.get('d')||iso(new Date()),amt,orig:o,mei:fd.get('mei')==='on',parts,free:parts.free});save();dlg.close();render()},
 exp(fd){const m=/^\s*([\d.,]+)\s*(.*)$/.exec(fd.get('q')||'');if(!m||num(m[1])<=0)return alert('Comece pelo valor. Ex.: 45 mercado');
  addExpense({amt:num(m[1]),note:m[2].trim(),box:fd.get('b'),card:fd.get('p')==='card'})},
 other(fd){if(!fd.get('b'))return alert('Escolha uma caixinha.');addExpense_to(fd.get('b'))},
 bill(fd){const name=fd.get('n').trim();if(!name)return alert('Informe o nome da conta.');const b={id:'bill-'+uid(),name,type:'bill',bal:0,goal:num(fd.get('g'))||undefined,r:{}};ORIG.forEach((o,i)=>{const m=fd.get('m'+i),v=num(fd.get('v'+i));if(m&&v>0)b.r[o]=[m,v]});S.boxes.push(b);save();dlg.close();render()}, box(fd,f){const b=box(f.dataset.id);if(!b.free){b.name=fd.get('n').trim()||b.name;b.goal=num(fd.get('g'))||undefined;b.r={};
  ORIG.forEach((o,i)=>{const m=fd.get('m'+i),v=num(fd.get('v'+i));if(m&&v>0)b.r[o]=[m,v]})}save();dlg.close();render()},
 set(fd){const d=Math.round(num(fd.get('cd')));S.cycleDay=d>=1&&d<=31?d:S.cycleDay;S.mei.on=fd.get('mei')==='on';S.mei.limit=num(fd.get('lim'));
  const das=Math.round(num(fd.get('das')));S.mei.dasDay=das>=1&&das<=31?das:S.mei.dasDay;save();render();alert('Salvo.')}
};
function addExpense_to(id){commit({...pend.e,box:id})}

document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(t&&act[t.dataset.a])act[t.dataset.a](t)});
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.f)return;e.preventDefault();forms[f.dataset.f](new FormData(f),f)});
dlg.addEventListener('input',e=>{const f=e.target.form;if(!f)return;
 if(f.dataset.f==='inc'){if(e.target.name==='o'&&f.mei)f.mei.checked=e.target.value==='Salário PJ';preview()}
if(f.dataset.f==='box'&&e.target.name==='g'){const g=num(e.target.value),p=goalSuggestion(g),el=f.querySelector('#goalAdvice');if(el)el.innerHTML=g>0?(p.sum>0?'<b>Sugestão automática</b><div>Meta em 12 meses: '+brl(p.monthly)+' por mês ('+p.percent.toLocaleString('pt-BR',{maximumFractionDigits:1})+'% da renda registrada neste ciclo).</div><button type="button" class="btn s" data-a="applyGoal">Aplicar sugestão às regras</button><p class="m">Base: entradas registradas neste ciclo ('+brl(p.sum)+'). Você pode ajustar o prazo ou os percentuais.</p>':'<p class="m">Registre uma entrada para receber uma sugestão baseada na sua renda.</p>'):'Digite uma meta para calcular uma sugestão.'}
 if(f.dataset.f==='exp'&&e.target.name==='q'){const w=(/^\s*[\d.,]+\s*(\S+)/.exec(e.target.value)||[])[1],h=w&&S.hints[w.toLowerCase()],r=h&&f.querySelector(`input[name=b][value="${h}"]`);if(r)r.checked=true}});
render();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});