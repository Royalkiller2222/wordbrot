// Deep space behind the fractal: nebula clouds, layered stars, colour waves along the edges.
// The fractal is drawn once into a texture whose alpha says how much open space each pixel shows
// (0 inside the letters and on the edge, 1 far away). These cheap passes animate over it every frame.
const SPACE_HEAD = `precision highp float;
uniform float uTime,uZoom,uVel,uBeat,uAmt,uNight,uDpr;uniform vec2 uRes,uPan;uniform vec3 uPal[6],uGlow,uPop;
out vec4 o;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
// small and soft, drawn at a fraction of the screen size
const NEBULA = SPACE_HEAD + `
float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*no(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
void main(){
  vec2 uv=(2.*gl_FragCoord.xy-uRes)/uRes.y;float r=length(uv),w=uTime*.025+.9/(r+.7)+.15*sin(uTime*.07);
  uv=mat2(cos(w),sin(w),-sin(w),cos(w))*uv;vec3 c=vec3(0);
  for(int i=0;i<2;i++){                                              // two sheets of cloud that swell past you in turn, for ever
    float z=uZoom*.18+float(i)*.5,k=fract(z),a=1.-abs(2.*k-1.);a=a*a*(3.-2.*a);
    vec2 p=uv*exp2(1.1-2.2*k)+uPan*.25+mod(floor(z),64.)*7.31+float(i)*19.7;
    vec2 q=vec2(fbm(p+uTime*.021),fbm(p*1.1+5.2-uTime*.017));float f=fbm(p+2.6*q+uTime*.012);
    float d=smoothstep(.38,.8,f),v=smoothstep(.45,.75,q.y);
    vec3 m=mix(uPal[1],uPal[4],smoothstep(.35,.62,q.x));m=mix(m,uGlow,v*.7);
    c+=a*(m*d*1.15+mix(uPal[4],uPop,q.x)*pow(d,3.)*v*.7);
  }
  o=vec4(c,1);
}`;
const COMPOSITE = SPACE_HEAD + `
uniform sampler2D t,uNeb;
vec3 hue(vec3 c,float a){vec3 k=vec3(.57735);float s=sin(a),q=cos(a);return c*q+cross(k,c)*s+k*dot(k,c)*(1.-q);}
vec3 stars(vec2 uv,float r){
  vec3 c=vec3(0);vec2 dir=uv/max(r,1e-3);
  for(int i=0;i<5;i++){
    float z=uZoom*.2+float(i)*.2+uTime*.0035,k=fract(z),n=exp2(3.9-2.6*k),fade=smoothstep(0.,.25,k)*smoothstep(1.,.75,k);
    vec2 p=uv*n+uPan*(.4+k)*.6*n*.2+mod(floor(z),50.)*vec2(17.3,9.1)+float(i)*31.7,id=floor(p),f=p-id-.5;float h=h1(id+.5),g=h1(id+7.7);
    if(h<.45)continue;
    vec2 v=f-(vec2(h1(id+3.3),h1(id+9.1))-.5)*.6;float al=dot(v,dir);v-=dir*al*(1.-1./(1.+uVel*5.*r));
    float px=length(v)/n*uRes.y*.5/uDpr,m=mix(.55,1.5,g*g)*(.7+.6*k),s=exp(-px*px/(m*m))+.07*m*m/(1.+px*px*.35);
    s*=smoothstep(.5,.36,max(abs(f.x),abs(f.y)))*(.72+.28*sin(uTime*(.7+2.*g)+h*40.));
    c+=mix(vec3(1),mix(uPop,uPal[4],step(.72,g)),.55*h1(id+2.2))*s*fade*(.35+1.3*pow(h,6.));
  }
  return c;
}
vec3 warp(vec2 uv,float r){                                          // light streaking past while you dive
  float a=(atan(uv.y,uv.x)/6.28318+.5)*150.,id=floor(a),h=h1(vec2(id,4.7)),u=fract(h*9.1+(log2(max(r,1e-3))-uZoom*1.15)*.28);
  float l=smoothstep(.55,1.,u)*smoothstep(1.,.985,u)*smoothstep(.5,.1,abs(fract(a)-.5))*step(.35,h);
  return mix(vec3(1),mix(uPop,uPal[4],h1(vec2(id,1.3))),.65)*l*smoothstep(.12,.9,r)*uVel;
}
void main(){
  vec2 p=gl_FragCoord.xy/uRes;vec4 a=texture(t,p);
  if(uNight<.5||uAmt<=0.){o=vec4(a.rgb,1);return;}
  vec2 uv=(2.*gl_FragCoord.xy-uRes)/uRes.y;float r=length(uv);
  if(uVel>.02){vec2 d=(p-.5)*uVel*uAmt*.014;a.r=texture(t,p-d).r;a.b=texture(t,p+d).b;}      // colours pull apart at speed
  float e=a.a,ring=.5+.5*sin(e*15.-uTime*1.3+uZoom*2.);                                       // rings of light rolling off the edge
  vec3 c=hue(a.rgb,uAmt*(.95*sin(uTime*.19+uZoom*.5+uv.x*.55+uv.y*.35)+.45*sin(e*7.-uTime*.6)));
  c=max(c,0.);c*=1.+uAmt*(1.-e)*(.34*(ring-.35)+.42*uBeat);
  vec3 s=texture(uNeb,p).rgb*(.62+.25*uBeat)+stars(uv,r)+warp(uv,r)*.8;
  c+=uAmt*e*s*(1.-.6*c);
  o=vec4(c+(h1(gl_FragCoord.xy*.013+fract(uTime))-.5)/200.,1);
}`;
