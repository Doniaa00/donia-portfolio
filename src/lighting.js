// Shared procedural lighting. uDark blends between a bright daylight studio and a navy one.
export const LIGHTING = /* glsl */ `
  uniform float uDark;
  vec3 studioLight(vec3 d){
    vec3 c = mix(vec3(.30,.35,.78), vec3(.80,.84,.98), smoothstep(-.75,.55,d.y));
    c = mix(c, vec3(.045,.06,.27), .82*smoothstep(.20,.02,abs(d.y+.10+.34*d.x))*smoothstep(-.35,.45,d.z));
    c = mix(c, vec3(.20,.17,.62), .7*smoothstep(.45,.95,dot(d,normalize(vec3(.95,-.18,.1)))));
    c += .75*smoothstep(.55,.92,dot(d,normalize(vec3(-.5,.75,.5))));
    c += vec3(.0,.20,.26)*smoothstep(.6,.98,dot(d,normalize(vec3(-.7,-.6,.3))));
    return c;
  }
  vec3 studioDark(vec3 d){
    vec3 c = mix(vec3(.018,.024,.060), vec3(.12,.15,.29), smoothstep(-.6,1.,d.y));
    c += vec3(.95,1.02,1.25)*smoothstep(.55,.93,dot(d,normalize(vec3(-.5,.75,.5))));
    c += vec3(.24,.32,.58)*smoothstep(.11,.0,abs(d.y-.12+.3*d.x))*smoothstep(-.1,.7,d.z);
    c += vec3(.27,.26,.88)*smoothstep(.5,.98,dot(d,normalize(vec3(.92,-.12,-.02))));
    c += vec3(.06,.13,.33)*smoothstep(.7,.99,dot(d,normalize(vec3(-.6,-.7,.35))));
    return c;
  }
  vec3 film(float ndv){
    vec3 w = .5+.5*cos(6.2832*(ndv*1.2+vec3(.02,.20,.42)));
    return mix(vec3(.60,.62,1.), vec3(.70,.92,1.), w.g)*mix(1.,.88+.24*w.r,.6);
  }
  vec3 shade(vec3 n, vec3 v, float gain){
    float ndv = clamp(dot(n,v),0.,1.), f = pow(1.-ndv,3.);
    vec3 r = reflect(-v,n);
    vec3 light = studioLight(r)*mix(vec3(.93,.95,1.), film(ndv), .55+.3*f) + .10*f;
    light = mix(light, vec3(.78,.81,.97), .22);
    vec3 dark = studioDark(r)*mix(vec3(.72,.76,.92), film(ndv), .4+.4*f)*(1.+.7*f);
    return mix(light, dark, uDark)*gain;
  }
  vec3 finish(vec3 c){ return pow(clamp(c,0.,1.), vec3(.4545)); }
`;
