/* A small 3D terrain renderer. No network requests, models or third-party runtime.
   A height mesh is lit once. The camera projects the mesh and route through the
   same perspective transform. Canvas 2D is also supported on non-WebGL devices. */
'use strict';
function createTerrain(host, model, trail, flag, region=0) {
  const events=new AbortController(), listeners={signal:events.signal};
  let night=false,touring=false;
  const clamp = (x, lo=0, hi=1) => Math.min(hi,Math.max(lo,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const {sin,cos,abs,exp,pow,sqrt} = Math;
  const gl = model.getContext('webgl', {antialias:true,alpha:true,premultipliedAlpha:false});
  const fallback = !gl && model.getContext('2d');
  const ink = trail.getContext('2d');
  let seed=41827+region*2431;
  function random(){seed=seed*16807%2147483647;return seed/2147483647;}
  const randoms=Float32Array.from({length:65536},random);
  function noise(x,y){
    const i=Math.floor(x), j=Math.floor(y);
    const f=x-i,g=y-j,s=f*f*(3-2*f),t=g*g*(3-2*g);
    const k=(i+256*j)&65535;
    return mix(mix(randoms[k],randoms[(k+1)&65535],s),mix(randoms[(k+256)&65535],randoms[(k+257)&65535],s),t);
  }
  const peaks=[[-.82,-.3,.41,.44,.48],[-.61,-.57,.7,.47,.52],[-.33,-.52,.56,.42,.61],
    [-.07,-.25,.88,.62,.6],[.14,-.36,.78,.42,.5],[.47,-.55,.67,.45,.52],
    [.68,-.22,.58,.43,.58],[.92,-.04,.38,.43,.55],[-.85,.38,.2,.46,.59],[.24,.42,.15,.54,.51]];
  if(region===1)peaks.forEach((p,i)=>{p[0]*=.88;p[2]*=1.11;p[3]*=.77});
  if(region===2)peaks.forEach((p,i)=>{p[0]+=.23;p[2]*=.64;p[3]*=1.54;p[4]*=1.1});
  // Terraced island, high snow ridge and a coastal plateau.
  const coast=region===2||region===3||region===5;
  if(region===3)peaks.forEach((p,i)=>{p[0]*=.94;p[1]+=.08;p[2]*=.86;p[3]*=1.14});
  if(region===4)peaks.forEach((p,i)=>{p[1]-=.065;p[2]*=1.15;p[3]*=.84;p[4]*=1.22});
  if(region===5)peaks.forEach((p,i)=>{p[1]-=.12;p[2]*=.58;p[3]*=1.48;p[4]*=1.1});
  function altitude(x,z) {
    let y=.045;
    const a=x+.15*(noise(x*4+24,z*4+5)-.5),b=z+.14*(noise(x*3+6,z*4+20)-.5);
    for(const [px,pz,h,w,d] of peaks){
      const dx=(a-px)/w,dz=(b-pz)/d;
      y=Math.max(y,h*pow(Math.max(0,1-sqrt(dx*dx+dz*dz)*.87),1.32));
    }
    let detail=0,frequency=3,factor=.175;
    for(let i=0;i<6;i++){
      detail+=factor*(.66-abs(noise(frequency*x+15,frequency*z+39)*2-1));
      factor*=.54;frequency*=2.1;
    }
    let height=.025+y+detail*(.43+y*1.24)+.035*(sin(x*6+z*4)+1);
    if(region===1)height-=.46*exp(-(((x+.24)/.49)**2+((z-.75)/.16)**2));
    if(region===2)height-=clamp((z-.6-.085*sin(x*3))/.26)*.56;
    if(region===3){
      height-=clamp((z-.54-.17*sin(x*4))/.28)*.48;
      height-=clamp((Math.abs(x)-1.05+z*.075)/.17)*.35;
    }
    if(region===4)height+=.05*exp(-((z+.4)**2)*4);
    if(region===5){
      height=.03+Math.min(height*.94,.397)+.032*detail;
      height-=clamp((z-.46-.13*cos(x*5))/.32)*.42;
    }
    return Math.max(.03,height);
  }

  const nx=gl?224:112,nz=gl?180:90,step=2.26/nx;
  const count=(nx+1)*(nz+1), heights=new Float32Array(count);
  const index=(a,b)=>clamp(a,0,nx)+clamp(b,0,nz)*(nx+1);
  const positions=[],colors=[],triangles=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const x=i*step-1.13,z=j*step-nz*step/2;
    const h=altitude(x,z);
    heights[index(i,j)]=h;
    positions.push(x,h,z);
    if(i<nx&&j<nz) {
      const v=index(i,j),k=v+nx+1;
      triangles.push(v,v+1,k,k,v+1,k+1);
    }
  }
  // North-west light, cast shadows, slope-dependent rock and contour bands.
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
    const k=index(i,j),h=heights[k],x=positions[3*k],z=positions[3*k+2];
    const sx=(heights[index(i+1,j)]-heights[index(i-1,j)])/(2*step);
    const sz=(heights[index(i,j+1)]-heights[index(i,j-1)])/(2*step);
    const normal=1/sqrt(1+sx*sx+sz*sz);
    let light=clamp((sx*.78+.64-sz*.31)*normal);
    let shade=1;
    for(let n=2;n<Math.min(64,i);n+=2){
      const test=heights[index(i-n,j+Math.round(n*.36))]-h-n*step*.72;
      if(test>.01){shade=.36;break}
    }
    const stone=clamp((h-.25)*4.1+(1-normal)*1.1-.16);
    const snow=coast?0:clamp((h-(region?.52:.64))*5+normal*.4+(noise(x*38+10,z*38)-.5)*.4);
    const water=h<.031;
    const surf=water?clamp((heights[index(i+1,j-2)]-.03)*18):0;
    const pine=clamp(h*4+random()*.15);
    const c=region===1?[mix(82,186,pine),mix(65,93,pine),mix(56,60,pine)]:region===3?[mix(24,86,pine),mix(99,160,pine),mix(73,86,pine)]:region===5?[mix(65,132,pine),mix(93,139,pine),mix(71,61,pine)]:region===2?[mix(35,125,pine),mix(54,150,pine),mix(53,71,pine)]:[mix(37,122,pine),mix(93,153,pine),mix(74,93,pine)];
    const occlusion=clamp((h-heights[index(i-3,j-3)])*3+.9,.58,1);
    for(let q=0;q<3;q++){
      if(water){
        const sea=(coast?[14,75,99]:[38,150,175])[q]+random()*14;
        colors.push(mix(sea,235,surf*.79)/255);continue;
      }
      let base=mix(c[q],(coast?[76,84,82]:[151,149,145])[q],stone);
      base=mix(base,[244,246,238][q],snow);
      const value=base*(.49+light*shade*.84)*occlusion+(q===2?15:7)*(1-light*shade);
      colors.push(clamp((value+(h*22%1<.064?14:0))/255));
    }
  }
  function wall(ids,brightness){
    let prev;
    for(const id of ids){
      const v=positions.length/3;
      const x=positions[id*3], y=positions[id*3+1],z=positions[id*3+2];
      positions.push(x,y,z,x,-.105,z);
      colors.push(.17*brightness,.25*brightness,.21*brightness,.07,.135,.115);
      if(prev!==undefined) triangles.push(prev,prev+1,v,v,prev+1,v+1);
      prev=v;
    }
  }
  const range=n=>Array.from({length:n+1},(_,i)=>i);
  wall(range(nx).map(i=>index(i,nz)),1.13);
  wall(range(nx).map(i=>index(i,0)),.8);
  wall(range(nz).map(j=>index(0,j)),1.4);
  wall(range(nz).map(j=>index(nx,j)),.9);
  // All miniature scenery is part of the same depth-tested mesh as the mountains.
  const windows=[];
  const point=(x,y,z,rgb)=>{
    const k=positions.length/3;
    positions.push(x,y,z);colors.push(...rgb);return k;
  };
  function cone(x,y,z,r,h,color){
    const top=point(x,y+h,z,color.map(v=>v*1.32));
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      point(x+cos(a)*r,y,z+sin(a)*r,color.map(v=>v*(.75-.43*cos(a))));
      triangles.push(top,top+1+j,top+1+(j+1)%6);
    }
  }
  function lodge(x,z,m){
    const roof=altitude(x,z)+.041*m,r=.037*m,deep=.031*m;
    const wall=[.89,.845,.75],roofColor=[.66,.18,.10],shade=[.48,.13,.06];
    const v=point(x-r,roof-.082*m,z+deep,wall);
    for(const dz of [deep,-deep]){
      const side=dz===deep?wall:[.61,.56,.47];
      if(dz<0)point(x-r,roof-.082*m,z+dz,side);
      point(x+r,roof-.082*m,z+dz,side);point(x+r,roof,z+dz,side);point(x-r,roof,z+dz,side);
      point(x,roof+.026*m,z+dz,side);
    }
    for(const f of [[0,1,2],[0,2,3],[2,3,4],[5,6,7],[5,7,8],[7,8,9],[0,3,8],[8,5,0],[1,2,7],[1,7,6]])triangles.push(...f.map(i=>i+v));
    for(const side of [-1,1]){
      const color=side<0?roofColor:shade;
      const ix=point(x,roof+.029*m,z+deep*1.23,color);
      point(x+r*1.22*side,roof-.004*m,z+deep*1.23,color);
      point(x+r*1.22*side,roof-.004*m,z-deep*1.23,color);
      point(x,roof+.029*m,z-deep*1.23,color);
      triangles.push(ix,ix+1,ix+2,ix,ix+2,ix+3);
    }
    for(const span of [-.018,.018]){
      const l=x+span*m,d=z+deep+.001,c=[.11,.18,.19],i=point(l-.005*m,roof-.01*m,d,c);
      point(l+.005*m,roof-.01*m,d,c);point(l+.005*m,roof-.022*m,d,c);point(l-.005*m,roof-.022*m,d,c);
      triangles.push(i,i+1,i+2,i,i+2,i+3);windows.push([l,roof-.016*m,d]);
    }
  }
  const cabins=coast?[[-.58,.37,.96],[.65,.32,.83]]:[[-.81,.68,1.05],[.57,.51,1],[.7,.54,.73],[.49,.61,.69],[-.54,.15,.77]];
  for(const spot of cabins)lodge(...spot);
  for(let n=0;n<(region===2||region===5?92:region===3?720:1450);n++){
    const x=random()*2.20-1.10,z=random()*1.69-.82,h=altitude(x,z);
    if(h<.056||h>.34||z<-.13||noise(x*5+14,z*7+6)<.38||positions.length/3>64600)continue;
    if(cabins.some(([a,b])=>Math.hypot(a-x,b-z)<.065))continue;
    if(abs(altitude(x+.017,z)-h)>.036)continue;
    const m=.032+.064*random(),rgb=region===1?[.43+random()*.3,.18,.075]:[.058,.205+.086*random(),.145];
    cone(x,h-.01,z,m*.224,m*.86,rgb);
    cone(x,h+m*.24,z,m*.173,m*.78,rgb.map(v=>v*1.18));
  }
  const world=new Float32Array(positions), tint=new Float32Array(colors);
  const faces=new Uint16Array(triangles), projected=new Float32Array(world.length);
  let positionBuffer,cameraUniform,viewUniform;
  if(gl){
    const program=gl.createProgram();
    function shader(type,code){
      const s=gl.createShader(type);
      gl.shaderSource(s,code);gl.compileShader(s);gl.attachShader(program,s);
    }
    shader(gl.VERTEX_SHADER,`
      attribute vec3 pos; attribute vec3 color;
      varying vec3 shade; varying float height;
      uniform vec4 cam; uniform vec4 view;
      void main(){
        float x=pos.x*cam.x-pos.z*cam.y;
        float z=pos.x*cam.y+pos.z*cam.x;
        float y=pos.y*cam.z-z*cam.w;
        float depth=pos.y*cam.w+z*cam.z;
        float perspective=1.-depth*.112;
        gl_Position=vec4(view.xy+vec2(x,y)*view.zw/perspective,-depth*.38,1.);
        shade=color; height=pos.y;
      }`);
    shader(gl.FRAGMENT_SHADER,`
      precision mediump float; varying vec3 shade;varying float height;
      void main(){
        float bands=smoothstep(.935,1.,fract(height*28.));
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec3 paint=shade+vec3((grain-.5)*.036+bands*.033);
        gl_FragColor=vec4(paint,1.);
      }`);
    gl.linkProgram(program);gl.useProgram(program);
    cameraUniform=gl.getUniformLocation(program,'cam');
    viewUniform=gl.getUniformLocation(program,'view');
    function attribute(name){
      const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
      const loc=gl.getAttribLocation(program,name);
      gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(loc);
      return buf;
    }
    attribute('color');gl.bufferData(gl.ARRAY_BUFFER,tint,gl.STATIC_DRAW);
    positionBuffer=attribute('pos');gl.bufferData(gl.ARRAY_BUFFER,world,gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  }
  let pixels,depth;
  // Barycentric rasterization keeps the 3D view functional without GPU support.
  function software(){
    const w=model.width,h=model.height, bytes=pixels.data;
    bytes.fill(0);depth.fill(-Infinity);
    for(let f=0;f<faces.length;f+=3){
      const a=faces[f]*3,b=faces[f+1]*3,c=faces[f+2]*3;
      const x=projected[a],y=projected[a+1],u=projected[b]-x,v=projected[b+1]-y;
      const r=projected[c]-x,s=projected[c+1]-y,det=u*s-r*v;
      if(abs(det)<.0001)continue;
      const x0=Math.max(0,Math.floor(x+Math.min(0,u,r))),x1=Math.min(w-1,Math.ceil(x+Math.max(0,u,r)));
      const y0=Math.max(0,Math.floor(y+Math.min(0,v,s))),y1=Math.min(h-1,Math.ceil(y+Math.max(0,v,s)));
      for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){
        const t=((i-x)*s-(j-y)*r)/det, p=(u*(j-y)-v*(i-x))/det,o=1-p-t;
        if(t<-.001||p<-.001||o<-.001)continue;
        const offset=j*w+i,z=o*projected[a+2]+t*projected[b+2]+p*projected[c+2];
        if(depth[offset]>=z)continue;
        depth[offset]=z;
        for(let k=0;k<3;k++)bytes[offset*4+k]=255*(o*tint[a+k]+t*tint[b+k]+p*tint[c+k]);
        bytes[offset*4+3]=255;
      }
    }
    fallback.putImageData(pixels,0,0);
  }
  let width=0,height=0,dpr,ratio,px,py,scale,sa,ca,sp,cp,drag=0,start=null;
  let progress=0,stages=[],variant=0,selected=0,raf=0;
  const steps=240;
  const walks=Array.from({length:6},()=>[]);
  for(let s=0;s<=steps;s++)for(let m=0;m<6;m++){
    const r=s/steps,x=-.97+1.93*r+.044*sin(34*r+m)+.022*sin(70*r);
    const z=.52-r*.19-.31*sin(r*Math.PI)+.093*sin(14*r+m)+.055*cos(35*r+m)+.055*(m%3)-(m>2?.071:0);
    walks[m].push([x,altitude(x,z)+.023,z]);
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(w===width&&h===height)return;
    width=w;height=h;dpr=Math.min(window.devicePixelRatio||1,2);
    ratio=gl?dpr:Math.min(dpr,780/Math.max(1,w));
    model.width=Math.round(w*ratio);model.height=Math.round(h*ratio);
    trail.width=Math.round(w*dpr);trail.height=Math.round(h*dpr);
    if(gl)gl.viewport(0,0,model.width,model.height);
    else if(w&&h){pixels=fallback.createImageData(model.width,model.height);depth=new Float32Array(model.width*model.height)}
  }
  function project(x,y,z,out,i,screen){
    const rx=ca*x-sa*z,rz=sa*x+ca*z;
    const up=cp*y-sp*rz,deep=sp*y+cp*rz;
    const f=scale/(1-deep*.112);
    const a=px+rx*f,b=py-up*f;
    if(screen){out[i]=a;out[i+1]=b;return}
    out[i]=gl?a*2/width-1:a*ratio;
    out[i+1]=gl?1-b*2/height:b*ratio;
    out[i+2]=gl?-deep*.38:deep;
  }
  function render(){
    raf=0;resize();
    if(!width||!height||!stages.length||events.signal.aborted)return;
    const PI=Math.PI,bell=sin(PI*progress),cinema=touring?1:0;
    const angle=-.57+progress*1.20+drag+.16*sin(PI*2*progress)+cinema*.31*sin(PI*3*progress);
    const pitch=.555+.215*bell+.045*sin(progress*PI*5)-cinema*.17*cos(progress*PI*4);
    sa=sin(angle);ca=cos(angle);sp=sin(pitch);cp=cos(pitch);
    scale=Math.min(width*.299,height*.342)*(1+.2*bell+cinema*.28*bell);
    px=width*(.5+.015*cos(Math.PI*progress));py=height*.565;
    if(touring){
      const focus=[];
      project(...walks[variant][Math.round(steps*progress)],focus,0,true);
      px+=(width*.5-focus[0])*.32*bell;py+=(height*.62-focus[1])*.35*bell;
    }

    if(gl){
      gl.uniform4f(cameraUniform,ca,sa,cp,sp);
      gl.uniform4f(viewUniform,px*2/width-1,1-py*2/height,scale*2/width,scale*2/height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,faces.length,gl.UNSIGNED_SHORT,0);
    }else{
      for(let i=0;i<world.length;i+=3)project(world[i],world[i+1],world[i+2],projected,i,false);
      software();
    }
    ink.setTransform(dpr,0,0,dpr,0,0);ink.clearRect(0,0,width,height);
    ink.lineCap='round';ink.lineJoin='round';
    if(night&&ca>0){
      for(const windowPoint of windows){
        const xy=[];project(...windowPoint,xy,0,true);
        const radius=Math.max(4,scale*.031),glow=ink.createRadialGradient(...xy,.2,...xy,radius);
        glow.addColorStop(0,'rgba(255,218,173,.92)');glow.addColorStop(.35,'rgba(255,123,80,.31)');glow.addColorStop(1,'rgba(255,142,94,0)');
        ink.fillStyle=glow;ink.fillRect(xy[0]-radius,xy[1]-radius,2*radius,2*radius);
      }
    }
    const corners=walks[variant].map(pt=>{const arr=[];project(...pt,arr,0,true);return arr});
    const pts=corners.map(([x,y],i)=>{
      let sx=0,sy=0;
      for(let j=-3;j<=3;j++){const k=corners[clamp(i+j,0,steps)];sx+=k[0];sy+=k[1]}
      return [sx/7,sy/7];
    });
    const path=(n,col,size)=>{
      ink.beginPath();ink.moveTo(...pts[0]);
      for(let i=1;i<=n;i++)ink.lineTo(...pts[i]);
      ink.lineWidth=size;ink.strokeStyle=col;ink.stroke();
    };
    const thick=width>600?3.8:2.65;
    path(steps,'#091d1a77',thick+2.3);
    path(steps,'#fff6e9',thick);
    path(Math.round(progress*steps),'#ff603e',thick);
    const dot=(x,y,r,col)=>{ink.fillStyle=col;ink.beginPath();ink.arc(x,y,r,0,2*Math.PI);ink.fill()};
    let fx,fy;
    stages.forEach((stop,i)=>{
      const [x,y]=pts[Math.round(steps*i/(stages.length-1))];
      dot(x,y,5.7,'#143328');dot(x,y,4.3,'white');
      if(i===selected){fx=x;fy=y}
    });
    const labelW=flag.offsetWidth||86;
    const y0=Math.max(40,fy-Math.min(104,height*.185)),x0=clamp(fx,labelW/2+8,width-labelW/2-8);
    ink.beginPath();ink.moveTo(fx,fy);ink.lineTo(x0,y0-1);ink.lineWidth=1.4;ink.strokeStyle='#fff';ink.stroke();
    dot(fx,fy,13,'#ff69444f');dot(fx,fy,8,'white');dot(fx,fy,5.1,'#ed5027');
    // Draw a jointed trekker at the interpolated position along the path.
    const n=Math.min(steps-1,Math.floor(progress*steps)),f=progress*steps-n;
    const foot=[mix(pts[n][0],pts[n+1][0],f),mix(pts[n][1],pts[n+1][1],f)];
    const stride=progress*Math.PI*64,lean=sin(stride),up=Math.abs(lean)*1.7;
    ink.save();ink.translate(foot[0],foot[1]);const size=clamp(width/680,.65,1.23);
    ink.scale(size*(ca>0?1:-1),size);
    const limb=(a,b,col,thick)=>{ink.beginPath();ink.moveTo(...a);ink.lineTo(...b);ink.lineWidth=thick;ink.strokeStyle=col;ink.stroke()};
    ink.shadowColor='#071b1aba';ink.shadowBlur=2;
    for(const side of [-1,1]){
      const swing=lean*side,knee=[swing*2.5+1.2,-6-up],shoe=[swing*4,-1-Math.max(0,side*cos(stride))*2.7];
      limb([0,-12-up],knee,'#12262c',3.3);limb(knee,shoe,'#18282e',2.9);limb(shoe,[shoe[0]+2.5,shoe[1]],'#1c222e',2.6);
      const hand=[3-swing*3.3,-12-up];
      limb(hand,[hand[0]-4,-1],'#323b42',1.15);
      limb([1,-18-up],hand,side===1?'#de4b25':'#92241b',3);
    }
    limb([0,-13-up],[1,-20-up],'#f3532c',7.4);
    limb([-3,-14-up],[-3,-19-up],'#203442',4.4);
    dot(1,-24-up,3.3,'#192d39');dot(2,-24.9-up,2.4,'#f8532c');ink.restore();
    flag.style.left=x0+'px';flag.style.top=y0+'px';
  }
  function request(){if(!raf)raf=requestAnimationFrame(render)}
  host.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||e.button!==0)return;
    start={x:e.clientX,value:drag};host.setPointerCapture(e.pointerId);
  },listeners);
  host.addEventListener('pointermove',e=>{if(start){drag=clamp(start.value+(e.clientX-start.x)*3/width,-1.12,1.12);request()}},listeners);
  host.addEventListener('lostpointercapture',()=>start=null,listeners);
  window.addEventListener('resize',request,listeners);
  const observer=new ResizeObserver(request);observer.observe(host);
  const restore=()=>host.dispatchEvent(new Event('terrainrestore'));
  model.addEventListener('webglcontextlost',e=>e.preventDefault(),listeners);
  model.addEventListener('webglcontextrestored',restore,listeners);
  return {
    region,
    destroy(){cancelAnimationFrame(raf);observer.disconnect();events.abort();if(gl)gl.getExtension('WEBGL_lose_context')?.loseContext()},
    lighting(n){night=n;request()},
    cinema(n){touring=n;request()},
    set(list,which,value,step){
      stages=list;variant=which;progress=value;selected=step;
      if(flag.textContent!==list[step][0])flag.textContent=list[step][0];
      request();
    },
    reset(){drag=0;request()}
  };
}
