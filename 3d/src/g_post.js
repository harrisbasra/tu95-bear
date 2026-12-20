/* ---------- HD post-processing (the High quality setting, WebGL 2) ---------- */
// The scene renders exactly as it would to the screen, but into a 4x multisampled target (sharper edges than the
// canvas's own antialiasing at high pixel ratios). Its bright parts are blurred at half and quarter size into a bloom,
// so runway lights, the sun on metal and lit windows glow; one last pass adds the bloom, a gentle grade (a little
// contrast and saturation), a soft vignette and a touch of dither against banding. Medium and Low skip all of it.
const POST={rt:null,w:0,h:0,half:[],quart:[],scene:new THREE.Scene(),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad:null,mats:null};
function postOn(){return progress.quality==='high'&&renderer.capabilities.isWebGL2;}
function postShader(frag,uniforms){return new THREE.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:frag});}
function postInit(){if(POST.mats)return;
  POST.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);POST.quad.frustumCulled=false;POST.scene.add(POST.quad);
  // bright pass: what is over the threshold, eased in
  const bright=postShader(`uniform sampler2D t;uniform float th;varying vec2 vUv;
void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+0.25,l),1.0);}`,{t:{value:null},th:{value:0.78}});
  // separable 9-tap Gaussian
  const blur=postShader(`uniform sampler2D t;uniform vec2 d;varying vec2 vUv;
void main(){vec3 c=texture2D(t,vUv).rgb*0.2270270;
c+=(texture2D(t,vUv+d*1.3846154).rgb+texture2D(t,vUv-d*1.3846154).rgb)*0.3162162;
c+=(texture2D(t,vUv+d*3.2307692).rgb+texture2D(t,vUv-d*3.2307692).rgb)*0.0702703;gl_FragColor=vec4(c,1.0);}`,{t:{value:null},d:{value:new THREE.Vector2()}});
  const comp=postShader(`uniform sampler2D t,b1,b2;uniform float bloom,sat,con,vig;uniform vec2 res;varying vec2 vUv;
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 c=texture2D(t,vUv).rgb+(texture2D(b1,vUv).rgb*0.65+texture2D(b2,vUv).rgb*0.85)*bloom;
c=mix(vec3(dot(c,vec3(0.2126,0.7152,0.0722))),c,sat);c=clamp((c-0.5)*con+0.5,0.0,1.0);
vec2 q=vUv-0.5;c*=1.0-vig*dot(q,q)*1.6;c+=(rnd(vUv*res)-0.5)/255.0;gl_FragColor=vec4(c,1.0);}`,
    {t:{value:null},b1:{value:null},b2:{value:null},bloom:{value:0.55},sat:{value:1.06},con:{value:1.04},vig:{value:0.22},res:{value:new THREE.Vector2()}});
  POST.mats={bright,blur,comp};}
function postTargets(w,h){if(POST.rt&&POST.w===w&&POST.h===h)return;for(const t of [POST.rt,...POST.half,...POST.quart])if(t)t.dispose();POST.w=w;POST.h=h;
  const o={minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false};
  // the scene target keeps the screen's encoding, so every material (and the custom sky and light shaders) looks as before
  POST.rt=new THREE.WebGLMultisampleRenderTarget(w,h,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,format:THREE.RGBAFormat,encoding:THREE.sRGBEncoding});POST.rt.samples=4;
  POST.half=[0,1].map(()=>new THREE.WebGLRenderTarget(Math.max(1,w>>1),Math.max(1,h>>1),o));POST.quart=[0,1].map(()=>new THREE.WebGLRenderTarget(Math.max(1,w>>2),Math.max(1,h>>2),o));}
function postPass(mat,target){POST.quad.material=mat;renderer.setRenderTarget(target);renderer.render(POST.scene,POST.cam);}
function renderFrame(){if(!postOn()){renderer.setRenderTarget(null);renderer.render(scene,camera);return;}
  postInit();const v=renderer.getDrawingBufferSize(new THREE.Vector2());postTargets(v.x,v.y);const M=POST.mats;
  renderer.setRenderTarget(POST.rt);renderer.render(scene,camera);
  M.bright.uniforms.t.value=POST.rt.texture;postPass(M.bright,POST.half[0]);
  const blur=(a,b,w,h)=>{M.blur.uniforms.t.value=a.texture;M.blur.uniforms.d.value.set(1/w,0);postPass(M.blur,b);M.blur.uniforms.t.value=b.texture;M.blur.uniforms.d.value.set(0,1/h);postPass(M.blur,a);};
  blur(POST.half[0],POST.half[1],POST.half[0].width,POST.half[0].height);
  M.blur.uniforms.t.value=POST.half[0].texture;M.blur.uniforms.d.value.set(0,0);postPass(M.blur,POST.quart[0]);
  blur(POST.quart[0],POST.quart[1],POST.quart[0].width,POST.quart[0].height);
  // night: lights carry the picture, so they bloom more; by day, less, so the sky doesn't turn milky
  const night=W3.skyName==='night'?1:W3.skyName==='evening'?0.6:0;M.comp.uniforms.bloom.value=0.35+night*0.45;M.bright.uniforms.th.value=0.86-night*0.18;
  M.comp.uniforms.t.value=POST.rt.texture;M.comp.uniforms.b1.value=POST.half[0].texture;M.comp.uniforms.b2.value=POST.quart[0].texture;M.comp.uniforms.res.value.set(v.x,v.y);
  postPass(M.comp,null);}
