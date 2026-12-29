/* The K76 serpent. Every pixel of it is path traced in Blender (scripts/blender/serpent.py);
   this shader only moves the lights, the lids, the air and the camera a little. */
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `precision highp float;
uniform sampler2D uRim,uFace,uDepth,uLids;uniform vec2 uRes,uLook,uEye;uniform vec4 uFit;uniform float uT,uK,uRimOn,uFaceOn,uBlink;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
vec3 lin(vec3 c){return c*c*(c*.305+.682)+c*.0125;}
void main(){
  vec2 s=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uRes, uv=(s-uFit.xy)/uFit.zw;
  // the head sways on the neck, the neck swells with each breath, near parts shift more than far ones
  float head=1.-smoothstep(.45,.95,uv.y), br=sin(uT*.95);
  vec2 q=uv-vec2(.80,.72);float a=(.010*sin(uT*.41)+.006*sin(uT*.23+1.)-uLook.y*.014)*head*uK;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;
  q*=1.-.006*br*uK*(1.-head);uv=q+vec2(.80,.72);
  float d=texture2D(uDepth,clamp(uv,0.,1.)).r;uv-=uLook*vec2(.020,.010)*(d-.45)*uK;
  vec3 rim=vec3(0),face=vec3(0);
  vec2 e=smoothstep(vec2(0),vec2(.02),uv)*smoothstep(vec2(0),vec2(.02,.001),1.-uv);float in_=e.x*e.y;
  if(in_>0.){rim=lin(texture2D(uRim,uv).rgb);face=lin(texture2D(uFace,uv).rgb);
    vec2 l=(uv-uEye)/.15+.5,m=smoothstep(vec2(0),vec2(.12),l)*smoothstep(vec2(0),vec2(.12),1.-l);float k=m.x*m.y;
    if(k>0.&&uBlink>.001){l=clamp(l,.01,.99)*.5;
      vec3 rh=lin(texture2D(uLids,l).rgb),rs=lin(texture2D(uLids,l+vec2(.5,0)).rgb),fh=lin(texture2D(uLids,l+vec2(0,.5)).rgb),fs=lin(texture2D(uLids,l+.5).rgb);
      float a1=min(1.,uBlink*2.),a2=max(0.,uBlink*2.-1.);rim=mix(rim,mix(mix(rim,rh,a1),rs,a2),k);face=mix(face,mix(mix(face,fh,a1),fs,a2),k);}
    rim*=in_;face*=in_;}
  // a lamp drifting past, nudged by the pointer
  float beam=.62+.75*exp(-pow((uv.x-.34-uLook.x*.32-.07*sin(uT*.27))/.34,2.));
  vec3 c=(rim*uRimOn*(.92+.08*sin(uT*.6))+face*uFaceOn*beam*1.25)*2.;
  vec2 w=s*vec2(uRes.x/uRes.y,1.);float f=fbm(w*2.1+vec2(uT*.035,uT*.02)+fbm(w*3.+uT*.03)*.9);
  float shaft=exp(-pow((s.x-.80+(s.y)*.28)/.36,2.))*(1.-s.y*.55);
  float mist=smoothstep(.36,.85,f)*shaft*uRimOn;c+=vec3(.92,.96,1.)*mist*.042*(1.15-d);
  c=c*(1.-.25*mist*(1.-d));
  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.45);
  c+=(h(gl_FragCoord.xy+fract(uT)*61.)-.5)*.028*smoothstep(0.,.05,c.g+.012);
  gl_FragColor=vec4(c,1.);}`

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
const ease = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export const EYE = [0.5374, 0.3833]

export function mountCreature(canvas, { onReady, still = false, time = 6 } = {}) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: still })
  if (!gl) throw new Error('WebGL unavailable')
  let dead = false, raf = 0, seen = true, start = 0, last = 0, slow = 0, scale = 1
  const look = [0, 0], goal = [0, 0], off = new AbortController()
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u = (n) => gl.getUniformLocation(pr, n), U = Object.fromEntries(['uRes', 'uLook', 'uEye', 'uFit', 'uT', 'uK', 'uRimOn', 'uFaceOn', 'uBlink'].map((n) => [n, u(n)]))

  const size = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 1.75) * scale
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr)); gl.viewport(0, 0, canvas.width, canvas.height)
    const ar = r.width / r.height, img = 1 / .9
    // wide screens: fill the height and stand to the right of the copy; phones: frame the head
    let hgt = ar > .95 ? 1 : 1.0, wid = hgt * img / ar
    if (r.width < 700) { wid = Math.max(1.04, wid); hgt = wid * ar / img }
    const x = r.width < 700 ? .5 - wid * .5 : 1 - wid * .885, y = r.width < 700 ? Math.min(0, .46 - hgt * .40) : 1 - hgt
    gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform4f(U.uFit, x, y, wid, hgt)
  }
  const blink = (t) => { const p = 5.7, k = Math.floor(t / p), at = 2.2 + 2.6 * Math.abs(Math.sin(k * 12.9)), d = t - k * p - at; return d < 0 || d > .42 ? 0 : d < .13 ? ease(d / .13) : 1 - ease((d - .13) / .29) }
  const draw = (t) => {
    gl.uniform1f(U.uT, t); gl.uniform1f(U.uK, 1); gl.uniform2f(U.uLook, look[0], look[1])
    gl.uniform1f(U.uRimOn, still ? 1 : ease(t / 2)); gl.uniform1f(U.uFaceOn, still ? 1 : ease((t - .7) / 2.2))
    gl.uniform1f(U.uBlink, still ? 0 : t < 2.6 ? 1 - ease((t - 1.5) / .9) : blink(t))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const tick = (now) => {
    raf = requestAnimationFrame(tick)
    if (!start) start = now
    const dt = Math.min(.1, (now - last) / 1000); last = now
    for (const i of [0, 1]) look[i] += (goal[i] - look[i]) * (1 - Math.exp(-dt * 1.6))
    if (now - start > 1500 && scale > .55) { slow = dt > .03 ? slow + 1 : Math.max(0, slow - .5); if (slow > 14) { scale *= .82; slow = 0; size() } }
    draw((now - start) / 1000)
  }
  const run = () => { cancelAnimationFrame(raf); raf = 0; if (!dead && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick) } }

  const q = Math.min(innerWidth, 1200) * (devicePixelRatio || 1) < 1000 ? '-sm' : ''
  const ready = Promise.all(['rim', 'face', 'depth', 'lids'].map((n) => load(`/creature/${n}${n === 'rim' || n === 'face' ? q : ''}.webp`))).then((imgs) => {
    if (dead) return
    imgs.forEach((im, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.uniform1i(u(['uRim', 'uFace', 'uDepth', 'uLids'][i]), i)
    })
    gl.uniform2f(U.uEye, ...EYE); size()
    if (still) { draw(time); onReady?.(); return }
    const on = (t, n, f) => t.addEventListener(n, f, { signal: off.signal, passive: true })
    on(window, 'pointermove', (e) => { if (e.pointerType !== 'touch') { goal[0] = e.clientX / innerWidth * 2 - 1; goal[1] = e.clientY / innerHeight * 2 - 1 } })
    on(document, 'visibilitychange', run)
    const ro = new ResizeObserver(size); ro.observe(canvas); const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() }); io.observe(canvas)
    off.signal.addEventListener('abort', () => { ro.disconnect(); io.disconnect() })
    draw(0); run(); onReady?.()
  })
  return { ready, dispose() { dead = true; cancelAnimationFrame(raf); off.abort(); gl.getExtension('WEBGL_lose_context')?.loseContext() } }
}
