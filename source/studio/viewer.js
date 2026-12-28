/*!
The MIT License

Copyright © 2010-2025 three.js authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

MIT License

Copyright (c) 2016-2025 Arseny Kapoulkine

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'meshoptimizer/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const motion = () => !reduced.matches && document.body.matches('.motion-full:not(.paused)');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// A compact equirectangular light tent. Long softboxes reflect in the knobs,
// the antenna hardware and the clear display cover.
function lightTent() {
  const w = 256, h = 128, data = new Float32Array(w*h*4);
  for (let j=0; j<h; j++) for (let i=0; i<w; i++) {
    const u=i/w, v=j/h;
    const rect = (x,y,a,b) => Math.abs(u-x)<a && Math.abs(v-y)<b;
    const c = rect(.84,.72,.125,.11) ? [5,5,5] :
      rect(.55,.53,.04,.32) ? [2,3,4] : rect(.27,.67,.085,.24) ? [3,2.4,1.9] :
      rect(.13,.41,.11,.025) ? [1.4,1.8,2.2] : [.21,.24,.28];
    data.set([...c,1],(i+j*w)*4);
  }
  const tex = new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType);
  tex.mapping=T.EquirectangularReflectionMapping;
  tex.needsUpdate=true;
  return tex;
}

export async function mount(host,demo) {
  const model=host.dataset.model, r2=model==='R2', slim=model==='M1B', remote=model==='R10'||r2;
  if(r2) demo=host.closest('.lg-performance') ? demo?.mini : null;
  const panel=host.querySelector('.lg-studio'), canvas=host.querySelector('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if (!context) { host.classList.add('lg-poster'); return; }
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,1,1200);
  camera.position.z=600;
  scene.environment=lightTent();
  scene.environmentIntensity=.75;
  scene.add(new T.HemisphereLight(0xfffcf8,0xc0d9fc,.8));
  function light(col,power,x,y,z) {
    const lamp=new T.DirectionalLight(col,power);
    lamp.position.set(x,y,z);
    scene.add(lamp);
    return lamp;
  }
  const key=light(0xfff6ea,2,-3,4,5);
  light(0xacd8ff,2.3,4,2,-3);
  light(remote?0x5dffe7:0xffb35d,.68,-4,-1,-2);
  const pivot=new T.Group();
  scene.add(pivot);
  const {scene:assembly}=await loader.loadAsync('/assets/lumisign-control/'+model+'.glb'+'?v=lscontrol1');
  pivot.add(assembly);
  const layers=[];
  assembly.traverse(o=>{
    if (o.name.startsWith('Layer-')) layers[Number(o.name.split('-').pop())-1]=o;
    if (!o.isMesh) return;
    const m=o.material;
    if (m.map) {
      m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
      if (m.alphaTest > 0) m.alphaToCoverage=true;
      m.polygonOffset=true;
      m.polygonOffsetFactor=-1;
      m.polygonOffsetUnits=-1;
    }
    if (m.name==='Optical window') {
      m.transparent=true; m.opacity=.09; m.depthWrite=false;
    }
  });
  const offsets=r2?[-36,0,36]:slim?[-42,0,42]:remote?[-79,-46,-14,19,50,78]:[-38,-5,-5,38];
  if (layers.filter(Boolean).length!==offsets.length) throw Error('Incomplete model');
  const button=n=>panel.querySelector('[data-tool="'+n+'"]');
  const slider=panel.querySelector('input'), split=button('split');
  const home=slim?[-.33,.41,-.29]:remote?[-.09,-.105,-.035]:[-.42,.24,.23];
  const open=slim?[.35,-1.08,-.08]:remote?[.39,-1.14,-.27]:[.61,-.94,.18];
  let [tx,ty,tz]=home;
  let x=tx,y=ty,z=tz,spread=0,target=0,zoom=1,goalZoom=1;
  let visible=true,raf=0,pointer=null,prev=0;
  let dialog;
  const draw=()=>{
    if (!visible || document.hidden || raf) return;
    raf=requestAnimationFrame(frame);
  };
  function frame(t) {
    raf=0;
    if (!visible || document.hidden) return;
    const d=clamp(t-prev,8,48);
    prev=t;
    const ease=motion() ? 1-Math.exp(-d/(pointer?38:128)) : 1;
    x+=(tx-x)*ease; y+=(ty-y)*ease; z+=(tz-z)*ease;
    spread+=(target-spread)*ease;
    zoom+=(goalZoom-zoom)*ease;
    layers.forEach((o,i)=>o.position.z=offsets[i]*spread);
    assembly.position.z=remote?-5:-8;
    pivot.rotation.set(x,y,z,'YXZ');
    const size=(slim?112+spread*50:r2?123+spread*35:remote?128+spread*105:125+spread*44)/zoom;
    const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight)||1;
    camera.top=size*Math.max(1,(remote?.73+spread*.27:1)/ratio)*.5;
    camera.bottom=-camera.top;
    camera.right=camera.top*ratio;
    camera.left=-camera.right;
    camera.updateProjectionMatrix();
    key.position.x=-3+Math.sin(y)*2;
    renderer.render(scene,camera);
    panel.style.setProperty('--open',spread.toFixed(3));
    panel.classList.add('lg-ready');
    if (Math.abs(x-tx)+Math.abs(y-ty)+Math.abs(z-tz)+Math.abs(spread-target)+Math.abs(goalZoom-zoom)>.001) draw();
  }
  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return;
    renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,1700/Math.max(w,h)));
    renderer.setSize(w,h,false);
    draw();
  }
  function pose(value,reset=false) {
    if(reset || !target || !value) {
      [tx,ty,tz]=value ? open : home;
      goalZoom=1;
    }
    target=value;
    slider.value=Math.round(target*100);
    split.setAttribute('aria-pressed',String(!!target));
    split.querySelector('span').textContent=target?split.dataset.close:split.dataset.open;
    draw();
  }
  function turn(dx,dy) {
    tx=clamp(tx+dy,-1.53,1.53);
    ty+=dx; tz*=.95;
    draw();
  }

  // Each remote keeps the key caps and dials on their physical pivots.
  const live=remote && demo && assembly.getObjectByName('Control-Left');
  const sign=live && host.parentElement.querySelector('.lg-sign');
  const controls=[], ray=new T.Raycaster(), point=new T.Vector3(), local=new T.Matrix4();
  let gesture=null;
  if (live) {
    for(const n of [0,1,2,3,4,5,6,7,8,9,'Left','Right']) controls.push(assembly.getObjectByName('Control-'+n));
    const display=document.createElement('canvas');
    display.width=480; display.height=360;
    const g=display.getContext('2d'), texture=new T.CanvasTexture(display);
    texture.colorSpace=T.SRGBColorSpace;
    const screen=new T.Mesh(new T.PlaneGeometry(40.8,30.6),new T.MeshBasicMaterial({map:texture}));
    screen.position.set(0,r2?22:27,r2?11.8:9.24);
    layers[2].add(screen);
    assembly.traverse(o=>{if(o.material?.name==='studio') o.visible=false;});
    const marker=new T.Mesh(new T.RingGeometry(r2?8:6.45,r2?8.45:6.85,48),new T.MeshBasicMaterial({color:0x75ffe2}));
    layers[r2?2:4].add(marker);
    demo.subscribe(({selected,port,pct,mode,detail,value,alt})=>{
      const key=controls[selected].position;
      marker.position.set(key.x,key.y,12.46);
      g.fillStyle='#06121a'; g.fillRect(0,0,480,360);
      function label(txt,x,y,px,col,max=424) {
        g.fillStyle=col; g.font='bold '+px+'px Arial,sans-serif';
        g.fillText(txt,x,y,max);
      }
      label(r2?'Led Node Mini  /  M1B B2':'Led Node  /  Rev E',24,51,28,'#91a7bb');
      label(port,24,150,76,'#68ffdf',197);
      label(pct,232,150,74,'#fff',222);
      g.fillStyle='#24394a'; g.fillRect(24,178,432,14);
      g.fillStyle='#62ffd8'; g.fillRect(24,178,432*value/1000,14);
      label(mode+'   /   '+detail,24,258,45,'#ffd397');
      label((r2?'→   ':'R   →   ')+alt,24,322,37,'#d7e8f4');
      texture.needsUpdate=true;
      draw();
    });
  }
  function hit(e) {
    if (!live || target || spread>.005) return -1;
    const rect=canvas.getBoundingClientRect();
    ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera);
    ray.ray.applyMatrix4(local.copy(assembly.matrixWorld).invert());
    if (ray.ray.direction.z>-.44) return -1;
    for(let i=11;i>=0;i--) {
      if(!controls[i]) continue;
      const plane=i>=10 ? 26.56 : 12.43;
      ray.ray.at((plane-ray.ray.origin.z)/ray.ray.direction.z,point);
      const dx=point.x-controls[i].position.x, dy=point.y-controls[i].position.y;
      if (i>=10 ? Math.hypot(dx,dy)<(r2?12.4:10.1) : Math.abs(dx)<7.5 && Math.abs(dy)<(r2?8:6)) return i;
    }
    return -1;
  }
  function rotate(index,steps) {
    controls[index].rotation.z-=steps*Math.PI/12;
    demo.turn(index-10,steps);
  }
  function release(commit) {
    if (gesture) {
      const {id,moved,held,timer}=gesture;
      clearTimeout(timer);
      controls[id].position.z=0;
      if(commit && !moved && !held) {
        if(id<10) demo.select(id);
        else demo.press(id-10);
      }
      draw();
    }
    pointer=gesture=null;
  }
  canvas.onpointerdown=e=>{
    if(r2 && !e.isPrimary && gesture && gesture.id<2 && hit(e)===1-gesture.id) {
      gesture.held=true;
      demo.clear();
      return;
    }
    if(!e.isPrimary || e.button!==0 || pointer) return;
    canvas.setPointerCapture(e.pointerId);
    pointer=[e.clientX,e.clientY];
    const id=hit(e);
    if(id===-1) return;
    const targetPos=controls[id].localToWorld(new T.Vector3(0,0,26.56)).project(camera);
    const rect=canvas.getBoundingClientRect();
    const cx=rect.left+rect.width*(targetPos.x+1)/2, cy=rect.top+rect.height*(1-targetPos.y)/2;
    const angle=Math.atan2(e.clientY-cy,e.clientX-cx);
    const radius=(r2?11:9.5)*rect.height/(2*camera.top);
    const circular=Math.hypot(e.clientX-cx,e.clientY-cy)>radius*.53;
    gesture={id,cx,cy,angle,circular,delta:0,steps:0,moved:false,held:false};
    controls[id].position.z=id<10?-.39:-1.45;
    if(!r2 && id===10) gesture.timer=setTimeout(()=>{
      if(gesture && !gesture.moved){gesture.held=true;demo.press(0,true);}
    },1000);
    draw();
  };
  canvas.onpointermove=e=>{
    if(!pointer) {
      if(live && e.pointerType==='mouse') {
        const id=hit(e);
        canvas.style.cursor=id<0?'grab':id<10?'pointer':'ew-resize';
      }
      return;
    }
    if(!canvas.hasPointerCapture(e.pointerId)) return;
    const dx=e.clientX-pointer[0], dy=e.clientY-pointer[1];
    if(gesture) {
      const s=gesture;
      if(s.held || (!s.moved && Math.hypot(dx,dy)<4)) return;
      if(!s.moved) s.horizontal=Math.abs(dx)>Math.abs(dy);
      s.moved=true;
      if(s.id<10) return;
      controls[s.id].position.z=0;
      const angle=Math.atan2(e.clientY-s.cy,e.clientX-s.cx);
      s.delta+=Math.atan2(Math.sin(angle-s.angle),Math.cos(angle-s.angle));
      s.angle=angle;
      const steps=Math.round(s.circular?s.delta*12/Math.PI:(s.horizontal?dx:-dy)/7);
      if(steps!==s.steps) rotate(s.id,steps-s.steps);
      s.steps=steps;
      return;
    }
    turn(dx*.012,dy*.012);
    pointer=[e.clientX,e.clientY];
  };
  canvas.onpointerup=e=>{if(e.isPrimary) release(true);};
  canvas.onlostpointercapture=canvas.onpointercancel=e=>{if(e.isPrimary) release(false);};
  if(live) canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey || !e.deltaY) return;
    const id=hit(e);
    if(id<10) return;
    e.preventDefault();
    rotate(id,-Math.sign(e.deltaY));
  },{passive:false});
  canvas.ondblclick=e=>{if(hit(e)<0){goalZoom=goalZoom===1?1.42:1;draw();}};
  canvas.onkeydown=e=>{
    const a=({ArrowUp:[0,-.24],ArrowDown:[0,.24],ArrowLeft:[-.32,0],ArrowRight:[.32,0]})[e.key];
    if(a){e.preventDefault();turn(...a);}
    if(e.key==='Home'){e.preventDefault();pose(0);}
    if(e.key==='+'||e.key==='-'){goalZoom=clamp(goalZoom+(e.key==='+' ? .15 : -.15),.75,1.65);draw();}
  };
  button('resetView').onclick=()=>pose(0,true);
  split.onclick=()=>pose(target?0:1,true);
  slider.oninput=()=>pose(Number(slider.value)/100);
  button('enlarge').onclick=()=>{
    dialog=document.createElement('dialog');
    dialog.className='lg-immersive';
    dialog.setAttribute('aria-label',panel.getAttribute('aria-label'));
    document.body.append(dialog);
    dialog.append(panel);
    if(sign) dialog.append(sign);
    dialog.addEventListener('close',()=>{
      host.append(panel);
      if(sign) host.parentElement.prepend(sign);
      dialog.remove();
      dialog=null;
      button('enlarge').focus({preventScroll:true});
      resize();
    });
    dialog.showModal();
    button('closeView').focus();
    resize();
  };
  button('closeView').onclick=()=>dialog?.close();
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)draw();}).observe(panel);
  document.addEventListener('visibilitychange',draw);
  canvas.addEventListener('webglcontextlost',()=>{dialog?.close();panel.classList.remove('lg-ready');});
  canvas.addEventListener('webglcontextrestored',resize);
  if(motion()){y-=.55;x+=.12;}
  resize();
}
