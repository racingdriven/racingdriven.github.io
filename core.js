// Base de render: sombras en cascada, bruma con luz solar, HDR y postproceso (oclusión, resplandor, desenfoque de movimiento, revelado)
import { load } from './net.js';
import * as T from './lib/three.module.js';
export const SUN = new T.Vector3(-.5, .66, .54).normalize();   // la dirección cambia con cada tramo

const rep = (s, a, b) => { if (!s.includes(a)) throw new Error('trozo de shader no encontrado: ' + a.slice(0, 60)); return s.replace(a, () => b); };
const orig = {};
export const FR = { value: 0 }, LODB = { value: 0 }, LOD = { value: 1 }; // sesgo de detalle de texturas cuando la imagen se reconstruye a más resolución
// Se aplica antes de compilar ningún material. Las constantes de bruma son propias de cada tramo.
export function patchChunks(th) {
  const C = T.ShaderChunk; for (const k of ['lights_fragment_begin', 'shadowmap_pars_fragment', 'fog_pars_vertex', 'fog_vertex', 'fog_pars_fragment', 'fog_fragment']) orig[k] ??= C[k];
  let s = orig.lights_fragment_begin; const a = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); if (a < 0 || b < 0) throw new Error('three.js no compatible');
  C.lights_fragment_begin = s.slice(0, a) + `float gSh=1.;vec3 gSunC=vec3(0.),gSunD=vec3(0.,1.,0.);
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  { DirectionalLight dl=directionalLights[0]; getDirectionalLightInfo(dl,directLight); gSunC=directLight.color; gSunD=directLight.direction;
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if(receiveShadow) gSh=csmShadow();
  #endif
  #if defined( USE_FOG )
    gSh*=cloudSh(vFogP+cameraPosition);
  #endif
  directLight.color*=gSh;
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#endif
` + s.slice(b);
  const L = i => `getShadow(directionalShadowMap[${i}],directionalLightShadows[${i}].shadowMapSize,1.,directionalLightShadows[${i}].shadowBias,directionalLightShadows[${i}].shadowRadius,vDirectionalShadowCoord[${i}])`;
  C.shadowmap_pars_fragment = orig.shadowmap_pars_fragment + `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
float csmE(vec4 c){vec3 p=abs(c.xyz/c.w-.5)*2.;return max(p.x,p.y);}
float csmShadow(){
  float e=csmE(vDirectionalShadowCoord[0]),s=1.;
  #if NUM_DIR_LIGHT_SHADOWS > 1
  float k=smoothstep(.80,.97,e);
  if(k<1.) s=${L(0)};
  if(k>0.){ float e1=csmE(vDirectionalShadowCoord[1]),k1=smoothstep(.86,.98,e1),s1=1.;
    if(k1<1.) s1=${L(1)};
    #if NUM_DIR_LIGHT_SHADOWS > 2
    if(k1>0.){ float k2=smoothstep(.8,.98,csmE(vDirectionalShadowCoord[2])),s2=1.; if(k2<1.) s2=mix(${L(2)},1.,k2); s1=mix(s1,s2,k1); }
    #else
    s1=mix(s1,1.,k1);
    #endif
    s=mix(s,s1,k); }
  #else
  s=mix(${L(0)},1.,smoothstep(.85,.98,e));
  #endif
  return s; }
#endif`;
  const v3 = v => `vec3(${v.map(q => (+q).toFixed(5)).join(',')})`, S = [SUN.x, SUN.y, SUN.z];
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogP;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\nvFogP=mvPosition.xyz*mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment = `#ifdef USE_FOG
uniform vec3 fogColor;varying vec3 vFogP;uniform float fogDensity;
vec4 airFog(vec3 p,vec3 cam){float d=length(p);vec3 v=p/max(d,.001);float k=${(th.fogK ?? .004).toFixed(5)},y=p.y*k,h=exp(-max(cam.y-${(th.fogY ?? 90).toFixed(1)},0.)*k);float o=fogDensity*d*h*(abs(y)>.001?(1.-exp(-y))/y:1.);float m=max(dot(v,${v3(S)}),0.);
return vec4(fogColor+${v3(th.fogSun || [1.1, .85, .55])}*(pow(m,8.)*.35+pow(m,2.)*.10),1.-exp(-o));}
#endif`;
  // sombras de las nubes sobre el paisaje: manchas anchas de borde blando
  C.fog_pars_fragment += `
#ifdef USE_FOG
float clH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float clN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(clH(i),clH(i+vec2(1.,0.)),f.x),mix(clH(i+vec2(0.,1.)),clH(i+1.),f.x),f.y);}
float cloudSh(vec3 w){vec2 p=(w.xz-w.y*vec2(${(SUN.x / SUN.y).toFixed(4)},${(SUN.z / SUN.y).toFixed(4)}))/${(th.cloudR ?? 330).toFixed(1)};float n=clN(p)*.62+clN(p*2.3+7.)*.27+clN(p*5.1+3.)*.11;return 1.-${(th.cloud ?? .5).toFixed(2)}*smoothstep(.50,.66,n)*mix(.22,1.,smoothstep(70.,520.,distance(w,cameraPosition)));}
#endif`;
  C.fog_fragment = '#ifdef USE_FOG\n{vec4 af=airFog(vFogP,cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,af.rgb,af.a);}\n#endif';
}

const FS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass = (fragmentShader, uniforms, defines = {}) => new T.ShaderMaterial({ vertexShader: FS, fragmentShader, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false });
export class Post {
  constructor(r, q, th) {
    this.r = r; this.q = q; this.w = this.h = 0; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.quad);
    this.pv = new T.Matrix4(); this.first = true; const V = () => new T.Vector2();
    this.mAO = pass(`varying vec2 vU;uniform sampler2D tD;uniform mat4 uPi;uniform vec2 uPx;uniform float uP11;uniform float uT;
      vec3 vp(vec2 u){float z=texture2D(tD,u).x;vec4 p=uPi*vec4(u*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=vp(vU);float D=-p.z;if(D>170.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
        vec3 a=vp(vU+vec2(uPx.x,0.))-p,b=p-vp(vU-vec2(uPx.x,0.)),c=vp(vU+vec2(0.,uPx.y))-p,d=p-vp(vU-vec2(0.,uPx.y));vec3 dx=abs(a.z)<abs(b.z)?a:b,dy=abs(c.z)<abs(d.z)?c:d;vec3 n=normalize(cross(dx,dy));
        float R=D<14.?.55:mix(.55,2.4,clamp((D-14.)/50.,0.,1.));float rs=min(R*uP11/D*.5,.14);float ph=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832;float o=0.;
        for(int i=0;i<NS;i++){float f=(float(i)+.5)/float(NS);float t=ph+float(i)*2.39996;vec2 q=vec2(cos(t),sin(t)*uPx.y/uPx.x)*rs*sqrt(f);vec3 v=vp(vU+q)-p;float l=length(v);float h=max(dot(v,n)/max(l,.001)-.12,0.);o+=h*smoothstep(R*1.6,R*.25,l);}
        o=1.-clamp(o/float(NS)*1.9,0.,1.);gl_FragColor=vec4(mix(o,1.,smoothstep(100.,170.,D)),D/200.,0.,1.);}`, { tD: { value: null }, uPi: { value: new T.Matrix4() }, uPx: { value: V() }, uP11: { value: 1 }, uT: { value: 0 } }, { NS: q.ao || 8 });
    this.mBl = pass(`varying vec2 vU;uniform sampler2D tA;uniform vec2 uD;void main(){vec2 c=texture2D(tA,vU).xy;float s=c.x,w=1.;for(int i=-2;i<=2;i++){if(i==0)continue;vec2 t=texture2D(tA,vU+uD*float(i)).xy;float k=max(0.,1.-abs(t.y-c.y)*200./(.25+c.y*12.));s+=t.x*k;w+=k;}gl_FragColor=vec4(s/w,c.y,0.,1.);}`, { tA: { value: null }, uD: { value: V() } });
    this.mDn = pass(`varying vec2 vU;uniform sampler2D tA;uniform vec2 uPx;uniform float uF;vec3 s(vec2 o){vec3 c=min(texture2D(tA,vU+o*uPx).rgb,vec3(40.));if(uF>.5){float l=max(max(c.r,c.g),c.b);c*=max(l-1.15,0.)/max(l,.001)/(1.+l*.06);}return c;}
      void main(){vec3 a=s(vec2(0.))*.25+(s(vec2(-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.)))*.125+(s(vec2(2.,0.))+s(vec2(-2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(a,1.);}`, { tA: { value: null }, uPx: { value: V() }, uF: { value: 0 } });
    this.mUp = pass(`varying vec2 vU;uniform sampler2D tA;uniform vec2 uPx;void main(){vec3 a=vec3(0.);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)a+=texture2D(tA,vU+vec2(float(i),float(j))*uPx).rgb*(i==0?2.:1.)*(j==0?2.:1.);gl_FragColor=vec4(a/16.*.85,1.);}`, { tA: { value: null }, uPx: { value: V() } }); this.mUp.blending = T.AdditiveBlending; this.mUp.transparent = true;
    // Reconstrucción temporal: la escena se dibuja con un desplazamiento distinto en cada fotograma y se acumula a la resolución de la pantalla
    this.mTa = pass(`varying vec2 vU;uniform sampler2D tC,tD,tH,tA;uniform mat4 uRe,uCr,uCl;uniform vec3 uBx,uBc;uniform mat4 uRr[3],uRl[3];uniform vec3 uRb[3],uRd[3];uniform int uRn;uniform vec2 uIn,uOut,uJ;uniform float uRst,uK;
      
#define tL(s,u) textureLod(s,u,0.)
vec3 tm(vec3 c){return c/(1.+max(c.r,max(c.g,c.b)));}vec3 it(vec3 c){return c/max(1.-max(c.r,max(c.g,c.b)),.004);}
      vec3 yc(vec3 c){return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}vec3 rgb(vec3 c){float t=c.x-c.z;return vec3(t+c.y,c.x+c.z,t-c.y);}
      vec3 cur(vec2 u){vec3 c=max(tL(tC,u).rgb,vec3(0.));
      #if AO > 0
        c*=mix(vec3(.10,.11,.14),vec3(1.),tL(tA,u).x);
      #endif
        return yc(tm(min(c,vec3(60.))));}
      vec3 hist(vec2 u){vec2 p=u*uOut,c=floor(p-.5)+.5,f=p-c,f2=f*f,f3=f2*f;vec2 w0=f2-.5*(f3+f),w1=1.5*f3-2.5*f2+1.,w3=.5*(f3-f2),w2=1.-w0-w1-w3,w12=w1+w2,t0=(c-1.)/uOut,t3=(c+2.)/uOut,t=(c+w2/w12)/uOut;
        float a=w12.x*w0.y,b=w0.x*w12.y,d=w12.x*w12.y,e=w3.x*w12.y,g=w12.x*w3.y;return max((tL(tH,vec2(t.x,t0.y)).rgb*a+tL(tH,vec2(t0.x,t.y)).rgb*b+tL(tH,t).rgb*d+tL(tH,vec2(t3.x,t.y)).rgb*e+tL(tH,vec2(t.x,t3.y)).rgb*g)/(a+b+d+e+g),vec3(0.));}
      void main(){vec2 p=vU*uIn+uJ,c0=floor(p),q=c0+.5;vec3 s=vec3(0.),sw=vec3(0.),m=vec3(0.),m2=vec3(0.),mn=vec3(9.),mx=vec3(-9.);float W=0.,Ww=0.,bw=0.,zn=1.;vec2 zu=vU;
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 a=q+vec2(float(i),float(j)),u=a/uIn;vec3 c=cur(u);vec2 d0=a-p,d=d0*clamp(uK,1.,1.3);float w=exp(-dot(d,d)*1.8),wd=exp(-dot(d0,d0)*1.9);sw+=c*wd;Ww+=wd;s+=c*w;W+=w;bw=max(bw,w);m+=c;m2+=c*c;mn=min(mn,c);mx=max(mx,c);float z=tL(tD,u).x;if(z<zn){zn=z;zu=u;}}
        s/=max(W,1e-5);sw/=Ww;m/=9.;vec3 sd=sqrt(max(m2/9.-m*m,vec3(0.)));
        
        {vec2 b0=floor(p-.5)+.5,bf=p-b0;float za=tL(tD,b0/uIn).x,zb=tL(tD,(b0+vec2(1.,0.))/uIn).x,zc=tL(tD,(b0+vec2(0.,1.))/uIn).x,zd=tL(tD,(b0+1.)/uIn).x,zi=mix(mix(za,zb,bf.x),mix(zc,zd,bf.x),bf.y);if((1.-zi)<(1.-zn)*1.12&&(1.-min(min(za,zb),min(zc,zd)))<(1.-max(max(za,zb),max(zc,zd)))*1.12)zn=zi;} // en superficies continuas, profundidad interpolada: sin escalones de fila en fila
        vec4 h=vec4(vU*2.-1.,zn*2.-1.,1.);vec4 l=uCl*h;l/=l.w;vec3 bx=abs(l.xyz-uBc)-uBx;vec4 r=max(bx.x,max(bx.y,bx.z))<0.?uCr*h:uRe*h;for(int i=0;i<3;i++){if(i>=uRn)break;vec4 l2=uRl[i]*h;vec3 b2=abs(l2.xyz/l2.w-uRd[i])-uRb[i];if(max(b2.x,max(b2.y,b2.z))<0.)r=uRr[i]*h;}vec2 hu=r.xy/r.w*.5+.5;
        vec2 mv=(hu-vU)*uOut;float sp=length(mv);bool out_=uRst>.5||r.w<=0.||hu.x<0.||hu.y<0.||hu.x>1.||hu.y>1.;
        if(out_){gl_FragColor=vec4(it(rgb(sw)),1.);return;}float nh=max(tL(tH,hu).a,1.);
        vec3 H=yc(tm(hist(hu)));float g=mix(1.35,.95,clamp(sp/14.,0.,1.));vec3 lo=max(mn,m-sd*g),hi=min(mx,m+sd*g);vec3 cc=(lo+hi)*.5,ex=(hi-lo)*.5+1e-4,dv=H-cc,ts=abs(dv/ex);float k=max(ts.x,max(ts.y,ts.z));vec3 Hc=k>1.?cc+dv/k:H;
        float al=mix(.055,.13,clamp(sp/22.,0.,1.))*mix(.35,1.,bw);float ch=clamp((k-1.)*.03,0.,.16);
        // asfalto que el coche acaba de destapar: no tiene pasado del que tirar y salía pixelado, como un cuadrado pegado detrás. Se promedia con lo de alrededor
        float wk=smoothstep(uBx.x+.9,uBx.x+.1,abs(l.x))*step(0.,l.z)*smoothstep(uBc.z+uBx.z+13.,uBc.z+uBx.z+3.,l.z)*step(l.y,uBc.y-uBx.y+.35)*step(uBc.y-uBx.y-1.6,l.y)*smoothstep(1.5,9.,sp)*step(0.,max(bx.x,max(bx.y,bx.z)));
        if(wk>.02){float z0=1.-tL(tD,vU).x;vec3 b=sw*.6;float bn=.6;for(int i=0;i<12;i++){float a=float(i)*2.4,rr=.7+float(i)*.27;vec2 u=(p+vec2(cos(a),sin(a))*rr)/uIn;float zr=(1.-tL(tD,u).x)/max(z0,1e-6);if(zr<1.3&&zr>.72){b+=cur(u);bn+=1.;}}b/=bn;s=mix(s,b,wk);sw=mix(sw,b,wk);float ze=1.-(r.z/r.w*.5+.5),oc=0.;for(int i=0;i<16;i++){float a=float(i)*2.4;vec2 u=hu+vec2(cos(a),sin(a))*(.6+float(i)*.55)/uIn;oc+=smoothstep(1.04,1.2,(1.-tL(tD,u).x)/max(ze,1e-6));}oc=smoothstep(0.,.45,oc/16.);vec3 Hs=yc(tm(max(tL(tH,hu).rgb,vec3(0.))));Hs=b+clamp(Hs-b,vec3(-.022,-.006,-.006),vec3(.022,.006,.006));Hc=mix(Hc,mix(Hs,b,oc),wk);nh=mix(nh,min(nh,2.),oc*wk);}
        al=max(clamp(al+ch,.02,.3),1./(nh+1.));gl_FragColor=vec4(it(rgb(mix(Hc,mix(s,sw,clamp(max(ch*8.,1.-nh/6.),0.,1.)),al))),min(nh+1.,24.));}`,
      { tC: { value: null }, tD: { value: null }, tH: { value: null }, tA: { value: null }, uRe: { value: new T.Matrix4() }, uCr: { value: new T.Matrix4() }, uCl: { value: new T.Matrix4() }, uBx: { value: new T.Vector3(1.05, .74, 2.3) }, uBc: { value: new T.Vector3(0, .22, 0) }, uRn: { value: 0 }, uRr: { value: [0, 1, 2].map(() => new T.Matrix4()) }, uRl: { value: [0, 1, 2].map(() => new T.Matrix4()) }, uRb: { value: [0, 1, 2].map(() => new T.Vector3()) }, uRd: { value: [0, 1, 2].map(() => new T.Vector3()) }, uIn: { value: V() }, uOut: { value: V() }, uJ: { value: V() }, uRst: { value: 1 }, uK: { value: 1 } }, { AO: q.ao ? 1 : 0 });
    this.mFi = pass(`varying vec2 vU;uniform sampler2D tC,tD,tA,tB;uniform mat4 uRe;uniform vec2 uPx;uniform float uE,uMB,uT,uV,uDmg,uSh;uniform vec3 uG;
      vec3 aces(vec3 c){c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);}
      void main(){vec3 c;
      #if MB > 0
        float z=texture2D(tD,vU).x;vec4 h=vec4(vU*2.-1.,z*2.-1.,1.),q=uRe*h;vec2 v=(h.xy-q.xy/q.w)*.5*uMB;float l=length(v);v*=min(1.,.045/max(l,1e-5));
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;c=vec3(0.);float w=0.;float zl=1.-z;
        if(l<.0008||zl>.0135)c=texture2D(tC,vU).rgb;else{for(int i=0;i<MB;i++){vec2 u=vU+v*((float(i)+.5+j)/float(MB)-.5);float zi=1.-texture2D(tD,u).x;float k=zi>.0135?.0:1.;c+=min(texture2D(tC,u).rgb,vec3(30.))*k;w+=k;}c=w>0.?c/w:texture2D(tC,vU).rgb;}
      #else
        c=texture2D(tC,vU).rgb;
        #if FX > 0
        vec3 lw=vec3(.3,.59,.11);float m=dot(c,lw),n=dot(texture2D(tC,vU+vec2(0.,uPx.y)).rgb,lw),s=dot(texture2D(tC,vU-vec2(0.,uPx.y)).rgb,lw),e=dot(texture2D(tC,vU+vec2(uPx.x,0.)).rgb,lw),o=dot(texture2D(tC,vU-vec2(uPx.x,0.)).rgb,lw);float mx=max(m,max(max(n,s),max(e,o))),mn=min(m,min(min(n,s),min(e,o)));if(mx-mn>mx*.18){vec2 g=vec2(s-n,o-e);g=normalize(vec2(n-s,e-o)+1e-5)*uPx;g=vec2(g.x,-g.y);c=c*.4+(texture2D(tC,vU+g*.6).rgb+texture2D(tC,vU-g*.6).rgb)*.3;}
        #endif
      #endif
      #if TA > 0
        {vec3 a=texture2D(tC,vU+vec2(uPx.x,0.)).rgb,b=texture2D(tC,vU-vec2(uPx.x,0.)).rgb,d=texture2D(tC,vU+vec2(0.,uPx.y)).rgb,e=texture2D(tC,vU-vec2(0.,uPx.y)).rgb;vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));
        float gh=max(hi.r,max(hi.g,hi.b));if(gh<20.){vec3 am=sqrt(clamp(min(lo,vec3(1.2)-min(hi,vec3(1.2)))/max(hi,vec3(1e-3)),0.,1.));float w=-am.g*uSh;c=max((c+(a+b+d+e)*w)/(1.+4.*w),vec3(0.));}}
      #elif AO > 0
        c*=mix(vec3(.10,.11,.14),vec3(1.),texture2D(tA,vU).x);
      #endif
        c+=texture2D(tB,vU).rgb*.055;
        c*=uE;vec2 k=vU-.5;c*=1.-dot(k,k)*uV;c*=uG;c=aces(c);
        float L=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(L),c,1.06);c=mix(c,c*c*(3.-2.*c),.14);
        c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));
        float g=fract(sin(dot(gl_FragCoord.xy+uT*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*(.014+.012*(1.-L));gl_FragColor=vec4(c,1.);}`,
      { tC: { value: null }, tD: { value: null }, tA: { value: null }, tB: { value: null }, uRe: { value: new T.Matrix4() }, uPx: { value: V() }, uE: { value: th.exposure ?? 1 }, uMB: { value: 0 }, uSh: { value: .22 }, uT: { value: 0 }, uV: { value: .55 }, uG: { value: new T.Vector3(...(th.grade || [1, 1, 1])) } }, { MB: q.mb || 0, AO: q.ao ? 1 : 0, FX: q.msaa || q.taa ? 0 : 1, TA: q.taa ? 1 : 0 });
  }
  // W, H: tamaño real en pantalla; w, h: tamaño al que se dibuja la escena
  size(w, h, W = w, H_ = h) {
    w = Math.max(2, w | 0); h = Math.max(2, h | 0); W = Math.max(2, W | 0); H_ = Math.max(2, H_ | 0); if (!this.q.taa) { W = w; H_ = h; } const H = { type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter };
    if (w !== this.w || h !== this.h) { this.w = w; this.h = h; this.rt?.dispose(); this.rt?.depthTexture?.dispose(); this.ao?.forEach(a => a.dispose()); const d = new T.DepthTexture(w, h, T.UnsignedIntType); this.rt = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: this.q.msaa || 0, depthTexture: d, stencilBuffer: false, magFilter: T.LinearFilter, minFilter: T.LinearFilter }); this.ao = this.q.ao ? [0, 1].map(() => new T.WebGLRenderTarget(w >> 1, h >> 1, { ...H, type: T.UnsignedByteType })) : null; }
    if (W !== this.W || H_ !== this.H) { this.W = W; this.H = H_; this.bl?.forEach(a => a.dispose()); this.hi?.forEach(a => a.dispose()); this.bl = []; const s = W > 2000 ? 2 : 1; for (let k = 1; k <= 5; k++) this.bl.push(new T.WebGLRenderTarget(Math.max(2, W / s >> k), Math.max(2, H_ / s >> k), H)); this.hi = this.q.taa ? [0, 1].map(() => new T.WebGLRenderTarget(W, H_, H)) : null; this.first = true; }
    LOD.value = this.q.taa ? Math.min(1, w / W) * .72 : 1; LODB.value = Math.max(-1.4, Math.log2(LOD.value));
  }
  use() { LOD.value = this.q.taa ? Math.min(1, this.w / this.W) * .72 : 1; LODB.value = Math.max(-1.4, Math.log2(LOD.value)); }
  dispose() { this.rt?.dispose(); this.rt?.depthTexture?.dispose(); for (const l of [this.ao, this.bl, this.hi]) l?.forEach(a => a.dispose()); this.ao = this.hi = this.bl = null; this.w = this.W = 0; }
  run(m, rt) { this.quad.material = m; this.r.setRenderTarget(rt); const a = this.r.autoClear; this.r.autoClear = false; this.r.render(this.sc, this.cam); this.r.autoClear = a; }
  render(scene, cam, dt, blur, car) {
    const r = this.r, B = this.bl, taa = this.hi, P = cam.projectionMatrix, e = P.elements; cam.updateMatrixWorld(); const vp = new T.Matrix4().multiplyMatrices(P, cam.matrixWorldInverse), cp = cam.position; if (this.cp && this.cp.distanceTo(cp) > 12 || this.fv && Math.abs(this.fv - cam.fov) > 6) this.first = true; (this.cp ||= new T.Vector3()).copy(cp); this.fv = cam.fov;
    let jx = 0, jy = 0; if (taa) { const n = this.fr = ((this.fr || 0) + 1) % 32, hl = (i, b) => { let f = 1, q = 0; while (i) { f /= b; q += f * (i % b); i = i / b | 0; } return q; }; FR.value = n; jx = hl(n + 1, 2) - .5; jy = hl(n + 1, 3) - .5; e[8] += 2 * jx / this.w; e[9] += 2 * jy / this.h; cam.projectionMatrixInverse.copy(P).invert(); }
    r.setRenderTarget(this.rt); r.render(scene, cam); const depth = this.rt.depthTexture;
    if (this.ao) { const u = this.mAO.uniforms; u.tD.value = depth; u.uPi.value.copy(cam.projectionMatrixInverse); u.uPx.value.set(1 / this.ao[0].width, 1 / this.ao[0].height); u.uP11.value = e[0]; this.run(this.mAO, this.ao[0]); const b = this.mBl.uniforms; b.tA.value = this.ao[0].texture; b.uD.value.set(1.2 / this.ao[0].width, 0); this.run(this.mBl, this.ao[1]); b.tA.value = this.ao[1].texture; b.uD.value.set(0, 1.2 / this.ao[0].height); this.run(this.mBl, this.ao[0]); }
    if (taa) { e[8] -= 2 * jx / this.w; e[9] -= 2 * jy / this.h; cam.projectionMatrixInverse.copy(P).invert(); }
    if (this.first) { this.pv.copy(vp); if (car) (this.pc ||= new T.Matrix4()).copy(car); }
    const iv = new T.Matrix4().copy(vp).invert(), re = new T.Matrix4().multiplyMatrices(this.pv, iv); let src = this.rt.texture, sw = this.w, sh = this.h;
    if (taa) { const u = this.mTa.uniforms, o = this.hf = 1 - (this.hf || 0); u.tC.value = src; u.tD.value = depth; u.tH.value = taa[1 - o].texture; u.tA.value = this.ao?.[0].texture || null; u.uRe.value.copy(re); u.uIn.value.set(this.w, this.h); u.uOut.value.set(this.W, this.H); u.uJ.value.set(-jx, -jy); u.uK.value = this.W / this.w; u.uRst.value = this.first ? 1 : 0;
      if (car && this.pc) { const ic = new T.Matrix4().copy(car).invert(); u.uCl.value.multiplyMatrices(ic, iv); u.uCr.value.multiplyMatrices(this.pv, this.pc).multiply(u.uCl.value); this.pc.copy(car); } else u.uCr.value.copy(re); { let n = 0; for (const v of this.riv || []) { const M = v.model.group.matrixWorld; if (v.off || n > 2) continue; if (v.pm && !this.first) { const L = u.uRl.value[n].copy(M).invert().multiply(iv); u.uRr.value[n].multiplyMatrices(this.pv, v.pm).multiply(L); u.uRb.value[n].copy(v.bx); u.uRd.value[n].copy(v.bc); n++; } (v.pm ||= new T.Matrix4()).copy(M); } u.uRn.value = n; } this.run(this.mTa, taa[o]); src = taa[o].texture; sw = this.W; sh = this.H; }
    this.first = false; this.pv.copy(vp); const col = src, d = this.mDn.uniforms; B.forEach((b, i) => { d.tA.value = src; d.uPx.value.set(1 / sw, 1 / sh); d.uF.value = i ? 0 : 1; this.run(this.mDn, b); src = b.texture; sw = b.width; sh = b.height; });
    const p = this.mUp.uniforms; for (let i = B.length - 1; i > 0; i--) { p.tA.value = B[i].texture; p.uPx.value.set(1 / B[i].width, 1 / B[i].height); this.run(this.mUp, B[i - 1]); }
    const f = this.mFi.uniforms; f.uRe.value.copy(re); f.uMB.value = blur ? Math.min(1.3, .011 / Math.max(dt, .004)) * blur : 0; f.tC.value = col; f.tD.value = depth; f.tA.value = this.ao?.[0].texture || null; f.tB.value = B[0].texture; f.uPx.value.set(1 / (taa ? this.W : this.w), 1 / (taa ? this.H : this.h)); f.uT.value = (f.uT.value + dt) % 7; this.run(this.mFi, null);
  }
}
const loadImg = async u => { const r = await load(u); if (!r.ok) throw new Error(u + ' ' + r.status); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); };
export const img = loadImg;
// Imagen con capas apiladas en dos columnas -> textura matricial
// las texturas se comparten entre circuitos; una vez en la gráfica se suelta la copia de la memoria normal
const TEX = new Map(); let owner = null; export const setOwner = o => { owner = o; };
const shared = (k, f) => { let e = TEX.get(k); if (!e) { e = { u: new Set(), p: f().then(t => { e.t = t; e.d = t.dispose.bind(t); t.dispose = () => { }; t.onUpdate = () => { const s = t.source.data; s?.close?.(); if (s?.data) s.data = null; t.onUpdate = null; }; return t; }) }; e.p.catch(() => TEX.delete(k)); TEX.set(k, e); } e.u.add(owner); return e.p; };
// sube ya a la gráfica todo lo de un circuito, para que no dé tirones la primera vez que se ve
export async function warmTex(o, r) { for (const e of [...TEX.values()]) if (e.u.has(o)) r.initTexture(await e.p); }
export function freeTex(o) { for (const [k, e] of TEX) if (e.u.delete(o) && !e.u.size) { TEX.delete(k); e.p.then(() => e.d(), () => 0); } }
export const texArray = (u, n, o = {}) => shared('a' + u + n + JSON.stringify(o), () => texArray_(u, n, o)), tex2D = (u, o = {}) => shared('t' + u + JSON.stringify(o), () => tex2D_(u, o));
async function texArray_(u, n, { srgb = false, size = 1024, aniso = 8, cols = 2, alpha = false, wrap = true } = {}) {
  const b = await loadImg(u), per = n / cols, sw = b.width / cols, sh = b.height / per, w = Math.min(size, sw), h = Math.round(sh * w / sw), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), D = new Uint8Array(w * h * 4 * n);
  for (let k = 0; k < n; k++) { x.clearRect(0, 0, w, h); x.drawImage(b, Math.floor(k / per) * sw, k % per * sh, sw, sh, 0, 0, w, h); D.set(x.getImageData(0, 0, w, h).data, k * w * h * 4); } b.close();
  const t = new T.DataArrayTexture(D, w, h, n); t.format = T.RGBAFormat; if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}
async function tex2D_(u, { srgb = true, size = 4096, aniso = 4, wrap = false, mip = true, flip = false } = {}) {
  let b = await loadImg(u); if (b.width > size) { const k = size / b.width; b = await createImageBitmap(b, { resizeWidth: size, resizeHeight: Math.round(b.height * k), resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); }
  const t = new T.Texture(b); t.flipY = false; if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.generateMipmaps = mip; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = aniso; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t;
}
