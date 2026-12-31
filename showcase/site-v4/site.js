(() => {
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let reduced = motionPreference.matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const CLASSES = ['Caption','Footnote','Formula','List-item','Page-footer','Page-header','Picture','Section-header','Table','Text','Title'];
const DEFS = {
  'Caption':'Text that describes a picture or a table.',
  'Footnote':'Notes at the bottom of a page, usually set in small type.',
  'Formula':'Mathematical expressions set apart from running text.',
  'List-item':'A single entry of a bulleted or numbered list.',
  'Page-footer':'Repeating content at the page bottom, such as page numbers.',
  'Page-header':'Repeating content at the page top, such as running titles.',
  'Picture':'Figures, photographs, charts, diagrams and logos.',
  'Section-header':'Headings that open a section or subsection.',
  'Table':'Data arranged in rows and columns.',
  'Text':'Regular paragraphs of running text.',
  'Title':'The main title of the document.'
};

// ---- illustrative sample documents (600x800 units). Confidences are ILLUSTRATIVE ----
const R = (c,x,y,w,h,p,extra={}) => ({c,x,y,w,h,p,...extra});
const SAMPLES = {
  paper:{name:'Research article',kind:'Two-column paper',file:'sample-research-article.png',regions:[
    R('Page-header',40,28,520,14,.88),
    R('Title',60,62,480,50,.71,{a:'c'}),
    R('Section-header',40,140,160,16,.93),
    R('Text',40,164,250,124,.95),
    R('Formula',40,298,250,40,.92,{f:'ŷ = σ(Wx + b)',n:1}),
    R('Text',40,348,250,112,.94),
    R('List-item',40,472,250,30,.90),R('List-item',40,506,250,30,.89),R('List-item',40,540,250,30,.91),
    R('Text',40,584,250,84,.93),
    R('Section-header',310,140,150,16,.90),
    R('Table',310,164,250,150,.87),
    R('Caption',310,320,250,24,.83),
    R('Picture',310,358,250,150,.86,{v:'chart'}),
    R('Caption',310,514,250,22,.80),
    R('Text',310,550,250,118,.94),
    R('Footnote',40,690,520,28,.66),
    R('Page-footer',280,752,40,12,.72)
  ]}
};

function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function lines(x,y,w,h,r,{lh=10,t=4,cls='ln'}={}){let s='';const n=Math.max(1,Math.floor((h-2)/lh));for(let k=0;k<n;k++){const last=k===n-1&&n>1;const ww=last?w*(.35+r()*.35):w*(.9+r()*.1);s+=`<rect class="${cls}" x="${x}" y="${(y+2+k*lh).toFixed(1)}" width="${ww.toFixed(1)}" height="${t}" rx="1"/>`}return s}
function region(o,r){
  const {c,x,y,w,h}=o;
  switch(c){
    case 'Text': return lines(x,y,w,h,r);
    case 'Title': { const w1=w*.9,w2=w*.56; const x1=o.a==='c'?x+(w-w1)/2:x, x2=o.a==='c'?x+(w-w2)/2:x;
      return `<rect class="lnb" x="${x1}" y="${y+5}" width="${w1}" height="15" rx="1.5"/>`+(h>34?`<rect class="lnb" x="${x2}" y="${y+28}" width="${w2}" height="15" rx="1.5"/>`:''); }
    case 'Section-header': return `<rect class="lnb" x="${x}" y="${y+h/2-4}" width="${w*.82}" height="${Math.min(10,h-6)}" rx="1"/>`;
    case 'List-item': return `<circle class="lnb" cx="${x+4}" cy="${y+6}" r="2.4"/>`+lines(x+12,y,w-12,h,r);
    case 'Formula': return `<text class="fx" x="${x+w/2}" y="${y+h/2+5}" text-anchor="middle">${o.f||'f(x)'}</text><text class="fxn" x="${x+w-2}" y="${y+h/2+4}" text-anchor="end">(${o.n||1})</text>`;
    case 'Table': { let s=`<rect class="tbh" x="${x}" y="${y}" width="${w}" height="18"/><rect class="tb" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
      const cols=w>300?5:4; for(let i=1;i<cols;i++){const cx=x+w*i/cols;s+=`<line class="tb" x1="${cx}" y1="${y}" x2="${cx}" y2="${y+h}"/>`}
      for(let yy=y+18;yy<y+h-4;yy+=18){s+=`<line class="tb" x1="${x}" y1="${yy}" x2="${x+w}" y2="${yy}" stroke-opacity=".2"/>`;
        for(let i=0;i<cols;i++){const cw=w/cols;s+=`<rect class="${yy===y+18?'lnb':'ln'}" x="${x+i*cw+5}" y="${yy-12}" width="${(cw-10)*(.4+r()*.5)}" height="3.5" rx="1"/>`}}
      return s; }
    case 'Picture': { let s=`<rect class="pic" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
      if(o.v==='chart'){const n=7;for(let i=0;i<n;i++){const bh=(h-30)*(.25+r()*.7);s+=`<rect class="picf" x="${x+14+i*(w-28)/n}" y="${y+h-12-bh}" width="${(w-28)/n-6}" height="${bh}"/>`}s+=`<line class="picl" x1="${x+10}" y1="${y+h-12}" x2="${x+w-10}" y2="${y+h-12}"/>`}
      else if(o.v==='line'){let p='';for(let i=0;i<=10;i++){p+=`${x+12+i*(w-24)/10},${y+h-20-(h-40)*(.2+.06*i+r()*.25)} `}s+=`<polyline class="picl" points="${p}"/><line class="picl" x1="${x+12}" y1="${y+h-14}" x2="${x+w-12}" y2="${y+h-14}" stroke-opacity=".3"/>`}
      else {s+=`<polygon class="picf" points="${x},${y+h} ${x+w*.32},${y+h*.42} ${x+w*.52},${y+h*.68} ${x+w*.72},${y+h*.3} ${x+w},${y+h*.75} ${x+w},${y+h}"/><circle class="picf" cx="${x+w*.8}" cy="${y+h*.2}" r="${h*.08}"/>`}
      return s; }
    case 'Caption': return `<rect class="lnb" x="${x}" y="${y+2}" width="30" height="3" rx="1"/>`+lines(x+34,y,w-34,9,r,{lh:7,t:3,cls:'ln2'})+(h>14?lines(x,y+8,w,h-8,r,{lh:7,t:3,cls:'ln2'}):'');
    case 'Page-header': return `<rect class="ln2" x="${x}" y="${y+2}" width="140" height="4" rx="1"/><rect class="ln2" x="${x+w-70}" y="${y+2}" width="70" height="4" rx="1"/><rect class="rule" x="${x}" y="${y+h-2}" width="${w}" height=".8"/>`;
    case 'Page-footer': return w<100?`<rect class="ln" x="${x+w/2-8}" y="${y+4}" width="16" height="4" rx="1"/>`:`<rect class="ln2" x="${x}" y="${y+4}" width="160" height="4" rx="1"/><rect class="ln" x="${x+w-16}" y="${y+4}" width="16" height="4" rx="1"/>`;
    case 'Footnote': return `<rect class="rule" x="${x}" y="${y}" width="90" height=".8"/>`+lines(x,y+5,w,h-5,r,{lh:7,t:2.6,cls:'ln2'});
  }
  return '';
}
function pageSVG(key,{build=false}={}){
  const s=SAMPLES[key], r=rng(key.length*997+7);
  let g='';s.regions.forEach((o,i)=>{g+=`<g class="rg" style="--d:${Math.round(o.y*1.1)}ms">${region(o,r)}</g>`});
  return `<svg viewBox="0 0 600 800" class="docsvg${build?' build':''}" aria-hidden="true"><rect class="pg" width="600" height="800"/>${g}</svg>`;
}
function overlaySVG(regions,{W=600,H=800,conf=true,mode='go',span=900}={}){
  let s=`<svg viewBox="0 0 ${W} ${H}" class="ov ${mode}" aria-hidden="true">`;
  regions.forEach((o,i)=>{
    const d=Math.round(o.y/H*span);
    const label=conf?`${o.c} ${o.p.toFixed(2)}`:o.c;
    const tw=label.length*5.3+8; const ty=o.y-12<0?o.y:o.y-12;
    s+=`<g class="bx" data-i="${i}" data-c="${o.c}" style="--d:${d}ms"><rect class="bxf" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}"/><rect class="bxr" pathLength="1" x="${o.x}" y="${o.y}" width="${o.w}" height="${o.h}"/><g class="tag"><rect x="${o.x-.9}" y="${ty}" width="${tw}" height="12"/><text x="${o.x+3}" y="${ty+8.7}">${label}</text></g></g>`;
  });
  return s+'</svg>';
}

function initLeak(){
  const docs=[['A',5],['B',4],['C',6],['D',3],['E',5],['F',4]];
  const box=$('#leak');const tiles=[];
  docs.forEach(([d,n])=>{for(let k=0;k<n;k++){const t=document.createElement('div');t.className='tile';t.textContent=d;t.dataset.doc=d;box.appendChild(t);tiles.push(t)}});
  const r=rng(42);const pageAssign=tiles.map(()=>r()<.68?'T':'E');
  // guarantee leakage cases exist
  const docAssign=tiles.map(t=>'ABCD'.includes(t.dataset.doc)?'T':'E');
  let mode='page';
  function layout(){
    const W=box.clientWidth, trainW=W*.62, gap=6, tw=30, th=40;
    $('#zTrain').style.cssText=`left:0;width:${trainW-16}px`;$('#zEval').style.cssText=`left:${trainW}px;right:0`;
    const assign=mode==='page'?pageAssign:docAssign;
    const perRowT=Math.max(1,Math.floor((trainW-16+gap)/(tw+gap))), perRowE=Math.max(1,Math.floor((W-trainW+gap)/(tw+gap)));
    let ti=0,ei=0;const inT=new Set(),inE=new Set();
    tiles.forEach((t,i)=>{(assign[i]==='T'?inT:inE).add(t.dataset.doc)});
    tiles.forEach((t,i)=>{let x,y;if(assign[i]==='T'){x=(ti%perRowT)*(tw+gap);y=36+Math.floor(ti/perRowT)*(th+gap);ti++}else{x=trainW+(ei%perRowE)*(tw+gap);y=36+Math.floor(ei/perRowE)*(th+gap);ei++}
      t.style.setProperty('--td',`${i*18}ms`);t.style.transform=`translate(${x}px,${y}px)`;t.classList.toggle('bad',inT.has(t.dataset.doc)&&inE.has(t.dataset.doc))});
    const leaks=[...inT].filter(d=>inE.has(d)).length;
    $('#leakText').innerHTML=leaks?`<b style="color:var(--signal)">${leaks} of 6 documents</b> appear on both sides — evaluation pages leak from training.`:`<b>0 of 6 documents</b> are shared — every document lives on exactly one side.`;
  }
  $$('[data-split]').forEach(b=>b.addEventListener('click',()=>{mode=b.dataset.split;$$('[data-split]').forEach(x=>x.setAttribute('aria-pressed',x===b));layout()}));
  layout();addEventListener('resize',layout);
}
function initConv(){
  const W=612,H=792;let bx={x:300,y:210,w:250,h:170};
  const st=$('#convStage');const r=rng(3);
  let bg='';for(let y=60;y<740;y+=12){if(y>200&&y<400)continue;bg+=`<rect class="ln2" x="50" y="${y}" width="${(500*(.75+r()*.25)).toFixed(0)}" height="4" rx="1"/>`}
  for(let y=214;y<390;y+=20){bg+=`<rect class="ln2" x="50" y="${y}" width="${200*(.7+r()*.3)}" height="4" rx="1"/>`}
  st.innerHTML=`<svg viewBox="0 0 ${W} ${H}" id="convSvg"><rect class="pg" width="${W}" height="${H}"/>${bg}
    <g id="convTbl"></g><rect class="conv-box" id="cBox"/><circle class="conv-handle" id="cH" r="9"/>
    <line id="cCx" stroke="var(--ink)" stroke-dasharray="4 4" stroke-width="1"/><line id="cCy" stroke="var(--ink)" stroke-dasharray="4 4" stroke-width="1"/><circle id="cC" r="4" fill="var(--ink)"/>
    <text id="cO" x="6" y="16" style="font:500 13px 'IBM Plex Mono';fill:var(--ink);opacity:.55">(0,0)</text></svg>`;
  const svg=$('#convSvg');
  const pt=e=>{const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())};
  function draw(){
    bx.x=Math.max(0,Math.min(W-bx.w,bx.x));bx.y=Math.max(0,Math.min(H-bx.h,bx.y));
    const b=$('#cBox');b.setAttribute('x',bx.x);b.setAttribute('y',bx.y);b.setAttribute('width',bx.w);b.setAttribute('height',bx.h);
    const h=$('#cH');h.setAttribute('cx',bx.x+bx.w);h.setAttribute('cy',bx.y+bx.h);
    const cx=bx.x+bx.w/2,cy=bx.y+bx.h/2;$('#cC').setAttribute('cx',cx);$('#cC').setAttribute('cy',cy);
    const L=(id,a,b2,c,d)=>{const l=$(id);l.setAttribute('x1',a);l.setAttribute('y1',b2);l.setAttribute('x2',c);l.setAttribute('y2',d)};
    L('#cCx',0,cy,cx,cy);L('#cCy',cx,0,cx,cy);
    let t='';const cols=4;for(let i=0;i<=cols;i++){t+=`<line class="tb" x1="${bx.x+bx.w*i/cols}" y1="${bx.y}" x2="${bx.x+bx.w*i/cols}" y2="${bx.y+bx.h}"/>`}for(let yy=bx.y;yy<=bx.y+bx.h;yy+=Math.max(14,bx.h/6)){t+=`<line class="tb" x1="${bx.x}" y1="${yy}" x2="${bx.x+bx.w}" y2="${yy}"/>`}$('#convTbl').innerHTML=t;
    const f=n=>n.toFixed(4);
    $('#cocoV').textContent=`[${Math.round(bx.x)}, ${Math.round(bx.y)}, ${Math.round(bx.w)}, ${Math.round(bx.h)}]`;
    $('#yoloV').innerHTML=`<em>8</em> ${f(cx/W)} ${f(cy/H)} ${f(bx.w/W)} ${f(bx.h/H)}`;
  }
  let drag=null;
  svg.addEventListener('pointerdown',e=>{const p=pt(e);const onH=e.target.id==='cH';const onB=e.target.id==='cBox';if(!onH&&!onB)return;drag={mode:onH?'r':'m',p0:p,b0:{...bx}};svg.setPointerCapture(e.pointerId);e.preventDefault()});
  svg.addEventListener('pointermove',e=>{if(!drag)return;const p=pt(e);const dx=p.x-drag.p0.x,dy=p.y-drag.p0.y;
    if(drag.mode==='m'){bx.x=drag.b0.x+dx;bx.y=drag.b0.y+dy}else{bx.w=Math.max(40,Math.min(W-bx.x,drag.b0.w+dx));bx.h=Math.max(30,Math.min(H-bx.y,drag.b0.h+dy))}draw()});
  svg.addEventListener('pointerup',()=>drag=null);
  svg.addEventListener('pointercancel',()=>drag=null);
  svg.setAttribute('tabindex', '0');
  svg.setAttribute('aria-label', 'Interactive Table box. Use arrow keys to move, or Shift and arrow keys to resize.');
  svg.addEventListener('keydown', e => {
    const change = {ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];
    if (!change) return;
    e.preventDefault();
    const [dx,dy] = change;
    if (e.shiftKey) {
      bx.w = Math.max(40,Math.min(W-bx.x,bx.w+dx));
      bx.h = Math.max(30,Math.min(H-bx.y,bx.h+dy));
    } else { bx.x += dx; bx.y += dy; }
    draw();
  });
  draw();
}
function initLB(){
  $('#lbStage').innerHTML=`<svg viewBox="0 0 960 960"><defs><pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="var(--paper)"/><line x1="0" y1="0" x2="0" y2="14" stroke="var(--ink)" stroke-opacity=".18" stroke-width="3"/></pattern></defs>
  <rect width="960" height="960" class="lb-pad"/><g id="lbImg"></g><rect width="960" height="960" fill="none" stroke="var(--ink)" stroke-width="3"/>
  <text x="12" y="-14" style="font:500 30px 'IBM Plex Mono';fill:var(--ink)"></text></svg>`;
  const rg=$('#lbRange');const H=2200;
  function upd(){const W=+rg.value;const r=960/Math.max(W,H);const w=Math.round(W*r),h=Math.round(H*r);const px=Math.round((960-w)/2-.1),py=Math.round((960-h)/2-.1);
    let lines='';const rr=rng(9);for(let y=py+40;y<py+h-30;y+=26){lines+=`<rect class="ln" x="${px+w*.08}" y="${y}" width="${w*.84*(.7+rr()*.3)}" height="9" rx="2"/>`}
    $('#lbImg').innerHTML=`<rect class="pg" x="${px}" y="${py}" width="${w}" height="${h}"/>${lines}<rect x="${px+w*.08}" y="${py+h*.3}" width="${w*.5}" height="${h*.18}" fill="var(--blue)" fill-opacity=".18" stroke="var(--blue)" stroke-width="5"/>`;
    $('#lbSrc').textContent=`${W} × ${H} px  ·  aspect ${(W/H).toFixed(2)}`;
    $('#lbOut').innerHTML=`r = <em>${r.toFixed(4)}</em>  ·  ${w}×${h}  ·  pad ${px.toFixed(1)} / ${py.toFixed(1)}`;
  }
  rg.addEventListener('input',upd);upd();
}


const data = window.DocVisionData;
const format = new Intl.NumberFormat('en-US');
const pages = $$('.page');
const rail = $$('.research-rail a');
const routeNames = ['home', 'research', 'studio'];
let active;
let anatomyTimers = [];
let anatomyCycle;

function showRoute() {
  const hash = location.hash.slice(1);
  const target = document.getElementById(hash);
  const route = routeNames.includes(hash) ? hash : target?.closest('.page')?.dataset.page || 'home';
  const changed = route !== active;
  active = route;
  pages.forEach(page => {
    page.classList.toggle('active', page.dataset.page === route);
    page.hidden = page.dataset.page !== route;
  });
  document.body.classList.toggle('is-dark', route === 'studio');
  document.documentElement.classList.toggle('studio-theme', route === 'studio');
  $('meta[name="theme-color"]').content = route === 'studio' ? '#0F1C2E' : '#E5E9ED';
  $$('#mainNav a').forEach(link => {
    if (link.dataset.r === route) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  rail.forEach(link => {
    if (link.hash === location.hash) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
  closeMenu();
  if (changed) {
    const panel = document.querySelector('.page.active');
    if (!reduced && panel.animate) panel.animate([{opacity:.84, transform:'translateY(6px)'},{opacity:1, transform:'none'}], {duration:240,easing:'ease-out'});
    if (route === 'home') renderAnatomy();
    else stopAnatomy();
    if (route === 'research') window.dispatchEvent(new Event('resize'));
    if (route === 'studio') window.DocVisionStudio.init();
  }
  requestAnimationFrame(() => {
    if (target) {
      target.scrollIntoView({behavior:'instant'});
      target.focus({preventScroll:true});
    } else if (changed || routeNames.includes(hash)) {
      window.scrollTo({top:0,behavior:'instant'});
      if (location.hash) $('.page.active h1').focus({preventScroll:true});
    }
    updateResearchRail();
  });
}

function closeMenu() {
  $('#mainNav').classList.remove('open');
  $('#menuBtn').setAttribute('aria-expanded','false');
}
$('#menuBtn').onclick = () => {
  const open = $('#mainNav').classList.toggle('open');
  $('#menuBtn').setAttribute('aria-expanded', String(open));
};
addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#mainNav').classList.contains('open')) {
    closeMenu();
    $('#menuBtn').focus();
  }
});
pages.forEach(page => page.querySelector('h1').tabIndex = -1);
const chapters = $$('.chapter');
let railUpdateQueued = false;
function updateResearchRail() {
  if (active !== 'research' || railUpdateQueued) return;
  railUpdateQueued = true;
  requestAnimationFrame(() => {
    railUpdateQueued = false;
    if (active !== 'research') return;
    const threshold = document.querySelector('header').offsetHeight + 168;
    let section = chapters[0];
    for (const chapter of chapters) {
      if (chapter.getBoundingClientRect().top > threshold) break;
      section = chapter;
    }
    rail.forEach(link => {
      if (link.hash === '#' + section.id) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  });
}
addEventListener('scroll',updateResearchRail,{passive:true});
addEventListener('resize',updateResearchRail);

function stopAnatomy() {
  anatomyTimers.forEach(clearTimeout);
  anatomyTimers = [];
  clearInterval(anatomyCycle);
  $('#heroScan').classList.remove('run');
  $('#pauseAnatomy').hidden = true;
}

function renderAnatomy() {
  stopAnatomy();
  const host = $('#heroDoc');
  const scan = $('#heroScan');
  const regions = SAMPLES.paper.regions;
  const readout = $('#heroCls');
  const count = $('#heroCount');
  $('#replayAnatomy').hidden = reduced;
  readout.textContent = 'Document anatomy';
  count.textContent = '11 layout classes';
  host.innerHTML = pageSVG('paper',{build:!reduced});
  if (reduced) {
    host.insertAdjacentHTML('beforeend',overlaySVG(regions,{conf:false,mode:'static'}));
    return;
  }
  count.textContent = '0 / 11 classes';
  anatomyTimers.push(setTimeout(() => {
    if (active !== 'home') return;
    scan.classList.add('run');
    host.insertAdjacentHTML('beforeend',overlaySVG(regions,{conf:false,mode:'go',span:1100}));
    const seen = new Set();
    for (const region of regions) anatomyTimers.push(setTimeout(() => {
      seen.add(region.c);
      readout.textContent = region.c;
      count.textContent = seen.size+' / 11 classes';
    },500 + region.y/800*1100));
    anatomyTimers.push(setTimeout(() => {
      const overlay = host.querySelector('.ov');
      overlay.classList.replace('go','static');
      let i = 0;
      function highlight() {
        const name = CLASSES[i++ % CLASSES.length];
        overlay.classList.add('dim');
        overlay.querySelectorAll('.bx').forEach(box => box.classList.toggle('hl',box.dataset.c === name));
        readout.textContent = name;
      }
      highlight();
      anatomyCycle = setInterval(highlight,1700);
      $('#pauseAnatomy').hidden = false;
    },2200));
  },900));
}
$('#replayAnatomy').onclick = renderAnatomy;
$('#pauseAnatomy').onclick = () => {
  stopAnatomy();
  $('#heroDoc .ov')?.classList.remove('dim');
  $('#heroDoc .ov .hl')?.classList.remove('hl');
  $('#heroCls').textContent = 'Document anatomy';
  $('#replayAnatomy').focus();
};
motionPreference.addEventListener('change', event => {
  reduced = event.matches;
  if (active === 'home') renderAnatomy();
});

const homeClasses = $('#homeClasses');
let homePrediction;
let homeClass = '';
function showHomeBoxes() {
  const host = $('#homeBoxes');
  if (!homePrediction) return;
  const {width, height, predictions} = homePrediction;
  const regions = predictions.filter(p => !homeClass || p.label === homeClass).map(p => {
    const [x1,y1,x2,y2] = p.xyxy;
    return {c:p.label,p:p.confidence,x:x1/width*600,y:y1/height*800,w:(x2-x1)/width*600,h:(y2-y1)/height*800};
  });
  host.innerHTML = overlaySVG(regions,{mode:'static'});
  host.firstElementChild.setAttribute('preserveAspectRatio','none');
  $('#classDefinition').textContent = homeClass ? DEFS[homeClass] + (regions.length ? '' : ' This example has no detections of this class.') : 'Select a class to highlight its detections in this example.';
}
for (const name of CLASSES) {
  const button = document.createElement('button');
  button.type = 'button'; button.textContent = name;
  button.setAttribute('aria-pressed','false');
  button.onclick = () => {
    homeClass = homeClass === name ? '' : name;
    for (const item of homeClasses.children) item.setAttribute('aria-pressed',String(item.textContent === homeClass));
    if ($('#homeBoxes').hidden) $('#homeOverlay').click();
    showHomeBoxes();
  };
  homeClasses.append(button);
}
$('#homeOverlay').onclick = event => {
  const host = $('#homeBoxes');
  host.hidden = !host.hidden;
  event.currentTarget.textContent = host.hidden ? 'Show detections' : 'Show original';
  event.currentTarget.setAttribute('aria-pressed',String(!host.hidden));
};
fetch('assets/predictions/financial_report.json').then(r => {
  if (!r.ok) throw Error('Prediction unavailable');
  return r.json();
}).then(result => {homePrediction = result;showHomeBoxes();}).catch(() => {
  $('#classDefinition').textContent = 'The saved prediction is unavailable. The original document is shown.';
  $('#homeOverlay').disabled = true;
});

function renderBars(host, entries, maximum, renderValue) {
  host.replaceChildren();
  for (const [name, value] of entries) {
    const row = document.createElement('div');
    row.className = 'data-bar';
    if (name === 'Title' && host.id === 'classBars') row.classList.add('title-bar');
    if (name === 'Footnote' && host.id === 'classBars') row.classList.add('footnote-bar');
    const label = document.createElement('span');
    label.textContent = name;
    if (row.classList.contains('footnote-bar')) {
      const support = document.createElement('small'); support.textContent = data.metrics.Footnote.support + ' annotations'; label.append(support);
    }
    const track = document.createElement('span');
    track.className = 'bar-track'; track.setAttribute('aria-hidden','true');
    const fill = document.createElement('i'); fill.style.width = (100*value/maximum) + '%'; track.append(fill);
    if (host.id === 'classBars') {
      const marker = document.createElement('b'); marker.className='reference-marker';marker.style.left=(data.evaluation.test*100)+'%';track.append(marker);
    }
    const number = document.createElement('strong'); number.textContent = renderValue(value);
    row.append(label,track,number);host.append(row);
  }
}
const distribution = $('#classDistribution');
distribution.innerHTML = '<label for="splitCounts">Data split</label> <select id="splitCounts"><option value="train">Training</option><option value="validation">Validation-300</option><option value="test">Test-300</option></select><div id="distributionBars"></div>';
function renderDistribution() {
  const annotations = data.counts.splits[$('#splitCounts').value].annotations;
  renderBars($('#distributionBars'),CLASSES.map((name,i) => [name,annotations[i]]),Math.max(...annotations), value => format.format(value));
}
$('#splitCounts').onchange = renderDistribution;
renderDistribution();
renderBars($('#classBars'),CLASSES.map(name => [name,data.metrics[name].AP50]).sort((a,b) => b[1]-a[1]),1, value => (100*value).toFixed(2)+'%');

function renderExperimentChart(host) {
  const runs = data.experiments;
  const x = i => 96 + i*155;
  const y = value => 181 - (value - .65)*620;
  const ticks = [65,70,75,80,85,90];
  const lines = ticks.map(tick => `<line class="curve-grid" x1="78" x2="738" y1="${y(tick/100)}" y2="${y(tick/100)}"/><text x="66" y="${y(tick/100)+5}" text-anchor="end">${tick}%</text>`).join('');
  const points = runs.map((run,i) => x(i)+','+y(run.map50)).join(' ');
  const labels = runs.map((run,i) => `<g class="${i===runs.length-1?'experiment-selected':''}"><circle cx="${x(i)}" cy="${y(run.map50)}" r="6"/><text class="experiment-value" x="${x(i)}" y="${y(run.map50)-14}" text-anchor="middle">${(run.map50*100).toFixed(2)}%</text><text x="${x(i)}" y="211" text-anchor="middle">${run.name}</text></g>`).join('');
  host.innerHTML = `<p class="chart-title">Validation mAP50 · Validation-300</p><svg viewBox="0 0 760 226" role="img" aria-label="Validation mAP50: ${runs.map(run=>run.name+' '+(100*run.map50).toFixed(2)+'%').join(', ')}. Axis ranges from 65 to 90 percent.">${lines}<polyline class="curve-series series-0" points="${points}"/>${labels}</svg>`;
}
renderExperimentChart($('#homeExperimentChart'));
renderExperimentChart($('#researchExperimentChart'));
$('#mapGap').textContent = ((data.evaluation.test-data.evaluation.validation)*100).toFixed(2);

function renderCurve() {
  const metric = $('#curveMetric').value;
  const isAP = metric === 'map';
  const keys = isAP ? ['metrics/mAP50(B)','metrics/mAP50-95(B)'] : ['train/'+metric+'_loss','val/'+metric+'_loss'];
  const labels = isAP ? ['mAP50','mAP50–95'] : ['Training loss','Validation loss'];
  const rows = data.history;
  const high = isAP ? 1 : Math.ceil(Math.max(...rows.flatMap(r=>keys.map(k=>r[k]))) * 2) / 2;
  const x = i => 68 + 698*i/49;
  const y = value => 258 - 228*value/high;
  let svg = '<svg viewBox="0 0 800 300" role="img" aria-label="'+$('#curveMetric').selectedOptions[0].textContent+' across 50 epochs">';
  for (let i=0;i<=4;i++) {
    const v=high*i/4;
    svg += '<line class="curve-grid" x1="68" x2="766" y1="'+y(v)+'" y2="'+y(v)+'"/><text x="58" y="'+(y(v)+5)+'" text-anchor="end">'+(isAP ? Math.round(v*100)+'%' : v.toFixed(2))+'</text>';
  }
  for (const i of [0,9,19,29,39,49]) svg += '<text x="'+x(i)+'" y="282" text-anchor="middle">'+(i+1)+'</text>';
  keys.forEach((key,i) => { svg += '<polyline class="curve-series series-'+i+'" points="'+rows.map((r,j)=>x(j)+','+y(r[key])).join(' ')+'"/>'; });
  svg += '<line id="epochMarker" class="epoch-marker" x1="'+x(49)+'" x2="'+x(49)+'" y1="30" y2="258"/></svg>';
  $('#trainingCurve').innerHTML = svg+'<div class="curve-legend"><span>'+labels[0]+'</span><span>'+labels[1]+'</span></div><label for="epochSlider">Inspect epoch</label> <input type="range" id="epochSlider" min="1" max="50" value="50"><output id="epochReadout"></output>';
  const slider=$('#epochSlider');
  const update=()=>{
    const i=Number(slider.value)-1;
    const pos=x(i);
    $('#epochMarker').setAttribute('x1',pos); $('#epochMarker').setAttribute('x2',pos);
    $('#epochReadout').textContent='Epoch '+(i+1)+' · '+keys.map((k,j) => labels[j]+' '+(isAP ? (100*rows[i][k]).toFixed(2)+'%' : rows[i][k].toFixed(4))).join(' · ');
  };
  slider.oninput=update;update();
}
$('#curveMetric').onchange=renderCurve;renderCurve();

const caseSelect = $('#caseSelect');
for (const [i,item] of data.cases.entries()) caseSelect.add(new Option((i+1)+'. '+item.description,i));
function showCase() {
  const item=data.cases[Number(caseSelect.value)];
  const pair=document.createElement('div');pair.className='case-pair';
  for (const [key,title] of [['truth','Ground truth'],['prediction','Saved predictions']]) {
    const figure=document.createElement('figure');
    const caption=document.createElement('figcaption');caption.textContent=title;
    const image=new Image(item.cropWidth,item.cropHeight);
    image.src='assets/cases/'+item[key];
    image.alt=title+' crop for '+item.description.toLowerCase();
    figure.append(caption,image);pair.append(figure);
  }
  const info=document.createElement('div');info.className='case-caption';
  const caption=document.createElement('p');caption.textContent=item.explanation;
  const link=document.createElement('a');link.textContent='Open the complete saved figure';
  link.href='assets/cases/'+item.image;link.target='_blank';link.rel='noopener';
  info.append(caption,link);
  $('#caseFigure').replaceChildren(pair,info);
}
caseSelect.onchange=showCase;showCase();

initLeak(); initConv(); initLB();
addEventListener('hashchange',showRoute);
showRoute();
})();
