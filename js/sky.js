/* The foreground flight, cover typography and creator pass use no external assets. */
'use strict';
(() => {
  const $=s=>document.querySelector(s);
  const {sin,cos,PI,abs,max,min}=Math, tau=2*PI;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=$('#sky-life'),ctx=canvas.getContext('2d');
  const home=$('#home'),toggle=$('#motion-control'),pass=$('#pass'),flip=$('#flip');
  let w,h,ratio,active=true,t=0,last=0,raf=0,paused=media.matches;
  let aimX=0,aimY=0,panX=0,panY=0;
  function resize(){
    w=home.clientWidth;h=home.clientHeight;
    ratio=min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);draw();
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
  function glider(time){
    const mobile=w<670, phase=time*.149-.32, turn=.65+.72*sin(phase-.6);
    const distance=1+.45*cos(phase)+.12*sin(time*.5);
    const size=(mobile?min(w*.052,25):min(w*.027,49))*distance;
    const x=w*(mobile?.31+.19*sin(phase):.245+.152*sin(phase)) + panX*26;
    let y=h*(mobile?.387:.49)+size*.04+sin(time*.41)*h*.018+panY*18;
    y+=min(scrollY,h)*.25;
    const bank=-.18*cos(phase)-.09*sin(time*.65);
    const yaw=turn+.12*cos(time*.49), pitch=-.24+.13*sin(time*.38);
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
      const center=-.18+.155*u*u;
      const profile=[[-.26,.035],[-.07,-.044],[.14,-.072],[.277,-.034],[.31,.012],[.28,.068],[.14,.064],[-.26,.035]][k];
      return project([sin(a)*1.1,center+.285*(1-cos(a))+profile[1]*f+.106*u*u+belly,profile[0]*f-.16*u*u]);
    };
    for(let i=0;i<32;i++){
      const u=i/16-1,v=u+.0625;
      const tip=i<2||i>=30,stripe=i===3||i===4||i===27||i===28;
      for(let k=0;k<7;k++){
        const lit=.82+.14*cos(2.7*u+1.2)+.03*sin(i*6.8);
        const shade=[.9,1.12,1.06,1,.36,.74,.81][k]*lit;
        const base=tip?[25,43,55]:stripe||k===0&&i<10?[254,246,227]:[255,67,34];
        const rgb='rgb('+base.map(c=>Math.round(min(255,c*shade))).join(',')+')';
        const mid=(u+v)/2;
        face([cut(u,k),cut(mid,k,-.009),cut(v,k),cut(v,k+1),cut(mid,k+1,-.009),cut(u,k+1)],rgb,k===4?'#251c2080':rgb);
      }
    }
    // The pilot hangs below the wing with a delayed pendulum motion.
    const hang=.1*sin(phase+1.3)+.04*sin(time*1.2);
    const hip=project([hang,.99,-.02]),head=project([hang,.86,.035]);
    for(const side of [-1,1]){
      const riser=project([hang+side*.062,.78,.025]);
      for(let group=0;group<4;group++){
        const junction=project([side*(.115+group*.14)+hang*.4,.5+group*.054,.028]);
        line([riser,junction],'#1a202c90',max(.36,size*.009));
        for(let j=0;j<3;j++)line([junction,cut(side*(group*.245+j*.105+.035),6)],'#20283785',max(.31,size*.007));
      }
      line([hip,riser],'#141c28',max(.64,size*.022));
      line([hip,project([hang+side*.032,.98,.137]),project([hang+side*.055,1.095,.18])],'#13212c',max(1,size*.041));
      line([head,project([hang+side*.119,.903,0]),riser],'#14202a',max(.8,size*.032));
    }
    line([hip,project([hang,.918,-.057]),head],'#12202d',size*.13);
    line([hip,project([hang,.92,-.043])],'#a03620',size*.048);
    ctx.fillStyle='#101d29';ctx.beginPath();ctx.arc(head[0],head[1]-size*.045,size*.052,0,tau);ctx.fill();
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
      ctx.save();ctx.translate(x,y);ctx.rotate(-.11+.35*sin(a)+i*.04);
      ctx.scale(r*(.55+.45*abs(cos(a))),r);
      ctx.fillStyle='rgba(10,29,44,'+(.54+d*.36)+')';
      for(const sign of [1,-1]){
        ctx.beginPath();ctx.moveTo(0,.09);
        ctx.quadraticCurveTo(sign*.44,-.09+flap*.32,sign,-.26+flap*.65);
        ctx.quadraticCurveTo(sign*.61,-.26+flap*.26,sign*.36,-.22+flap*.24);
        ctx.lineTo(0,-.055);ctx.closePath();ctx.fill();
      }
      ctx.restore();
    }
  }
  function draw(){
    if(!w)return;
    ctx.clearRect(0,0,w,h);ctx.globalAlpha=max(0,min(1,1.15-scrollY/h*1.6));
    glider(t);flock(t);ctx.globalAlpha=1;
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
  new IntersectionObserver(items=>{active=items[0].isIntersecting;wake()}).observe(home);
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',wake);
  document.addEventListener('close',wake,true);
  resize();pause(paused);

  // Printable Code 128C for the twelve digits on the creator pass.
  const sequence=[105,20,25,1,10,37,29];
  const check=sequence.reduce((s,v,i)=>s+v*(i||1),0)%103;
  const widths='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
  let offset=10,paths='';
  for(const symbol of [...sequence,check,106]){
    [...widths[symbol]].forEach((v,i)=>{if(i%2===0)paths+='M'+offset+' 0h'+v+'v30h-'+v+'Z';offset+=Number(v)});
  }
  $('#barcode').setAttribute('viewBox','0 0 '+(offset+10)+' 30');
  $('#barcode').innerHTML='<path fill="#102f29" d="'+paths+'"/>';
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
