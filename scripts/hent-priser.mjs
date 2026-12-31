// Henter priser for hver enkelt station fra kædernes egne offentlige API'er (brændstofprisbekendtgørelsen § 16 a)
import {writeFileSync,mkdirSync} from 'node:fs';
const get=async u=>{for(let i=0;;i++)try{const r=await fetch(u,{headers:{Accept:'application/json','User-Agent':'bedste-braendstof (github.com/chri69m5-ship-it/bedste-braendstof)'},signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(u+' '+r.status);return await r.json()}catch(e){if(i>1)throw e;await new Promise(r=>setTimeout(r,5000))}};
const names={};
// p blyfri 95, h premium benzin, d diesel, x premium diesel, b biodiesel, a AdBlue
const type=n=>{const t=/adblue/i.test(n)?'a':/bio|hvo/i.test(n)?'b':/v-power diesel|premium.*diesel|diesel.*(plus|premium)/i.test(n)?'x':/diesel/i.test(n)?'d':/v-power|100|98/i.test(n)?'h':/95/.test(n)?'p':'';names[n]=(names[n]||0)+1;return t};
const nice=s=>{s=(s||'').trim().replace(/\s+/g,' ');return s&&s===s.toUpperCase()?s.toLowerCase().replace(/(^|[\s.-])(\p{L})/gu,(m,a,b)=>a+b.toUpperCase()):s};
const pack=(c,lat,lon,adr,city,list)=>{const q={};for(const[n,v]of list){const t=type(n),p=+v;if(t&&p>3&&p<60&&(!q[t]||p<q[t]))q[t]=p}lat=+lat;lon=+lon;return lat>54&&lat<58.5&&lon>7.5&&lon<15.5?{c,lat:+lat.toFixed(5),lon:+lon.toFixed(5),adr,by:city,q}:null};
const S={
 OK:async()=>(await get('https://mobility-prices.ok.dk/api/v1/fuel-prices')).items.map(o=>pack('OK',o.coordinates.latitude,o.coordinates.longitude,`${nice(o.street)} ${o.house_number}, ${o.postal_code} ${nice(o.city)}`,nice(o.city),o.prices.map(p=>[p.product_name,p.price]))),
 Shell:async()=>{const j=await get('https://shellpumpepriser.geoapp.me/v1/prices');return(Array.isArray(j)?j:Object.values(j).find(Array.isArray)).map(o=>pack('Shell',o.coordinates.latitude,o.coordinates.longitude,`${nice([o.street,o.houseNumber].filter(Boolean).join(' '))}, ${o.postalCode} ${nice(o.city)}`,nice(o.city),o.prices.map(p=>[p.productName,p.price])))},
 'OIL!':async()=>{const m={};for(const f of['95E10','DieselB7','BIO100_Diesel','AdBlue'])for(const o of await get('https://apim-fuel-prices-prod.azure-api.net/Oil-FuelPrices/prices?fuelType='+f)){const e=m[o.station_id]??={o,l:[]};if(o[f]!=null)e.l.push([f,o[f]])}
  return Object.values(m).map(({o,l})=>{const[a,b]=o.gps.split(',').map(parseFloat);return pack('OIL!',a,b,o.address,(o.address.match(/\d{4} (.+)$/)||[])[1]||'',l)})}
};
const out={t:new Date().toISOString(),ok:[],s:[]};
for(const[c,f]of Object.entries(S))try{const x=(await f()).filter(Boolean);if(x.length<30)throw Error('kun '+x.length);out.ok.push(c);out.s.push(...x);console.log('INFO',c,x.length,Object.fromEntries([...'phdxba'].map(k=>[k,x.filter(o=>o.q[k]).length])))}catch(e){console.log('INFO',c,String(e))}
console.log('INFO',JSON.stringify(names));
if(!out.s.length)process.exit(1);
mkdirSync('ud',{recursive:true});writeFileSync('ud/priser.json',JSON.stringify(out));
