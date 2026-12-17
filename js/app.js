'use strict';
(() => {
  const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>[...root.querySelectorAll(s)];
  const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#i-'+name+'"/></svg>';
  const clamp=(n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
  const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const byId=id=>journeys.find(j=>j.id===id);
  const reduced=window.matchMedia('(prefers-reduced-motion:reduce)');
  const move=(el,frames,duration=480)=>{if(el&&el.animate&&!reduced.matches)return el.animate(frames,{duration,easing:'cubic-bezier(.22,.8,.2,1)'})};
  const rise=el=>move(el,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'translateY(0)'}]);
  const facts=j=>[['calendar',j.days.length+' days'],['route',j.km+' km'],['level',j.pace]].map(([i,v])=>'<span>'+icon(i)+v+'</span>').join('');
  const get=(key,backup)=>{
    try{
      const stored=localStorage.getItem('hike-planner.'+key);
      return JSON.parse(stored===null?localStorage.getItem('offtrail.'+key):stored)??backup;
    }catch{return backup}
  };
  const store=(key,data)=>{try{localStorage.setItem('hike-planner.'+key,JSON.stringify(data));localStorage.removeItem('offtrail.'+key);return true}catch{return false}};
  const saved=new Set([get('saved',[])].flat().filter(byId));
  let toastTimer;
  function notify(msg){
    const toast=$('#toast');toast.textContent=msg;toast.classList.add('show');
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),2800);
  }

  // Reveals run once per element and never gate access to the content.
  const reveals='IntersectionObserver' in window?new IntersectionObserver(items=>{
    for(const entry of items)if(entry.isIntersecting){entry.target.classList.add('revealed');reveals.unobserve(entry.target)}
  },{rootMargin:'0px 0px -4%'}):null;
  function watch(el,n=0){
    if(!reveals||reduced.matches)return;
    el.dataset.reveal='';el.style.setProperty('--wait',(innerWidth>760?n*85:0)+'ms');reveals.observe(el);
  }
  $$('.reveal').forEach(el=>watch(el));
  const gallery=$('#gallery');
  let type='All',pace='All',length='All';
  const saveButton=(j,extra='card-save')=>'<button class="round '+extra+'" data-save="'+j.id+'" aria-label="Save '+j.name+'" aria-pressed="'+saved.has(j.id)+'">'+icon('bookmark')+'</button>';
  function updateSaved(){
    $('#save-count').textContent=saved.size;$('#save-count').hidden=!saved.size;
    $$('[data-save]').forEach(b=>{
      const j=byId(b.dataset.save),isSaved=saved.has(j.id);
      b.setAttribute('aria-pressed',isSaved);b.title=(isSaved?'Remove ':'Save ')+j.name+(isSaved?' from saved journeys':'');
      b.setAttribute('aria-label',b.title);
    });
  }
  function renderGallery(){
    const matches=journeys.filter(j=>(type==='All'||j.type===type)&&(pace==='All'||j.pace===pace)&&(length==='All'||(length==='Short'?j.days.length<=4:j.days.length>=5)));
    gallery.innerHTML=matches.map(j=>`<article class="journey">
      <button class="card-open" data-journey="${j.id}" aria-label="Explore ${j.name}, ${j.title}">
        <div class="card-photo">
          <img src="images/${j.id}.webp" loading="lazy" alt="">
          <div class="card-copy"><span class="category">${icon('pin')}${j.area}</span><h3>${j.name}</h3></div>
        </div>
        <div class="facts">${facts(j)}</div>
      </button>${saveButton(j)}
    </article>`).join('')||'<div class="no-results"><h3>No routes match these filters.</h3><p>Try a different length or walking pace.</p><button class="btn dark" data-action="clear">Reset filters</button></div>';
    $('#matches').textContent=matches.length+' journeys shown';
    $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.filter===type));
    const n=Number(length!=='All')+Number(pace!=='All');
    $('#filter-count').textContent=n;$('#filter-count').hidden=!n;
    $$('.journey').forEach((el,i)=>{
      watch(el,i%3);
      const photo=$('.card-photo',el);
      el.addEventListener('pointermove',e=>{
        if(reduced.matches||e.pointerType!=='mouse')return;
        const r=el.getBoundingClientRect();
        photo.style.setProperty('--rx',((.5-(e.clientY-r.top)/r.height)*8)+'deg');
        photo.style.setProperty('--ry',(((e.clientX-r.left)/r.width-.5)*10)+'deg');
      });
      el.addEventListener('pointerleave',()=>{photo.style.removeProperty('--rx');photo.style.removeProperty('--ry')});
    });
    updateSaved();
  }
  renderGallery();
  $('#articles').innerHTML=notes.map((n,i)=>`<article><button class="note-card" data-note="${i}">
    <span class="note-image"><img src="images/${n.image}.webp" alt="${n.alt}" loading="lazy"></span>
    <span class="category"><span>${n.category}</span><span>1 min read</span></span>
    <h3>${n.title}</h3><p>${n.teaser}</p><span class="text-link">Read story</span></button></article>`).join('');
  $$('.articles article').forEach((a,i)=>watch(a,i));
  const stack=$('.photo-stack');
  $$('figure',stack).forEach(photo=>{
    const tag=document.createElement('figcaption');tag.textContent=photo.dataset.caption;photo.append(tag);
  });
  let turning=false;
  async function flipPhoto(){
    if(turning)return;
    turning=true;
    const top=$$('figure',stack).at(-1);
    const still=reduced.matches||document.documentElement.classList.contains('motion-still');
    try{
      if(!still){
        const tilt=move(top,[
          {transform:getComputedStyle(top).transform,opacity:1},
          {transform:'perspective(1000px) translate(15%,-8%) rotateY(-16deg) rotateZ(6deg)',opacity:1,offset:.5},
          {transform:'perspective(1000px) translate(54%,-6%) rotateY(72deg) rotateZ(13deg)',opacity:0}
        ],570);
        if(tilt)await tilt.finished;
      }
      const previous=$$('figure',stack).map(el=>[el,getComputedStyle(el).transform]);
      stack.prepend(top);
      if(!still)for(const [el,from] of previous){
        const to=getComputedStyle(el).transform;
        move(el,[{transform:el===top?'rotate(-7deg) scale(.92)':from,opacity:el===top?0:1},{transform:to,opacity:1}],420);
      }
    }finally{turning=false}
  }

  // Featured locations and their terrain chapters
  const hero=$('#home'), fly=$('#flyover'), stage=$('.fly-stage'), header=$('#header');
  const plates=$$('.scene'),steps=$('#stage-switch'),visual=$('#fly-visual');
  let featured=0, day=-1, manualProgress=0, terrain, lastY=0, locked=false,frame=0,oldProgress=-1;
  function switchScene(n){
    n=(n+3)%3;
    if(featured===n)return;
    haltTour();
    const dir=(n-featured+3)%3===1?1:-1;
    if(!reduced.matches&&!document.documentElement.classList.contains('motion-still')){
      move(plates[n],[{clipPath:'inset(0 '+(dir===1?'100% 0 0':'0 0 100%')+')',opacity:1},{clipPath:'inset(0 0% 0 0%)',opacity:1}],980);
      move($('.plate',plates[n]),[{scale:1.17,rotate:dir*1.4+'deg'},{scale:1,rotate:'0deg'}],1450);
    }
    featured=n;
    const j=journeys[n];
    plates.forEach((p,i)=>{p.classList.toggle('current',i===n);p.setAttribute('aria-hidden',i!==n)});
    $$('[data-slide]').forEach((b,i)=>b.setAttribute('aria-pressed',i===n));
    $('#active-title').textContent=j.name+' — '+j.title;
    $('#route-name').textContent=j.title;$('#hero-facts').innerHTML=facts(j);
    rise($('.feature-copy'));$('#slide-num').textContent='0'+(n+1);
    $('.meter').style.setProperty('--percentage',((n+1)*100/3)+'%');
    buildStages();tuneSound();request();
  }
  let touchX,touchY;
  hero.addEventListener('touchstart',e=>{touchX=e.touches[0].clientX;touchY=e.touches[0].clientY},{passive:true});
  hero.addEventListener('touchend',e=>{
    const dx=e.changedTouches[0].clientX-touchX,dy=e.changedTouches[0].clientY-touchY;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.6)switchScene(featured+(dx<0?1:-1));
  },{passive:true});
  function buildStages(){
    day=-1;oldProgress=-1;manualProgress=0;
    const j=journeys[featured];
    $('#trail-where').textContent=j.name;
    steps.innerHTML=j.days.map(([s],i)=>`<button data-stage="${i}"><span class="stage-day">Day ${i+1}</span><span>${s}</span></button>`).join('');
    syncTrail(0);
  }
  function syncTrail(p){
    const list=journeys[featured].days;
    const i=Math.round(p*(list.length-1));
    if(i!==day){
      day=i;
      $('#trail-day').textContent='Day '+(i+1)+' / '+list[i][1]+' km';
      $('#fly-title').textContent=list[i][0];$('#trail-desc').textContent=list[i][2];
      rise($('#fly-title'));rise($('#trail-desc'));
      [...steps.children].forEach((b,k)=>b.setAttribute('aria-current',i===k?'step':'false'));
    }
    if(Math.abs(p-oldProgress)>.0002||p===0||p===1){
      [...steps.children].forEach((b,k)=>b.style.setProperty('--track',100*clamp((list.length-1)*p-k+1)+'%'));
      terrain?.set(list,featured,p,i);oldProgress=p;
    }
  }
  buildStages();
  const scrollRange=()=>Math.max(0,fly.offsetHeight-stage.offsetHeight);
  // A guided flight shares the scroll timeline. The visitor can interrupt it
  // with any scroll gesture, a stage selection or the on-screen pause button.
  const playButton=$('#fly-play'),lamp=$('#lighting');
  let night=false,tourRAF=0,tourTimer=0,touring=false,tourPosition=0;
  function mountTerrain(){
    if(terrain){
      terrain.destroy();
      const old=$('#terrain');
      old.replaceWith(old.cloneNode(false));
    }
    terrain=createTerrain(visual,$('#terrain'),$('#trail-line'),$('#terrain-flag'),featured);
    terrain.lighting(night);terrain.cinema(touring);
    oldProgress=-1;
  }
  visual.addEventListener('terrainrestore',()=>{mountTerrain();request()});
  lamp.onclick=()=>{
    night=!night;
    stage.classList.toggle('night',night);
    lamp.setAttribute('aria-pressed',night);
    lamp.title=night?'Switch to daylight':'Switch to twilight';
    lamp.setAttribute('aria-label',lamp.title);
    lamp.innerHTML=icon(night?'day':'night');
    terrain?.lighting(night);
  };
  function haltTour(){
    clearTimeout(tourTimer);
    if(!touring)return;
    touring=false;cancelAnimationFrame(tourRAF);
    terrain?.cinema(false);stage.classList.remove('playing');
    playButton.innerHTML=icon('play')+'<span>'+(tourPosition>.997?'Replay tour':'Play tour')+'</span>';
  }
  function playTour(restart=false){
    if(touring&&!restart){haltTour();return}
    haltTour();
    const range=scrollRange(),offset=fly.getBoundingClientRect().top+scrollY;
    const from=restart||oldProgress>.995||oldProgress<0?0:oldProgress;
    touring=true;tourPosition=from;
    stage.classList.add('playing');
    playButton.innerHTML=icon('pause')+'<span>Pause</span>';
    terrain?.cinema(true);
    let t0=performance.now(),run=0;
    const tick=now=>{
      if(!touring)return;
      const dt=clamp(now-t0,0,170);t0=now;
      run+=dt;
      tourPosition=clamp(from+run/(journeys[featured].days.length*3550));
      if(range>1&&!reduced.matches){
        window.scrollTo({top:offset+range*(.055+.89*tourPosition),behavior:'instant'});
      }else{
        manualProgress=tourPosition;syncTrail(manualProgress);
      }
      if(tourPosition>=1)haltTour();else tourRAF=requestAnimationFrame(tick);
    };
    tourRAF=requestAnimationFrame(tick);
  }
  playButton.onclick=()=>playTour();
  $('#launch').onclick=()=>{
    haltTour();
    const start=performance.now();
    const offset=scrollY+fly.getBoundingClientRect().top;
    window.scrollTo({top:offset,behavior:reduced.matches?'instant':'smooth'});
    function arrive(){
      if(Math.abs(fly.getBoundingClientRect().top)<2||performance.now()-start>1420)playTour(true);
      else tourTimer=setTimeout(arrive,42);
    }
    tourTimer=setTimeout(arrive,90);
  };
  for(const event of ['wheel','touchmove','hashchange','hike:motion'])window.addEventListener(event,haltTour,{passive:true});
  visual.addEventListener('pointerdown',e=>{if(!e.target.closest('button'))haltTour()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)haltTour()});
  document.addEventListener('click',e=>{if(e.target.closest('a[href]'))haltTour()});
  function jumpTo(i){
    haltTour();
    manualProgress=i/(journeys[featured].days.length-1);
    const range=scrollRange();
    if(!range||reduced.matches)syncTrail(manualProgress);
    else window.scrollTo({top:scrollY+fly.getBoundingClientRect().top+range*(.055+.89*manualProgress),behavior:'smooth'});
  }
  function update(){
    frame=0;
    const y=Math.max(0,scrollY), vh=innerHeight;
    const h=hero.offsetHeight, r=fly.getBoundingClientRect();
    const island=$('#crossing').getBoundingClientRect();
    const movingDown=y>lastY+2,inside=(r.top<=0&&r.bottom>vh*.58)||(island.top<=0&&island.bottom>vh*.65);
    if(y<84||y<lastY-3)locked=false;
    else if(movingDown&&y>110)locked=true;
    header.classList.toggle('away',locked||inside);
    header.classList.toggle('has-bg',y>100);lastY=y;
    if(!reduced.matches&&y<h+100){
      const p=clamp(y/h);
      hero.style.setProperty('--fall',p*h*.53+'px');
      hero.style.setProperty('--title-opacity',clamp(1.25-p*2.45));
      hero.style.setProperty('--shade',p*p*.84);
      $('.landscapes').style.transform='translateY('+p*h*.24+'px) scale('+(1+.29*p)+')';
      $('.fly-stage').style.setProperty('--entry',clamp((p-.08)/.9));
      $('.hero-info').style.transform='translateY('+p*75+'px)';
    }
    if(r.top<vh+160&&r.bottom>-120){
      if(!terrain||terrain.region!==featured)mountTerrain();
      if(y>=h||reduced.matches)stage.style.setProperty('--entry',1);
      const range=scrollRange();
      const p=range>1&&!reduced.matches?clamp((-r.top/range-.055)/.89):manualProgress;
      if(p!==oldProgress)syncTrail(p);
    }
    if(!reduced.matches){
      const end=$('.footer-art'), b=end.getBoundingClientRect();
      if(b.top<vh)end.style.setProperty('--lift',-18*clamp(1-(vh-b.top)/b.height)+'%');
    }
  }
  function request(){if(!frame)frame=requestAnimationFrame(update)}
  window.addEventListener('scroll',request,{passive:true});
  window.addEventListener('resize',request);
  reduced.addEventListener('change',()=>{
    $('.landscapes').style.transform='';$('.hero-info').style.transform='';
    ['--fall','--title-opacity','--shade'].forEach(p=>hero.style.removeProperty(p));request();
  });
  request();

  // Local, opt-in breeze and surf. No audio is fetched or autoplayed.
  let sound=null,playing=false;
  function tuneSound(){
    if(sound)sound.tone.frequency.setTargetAtTime([890,600,1400][featured],sound.ctx.currentTime,.9);
  }
  async function toggleSound(){
    const b=$('.sound-btn');
    try{
      if(!sound){
        const ctx=new (window.AudioContext||window.webkitAudioContext)();
        const source=ctx.createBufferSource(),buf=ctx.createBuffer(1,ctx.sampleRate*12,ctx.sampleRate);
        const data=buf.getChannelData(0);let v=0;
        for(let i=0;i<data.length;i++){v=(v+.045*(2*Math.random()-1))*.986;data[i]=v}
        source.buffer=buf;source.loop=true;
        const tone=ctx.createBiquadFilter();tone.type='lowpass';
        const volume=ctx.createGain(),swell=ctx.createGain();volume.gain.value=0;swell.gain.value=.6;
        const slow=ctx.createOscillator(),amount=ctx.createGain();slow.frequency.value=.13;amount.gain.value=.28;
        slow.connect(amount).connect(swell.gain);
        source.connect(tone).connect(swell).connect(volume).connect(ctx.destination);
        slow.start();source.start();sound={ctx,tone,volume};tuneSound();
      }
      const {ctx,volume}=sound;
      await ctx.resume();playing=!playing;
      volume.gain.setTargetAtTime(playing?.44:0,ctx.currentTime,.19);
      if(!playing)setTimeout(()=>{if(!playing)ctx.suspend()},1000);
      b.setAttribute('aria-pressed',playing);
      b.title=playing?'Mute ambient sound':'Play ambient sound';b.setAttribute('aria-label',b.title);
      notify(playing?'Ambient sound on':'Ambient sound off');
    }catch{notify('Audio is unavailable in this browser.')}
  }
  document.addEventListener('visibilitychange',()=>{
    if(!sound||!playing)return;
    if(document.hidden)sound.ctx.suspend();else sound.ctx.resume();
  });

  // One accessible dialog with in-panel navigation.
  const dialog=$('#panel'),panel=$('#panel-inner');
  let view=null,history=[];
  const planner=createPlanner({panel,dialog,show,icon,facts,saveButton,byId,escapeHtml,get,store,reduced});
  const fieldTitle=(msg,kicker)=>'<div class="eyebrow">'+kicker+'</div><h2 tabindex="-1" id="panel-title">'+msg+'</h2>';
  const picture=(id,alt)=>'<div class="cover"><img alt="'+alt+'" src="images/'+id+'.webp"></div>';
  const btn=(text,action,style='dark')=>'<button type="button" class="btn '+style+'" data-action="'+action+'">'+text+'</button>';
  const options=(pairs,active)=>pairs.map(([v,k])=>'<option value="'+v+'" '+(v===active?'selected':'')+'>'+k+'</option>').join('');
  const mini=j=>`<div class="mini-trip"><button data-journey="${j.id}"><img src="images/${j.id}.webp" alt=""><span><strong>${j.name}</strong><small>${j.days.length} days · ${j.km} km · ${j.pace}</small></span></button>${saveButton(j,'outline')}</div>`;
  function savedPage(){
    const shelf=planner.library();
    return '<div class="panel-content plain">'+fieldTitle('My trips',icon('bookmark')+'Your collection')+
      shelf+'<button class="btn dark" data-action="new">'+icon('plus')+'Plan a new hike</button>'+
      '<h3>Saved journeys</h3>'+([...saved].map(id=>mini(byId(id))).join('')||'<p class="intro">Tap the bookmark on a journey to save it here.</p>')+
      '<a class="btn outline bottom-link" href="#journeys">Browse journeys</a></div>';
  }
  function articlePage(i){
    const n=notes[i];
    return picture(n.image,n.alt)+'<article class="panel-content story-page">'+fieldTitle(n.title,n.category+' / 1 min read')+
      n.sections.map(([t,b])=>'<h3>'+t+'</h3><p>'+b+'</p>').join('')+'<h3>Related journey</h3>'+mini(byId(n.journey))+'</article>';
  }
  function filterPage(){
    return '<div class="panel-content plain">'+fieldTitle('Filter journeys',icon('sliders')+'The collection')+`
      <form id="filters"><label>Walking pace<select name="pace">${options([['All','Any pace'],['Leisurely','Leisurely'],['Moderate','Moderate'],['Challenging','Challenging']],pace)}</select></label>
      <label>Trip length<select name="length">${options([['All','Any length'],['Short','3 to 4 days'],['Long','5 to 7 days']],length)}</select></label>
      <div class="export-row"><button type="submit" class="btn dark">Show journeys</button>${btn('Reset','clear','outline')}</div></form></div>`;
  }
  const pages={
    trip:id=>planner.render('trip',id), saved:savedPage, edit:()=>planner.render('edit'), plan:key=>planner.render('plan',key), note:articlePage, filters:filterPage,
    menu:()=>'<div class="panel-content plain">'+fieldTitle('Explore',icon('compass')+'Hike Planner')+'<nav class="menu">'+$('.main-nav').innerHTML+'<a href="#about">Our story</a><a href="#questions">FAQs</a><button data-action="saved">Saved journeys</button></nav>'+btn('Plan a trip','plan')+'</div>',
    privacy:()=>'<div class="panel-content plain story-page">'+fieldTitle('Privacy &amp; credits','Hike Planner')+'<h3>On your device</h3><p>This page keeps your bookmarks, walking plans, notes and checklist in local browser storage. You can clear those entries below. Downloaded copies stay on your device.</p><h3>About this collection</h3><p>Hike Planner is an original design concept. The landscapes are generated illustrations, the 3D models are procedural and the itineraries are editorial suggestions. This site is for inspiration and planning only.</p><h3>Type &amp; sound</h3><p>Barlow Condensed, Caveat, DM Sans, Manrope and DM Mono are distributed under the SIL Open Font License. The ambient sound is synthesised in the browser. The globe uses Natural Earth coastlines with illustrative relief and clouds.</p><div class="export-row">'+btn('Clear saved data','confirm-clear','outline')+'</div></div>',
    confirm:()=>'<div class="panel-content plain">'+fieldTitle('Clear your data?','Privacy')+'<p class="intro">This removes all your trip plans and bookmarks from this browser.</p><div class="export-row">'+btn('Keep my data','back')+btn('Clear data','delete','outline')+'</div></div>'
  };
  function show(kind,value,mode='push'){
    haltTour();
    if(mode==='push'&&view)history.push({...view,y:dialog.scrollTop});
    if(mode==='root')history=[];
    planner.terminate();
    view={kind,value};
    dialog.className='mode-'+kind;
    panel.innerHTML=pages[kind](value);
    $('.panel-back',dialog).hidden=!history.length;
    if(!dialog.open)dialog.showModal();
    dialog.scrollTop=0;$('#panel-title').focus({preventScroll:true});
    if(['trip','edit','plan'].includes(kind))planner.start(kind);
    else rise(panel);
    updateSaved();
  }
  function back(){
    const previous=history.pop();
    if(!previous)return dialog.close();
    show(previous.kind,previous.value,'replace');dialog.scrollTop=previous.y;
  }
  function bookmark(id){
    const adding=!saved.has(id);adding?saved.add(id):saved.delete(id);
    const stored=store('saved',[...saved]);updateSaved();
    if(adding)$$('[data-save="'+id+'"] .icon').forEach(el=>move(el,[{transform:'scale(.8)'},{transform:'rotate(-12deg) scale(1.35)'},{transform:'scale(1)'}],460));
    if(view?.kind==='saved')show('saved',null,'replace');
    if(!dialog.open)notify((adding?'Saved ':'Removed ')+byId(id).name+(stored?'':' for this session'));
  }
  dialog.addEventListener('close',()=>{planner.terminate();history=[];view=null;panel.innerHTML=''});
  dialog.addEventListener('click',e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientY<rect.top||e.clientY>rect.bottom||e.clientX>rect.right)dialog.close()}});
  dialog.addEventListener('submit',e=>{
    e.preventDefault();const data=new FormData(e.target);
    if(e.target.id==='filters'){
      pace=data.get('pace');length=data.get('length');renderGallery();dialog.close();
    }
  });
  document.addEventListener('keydown',e=>{
    if(document.querySelector('dialog[open]')||e.altKey||e.ctrlKey||e.metaKey)return;
    if(['PageDown','PageUp','Home','End','ArrowDown','ArrowUp','Escape'].includes(e.key))haltTour();
    const dir=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:0;
    if(!dir)return;
    if(scrollY<hero.offsetHeight*.6){e.preventDefault();switchScene(featured+dir)}
    else if(fly.getBoundingClientRect().top<=0&&fly.getBoundingClientRect().bottom>innerHeight*.8){e.preventDefault();jumpTo(clamp(day+dir,0,journeys[featured].days.length-1))}
  });
  const actions={
    sound:toggleSound, photo:flipPhoto, next:()=>switchScene(featured+1),prev:()=>switchScene(featured-1),
    explore:()=>show('trip',journeys[featured].id),reset:()=>terrain?.reset(),menu:()=>show('menu'),
    plan:()=>planner.open(journeys[featured].id),new:()=>planner.edit(journeys[featured].id),saved:()=>show('saved'),
    filters:()=>show('filters'),clear:()=>{type=pace=length='All';renderGallery();if(dialog.open)dialog.close()},
    close:()=>dialog.close(),back,privacy:()=>show('privacy'),
    'confirm-clear':()=>show('confirm'),delete:()=>{saved.clear();planner.reset();store('saved',[]);updateSaved();dialog.close();notify('Saved data cleared')}
  };
  document.addEventListener('click',e=>{
    const el=e.target.closest('button,a');if(!el)return;
    if(el.matches('a[href^="#"]')){if(dialog.open)dialog.close();return}
    const d=el.dataset;
    if(d.action)actions[d.action]?.();
    if(d.slide!==undefined)switchScene(+d.slide);
    if(d.stage!==undefined)jumpTo(+d.stage);
    if(d.filter){type=d.filter;renderGallery()}
    if(d.journey)show('trip',d.journey);
    if(d.plan)planner.edit(d.plan);
    if(d.save)bookmark(d.save);
    if(d.note!==undefined)show('note',+d.note);
  });
})();
