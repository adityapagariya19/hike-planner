/* Scroll choreography. Progress comes from the document, including native touch and keyboard scroll. */
'use strict';
(() => {
  const $ = s=>document.querySelector(s);
  const $$ = s=>Array.from(document.querySelectorAll(s));
  const clamp = t=>Math.max(0,Math.min(1,t));
  const ease = t=>t*t*(3-2*t);
  const lerp = (a,b,t)=>a+(b-a)*t;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)');
  const crossing=$('#crossing'),stage=$('.island-stage'),folio=$('.folio');
  const pages=$('.hinges'),tabs=$('.fold-tabs');
  const stops=journeys.find(j=>j.id==='madeira').days;
  const points=[[852,551,835,622],[1075,429,990,349],[749,361,731,296],[481,205,474,150]];
  const trail='M852 551 Q819 476 906 469 T994 448 T1075 429 Q1022 399 978 434 T908 411 C873 397 846 435 812 391 Q799 355 749 361 C683 346 673 264 612 283 S611 218 563 233 Q512 238 481 205';
  const labels=points.map(([x,y,tx,ty],k)=>`<g class="paper-stop">
    <circle cx="${x}" cy="${y}" r="23" fill="#f9f9ee" stroke="#324637" stroke-width="3"/>
    <circle class="point-${k}" cx="${x}" cy="${y}" r="20" fill="#21473f"/>
    <text x="${x}" y="${y+10}" text-anchor="middle" font-size="29" fill="white" font-weight="700">${k+1}</text>
    <text x="${tx}" y="${ty}" text-anchor="middle" font-size="32" font-weight="700" fill="#183630" stroke="#fffbec" stroke-width="9" paint-order="stroke" stroke-linejoin="round">${stops[k][0]}</text>
  </g>`).join('');
  tabs.innerHTML=stops.map((d,i)=>`<button data-point="${i}" aria-label="Day ${i+1}, ${d[0]}">Day ${i+1}</button>`).join('');
  // Each leaf contains the same projection. Its hinge meets its neighbour at
  // (width * cos(angle), depth * sin(angle)), even during a change in viewport.
  pages.innerHTML=Array.from({length:6},(_,i)=>`<div class="leaf" style="--index:${i}">
      <div class="chart"><svg viewBox="0 0 1200 820" fill="none">
        <path d="${trail}" stroke="#fffdf2" stroke-width="15" stroke-linecap="round"/>
        <path d="${trail}" stroke="#805743" stroke-width="6.5" stroke-dasharray="10 8"/>
        <path d="${trail}" class="walked" pathLength="1" stroke="#cd3e22" stroke-width="10" stroke-linecap="round"/>
        ${labels}
      </svg></div>
    </div>`).join('');
  const leaves=$$('.leaf');
  $('.bearings').innerHTML=Array.from({length:120},(_,i)=> 
    `<path d="M0 -92V-${i%15===0?73:i%5===0?79:86}" stroke="${i===0?'#ef6248':'#dce8e1'}" stroke-width="${i%15===0?2.2:1.26}" transform="rotate(${i*3})"/>`
  ).join('')+Array.from('NESW',(s,i)=>`<text x="0" y="-54" text-anchor="middle" transform="rotate(${i*90})" font-size="20" font-weight="bold" fill="${s==='N'?'#ff8462':'#ebefe7'}">${s}</text>`).join('')+
  `<circle r="44" fill="none" stroke="#819d99"/><circle r="31" fill="none" stroke="#819d99"/>
  ${Array.from({length:8},(_,i)=>`<path d="M0 0L-8 9L0 48L8 9Z" fill="#627e78" transform="rotate(${45*i})"/>`).join('')}`;
  let selected=-1, prevAngle=-100, oldWidth=0;
  function label(i) {
    if(selected===i)return;
    selected=i;
    const [name,km,copy]=stops[i];
    $('.island-copy h3').innerHTML=name+' <span>'+km+' km</span>';
    $('.island-copy p').textContent=copy;
    folio.dataset.point=i;
    [...tabs.children].forEach((b,k)=>b.setAttribute('aria-current',i===k?'step':'false'));
    if(!still()&&$('.island-copy').animate)$('.island-copy').animate([
      {opacity:0,transform:'perspective(900px) rotateX(-8deg) translateY(15px)'},{opacity:1,transform:'none'}
    ],{duration:500,easing:'cubic-bezier(.21,.85,.24,1)'});
  }
  function fold(open,p) {
    const theta=(1-open)*1.14+.105+.04*Math.sin(p*6);
    const w=pages.clientWidth;
    if(Math.abs(theta-prevAngle)>.0003||oldWidth!==w){
      const dx=w/6*Math.cos(theta),dz=w/6*Math.sin(theta);
      leaves.forEach((leaf,i)=>{
        const offset=w*.5+(i-3)*dx;
        leaf.style.transform=`translate3d(${offset}px,0,${i%2?-dz:0}px) rotateY(${i%2?-theta:theta}rad)`;
      });
      prevAngle=theta;oldWidth=w;
    }
    pages.style.setProperty('--shadow',.075+.48*(1-open));
    pages.style.transform=`rotateX(${12+17*(1-open)-9*p}deg) rotateY(${-9+14*p}deg) rotateZ(${-5+10*p-7*(1-open)}deg)`;
    folio.style.setProperty('--lift',(1-open)*-19+'%');
    folio.style.setProperty('--tilt',(1-open)*48-12*p+'deg');
    folio.style.setProperty('--direction',(-100+open*140-126*p+29*Math.sin(p*7.2))+'deg');
    const marks=[0,.234,.622,1],t=Math.min(p*3,2.9999),i=Math.floor(t);
    pages.style.setProperty('--stroke',1-lerp(marks[i],marks[i+1],t-i));
    label(Math.round(p*3));
  }
  let manual=0;
  const range=()=>Math.max(0,crossing.offsetHeight-stage.offsetHeight);
  const still=()=>reduce.matches||document.documentElement.classList.contains('motion-still');
  tabs.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    manual=Number(b.dataset.point)/3;
    if(!range()||still())fold(1,manual);
    else scrollTo({top:scrollY+crossing.getBoundingClientRect().top+(.06+manual*.87)*range(),behavior:'smooth'});
  });

  // A navigable table of contents follows the reader down the page.
  const chapters=[['home','Summit'],['flyover','3D trail'],['journeys','Hiking routes'],['atlas','World atlas'],
    ['crossing','Trail map'],['about','Our story'],['journal','Field notes'],['questions','Planning tips']];
  const sections=chapters.map(([id])=>$('#'+id));
  const nav=document.createElement('nav');
  nav.setAttribute('aria-label','Page chapters');nav.className='chapter-nav';
  nav.innerHTML=chapters.map(([id,name])=>`<a href="#${id}" aria-label="${name}"><span>${name}</span></a>`).join('');
  document.body.append(nav);
  const progress=document.createElement('div');progress.className='page-line';
  progress.setAttribute('aria-hidden','true');document.body.append(progress);
  let cards=[],ticking=0,chapter;
  function refresh(){cards=$$('.journey,.articles article');request()}
  const observe=new MutationObserver(refresh);
  observe.observe($('#gallery'),{childList:true});
  const atlas=$('#atlas'),planet=$('#planet'),polaroids=$('.photo-stack');
  const titles=$$('.collection .display,.story .display,.journal .display,.questions .display');
  const faqs=$$('.faq-list details');
  const mast=$('.footer-art>div:first-child');
  function update(){
    ticking=0;
    const y=scrollY,h=innerHeight;
    const reduced=still();
    const scroll=clamp(y/Math.max(1,document.documentElement.scrollHeight-h));
    const locations=sections.map(s=>s.getBoundingClientRect().top);
    const index=Math.max(0,locations.filter(top=>top<h*.48).length-1);
    const rt=crossing.getBoundingClientRect();
    const distance=range();
    const ar=atlas.getBoundingClientRect(),pr=polaroids.getBoundingClientRect();
    const boxes=cards.map(c=>c.getBoundingClientRect());
    const headings=titles.map(c=>c.parentElement.getBoundingClientRect().top);
    const qs=faqs.map(el=>el.getBoundingClientRect().top);
    const foot=mast.parentNode.getBoundingClientRect();
    progress.style.transform='scaleX('+scroll+')';
    if(chapter!==index){
      chapter=index;
      nav.classList.toggle('on-light',[2,5,6,7].includes(index));
      [...nav.children].forEach((a,i)=>a.setAttribute('aria-current',index===i?'location':'false'));
    }
    nav.classList.toggle('shown',y>h*.75&&scroll<.974);
    if(rt.top<h*1.12&&rt.bottom>0||selected===-1){
      const opened=reduced?1:ease(clamp((h-rt.top)/(h*.93)));
      const p=distance&&!reduced?clamp((-rt.top/distance-.06)/.87):manual;
      fold(opened,p);
    }
    // Cards turn towards the viewer at the viewport edges. The actual click
    // targets stay in document flow so the entrance never blocks input.
    boxes.forEach((r,i)=>{
      if(!reduced&&(r.top>h+180||r.bottom<-150))return;
      const el=cards[i],edge=reduced?0:clamp((r.top-h*.62)/(h*.45)),out=reduced?0:clamp((h*.18-r.bottom)/(h*.26));
      const offset=innerWidth<620?(i%2?-1:1):Math.sign((r.left+r.right)*.5-innerWidth*.5);
      const slide=reduced?0:clamp((h-r.top)/(h+r.height))-.5;
      el.style.setProperty('--depth',edge-out*.75);
      el.style.setProperty('--splay',offset*(edge-out*.7));
      el.style.setProperty('--travel',slide*13+'%');
    });
    headings.forEach((top,i)=>{
      if(top<h+150&&top>-200||reduced){
        const f=reduced?0:1-ease(clamp((h-top)/(.48*h)));
        titles[i].style.transform=`perspective(1000px) rotateX(${f*-44}deg) translateY(${f*32}px)`;
      }
    });
    if(ar.top<h+80&&ar.bottom>-100||reduced){
      const entry=reduced?0:1-ease(clamp((h-ar.top)/h)),exit=reduced?0:clamp(-ar.top/(ar.height*.9));
      // Only the two canvas layers zoom. Labels, drag controls and the tour stay level.
      planet.style.transform=`translate(${9*entry}%,${-3*exit}%) scale(${1-.26*entry-.08*exit})`;
      atlas.style.setProperty('--lift-off',entry);
      atlas.style.setProperty('--stars-y',((entry-exit)*5)+'%');
    }
    if(pr.top<h+60&&pr.bottom>-60||reduced){
      const p=reduced?.5:clamp((h-pr.top)/(h+pr.height));
      polaroids.style.setProperty('--card-turn',((p-.5)*14)+'deg');
      polaroids.style.setProperty('--fan',reduced?1:ease(clamp((h-pr.top)/(.57*h))));
      polaroids.style.translate='0 '+((p-.5)*-6)+'%';
    }
    qs.forEach((top,i)=>{
      const q=reduced?1:ease(clamp((h-top)/(h*.27)));
      faqs[i].style.setProperty('--line-scale',q);
      faqs[i].style.setProperty('--faq-enter',1-q);
    });
    if(foot.top<h+40||reduced){
      const k=reduced?1:clamp((h-foot.top)/Math.max(1,foot.height));
      mast.style.scale=String(.84+k*.16);
      mast.style.rotate='x '+((1-k)*-38)+'deg';
    }
  }
  function request(){if(!ticking)ticking=requestAnimationFrame(update)}
  addEventListener('scroll',request,{passive:true});
  addEventListener('resize',request);
  addEventListener('hike:motion',request);
  new ResizeObserver(request).observe(document.body);
  refresh();
})();
