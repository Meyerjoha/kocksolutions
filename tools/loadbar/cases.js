// Standard-Cases und Transporteinheiten. Maße außen in mm; mit wheelH: h = Korpus ohne Rollen, sonst h inkl. Rollen. kg = typisch beladen.
// est: was geschätzt ist. top leer = Auflast-Standard aus den Packregeln.
const thomannRack='https://www.thomann.de/be/thon_rack_8_he_live_45_mit_rollen.htm';
const epalGibo='https://www.epal-pallets.org/fileadmin/user_upload/ntg_package/images/Produktdownloads/Produktdatenbla__tter/D/251219_GiBo_Produktdatenblatt_DE.pdf';
const gtDolly='https://www.musicstore.de/en_DE/EUR/Global-Truss-1283-Trolley-for-2x-F34/art-LIG0008738-000';
const EST='Typische Branchenmaße, geschätzt';
// [Gruppe, Name, Gewerk, l, w, h, kg, Eigenschaften, Quelle, Schätzhinweis]
const T={rotate:true,onTop:true,stack:true,rollers:true,wheelStack:true}; // Truckpack: Rollennäpfe im Deckel
const rows=[
 // Standardraster (Nennmaß cm, L × B × H ohne Rollen). Aufschlag aus realem Thomann-Beispiel
 // 120 × 60 × 60 = 1225 × 625 × 795 mm: +25 mm Länge/Breite (Profile), +195 mm Höhe (Rollen + Deckel) als wheelH.
 ...[[45,60,60,45],[60,60,60,60],[80,60,60,80],[100,60,60,100],[120,60,60,120],[60,60,90,90],[120,60,90,170]].map(([l,w,h,kg])=>['Truckpack-Raster 60er',`Truckcase ${l} × ${w} × ${h}`,'Allgemein',l*10+25,w*10+25,h*10,kg,{...T,wheelH:195},null,'Nennmaß ohne Rollen; außen +25 mm L/B und +195 mm Rollen/Deckel nach Thomann-Beispiel 1225 × 625 × 795, änderbar; 0 = ohne Rollen; Gewicht beladen geschätzt']),
 ['Truckpack','Truckcase 120 × 80 × 90 mit Rollen','Allgemein',1200,800,900,200,T,null,EST],
 ['Truckpack','Truckcase 60 × 60 × 80 mit Rollen','Allgemein',600,600,800,90,T,null,EST],
 ['Truckpack','Kabelcase 80 × 60 × 74 mit Rollen','Strom',800,600,736,140,T,null,EST],
 ['Truckpack','Stromverteiler-Case 63 A mit Rollen','Strom',800,600,900,120,T,null,EST],
 ['Rigging','Motorcase 1-fach Kettenzug D8','Rigging',600,500,700,95,T,null,EST],
 ['Rigging','Motorcase 2-fach Kettenzug D8','Rigging',1100,600,750,190,T,null,EST],
 ['Rigging','Traverse F34 3 m','Rigging',3000,290,290,15,{rotate:true,onTop:true,stack:true},null,'Gewicht geschätzt'],
 ['Rigging','Traversen-Dolly mit 2 × F34 3 m','Rigging',3000,600,420,40,{rotate:true,onTop:true,stack:true,rollers:true},gtDolly,'Dolly 600 × 300 × 45 mm, 3,7 kg; Gesamtmaß mit Traversen und Rollen geschätzt'],
 ['Rigging','Rigging-Zubehörcase (Schäkel, Stahl)','Rigging',800,600,600,160,T,null,EST],
 ['Audio','Rackcase 8 HE mit Rollen','Audio',550,595,545,60,{rotate:true,onTop:true,stack:true,rollers:true},thomannRack,'Gewicht bestückt geschätzt (leer 19,6 kg)'],
 ['Audio','Amp-Rack 12 HE Shockmount mit Rollen','Audio',600,800,900,160,T,null,EST],
 ['Audio','Stagebox-Rack 4 HE','Audio',550,500,300,25,{rotate:true,onTop:true,stack:true},null,EST],
 ['Audio','Lautsprecher-Haubencase 2 × Topteil 12"','Audio',1000,600,800,120,T,null,EST],
 ['Audio','Line-Array-Dolly 4 Elemente','Audio',1200,800,1100,320,{rotate:true,onTop:false,stack:false,rollers:true},null,'Nicht stapelbar; Maße geschätzt'],
 ['Audio','Subwoofer 18" auf Rollbrett','Audio',1100,750,600,110,{rotate:true,onTop:false,stack:true,rollers:true},null,EST],
 ['Audio','Monitor-Case 2 × Wedge','Audio',800,600,600,70,T,null,EST],
 ['Audio','FOH-Pultcase (mittleres Digitalpult)','Audio',1200,800,450,90,{rotate:true,onTop:false,stack:false,rollers:true},null,'Pult nicht belasten; Maße geschätzt'],
 ['Licht','Moving-Head-Case 2-fach','Licht',1100,600,900,140,T,null,EST],
 ['Licht','Moving-Head-Case 4-fach','Licht',1200,800,1000,230,T,null,EST],
 ['Licht','LED-Par-Case 8-fach','Licht',800,600,600,70,T,null,EST],
 ['Licht','Lichtpult-Case','Licht',1100,700,450,60,{rotate:true,onTop:false,stack:false},null,'Pult nicht belasten; Maße geschätzt'],
 ['Video','LED-Wand-Case 6 Module 500 × 500','Video',1100,600,900,110,T,null,EST],
 ['Video','Projektor-Case mittel','Video',800,700,500,60,{rotate:true,onTop:true,stack:true},null,EST],
 ['Ladungsträger','Europalette','Allgemein',1200,800,144,25,{rotate:true,onTop:true,stack:true,top:4000},null,'Nach EN 13698-1; Auflast geschätzt, ohne Ladung'],
 ['Ladungsträger','Gitterboxpalette (beladen)','Allgemein',1240,835,970,370,{rotate:true,onTop:true,stack:true,top:6000},epalGibo,'Eigengewicht 70 kg, Tragfähigkeit 1500 kg, Auflast 6000 kg; Beladung 300 kg geschätzt'],
 ['Ladungsträger','Rollcontainer','Allgemein',800,720,1800,150,{rotate:true,onTop:false,stack:false,rollers:true},null,EST],
 ['Ladungsträger','Bühnenpodest 2 × 1 m (Stapel 5 Stück)','Bühne',2000,1000,500,150,{rotate:true,onTop:true,stack:true},null,EST]
];
export const cases=rows.map(([group,name,dept,l,w,h,kg,p,source,est],i)=>({key:`case-${i+1}`,group,name,dept,l,w,h,kg,rotate:false,onTop:false,stack:false,rollers:false,wheelStack:false,top:null,wheelH:0,...p,source,est}));
// Aus Katalog oder Vorlage ein Material mit Stückzahl machen; Katalogfelder (key, group, source, est) bleiben draußen.
export function fromCase(c,id,qty){const {key,group,source,est,...m}=c;return {...m,id,qty,priority:3,code:''};}
