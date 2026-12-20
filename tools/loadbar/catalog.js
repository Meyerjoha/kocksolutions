// Manufacturer dimensional references, NOT scans or verified internal surface geometry.
const ford='https://www.ford.co.uk/content/dam/guxeu/uk/documents/brochures/cars/BRO-transit_van_25.5MY.pdf#page=11';
const vw='https://www.volkswagen-vans.co.uk/idhub/content/dam/onehub_nfz/importers/gb/downloads/brochures/crafter/crafter_panel_van-brochure.pdf#page=29';
const man='https://www.man.eu/content/dam/man/countries/doc/bw-master/van/datenblaetter/tge/man-tge-technical-data-de.pdf#page=10';
const peu='https://www.peugeot.co.uk/content/dam/peugeot/uk/b2b/buy/price---spec/pdfs/boxer.pdf#page=14';
const mb='https://www.mercedes-benz.co.uk/vans/models/sprinter/panel-van/overview.html';
const rows=[];
function add(brand,model,variant,edition,source,l,w,h,arch,doorW,doorH,sideW,sideH,short=null,extra={}){rows.push({key:`catalog-${rows.length+1}`,brand,model,variant,edition,source,l,w,h,arch,doorW,doorH,sideW,sideH,short,...extra});}
for(const [len,l] of [['L2',3083],['L3',3533]])for(const [roof,h,dh] of [['H2',1886,1748],['H3',2125,1987]]){add('Ford','Transit',`${len}${roof} FWD / SRW`,'25.5MY · UK',ford,l,1784,h,1392,1565,dh,1300,1700);add('Ford','Transit',`${len}${roof} RWD/AWD / SRW`,'25.5MY · UK',ford,l,1784,h-100,1392,1565,dh-100,1300,1600);}
add('Ford','Transit','L4H3 RWD / SRW','25.5MY · UK',ford,4256,1784,2025,1392,1565,1887,1300,1600);
add('Ford','Transit','L4H3 RWD / DRW','25.5MY · UK',ford,4256,1784,2025,1154,1565,1887,1300,1600);
for(const [brand,model,src,edition] of [['Volkswagen','Crafter',vw,'UK · brochure p. 29'],['MAN','TGE',man,'DE · brochure pp. 10–12']])for(const [len,l,short,roof,h,dh,sh] of [['Standard',3450,3201,'Normal',1726,1605,1587],['Standard',3450,3201,'Hoch',1961,1840,1822],['Lang',4300,4051,'Hoch',1961,1840,1822],['Lang',4300,4051,'Superhoch',2189,1840,1822],...(brand==='MAN'?[['Extralang',4855,4606,'Hoch',1961,1840,1822],['Extralang',4855,4606,'Superhoch',2196,1840,1822]]:[])]){add(brand,model,`${len} / ${roof} / FWD`,edition,src,l,1832,h,1380,1552,dh,1311,sh,short);}
for(const [variant,l,short,h,dh,sh] of [['L2H1',3120,2914,1662,1520,1485],['L2H2',3120,2914,1932,1790,1755],['L3H2',3705,3555,1932,1790,1755],['L3H3',3705,3555,2172,2030,1755],['L4H2',4070,3920,1932,1790,1755],['L4H3',4070,3920,2172,2030,1755]])add('Peugeot','Boxer',variant,'UK · historical brochure p. 14',peu,l,1870,h,1422,1562,dh,1250,sh,short);
add('Mercedes-Benz','Sprinter','L2 RWD / 3.5 t / Hochdach','EU spec via UK · 2026',mb,3375,1787,2009,1350,null,null,null,null);
add('Humbaur','HK','253015-18P','DE · model 5194','https://www.humbaur.com/de/anhaenger/bestellung/modell/5194_hk-253015-18p/',3040,1510,1800,null,1400,1750,null,null,null,{type:'trailer'});
add('Humbaur','HK','253015-20P','DE · model 5196','https://www.humbaur.com/de/anhaenger/bestellung/modell/5196_hk-253015-20p/',3040,1510,2000,null,1400,1950,null,null,null,{type:'trailer'});
for(const [variant,l,h] of [['L2H2 FWD',3225,1885],['L3H2 FWD',3855,1885],['L3H3 FWD',3855,2138]])add('Renault','Master IV',variant,'2024– · outfitter reference (Mittakori)', 'https://mittakori.fi/en/automallit/renault-master',l,1765,h,1380,1537,1755,1312,1753,null,{secondary:true});
export const catalog=rows;
// Width between wheel arches is applied across the whole length and height as a deliberately restrictive planning proxy.
// This is NOT a guarantee that the proxy fits everywhere; missing geometry remains explicitly marked.
export function fromCatalog(c,id){let profiles=[];if(c.arch!=null){let a=(c.w-c.arch)/2;profiles.push({name:'Radkastenbreite – globale Näherung / wheel-arch width proxy',axis:'y',start:0,end:c.l,z0:0,z1:c.h,min0:a,max0:c.w-a,min1:a,max1:c.w-a});}if(c.short!=null&&c.short<c.l)profiles.push({name:'Verkürzte Ladelänge – globale Näherung / short length proxy',axis:'x',start:0,end:c.w,z0:0,z1:c.h,min0:c.l-c.short,max0:c.l,min1:c.l-c.short,max1:c.l});return {id,name:`${c.brand} ${c.model} ${c.variant}`,l:c.l,w:c.w,h:c.h,doorW:c.doorW,doorH:c.doorH,payload:null,obstacles:[],profiles,catalogKey:c.key,reference:{...c},geometryQuality:'partial',source:c.source};}
