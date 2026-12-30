/* Splash: living black ink crawls in from the edges, is absorbed into the K76 mark,
   then the mark lets go and floods the screen black, which is where the home hero begins. */
import { LOGO_PATH } from '../logo-path.js'

const N = 18, FULL = 3, END = 4 // seconds: mark complete, screen black
const VERT = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;
uniform sampler2D uLogo;uniform vec2 uRes;uniform float uHalf,uT,uFar;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float e(float a,float b){float x=clamp((uT-a)/(b-a),0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
vec2 logo(vec2 p){vec2 b=vec2(1.3,.6),q=clamp(p,-b,b);return texture(uLogo,q/b*.5+.5).rg+length(p-q);}
`
/* Pass 1, small: the shape of the ink as a distance and its slope. It is smooth, so it scales up without blur. */
const SHAPE = HEAD + `uniform vec4 uLine[${N}];uniform vec3 uSeed[${N}];
float smin(float a,float b,float k){float m=max(k-abs(a-b),0.)/k;return min(a,b)-m*m*k*.25;}
float field(vec2 p){
  float set=e(2.05,2.8),k=mix(.16,.004,set),d=9.;
  for(int i=0;i<${N};i++){
    vec4 l=uLine[i];vec3 s=uSeed[i];vec2 a=l.xy,ab=l.zw-a;float L=length(ab),t=uT-s.x;
    float head=smoothstep(0.,1.05,t),tail=smoothstep(.7,1.75,t);if(head<=0.||tail>=1.)continue;
    vec2 u=ab/L,r=p-a;float x=dot(r,u)/L,y=r.x*-u.y+r.y*u.x,c=clamp(x,tail,max(head,tail));
    // the thread writhes most in the middle, and beads of ink run down it
    float off=(.17*sin(c*7.+s.z+uT*2.2)+.06*sin(c*15.-uT*3.+s.z*2.))*c*(1.-c)*4.;
    float bead=.5+.5*sin(c*L*7.-uT*7.+s.z*3.);bead*=bead*bead;
    float w=s.y*(.45+.9*bead*(1.-c*.5))+.22*exp(-c*L*3.2)*(1.-tail);
    w*=smoothstep(0.,.12,head)*(1.-smoothstep(.75,1.,tail));
    d=smin(d,length(vec2((x-c)*L,y-off))-w+smoothstep(.8,1.,tail)*.12,.16);
  }
  // the mark drinks: it fills from the inside in uneven tongues, swells, then tightens
  float g=e(.45,2.45),lg=logo(p).g;
  float front=length(p*vec2(.62,1.1))+.5*n(p*2.8+4.)-g*1.75+.18;
  lg-=(1.-set)*(.06*n(p*4.+vec2(uT*1.1,-uT*.8))-.012)*g;
  float m=max(.09*(1.-set)-abs(lg-front),0.)/.09;lg=max(lg,front)+m*m*.0225;
  d=smin(d,lg,k);
  // let go: the letters melt into one smooth pool before it spreads
  d=mix(d,length(max(abs(p)-vec2(.86,.13),0.))-.15,e(${(FULL + 0.02).toFixed(2)},${(FULL + 0.42).toFixed(2)}));
  float f=clamp((uT-${FULL.toFixed(2)})/.95,0.,1.);
  return d-f*f*f*(1.6-.6*f)*uFar*1.75*(.72+.5*n(p*1.3+uT*.4));
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uHalf;float d=field(p);
  o=vec4(d,vec2(field(p+vec2(.008,0))-d,field(p+vec2(0,.008))-d)/.008,1.);
}`
/* Pass 2, every screen pixel: edges, light and shadow */
const LIGHT = HEAD + `uniform sampler2D uShape;
vec3 S(vec2 uv){ // bicubic, so curves stay round
  vec2 z=vec2(textureSize(uShape,0)),x=uv*z-.5,f=fract(x);x-=f;
  vec2 a=f*f,b=a*f,w0=(1.-3.*f+3.*a-b)/6.,w1=(4.-6.*a+3.*b)/6.,w3=b/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=x-.5+w1/g0,h1=x+1.5+w3/g1;
  return (texture(uShape,vec2(h0.x,h0.y)/z).xyz*g0.x+texture(uShape,vec2(h1.x,h0.y)/z).xyz*g1.x)*g0.y+(texture(uShape,vec2(h0.x,h1.y)/z).xyz*g0.x+texture(uShape,vec2(h1.x,h1.y)/z).xyz*g1.x)*g1.y;}
float lamp(vec2 r,vec2 c,vec2 s,float a,float k){r-=c;r=mat2(cos(a),-sin(a),sin(a),cos(a))*r;vec2 q=smoothstep(s+k,s-k,abs(r));return q.x*q.y;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes,p=(gl_FragCoord.xy-.5*uRes)/uHalf;float px=1./uHalf;
  vec3 s=S(uv);float gl=length(s.yz),d=s.x/max(gl,.6);
  d=mix(d,logo(p).r,e(2.5,2.8)*(1.-e(${FULL.toFixed(2)},${(FULL + 0.15).toFixed(2)})));
  // paper: clean white, silver towards the corners, with a real cast shadow under the ink
  vec3 bg=mix(vec3(1.),vec3(.80,.86,.905),smoothstep(.25,1.15,length(p)/uFar));
  float sh=S(uv+vec2(-.03,.05)*uHalf/uRes).x;bg*=1.-vec3(.34,.30,.27)*smoothstep(.10,-.05,sh);
  // ink: a rounded, wet bead that mirrors a studio
  float flood=e(${FULL.toFixed(2)},${(FULL + 0.4).toFixed(2)}),R=mix(mix(.09,.03,e(2.1,2.85)),.34,flood),z=clamp(-d/R,0.,1.);
  vec2 q=p*3.4,rip=vec2(n(q+vec2(uT*.9,0))-n(q+vec2(.35+uT*.9,0)),n(q+vec2(9.,-uT*.7))-n(q+vec2(9.,.35-uT*.7)));
  vec2 t=s.yz/max(gl,.35)*(1.-z)*.93+rip*.55*(1.-e(2.2,2.9)+flood)*(1.-.85*z*flood);t*=min(1.,.97/max(length(t),1e-4));
  vec3 nn=vec3(t,sqrt(1.-dot(t,t)));vec2 r=2.*nn.z*nn.xy;
  float key=lamp(r,vec2(-.42,.62),vec2(.40,.15),.6,.05),fill=lamp(r,vec2(.62,-.42),vec2(.42,.05),.65,.05),top=lamp(r,vec2(.35,.78),vec2(.28,.035),-.35,.04);
  float fr=pow(1.-nn.z,3.);
  vec3 ink=vec3(.006,.007,.008)+vec3(1.)*key*.96+vec3(.72,.82,.9)*fill*.7+vec3(.9,.96,1.)*top*.75+vec3(.62,.72,.8)*fr*.42;
  ink+=vec3(.10,.12,.14)*smoothstep(.1,.9,r.y*.6-r.x*.5+.15)*(1.-z*.6);
  // one clean glint crosses the finished mark
  float sw=(p.x+p.y*.55+1.5)/3.-e(2.45,3.1)*1.15;ink+=vec3(.9,.96,1.)*(exp(-sw*sw*2600.)*.42+exp(-sw*sw*260.)*.13)*e(2.4,2.6)*(1.-flood);
  ink*=1.-e(${(FULL + 0.45).toFixed(2)},${(FULL + 0.8).toFixed(2)});
  vec3 c=mix(ink,bg,smoothstep(-.75*px,.75*px,d));
  o=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);
}`

/* Signed distance to the mark, measured in half logo widths */
function logoField(w = 780, hgt = 360) {
  const c = document.createElement('canvas'); c.width = w; c.height = hgt
  const x = c.getContext('2d', { willReadFrequently: true }), k = w / 2.6 / 656
  x.setTransform(k, 0, 0, -k, w / 2 - 696 * k, hgt / 2 + 235 * k); x.fill(new Path2D(LOGO_PATH), 'evenodd')
  const a = x.getImageData(0, 0, w, hgt).data, big = 1e9
  const edt = (inside) => { // half-covered edge pixels start at their true sub-pixel distance
    const f = new Float64Array(w * hgt)
    for (let i = 0; i < f.length; i++) { const v = a[i * 4 + 3] / 255, c = inside ? v : 1 - v; f[i] = c >= 1 ? 0 : c <= 0 ? big : Math.max(0, 0.5 - c) ** 2 }
    const pass = (n, at) => {
      const s = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let q, j = 0
      for (q = 0; q < n; q++) s[q] = f[at(q)]
      z[0] = -Infinity; z[1] = Infinity; v[0] = 0
      for (q = 1; q < n; q++) {
        let r; while ((r = (s[q] + q * q - s[v[j]] - v[j] * v[j]) / (2 * q - 2 * v[j])) <= z[j]) j--
        v[++j] = q; z[j] = r; z[j + 1] = Infinity
      }
      for (q = 0, j = 0; q < n; q++) { while (z[j + 1] < q) j++; f[at(q)] = (q - v[j]) ** 2 + s[v[j]] }
    }
    for (let i = 0; i < w; i++) pass(hgt, (q) => q * w + i)
    for (let i = 0; i < hgt; i++) pass(w, (q) => i * w + q)
    return f
  }
  const out = edt(true), inn = edt(false)
  const d = Float32Array.from(out, (v, i) => (Math.sqrt(v) - Math.sqrt(inn[i])) * 2.6 / w)
  // second channel: the same distance, softened, so light rolls over the bevels without stair-steps
  let soft = d
  for (let k = 0; k < 3; k++) for (const [n, m, step, row] of [[w, hgt, 1, w], [hgt, w, w, 1]]) {
    const b = new Float32Array(w * hgt), R = 4
    for (let j = 0; j < m; j++) {
      const v = (q) => soft[j * row + Math.min(n - 1, Math.max(0, q)) * step]
      let sum = 0; for (let q = -R; q <= R; q++) sum += v(q)
      for (let q = 0; q < n; q++) { b[j * row + q * step] = sum / (2 * R + 1); sum += v(q + R + 1) - v(q - R) }
    }
    soft = b
  }
  const data = new Float32Array(w * hgt * 2); for (let i = 0; i < d.length; i++) { data[i * 2] = d[i]; data[i * 2 + 1] = soft[i] }
  return { w, h: hgt, data }
}

/* onBlack: the screen is black. `at` draws one frame for testing. */
export function playInk(canvas, { half, onBlack, at }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: at != null })
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) throw new Error('WebGL unavailable')
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o }
  const vert = sh(gl.VERTEX_SHADER, VERT)
  const program = (src) => {
    const p = gl.createProgram(), f = sh(gl.FRAGMENT_SHADER, src)
    gl.attachShader(p, vert); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getShaderInfoLog(f) || gl.getProgramInfoLog(p))
    const at = {}
    return { use: () => gl.useProgram(p), u: (n) => (at[n] ??= gl.getUniformLocation(p, n)) }
  }
  const shape = program(SHAPE), light = program(LIGHT)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const texture = (unit) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const f = logoField(); texture(0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, f.w, f.h, 0, gl.RG, gl.FLOAT, f.data)
  const buf = texture(1), fbo = gl.createFramebuffer()
  // the picture is always drawn at screen sharpness; only the hidden shape pass gets coarser on slow devices
  const dpr = Math.min(devicePixelRatio || 1, 2)
  let coarse = 0.6, fw = 0, fh = 0, raf = 0, t = 0, last = 0, warm = 0, slow = 0, dead = false
  const size = () => {
    const W = canvas.clientWidth, H = canvas.clientHeight, hw = half(), X = W / 2 / hw, Y = H / 2 / hw
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); fw = Math.round(W * coarse); fh = Math.round(H * coarse)
    gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, fw, fh, 0, gl.RGBA, gl.HALF_FLOAT, null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, buf, 0)
    let s = 76; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
    const lines = [], seeds = []
    for (let i = 0; i < N; i++) {
      const a = (i + r() * 0.7) / N * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), k = Math.min(X / Math.abs(c || 1e-6), Y / Math.abs(q || 1e-6)) + 0.12
      lines.push(c * k, q * k, c * (0.35 + r() * 0.5), q * 0.2 + (r() - 0.5) * 0.1)
      seeds.push(r() * 0.5, 0.03 + r() * 0.045, r() * 6.28)
    }
    for (const [p, w, h, k] of [[shape, fw, fh, coarse], [light, canvas.width, canvas.height, dpr]]) {
      p.use(); gl.uniform1i(p.u('uLogo'), 0); gl.uniform2f(p.u('uRes'), w, h); gl.uniform1f(p.u('uHalf'), hw * k); gl.uniform1f(p.u('uFar'), Math.hypot(X, Y))
    }
    gl.uniform1i(light.u('uShape'), 1)
    shape.use(); gl.uniform4fv(shape.u('uLine'), lines); gl.uniform3fv(shape.u('uSeed'), seeds)
  }
  const draw = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, fw, fh); shape.use(); gl.uniform1f(shape.u('uT'), t); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); light.use(); gl.uniform1f(light.u('uT'), t); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  size()
  if (at != null) { t = at; draw(); return { stop() {} } }
  const tick = (now) => {
    if (dead) return
    raf = requestAnimationFrame(tick)
    const dt = (now - last) / 1000; last = now
    if (warm++ < 4) { draw(); return } // let the page settle and the graphics card warm up before the film rolls
    t += Math.min(dt, 0.1)
    if (dt > 0.024 && ++slow > 4 && coarse > 0.3) { coarse *= 0.75; slow = 0; size() }
    draw()
    if (t >= END) { cancelAnimationFrame(raf); onBlack?.() }
  }
  raf = requestAnimationFrame(tick)
  addEventListener('resize', size)
  return { stop() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', size) } }
}
