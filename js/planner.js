/* Trip workspace. One model at a time, scoped to the open dialog. */
'use strict';
function createPlanner({panel,dialog,show,icon,facts,saveButton,byId,escapeHtml,get,store,reduced}) {
  const $ = s=>panel.querySelector(s);
  const $$ = s=>Array.from(panel.querySelectorAll(s));
  const {pad,iso,date,range,group,packing} = Itinerary;
  const old = get('plan',null);
  const list = get('plans',null);
  let plans = (Array.isArray(list)?list:old?[old]:[])
    .map((p,i)=>Itinerary.clean(p,journeys,'stored-'+i)).filter(Boolean);
  let active=plans[0], draft, current, tab, page, day, model, region;
  let progress=0, raf=0, stored=true;
  const still=()=>reduced.matches||document.documentElement.classList.contains('motion-still');
  const plus = (text,action,style='')=>`<button type="button" class="${style}" data-tool="${action}">${text}</button>`;
  const compact = (name,action,glyph)=>`<button type="button" class="studio-icon" data-tool="${action}" title="${name}" aria-label="${name}">${icon(glyph)}</button>`;
  const newKey = ()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,9);
  const write = () => {
    stored=store('plans',plans);
    if(stored && old)store('plan',null);
    if($('#local-state')){
      $('#local-state').textContent=storageLabel();
      $('.manage-plan').classList.toggle('volatile',!stored);
    }
  };
  const storageLabel=()=>stored?'Saved on this device':'Session only · Download to keep';
  function persist() {
    plans=[active,...plans.filter(p=>p.key!==active.key)];
    write();
  }
  function reset() {
    plans=[];active=draft=null;store('plan',null);write();
  }
  function edit(id, existing=false) {
    draft=existing?{...active}:{key:newKey(),id:id||journeys[0].id,start:'',people:2,memo:'',checks:[]};
    show('edit');
  }
  function open(id) {
    if(!plans.length)return edit(id);
    active=plans.find(p=>p.id===id)||plans[0];show('plan',active.key);
  }
  function library() {
    return plans.length?`<div class="plan-shelf">${plans.map(p=>{
      const j=byId(p.id);
      return `<button data-resume="${p.key}"><img src="images/${j.id}.webp" alt=""><span><strong>${j.name}</strong>${date(p.start)} · ${group(p)}</span>${icon('chev')}</button>`;
    }).join('')}</div>`:'';
  }
  function terminate() {
    cancelAnimationFrame(raf);model?.destroy();model=null;
  }
  function focusStage(target, animate=true) {
    cancelAnimationFrame(raf);
    const end=target/(current.days.length-1);
    if(!model){progress=end;return}
    const start=progress, then=performance.now();
    const duration=still()||!animate?0:550+Math.abs(end-start)*450;
    const tick=now=>{
      if(!model)return;
      const t=duration?Math.min(1,Math.max(0,(now-then)/duration)):1;
      progress=start+(end-start)*t*t*(3-2*t);
      model.set(current.days,region,progress,Math.round(progress*(current.days.length-1)));
      if(t<1)raf=requestAnimationFrame(tick);
    };
    tick(then);
  }
  function terrain() {
    terminate();
    const bed=$('.desk-model');
    bed.innerHTML='<canvas></canvas><canvas></canvas><span class="pin-label"></span>';
    region=journeys.indexOf(current);
    model=createTerrain(bed,...bed.children,region);
    focusStage(day,false);
  }
  function switchView(is3D) {
    $('.desk-land').classList.toggle('is-relief',is3D);
    $('[data-tool="relief"]').setAttribute('aria-pressed',is3D);
    $('[data-tool="scene"]').setAttribute('aria-pressed',!is3D);
    if(is3D&&!model)terrain();
  }
  function rail() {
    return current.days.map(([place],i)=>`<button type="button" data-stop="${i}" aria-label="Day ${i+1}, ${place}" aria-current="${i===day?'step':'false'}"><span>${i+1}</span></button>`).join('');
  }
  function landscape() {
    return `<section class="desk-land" aria-label="Hike preview">
       <img class="desk-photo" src="images/${current.id}.webp" alt="">
       <div class="desk-shade"></div>
       <div class="relief-ui">
         <div class="desk-model" aria-hidden="true"></div>
         <div class="spin-label">${icon('rotate')} Drag to rotate</div>
       </div>
       <div class="view-tools">${plus(icon('mountain')+'Photo','scene')}${plus(icon('cube')+'3D trail','relief')}</div>
       <div class="desk-caption">
          <div class="eyebrow">${icon('pin')}<span id="desk-area">${current.area}</span></div>
          <div class="desk-place">${current.name}</div>
          <div class="facts">${facts(current)}</div>
       </div>
       <div class="map-steps" role="group" aria-label="Trail stages">${rail()}</div>
    </section>`;
  }
  function chooseRoute(id) {
    if(current.id===id)return;
    current=byId(id);draft.id=id;day=progress=0;
    const relief=$('.is-relief');
    terminate();
    $$('.route-choice').forEach(b=>b.setAttribute('aria-pressed',b.dataset.route===id));
    const photo=$('.desk-photo');
    photo.src='images/'+id+'.webp';
    if(!still()&&photo.animate)photo.animate([{scale:1.12,opacity:.3},{scale:1,opacity:1}],{duration:660,easing:'cubic-bezier(.18,.8,.2,1)'});
    $('.desk-place').textContent=current.name;
    $('#desk-area').textContent=current.area;
    $('.desk-caption .facts').innerHTML=facts(current);
    $('.map-steps').innerHTML=rail();
    if(relief)terrain();
    summary();
  }
  function summary(){
    $('#date-copy').textContent=draft.start?'Ends '+date(draft.start,current.days.length-1):'Leave blank for flexible dates';
    $('#stage-copy').textContent=current.title+' · '+current.days.length+' days';
    $('#group-count').textContent=draft.people;
    $('[data-tool="less"]').disabled=draft.people===1;
    $('[data-tool="more"]').disabled=draft.people===12;
    $('#reset-date').hidden=!draft.start;
  }
  function editor() {
    const existing=plans.some(p=>p.key===draft.key);
    const today=iso(new Date());
    return `<div class="desk-scroll">
      <div class="desk-label">${icon('compass')} Trip studio</div>
      <h2 id="panel-title" tabindex="-1">${existing?'Edit your hike':'Plan your hike'}</h2>
      <form id="planning">
        <div class="field-heading"><strong>Destination</strong><span id="stage-copy" aria-live="polite"></span></div>
        <div class="route-grid" role="group" aria-label="Destination">
          ${journeys.map((j,i)=>`<button type="button" data-route="${j.id}" aria-pressed="${j===current}" class="route-choice">
            <img src="images/${j.id}${i<3?'-small':''}.webp" alt=""><span>${j.name}</span>${icon('check')}</button>`).join('')}
        </div>
        <div class="details-row">
          <div class="departure">
            <label for="departure">Start date</label>
            <input type="date" name="start" id="departure" value="${draft.start}" min="${draft.start&&draft.start<today?draft.start:today}" max="2099-12-20">
            <div class="date-hint"><span id="date-copy"></span><button type="button" id="reset-date" data-tool="noDate">Clear</button></div>
          </div>
          <div class="counter-field"><strong>Walkers</strong>
            <div class="people-count">${compact('Remove walker','less','minus')}<output id="group-count" aria-label="Walkers"></output>${compact('Add walker','more','plus')}</div>
          </div>
        </div>
        <label for="trip-memo">Travel notes <small>Optional</small></label>
        <textarea id="trip-memo" name="memo" rows="2" maxlength="1000" placeholder="A hut to visit, a train to catch…">${escapeHtml(draft.memo)}</textarea>
      </form>
    </div>
    <div class="commit-bar"><span class="local-copy">Personal plan<br>Saved in this browser</span>
      <button class="btn dark" form="planning" type="submit">${existing?'Save changes':'Create itinerary'} ${icon('chev')}</button>
    </div>`;
  }
  function timeline() {
    return `<div class="daily-list">${current.days.map(([place,km,story],i)=>`<div class="day-unit">
      <button data-day="${i}" aria-expanded="${i===day}" aria-controls="day-info-${i}">
        <span class="day-circle">${pad(i+1)}</span>
        <span class="date-place"><small>${page==='plan'&&active.start?date(active.start,i,false):'Day '+(i+1)}</small><strong>${place}</strong></span>
        <span class="stage-distance">${km} km</span>${icon('chev')}
      </button>
      <div class="day-info" id="day-info-${i}" ${i===day?'':'hidden'}><p>${story}</p></div>
    </div>`).join('')}</div>
    <p class="plan-caveat">Illustrative route. Check local maps, access and accommodation before setting out.</p>`;
  }
  function selectDay(index,fromMap=false) {
    day=index;
    $('.desk-land').scrollTop=0;
    $$('.map-steps button').forEach((b,i)=>b.setAttribute('aria-current',i===index?'step':'false'));
    if(page==='edit')switchView(true);
    else {
      if(page==='plan'&&tab!=='days'){
        changeTab('days');
        $('.day-info:not([hidden])')?.setAttribute('hidden','');
      }
      if(!$('.is-relief'))switchView(true);
      $$('.day-unit').forEach((row,i)=>{
        const button=row.querySelector('button');
        const info=row.querySelector('.day-info');
        const visible=i===index && (fromMap || info.hidden);
        button.setAttribute('aria-expanded',visible);info.hidden=!visible;
      });
      const row=$$('.day-unit')[index];
      const area=$('.desk-scroll');
      const r=row.getBoundingClientRect(),b=area.getBoundingClientRect();
      const headroom=page==='plan'?$('.plan-tabs').offsetHeight+8:8;
      if(r.bottom>b.bottom-6||r.top<b.top+headroom)area.scrollBy({top:r.top-b.top-headroom,behavior:still()?'instant':'smooth'});
    }
    focusStage(day);
  }
  function checklist() {
    return `<div class="pack-summary"><div class="pack-meter">${icon('check')}</div>
      <div><strong>Packing &amp; preparation</strong><div id="packed" aria-live="polite"></div></div></div>
      <div class="packing-list">${packing.map((item,i)=>`<label><input type="checkbox" data-pack="${i}" ${active.checks.includes(i)?'checked':''}><span>${item}</span></label>`).join('')}</div>`;
  }
  function meter() {
    const n=active.checks.length;
    $('.pack-meter').style.setProperty('--packed',100*n/packing.length+'%');
    $('#packed').textContent=n===packing.length?'Everything checked':n+' of '+packing.length+' complete';
  }
  function changeTab(name) {
    tab=name;
    $$('.plan-tabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));
    const box=$('#plan-content');
    if(tab==='days')box.innerHTML=timeline();
    if(tab==='pack'){box.innerHTML=checklist();meter()}
    if(tab==='notes')box.innerHTML=`<label class="memo-label" for="saved-memo">Travel notes</label>
       <textarea rows="7" maxlength="1000" id="saved-memo" placeholder="Add train times, meeting points and places to stay…">${escapeHtml(active.memo)}</textarea>
       <p class="plan-caveat">Changes save automatically in this browser.</p>`;
    if(tab==='files')box.innerHTML=`<div class="file-actions">
      ${plus(icon('download')+'<span><b>Download itinerary</b><small>Offline HTML with notes and packing list</small></span>','download')}
      ${plus(icon('print')+'<span><b>Print or save as PDF</b><small>All days in one print layout</small></span>','print')}
      ${active.start?plus(icon('calendar')+'<span><b>Add to calendar</b><small>Download one all-day event per stage (.ics)</small></span>','calendar'):plus(icon('calendar')+'<span><b>Choose dates for your calendar</b><small>Edit the start date to enable calendar export</small></span>','edit')}
      ${plus(icon('trash')+'<b>Remove itinerary</b>','remove','remove-trip')}</div>`;
    $('.desk-scroll').scrollTop=0;
    if(!still()&&box.animate)box.animate([{opacity:.1,transform:'perspective(860px) translateY(18px) rotateX(-9deg)'},{opacity:1,transform:'none'}],{duration:410,easing:'cubic-bezier(.2,.78,.2,1)'});
  }
  function travelBook() {
    const plan=page==='plan';
    return `<div class="desk-scroll">
      <div class="desk-label">${icon(plan?'map':'compass')} <span class="compact-name">${current.name} ·</span> ${plan?'My itinerary':'Journey guide'}</div>
      <h2 id="panel-title" tabindex="-1">${current.title}</h2>
      ${plan?`<div class="itinerary-meta">${icon('calendar')} ${range(active,current)} <i></i> ${group(active)}</div>
        <div class="plan-tabs" role="group" aria-label="Itinerary sections">${[['days','Itinerary'],['pack','Packing'],['notes','Notes'],['files','Export']].map(([key,name])=>`<button data-tab="${key}" aria-pressed="${key==='days'}">${name}</button>`).join('')}</div>
        <div id="plan-content">${timeline()}</div>`:`<p class="guide-intro">${current.intro}</p>
        <div class="guide-specs"><div><small>Season</small><b>${current.season}</b></div><div><small>Stay</small><b>${current.stay}</b></div></div>
        <h3 class="guide-title">Day by day</h3>${timeline()}`}
    </div>
    <div class="commit-bar">${plan?`<div class="manage-plan ${stored?'':'volatile'}">
      ${plus(icon('plus')+'New trip','new','add-plan')}<small id="local-state">${storageLabel()}</small></div>
      ${plus('My trips','library','btn outline')}${plus('Edit plan','edit','btn dark')}`:`${saveButton(current,'outline')}
      <button class="btn dark" data-plan="${current.id}">Plan this trip ${icon('chev')}</button>`}
    </div>`;
  }
  function render(kind,id) {
    page=kind;tab='days';day=progress=0;
    if(kind==='plan')active=plans.find(p=>p.key===id)||active||plans[0];
    current=byId(kind==='edit'?draft.id:kind==='plan'?active.id:id);
    return `<div class="trip-space">${landscape()}<section class="desk-paper">${kind==='edit'?editor():travelBook()}</section></div>`;
  }
  function start(kind) {
    if(!['edit','plan','trip'].includes(kind))return;
    $('.desk-model').addEventListener('terrainrestore',terrain);
    if(kind==='edit')summary();
    switchView(kind==='plan');
  }
  function exportFile(ics=false) {
    const content=ics?Itinerary.calendar(active,current):Itinerary.documentHTML(active,current);
    if(!content)return;
    const url=URL.createObjectURL(new Blob([content],{type:ics?'text/calendar;charset=utf-8':'text/html;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;
    a.download='hike-'+current.id+(active.start?'-'+active.start:'')+(ics?'.ics':'.html');
    panel.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function printCopy() {
    if(!$('.trip-space')||page!=='plan')return;
    $('.print-copy')?.remove();
    const print=document.createElement('div');print.className='print-copy';
    print.innerHTML=Itinerary.sheet(active,current);panel.append(print);
  }
  window.addEventListener('beforeprint',printCopy);
  const tools={
    less(){draft.people=Math.max(1,draft.people-1);summary()},
    more(){draft.people=Math.min(12,draft.people+1);summary()},
    noDate(){draft.start=$('#departure').value='';summary()},
    relief:()=>switchView(true),scene:()=>switchView(false),
    edit:()=>edit(active.id,true),new:()=>edit(current.id),library:()=>show('saved'),
    download:()=>exportFile(),calendar:()=>exportFile(true),print(){printCopy();window.print()},
    remove(){
      $('.file-actions').innerHTML=`<p>Remove this ${current.name} itinerary and its notes from this browser?</p>${plus('Keep itinerary','keep')}${plus('Remove permanently','erase','remove-trip')}`;
      $('[data-tool="keep"]').focus();
    },
    keep:()=>changeTab('files'),
    erase(){
      plans=plans.filter(p=>p.key!==active.key);active=plans[0];write();
      show('saved',null,'root');
    }
  };
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const d=button.dataset;
    if(d.tool)tools[d.tool]?.();
    if(d.route)chooseRoute(d.route);
    if(d.resume)show('plan',d.resume);
    if(d.stop!==undefined)selectDay(+d.stop,true);
    if(d.day!==undefined)selectDay(+d.day);
    if(d.tab)changeTab(d.tab);
  });
  panel.addEventListener('input',event=>{
    const el=event.target;
    if(el.id==='trip-memo')draft.memo=el.value;
    if(el.id==='departure'){draft.start=el.value;summary()}
    if(el.id==='saved-memo'){active.memo=el.value;persist()}
    if(el.hasAttribute('data-pack')){
      active.checks=$$('[data-pack]:checked').map(b=>+b.dataset.pack);
      persist();meter();
    }
  });
  panel.addEventListener('submit',event=>{
    if(event.target.id!=='planning')return;
    event.preventDefault();
    const prev=plans.find(p=>p.key===draft.key);
    active={...draft,start:$('#departure').value,memo:$('#trip-memo').value.trim(),checks:prev?.id===draft.id?prev.checks:[]};
    persist();show('plan',active.key,'root');
  });
  return {render,start,edit,open,library,reset,terminate};
}
