// =============================================================================
// GRÀFICS DEL RELAT · «No és qui reserva, sinó com i quan»
// Plotly.js 2.35.2. Les dades (objecte D) es carreguen des de dades.js.
//
// Estructura:
//   - Configuració comuna: colors, format de números i disseny base
//   - Una funció per escena: draw0() ... draw7()
//   - Selector d'hotel: torna a dibuixar les escenes 2, 3, 4 i 7
//   - Passos de l'escena 4 (Sankey → destacat → pics) amb IntersectionObserver
// =============================================================================

const C = {canc:'#D85A30', city:'#1F4E79', res:'#B07D24', ok:'#1D7F63', gray:'#9A9A9A', light:'#E3E3E3', fg:'#1d1d1f', muted:'#5f6368'};
const HC = {Ciutat:C.city, Platja:C.res, Tots:C.fg};
const HN = {Tots:'els dos hotels', Ciutat:'hotel de ciutat', Platja:'hotel de platja'};
let hotel = 'Tots';
const CFG = {displayModeBar:false, responsive:true};
const fmt = (v, d=0) => Number(v).toLocaleString('ca-ES', {minimumFractionDigits:d, maximumFractionDigits:d});
const base = (extra) => Object.assign({
  font:{family:'-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif', size:13, color:C.fg},
  paper_bgcolor:'rgba(0,0,0,0)', plot_bgcolor:'rgba(0,0,0,0)', separators:',.',
  margin:{l:60, r:20, t:20, b:50}, showlegend:false,
  hoverlabel:{bgcolor:'#fff', bordercolor:'#ccc', font:{color:C.fg}}
}, extra);
const pctAxis = (extra) => Object.assign({range:[0,100], ticksuffix:' %', gridcolor:'#ececec', zeroline:false, tickfont:{color:C.muted}}, extra);
function setCap(id, txt){ const el=document.getElementById(id); if(el) el.textContent=txt; }

// 0 · Waffle
function draw0(){
  const n = Math.round(100 * D.kpi.Tots.cancelades / D.kpi.Tots.reserves);
  const z = [];
  for (let r=0; r<10; r++){ const row=[]; for (let c=0; c<10; c++){ row.push((r*10+c) < n ? 1 : 0); } z.push(row); }
  Plotly.react('c0', [{type:'heatmap', z, colorscale:[[0,C.light],[1,C.canc]], showscale:false, xgap:4, ygap:4, hoverinfo:'skip'}],
    base({margin:{l:10,r:10,t:10,b:10}, xaxis:{visible:false}, yaxis:{visible:false, scaleanchor:'x', autorange:'reversed'}}), CFG);
}

// 1 · Marimekko
function draw1(){
  const m = D.mari; let acc = 0; const xs=[], ws=[];
  m.forEach(r => { xs.push(acc + r.pes/2); ws.push(r.pes); acc += r.pes; });
  const ticks = m.map(r => `<b>${r.hotel}</b><br>${fmt(r.pes,1)} % de les reserves`);
  const canc = {type:'bar', x:xs, y:m.map(r=>r.taxa), width:ws, marker:{color:C.canc, line:{color:'#fff', width:3}},
    text:m.map(r=>`${fmt(r.taxa,0)} % cancel·lades`), textposition:'inside', insidetextanchor:'middle', textfont:{color:'#fff', size:14},
    customdata:m.map(r=>[r.hotel, r.reserves, r.pes_canc]),
    hovertemplate:'%{customdata[0]}<br>Cancel·lades: %{y:.1f} %<br>%{customdata[1]:,} reserves<br>%{customdata[2]:.1f} % de totes les cancel·lacions<extra></extra>'};
  const occ = {type:'bar', x:xs, y:m.map(r=>100-r.taxa), width:ws, marker:{color:C.light, line:{color:'#fff', width:3}},
    text:m.map(r=>`${fmt(100-r.taxa,0)} % ocupades`), textposition:'inside', insidetextanchor:'middle', textfont:{color:C.muted},
    hovertemplate:'Ocupades: %{y:.1f} %<extra></extra>'};
  Plotly.react('c1', [canc, occ], base({barmode:'stack', bargap:0,
    xaxis:{range:[0,100], tickvals:xs, ticktext:ticks, showgrid:false, zeroline:false},
    yaxis:pctAxis({title:{text:'% de les reserves de cada hotel', font:{size:12, color:C.muted}}}), margin:{l:60,r:20,t:20,b:70}}), CFG);
}

// 2 · Antelació (dos panells alineats)
function draw2(){
  const tr = D.lead.Tots.map(r=>r.tram);
  const lines = ['Ciutat','Platja'].map(h => {
    const on = hotel==='Tots' || hotel===h; const rows = D.lead[h];
    return {type:'scatter', mode:'lines+markers+text', name:h, x:tr, y:rows.map(r=>r.taxa),
      line:{color:on?HC[h]:C.light, width:3}, marker:{color:on?HC[h]:C.light, size:9},
      text:rows.map((r,i)=> (on && (i===0 || i===rows.length-1)) ? `${fmt(r.taxa,0)} %` : ''), textposition:'top center', textfont:{color:on?HC[h]:C.light},
      customdata:rows.map(r=>r.n), hovertemplate:`${h} · %{x}<br>Cancel·lades: %{y:.1f} %<br>%{customdata:,} reserves<extra></extra>`};
  });
  const ann = [{x:tr[0], y:100, xanchor:'left', yanchor:'top', showarrow:false, text:'<b>Ciutat</b>', font:{color:C.city}},
               {x:tr[0], y:88, xanchor:'left', yanchor:'top', showarrow:false, text:'<b>Platja</b>', font:{color:C.res}}];
  Plotly.react('c2a', lines, base({xaxis:{type:'category', showgrid:false, tickfont:{color:C.muted}}, yaxis:pctAxis({title:{text:'% cancel·lades', font:{size:12,color:C.muted}}}),
    annotations:ann, margin:{l:60,r:20,t:10,b:30}}), CFG);
  const rows = D.lead[hotel];
  const bars = [
    {type:'bar', name:'% de les reserves', x:tr, y:rows.map(r=>r.pct_res), marker:{color:C.light}, hovertemplate:'%{x}<br>%{y:.1f} % de les reserves<extra></extra>'},
    {type:'bar', name:'% de les cancel·lacions', x:tr, y:rows.map(r=>r.pct_canc), marker:{color:C.canc}, hovertemplate:'%{x}<br>%{y:.1f} % de les cancel·lacions<extra></extra>'}];
  Plotly.react('c2b', bars, base({barmode:'group', showlegend:true, legend:{orientation:'h', y:1.18, x:0, font:{size:12}},
    xaxis:{type:'category', showgrid:false, tickfont:{color:C.muted}}, yaxis:{ticksuffix:' %', gridcolor:'#ececec', zeroline:false, tickfont:{color:C.muted}},
    margin:{l:60,r:20,t:30,b:40}}), CFG);
  setCap('cap2', `Panell inferior: ${HN[hotel]}.`);
}

// 3 · Dumbbell
function draw3(){
  const A = D.dumbbell[hotel].Totes, I = D.dumbbell[hotel].Individuals;
  const y = A.map(r=>r.tram);
  const seg = {type:'scatter', mode:'lines', x:[], y:[], line:{color:'#bdbdbd', width:3}, hoverinfo:'skip'};
  A.forEach(r => { seg.x.push(r.alguna, r.cap, null); seg.y.push(r.tram, r.tram, null); });
  const pt = (rows, key, col, nm, pale) => ({type:'scatter', mode: pale ? 'markers' : 'markers+text', name:nm, x:rows.map(r=>r[key]), y,
    marker:{color: pale ? 'rgba(0,0,0,0)' : col, size: pale ? 12 : 18, line:{color:col, width:2}, opacity: pale ? 0.55 : 1},
    text: pale ? null : rows.map(r=>`${fmt(r[key],0)} %`), textposition: key==='cap' ? 'middle right' : 'middle left',
    textfont:{color:col, size:13}, cliponaxis:false,
    customdata:rows.map(r=>r['n_'+key]), hovertemplate:`%{y} · ${nm}<br>Cancel·lades: %{x:.1f} %<br>%{customdata:,} reserves<extra></extra>`});
  const traces = [seg, pt(I,'alguna',C.ok,'Alguna petició (individuals)',true), pt(I,'cap',C.canc,'Cap petició (individuals)',true),
                  pt(A,'alguna',C.ok,'Alguna petició',false), pt(A,'cap',C.canc,'Cap petició',false)];
  Plotly.react('c3', traces, base({xaxis:pctAxis({title:{text:'% de reserves cancel·lades', font:{size:12,color:C.muted}}}),
    yaxis:{type:'category', autorange:'reversed', showgrid:false, tickfont:{size:13}}, margin:{l:120,r:40,t:50,b:50},
    annotations:[{xref:'paper', yref:'paper', x:0, y:1.12, showarrow:false, xanchor:'left', align:'left',
      text:`<span style="color:${C.canc}">● Cap petició</span>   <span style="color:${C.ok}">● Alguna petició</span>   <span style="color:${C.gray}">○ Només reserves individuals</span>`}]}), CFG);
  setCap('cap3', `Mostrant: ${HN[hotel]}.`);
}

// 4 · Sankey i pics
let step4 = 1;
function draw4(){
  if (step4 === 3) return draw4pics();
  const links = D.sankey[hotel];
  const labels = [...new Set(links.flatMap(l=>[l[0], l[1]]))];
  const order = ['Agència online','Agència offline','Grups','Directa','Corporativa','Altres','Sense dipòsit','No reemborsable','Reemborsable','Cancel·lada','Ocupada'];
  labels.sort((a,b)=>order.indexOf(a)-order.indexOf(b));
  const idx = Object.fromEntries(labels.map((l,i)=>[l,i]));
  const hot = l => step4===2 && ((l[1]==='No reemborsable' && (l[0]==='Grups' || l[0]==='Agència offline')) || (l[0]==='No reemborsable' && l[1]==='Cancel·lada'));
  const linkColor = links.map(l => hot(l) ? 'rgba(216,90,48,0.75)' : (step4===1 && l[1]==='Cancel·lada' ? 'rgba(216,90,48,0.35)' : 'rgba(160,160,160,0.28)'));
  const nodeColor = labels.map(l => l==='Cancel·lada' ? C.canc : (l==='No reemborsable' && step4===2 ? C.canc : (l==='Ocupada' ? '#7a9e8f' : '#8c8c8c')));
  Plotly.react('c4', [{type:'sankey', arrangement:'snap', valueformat:',d', valuesuffix:' habitacions',
    node:{label:labels, color:nodeColor, pad:18, thickness:16, line:{width:0}},
    link:{source:links.map(l=>idx[l[0]]), target:links.map(l=>idx[l[1]]), value:links.map(l=>l[2]), color:linkColor,
      hovertemplate:'%{source.label} → %{target.label}<br>%{value:,} habitacions<extra></extra>'}}],
    base({margin:{l:10,r:10,t:30,b:10},
      annotations:[{xref:'paper',yref:'paper',x:0,y:1.07,showarrow:false,text:'Segment',font:{color:C.muted,size:12}},
                   {xref:'paper',yref:'paper',x:0.5,y:1.07,showarrow:false,text:'Tipus de dipòsit',font:{color:C.muted,size:12}},
                   {xref:'paper',yref:'paper',x:1,y:1.07,showarrow:false,xanchor:'right',text:'Resultat',font:{color:C.muted,size:12}}]}), CFG);
  setCap('cap4', `Mostrant: ${HN[hotel]}.`);
}
function draw4pics(){
  const nr = D.pics.nr, al = D.pics.altres;
  Plotly.react('c4', [
    {type:'bar', name:'Altres cancel·lacions', x:al.map(r=>r[0]), y:al.map(r=>r[1]), marker:{color:'#c9c9c9'}, hovertemplate:'%{x|%d-%m-%Y}<br>%{y} altres cancel·lacions<extra></extra>'},
    {type:'bar', name:'No reemborsables', x:nr.map(r=>r[0]), y:nr.map(r=>r[1]), marker:{color:C.canc}, hovertemplate:'%{x|%d-%m-%Y}<br>%{y} cancel·lacions no reemborsables<extra></extra>'}],
    base({barmode:'stack', bargap:0, showlegend:true, legend:{orientation:'h', y:1.1, x:0},
      xaxis:{type:'date', showgrid:false, tickformat:'%m/%Y', tickfont:{color:C.muted}},
      yaxis:{title:{text:'Cancel·lacions per dia', font:{size:12,color:C.muted}}, gridcolor:'#ececec', tickfont:{color:C.muted}},
      annotations:[{x:D.pic.data, y:D.pic.n, text:`<b>21-10-2015</b><br>${fmt(D.pic.n)} cancel·lacions el mateix dia`, showarrow:true, arrowhead:0, ax:70, ay:10, xanchor:'left', font:{color:C.canc}}],
      margin:{l:60,r:20,t:40,b:40}}), CFG);
  setCap('cap4', 'Tots dos hotels. Cancel·lacions segons la data en què es van produir.');
}

// 5 · Pendent
function draw5(){
  const s = D.slope, xs = ['Totes les reserves','Només sense dipòsit'];
  const traces = s.map(r => ({type:'scatter', mode:'lines+markers+text', x:xs, y:[r.totes, r.sense], line:{color:HC[r.hotel], width:4}, marker:{size:14, color:HC[r.hotel]},
    text:[`${r.hotel} ${fmt(r.totes,0)} %`, `${fmt(r.sense,0)} % ${r.hotel}`], textposition:['middle left','middle right'], textfont:{color:HC[r.hotel], size:14}, cliponaxis:false,
    hovertemplate:`${r.hotel}<br>%{x}: %{y:.1f} %<extra></extra>`}));
  const g1 = s[0].totes - s[1].totes, g2 = s[0].sense - s[1].sense;
  Plotly.react('c5', traces, base({xaxis:{type:'category', showgrid:false, range:[-0.6,1.6], tickfont:{size:13}},
    yaxis:pctAxis({range:[0,60], title:{text:'% de reserves cancel·lades', font:{size:12,color:C.muted}}}), margin:{l:60,r:30,t:30,b:50},
    annotations:[{x:0, y:(s[0].totes+s[1].totes)/2, text:`<b>${fmt(g1,0)} punts</b>`, showarrow:false, xshift:-110, font:{color:C.canc,size:14}},
                 {x:1, y:(s[0].sense+s[1].sense)/2, text:`<b>${fmt(g2,0)} punts</b>`, showarrow:false, xshift:110, font:{color:C.canc,size:14}}]}), CFG);
}

// 6 · Papallona
function draw6(){
  const p = D.papallona; const mx = 55;
  const ticks = [-50,-25,0,25,50];
  Plotly.react('c6', [
    {type:'bar', orientation:'h', name:'Nous', y:p.segs, x:p.nous.map(v=>-v), marker:{color:'#b5b5b5'}, text:p.nous.map(v=>`${fmt(v,0)} %`), textposition:'outside', cliponaxis:false,
      customdata:p.nous, hovertemplate:'Nous · %{y}: %{customdata:.1f} %<extra></extra>'},
    {type:'bar', orientation:'h', name:'Repetidors', y:p.segs, x:p.rep, marker:{color:C.ok}, text:p.rep.map(v=>`${fmt(v,0)} %`), textposition:'outside', cliponaxis:false,
      hovertemplate:'Repetidors · %{y}: %{x:.1f} %<extra></extra>'}],
    base({barmode:'relative', bargap:0.25, yaxis:{autorange:'reversed', showgrid:false, tickfont:{size:13}},
      xaxis:{range:[-mx,mx], tickvals:ticks, ticktext:ticks.map(t=>`${Math.abs(t)} %`), gridcolor:'#ececec', zeroline:true, zerolinecolor:'#999', tickfont:{color:C.muted}},
      margin:{l:120,r:30,t:70,b:40},
      annotations:[{xref:'x', yref:'paper', x:-mx/2, y:1.16, showarrow:false, text:`<b>Nous</b><br><span style="color:${C.canc}">cancel·len el ${fmt(p.taxa_nous,0)} %</span>`},
                   {xref:'x', yref:'paper', x:mx/2, y:1.16, showarrow:false, text:`<b style="color:${C.ok}">Repetidors</b><br><span style="color:${C.ok}">cancel·len el ${fmt(p.taxa_rep,0)} %</span>`}]}), CFG);
}

// 7 · Compte enrere
function draw7(){
  const y = D.compte[hotel]; const x = y.map((_,i)=>i);
  const marks = [[90,'3 mesos'],[30,'1 mes'],[7,'1 setmana']];
  Plotly.react('c7', [{type:'scatter', mode:'lines', x, y, line:{color:C.canc, width:3}, fill:'tozeroy', fillcolor:'rgba(216,90,48,0.12)',
      hovertemplate:'Quan falten %{x} dies<br>ja s\'ha produït el %{y:.1f} % de les cancel·lacions<extra></extra>'},
    {type:'scatter', mode:'markers', x:marks.map(m=>m[0]), y:marks.map(m=>y[m[0]]), marker:{color:C.canc, size:10, line:{color:'#fff',width:2}}, hoverinfo:'skip'}],
    base({xaxis:{range:[365,0], title:{text:"Dies que falten per a l'arribada", font:{size:12,color:C.muted}}, showgrid:false, tickfont:{color:C.muted}, tickvals:[365,270,180,90,30,7,0]},
      yaxis:pctAxis({title:{text:'% de cancel·lacions ja produïdes', font:{size:12,color:C.muted}}}),
      shapes:marks.map(m=>({type:'line', x0:m[0], x1:m[0], y0:0, y1:y[m[0]], line:{color:'#999', dash:'dot', width:1}})),
      annotations:marks.map((m,i)=>({x:m[0], y:y[m[0]], text:`Falten ${m[1]}:<br><b>${fmt(y[m[0]],0)} %</b>`, showarrow:true, arrowhead:0, ax:-40-(i*10), ay:-40+(i*14), font:{size:12}})),
      margin:{l:60,r:30,t:30,b:50}}), CFG);
  setCap('cap7', `Mostrant: ${HN[hotel]}. Només cancel·lacions (sense clients no presentats).`);
}

function drawHotelDependent(){ draw2(); draw3(); draw4(); draw7(); }
document.querySelectorAll('.btn[data-hotel]').forEach(b => b.addEventListener('click', () => {
  hotel = b.dataset.hotel;
  document.querySelectorAll('.btn[data-hotel]').forEach(x => x.setAttribute('aria-pressed', String(x===b)));
  drawHotelDependent();
}));

// Passos de l'escena 4
const steps = document.querySelectorAll('.step[data-scene]');
const io = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    steps.forEach(s => s.classList.toggle('active', s===e.target));
    const st = Number(e.target.dataset.step);
    if (st !== step4){ step4 = st; draw4(); }
  });
}, {rootMargin:'-45% 0px -45% 0px'});
steps.forEach(s => io.observe(s));
if (window.matchMedia('(max-width:900px)').matches || !('IntersectionObserver' in window)) steps.forEach(s=>s.classList.add('active'));

draw0(); draw1(); draw2(); draw3(); draw4(); draw5(); draw6(); draw7();
