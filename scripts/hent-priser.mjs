// Henter priser for hver enkelt station fra kædernes egne offentlige API'er (brændstofprisbekendtgørelsen § 16 a)
import {writeFileSync,mkdirSync} from 'node:fs';
const get=async u=>{const r=await fetch(u,{headers:{Accept:'application/json','User-Agent':'bedste-braendstof (github.com/chri69m5-ship-it/bedste-braendstof)'},signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error(u+' '+r.status);return r.json()};
for(const u of['https://mobility-prices.ok.dk/api/v1/fuel-prices','https://shellpumpepriser.geoapp.me/v1/prices','https://apim-fuel-prices-prod.azure-api.net/Oil-FuelPrices/prices'])
  try{const j=await get(u),x=Array.isArray(j)?j:Object.values(j).find(Array.isArray);console.log('PROBE',u,x?.length,JSON.stringify(x?.slice(0,2)).slice(0,2500))}catch(e){console.log('PROBE',String(e))}
