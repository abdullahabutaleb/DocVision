window.DocVisionStudio = (() => {
  const $ = selector => document.querySelector(selector);
  const classes = window.DocVisionData.classes;
  const demos = window.DocVisionData.demos;
  const checkpoint = '7dcd29b2685797bc2f4eac962d481f5ba4a41f13a118ea77aceff32de8758664';
  let initialized = false;
  let file, url, demo, controller, result, generation = 0;
  let zoom = 1, offsetX = 0, offsetY = 0, pointer;
  let selected = -1;
  const boxColor = '#087ca9';
  let labelObserver;
  const percent = confidence => new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1}).format(confidence);

  function status(message, state = '') {
    const node = $('#status');
    node.hidden = !message;
    node.dataset.state = state;
    $('#statusTxt').textContent = message;
  }

  function transform() {
    for (const node of [$('#baseL'),$('#detL')]) {
      node.style.transform = `translate(${offsetX}px,${offsetY}px) scale(${zoom})`;
    }
    $('#zl').textContent = Math.round(zoom*100)+'%';
  }

  function reset(nextDemo) {
    generation++;
    labelObserver?.disconnect();
    controller?.abort();
    controller = null;
    if (url) URL.revokeObjectURL(url);
    file = url = result = null;
    demo = nextDemo;
    zoom = 1; offsetX = offsetY = 0;
    for (const selector of ['#baseL','#detL']) $(selector).replaceChildren();
    $('#res').innerHTML = '<h2>Inspector</h2><p>Analyze a document to inspect its detections.</p>';
    $('#fileName').textContent = 'No document selected';
    $('#emptySt').hidden = false; $('#cv').hidden = true; $('#cv').classList.add('preview');
    $('#detPanel figcaption').textContent='Detected';
    for (const selector of ['#detPanel','#actions','#zoomCtl','#showCached','#filterDock']) $(selector).hidden = true;
    $('#file').value = '';
    $('#analyzeBtn').disabled = false; $('#showCached').disabled = false;
    for (const item of $('#samples').children) item.setAttribute('aria-pressed',String(item.dataset.demo === demo?.id));
    status('');
    return generation;
  }

  async function openImage(input, token, title) {
    if (!['image/jpeg','image/png'].includes(input.type)) throw Error('Choose a JPEG or PNG image.');
    if (input.size > 8*1024*1024) throw Error('Image exceeds 8 MiB. Choose a smaller image.');
    if (token !== generation) return;
    url=URL.createObjectURL(input);
    const image=new Image();
    image.src=url; image.draggable=false;
    try { await image.decode(); } catch { throw Error('The image could not be opened. Choose another file.'); }
    if (token !== generation) return;
    if (image.naturalWidth*image.naturalHeight > 16000000) throw Error('Image exceeds 16 megapixels.');
    image.width=image.naturalWidth;image.height=image.naturalHeight;image.alt='Original document';
    file=input;
    $('#fileName').textContent=title;
    $('#baseL').append(image);
    $('#cv').style.setProperty('--doc-ratio',image.width/image.height);
    for (const node of [$('#baseL'),$('#detL')]) node.style.aspectRatio=image.width+'/'+image.height;
    $('#emptySt').hidden=true; $('#cv').hidden=false; $('#actions').hidden=false; $('#zoomCtl').hidden=false;
    $('#analyzeBtn').textContent='Analyze layout';
    $('#showCached').hidden=!demo;
    transform();
    status('');
  }

  async function selectDemo(item) {
    const token=reset(item);
    status('Opening '+item.title+'…','loading');
    try {
      const response=await fetch('assets/demos/'+item.png);
      if (!response.ok) throw Error('Could not open the demo document.');
      await openImage(await response.blob(),token,item.title);
    } catch (error) { if (token===generation) status(error.message,'error'); }
  }

  async function selectFile(input) {
    if (!input) return;
    const token=reset(null);
    try { await openImage(input,token,input.name); }
    catch (error) { if (token===generation) status(error.message,'error'); }
  }

  function validate(data, cached) {
    const original=$('#baseL img');
    if (data.model!=='E05' || data.sha256!==checkpoint || !Array.isArray(data.predictions)) throw Error('The response does not match the frozen E05 model.');
    if (data.width!==original.naturalWidth || data.height!==original.naturalHeight) throw Error('Image orientation differs between preview and model. Export it upright and try again.');
    if (cached && (data.demo_id!==demo?.id || data.image_sha256!==demo?.sha256_png)) throw Error('The saved prediction belongs to another document.');
    for (const p of data.predictions) {
      if (classes[p.class_id]!==p.label || p.xyxy?.length!==4 ||
          ![...p.xyxy,p.confidence].every(Number.isFinite)) throw Error('Unexpected detection data.');
    }
  }

  function inspect(index) {
    selected=index;
    const p=result.predictions[index];
    document.querySelectorAll('.overlay-box, .detection-item').forEach(node => {
      const current=Number(node.dataset.index)===index;
      node.classList.toggle('inspected',current);
      (node.querySelector('button') || node).setAttribute('aria-pressed',String(current));
    });
    const summary=$('#inspection');
    summary.style.setProperty('--class-ink',p ? boxColor : 'transparent');
    summary.textContent=p ? `${p.label} · ${percent(p.confidence)} confidence · [${p.xyxy.map(value=>Math.round(value)).join(', ')}] px` : 'Select a box or detection to inspect it.';
  }

  function applyFilter() {
    const choice=$('#classFilter').value;
    for (const node of document.querySelectorAll('.overlay-box, .detection-item')) {
      node.hidden=choice!=='' && result.predictions[Number(node.dataset.index)].label!==choice;
    }
    $('#detL .image-container')?.placeLabels?.();
    if (selected>=0 && choice!=='' && result.predictions[selected].label!==choice) inspect(-1);
    const count=result.predictions.filter(p=>!choice || p.label===choice).length;
    $('#visibleCount').textContent=count+' of '+result.predictions.length+' detections shown';
  }

  function draw(data,cached) {
    validate(data,cached); result=data; selected=-1;
    const layer=$('#detL'); layer.replaceChildren();
    const img=new Image(data.width,data.height); img.src=url; img.alt='Document with detected regions'; img.draggable=false;
    const wrapper=document.createElement('div');wrapper.className='image-container';wrapper.append(img);
    const list=document.createElement('ol'); list.className='detection-list';
    data.predictions.forEach((p,index) => {
      const [x1,y1,x2,y2]=p.xyxy;
      const label=p.label+' '+percent(p.confidence);
      const b=document.createElement('button'); b.type='button'; b.className='overlay-box'; b.dataset.index=index;
      b.setAttribute('aria-label','Inspect '+label);
      b.setAttribute('aria-pressed','false');
      b.style.left=(100*x1/data.width)+'%'; b.style.top=(100*y1/data.height)+'%';
      b.style.width=(100*(x2-x1)/data.width)+'%'; b.style.height=(100*(y2-y1)/data.height)+'%';
      const tag=document.createElement('span'); tag.textContent=label;
      b.append(tag); b.onclick=()=>inspect(index);
      wrapper.append(b);
      const item=document.createElement('li');item.dataset.index=index;item.className='detection-item';
      const row=document.createElement('button');row.type='button';row.textContent=label;row.dataset.index=index;row.style.setProperty('--class-ink',boxColor);row.setAttribute('aria-pressed','false');
      row.onclick=()=>inspect(index);item.append(row);list.append(item);
    });
    layer.append(wrapper);
    labelObserver?.disconnect();
    function placeLabels() {
      const occupied=[];
      for (const box of wrapper.querySelectorAll('.overlay-box')) {
        if (box.hidden) continue;
        const tag=box.querySelector('span'), w=tag.offsetWidth, h=tag.offsetHeight;
        const x=box.offsetLeft, y=box.offsetTop;
        const clamp=(v,max)=>Math.max(0,Math.min(v,max));
        const candidates=[[x,y-h],[x+box.offsetWidth-w,y-h],[x,y],[x+box.offsetWidth-w,y]];
        for (const dy of [-2,-3,-4,1,2,3]) {
          for (const dx of [0,-w,w]) candidates.push([x+dx,y+dy*h]);
        }
        const positions=candidates.map(([a,b])=>[clamp(a,wrapper.clientWidth-w),clamp(b,wrapper.clientHeight-h)]);
        const overlap=([a,b])=>occupied.reduce((sum,[c,d,cw,dh])=>
          sum+Math.max(0,Math.min(a+w,c+cw)-Math.max(a,c))*Math.max(0,Math.min(b+h,d+dh)-Math.max(b,d)),0);
        const distance=([a,b])=>Math.abs(a-x)+Math.abs(b-(y-h));
        const [a,b]=positions.reduce((best,next)=>{
          const nextOverlap=overlap(next), bestOverlap=overlap(best);
          return nextOverlap<bestOverlap || (nextOverlap===bestOverlap && distance(next)<distance(best)) ? next : best;
        });
        tag.style.left=(a-x-box.clientLeft)+'px';
        tag.style.top=(b-y-box.clientTop)+'px';
        occupied.push([a,b,w,h]);
      }
    }
    labelObserver=new ResizeObserver(placeLabels);
    labelObserver.observe(wrapper);
    wrapper.placeLabels=placeLabels;
    placeLabels();
    $('#res').innerHTML='<div class="detect-head"><h2>Inspector</h2></div><p id="inspection" aria-live="polite"></p><details id="detectionDetails" open><summary>View detections and confidence scores</summary></details>';
    $('#classFilter').value='';
    $('#filterDock').hidden=false;
    if (list.children.length) $('#detectionDetails').append(list);
    else {
      $('#detectionDetails').hidden=true;
      status('No layout regions were detected.','result');
    }
    $('#detPanel').querySelector('figcaption').textContent=cached?'Detected · Precomputed E05 prediction':'Detected · Live E05 inference';
    $('#detPanel').hidden=false; $('#cv').classList.remove('preview');
    inspect(-1); applyFilter();
    if (data.predictions.length) status(cached?'Precomputed E05 prediction':'Live E05 inference complete','result');
  }

  async function showCached(offline=false) {
    if (!file || !demo || controller) return;
    const token=generation;
    try {
      const response=await fetch('assets/predictions/'+demo.id+'.json');
      if (!response.ok) throw Error('No saved prediction is available for this demo.');
      const data=await response.json();
      if (token!==generation) return;
      draw(data,true);
      if (offline) status('E05 service unavailable. Showing a precomputed E05 prediction.','offline');
    } catch (error) { if (token===generation) status(error.message,'error'); }
  }

  function retryDelay(ms, signal) {
    return new Promise((resolve,reject) => {
      const abort=()=>{clearTimeout(timer);reject(signal.reason);};
      const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve();},ms);
      signal.addEventListener('abort',abort,{once:true});
      if (signal.aborted) abort();
    });
  }

  async function fetchWithStartupRetry(url, options, message) {
    const delays=[1000,2000,4000,8000,12000,15000,15000];
    for (let attempt=0; ; attempt++) {
      let response;
      try {
        response=await fetch(url,options);
        if (![502,503,504].includes(response.status) || attempt===delays.length) return response;
        response.body?.cancel().catch(()=>{});
      } catch (error) {
        if (options.signal.aborted || error.name!=='TypeError' || attempt===delays.length) throw error;
      }
      status(message+' (retry '+(attempt+1)+' of '+delays.length+')','loading');
      await retryDelay(delays[attempt],options.signal);
    }
  }

  async function analyze() {
    if (!file || controller) return;
    const token=++generation;
    const request=controller=new AbortController();
    const timer=setTimeout(()=>request.abort(),90000);
    $('#analyzeBtn').disabled=true; $('#showCached').disabled=true;
    status('Analyzing document…','loading');
    let fallback=false;
    let responseReceived=false;
    let unavailable=false;
    try {
      if (window.DOCVISION_OFFLINE) { unavailable=true; throw Error('Offline presentation mode.'); }
      status('Starting or connecting to the E05 model…','loading');
      const health=await fetchWithStartupRetry(window.DOCVISION_API_URL+'/health',
        {signal:request.signal},'Starting the E05 model…');
      if (!health.ok) { unavailable=true; throw Error('E05 service is unavailable.'); }
      const ready=await health.json();
      if (ready.sha256!==checkpoint || JSON.stringify(ready.classes)!==JSON.stringify(classes)) throw Error('The service does not match the frozen E05 model.');
      status('Processing document…','loading');
      const response=await fetchWithStartupRetry(window.DOCVISION_API_URL+'/predict',
        {method:'POST',headers:{'Content-Type':file.type},body:file,signal:request.signal},'Reconnecting to E05…');
      responseReceived=true;
      if (token!==generation) return;
      if (!response.ok) {
        unavailable=[502,503,504].includes(response.status);
        const error=await response.json().catch(()=>({}));
        throw Error(error.detail || 'The model service returned '+response.status+'.');
      }
      const data=await response.json();
      if (token===generation) draw(data,false);
    } catch (error) {
      if (token!==generation) return;
      const unreachable=unavailable || (!responseReceived && error.name==='TypeError') || error.name==='AbortError';
      if (unreachable && demo) fallback=true;
      else status(unreachable ? 'E05 service is unavailable or timed out. Your original remains visible. Try again when the service is ready.' : error.message,unreachable?'offline':'error');
    } finally {
      clearTimeout(timer);
      if (token===generation) {
        controller=null;
        $('#analyzeBtn').disabled=false; $('#showCached').disabled=false;
      }
    }
    if (fallback && token===generation) await showCached(true);
  }

  function init() {
    if (initialized) return;
    initialized=true;
    for (const [button, panel] of [['#toggleLibrary','#documentLibrary'],['#toggleInspector','#res']]) {
      $(button).onclick=()=>{
        const open=$(panel).hidden;
        $(panel).hidden=!open;
        $(button).setAttribute('aria-expanded',String(open));
        $(button).classList.toggle('panel-open',open);
      };
    }
    for (const name of classes) $('#classFilter').add(new Option(name,name));
    $('#classFilter').onchange=applyFilter;
    for (const item of demos) {
      const button=document.createElement('button');button.type='button';button.className='sample';button.dataset.demo=item.id;
      button.setAttribute('aria-pressed','false');
      const thumb=new Image(item.width,item.height);thumb.src='assets/demos/'+item.png;thumb.alt='';
      const title=document.createElement('b');title.textContent=item.title;
      button.append(thumb,title);button.onclick=()=>selectDemo(item);$('#samples').append(button);
    }
    $('#file').onchange=event=>selectFile(event.target.files[0]);
    const drop=$('#drop');
    drop.ondragover=event=>event.preventDefault();
    drop.ondrop=event=>{event.preventDefault();selectFile(event.dataTransfer.files[0]);};
    drop.onkeydown=event=>{if (event.key==='Enter'||event.key===' ') {event.preventDefault();$('#file').click();}};
    $('#analyzeBtn').onclick=analyze;
    $('#showCached').onclick=()=>showCached();
    document.querySelectorAll('#zoomCtl button').forEach(button=>button.onclick=()=>{
      zoom=button.dataset.z==='0'?1:Math.max(1,Math.min(5,zoom*(button.dataset.z==='+'?1.3:1/1.3)));
      if (zoom===1) offsetX=offsetY=0;
      transform();
    });
    const cv=$('#cv');
    cv.tabIndex=0;cv.setAttribute('aria-label','Document comparison. At higher zoom use arrow keys or drag to pan.');
    cv.onkeydown=event=>{
      if (zoom<=1 || !['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      offsetX+=event.key==='ArrowLeft'?-30:event.key==='ArrowRight'?30:0;
      offsetY+=event.key==='ArrowUp'?-30:event.key==='ArrowDown'?30:0;
      transform();
    };
    cv.onpointerdown=event=>{
      if (zoom<=1 || event.target.closest('button') || event.button!==0) return;
      pointer={id:event.pointerId,x:event.clientX,y:event.clientY,ox:offsetX,oy:offsetY};
      cv.setPointerCapture(event.pointerId);
      event.preventDefault();
    };
    function updatePan(event) {
      if (pointer?.id !== event.pointerId) return;
      offsetX=pointer.ox+event.clientX-pointer.x;
      offsetY=pointer.oy+event.clientY-pointer.y;
      transform();
    }
    cv.onpointermove=updatePan;
    cv.onpointerup=event=>{
      updatePan(event);
      if (pointer?.id === event.pointerId) pointer=null;
    };
    cv.onpointercancel=cv.onlostpointercapture=event=>{
      if (pointer?.id === event.pointerId) pointer=null;
    };
    reset(null);
    selectDemo(demos[0]);
  }
  return {init};
})();
