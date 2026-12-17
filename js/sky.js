/* The foreground flight, cover typography and creator pass use no external assets. */
'use strict';
(() => {
  const $=s=>document.querySelector(s);
  const {sin,cos,PI,abs,max,min}=Math, tau=2*PI;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=$('#sky-life'),birds=canvas.getContext('2d');
  // A square backing store keeps the pilot and the wing at one aspect ratio
  // regardless of page width, zoom, scrolling or mobile browser chrome.
  const wing=$('#paraglider'),ctx=wing.getContext('2d');
  ctx.setTransform(2,0,0,2,0,0);
  const home=$('#home'),toggle=$('#motion-control'),pass=$('#pass'),flip=$('#flip');
  let w,h,ratio,active=true,t=0,last=0,raf=0,paused=media.matches;
  let aimX=0,aimY=0,panX=0,panY=0;
  function resize(){
    w=home.clientWidth;h=home.clientHeight;
    ratio=min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    birds.setTransform(ratio,0,0,ratio,0,0);draw();
  }
  function pause(value){
    paused=value;
    document.documentElement.classList.toggle('motion-still',paused);
    toggle.title=paused?'Resume automatic animation':'Pause automatic animation';
    toggle.setAttribute('aria-label',toggle.title);
    toggle.querySelector('use').setAttribute('href',paused?'#i-play':'#i-pause');
    window.dispatchEvent(new CustomEvent('hike:motion',{detail:{paused}}));
    if(paused){aimX=aimY=panX=panY=0;moveScene();draw()}else wake();
  }
  media.addEventListener('change',()=>pause(media.matches));
  toggle.addEventListener('click',()=>pause(!paused));
  home.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch'||paused)return;
    aimX=e.clientX/w-.5;aimY=e.clientY/h-.5;
  });
  home.addEventListener('pointerleave',()=>{aimX=aimY=0});
  function moveScene(){
    home.style.setProperty('--drift-x',panX*12+'px');
    home.style.setProperty('--drift-y',panY*7+'px');
    home.style.setProperty('--type-x',panX*-20+'px');
    home.style.setProperty('--type-y',panY*-10+'px');
  }
  // Inflated wing cross-sections share a curved span. Each fabric cell has a
  // bowed leading edge, a shaded intake and a narrowing trailing edge.
  function glider(time,scroll){
    const mobile=w<670, phase=time*.184-.48;
    // Keep the glider in a three-quarter view even on the return leg.
    const distance=1+.115*cos(phase)+.052*sin(time*.56);
    const reach=mobile?max(34,min(w*.096,48)):max(48,min(w*.047,h*.083,82));
    const size=reach*distance;
    const center=w*(mobile?.32+.15*sin(phase):.27+.142*sin(phase))+panX*18;
    const targetX=max(size*1.34+9,min(w-size*1.34-9,center));
    const skyLevel=mobile?.395:(w<h?.46:.496);
    const targetY=h*skyLevel+sin(time*.42)*h*.012+panY*10+scroll*.735;
    // All positioning is by translation. The projection is local to the small canvas.
    const x=128,y=81;
    wing.style.transform='translate3d('+(targetX-x).toFixed(2)+'px,'+(targetY-y).toFixed(2)+'px,0)';
    const bank=-.129*cos(phase)-.055*sin(time*.65);
    const yaw=.34+.30*sin(phase-.6)+.085*cos(time*.43);
    const pitch=-.36+.064*sin(time*.38);
    const sy=sin(yaw),cy=cos(yaw),sb=sin(bank),cb=cos(bank),st=sin(pitch),ct=cos(pitch);
    const project=([a,b,c])=>{
      const X=a*cy+c*sy,Z=c*cy-a*sy;
      const Y=b*ct-Z*st,z=Z*ct+b*st,k=size*5.2/(5.2-z);
      return [x+(X*cb-Y*sb)*k,y+(X*sb+Y*cb)*k,z];
    };
    function line(ps,col,n){
      ctx.beginPath();ps.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));
      ctx.lineJoin=ctx.lineCap='round';ctx.strokeStyle=col;ctx.lineWidth=n;ctx.stroke();
    }
    const faces=[];
    function face(ps,color,edge){
      faces.push([ps,ps.reduce((a,p)=>a+p[2],0)/ps.length,color,edge]);
    }
    const cut=(u,k,belly=0)=>{
      const a=u*1.23;
      const f=1-u*u*.47;
      const center=-.20+.18*u*u;
      const profile=[[-.27,.047],[-.07,-.07],[.14,-.096],[.277,-.061],[.31,.021],[.28,.103],[.14,.093],[-.27,.047]][k];
      return project([sin(a)*1.1,center+.338*(1-cos(a))+profile[1]*f+.106*u*u+belly,profile[0]*f-.16*u*u]);
    };
    for(let i=0;i<32;i++){
      const u=i/16-1,v=u+.0625;
      const tip=i<2||i>=30,stripe=i===3||i===4||i===27||i===28;
      for(let k=0;k<7;k++){
        const lit=.89+.1*cos(2.7*u+1.2)+.025*sin(i*6.8);
        const shade=[.9,1.12,1.06,1,.36,.74,.81][k]*lit;
        const base=tip?[25,43,55]:stripe||k===0&&i<10?[254,246,227]:[255,67,34];
        const rgb='rgb('+base.map(c=>Math.round(min(255,c*shade))).join(',')+')';
        const mid=(u+v)/2;
        face([cut(u,k),cut(mid,k,-.009),cut(v,k),cut(v,k+1),cut(mid,k+1,-.009),cut(u,k+1)],rgb,k===4?'#251c2080':rgb);
      }
    }
    // Both riser groups meet the harness. Knees, boots and the helmet
    // stay visible when the pilot banks toward the camera.
    const hang=.082*sin(phase+1.3)+.027*sin(time*1.12);
    const seat=project([hang,1.04,-.025]),shoulder=project([hang,.885,.025]);
    const head=project([hang,.79,.045]);
    const drawDisc=([a,b],radius,fill)=>{
      ctx.fillStyle=fill;ctx.beginPath();ctx.arc(a,b,radius,0,tau);ctx.fill();
    };
    for(const side of [-1,1]){
      const riser=project([hang+side*.095,.755,.04]);
      for(let group=0;group<4;group++){
        const junction=project([side*(.135+group*.157)+hang*.36,.46+group*.072,.032]);
        line([riser,junction],'#112531db',max(.63,size*.012));
        for(let j=0;j<3;j++)
          line([junction,cut(side*(group*.245+j*.105+.035),6)],'#14222cbb',max(.48,size*.008));
      }
      line([seat,riser],'#1a2632',max(1.1,size*.025));
      const elbow=project([hang+side*.136,.921,.032]);
      line([shoulder,elbow,riser],'#122333',max(1.5,size*.058));
      line([shoulder,elbow],'#f24f25',max(1.1,size*.039));
      drawDisc(riser,size*.024,'#0f1a23');
      const knee=project([hang+side*.067,1.014,.174+side*.023]);
      const foot=project([hang+side*.097,1.19+side*.027,.218]);
      const toe=project([hang+side*.105,1.195+side*.027,.301]);
      line([seat,knee,foot],'#142432',size*.066);
      line([foot,toe],'#0c1821',size*.08);
      line([knee,foot],'#294258',size*.024);
    }
    line([seat,project([hang-.058,.96,-.057]),shoulder],'#081a25',size*.218);
    line([seat,project([hang+.015,.922,-.035]),shoulder],'#d74422',size*.131);
    line([seat,project([hang-.044,.939,-.028]),shoulder],'#183449',size*.101);
    line([seat,project([hang,.93,.065])],'#101a22',size*.028);
    drawDisc(head,size*.081,'#081b28');
    drawDisc([head[0],head[1]-size*.022],size*.068,'#ff6c3e');
    drawDisc([head[0]+size*.02,head[1]+size*.019],size*.053,'#102632');
    line([[head[0]-.036*size,head[1]-.058*size],[head[0]+.018*size,head[1]-.072*size]],'#fff3dc',max(.7,size*.016));
    faces.sort((a,b)=>a[1]-b[1]);
    for(const [pts,z,color,edge] of faces){
      ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a,b):ctx.moveTo(a,b));
      ctx.closePath();ctx.fillStyle=color;ctx.fill();
      ctx.lineWidth=.55;ctx.strokeStyle=edge;ctx.stroke();
    }
    for(let i=0;i<=32;i++){
      const u=i/16-1;
      line([cut(u,1),cut(u,3),cut(u,5)],'#340a162b',.32);
    }
  }
  // A few distant birds in a thermal. The outer wing follows each beat late.
  function flock(time){
    const compact=w<670;
    for(let i=0;i<6;i++){
      const a=time*.21+i*.88, d=.5+.45*cos(a);
      const x=w*(.78+.1*sin(a)+i*.012)+panX*14;
      const y=h*((compact?.152:.178)+.016*cos(a)+i*.004)+panY*8+scrollY*.23;
      const r=(compact?3.3:5.3)*(1+.7*d);
      const flap=sin(time*5+i)*Math.pow(max(0,sin(.81*time+i)),4);
      birds.save();birds.translate(x,y);birds.rotate(-.11+.35*sin(a)+i*.04);
      birds.scale(r*(.55+.45*abs(cos(a))),r);
      birds.fillStyle='rgba(10,29,44,'+(.54+d*.36)+')';
      for(const sign of [1,-1]){
        birds.beginPath();birds.moveTo(0,.09);
        birds.quadraticCurveTo(sign*.44,-.09+flap*.32,sign,-.26+flap*.65);
        birds.quadraticCurveTo(sign*.61,-.26+flap*.26,sign*.36,-.22+flap*.24);
        birds.lineTo(0,-.055);birds.closePath();birds.fill();
      }
      birds.restore();
    }
  }
  function draw(){
    if(!w||!h)return;
    const scroll=max(0,min(scrollY,h)), p=scroll/h;
    birds.clearRect(0,0,w,h);
    birds.globalAlpha=max(0,min(1,1.15-p*1.6));
    if(birds.globalAlpha)flock(t);
    const visibility=max(0,min(1,(.345-p)/.128));
    wing.style.opacity=String(visibility);
    if(visibility){
      ctx.clearRect(0,0,256,256);
      glider(t,scroll);
    }
  }
  function frame(now){
    raf=0;
    if(!active||paused||document.hidden||document.querySelector('dialog[open]')){last=0;return}
    if(now-last>22){
      const dt=min(.055,(now-last)/1000);
      if(last)t+=dt;
      last=now;
      if(abs(panX-aimX)+abs(panY-aimY)>.00045){
        panX+=(aimX-panX)*.093;panY+=(aimY-panY)*.093;moveScene();
      }
      draw();
    }
    wake();
  }
  function wake(){if(!raf&&active&&!paused&&!document.hidden)raf=requestAnimationFrame(frame)}
  new IntersectionObserver(items=>{active=items[0].isIntersecting;if(active&&paused)draw();wake()}).observe(home);
  new ResizeObserver(()=>{
    if(home.clientWidth!==w||home.clientHeight!==h)resize();
  }).observe(home);
  window.addEventListener('resize',resize);
  window.addEventListener('scroll',()=>{if(paused&&active)draw()},{passive:true});
  document.addEventListener('visibilitychange',wake);
  document.addEventListener('close',wake,true);
  resize();pause(paused);

  $('#creator').onclick=()=>{flip.setAttribute('aria-pressed','false');pass.showModal()};
  flip.onclick=()=>flip.setAttribute('aria-pressed',flip.getAttribute('aria-pressed')!=='true');
  $('#pass-close').onclick=()=>pass.close();
  pass.addEventListener('click',e=>{if(e.target===pass)pass.close()});
  const inner=$('.pass-inner');
  inner.onpointermove=e=>{
    if(paused||e.pointerType!=='mouse')return;
    const bounds=inner.getBoundingClientRect(),u=(e.clientX-bounds.left)/bounds.width,v=(e.clientY-bounds.top)/bounds.height;
    inner.style.setProperty('--pitch',(v-.5)*-19+'deg');inner.style.setProperty('--yaw',(u-.5)*23+'deg');
    inner.style.setProperty('--shine',u*100+'%');
  };
  inner.onpointerleave=()=>inner.removeAttribute('style');
})();
