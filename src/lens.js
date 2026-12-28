import * as T from 'three';
import photos from './glass.js';
export function initLens(el,series){
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const fallback=el.querySelector('.optic'),credit=document.querySelector('#credit');
 let active=0, shutter=-1, visible=false, accent='', x=0,y=0, time=0;
 const next=()=>{active=(active+1)%photos.length;credit.textContent=series[active][2];fallback.firstChild.src=photos[active]};
 let r;
 try{
  const c=document.createElement('canvas');c.className='webgl';
  if(!c.getContext('webgl2',{alpha:true,antialias:true}))throw Error();
  r=new T.WebGLRenderer({canvas:c,alpha:true,antialias:true});
 }catch{el.onclick=next;return}
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,30);
 const barrel=new T.Group();scene.add(barrel);
 const metal=(color,shine=45)=>new T.MeshPhongMaterial({color,specular:0x62646c,shininess:shine});
 const dark=metal(0x15151a),silver=metal(0x52565f),rubber=metal(0x0d0e11,16),lime=new T.MeshBasicMaterial();
 function mesh(g,m,z,parent=barrel){
  const o=new T.Mesh(g,m);o.position.z=z;parent.add(o);return o
 }
 function cylinder(rad,z,h,m){
  const o=mesh(new T.CylinderGeometry(rad,rad,h,128),m,z);o.rotation.x=Math.PI/2;return o
 }
 function ring(rad,z,thick,m){return mesh(new T.TorusGeometry(rad,thick,10,160),m,z)}
 cylinder(.88,-.54,.48,dark);cylinder(.98,-.31,.24,silver);
 cylinder(1,-.12,.36,rubber);cylinder(.99,.1,.14,dark);
 cylinder(1,.19,.04,silver);cylinder(.985,.213,.015,dark);
 ring(.99,.15,.012,lime);ring(.96,.22,.009,silver);
 const focus=new T.Group();barrel.add(focus);
 const ribs=new T.InstancedMesh(new T.BoxGeometry(.016,.017,.29),rubber,240);
 const dummy=new T.Object3D();
 for(let j=0;j<240;j++){
  const a=j*Math.PI/120;dummy.position.set(Math.cos(a),Math.sin(a),-.105);
  dummy.rotation.z=a;dummy.updateMatrix();ribs.setMatrixAt(j,dummy.matrix)
 }
 focus.add(ribs);
 const dial=document.createElement('canvas');dial.width=dial.height=1536;
 const ink=dial.getContext('2d'),texture=new T.CanvasTexture(dial);
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());
 function label(){
  ink.setTransform(1,0,0,1,768,768);
  ink.fillStyle='#111215';ink.fillRect(-768,-768,1536,1536);
  const grad=ink.createLinearGradient(-500,-600,560,550);
  ['#424348','#111215','#24252a','#0d0e10','#38393e'].forEach((col,i)=>grad.addColorStop(i/4,col));
  ink.fillStyle=grad;ink.fillRect(-768,-768,1536,1536);
  for(let n=0;n<144;n++){
   ink.save();ink.rotate(n*Math.PI/72);ink.fillStyle=n%12?'#979895':accent;
   ink.fillRect(-1.5,-752,n%12?3:6,n%12?10:21);ink.restore()
  }
  function letters(str,angle,dir){
   ink.textAlign='center';ink.font='bold 34px monospace';ink.fillStyle='#f6f5eb';
   [...str].forEach((ch,j)=>{ink.save();ink.rotate(angle+dir*(j-(str.length-1)/2)*.048);ink.translate(0,-670);if(dir<0)ink.rotate(Math.PI);ink.fillText(ch,0,11);ink.restore()})
  }
  letters('JOREN VAN UTTERBEECK',0,1);letters('LIVE MUSIC   /   1:1.4   50 mm',Math.PI,-1);
  for(let sign of [-1,1])for(let n=-4;n<=4;n++){
    ink.fillStyle=accent;const h=[31,60,24,44,16][Math.abs(n)];ink.fillRect(sign*673+n*10,-h/2,6,h)
  }
  texture.needsUpdate=true
 }
 mesh(new T.RingGeometry(.765,.953,160),new T.MeshBasicMaterial({map:texture}),.228);
 for(let i=0;i<5;i++)ring(.766-i*.013,.233,.007,i===0?silver:rubber);
 ring(.707,.24,.004,lime);
 const maps=photos.map(url=>new T.TextureLoader().load(url,()=>render()));
 const uniforms={photo:{value:maps[0]},ratio:{value:1},axis:{value:new T.Vector2()},closed:{value:0}};
 const glass=new T.ShaderMaterial({uniforms,vertexShader:`
 varying vec2 p;
 void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 uniform sampler2D photo;
 uniform float ratio,closed;
 uniform vec2 axis;
 varying vec2 p;
 void main(){
  float d=length(p);
  vec2 q=p*(.91+.09*d*d)+axis*.075;
  q*=vec2(min(1.,1./ratio),min(1.,ratio));
  if(ratio<1.) q.y+=.255;
  vec3 col=texture2D(photo,q*.47+.5).rgb;
  col*=1.-.84*smoothstep(.71,1.,d);
  float a=atan(p.y,p.x)+closed*.74;
  float blade=mod(a+.392699,.785398)-.392699;
  if(d*cos(blade)>1.01-1.04*closed)col=vec3(.042+.095*(blade+.393)+.035*d);
  vec2 v=p+axis*.13;
  float sheen=abs(length(v-vec2(.32,-.37)) - 1.24);
  col+=vec3(.55,.74,1.)*exp(-sheen*25.)*.31;
  col+=vec3(.58,.68,1.)*pow(max(0.,dot(v,vec2(-.58,.82))),3.)*.28;
  col+=vec3(.5,.15,.76)*exp(-16.*length(v-vec2(.59,-.57)));
  gl_FragColor=vec4(col,1.);
 }`});
 mesh(new T.CircleGeometry(.703,160),glass,.243);
 const wave=new T.Group();scene.add(wave);
 const envelope=Array.from({length:241},(_,i)=>.07+.36*Math.exp(-Math.pow((Math.abs(i/120-1)-.64)*5,2)));
 const lines=Array.from({length:15},(_,j)=>{
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(241*3),3));
  const l=new T.Line(geo,new T.LineBasicMaterial({transparent:true,opacity:j===7?.95:.39}));
  l.frustumCulled=false;wave.add(l);return l
 });
 scene.add(new T.AmbientLight(0xffffff,.8));
 for(const [a,b,c] of [[-3,4,2],[4,-1,1],[1,1,-2]]){
  const light=new T.DirectionalLight(0xf3f6ff,2.4);light.position.set(a,b,c);scene.add(light)
 }
 function color(){
  accent=getComputedStyle(document.body).getPropertyValue('--a').trim();
  lime.color.set(accent);lines.forEach(l=>l.material.color.set(accent));label()
 }
 function resize(){
  const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
  r.setPixelRatio(Math.min(1.35,devicePixelRatio,1100/w));r.setSize(w,h,false);
  camera.aspect=w/h;camera.position.z=4.26;camera.updateProjectionMatrix();render()
 }
 function render(){
  if(!visible)return;
  const t=still?0:time;
  barrel.rotation.set(.095+y*.25+.035*Math.sin(t),-.29+x*.42+.06*Math.sin(t*.68),-.09+.025*Math.cos(t));
  barrel.position.y=.033*Math.sin(t*.86);
  focus.rotation.z=t*.08+x*.5;
  uniforms.axis.value.set(barrel.rotation.y,barrel.rotation.x);
  uniforms.photo.value=maps[active];uniforms.ratio.value=series[active][3]/series[active][4];
  lines.forEach((l,j)=>{
   const pos=l.geometry.attributes.position,f=(j-7)/7;
   for(let i=0;i<=240;i++){
    const u=i/120-1,a=u*2.15*camera.aspect;
    
    pos.setXYZ(i,a,.12*a+envelope[i]*Math.sin(17*u-t*2+f*1.65)+f*.16,-1.03+f*.08)
   }
   pos.needsUpdate=true
  });
  r.render(scene,camera)
 }
 let last=0,switched=false,tx=0,ty=0,raf=0;
 function frame(now){
  if(!visible)return;
  {
   const dt=last ? Math.min(.05,Math.max(0,(now-last)/1000)) : 0;
   last=now;
   time+=dt*.78;
   const blend=1-Math.exp(-8*dt);
   x+=(tx-x)*blend;
   y+=(ty-y)*blend;
   if(shutter>=0){
    const t=Math.max(0,Math.min(1,(now-shutter)/520));
    if(t>=.5&&!switched){next();switched=true}
    uniforms.closed.value=Math.min(1,1.16*Math.sin(Math.PI*t));
    if(t===1)shutter=-1
   }
   render()
  }
  if(!still)raf=requestAnimationFrame(frame)
 }
 el.onclick=()=>{if(still){next();render()}else if(shutter<0){switched=false;shutter=performance.now()}};
 if(!still){
  el.onpointermove=e=>{const b=el.getBoundingClientRect();tx=((e.clientX-b.left)/b.width*2-1)*.75;ty=((e.clientY-b.top)/b.height*2-1)*.75};
  el.onpointerleave=()=>{tx=ty=0}
 }
 el.append(r.domElement);color();resize();
 new ResizeObserver(resize).observe(el);
 new MutationObserver(()=>{color();render()}).observe(document.body,{attributes:true,attributeFilter:['data-theme']});
 new IntersectionObserver(([entry])=>{
   if(visible===entry.isIntersecting)return;
   visible=entry.isIntersecting;
   cancelAnimationFrame(raf);last=0;
   if(visible){fallback.hidden=true;resize();raf=requestAnimationFrame(frame)}
 }).observe(el)
}
