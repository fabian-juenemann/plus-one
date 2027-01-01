/**
 * Moving patterns for a ceiling, wall or floor of single light points (see led-canopy.js). Each entry is the body of
 * `vec3 led(vec2 p)`: p.x metres from the middle line, p.y metres along the strip, away from the near end. Light is linear,
 * 1 is the full colour of an ink, more burns towards white. Every pattern runs on the beat (`B`, beats as a running number),
 * so it speeds up and slows down with the music, and listens to `kick`, `bass`, `hat` and `tune` (0 to 1).
 *
 * Also there: `S` seconds, `size` half width and length in metres, `pitch` distance of the points, `focus` a point in metres,
 * `build` 0 to 1, `D` seconds since the drop, `tone` 0 to 1 pitch of the melody, `amount` a free dial per pattern, `seed`.
 */
export const LED_KIT=`
const float TAU=6.2831853;
float h1(float n){return fract(sin(n*127.1+seed*3.7)*43758.547);}
float h2(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7))+seed*3.7)*43758.547);}
float n2(vec2 v){vec2 i=floor(v),f=v-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float n3(vec2 v,float t){float i=floor(t),f=t-i;f=f*f*(3.-2.*f);return mix(n2(v+i*17.3),n2(v+(i+1.)*17.3),f);}
float fb(vec2 v,float t){return .55*n3(v,t)+.29*n3(v*2.1+5.2,t*1.3+3.)+.16*n3(v*4.3+9.7,t*1.7+7.);}
float hump(float x,float w){x/=w;return exp(-x*x);}
float crest(float x,float front,float tail){x=fract(x)-.5;return exp(-x*x/(x>0.?front*front:tail*tail));}
vec3 ink(float q){q=fract(q)*4.;float f=smoothstep(0.,1.,fract(q));return q<1.?mix(inks[0],inks[1],f):q<2.?mix(inks[1],inks[2],f):q<3.?mix(inks[2],inks[3],f):mix(inks[3],inks[0],f);}
vec3 hot(vec3 c,float v){return c*v+vec3(1.,.94,.86)*max(0.,v-1.)*.30;}
vec2 cellOf(vec2 p){return floor(vec2((p.x+size.x)/pitch.x,p.y/pitch.y));}
`;

/** name: [family, body]. Families help to choose: a break wants 'dark', a rise wants 'build'. */
const table={
  // Waves
  swell:['wave',`float y=p.y-.30*p.x*p.x+.22*sin(p.x*1.4+B*.19);float c=crest(y/4.6-B*.25,.085,.24),d=crest(y/4.6-B*.25+.45,.2,.2);
    return ink(.05+.02*p.y)*(.05+.16*d+.06*bass)+hot(mix(ink(.30),ink(.55),c),c*(.92+.25*kick));`],
  homeward:['wave',`float y=p.y+.45*abs(p.x);float c=crest(-y/3.8-B*.25,.09,.26);return ink(.62)*(.05+.10*bass)+hot(mix(ink(.80),ink(.05),c),c*(.8+.4*kick));`],
  // Bands in two inks roll in from the far end, one step on every eighth note. A place lights up every beat and a half, in turn in the one and the other colour. No kick in it: it would dip the standing wave, and the next step would light the place anew.
  surf:['wave',`float e=B*2.,E=(floor(e)+smoothstep(0.,.85,fract(e)))/6.;float y=p.y+.28*p.x*p.x+.26*sin(p.x*1.7+p.y*.35+B*.29)+1.1*(n3(vec2(p.x*.75,p.y*.42),B*.11)-.5),q=-y/6.2-E,k=floor(q);
    float a=crest(q,.10,.27),b=crest(q+.5,.075,.17)*(.55+.45*h1(floor(q+.5)+3.));return ink(.55)*.018+hot(mix(inks[0],inks[1],a*a),a*(.86+.26*h1(k)))+hot(mix(inks[3],inks[2],b),b*1.15);`],
  crossing:['wave',`float a=crest(p.y/4.2-B*.25+.10*sin(p.x*1.6),.12,.22),b=crest(-p.y/4.2-B*.25+.10*sin(p.x*1.6+2.),.12,.22);
    return ink(.08)*a*.8+ink(.58)*b*.8+ink(.33)*a*b*(.7+.6*kick)+vec3(1.,.95,.86)*a*a*b*b*.35+ink(.33)*.04;`],
  sway:['wave',`float x=p.x+.62*sin(p.y*.62-B*.39)+.2*sin(p.y*1.3+B*.27);float c=hump(x,.34),g=hump(x,1.1);return ink(.12+.03*p.y)*g*.28+hot(ink(.45+.03*p.y),c*(.75+.5*bass));`],
  chevron:['wave',`float y=p.y-abs(p.x)*1.25;float c=crest(y/2.4-B*.25,.13,.30);float lead=hump(fract((y/12.)-B*.0625)-.5,.16);return ink(.15)*(.04+c*.45)+hot(ink(.6),c*lead*(1.+.4*kick));`],
  slant:['wave',`float q=p.y*.55+p.x*.95;float a=crest(q/2.8-B*.125,.2,.24),b=crest(q/1.4+B*.0625,.18,.18);return ink(.02+.08*q)*a*.75+ink(.52)*b*.18+vec3(1.,.9,.8)*a*a*b*.35*(1.+hat);`],
  water:['wave',`vec2 q=p+.18*vec2(sin(p.y*1.7+B*.31),cos(p.x*2.3-B*.27));float v=0.;v+=sin(q.y*1.35+q.x*.8-B*.44);v+=sin(q.y*.9-q.x*1.9+B*.31);v+=sin(length(q-vec2(.5,3.))*2.3-B*.52);
    v=1.-abs(v)*.42;v=max(0.,v);return ink(.05)*.10+ink(.30)*v*v*.38+hot(ink(.45),pow(v,7.)*(.9+.3*bass));`],
  // Breathing
  breath:['breath',`float e=.5-.5*cos(TAU*B/8.);e=e*e*(3.-2.*e);float r=length(vec2(p.x*1.5,(p.y-size.y*.42)*.42));float c=exp(-r*r/(.25+3.2*e));return ink(.02+.10*r-.02*B)*(.05+c*(.18+.85*e))+ink(.36)*c*c*e*.30;`],
  bloom:['breath',`float f=fract(B/4.),r=length(vec2(p.x*1.2,(p.y-focus.y)*.62));float edge=.3+3.4*(1.-pow(1.-f,2.4));float c=smoothstep(edge+.55,edge-.55,r)*(1.-f);return ink(.18*r+.1*floor(B/4.))*(.04+c*.85)+vec3(1.,.85,.7)*c*hump(r-edge,.4)*.6;`],
  pulse:['breath',`float a=pow(1.-fract(B),1.6),b=pow(1.-fract(B/2.+.25),2.);float g=hump(p.y-1.5,4.);return ink(.05+.02*floor(B/8.))*(.10+a*kick*.75*g)+ink(.55)*b*.30*hump(p.y-8.,4.);`],
  tide:['breath',`float level=size.y*(.5-.5*cos(TAU*B/16.));float edge=level+.35*sin(p.x*2.2+B*.4)+.2*sin(p.x*4.1-B*.7);float in_=smoothstep(edge+.4,edge-.4,p.y);return ink(.55+.03*p.y)*in_*(.35+.2*bass)+hot(ink(.05),hump(p.y-edge,.32)*(.9+.3*kick))+ink(.75)*.03;`],
  // Wandering colour
  drift:['colour',`float q=p.y*.055+.05*sin(p.x*1.2+B*.15)-B/64.+.12*n3(p*.5,B*.06);float v=.32+.22*sin(p.y*.8-B*.39)*sin(p.x*1.1+B*.21)+.14*bass;return ink(q)*v;`],
  aurora:['colour',`float w=p.x+.45*sin(p.y*.42+B*.13)+.25*sin(p.y*.97-B*.21);float c=pow(n3(vec2(w*2.3,p.y*.22-B*.04),B*.11),2.2)*2.6;float v=smoothstep(-1.,2.,p.y)*(.75+.25*sin(p.y*.6-B*.26));return mix(ink(.30),ink(.62),smoothstep(-1.2,1.2,w+.4*sin(B*.09)))*c*v+hot(ink(.45),c*c*.16);`],
  wheel:['colour',`vec2 d=vec2(p.x*1.6,(p.y-size.y*.4)*.5);float a=atan(d.y,d.x)/TAU,r=length(d);float v=.5+.5*sin(TAU*(a*2.+r*.35)-B*.39);return ink(a+r*.10-B/32.)*(.10+.65*v*v)*(1.-.5*hump(r,.35));`],
  dawn:['colour',`float up=amount*1.35-.12;float s=smoothstep(up-.75,up+.02,1.-p.y/size.y+(.03*sin(p.x*1.7+B*.1)));s=1.-s;float h=clamp((p.y/size.y-1.+up)/.9,0.,1.);vec3 c=mix(vec3(.32,.02,.09),mix(vec3(1.,.13,.012),vec3(1.,.42,.05),smoothstep(.35,1.,h)),smoothstep(0.,.5,h));float sh=.85+.15*sin(p.y*1.1-B*.3+sin(p.x*2.)*.8);return c*h*sh*(.9+.25*amount)+vec3(.010,.014,.045)*(1.-h);`],
  // Rain and sparkle
  rain:['spark',`vec2 c=cellOf(p);vec3 sum=ink(.60)*.025;for(int i=0;i<2;i++){float k=c.x+float(i)*31.,v=1.4+1.9*h1(k),L=size.y+5.;float head=mod(B*v*.5+h1(k+7.)*L,L)-1.;float d=head-p.y;float t=d>0.?exp(-d/(.5+1.5*h1(k+3.))):exp(d*7.);sum+=hot(mix(ink(.35),ink(.6),h1(k+11.)),t*(.55+.4*hat));}return sum;`],
  sparkle:['spark',`vec2 c=cellOf(p);float r=h2(c),t=B*1.0+r*7.,k=floor(t),f=t-k,o=step(.80,h2(c+k*3.1));float e=smoothstep(0.,.06,f)*exp(-f*4.2);return ink(.05+.02*p.y)*(.045+.07*bass)+hot(ink(.4+.3*h2(c+k)),o*e*(.55+1.1*hat));`],
  snow:['spark',`vec3 sum=ink(.55)*.03;for(int i=0;i<3;i++){float s=1.+.55*float(i);vec2 q=vec2(p.x*1.4*s+.35*sin(p.y*.7+B*.17+float(i)*2.),p.y*.95*s+B*(.22+.09*float(i))),g=floor(q),f=q-g-.5;float o=h2(g+float(i)*19.);vec2 j=(vec2(h2(g+3.),h2(g+8.))-.5)*.6;sum+=mix(ink(.30),vec3(1.,.95,.9),.55)*step(.62,o)*exp(-dot(f-j,f-j)*16.)*(.75-.17*float(i));}return sum;`],
  fireflies:['spark',`vec3 sum=ink(.7)*.018;for(int i=0;i<9;i++){float k=float(i),a=B*(.055+.04*h1(k)),r=TAU*h1(k+5.);vec2 at=vec2(sin(a*2.3+r)*size.x*.85,size.y*(.5+.47*sin(a+r*1.7)));float e=.35+.65*pow(.5+.5*sin(B*.5+r*3.),2.);vec2 d=p-at;sum+=hot(ink(.1+.07*k),exp(-dot(d,d)*14.)*e*(.9+.5*tune));sum+=ink(.1+.07*k)*exp(-dot(d,d)*1.6)*.10*e;}return sum;`],
  // Rings
  rings:['ring',`vec2 d=vec2(p.x,p.y-focus.y);float r=length(d),q=r/2.6-B*.25;float c=crest(q,.10,.24)*exp(-r*.12);return ink(.10+.06*floor(q-.0))*.04+hot(mix(ink(.62),ink(.15),smoothstep(0.,7.,r)),c*(.8+.45*kick));`],
  sonar:['ring',`vec3 sum=ink(.6)*.03;for(int i=0;i<3;i++){float t=B/8.+float(i)/3.,k=floor(t),f=t-k;vec2 at=vec2((h1(k+float(i)*9.)-.5)*1.8,size.y*(.12+.76*h1(k*1.7+float(i)*4.)));float r=length(p-at),R=f*6.5;sum+=hot(ink(.1+.27*float(i)),hump(r-R,.20+.25*f)*pow(1.-f,1.3)*.95+hump(r,.3)*exp(-f*9.));}return sum;`],
  moire:['ring',`vec2 a=vec2(.9*sin(B*.11),size.y*.30+1.2*sin(B*.07)),b=vec2(-.9*sin(B*.09),size.y*.62+1.4*cos(B*.08));float u_=sin(length(p-a)*3.2-B*.52),v=sin(length(p-b)*3.2-B*.39);float m=.5+.5*u_*v;m*=m;return ink(.08)*(.5+.5*u_)*.18+ink(.58)*(.5+.5*v)*.18+hot(ink(.33),pow(m,2.5)*(.6+.35*bass));`],
  // Snakes and comets
  comets:['comet',`vec3 sum=ink(.66)*.022;for(int i=0;i<7;i++){float k=float(i),v=(1.+1.4*h1(k+2.))*(h1(k+20.)>.35?1.:-1.),L=size.y+7.;float y=mod(B*v*.62+h1(k)*L,L)-3.5;float d=(y-p.y)*sign(v);float x=(h1(k+floor((B*v*.62+h1(k)*L)/L)*3.)-.5)*2.*size.x*.92+.16*sin(p.y*1.2+k);float w=hump(p.x-x,.13+.03*max(d,0.));float t=d>0.?exp(-d/1.5):exp(d*6.);sum+=hot(mix(ink(.15+.11*k),vec3(1.,.93,.85),.45*exp(-max(d,0.)*2.5)),w*t*(1.05+.35*hat));}return sum;`],
  serpent:['comet',`float L=size.y+8.;vec3 sum=ink(.7)*.025;for(int i=0;i<2;i++){float s=i==0?1.:-1.,run=B*.75+float(i)*9.,head=mod(run,L)-1.;float y=s>0.?p.y:size.y-p.y;float x=size.x*.72*sin(y*1.15+floor(run/L)*2.+float(i)*1.9);float d=head-y;float t=d>0.?exp(-d/3.2):exp(d*7.);sum+=hot(ink(.08+.42*float(i)+.03*d),hump(p.x-x,.20)*t*(1.+.4*kick));}return sum;`],
  orbit:['comet',`vec2 d=vec2(p.x/(size.x*.74),(p.y-size.y*.5)/(size.y*.42));float r=length(d),a=atan(d.y,d.x)/TAU;vec3 sum=ink(.6)*.03;for(int i=0;i<3;i++){float f=fract(B/16.+float(i)/3.-a);sum+=hot(ink(.1+.28*float(i)),hump(r-1.,.24)*exp(-f*7.)*(1.05+.3*kick));}return sum+ink(.35)*hump(r,.5)*.12*(1.+bass);`],
  zipper:['comet',`float s=sign(p.x),L=size.y+3.,head=mod(B*1.5,L),q=s>0.?p.y:size.y-p.y;float d=head-q,t=d>0.?exp(-d/2.4):exp(d*6.);float x=abs(p.x)-size.x*.62;return ink(.66)*.03+hot(ink(s>0.?.12:.55),hump(x,.24)*t*1.1)+ink(.35)*hump(p.x,.3)*t*.2;`],
  // Liquid
  plasma:['liquid',`vec2 q=p*vec2(.95,.52);vec2 w=vec2(fb(q+vec2(0.,B*.035),B*.07),fb(q+vec2(4.7,-B*.03),B*.06));float v=fb(q+2.3*(w-.5)+vec2(B*.02,0.),B*.08);float e=smoothstep(.30,.72,v);return ink(v*1.3+w.x*.5-B*.008)*(.08+.80*e*e+.18*bass*e)+hot(ink(.4),pow(e,6.)*.35);`],
  lava:['liquid',`float f=0.;vec3 c=vec3(0.);for(int i=0;i<7;i++){float k=float(i),a=TAU*h1(k);vec2 at=vec2(size.x*.8*sin(B*(.05+.03*h1(k+4.))+a),size.y*(.5+.52*sin(B*(.028+.02*h1(k+9.))+a*2.)));vec2 d=(p-at)*vec2(1.,.72);float w=(.20+.16*h1(k+2.))*(1.+.18*bass)/(dot(d,d)+.05);f+=w;c+=ink(.08*k)*w;}c/=max(f,.001);float s=smoothstep(.55,1.25,f);return c*(.05+.62*s)+hot(ink(.05),smoothstep(1.4,3.6,f)*.55)+ink(.6)*.02;`],
  tincture:['liquid',`vec2 q=p*vec2(1.0,.6);vec2 w=vec2(fb(q*1.3+vec2(B*.03,-B*.05),B*.05),fb(q*1.3+vec2(8.,B*.04),B*.055))-.5;float v=fb(q*1.2+w*3.4,B*.05+3.);float a=smoothstep(.46,.60,v),r=hump(v-.53,.045);return mix(ink(.58)*.11,ink(.08)*.62,a)+hot(ink(.33),r*(.72+.12*tune+.15*bass));`],
  silk:['liquid',`vec2 q=vec2(p.x*.9,p.y*.30);float a=fb(q+vec2(.0,B*.02),B*.05);float v=fb(vec2(p.x*1.2+a*3.1,p.y*.34-B*.045+a*1.7),B*.04);float r=1.-abs(2.*v-1.);r=pow(max(r,0.),7.);return ink(.62+a*.4)*.10+ink(.12+.5*a)*r*.55+hot(ink(.36),r*r*(.55+.3*bass));`],
  // Grids
  checker:['grid',`vec2 c=floor(vec2((p.x+size.x)/(3.*pitch.x),p.y/(4.*pitch.y)));float e=mod(c.x+c.y,2.),k=floor(B),s=smoothstep(0.,.45,B-k);float v=mix(mod(e+k-1.,2.),mod(e+k,2.),s);return ink(.10+.02*c.y)*v*.62+ink(.58)*(1.-v)*.12+vec3(1.,.9,.8)*v*kick*.10;`],
  // Rows fade up one after the other from the far end, a row on every eighth note, the colour changes with every pass.
  cascade:['grid',`float g=(size.y-p.y)/(size.y/8.),row=floor(g),h=(p.x+size.x)/(size.x*.667),side=floor(h)-1.,e=B*2.-row-abs(side),k=floor(e/4.),s=e-k*4.;float v=smoothstep(0.,.95,s)*exp(-max(s-.95,0.)*.62)*smoothstep(4.,3.1,s);
    vec2 d=vec2(fract(g)-.5,fract(h)-.5);float pad=.10+.90*exp(-dot(d,d)*7.);vec3 c=mod(k,2.)<.5?mix(inks[0],inks[1],v*pad):mix(inks[3],inks[2],v*pad);return ink(.58)*.016+hot(c,v*pad*1.32);`],
  blocks:['grid',`float row=floor(p.y/1.5),col=floor((p.x+size.x)/1.0+.5*mod(row,2.));float r=h2(vec2(col,row)),t=B/4.+r,k=floor(t),s=smoothstep(0.,.35,t-k);float a=h2(vec2(col,row)+k*5.),b=h2(vec2(col,row)+(k-1.)*5.);float v=mix(step(.55,b)*b,step(.55,a)*a,s);return mix(ink(b*1.7),ink(a*1.7),s)*(.03+.72*v);`],
  scan:['grid',`float y=size.y*(.5-.5*cos(TAU*B/16.)),x=size.x*.92*sin(TAU*B/12.);float a=hump(p.y-y,.22),b=hump(p.x-x,.16);float s=sin(TAU*B/16.);float t=(p.y-y)*-sign(s);float tail=t>0.?exp(-t/1.6):0.;return ink(.6)*.025+hot(ink(.12),a*1.05)+ink(.12)*tail*.30+ink(.45)*b*.55+vec3(1.,.95,.9)*a*b*.8;`],
  meter:['grid',`float c=abs(p.x)/size.x;float v=mix(bass,.50+.28*sin(B*.39+p.x*2.4),smoothstep(.25,.75,c))*(.70+.30*n2(vec2(floor(p.x/pitch.x),B*.5)));float h=v*size.y*.62;float in_=smoothstep(.35,-.15,abs(p.y-focus.y-1.6)-h*.8);float q=abs(p.y-focus.y-1.6)/(size.y*.5);return ink(.05+.45*q)*in_*(.35+.45*q)+ink(.6)*.025;`],
  // The bands double twice while it builds: one, two, four per bar, each place lit once a beat at most.
  shutter:['grid',`float q=p.y/5.2-B*.25;float c=crest(q,.045,.07);c=max(c,smoothstep(.25,.45,build)*crest(q+.5,.045,.07));c=max(c,smoothstep(.60,.80,build)*max(crest(q+.25,.045,.06),crest(q+.75,.045,.06)));return mix(ink(.55),ink(.08),build)*(.03+c*.62)+vec3(1.,.9,.8)*c*c*.30*build;`],
  // Rise and drop
  fill:['build',`float yf=mix(size.y+.8,-1.6,build);float e=yf+.30*sin(p.x*2.6+B*.8)+.35*(n3(vec2(p.x*2.,p.y),B*.5)-.5);float in_=smoothstep(e-.25,e+.35,p.y);float v=.34+.30*n3(p*vec2(1.6,1.1)+vec2(0.,B*.35),B*.4)+.18*build+.12*kick;return ink(.55)*.02+mix(ink(.60),ink(.10),smoothstep(0.,1.,build*1.15-.05*(p.y-yf)))*in_*v+hot(ink(.02),hump(p.y-e,.28)*(.95+.3*hat));`],
  gather:['build',`vec2 d=vec2(p.x,p.y-focus.y);float r=length(d),b=build*build,R=mix(9.5,.16,build*(2.-build));float in_=smoothstep(R+.7*(1.-b)+.12,R-.25,r);float a=atan(d.y,d.x);float streak=pow(.5+.5*sin(a*9.+2.*n2(vec2(a*3.,B*.2))),3.)*crest(r/2.6+B*(.25+.25*build),.2,.16);return ink(.08+.05*r)*in_*(.18+.35*build+streak*.55)+ink(.55)*streak*.12*(1.-build)+hot(vec3(1.,.88,.70),exp(-r*r/(.10+.35*(1.-b)))*b*1.5);`],
  burst:['build',`vec2 c=cellOf(p),d=vec2(p.x,p.y-focus.y);float r=length(d),R=D*8.5,l=exp(-D*.55);float shell=hump(r-R,.45+D*.9)*exp(-D*.9),core=exp(-r*r/(1.2+D*22.))*exp(-D*2.1);float k=floor(B*2.+h2(c)*2.),f=fract(B*2.+h2(c)*2.);float deb=step(.80,h2(c+k))*exp(-f*3.)*smoothstep(R+.3,R-1.,r)*l;float beat=pow(1.-fract(B),1.8)*kick;float body=smoothstep(R+.4,R-1.5,r)*(.05+.66*beat*hump(p.y-focus.y,6.));return hot(ink(.04+.05*r),shell*1.5+core*1.8)+hot(ink(.4+.3*h2(c+k)),deb*1.1)+ink(.10+.05*r-D*.03)*body;`],
  // Nearly dark
  stars:['dark',`vec2 c=cellOf(p);float r=h2(c),o=step(.945,r),t=.5+.5*sin(B*(.12+.25*h2(c+4.))+r*90.);return ink(.62)*.012+mix(ink(.35),vec3(1.,.93,.84),.6)*o*(.10+.75*t*t*t);`],
  ember:['dark',`float v=fb(p*vec2(1.2,.8)+vec2(0.,B*.05),B*.09);v=smoothstep(.50,.80,v);return ink(.03)*(.015+.34*v*v)+ink(.15)*pow(v,5.)*.55;`],
  single:['dark',`vec2 at=vec2((tone-.5)*2.*size.x*.8,size.y*(.42+.36*sin(B*.098)));vec2 d=p-at;return ink(.62)*.010+hot(mix(ink(.1),vec3(1.,.9,.78),.5),exp(-dot(d,d)*22.)*(.35+.9*tune))+ink(.1)*exp(-dot(d,d)*.9)*.10*(.4+tune);`],
  dark:['dark',`return ink(.62)*.004;`]
};
export const LED_EFFECTS=Object.freeze(Object.fromEntries(Object.entries(table).map(([name,[family,body]])=>[name,Object.freeze({family,body})])));
