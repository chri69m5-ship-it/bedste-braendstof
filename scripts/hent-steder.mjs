// Henter alle tankstationer og ladestandere i Danmark fra OpenStreetMap (ODbL) og gemmer dem i data/
import {writeFileSync,mkdirSync} from 'node:fs';
mkdirSync('data',{recursive:true});
const H=['https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://overpass.kumi.systems/api/interpreter'];
const wait=s=>new Promise(r=>setTimeout(r,s*1000));
async function ask(body){
  const q=`[out:json][timeout:170];area(3600050046)->.d;${body}out center;`;
  for(let i=0;i<9;i++){
    const h=H[i%3];
    try{
      const r=await fetch(h,{method:'POST',body:new URLSearchParams({data:q}),headers:{'User-Agent':'bedste-braendstof (github.com/chri69m5-ship-it/bedste-braendstof)'},signal:AbortSignal.timeout(180000)});
      const t=await r.text();if(!r.ok)throw Error(r.status);
      const j=JSON.parse(t);if(j.remark||!j.elements.length)throw Error(j.remark||'tom');
      console.log(h,j.elements.length);return j.elements;
    }catch(e){console.log(h,String(e));await wait(20)}
  }
  throw Error('Ingen server svarede');
}
const P=(await ask('node["place"~"^(city|town|village|suburb)$"]["name"](area.d);')).map(o=>[o.lat,o.lon,o.tags.name]);
const near=(a,b)=>{let n='',m=1/0;for(const[x,y,t]of P){const d=(x-a)**2+((y-b)*.56)**2;if(d<m){m=d;n=t}}return n};
const keep=/^(name|brand|operator|network|access|hgv|boat|seamark:type|addr:(street|housenumber|postcode|city)|socket:.*)$/;
for(const[kind,file,min]of[['fuel','fuel',1200],['charging_station','charging',800]]){
  const x=await ask(`nwr["amenity"="${kind}"](area.d);`);if(x.length<min)throw Error(kind+' kun '+x.length);
  const out=x.map(o=>{const lat=o.lat??o.center?.lat,lon=o.lon??o.center?.lon;return lat==null?null:{type:o.type,id:o.id,lat:+lat.toFixed(5),lon:+lon.toFixed(5),by:near(lat,lon),tags:Object.fromEntries(Object.entries(o.tags).filter(([k])=>keep.test(k)))}}).filter(Boolean).sort((a,b)=>a.id-b.id);
  writeFileSync(`data/${file}.json`,'[\n'+out.map(o=>JSON.stringify(o)).join(',\n')+'\n]\n');console.log(file,out.length);
}
