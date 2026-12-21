// Colours on disk are sRGB. Light is accumulated in linear space and mapped for display once.
(() => {
  const K = globalThis.Kasumi;
  function daylight(seconds) {
    const hour = seconds / 3600;
    const theta = ((hour - 6.1) * Math.PI) / 12.56;
    const alt = Math.sin(theta),
      edge = K.smooth((alt + 0.15) / 0.42),
      noon = K.smooth((alt - 0.04) / 0.85);
    const sun = K.unit([Math.cos(theta), -0.48, Math.max(0.29, alt * 1.25)]);
    const palette = (night, morning, day) => K.between(night, K.between(morning, day, noon), edge);
    return {
      hour,
      edge,
      noon,
      sun,
      direct: palette([0.06, 0.09, 0.16], [1.36, 0.76, 0.42], [1.14, 1.04, 0.85]),
      ambient: palette([0.105, 0.137, 0.24], [0.38, 0.435, 0.54], [0.46, 0.56, 0.68]),
      sky: palette([0.012, 0.023, 0.058], [0.155, 0.28, 0.52], [0.115, 0.34, 0.62]),
      haze: palette([0.052, 0.074, 0.154], [1.28, 0.72, 0.48], [0.68, 0.855, 0.98]),
    };
  }
  const top = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DShadow;
`;
  const surface =
    top +
    `
layout(location=0) in vec3 vertex;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 pigment;
layout(location=3) in float glow;
layout(location=4) in float type;
layout(location=5) in vec2 st;
uniform mat4 model, vp;
uniform vec3 tint;
out vec3 world, nrm, albedo;
out float emission;
flat out int kind;
out vec2 uv;
void main(){
  vec4 w=model*vec4(vertex,1.);
  world=w.xyz;
  mat3 m=mat3(model);
  nrm=normalize(m*(norm/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  kind=int(type+.5);
  albedo=pigment*tint;
  emission=glow;
  uv=st;
  gl_Position=vp*w;
}`;
  const canvas =
    top +
    `
out vec2 st;
void main(){
  st=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(st*2.-1.,1.,1.);
}`;
  const common = `
uniform vec3 sun,sky,haze,direct,eye;
uniform float day,stage;
float hash(vec2 v){
  vec3 p=fract(vec3(v.xyx)*vec3(.1031,.103,.0973));
  p+=dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 p) {
  vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
vec3 skyAt(vec3 v) {
  float glint=max(dot(v,sun),0.);
  vec3 c=mix(haze,sky,pow(clamp(v.z*1.26,0.,1.),.48));
  c+=direct*(.27*pow(glint,6.)+1.2*pow(glint,80.)+2.*smoothstep(.9998,.99998,glint));
  return c;
}
vec3 encode(vec3 c){return sqrt(max(c,vec3(0.))*.25);}
`;
  const atmosphere =
    top +
    common +
    `
in vec2 st;
uniform vec3 forward,across,vertical;
out vec4 color;
void main(){
  vec3 ray=normalize(forward+(st.x*2.-1.)*across+(st.y*2.-1.)*vertical);
  float n=noise(ray.xy/(.13+max(ray.z,0.))*vec2(3.,6.)+vec2(stage*.001,0.));
  vec3 c=skyAt(ray)+n*n*.13*day;
  color=vec4(encode(c),1.);
}`;
  const depthVS =
    top +
    `
layout(location=0) in vec3 vertex;
layout(location=4) in float type;
uniform mat4 model,vp;
void main(){
  gl_Position=(type==4.||type==5.||type==11.||type==8.)?vec4(2.,2.,2.,1.):vp*model*vec4(vertex,1.);
}`;
  const depthFS = top + 'void main(){}';
  const lighting =
    top +
    common +
    `
in vec3 world,nrm,albedo;
in float emission;
flat in int kind;
in vec2 uv;
uniform vec3 ambient,subject,target;
uniform int actor,pass,cutaway;
uniform vec4 lamp[12],bulb[12],feet[12];
uniform int lamps,count;
uniform sampler2D atlas,sleeves,words,mirror,press,portraitAd,wideAd;
uniform sampler2DShadow shadowMap;
uniform mat4 shadowVP,mirrorVP;
uniform float indoors,reflectPlane,weather,doShadow;
out vec4 color;
float shade(vec3 n){
  if(doShadow<.5)return .84;
  vec3 d=(shadowVP*vec4(world+n*.012,1.)).xyz*.5+.5;
  float edge=smoothstep(.43,.5,max(abs(d.x-.5),abs(d.y-.5)));
  if(edge>=1.||d.z>1.||d.z<0.)return .92;
  float s=0.;
  for(int j=0;j<4;j++){
    vec2 a=vec2((j&1)*2-1,(j>>1)*2-1);
    s+=texture(shadowMap,d+vec3(a*.00038,-.00018));
  }
  return mix(s*.25,.92,edge);
}
vec3 tower(vec3 base,vec3 n,inout float em){
  vec2 q=vec2(abs(n.x)>.5?world.y:world.x,world.z);
  q=q/vec2(1.32,3.31);
  float id=hash(floor(q)+floor(world.xy*.006));
  vec2 st=fract(q);
  if(st.x<.11||st.x>.89||st.y<.28||st.y>.85)return base*(.87+.13*id);
  if(st.y<.31||abs(st.x-.5)<.01)return base*.45;
  vec3 glass=mix(vec3(.15,.23,.29),vec3(.39,.53,.62),day)*(.75+id*.43);
  if(id<.38-day*.27){
    em+=(.25+.81*id)*(1.-day*.55);
    return mix(vec3(1.,.77,.5),vec3(.57,.82,.89),step(.24,id))*(st.y>.78?.53:1.);
  }
  return glass;
}
void main(){
  if(pass==1&&world.z<reflectPlane+.017)discard;
  vec3 r=world-eye;
  float dist=length(r);
  vec3 view=-r/max(.01,dist);
  // In plan view take the whole roof off at one storey. Manual orbits can
  // cross solids outside the tracked shots, so reveal the subject there.
  if(cutaway==2&&actor==0&&world.z>subject.z+2.12)discard;
  if(cutaway==1&&actor==0&&pass!=1){
    vec3 d=target-eye;
    float u=dot(r,d)/dot(d,d);
    vec3 separation=r-d*clamp(u,0.,1.);
    float radius=.1+.313*u;
    if(u<.92&&u>0.&&dot(separation.xy,separation.xy)<radius*radius&&abs(separation.z)<.1+u*.682&&world.z>subject.z+1.164)discard;
  }
  if(pass==2){
    if(kind==4||kind==5||kind==10||kind==11)discard;
    color=vec4(float(actor)/255.,0.,0.,1.);
    return;
  }
  vec3 n=normalize(nrm);
  if(dot(view,n)<0.)n=-n;
  vec3 paint=albedo;
  float em=emission;
  if(kind==5||kind==11||kind==10){
    float coverage=kind==5?texture(atlas,uv).r:kind==10?texture(press,uv).r:texture(words,uv).a;
    if(coverage<.43)discard;
  }else if(kind==12||kind==13){
    paint*=kind==12?texture(portraitAd,uv).rgb:texture(wideAd,uv).rgb;
  }else if(kind==6){
    paint*=texture(sleeves,uv).rgb;
  }else if(kind==3&&abs(n.z)<.3){
    paint=tower(paint,n,em);
  }else if(kind==7){
    vec2 p=vec2(world.x+world.y,world.z+.1*world.y);
    paint*=.89+.13*noise(p*vec2(2.1,66.)+.7*noise(p*2.));
  }else if(kind==9){
    paint*=.968+.064*hash(floor(world.xy*517.+world.z*261.));
  }
  vec3 base=paint*paint;
  float up=n.z*.5+.5;
  float spec=kind==1?.48:(kind==4?.88:(kind==2||kind==8?.25:.037));
  float gloss=kind==9?10.:(kind==1?72.:32.);
  float sunShade=pass==1?.6:shade(n);
  float outside=1.-.87*indoors;
  vec3 diffuse=ambient*(.43+.57*up)*(1.-.38*indoors);
  vec3 rim=vec3(0.);
  float lambert=max(0.,dot(n,sun));
  diffuse+=direct*lambert*sunShade*outside;
  rim+=direct*pow(max(dot(n,normalize(sun+view)),0.),gloss)*sunShade*outside;
  vec3 wet=vec3(0.);
  for(int i=0;i<12;i++){
    if(i>=lamps)break;
    vec3 dr=lamp[i].xyz-world;
    float d2=dot(dr,dr);
    float far=clamp(1.-d2*lamp[i].w,0.,1.);
    if(far<=0.)continue;
    vec3 l=dr*inversesqrt(.001+d2);
    vec3 radiance=bulb[i].xyz*far*far/(1.+d2);
    diffuse+=radiance*(.16+.84*max(0.,dot(n,l)));
    rim+=radiance*pow(max(dot(n,normalize(view+l)),0.),gloss);
    if(kind==2||kind==8)wet+=radiance*pow(max(dot(n,normalize(view+l)),0.),4.);
  }
  // A soft bounce near the face lifts skin and dark jackets against bright windows.
  if(actor>0){
    diffuse+=mix(vec3(.255,.218,.209),vec3(.23,.24,.275),day)*(.5+.5*max(0.,dot(n,view)));
    rim+=vec3(1.,.78,.62)*pow(1.-max(0.,dot(n,view)),3.)*1.45;
  }else if(up>.76&&pass==0){
    float contact=1.;
    for(int i=0;i<12;i++){
      if(i>=count)break;
      vec3 delta=world-feet[i].xyz;
      if(abs(delta.z)>.085)continue;
      float d2=dot(delta.xy,delta.xy);
      contact*=1.-.51*exp(-7.*d2)-.37*exp(-65.*d2);
    }
    diffuse*=contact;
  }
  vec3 c=base*diffuse+rim*spec;
  c+=base*em*mix(1.1,.76,day);
  if((kind==2||kind==8)&&n.z>.82&&pass==0){
    bool water=kind==8;
    vec2 ripple=world.xy*(water?vec2(2.,9.):vec2(8.,7.));
    if(water)ripple+=vec2(stage*.67,stage*.96);
    vec2 offs=vec2(noise(ripple),noise(ripple.yx*1.7))-.5;
    vec4 pt=mirrorVP*vec4(world,1.);
    vec2 coord=pt.xy/pt.w*.5+.5+offs*(water?.06:.008);
    float fresnel=pow(1.-max(0.,dot(view,n)),3.);
    float f=water?.49+.45*fresnel:(.04+.22*fresnel)*weather;
    vec3 reflected=skyAt(reflect(-view,n));
    if(abs(world.z-reflectPlane)<.12&&all(greaterThan(coord,vec2(0.)))&&all(lessThan(coord,vec2(1.)))){
      vec3 tex=texture(mirror,coord).xyz;
      reflected=tex*tex*4.;
    }
    c=mix(c,reflected,f)+wet*.084;
  }
  float fog=1.-exp(-max(dist-6.,0.)*(.0045+.003*(1.-day)));
  c=mix(c,haze,fog);
  float alpha=1.;
  if(kind==4){
    float fresnel=pow(1.-max(0.,dot(n,view)),3.);
    alpha=.105+.266*fresnel;
    c=mix(c,skyAt(reflect(-view,n)),.31+.361*fresnel);
  }
  color=vec4(encode(c),alpha);
}`;
  const bloom =
    top +
    `
uniform sampler2D img;
uniform vec2 dir;
uniform int bright;
in vec2 st;
out vec4 color;
vec3 tap(vec2 uv){
  vec3 c=texture(img,uv).rgb;
  if(bright==0)return c;
  float a=max(c.x,max(c.y,c.z));
  return c*smoothstep(.36,.69,a);
}
void main(){
  vec3 sum=tap(st)*.227;
  sum+=.316*(tap(st+1.385*dir)+tap(st-1.385*dir));
  sum+=.0705*(tap(st+3.231*dir)+tap(st-3.231*dir));
  color=vec4(sum,1.);
}`;
  const grade =
    top +
    `
uniform sampler2D img,light,depth;
uniform vec2 stepUV;
uniform float ambientOcclusion,day,aspect;
in vec2 st;
out vec4 color;
float distanceAt(vec2 coord){return .06/(1.000135-texture(depth,coord).x);}
float occlusion(){
  float z=distanceAt(st),oc=0.;
  if(z>44.)return 1.;
  vec2 a=vec2(1.,.23);
  float r=min(30.,.125/(z*stepUV.y));
  for(int i=0;i<6;i++){
    vec2 uv=stepUV*a*(1.35+r*(float(i)+.6)*.16);
    float d=z-distanceAt(st+uv),e=z-distanceAt(st-uv);
    float ab=clamp(d/(.02+abs(d)),-1.,1.)+clamp(e/(.02+abs(e)),-1.,1.);
    oc+=max(0.,ab)*max(0.,1.-max(abs(d),abs(e))*1.85);
    a=mat2(.445,-.896,.896,.445)*a;
  }
  return clamp(1.-oc*.097,.51,1.);
}
void main(){
  vec3 base=texture(img,st).rgb;
  vec3 c=base*base*4.;
  if(ambientOcclusion>.5)c*=occlusion();
  vec3 halo=texture(light,st).rgb;
  c+=halo*halo*mix(.83,.41,day);
  c*=mix(1.06,.88,day);
  // Film curve with a gentle shoulder for lanterns and the sky.
  c=clamp((c*(2.35*c+.135))/(c*(2.17*c+.65)+.16),0.,1.);
  c=pow(c,vec3(.455));
  c=mix(vec3(dot(c,vec3(.21,.71,.08))),c,1.065);
  vec2 d=st-.5;
  c*=1.-.32*dot(d,d);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5;
  color=vec4(c+.009*grain,1.);
}`;
  K.shaders = { surface, lighting, depthVS, depthFS, canvas, atmosphere, bloom, grade };
  K.daylight = daylight;
})();
