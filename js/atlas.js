/* Hike Planner's world atlas. The GPU and CPU backends use one spherical projection.
   All longitudes and latitudes are in radians during projection. */
'use strict';
(() => {
  const $=s=>document.querySelector(s),root=$('#atlas'),pane=$('#planet');
  let earth=$('.earth');const overlay=$('.airspace'),c=overlay.getContext('2d');
  const stars=$('.night-sky'),star=stars.getContext('2d');
  const {sin,cos,atan2,asin,sqrt,abs,min,max,PI}=Math,rad=PI/180;
  const clamp=(x,a=0,b=1)=>min(b,max(a,x));
  const ease=t=>t*t*(3-2*t),wrap=x=>atan2(sin(x),cos(x));
  const icon=n=>'<svg class="icon" aria-hidden="true"><use href="#i-'+n+'"/></svg>';
  const sites=[
    [46.60,11.72,'Follow the Seceda ridgeline above Val Gardena, where high pastures meet the pale limestone towers of northern Italy.'],
    [-49.33,-72.89,'Walk from El Chaltén through lenga forests to the blue glacial lakes below the Fitz Roy skyline.'],
    [63.42,-19.02,'Trace the south coast from the falls of Skógar to the sea stacks at Vík.'],
    [32.77,-16.89,'Climb from Atlantic coves to the shade of the island’s laurel forest.'],
    [28.40,83.69,'Follow the stone steps and terraced hills of the Annapurna foothills from one teahouse to the next.'],
    [57.64,-6.26,'Look out across the Sound of Raasay, then wander the folds of the Quiraing.']
  ];
  const order=[0,1,3,4,5,2];
  const coords=(lat,lng)=>[cos(lat)*sin(lng),sin(lat),cos(lat)*cos(lng)];
  const vectors=sites.map(([la,lo])=>coords(la*rad,lo*rad));
  const degree=(x,a,b)=>abs(x).toFixed(2)+'°'+(x<0?b:a);
  const choices=$('.world-choices'), autoBtn=$('#world-tour');
  choices.innerHTML=journeys.map((j,i)=>'<button data-place="'+i+'"><img loading="lazy" src="images/'+j.id+(i<3?'-small':'')+'.webp" alt=""><span>'+j.name+'</span></button>').join('');
  let idx=0,prev=1,lat=-.49,lon=-1.13,startLat=0,startLon=0,deltaLon=0,deltaLat=0;
  let frozen=false,busy=false,duration=3600,elapsed=0,time=0,show=0,clock=0,last=0,raf=0,visible=false;
  let drag=null,spin=0,tilt=0,auto=false,autoTime=0,route=[],spots=[],arrived=false;
  let w=0,h=0,cx=0,cy=0,R=0,dpr=1,loaded=false,playing=false;
  let still=document.documentElement.classList.contains('motion-still');
  let drawPlanet;
  const globeGL=()=>{
    const gl=earth.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:false});
    if(!gl)return null;
    const program=gl.createProgram();
    const shader=(type,source)=>{
      const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(program,s);
    };
    shader(gl.VERTEX_SHADER,'attribute vec2 pt; varying vec2 pos; void main(){pos=pt;gl_Position=vec4(pt,0.,1.);}');
    shader(gl.FRAGMENT_SHADER,`
      precision highp float;
      varying vec2 pos;
      uniform sampler2D land;
      uniform sampler2D weather;
      uniform float drift;
      uniform vec2 aim;
      const float PI=3.14159265359;
      void main(){
        float r=length(pos);
        float edge=max(0.,r-1.);
        if(r>1.0){gl_FragColor=vec4(0.55,0.76,1.0,0.0);return;}
        vec3 n=vec3(pos,sqrt(max(0.,1.-r*r)));
        float lat=asin(clamp(n.y*cos(aim.y)+n.z*sin(aim.y),-1.,1.));
        float lng=atan(n.x,n.z*cos(aim.y)-n.y*sin(aim.y))+aim.x;
        vec2 uv=vec2(fract(.5+lng/(2.*PI)),.5-lat/PI);
        vec3 tex=texture2D(land,uv).rgb;
        float clouds=texture2D(weather,vec2(fract(uv.x-drift),uv.y)).r;
        float shadows=texture2D(weather,vec2(fract(uv.x-drift-.0017),uv.y-.001)).r;
        vec3 light=normalize(vec3(-.78,.65,.65));
        float nl=dot(n,light);
        float day=smoothstep(-.16,.38,nl);
        float gloss=pow(max(0.,dot(n,normalize(light+vec3(0.,0.,1.)))),25.);
        vec3 color=tex*(1.-shadows*.26);
        color=mix(color,vec3(.95,.98,1.),clouds*.83);
        color+=gloss*max(0.,tex.b-tex.r)*.43;
        float illumination=clamp(nl*.57+.57,.07,1.15);
        color=color*illumination*mix(vec3(.16,.25,.4),vec3(1.),day);
        color+=vec3(.013,.027,.061)*(1.-day);
        vec2 cell=abs(fract(uv*vec2(24.,12.)+.5)-.5);
        float guide=1.-smoothstep(.0005,.005,min(cell.x,cell.y));
        color+=vec3(.70,.90,1.)*guide*.092;
        float air=pow(1.-n.z,2.65);
        color+=mix(vec3(.04,.16,.34),vec3(.42,.73,.97),smoothstep(-.38,.55,nl))*air;
        color+=vec3(.018,.038,.075)*pow(1.-n.z,.85);
        gl_FragColor=vec4(color,1.-smoothstep(.997,1.,r));
      }`);
    gl.linkProgram(program);gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'pt');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    const uni=key=>gl.getUniformLocation(program,key);
    textures.forEach((im,i)=>{
      const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
      gl.uniform1i(uni(i?'weather':'land'),i);
    });
    const aim=uni('aim'),drift=uni('drift');
    return ()=>{
      const size=Math.round(min(1500,R*2*dpr));
      if(earth.width!==size){earth.width=earth.height=size;gl.viewport(0,0,size,size)}
      gl.uniform2f(aim,lon,lat);gl.uniform1f(drift,clock*.00072%1);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    };
  };
  // A cached, shaded hemisphere for browsers that disable WebGL.
  function globeCPU(){
    const g=earth.getContext('2d'),tmp=document.createElement('canvas');
    tmp.width=1536;tmp.height=768;const a=tmp.getContext('2d',{willReadFrequently:true});
    const data=textures.map(im=>{a.drawImage(im,0,0,1536,768);return a.getImageData(0,0,1536,768).data});
    let img,grid;
    return ()=>{
      const n=Math.round(min(565,2*R*dpr));
      if(n!==earth.width||!img){
        earth.width=earth.height=n;img=g.createImageData(n,n);grid=[];
        for(let j=0;j<n;j++)for(let i=0;i<n;i++){
          const x=2*(i+.5)/n-1,y=1-2*(j+.5)/n,q=1-x*x-y*y;
          if(q<=0)continue;
          const z=sqrt(q),L=clamp(.56+.49*(-x*.85+y*.72+z*.71),.05,1.14),edge=(1-z)**2.5;
          grid.push(i+j*n,x,y,z,L,edge);
        }
        grid=new Float32Array(grid);
      }
      const out=img.data,co=cos(lat),si=sin(lat),off=(clock*1.1)|0;
      for(let f=0;f<grid.length;f+=6){
        const k=grid[f]*4,x=grid[f+1],y=grid[f+2],z=grid[f+3],light=grid[f+4],air=grid[f+5];
        const u=(((atan2(x,z*co-y*si)+lon)*244.46+768)%1536+1536)%1536|0;
        const v=clamp(384-asin(clamp(y*co+z*si,-1,1))*244.46,0,767)|0;
        const p=4*(v*1536+u),cloud=data[1][4*(v*1536+(u+1536-off%1536)%1536)]/315;
        for(let ch=0;ch<3;ch++)out[k+ch]=(data[0][p+ch]*(1-cloud)+cloud*242)*light+(75+ch*74)*air*(light+.1)+(1-light)*ch*8;
        out[k+3]=255;
      }
      g.putImageData(img,0,0);
    };
  }
  // Raised great-circle route in world space. The camera and the markers share
  // the same longitude and latitude, including during a manual drag.
  function arc(i,j){
    const a=vectors[i],b=vectors[j],theta=Math.acos(clamp(a.reduce((s,f,k)=>s+f*b[k],0),-1,1));
    if(theta<.001)return [];
    return Array.from({length:161},(_,n)=>{
      const t=n/160,k=(1+min(.265,theta*.22)*sin(t*PI))/sin(theta);
      return a.map((f,p)=>(f*sin(theta*(1-t))+b[p]*sin(theta*t))*k);
    });
  }
  function project([a,b,d]){
    const x=cos(lon)*a-sin(lon)*d,z=sin(lon)*a+cos(lon)*d;
    const y=b*cos(lat)-z*sin(lat),front=b*sin(lat)+z*cos(lat);
    return [cx+x*R,cy-y*R,front,front>0||(x*x+y*y>1.002&&front>-.38)];
  }
  function choose(n,instant=false){
    frozen=false;
    if(n!==idx){prev=idx;idx=n}
    const j=journeys[idx],[la,lo,copy]=sites[idx];
    const heading=$('#atlas-title');
    heading.textContent=j.name;
    $('#coordinates').textContent=degree(la,'N','S')+'  /  '+degree(lo,'E','W');
    $('#atlas-text').textContent=copy;
    $('#open-atlas-route').dataset.journey=j.id;
    [...choices.children].forEach((b,i)=>b.setAttribute('aria-pressed',idx===i));
    startLat=lat;startLon=lon;
    deltaLat=la*rad*.81-lat;deltaLon=wrap(lo*rad-.11-lon);
    duration=2300+min(2.1,abs(deltaLon)+abs(deltaLat))*680;
    elapsed=0;spin=tilt=0;busy=!instant&&!still;autoTime=0;
    if(!busy){lat+=deltaLat;lon+=deltaLon;elapsed=duration}
    else $('.atlas-focus').animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.75,.19,1)'});
    route=arc(prev,idx);wake();
  }
  function plane(x,y,angle,t){
    c.save();c.translate(x,y);c.rotate(angle+PI*.5);
    const s=(w<550?.65:1)*(.87+.18*sin(t*PI));c.scale(s,s);
    c.shadowColor='rgba(0,12,27,.68)';c.shadowBlur=6;c.shadowOffsetY=4;
    c.fillStyle='#fcfefa';c.beginPath();
    c.moveTo(0,-17);c.bezierCurveTo(3,-16,2.4,-11,2.5,-5);c.lineTo(16,4);c.lineTo(16,6.5);c.lineTo(2,3.3);
    c.lineTo(1.45,11);c.lineTo(6,14);c.lineTo(6,15.5);c.lineTo(0,14);c.lineTo(-6,15.5);c.lineTo(-6,14);c.lineTo(-1.45,11);
    c.lineTo(-2,3.3);c.lineTo(-16,6.5);c.lineTo(-16,4);c.lineTo(-2.5,-5);c.bezierCurveTo(-2.4,-11,-3,-16,0,-17);c.fill();
    c.shadowBlur=0;c.shadowOffsetY=0;c.fillStyle='#b3cadd';c.beginPath();c.moveTo(0,-16);c.lineTo(2,-4);c.lineTo(16,5.5);c.lineTo(2,3);c.lineTo(0,13);c.fill();
    c.restore();
  }
  function draw(){
    if(!loaded||!R)return;
    if(globeBackend||busy||drag||abs(spin)+abs(tilt)>.00005||!playing||time%9===0)drawPlanet();
    c.clearRect(0,0,w,h);
    const points=route.map(project);
    const q=clamp(elapsed/duration);
    const k=floorRoute(q);
    function path(end,color,dash){
      let drawing=false;
      c.beginPath();
      for(let i=0;i<=end;i++){
        const [x,y,z,v]=points[i];
        if(!v){drawing=false;continue}
        if(!drawing)c.moveTo(x,y);else c.lineTo(x,y);
        drawing=true;
      }
      c.setLineDash(dash);c.lineWidth=1.7;c.strokeStyle=color;c.stroke();c.setLineDash([]);
    }
    if(points.length){
      path(160,'rgba(255,255,255,.64)',[3,6]);path(k,'#ff926d',[]);
      if(points[k][3]&&q<.992){
        const [x,y]=points[k],[x0,y0]=points[max(0,k-1)];
        plane(x,y,atan2(y-y0,x-x0),q);
      }
    }
    const dot=(x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=col;c.fill()};
    spots=vectors.map(project);
    spots.forEach(([x,y,z],i)=>{
      if(z<.055||i===idx)return;
      dot(x,y,5,'rgba(6,20,34,.62)');dot(x,y,3.4,'white');
    });
    const [x,y,z]=spots[idx];
    if(z>.05){
      const wave=(clock*.52)%1;
      c.strokeStyle='rgba(255,255,255,'+((1-wave)*.72)+')';c.lineWidth=1.25;
      c.beginPath();c.arc(x,y,9+wave*17,0,2*PI);c.stroke();
      dot(x,y,8,'#fefdfa');dot(x,y,5.2,'#de4f27');
      const dir=x>w*.69?-1:1;
      const ex=x+dir*max(26,R*.155),ey=y-max(29,R*.16);
      if(ey>23){
        c.strokeStyle='#ffffffd4';c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.lineTo(ex+dir*12,ey);c.stroke();
        c.font='700 '+(w<540?13:16)+'px DM, sans-serif';c.textAlign=dir===1?'left':'right';c.textBaseline='middle';
        c.shadowColor='#06152c';c.shadowBlur=6;c.fillStyle='white';c.fillText(journeys[idx].name,ex+dir*17,ey);c.shadowBlur=0;
      }
    }
  }
  function floorRoute(q){return clamp(Math.floor(q*160),1,160)}
  function resize(){
    w=pane.clientWidth;h=pane.clientHeight;dpr=min(2,devicePixelRatio||1);
    overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr);c.setTransform(dpr,0,0,dpr,0,0);
    cx=w*.5;cy=h*.5;R=min(w*.396,h*.425);
    earth.style.width=earth.style.height=2*R+'px';
    const sw=root.clientWidth,sh=root.clientHeight;
    stars.width=sw*dpr;stars.height=sh*dpr;star.setTransform(dpr,0,0,dpr,0,0);
    let seed=847;
    const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
    for(let ix=0;ix<sw*sh*.00078;ix++){
      const sx=rnd()*sw,sy=rnd()*sh;
      star.beginPath();star.arc(sx,sy,.2+.9*rnd()**3,0,PI*2);
      star.fillStyle='rgba(204,226,255,'+(.12+rnd()*.69)+')';star.fill();
    }
    playing=false;draw();wake();
  }
  function tour(value){
    auto=value;autoTime=0;
    autoBtn.innerHTML=icon(auto?'pause':'play')+(auto?'Pause tour':'Play world tour');
    if(auto)wake();
  }
  function update(now){
    raf=0;if(!visible||!loaded||document.hidden||document.querySelector('dialog[open]')){last=0;return}
    const interval=globeBackend?29:(busy||drag||abs(spin)>.001?34:64);
    if(last&&now-last<interval){wake();return}
    const dt=last?min(160,now-last):16;last=now;time++;playing=true;
    if(frozen)return;
    if(!still)clock+=dt/1000;
    if(busy){
      elapsed=min(duration,elapsed+dt);
      const u=elapsed/duration,g=ease(u);
      lat=startLat+deltaLat*g+.09*sin(PI*u);lon=startLon+deltaLon*g;
      if(elapsed===duration){busy=false;playing=false}
    }else if(!drag){
      if(abs(spin)+abs(tilt)>.00005){
        lon+=spin;lat=clamp(lat+tilt,-1.54,1.54);spin*=.9;tilt*=.89;
      }
      if(auto&&(autoTime+=dt)>2350)choose(order[(order.indexOf(idx)+1)%order.length]);
    }
    draw();if(!still||busy||auto||abs(spin)>.0001)wake();
  }
  function wake(){if(visible&&loaded&&!raf&&!document.hidden)raf=requestAnimationFrame(update)}
  const textures=atlasMaps.map(src=>{const image=new Image();image.src=src;return image});
  let globeBackend;
  async function load(){
    if(arrived)return;
    arrived=true;
    await Promise.all(textures.map(i=>i.decode()));
    try{globeBackend=globeGL()}catch(e){
      const copy=earth.cloneNode();earth.replaceWith(copy);earth=copy;
    }
    drawPlanet=globeBackend||globeCPU();
    loaded=true;resize();choose(0,still);
  }
  new IntersectionObserver(items=>{
    visible=items[0].isIntersecting;
    if(visible){load();wake()}else {last=0;frozen=false;tour(false)}
  },{rootMargin:'90px'}).observe(root);
  document.addEventListener('visibilitychange',wake);
  document.addEventListener('close',wake,true);
  window.addEventListener('resize',resize);
  window.addEventListener('hike:motion',e=>{
    still=e.detail.paused;
    if(still){tour(false);spin=tilt=0;choose(idx,true);playing=false;draw()}
    wake();
  });
  choices.addEventListener('click',e=>{const b=e.target.closest('[data-place]');if(b){tour(false);choose(+b.dataset.place)}});
  autoBtn.onclick=()=>{
    if(auto){tour(false);frozen=true;autoBtn.innerHTML=icon('play')+'Resume tour'}
    else if(frozen){frozen=false;last=0;tour(true)}
    else{tour(true);choose(order[(order.indexOf(idx)+1)%order.length])}
  };
  $('.globe-home').onclick=()=>{tour(false);choose(idx)};
  pane.onpointerdown=e=>{
    if(e.button!==0||e.target.closest('button'))return;
    const r=pane.getBoundingClientRect();
    drag={x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,sx:w/Math.max(r.width,1),sy:h/Math.max(r.height,1),travel:0};
    spin=tilt=0;tour(false);frozen=false;busy=false;elapsed=duration;pane.setPointerCapture(e.pointerId);
  };
  pane.onpointermove=e=>{
    if(!drag)return;
    const dx=e.clientX-drag.lx,dy=e.clientY-drag.ly;
    drag.travel+=abs(dx)+abs(dy);
    spin=-dx*drag.sx/max(35,R);tilt=dy*drag.sy/max(35,R);lon+=spin;lat=clamp(lat+tilt,-1.54,1.54);
    drag.lx=e.clientX;drag.ly=e.clientY;
    if(still){playing=false;draw()}else wake();
  };
  pane.onpointerup=e=>{
    if(!drag)return;
    const {travel}=drag;drag=null;
    const bounds=pane.getBoundingClientRect();
    if(travel<7){
      const hit=spots.findIndex(([x,y,z])=>z>0&&Math.hypot(x*bounds.width/w+bounds.left-e.clientX,y*bounds.height/h+bounds.top-e.clientY)<16);
      if(hit>=0)choose(hit);
    }
    if(still)spin=tilt=0;
    wake();
  };
  pane.onpointercancel=()=>{drag=null;spin=tilt=0};
  choose(0,true);
})();
