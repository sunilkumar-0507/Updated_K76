/* Splash: living black ink crawls in from the edges, is absorbed into the K76 mark,
   then the mark lets go and floods the screen black, which is where the home hero begins. */
import { LOGO_PATH } from '../logo-path.js'

const N = 18, FULL = 2.75, END = 3.6 // seconds: mark complete, screen black
const VERT = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uLogo;uniform vec2 uRes;uniform float uHalf,uT,uFar;uniform vec4 uLine[${N}];uniform vec3 uSeed[${N}];out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float e(float a,float b){return smoothstep(a,b,uT);}
float smin(float a,float b,float k){float m=max(k-abs(a-b),0.)/k;return min(a,b)-m*m*k*.25;}
float logo(vec2 p){vec2 b=vec2(1.3,.6),q=clamp(p,-b,b);return texture(uLogo,q/b*.5+.5).r+length(p-q);}
float field(vec2 p){
  float set=e(2.,2.6),k=mix(.16,.004,set),d=9.;
  for(int i=0;i<${N};i++){
    vec4 l=uLine[i];vec3 s=uSeed[i];vec2 a=l.xy,ab=l.zw-a;float L=length(ab),t=uT-s.x;
    float head=smoothstep(0.,.95,t),tail=smoothstep(.7,1.55,t);if(head<=0.||tail>=1.)continue;
    vec2 u=ab/L,r=p-a;float x=dot(r,u)/L,y=r.x*-u.y+r.y*u.x,c=clamp(x,tail,max(head,tail));
    // the thread writhes most in the middle, and beads of ink run down it
    float off=(.17*sin(c*7.+s.z+uT*2.6)+.07*sin(c*17.-uT*4.+s.z*2.))*c*(1.-c)*4.;
    float bead=pow(.5+.5*sin(c*L*7.-uT*9.+s.z*3.),3.);
    float w=s.y*(.3+.9*bead*(1.-c*.5))+.2*exp(-c*L*3.2)*(1.-tail);
    w*=smoothstep(0.,.12,head)*(1.-smoothstep(.75,1.,tail));
    d=smin(d,length(vec2((x-c)*L,y-off))-w+smoothstep(.8,1.,tail)*.12,.16);
  }
  // the mark drinks: it fills from the inside in uneven tongues, swells, then tightens
  float g=e(.55,2.05),lg=logo(p);
  float front=length(p*vec2(.62,1.1))+.55*n(p*3.2+4.)-g*1.75+.18;
  lg-=(1.-set)*(.055*n(p*5.+vec2(uT*1.4,-uT))-.012)*g;
  float m=max(.09*(1.-set)-abs(lg-front),0.)/.09;lg=max(lg,front)+m*m*.0225;
  d=smin(d,lg,k);
  float f=clamp((uT-${FULL.toFixed(2)})/.92,0.,1.);
  return d-f*f*uFar*1.7*(.62+.75*n(p*1.7+uT*.5));
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*uRes)/uHalf;float px=1./uHalf,d=field(p);vec2 E=vec2(.012,0.);
  vec2 g=vec2(field(p+E.xy)-d,field(p+E.yx)-d)/E.x;
  vec3 bg=mix(vec3(1.),vec3(.863,.902,.933),smoothstep(.1,1.,length(p)/uFar*1.25));
  bg*=1.-.2*exp(-max(d,0.)*13.);
  // wet surface: a dome that flattens away from the edge, lit by two softboxes
  float z=clamp(-d/.085,0.,1.);float bend=(1.-z)*(1.-z);
  vec2 rip=vec2(n(p*6.+uT*.8),n(p*6.-uT*.7+9.))-.5;
  vec3 nn=normalize(vec3(g*bend*1.5+rip*.35,1.));float wet=1.-e(2.25,2.7);wet=max(wet,.55*e(2.8,3.)*(1.-e(3.3,3.55)));
  float s1=smoothstep(.80,.97,dot(nn,normalize(vec3(-.55,.75,.75)))),s2=smoothstep(.86,.99,dot(nn,normalize(vec3(.8,-.35,.7))));
  float fr=pow(1.-nn.z,2.5);
  vec3 ink=vec3(.004)+wet*(vec3(.95,.98,1.)*s1*.85+vec3(.6,.68,.76)*s2*.35+vec3(.5,.58,.66)*fr*.35);
  o=vec4(mix(ink,bg,smoothstep(-px,px,d/max(length(g),.6))),1.);
}`

/* Signed distance to the mark, measured in half logo widths */
function logoField(w = 780, hgt = 360) {
  const c = document.createElement('canvas'); c.width = w; c.height = hgt
  const x = c.getContext('2d', { willReadFrequently: true }), k = w / 2.6 / 656
  x.setTransform(k, 0, 0, -k, w / 2 - 696 * k, hgt / 2 + 235 * k); x.fill(new Path2D(LOGO_PATH), 'evenodd')
  const a = x.getImageData(0, 0, w, hgt).data, big = 1e9
  const edt = (inside) => {
    const f = new Float64Array(w * hgt); for (let i = 0; i < f.length; i++) f[i] = (a[i * 4 + 3] > 127) === inside ? 0 : big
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
  return { w, h: hgt, data: Float32Array.from(out, (v, i) => (Math.sqrt(v) - Math.sqrt(inn[i])) * 2.6 / w) }
}

/* onBlack: the screen is black. `at` draws one frame for testing. */
export function playInk(canvas, { half, onBlack, at }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: at != null })
  if (!gl) throw new Error('WebGL unavailable')
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o }
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); gl.useProgram(pr)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const f = logoField(); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, f.w, f.h, 0, gl.RED, gl.FLOAT, f.data)
  for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  const u = (n) => gl.getUniformLocation(pr, n), uT = u('uT')
  let scale = Math.min(devicePixelRatio || 1, 1.5), raf = 0, t = 0, last = 0, slow = 0, dead = false
  const size = () => {
    const W = canvas.clientWidth, H = canvas.clientHeight, hw = half(), X = W / 2 / hw, Y = H / 2 / hw
    canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale); gl.viewport(0, 0, canvas.width, canvas.height)
    let s = 76; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
    const lines = [], seeds = []
    for (let i = 0; i < N; i++) {
      const a = (i + r() * 0.7) / N * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), k = Math.min(X / Math.abs(c || 1e-6), Y / Math.abs(q || 1e-6)) + 0.12
      lines.push(c * k, q * k, c * (0.35 + r() * 0.5), q * 0.2 + (r() - 0.5) * 0.1)
      seeds.push(r() * 0.5, 0.03 + r() * 0.045, r() * 6.28)
    }
    gl.uniform2f(u('uRes'), canvas.width, canvas.height); gl.uniform1f(u('uHalf'), hw * scale); gl.uniform1f(u('uFar'), Math.hypot(X, Y))
    gl.uniform4fv(u('uLine'), lines); gl.uniform3fv(u('uSeed'), seeds)
  }
  const draw = () => { gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  size()
  if (at != null) { t = at; draw(); return { stop() {} } }
  const tick = (now) => {
    if (dead) return
    const dt = last ? (now - last) / 1000 : 0; last = now; t += Math.min(dt, 0.12)
    if (dt > 0.03 && ++slow > 5 && scale > 0.5) { scale *= 0.75; slow = 0; size() }
    draw()
    if (t >= END) { onBlack?.(); return }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)
  addEventListener('resize', size)
  return { stop() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', size); gl.getExtension('WEBGL_lose_context')?.loseContext() } }
}
