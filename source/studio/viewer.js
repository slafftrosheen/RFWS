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

export async function mount(host) {
  const model=host.dataset.model, remote=model==='R10';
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
  const {scene:assembly}=await loader.loadAsync('/assets/lumigrid/'+model+'.glb');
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
  const offsets=remote?[-79,-46,-14,19,50,78]:[-38,-5,-5,38];
  if (layers.filter(Boolean).length!==offsets.length) throw Error('Incomplete model');
  const button=n=>panel.querySelector('[data-tool="'+n+'"]');
  const slider=panel.querySelector('input'), split=button('split');
  const home=remote?[-.23,-.27,-.16]:[-.42,.24,.23];
  const open=remote?[.39,-1.14,-.27]:[.61,-.94,.18];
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
    const size=(remote?182+spread*66:125+spread*44)/zoom;
    const ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight)||1;
    camera.top=size*Math.max(1,1/ratio)*.5;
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
  canvas.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    pointer=[e.clientX,e.clientY];
  };
  canvas.onpointermove=e=>{
    if(!pointer||!canvas.hasPointerCapture(e.pointerId)) return;
    turn((e.clientX-pointer[0])*.012,(e.clientY-pointer[1])*.012);
    pointer=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>{pointer=null;};
  canvas.ondblclick=()=>{goalZoom=goalZoom===1?1.42:1;draw();};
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
    dialog.addEventListener('close',()=>{
      host.append(panel);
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
