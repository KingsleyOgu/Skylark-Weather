(()=>{'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let unit=store.get('sk-unit')||'c',loc=store.get('sk-loc'),data=null,cur=null;
const rd=n=>Math.round(n);

/* ---------- weather codes and sky palettes ---------- */
const CODES=[[0,'Clear sky','clear','☀️'],[1,'Mostly clear','clear','🌤️'],[2,'Partly cloudy','partly','⛅'],[3,'Overcast','cloud','☁️'],[45,'Fog','fog','🌫️'],[51,'Drizzle','rain','🌦️'],[61,'Rain','rain','🌧️'],[71,'Snow','snow','🌨️'],[80,'Rain showers','rain','🌦️'],[85,'Snow showers','snow','🌨️'],[95,'Thunderstorm','storm','⛈️']];
const info=c=>CODES.filter(x=>x[0]<=c).pop().slice(1); // [label, kind, emoji]
const SKY={clear:['#1f6fd6','#7cc4f4','#03060f','#13214a'],partly:['#3b7bc4','#9cc3e0','#050917','#1a2a52'],cloud:['#5d7488','#a3b3c0','#0b101a','#262f40'],fog:['#6f7f8c','#b4bec6','#10151c','#343d48'],rain:['#36495f','#6c8399','#060b13','#18253a'],snow:['#5f7c9a','#b5c8da','#0b1124','#30426a'],storm:['#26303f','#52607a','#020409','#141a2b']};
const ic=(k,n)=>({clear:n?'🌙':'☀️',partly:n?'☁️':'⛅',cloud:'☁️',fog:'🌫️',rain:'🌧️',snow:'🌨️',storm:'⛈️'})[k];

/* ---------- animated sky (canvas) ---------- */
const cv=$('#fx'),g=cv.getContext('2d'),rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let W,H,P=[],C=[],S=[],kind='clear',night=false,fl=0,tick=0,running=false;
const rnd=(a,b)=>a+Math.random()*(b-a);
function scene(k,n){kind=k;night=n;const sm=W<600;
  const pc={rain:sm?180:320,storm:sm?240:420,snow:sm?70:130}[k]||0;
  P=Array.from({length:pc},()=>({x:rnd(0,W),y:rnd(0,H),v:rnd(.6,1.4),r:rnd(1,3)}));
  S=n&&(k=='clear'||k=='partly')?Array.from({length:90},()=>({x:rnd(0,W),y:rnd(0,H*.7),r:rnd(.4,1.4),p:rnd(0,6)})):[];
  const cc={clear:2,partly:5,cloud:9,fog:7,rain:8,storm:9,snow:7}[k];
  C=Array.from({length:cc},()=>({x:rnd(-200,W),y:rnd(0,H*(k=='fog'?.9:.5)),s:rnd(.7,1.6)*(k=='fog'?2:1),v:rnd(.08,.3)}));
  if(rm)draw();else if(!running){running=true;loop()}}
function size(){W=cv.width=innerWidth;H=cv.height=innerHeight;scene(kind,night)}
function cloud(c){const a=kind=='fog'?.22:kind=='clear'?.35:.5,dark=kind=='rain'||kind=='storm',
  col=dark?(night?'40,50,66':'70,84,102'):night?'150,165,190':'255,255,255';
  [[0,0,60],[55,-18,48],[100,4,56],[40,14,50],[-40,10,44]].forEach(([x,y,r])=>{
    const X=c.x+x*c.s,Y=c.y+y*c.s,R=r*c.s,gr=g.createRadialGradient(X,Y,0,X,Y,R);
    gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);
    g.fillStyle=gr;g.beginPath();g.arc(X,Y,R,0,7);g.fill()})}
function draw(){g.clearRect(0,0,W,H);
  const clearish=kind=='clear'||kind=='partly';
  S.forEach(s=>{g.fillStyle=`rgba(255,255,255,${.4+.6*Math.abs(Math.sin(tick/60+s.p))})`;g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill()});
  if(clearish){const X=W*.8,Y=Math.min(H*.18,170),R=(night?170:280)+Math.sin(tick/70)*10,gr=g.createRadialGradient(X,Y,0,X,Y,R);
    gr.addColorStop(0,night?'rgba(235,240,255,.35)':'rgba(255,240,190,.75)');gr.addColorStop(1,'rgba(255,240,190,0)');
    g.fillStyle=gr;g.beginPath();g.arc(X,Y,R,0,7);g.fill();
    g.fillStyle=night?'#f1f0e4':'#fff6d6';g.beginPath();g.arc(X,Y,night?30:46,0,7);g.fill()}
  C.forEach(c=>{cloud(c);c.x+=c.v;if(c.x>W+120)c.x=-320});
  if(kind=='rain'||kind=='storm'){g.strokeStyle=night?'rgba(170,190,220,.5)':'rgba(215,228,246,.6)';g.lineWidth=1.2;g.beginPath();
    P.forEach(p=>{g.moveTo(p.x,p.y);g.lineTo(p.x-3,p.y+16*p.v);p.y+=16*p.v;p.x-=2.2;if(p.y>H){p.y=-20;p.x=rnd(0,W+40)}});g.stroke()}
  if(kind=='snow'){g.fillStyle='rgba(255,255,255,.88)';g.beginPath();
    P.forEach(p=>{g.moveTo(p.x+p.r,p.y);g.arc(p.x,p.y,p.r,0,7);p.y+=p.v*.9;p.x+=Math.sin(tick/50+p.r*5)*.4;if(p.y>H){p.y=-5;p.x=rnd(0,W)}});g.fill()}
  if(kind=='storm'){if(Math.random()<.004)fl=1;if(fl>0){g.fillStyle=`rgba(255,255,255,${fl*.35})`;g.fillRect(0,0,W,H);fl-=.06}}}
function loop(){tick++;draw();requestAnimationFrame(loop)}

/* ---------- UI helpers ---------- */
const msg=t=>$('#msg').textContent=t;
function setUnits(u){unit=u;store.set('sk-unit',u);$$('[data-u]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u==u))}
const greet=h=>h>=5&&h<12?'Good morning 🌅':h>=12&&h<17?'Good afternoon 🌞':h>=17&&h<21?'Good evening 🌇':'Good night 🌙';
const toC=v=>unit=='f'?(v-32)*5/9:v,toKm=v=>unit=='f'?v*1.609:v;
const ft=(s,o)=>new Date(s).toLocaleTimeString([],o||{hour:'numeric'});
const mins=s=>{const d=new Date(s);return d.getHours()*60+d.getMinutes()};
function tips(o){const a=[],rainy=o.kind=='rain'||o.kind=='storm'||o.pop>=50;
  if(o.kind=='storm')a.push(['⛈️','Storm risk. Stay indoors if you can and keep away from open fields and tall trees.']);
  else if(rainy)a.push(['☂️','Take an umbrella or a raincoat with you.']);
  if(o.kind=='snow')a.push(['🧣','Wear warm layers and shoes with good grip.']);
  if(o.kind=='fog')a.push(['🚗','It is foggy. Drive slowly and switch your lights on.']);
  if(o.day&&o.uv>=6)a.push(['🧴','Strong sun. Put on sunscreen and sunglasses, and rest in the shade around midday.']);
  else if(o.day&&o.uv>=3&&!rainy)a.push(['😎','Some sun about. Sunscreen is a good idea if you will be out for long.']);
  if(o.t>=32)a.push(['💧','Very hot. Drink plenty of water and avoid the midday sun.']);
  else if(o.t>=27&&!rainy)a.push(['👕','Warm. Light, loose clothes will feel best.']);
  else if(o.t<=10)a.push(['🧥','Cold. Wear a warm jacket.']);
  else if(o.t<=17)a.push(['🧥','A bit cool. A light jacket will help.']);
  if(o.wind>=35)a.push(['💨','Strong wind. Hold on to loose items and take care on the road.']);
  if(!a.length)a.push(['😊',`Easy weather. Enjoy your ${o.day?'day':'evening'}!`]);
  return a}
const tipHTML=a=>a.map(([i,t])=>`<li><span class="ti" aria-hidden="true">${i}</span><span>${t}</span></li>`).join('');
const stat=a=>a.map(([x,y])=>`<div><dt>${x}</dt><dd>${y}</dd></div>`).join('');

const pick=(v,cuts,arr)=>{const i=cuts.findIndex(x=>v<x);return arr[i<0?cuts.length:i]};
const M=(e,name,val,[lab,hint])=>`<div class="m"><div class="mh"><span class="mi" aria-hidden="true">${e}</span><small>${name}</small></div><b>${val}</b><em>${lab}</em><p>${hint}</p></div>`;
const hm=ms=>{const m=Math.max(0,Math.round(ms/6e4));return `${Math.floor(m/60)}h ${m%60}m`};
const char=$('#char');
function setChar(sc){if(char.dataset.s==sc)return;char.dataset.s=sc;char.classList.remove('pop');void char.offsetWidth;char.classList.add('pop')}
const sceneOf=(k,n,t)=>n?'sleep':k=='storm'?'storm':k=='rain'?'rain':(k=='snow'||t<=8)?'snow':t>=31?'hot':(k=='clear'||k=='partly')?'sun':'cool';

/* ---------- bottom sheet ---------- */
const sheet=$('#sheet'),sb=$('.sheet-body'),grab=$('.grab');let lastF,y0=null;
function openSheet(html){$('#sh-c').innerHTML=html;lastF=document.activeElement;sheet.hidden=false;document.body.style.overflow='hidden';sb.scrollTop=0;requestAnimationFrame(()=>{sheet.classList.add('open');sb.focus({preventScroll:true})})}
function closeSheet(){sheet.classList.remove('open');setTimeout(()=>{sheet.hidden=true;document.body.style.overflow='';lastF&&lastF.focus&&lastF.focus({preventScroll:true})},300)}
sheet.addEventListener('click',e=>{if(e.target.closest('[data-close]'))closeSheet()});
addEventListener('keydown',e=>{if(e.key=='Escape'&&!sheet.hidden)closeSheet()});
grab.addEventListener('pointerdown',e=>{y0=e.clientY;grab.setPointerCapture(e.pointerId);sb.style.transition='none'});
grab.addEventListener('pointermove',e=>{if(y0!=null)sb.style.transform=`translateY(${Math.max(0,e.clientY-y0)}px)`});
grab.addEventListener('pointerup',e=>{if(y0==null)return;const d=e.clientY-y0;y0=null;sb.style.transition='';sb.style.transform='';if(d>90)closeSheet()});

/* ---------- routing (hash-based, works on any static host) ---------- */
const R={'/':['Skylark Weather – Free Live Forecast for Any City','Skylark is a free weather forecast for any city: live conditions, hourly and 7-day outlook, under an animated sky.'],
'/faq':['FAQ – Skylark Weather','Answers about Skylark: where the data comes from, how accurate forecasts are, units and location privacy.'],
'/privacy':['Privacy Policy – Skylark Weather','Skylark has no accounts, ads or analytics. Read what stays in your browser and what is sent to Open-Meteo and BigDataCloud.'],
'/terms':['Terms of Use – Skylark Weather','The terms for using Skylark Weather, a free informational forecast service.']};
function route(){let p=location.hash.slice(1)||'/';
  if(!R[p]){if(cur)return;p='/'}
  const first=cur===null;cur=p;
  $$('[data-view]').forEach(v=>v.hidden=v.dataset.view!=p);
  document.title=R[p][0];$('meta[name=description]').content=R[p][1];
  scrollTo(0,0);if(!first)$('#main').focus({preventScroll:true})}
addEventListener('hashchange',route);

/* ---------- forecast ---------- */
async function load(l){
  loc=l;store.set('sk-loc',l);msg('Loading forecast…');
  const u=`https://api.open-meteo.com/v1/forecast?latitude=${l.lat}&longitude=${l.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,wind_speed_10m,pressure_msl,dew_point_2m,visibility&hourly=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,precipitation_probability,wind_speed_10m,uv_index,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=7${unit=='f'?'&temperature_unit=fahrenheit&wind_speed_unit=mph':''}`;
  let j;
  try{const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);j=await r.json()}
  catch(e){console.error(e);msg('Could not reach the weather service. Check your internet connection and try again.');return false}
  try{data=j;render();msg('');return true}
  catch(e){console.error(e);msg('Something went wrong while showing the forecast. Please reload the page.');return false}}
const hobj=i=>{const h=data.hourly,[lab,kind,em]=info(h.weather_code[i]);return{lab,kind,em:ic(kind,!h.is_day[i]),t:toC(h.temperature_2m[i]),uv:h.uv_index[i]||0,pop:h.precipitation_probability[i]||0,wind:toKm(h.wind_speed_10m[i]),day:!!h.is_day[i]}};
function render(){
  const c=data.current,d=data.daily,h=data.hourly,[lab,k]=info(c.weather_code),now=mins(c.time),n=now<mins(d.sunrise[0])||now>=mins(d.sunset[0]);
  $('#empty').hidden=true;$('#wx').hidden=false;
  $('#greet').textContent=greet(+c.time.slice(11,13));
  $('#place').textContent=loc.name;
  const t=$('#t');t.textContent=rd(c.temperature_2m);t.classList.remove('in');void t.offsetWidth;t.classList.add('in');
  $('#cond').innerHTML=`${ic(k,n)} ${esc(lab)}`;
  $('#hl').textContent=`High ${rd(d.temperature_2m_max[0])}°, low ${rd(d.temperature_2m_min[0])}°. Feels like ${rd(c.apparent_temperature)}°.`;
  let i=h.time.findIndex(x=>x.slice(0,13)==c.time.slice(0,13));if(i<0)i=0;
  let rainAt=null,pop=0;
  for(let j=i;j<i+12&&j<h.time.length;j++){const o=hobj(j);pop=Math.max(pop,o.pop);if(!rainAt&&(o.pop>=50||o.kind=='rain'||o.kind=='storm'))rainAt=j==i?'now':'around '+ft(h.time[j])}
  $('#sum').textContent=rainAt?(rainAt=='now'?'Rain is likely right now.':`Rain is likely ${rainAt}.`):'No rain expected in the next 12 hours.';
  $('#tl').innerHTML=tipHTML(tips({kind:k,t:toC(c.temperature_2m),uv:n?0:d.uv_index_max[0],pop,wind:toKm(c.wind_speed_10m),day:!n}).slice(0,3));
  $('#hr').innerHTML=h.time.slice(i,i+24).map((x,j)=>`<button type="button" data-h="${i+j}" aria-label="Details for ${j?ft(x):'now'}"><span>${j?ft(x):'Now'}</span><i>${hobj(i+j).em}</i><b>${rd(h.temperature_2m[i+j])}°</b><small>${h.precipitation_probability[i+j]??0}%</small></button>`).join('');
  const lo=Math.min(...d.temperature_2m_min),hi=Math.max(...d.temperature_2m_max),span=hi-lo||1;
  $('#dy').innerHTML=d.time.map((x,j)=>{const a=d.temperature_2m_min[j],b=d.temperature_2m_max[j];
    return `<li><button type="button" class="drow" data-d="${j}"><span>${j?new Date(x+'T12:00').toLocaleDateString([],{weekday:'short'}):'Today'}</span><span aria-hidden="true">${ic(info(d.weather_code[j])[1],false)}</span><span class="lo">${rd(a)}°</span><span class="bar" role="img" aria-label="${info(d.weather_code[j])[0]}"><i style="left:${(a-lo)/span*100}%;right:${100-(b-lo)/span*100}%"></i></span><b>${rd(b)}°</b></button></li>`}).join('');
  const cu=data.current_units;
  const uv=h.uv_index[i]||0,hum=c.relative_humidity_2m,wk=toKm(c.wind_speed_10m),dew=toC(c.dew_point_2m),pr=c.pressure_msl,vk=(c.visibility??24000)/1000;
  $('#mt').innerHTML=[
   M('😎','UV index',rd(uv),n?['None','The sun is down.']:pick(uv,[3,6,8,11],[['Low','No protection needed.'],['Moderate','Sunscreen if you will be out a while.'],['High','Wear sunscreen and find shade at midday.'],['Very high','Cover up and wear sunscreen and sunglasses.'],['Extreme','Avoid the sun if you can.']])),
   M('💧','Humidity',hum+'%',pick(hum,[30,60,80],[['Dry','Drink water, skin may feel dry.'],['Comfortable','Feels fresh.'],['Humid','Feels a bit sticky.'],['Very humid','Feels muggy and heavy.']])),
   M('💨','Wind',`${rd(c.wind_speed_10m)} ${esc(cu.wind_speed_10m)}`,pick(wk,[6,20,40],[['Calm','Hardly any wind.'],['Light breeze','Pleasant and gentle.'],['Windy','Hold on to light things.'],['Very windy','Take care outside.']])),
   M('🌡️','Dew point',rd(c.dew_point_2m)+'°',pick(dew,[10,16,21],[['Dry air','Crisp and comfortable.'],['Comfortable','Feels pleasant.'],['Sticky','A little muggy.'],['Oppressive','Very muggy, take it slow.']])),
   M('🧭','Pressure',`${rd(pr)} ${esc(cu.pressure_msl)}`,pick(pr,[1000,1020],[['Low','Unsettled weather is possible.'],['Normal','Steady weather.'],['High','Calm, settled weather.']])),
   M('👁️','Visibility',unit=='f'?(vk*1000/1609.34).toFixed(1)+' mi':(vk>=10?rd(vk):vk.toFixed(1))+' km',pick(vk,[1,4,10],[['Very poor','Dense fog, drive slowly.'],['Poor','Hazy, take care driving.'],['Moderate','Slightly hazy.'],['Clear','You can see far.']]))].join('');
  const sr=d.sunrise[0],ss=d.sunset[0],t0=new Date(c.time),dayMin=mins(ss)-mins(sr),pp=Math.min(1,Math.max(0,(now-mins(sr))/dayMin));
  const sx=n?(now<mins(sr)?10:210):110-100*Math.cos(Math.PI*pp),sy=n?80:80-68*Math.sin(Math.PI*pp);
  const nx=n?['Sun rises',new Date(now<mins(sr)?sr:d.sunrise[1])-t0]:['Sun sets',new Date(ss)-t0];
  const tmm=x=>ft(x,{hour:'numeric',minute:'2-digit'});
  $('#sun').innerHTML=`<svg viewBox="0 -8 220 108" class="arc" role="img" aria-label="Sun position today"><path d="M10 80A100 68 0 0 1 210 80" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="2" stroke-dasharray="4 6"/><path d="M0 80H220" stroke="rgba(255,255,255,.35)"/><text x="${sx}" y="${sy+7}" text-anchor="middle" font-size="22">${n?'🌙':'☀️'}</text></svg>
  <p class="sunnext">${nx[0]} in ${hm(nx[1])}</p>
  <div class="sunrow"><div><span>🌅</span><small>Sunrise</small><b>${tmm(sr)}</b></div><div><span>🌇</span><small>Sunset</small><b>${tmm(ss)}</b></div><div><span>⏳</span><small>Daylight</small><b>${Math.floor(dayMin/60)}h ${dayMin%60}m</b></div></div>`;
  setChar(sceneOf(k,n,toC(c.temperature_2m)));
  const near=Math.abs(now-mins(d.sunrise[0]))<50||Math.abs(now-mins(d.sunset[0]))<50;
  const p=near&&['clear','partly','cloud'].includes(k)?['#4a4a8a','#f4a77a']:SKY[k].slice(n?2:0,n?4:2),r=document.documentElement.style;
  r.setProperty('--t',p[0]);r.setProperty('--b',p[1]);$('meta[name=theme-color]').content=p[0];
  scene(k,n)}
$('#hr').addEventListener('click',e=>{const b=e.target.closest('[data-h]');if(!b)return;const i=+b.dataset.h,h=data.hourly,o=hobj(i);
  openSheet(`<div class="sh-hero"><span class="sh-em">${o.em}</span><div><h2 id="sh-t">${new Date(h.time[i]).toLocaleString([],{weekday:'long',hour:'numeric'})}</h2><div>${o.lab}</div></div><div class="sh-big ms-auto">${rd(h.temperature_2m[i])}°</div></div>
  <dl class="details">${stat([['Feels like',rd(h.apparent_temperature[i])+'°'],['Chance of rain',o.pop+'%'],['Wind',`${rd(h.wind_speed_10m[i])} ${esc(data.current_units.wind_speed_10m)}`],['Humidity',h.relative_humidity_2m[i]+'%'],['UV index',rd(o.uv)]])}</dl>
  <h3>How to go about it</h3><ul class="tiplist">${tipHTML(tips(o))}</ul>`)});
$('#dy').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;const j=+b.dataset.d,d=data.daily,h=data.hourly,[lab,kind,em]=info(d.weather_code[j]);
  const o={kind,t:toC(d.temperature_2m_max[j]),uv:d.uv_index_max[j]||0,pop:d.precipitation_probability_max[j]||0,wind:toKm(d.wind_speed_10m_max[j]),day:true};
  const seg=[['Morning',6,12],['Afternoon',12,18],['Evening',18,24]].map(([nm,a,z])=>{const x=j*24+a,y=Math.min(j*24+z,h.time.length);let pm=0,ts=0;for(let q=x;q<y;q++){pm=Math.max(pm,h.precipitation_probability[q]||0);ts+=h.temperature_2m[q]}
    return [ic(info(h.weather_code[Math.min(x+3,h.time.length-1)])[1],a>=18),`${nm}: ${rd(ts/(y-x))}°, rain chance ${pm}%`]});
  const tm=s=>ft(s,{hour:'numeric',minute:'2-digit'});
  openSheet(`<div class="sh-hero"><span class="sh-em">${ic(kind,false)}</span><div><h2 id="sh-t">${new Date(d.time[j]+'T12:00').toLocaleDateString([],{weekday:'long',month:'short',day:'numeric'})}</h2><div>${lab}</div></div><div class="sh-big ms-auto">${rd(d.temperature_2m_max[j])}°</div></div>
  <dl class="details">${stat([['High / low',`${rd(d.temperature_2m_max[j])}° / ${rd(d.temperature_2m_min[j])}°`],['Chance of rain',o.pop+'%'],['Top wind',`${rd(d.wind_speed_10m_max[j])} ${esc(data.current_units.wind_speed_10m)}`],['UV index',rd(o.uv)],['Sunrise',tm(d.sunrise[j])],['Sunset',tm(d.sunset[j])]])}</dl>
  <h3>Plan your day</h3><ul class="tiplist">${tipHTML(seg)}</ul>
  <h3>How to go about it</h3><ul class="tiplist">${tipHTML(tips(o))}</ul>`)});

/* ---------- search, suggestions, geolocation ---------- */
const sug=$('#sug'),q=$('#q');let tm,ac,res=[];
const hide=()=>{sug.hidden=true};
const place=p=>({name:`${p.name}${p.country?', '+p.country:''}`,lat:p.latitude,lon:p.longitude});
async function geocode(v,signal){const r=await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(v)}&count=6&language=en&format=json`,{signal});return(await r.json()).results||[]}
q.addEventListener('input',()=>{clearTimeout(tm);const v=q.value.trim();if(v.length<2)return hide();
  tm=setTimeout(async()=>{ac&&ac.abort();ac=new AbortController();
    try{res=await geocode(v,ac.signal);
      sug.innerHTML=res.length?res.map((p,i)=>`<li role="presentation"><button type="button" role="option" class="list-group-item list-group-item-action" data-i="${i}">${esc(p.name)}<span>${esc([p.admin1,p.country].filter(Boolean).join(', '))}</span></button></li>`).join(''):'<li class="list-group-item">No matching places. Try another spelling.</li>';
      sug.hidden=false}catch{}},250)});
sug.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(b){hide();q.value='';load(place(res[b.dataset.i]))}});
q.addEventListener('keydown',e=>{if(e.key=='Escape')hide()});
$('#sf').addEventListener('submit',async e=>{e.preventDefault();const v=q.value.trim();if(!v)return;
  try{const r=res.length&&!sug.hidden?res:await geocode(v);if(!r.length)return msg('No matching place found. Try another spelling.');hide();q.value='';load(place(r[0]))}
  catch{msg('Search failed. Check your connection and try again.')}});
document.addEventListener('click',e=>{if(!e.target.closest('#sf'))hide()});
const nm=j=>[...new Set([j.locality,j.city||j.principalSubdivision,j.countryName].filter(Boolean))].join(', ');
async function ipLocate(why){
  try{const j=await(await fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=en')).json();
    if(j.latitude==null)throw 0;
    if(await load({name:nm(j)||'Your area',lat:j.latitude,lon:j.longitude}))msg(why)}
  catch{msg(why+' We could not find your area either, so please search for a city.')}}
async function gps(p){
  const lat=p.coords.latitude,lon=p.coords.longitude;let name='Your location';
  try{name=nm(await(await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`)).json())||name}catch{}
  load({name,lat,lon})}
function locate(){
  if(!navigator.geolocation)return ipLocate('This browser has no GPS, so this is an approximate location.');
  msg('Finding your exact location…');
  navigator.geolocation.getCurrentPosition(gps,er=>{
    if(er.code==1)return ipLocate('Location is blocked for this page, so this is an approximate location. Allow location access for exact results.');
    navigator.geolocation.getCurrentPosition(gps,()=>ipLocate('Could not get a GPS fix, so this is an approximate location.'),{enableHighAccuracy:false,timeout:10000})
  },{enableHighAccuracy:true,maximumAge:0,timeout:15000})}
$$('[data-geo]').forEach(b=>b.addEventListener('click',locate));
$$('[data-c]').forEach(b=>b.addEventListener('click',()=>{const[n,la,lo]=b.dataset.c.split('|');load({name:n,lat:+la,lon:+lo})}));
$$('[data-u]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.u==unit)return;setUnits(b.dataset.u);if(loc)load(loc)}));

/* ---------- start ---------- */
$('#yr').textContent=new Date().getFullYear();
setUnits(unit);route();addEventListener('resize',size);size();
$('#greet').textContent=greet(new Date().getHours());
if(loc&&loc.lat!=null)load(loc);
else try{navigator.permissions.query({name:'geolocation'}).then(r=>r.state=='granted'&&locate())}catch{}
})();
