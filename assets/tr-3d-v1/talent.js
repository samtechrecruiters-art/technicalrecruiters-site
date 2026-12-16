'use strict';
// Hand-built, indexed geometry in an orthogonal world, projected with a pinhole camera.
function talentModel() {
  const {sin,cos,sqrt,abs,min,max,exp,PI}=Math, tau=PI*2;
  const W=680,H=570,F=1560;
  const meshes=[];
  let current, data=[], tris=[];
  const clamp=t=>max(0,min(1,t)), bell=t=>exp(-t*t);
  const white=[255,255,255],coral=[254,83,67],dark=[48,46,48];
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const shade=(a,m)=>a.map(v=>v*m);
  function begin(part) {
    current={part,start:data.length/10};
    meshes.push(current);
  }
  function vertex(x,y,z,nx,ny,nz,color,mat=0){
    data.push(x,y,z,nx,ny,nz,...color,mat);
  }
  function grid(n,m,fn) {
    let p=data.length/10;
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      fn(i/n,j/m,i,j);
      if(i<n&&j<m) tris.push(p,p+1,p+n+1,p+1,p+n+2,p+n+1);
      p++;
    }
  }
  function sphere(x,y,z,r,base,mat=1,ns=48,stretch=1) {
    grid(ns*2,ns,(s,t)=>{
      let u=s*tau,v=PI*(t-.5);
      const a=cos(u)*cos(v), b=sin(v), c=sin(u)*cos(v);
      vertex(x+r*a,y+r*b*stretch,z+r*c,a,b,c,typeof base==='function'?base(a,b,c):base,mat);
    });
  }
  // Each rounded plate has separate top, bottom, edge fillet and vertical wall surfaces.
  function plate(x,y,z,w,h,r,d,bevel,fill,edge,mat=0,detail=0,ang=0) {
    const hw=w*.5,hh=h*.5,hz=d*.5,b=min(bevel,r-.005,hz-.001),a=hw-r,q=hh-r,cs=cos(ang),sn=sin(ang);
    const encode=(xx,yy,zz,nx,ny,nz,col,mt)=>vertex(x+cs*xx-sn*yy,y+sn*xx+cs*yy,z+zz,cs*nx-sn*ny,sn*nx+cs*ny,nz,col,mt);
    const cols=detail||2;
    const steps=w>200?16:w>60?11:6;
    for(let sign of [-1,1]){
      const rn=r-b;
      const rows=sign===1?max(2,Math.floor(cols*h/w)):2;
      grid(sign===1?cols:2,2*steps+rows,(s,t,i,j)=>{
        let yy=0,xx=0;
        if(j<steps) {
          let angle=(j/steps-1)*PI*.5;
          yy=-q+rn*sin(angle);xx=a+rn*cos(angle);
        }else if(j>steps+rows) {
          let angle=(j-rows-steps)/steps*PI*.5;
          yy=q+rn*sin(angle);xx=a+rn*cos(angle);
        }else {yy=q*(2*(j-steps)/rows-1);xx=a+rn}
        xx*=(2*s-1);
        const col=typeof fill==='function'?fill(xx,yy,sign):fill;
        encode(xx,yy,sign*hz,0,0,sign,col,mat);
      });
    }
    const n=w>200?9:5;
    grid(4*(steps+1),n*2+1,(s,t,i,j)=>{
      let k=Math.floor(i/(steps+1))%4;
      const phi=(k+(i%(steps+1))/steps)*PI/2;
      const nx=cos(phi),ny=sin(phi);
      const sg=j>n?1:-1;
      let v=PI/2*(j<=n?j/n-1:(j-n-1)/n);
      let radius=r-b+b*cos(v);
      let xx=(k===0||k===3?a:-a)+radius*nx,yy=(k<2?q:-q)+radius*ny;
      let zz=sg*(hz-b)+b*sin(v);
      const col=typeof edge==='function'?edge(xx,yy,zz,v,nx,ny):edge;
      encode(xx,yy,zz,nx*cos(v),ny*cos(v),sin(v),col,mat);
    });
  }
  function tri2(p,q,r,z,col) {
    let i=data.length/10;
    for(let a of [p,q,r])vertex(a[0],a[1],z,0,0,1,col);
    tris.push(i,i+1,i+2);
  }
  function mark(x,y,z,s,back=false) {
    let f=(u,v)=>[x+(u-503)*(back?-s:s),y+(587-v)*s];
    function quad(c,a,b,d,e){tri2(a,b,d,z,c);tri2(a,d,e,z,c)}
    const black=back?[65,64,64]:[44,42,43], red=back?[229,83,69]:[231,94,81];
    quad(black,f(508,315),f(750,315),f(750,436),f(508,436));
    quad(black,f(628,436),f(750,436),f(750,557),f(628,557));
    quad(red,f(332,436),f(508,436),f(508,557),f(256,557));
    quad(red,f(508,557),f(628,557),f(628,793),f(508,860));
  }
  const rectD=(x,y,w,h,r)=>{
    let a=abs(x)-w/2+r,b=abs(y)-h/2+r;
    return Math.hypot(max(0,a),max(0,b))+min(max(a,b),0)-r;
  };
  const bars=[[54,30,115,15],[68,0,142,12],[43,-26,92,12]];
  function face(x,y,s) {
    if(s<0)return [232,228,226];
    const edge=rectD(x,y,354,282,33);
    let c=mix([255,255,254],[240,233,229],clamp(.45+x/420-y/320));
    c=mix(c,[255,255,255],.54*bell((x-.6*y-120)/36));
    c=mix(c,[255,255,255],.68*bell((x-.53*y+90)/38));
    c=mix(c,[255,183,159],.21*exp(edge/22)*clamp(.68+x/380-y/280));
    c=mix(c,[255,255,255],.96*bell((edge+8)/1.85));
    // Ambient and directional contact shadows from the relief, cast onto the enamel.
    const hd=Math.hypot(x+82,y-19);
    const body=rectD(x+85,y+35,103,48,22);
    const glow=min(hd-34,body);
    c=mix(c,[242,115,86],.23*bell(max(0,glow)/21));
    c=mix(c,[108,40,28],.38*bell(max(0,hd-21)/13));
    c=mix(c,[112,48,30],.34*bell(max(0,body+6)/9));
    for(let [cx,cy,w,h] of bars){
      let a=rectD(x-cx-1,y-cy+3,w,h,h/2);
      c=shade(c,1-.29*bell(max(0,a)/3.3));
    }
    let coin=Math.hypot(x-127,y+112);
    c=shade(c,1-.19*bell(max(0,coin-42)/24));
    return c;
  }
  function glassEdge(x,y,z,v,nx,ny) {
    let c=mix([158,147,144],[240,234,231],(.55+ny*.25-nx*.18));
    c=mix(c,white,.89*bell((z-4)/1.25)+.47*bell((z+7)/.82));
    return shade(c,1-.15*bell((z+2)/1.5));
  }
  begin('glass');
  plate(0,0,0,358,286,35,21,8,(x,y,s)=>{
    let rib=(1+cos((x+y*.38)*.65))*.5;
    let edge=rectD(x,y,358,286,35);
    let col=mix([215,209,208],[252,250,248],rib*.66+.28);
    col=mix(col,[211,93,82],s>0?.53*clamp((-x-y+206)/146):.05);
    return mix(col,white,.78*bell((edge+13)/2));
  },glassEdge,2,118);
  mark(0,0,-11,.19,true);
  begin('coral');
  plate(0,0,0,358,286,35,19,7,(x,y,s)=>{
    let edge=rectD(x,y,358,286,35);
    let col=mix([218,46,30],[266,100,82],clamp(.4+y/300+x/500));
    if(s>0) col=shade(col,1-.18*clamp((138-x-y*.42)/75));
    col=mix(col,[255,177,152],.6*bell((edge+8)/6));
    return mix(col,[255,213,187],.68*bell((edge+14)/.85));
  },(x,y,z,v)=>mix([249,61,44],[255,152,121],clamp(.16+sin(v)*.55+y/630)),1,65);
  begin('front');
  plate(0,0,0,358,286,35,20,7.7,face,glassEdge,2,160);
  mark(-136,103,10.2,.061);
  for(let i=0;i<3;i++)plate(114+i*13,105,10.25,6.4,6.4,3.2,1.6,.68,[160,151,149],[175,162,161],3);
  // Rounded portrait relief
  sphere(-88,33,32,34,(a,b,c)=>shade([254,90,72],1-.12*max(0,-b)),1,40);
  const profile=[[2,5],[21,2],[37,-5],[47,-15],[53,-25],[55,-36],[54,-42],[51,-46],[46,-48],[40,-49]];
  const dims=[0,.41,.66,.84,.976,1,.98,.9,.78,.65];
  function section(t) {
    let l=profile.length-1, pos=t*l,i=min(l-1,Math.floor(pos)),u=pos-i;
    return [0,1,2].map(j=>{
      let sample=k=>j===2?dims[max(0,min(l,k))]*20:profile[max(0,min(l,k))][j];
      let a=sample(i-1),b=sample(i),c=sample(i+1),d=sample(i+2);
      return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
    });
  }
  grid(80,42,(u,t)=>{
    let [r,y,d]=section(t),[r1,y1,d1]=section(max(0,t-.002)),[r2,y2,d2]=section(min(1,t+.002));
    let s=sin(u*tau),c=cos(u*tau);
    let nx=(y1-y2)*d*c,ny=d*(r2-r1)*c*c+r*(d2-d1)*s*s,nz=(y1-y2)*r*s;
    const len=Math.hypot(nx,ny,nz)||1;
    vertex(-88+r*c,y-13,18+d*s,nx/len,ny/len,nz/len,shade([252,87,67],1-.07*bell((58+y)/15)),1);
  });
  for(let [i,[cx,cy,w,h]] of bars.entries()){
    let a=i===0?[74,70,70]:[183,179,177];
    plate(cx,cy,13,w,h,h/2,6.5,3.14,a,a,3);
  }
  // Fine stamped identifier, with no personal data.
  for(let i=0;i<31;i++){
    let w=[1.8,3,.85,1.5,1.2,2.5,.7,1][i%8];
    let x=-141+3.8*i;
    plate(x,-103,10.12,w,18,.32,.45,.17,[159,151,149],[162,154,152]);
  }
  begin('check');
  const coinColor=(x,y,s)=>{
    let d=Math.hypot(x,y),c=mix([240,52,40],[265,103,85],clamp(.55-x/180+y/125));
    let shadeAt=min(rectD((x+13)*.707-(y+11)*.707,(x+13)*.707+(y+11)*.707,33,12,6),
                    rectD((x-13)*.707+(y+5)*.707,-(x-13)*.707+(y+5)*.707,58,12,6));
    return shade(c,1-.2*bell(max(0,shadeAt)/5)+.06*bell((d-51)/2));
  };
  plate(0,0,0,124,124,62,25,10,coinColor,[249,73,53],1,54);
  plate(-15.5,-7,16.4,36,12,6,9,4.1,white,[255,245,238],0,2,-PI/4);
  plate(9.5,1,16.5,59,12,6,9,4.1,white,[255,245,238],0,2,PI/4);
  begin('orbit');
  // A thin elliptical track and three satellite beads in the same depth buffer as the cards.
  function path(u) {
    return [306*cos(u),131*sin(u),-175*sin(u)];
  }
  grid(264,6,(u,v)=>{
    let [x,y,z]=path(u*tau);
    let a=cos(u*tau)*cos(v*tau),b=sin(u*tau)*cos(v*tau),c=sin(v*tau);
    vertex(x+a*.54,y+b*.54,z+c*.54,a,b,c,[192,172,164],4);
  });
  for(let [ang,r,col,mat] of [[.41,15,coral,1],[3.53,22,[252,92,71],1],[5.51,10,[196,187,184],5]]) {
    let [x,y,z]=path(ang);
    sphere(x,y,z,r,col,mat,24);
  }
  begin('floating');
  sphere(-214,171,35,13,[186,180,177],5,24);
  sphere(232,-141,37,7,[225,98,79],1,18);
  const geo=new Float32Array(data), count=geo.length/10, points=new Float32Array(count*6);
  data=null;
  const indices=new Uint32Array(tris);tris=null;
  meshes.forEach((mesh,i)=>mesh.end=meshes[i+1]?.start||count);
  const rotate=(x,y,z)=>{
    const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
    return [c*e+d*b*f,-c*f+d*b*e,d*a,a*f,a*e,-b,-d*e+c*b*f,d*f+c*b*e,c*a];
  };
  const mul=(m,x,y,z)=>[x*m[0]+y*m[1]+z*m[2],x*m[3]+y*m[4]+z*m[5],x*m[6]+y*m[7]+z*m[8]];
  const compose=(m,n)=>[0,1,2,3,4,5,6,7,8].map(i=>{
    const j=i%3,h=i-j;
    return m[h]*n[j]+m[h+1]*n[j+3]+m[h+2]*n[j+6];
  });
  function update(yaw=0,pitch=0,clock=0,spread=0) {
    const s=sin(clock);
    const master=rotate(.215+pitch+s*.018,-.5+yaw+.036*sin(clock*.77),.155+s*.026);
    const sep=1+spread*.29;
    const placements={
      front:[-13,-9,67*sep,0,0,0],
      coral:[5,15,-12*sep,0,.02,-.056],
      glass:[24,35,-96*sep,0,.045,-.115],
      check:[140,-98+4*s,138*sep,-.21,.83,-.21+.05*s],
    };
    for(let mesh of meshes) {
      let tx,ty,tz,m;
      if(mesh.part==='orbit'||mesh.part==='floating') {
        m=rotate(pitch*.36,sin(yaw)*.18,.34+s*.031);
        tx=0;ty=-22;tz=0;
        if(mesh.part==='floating'){m=rotate(0,sin(yaw)*.22,.026*s);ty=7*s}
      }else{
        const [x,y,z,rx,ry,rz]=placements[mesh.part];
        [tx,ty,tz]=mul(master,x,y,z);
        m=compose(master,rotate(rx,ry,rz));
      }
      tx+=7;ty+=-1+6*s;
      for(let i=mesh.start;i<mesh.end;i++){
        const p=i*10, o=i*6;
        let x=geo[p],y=geo[p+1],z=geo[p+2];
        let ax=m[0]*x+m[1]*y+m[2]*z+tx,ay=m[3]*x+m[4]*y+m[5]*z+ty,az=m[6]*x+m[7]*y+m[8]*z+tz;
        const scale=F/(F-az);
        points[o]=ax*scale;points[o+1]=ay*scale;points[o+2]=az;
        let a=geo[p+3],b=geo[p+4],c=geo[p+5],mat=geo[p+9];
        let nx=m[0]*a+m[1]*b+m[2]*c,ny=m[3]*a+m[4]*b+m[5]*c,nz=m[6]*a+m[7]*b+m[8]*c;
        let incidence=clamp(nx*-.41+ny*.72+nz*.548),fres=1-clamp(nz),rim=fres*fres;
        let strength=.70+.28*incidence+.1*ny;
        let spec=0,haze=0;
        if(mat===1||mat===3){
          strength=.635+.32*incidence+.151*ny+.128*nz+.065*max(nx,0);
          const key=nx*-.39+ny*.47+nz*.792;
          const right=nx*.775+ny*.32+nz*.542;
          spec=72*bell((key-1)*15)+125*bell((key-1)*78)+67*bell((right-1)*50);
          spec+=rim*(39+68*max(0,ny))+24*bell((ny+.85)*8);
          haze=clamp(.24*incidence+.15*ny);
          if(mat===3){spec*=.45; strength+=.05;haze*=.25}
        }else if(mat===2){
          strength=.865+.22*incidence+.07*ny;
          spec=25*rim+99*bell((ny-.74)*8)+48*bell((nx-.88)*11);
          if(nz>.61)spec*=.35;
        }else if(mat===4){strength=1.1}
        else if(mat===5){
          const v=ny*2*nz+.33*nx;
          strength=.51+.53*clamp(v*2)+.56*bell((v+.47)*4)-.38*bell((v+.084)*8)+.43*rim;
          spec=155*bell((v-.64)*8)+118*bell((v+.56)*15)+82*bell((nx+.69)*7);
        }else{strength+=.045;spec=20*rim}
        points[o+3]=geo[p+6]*strength+spec;
        points[o+4]=geo[p+7]*strength+spec+haze*24;
        points[o+5]=geo[p+8]*strength+spec+haze*18;
      }
    }
    return points;
  }
  return {W,H,indices,points,update};
}


// Portable z-buffer renderer for browsers with WebGL disabled.
function softwareRender(model,w,h) {
  const img=new Uint8ClampedArray(w*h*4), zbuf=new Float32Array(w*h).fill(-2000);
  const {W,H,indices:idx,points:p}=model;
  const dx=w/W,dy=h/H,ox=w*.5,oy=h*.5;
  const {min,max,floor,ceil}=Math;
  for(let f=0;f<idx.length;f+=3) {
    const i=idx[f]*6,j=idx[f+1]*6,k=idx[f+2]*6;
    const x=p[i]*dx+ox,y=oy-p[i+1]*dy;
    const ax=p[j]*dx+ox,ay=oy-p[j+1]*dy,bx=p[k]*dx+ox,by=oy-p[k+1]*dy;
    const x1=max(0,ceil(min(x,ax,bx))),x2=min(w-1,floor(max(x,ax,bx)));
    const y1=max(0,ceil(min(y,ay,by))),y2=min(h-1,floor(max(y,ay,by)));
    if(x1>x2||y1>y2)continue;
    let det=(ax-x)*(by-y)-(ay-y)*(bx-x);
    if(!det)continue;
    const a=(by-y)/det,b=(x-bx)/det,c=(y-ay)/det,d=(ax-x)/det;
    for(let v=y1;v<=y2;v++) {
      let u1=(x1-x)*a+(v-y)*b,u2=(x1-x)*c+(v-y)*d;
      for(let u=x1;u<=x2;u++,u1+=a,u2+=c) {
        let u0=1-u1-u2;
        if(u0<-.000001||u1<-.000001||u2<-.000001) continue;
        const pt=v*w+u,z=p[i+2]*u0+p[j+2]*u1+p[k+2]*u2;
        if(z<=zbuf[pt])continue;
        zbuf[pt]=z;
        img[4*pt]=p[i+3]*u0+p[j+3]*u1+p[k+3]*u2;
        img[4*pt+1]=p[i+4]*u0+p[j+4]*u1+p[k+4]*u2;
        img[4*pt+2]=p[i+5]*u0+p[j+5]*u1+p[k+5]*u2;
        img[4*pt+3]=255;
      }
    }
  }
  return img;
}


function hardwareRenderer(canvas,model) {
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl)return null;
  function shader(kind,source){
    const s=gl.createShader(kind);
    gl.shaderSource(s,source); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error('Shader compilation failed');
    return s;
  }
  const program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,'#version 300 es\nprecision highp float;\nin vec3 vertex;\nin vec3 color;\nout vec3 rgb;\nvoid main(){gl_Position=vec4(vertex.x/340.,vertex.y/285.,-vertex.z/510.,1.);rgb=color/255.;}'));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'#version 300 es\nprecision highp float;\nin vec3 rgb;\nout vec4 frag;\nvoid main(){frag=vec4(rgb,1.0);}'));
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Shader linking failed');
  gl.useProgram(program);
  let buffer=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,model.points.byteLength,gl.DYNAMIC_DRAW);
  for(let [attrib,offset] of [['vertex',0],['color',12]]){
    const location=gl.getAttribLocation(program,attrib);
    gl.enableVertexAttribArray(location); gl.vertexAttribPointer(location,3,gl.FLOAT,false,24,offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  return ()=>{
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.bufferSubData(gl.ARRAY_BUFFER,0,model.points);
    gl.drawElements(gl.TRIANGLES,model.indices.length,gl.UNSIGNED_INT,0);
  };
}

function setupTalent() {
  const area=document.querySelector('.model'),controls=document.querySelector('.orbit-control');
  let canvas=area.querySelector('canvas');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduced=motion.matches,model,draw,gpu=false;
  let currentX=0,currentY=0,targetX=0,targetY=0,spread=0,hover=0,grab=null,dirty=true;
  let visible=true,timer=0,lastTime=0,clock=0,paused=reduced;
  const motionControl=controls.querySelector('.pause'),home=controls.querySelector('.home');
  const pauseUI=()=>{
    motionControl.setAttribute('aria-label',paused?'Play animation':'Pause animation');
    motionControl.title=motionControl.getAttribute('aria-label');
    motionControl.classList.toggle('paused',paused);
  };
  function init(){
    try{draw=hardwareRenderer(canvas,model);gpu=!!draw;}catch(e){draw=null;gpu=false}
    if(!gpu){
      let replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;
      const ctx=canvas.getContext('2d');
      if(!ctx)return false;
      draw=()=>ctx.putImageData(new ImageData(softwareRender(model,canvas.width,canvas.height),canvas.width,canvas.height),0,0);
    }else{
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();area.classList.remove('ready');visible=false;
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        draw=hardwareRenderer(canvas,model);visible=true;dirty=true;wake();
      });
    }
    return true;
  }
  function resize() {
    const density=Math.min(2.6,Math.max(1.6,window.devicePixelRatio||1));
    const w=Math.max(320,Math.min(gpu?1700:950,Math.round(area.clientWidth*density)));
    if(canvas.width!==w){canvas.width=w;canvas.height=Math.round(w*model.H/model.W);dirty=true}
    wake();
  }
  function wake(){if(timer===0&&visible&&!document.hidden)timer=requestAnimationFrame(tick)}
  function tick(now) {
    timer=0;
    if(!visible||document.hidden)return;
    const elapsed=now-lastTime;
    if(elapsed<(gpu?(grab?10:31):55)&&!dirty){wake();return}
    const dt=Math.min(.064,elapsed*.001);lastTime=now;
    const moving=!paused&&!reduced&&gpu&&!grab;
    const factor=reduced?1:1-Math.exp(-dt*(grab?31:10));
    currentX+=(targetX-currentX)*factor;currentY+=(targetY-currentY)*factor;
    const goal=grab ? .47 : hover*.25;
    spread+=(goal-spread)*factor;
    if(moving)clock+=dt*.92;
    let easing=Math.abs(targetX-currentX)+Math.abs(targetY-currentY)+Math.abs(spread-goal)>.0007;
    model.update(currentX,currentY,clock,spread);
    draw();
    area.classList.add('ready');dirty=false;
    if(easing||moving)wake();
  }
  function reset(){
    targetX=Math.round(currentX/(Math.PI*2))*Math.PI*2;targetY=0;
    if(!grab)hover=0;
    if(paused||reduced)clock=0;
    wake();
  }
  function updatePause(){
    reduced=motion.matches;paused=reduced;pauseUI();motionControl.hidden=!gpu||reduced;
    if(reduced)clock=0;wake();
  }
  area.addEventListener('pointerenter',e=>{if(!reduced&&e.pointerType==='mouse'){hover=1;wake()}});
  area.addEventListener('pointerleave',()=>{if(!grab){hover=0;wake()}});
  area.addEventListener('pointerdown',e=>{
    if(e.button!==0||grab)return;
    area.setPointerCapture(e.pointerId);
    grab={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:currentX,pitch:currentY};
    targetX=currentX;targetY=currentY;area.classList.add('grab');wake();
  });
  area.addEventListener('pointermove',e=>{
    if(!grab||grab.id!==e.pointerId)return;
    targetX=grab.yaw+(e.clientX-grab.x)*6.28/area.clientWidth;
    targetY=Math.max(-.33,Math.min(.33,grab.pitch+2*(e.clientY-grab.y)/area.clientWidth));wake();
  });
  function end(e) {
    if(e.pointerId!==grab?.id)return;
    grab=null;area.classList.remove('grab');hover=0;wake();
  }
  area.addEventListener('lostpointercapture',end);
  area.addEventListener('pointercancel',end);
  area.addEventListener('pointerup',end);
  area.addEventListener('keydown',e=>{
    switch(e.key){
      case 'ArrowRight': targetX+=.27;break;
      case 'ArrowLeft': targetX-=.27;break;
      case 'ArrowUp': targetY=Math.max(-.33,targetY-.11);break;
      case 'ArrowDown': targetY=Math.min(.33,targetY+.11);break;
      case 'Home': case 'Enter': reset();break;
      default:return;
    }
    e.preventDefault();wake();
  });
  home.addEventListener('click',reset);
  motionControl.addEventListener('click',()=>{paused=!paused;pauseUI();wake()});
  motion.addEventListener('change',updatePause);
  document.addEventListener('visibilitychange',wake);
  model=talentModel();
  if(!init())return;
  controls.hidden=false;updatePause();resize();
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(area);
  else window.addEventListener('resize',resize);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{
    visible=entries[0].isIntersecting;if(visible)wake();
  },{rootMargin:'40px'}).observe(area);
}
if(typeof document!=='undefined') {
  if('requestIdleCallback' in window)window.requestIdleCallback(setupTalent,{timeout:400});
  else setTimeout(setupTalent,30);
}

