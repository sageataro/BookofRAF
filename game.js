import { startPlayer } from './player-ro.js';

const names = {
  base:'Tură de noapte',speciiFM:'Tură de noapte','specii-radio':'Rotire FM Specii',close:'Întâlniri de gradul trei',hold:'Energie ciudată',blackout:'Noaptea Minții',
  possession:'Nu eu, mașina!',possessionCrystal:'Nu eu, mașina!',NICU:'Spray paralizant',RAF:'Bora RAF · Joker',RAF_WIN:'Bora RAF · Joker',SMEN:'Șmen',UFO:'OZN',
  ROCK:'Piatră din Siret',CRYSTAL:'Cristale 3-CMC',CAT:'Catalizator',CAT_LOSS:'Catalizator',E85:'Damele de pe E85',DETOUR:'Damele de pe E85',WITCH:'Vrăjitoarea satului',LUTON:'Bacău → Luton',TOMATO:'„Roșiile” din curte',POLICE:'Dacia Poliției',BOTTLE:'Tărie de doi lei',DRUNK:'Tărie de doi lei',
  dashboardBank:'Câștig reținut',driveFactor:'Multiplicator',roadOutcome:'Rezultatul opririi',respins:'Rerotiri','hold-and-win.roundValue':'Valoare adunată',
  'detour-tip':'Ocol pe E85 · Bacșiș','blat-run':'Rulaj pe blat · +0,65×','deferred-win-bank':'Câștig încasat',
};
const label = {RAF:'RAF · JOKER',UFO:'OZN',ROCK:'PIATRĂ DIN SIRET',CRYSTAL:'3-CMC',CAT:'CATALIZATOR',E85:'E85',WITCH:'VRĂJITOAREA',TOMATO:'„ROȘII”',POLICE:'POLIȚIA'};
const icons = {NICU:'✦',RAF:'▰',UFO:'⏣',ROCK:'☄',CRYSTAL:'◆',CAT:'▰',E85:'♟',WITCH:'☾',LUTON:'✈',TOMATO:'❧',POLICE:'▰',BOTTLE:'▮'};
const palette={NICU:'#bde353',RAF:'#ff626a',UFO:'#85f293',ROCK:'#a7f958',CRYSTAL:'#a9dcff',CAT:'#db9459',E85:'#fc87b3',WITCH:'#9cd773',LUTON:'#efbd60',TOMATO:'#83bc53',POLICE:'#72b7f6',BOTTLE:'#d6ae81',DRUNK:'#d6ae81',A:'#d9b370',K:'#8cbcdf',Q:'#d18fc2',J:'#8cbb91'};
const rumors = [
  "Vizibilitate redusă din cauza norilor de fum diesel 1.9 TDI.",
  "Mercur e retrograd, luna e mov-neon, iar cristalele 3-CMC promit o seară cu decizii complet greșite, dar memorabile.",
  "Atenție la căruțele invizibile din curba spre Siret.",
  "Se reamintește cetățenilor că „șpaga de Nănești” nu figurează în bugetul local.",
  "Ofer bilet Bacău -> Luton nefolosit la schimb pe un bidon de țuică limpede.",
  "Vând catalizator ușor folosit, a fost al unei batrânici din Germania.",
  "Pescarul din capătul satului susține că a prins un șalău cu branhii strălucitoare.",
  "Câinele maidanez a fost coborât la loc.",
  "S-a ajuns la concluzia că jumătate din problemele vieții au fost deja prezise pe un album Paraziții din 2002.",
  "Uneori drumul pare lung doar pentru că ne uităm prea des la ceas.",
  "Oare alegerea pe care o facem ne schimbă pe noi sau doar arată cine eram deja?",
  "„Înaintăm spre Primărie, pas vioi! Nu contează de ce mergem.”",
  "Cineva a urcat pe blocul cu antene din Bahne ca să prindă semnal mai bun la telefon.",
  "REFORMĂ: Manualele noi vin fără poze, dar cu un cod QR.",
  "O comisie parlamentară a dezbătut timp de 4 ore dacă să mai facă o subcomisie care să stabilească cine a mâncat ultimul covrig din protocol.",
  "O delegație străină venită în vizită oficială a rămas blocată într-o dezbatere filosofică după ce a încercat să traducă expresia „lasă că merge și-așa”.",
  "Cercetătorii străini încă nu își explică cum reușește un român să bage o bucătărie într-un Papuc.",
  "2AM: La Casa de Cultură se dezbate intens despre Liviu Vârciu.",
  "Atenție la gropile cu vechime istorică de pe E85.",
  "Vând VW Bora albastru închis, număr RAF, consum mic, pornește singură."
];
const stage = document.querySelector('#stage');
const ticker = document.querySelector('#rumor');
const bonusFx = document.createElement('div');
bonusFx.id = 'bonus-fx';
bonusFx.setAttribute('aria-hidden','true');
stage.append(bonusFx);
const bonusStyles = {
  close: ['#71ffac', '✦', 91], blackout: ['#da7dff', '◆', 48], hold: ['#e6ff63', '◇', 132],
  possession: ['#ff7846', '✧', 56], road: ['#ffd381', '✦', 112], cop: ['#749eff', '◆', 74],
};
const effectForMode = (mode='') => mode.startsWith('possession') ? 'possession' : ['close','blackout','hold'].includes(mode) ? mode : null;
function bonusSound(style,sound) {
  const [, ,note]=bonusStyles[style];
  const motifs={close:[1,1.5,2.4],blackout:[1,.76,.51],hold:[1,2,3],possession:[1,.8,.65],road:[1,1.25,1.5],cop:[1,1.48,1,1.48]};
  motifs[style].forEach((step,index)=>sound.tone(note*step,.22,{at:index*.12,to:note*step*(style==='close'?1.45:1),type:['blackout','cop'].includes(style)?'triangle':'sine',v:.075}));
  if(['blackout','possession','cop'].includes(style)) sound.noise(.24,{f:style==='cop'?850:220,to:90,v:.07});
}
function bonusBurst(style,sound,amount=20) {
  bonusSound(style,sound);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const [color,glyph]=bonusStyles[style];
  for(let index=0;index<amount;index++) {
    const spark=document.createElement('i');
    const angle=index/amount*2*Math.PI;
    spark.textContent=glyph;spark.style.color=color;
    spark.style.setProperty('--dx',`${Math.cos(angle)*(22+index%5*5)}cqw`);
    spark.style.setProperty('--dy',`${Math.sin(angle)*(13+index%4*4)}cqw`);
    spark.style.setProperty('--delay',`${index%5*35}ms`);
    bonusFx.append(spark);
    spark.addEventListener('animationend',()=>spark.remove(),{once:true});
    setTimeout(()=>spark.remove(),1100);
  }
}
const reaction = document.querySelector('#reaction');
const dashboard = document.querySelector('#dashboard-alert');
const roadFx = document.querySelector('#road-fx');
const counter = document.querySelector('#feature-count');
let newsQueue = [];
function nextRumor() {
  if (!newsQueue.length) {
    newsQueue = [...rumors];
    for (let index = newsQueue.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [newsQueue[index], newsQueue[other]] = [newsQueue[other], newsQueue[index]];
    }
    if (newsQueue.at(-1) === ticker.textContent) {
      [newsQueue[0], newsQueue[newsQueue.length - 1]] = [newsQueue.at(-1), newsQueue[0]];
    }
  }
  ticker.textContent = newsQueue.pop();
}
nextRumor();
ticker.addEventListener('animationiteration',nextRumor);
let station = 0;
let playing = false;
let auto = false;
let beat = 0;
const isStreet = mode => mode==='base'||mode==='speciiFM';
const radio = document.querySelector('#station');
const autotoggle = document.querySelector('#auto');
const artFiles = {};
try { Object.assign(artFiles, (await (await fetch('art/manifest.json',{signal:AbortSignal.timeout(2500)})).json()).images); } catch {}
const artKey = `artMode:${location.pathname}`;
const artQuery = new URLSearchParams(location.search).get('art');
if (!artQuery && !localStorage.getItem(artKey) && Object.keys(artFiles).length) localStorage.setItem(artKey,'stylized');
const showPublished = (artQuery ?? localStorage.getItem(artKey))==='stylized';
const asset = id => showPublished && artFiles[id]?.file ? `art/${artFiles[id].file}` : null;
const useImage = (selector,id) => {
  const img = document.querySelector(selector);
  const path = asset(id);
  if (path) { img.src = path; img.hidden = false; }
};
const localImage = file => { const image=new Image();image.src=new URL(file,import.meta.url).href;return image; };
const nicuArt=localImage('art/local/nicu.png');
const policeArt=localImage('art/local/politie.png');
const e85Art=localImage('art/local/damele-e85.svg');
const speciiBoraArt=localImage('art/local/specii-bora.svg');
const speciiFmBgArt = localImage("art/local/specii-fm-bg.svg");
const portrait=document.querySelector('#mascot-art');portrait.src=nicuArt.src;portrait.hidden=false;
useImage('#road-bora','RAF');


function texture(draw,width,height) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'),width,height);
  return PIXI.Texture.from(canvas);
}

function drawObject(canvas,id) {
  const polygon=(points,fill)=>{
    canvas.beginPath();points.forEach(([left,top],index)=>index?canvas.lineTo(left,top):canvas.moveTo(left,top));
    canvas.closePath();canvas.fillStyle=fill;canvas.fill();
  };
  if(id==='NICU') {
    canvas.save();canvas.translate(66,66);canvas.rotate(-.18);
    const metal=canvas.createLinearGradient(-23,0,23,0);
    metal.addColorStop(0,'#1b2329');metal.addColorStop(.32,'#66767a');metal.addColorStop(.68,'#303b45');metal.addColorStop(1,'#131923');
    canvas.beginPath();canvas.rect(-22,-30,44,75,9);canvas.fillStyle=metal;canvas.fill();
    polygon([[-18,-27],[-16,-45],[13,-45],[20,-35],[20,-27]],'#252c35');
    canvas.fillStyle='#f18755';canvas.fillRect(-13,-42,23,8);canvas.fillRect(-21,-10,42,27);
    polygon([[0,-6],[10,11],[-10,11]],'#3d2930');
    canvas.fillStyle='#fbd8a0';canvas.fillRect(-1,0,2,7);
    canvas.restore();return true;
  }
  if(id==='LUTON') {
    canvas.save();canvas.translate(66,62);canvas.rotate(-.17);
    const paper=canvas.createLinearGradient(0,-30,0,30);
    paper.addColorStop(0,'#fff1cf');paper.addColorStop(1,'#d5ac82');
    polygon([[-57,-30],[57,-30],[57,-8],[52,-4],[52,4],[57,8],[57,30],[-57,30],[-57,8],[-52,4],[-52,-4],[-57,-8]],paper);
    canvas.fillStyle='#72385d';canvas.fillRect(-53,-26,106,13);
    canvas.font='bold 8px sans-serif';canvas.fillStyle='#fff1cf';canvas.fillText('BILET DE AVION',-9,-19);
    canvas.font='900 10px sans-serif';canvas.fillStyle='#38243a';canvas.fillText('BACĂU → LUTON',-11,0,75);
    canvas.fillRect(-47,13,46,2);canvas.fillRect(-47,19,30,2);
    for(let line=0;line<8;line++) canvas.fillRect(36,-7+line*4,13,line%3===0?2:1);
    for(let dash=-11;dash<27;dash+=6) canvas.fillRect(29,dash,1,3);
    canvas.restore();return true;
  }
  if(id==='CRYSTAL') {
    for(const [left,top,scale] of [[19,34,.75],[73,39,.72],[40,14,1]]) {
      canvas.save();canvas.translate(left,top);canvas.scale(scale,scale);
      polygon([[0,51],[9,16],[30,0],[51,23],[46,63],[26,78]],'#c9e5fa');
      polygon([[9,16],[30,0],[29,29],[0,51]],'#ffffff');
      polygon([[29,29],[51,23],[46,63],[26,78]],'#657fbc');
      polygon([[0,51],[29,29],[26,78]],'#a4d1e4');canvas.restore();
    }
    return true;
  }
  if(id==='BOTTLE'||id==='DRUNK'||id==='CAT') {
    canvas.save();canvas.translate(id==='CAT'?66:69,id==='CAT'?60:67);canvas.rotate(id==='CAT'?-.48:.18);
    const metal=canvas.createLinearGradient(0,-27,0,26);
    if(id==='CAT') {
      metal.addColorStop(0,'#f1cc96');metal.addColorStop(.45,'#8e7966');metal.addColorStop(1,'#44342d');
      canvas.fillStyle='#918679';canvas.fillRect(-55,-9,110,18);
      polygon([[-42,-10],[-28,-25],[28,-25],[42,-10],[42,10],[28,25],[-28,25],[-42,10]],metal);
      canvas.fillStyle='#e3b17c';canvas.fillRect(-28,-20,56,2);canvas.fillRect(-28,16,56,2);
    } else {
      const glass=canvas.createLinearGradient(-23,0,23,0);
      glass.addColorStop(0,'#312315');glass.addColorStop(.32,'#be772d');glass.addColorStop(.62,'#864820');glass.addColorStop(1,'#352115');
      polygon([[-9,-43],[9,-43],[9,-21],[22,-9],[22,42],[-22,42],[-22,-9],[-9,-21]],glass);
      canvas.fillStyle='#ab392b';canvas.fillRect(-10,-46,20,10);
      canvas.fillStyle='#e6cc88';canvas.fillRect(-21,3,42,26);canvas.fillStyle='#523525';canvas.font='bold 8px serif';canvas.fillText('PUFOAICĂ',0,16,36);
    }
    canvas.restore();return true;
  }
  if(id==='TOMATO') {
    canvas.save();canvas.translate(66,68);
    const body=canvas.createRadialGradient(-8,-10,4,0,0,34);
    body.addColorStop(0,'#ff6b57');body.addColorStop(.65,'#c92a2a');body.addColorStop(1,'#6e1118');
    canvas.beginPath();canvas.ellipse(0,2,33,29,0,0,Math.PI*2);canvas.fillStyle=body;canvas.fill();
    canvas.strokeStyle='#3b090d';canvas.lineWidth=2.5;canvas.stroke();
    polygon([[-6,-24],[0,-36],[6,-24],[18,-27],[10,-18],[16,-10],[0,-16],[-16,-10],[-10,-18],[-18,-27]],'#5c9e31');
    canvas.fillStyle='rgba(255,255,255,0.28)';canvas.beginPath();canvas.ellipse(-11,-8,8,4,-.5,0,Math.PI*2);canvas.fill();
    canvas.restore();return true;
  }
  if(id==='UFO') {
    canvas.save();canvas.translate(66,64);
    const beam=canvas.createLinearGradient(0,4,0,42);
    beam.addColorStop(0,'rgba(133,242,147,0.45)');beam.addColorStop(1,'rgba(133,242,147,0)');
    polygon([[-16,4],[16,4],[32,42],[-32,42]],beam);
    const dome=canvas.createLinearGradient(0,-28,0,0);
    dome.addColorStop(0,'#d8fff0');dome.addColorStop(1,'#53c48d');
    canvas.beginPath();canvas.arc(0,-6,17,Math.PI,0);canvas.fillStyle=dome;canvas.fill();
    const saucer=canvas.createLinearGradient(-44,0,44,0);
    saucer.addColorStop(0,'#2b3a4a');saucer.addColorStop(.5,'#9fb8c9');saucer.addColorStop(1,'#2b3a4a');
    canvas.beginPath();canvas.ellipse(0,-2,44,11,0,0,Math.PI*2);canvas.fillStyle=saucer;canvas.fill();
    for(const lx of [-24,-8,8,24]) {
      canvas.fillStyle='#85f293';canvas.beginPath();canvas.arc(lx,-1,3,0,Math.PI*2);canvas.fill();
    }
    canvas.restore();return true;
  }
  if(id==='WITCH') {
    canvas.save();canvas.translate(66,66);canvas.rotate(-.08);
    polygon([[-36,12],[36,12],[26,20],[-26,20]],'#2d1e3e');
    polygon([[-20,12],[0,-38],[20,12]],'#492b6b');
    canvas.fillStyle='#9cd773';canvas.fillRect(-16,3,32,7);
    canvas.strokeStyle='#f5d365';canvas.lineWidth=2;canvas.strokeRect(-6,2,12,9);
    canvas.restore();return true;
  }
  return false;
}

function scenic(context,w,h) {
  const sky = context.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,'#060a18'); sky.addColorStop(.47,'#192c36'); sky.addColorStop(.68,'#121e26'); sky.addColorStop(1,'#07090d');
  context.fillStyle = sky; context.fillRect(0,0,w,h);
  const moon = context.createRadialGradient(1020,104,0,1020,104,67);
  moon.addColorStop(0,'#9ad5b755'); moon.addColorStop(1,'#9ad5b700');
  context.fillStyle = moon; context.fillRect(940,24,160,160);
  context.fillStyle = '#b1d0ad'; context.beginPath(); context.ellipse(1020,104,41,5,0,0,Math.PI*2); context.fill();
  context.fillStyle = '#0a121b'; context.beginPath(); context.moveTo(0,356);
  for (let step=0;step<=64;step++) context.lineTo(step*20,350+Math.sin(step*.49)*18+Math.sin(step*1.71)*10);
  context.lineTo(w,h); context.lineTo(0,h); context.fill();
  context.beginPath(); context.moveTo(623,340); context.lineTo(667,340); context.lineTo(1170,h); context.lineTo(130,h); context.closePath();
  const road = context.createLinearGradient(0,340,0,h); road.addColorStop(0,'#a585605c'); road.addColorStop(1,'#433939'); context.fillStyle=road; context.fill();
  for (const lamp of [147,1095]) {
    const glow=context.createRadialGradient(lamp,294,4,lamp,294,127);
    glow.addColorStop(0,'#ffb75677');glow.addColorStop(1,'#ffb75600');context.fillStyle=glow;context.fillRect(lamp-128,166,256,256);
    context.strokeStyle='#11171c';context.lineWidth=6;context.beginPath();context.moveTo(lamp-20,464);context.lineTo(lamp-20,299);context.quadraticCurveTo(lamp-20,284,lamp+9,291);context.stroke();
    context.fillStyle='#ffc47b';context.fillRect(lamp-7,292,19,4);
  }
  for (let stalk=0;stalk<76;stalk++) {
    const xpos=stalk<38 ? stalk*7 : w-(stalk-38)*7;
    const ypos=425+Math.sin(stalk*71)*35+stalk%6*15;
    context.strokeStyle=stalk%3===0?'#504a2b':'#1e2920';context.lineWidth=3;
    context.beginPath();context.moveTo(xpos,659);context.quadraticCurveTo(xpos+15,510,xpos-5,ypos);context.moveTo(xpos+7,555);context.quadraticCurveTo(xpos+24,489,xpos+37,478);context.moveTo(xpos+6,580);context.quadraticCurveTo(xpos-6,521,xpos-26,514);context.stroke();
  }
}

const bonusVocalFiles = [
  "dabada.mp3",
  "iha.mp3",
  "bueeeey.mp3"
];
let lastBonusVocalMode = null;

function playBonusVocalsOnce(modeId) {
  if (!modeId || modeId === 'base' || modeId === 'specii-radio') return;
  if (lastBonusVocalMode === modeId) return;
  lastBonusVocalMode = modeId;

  try {
    const snd = window.__game?.sound || (typeof game !== "undefined" ? game?.sound : null);
    snd?.bonusModeSfx?.(modeId);
    snd?.bonusJingle?.();
  } catch {}
  const chosen = bonusVocalFiles[Math.floor(Math.random() * bonusVocalFiles.length)];
  const src = new URL(encodeURI(chosen), window.location.href).href;
  const audio = new Audio(src);
  audio.preload = 'auto';
  audio.volume = 1;
  audio.play().catch((err) => console.warn('[bonus-vocal] play failed:', src, err));
}

const game = await startPlayer({
  title:'',orientation:'landscape',maxPitch:142,hud:false,names,
  backgroundMode:()=> (station ? 'speciiFM' : 'base'),
  theme:{background:0x080e17,bar:0x0a1119,panel:0x101e27,accent:0xbbd75a,accentDim:0x475848,button:0x23352c,spinFill:0x729839,spinIcon:0xf1ffd7,text:'#f4eed7',label:'#a6bca4'},
  framedFilter:()=>false,
  paytableFilter:symbol=>symbol.id!=='BLANK',
  art(tex,{art,kit}) {
    delete art.images?.TITLE; if (art.title) art.title = null;
    for(const [key,animation] of Object.entries(art.anims??{})) if(animation.of==='NICU') delete art.anims[key];
    tex.cellBg = texture((canvas,w,h)=>{
      const fill=canvas.createLinearGradient(0,0,w,h);fill.addColorStop(0,'#253740');fill.addColorStop(.35,'#13212d');fill.addColorStop(1,'#080f18');
      canvas.fillStyle=fill;canvas.fillRect(0,0,w,h);canvas.strokeStyle='#65755e88';canvas.strokeRect(1,1,w-2,h-2);
      canvas.strokeStyle='#060b10';canvas.strokeRect(5,5,w-10,h-10);
    },132,132);
    for(const id of ['NICU','POLICE','CRYSTAL','BOTTLE','DRUNK','CAT','E85','LUTON','TITLE']) delete art.images[id];
    for (const [id,color] of Object.entries(palette)) {
      if (art.images[id]) continue;
      tex[id]=texture((canvas,w,h)=>{
        const glow=canvas.createRadialGradient(w/2,h*.46,2,w/2,h*.46,w*.49);glow.addColorStop(0,`${color}55`);glow.addColorStop(1,`${color}00`);canvas.fillStyle=glow;canvas.fillRect(0,0,w,h);
        canvas.textAlign='center';canvas.textBaseline='middle';canvas.lineJoin='round';canvas.font=icons[id]?'bold 62px serif':'900 83px Georgia';
        if(id==='POLICE' && policeArt.naturalWidth) {const image=policeArt;const scale=Math.min(120/image.width,112/image.height);canvas.drawImage(image,(w-image.width*scale)/2,(h-image.height*scale)/2,image.width*scale,image.height*scale);return;}
        if(id==='E85') {
          const drawE85Fallback = (ctx2) => {
            ctx2.save();
            ctx2.strokeStyle='#060d16';
            ctx2.lineWidth=4;
            ctx2.fillStyle='#2a1222';
            ctx2.beginPath();
            ctx2.rect(24,18,84,74,14);
            ctx2.fill();
            ctx2.stroke();
            ctx2.fillStyle=color;
            ctx2.font='bold 48px serif';
            ctx2.textAlign='center';
            ctx2.textBaseline='middle';
            ctx2.fillText(icons[id]??'♟',w/2,h*.46);
            ctx2.restore();
          };
          if(e85Art.complete && e85Art.naturalWidth) {
            canvas.drawImage(e85Art,13,4,106,110);
          } else {
            drawE85Fallback(canvas);
            const onE85Done = () => {
              const g2=canvas.getContext('2d');
              g2.clearRect(0,0,w,h);
              const glow2=g2.createRadialGradient(w/2,h*.46,2,w/2,h*.46,w*.49);glow2.addColorStop(0,`${color}55`);glow2.addColorStop(1,`${color}00`);g2.fillStyle=glow2;g2.fillRect(0,0,w,h);
              if(e85Art.naturalWidth) {
                g2.drawImage(e85Art,13,4,106,110);
              } else {
                drawE85Fallback(g2);
              }
              if(label[id]){g2.font='bold 10px sans-serif';g2.fillStyle=color;g2.textAlign='center';g2.textBaseline='middle';g2.fillText(label[id],w/2,h*.86);}
              tex[id]?.baseTexture?.update?.(); tex[id]?.update?.();
            };
            e85Art.addEventListener('load', onE85Done, {once:true});
            e85Art.addEventListener('error', onE85Done, {once:true});
          }
        }
        else if(!drawObject(canvas,id)) { canvas.lineWidth=5;canvas.strokeStyle='#060d16';canvas.strokeText(icons[id]??id,w/2,h*.46);canvas.fillStyle=color;canvas.fillText(icons[id]??id,w/2,h*.46); }
        if(label[id]) {canvas.font='bold 10px sans-serif';canvas.fillStyle=color;canvas.fillText(label[id],w/2,h*.86);}
      },132,132);
    }
    const makePlaceholderTex = (code, title, accent, glyph) => texture((c, w, h) => {
      c.clearRect(0, 0, w, h);
      const grad = c.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#18131f');
      grad.addColorStop(1, '#0b0910');
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);

      c.strokeStyle = accent;
      c.lineWidth = 3;
      c.strokeRect(8, 8, w - 16, h - 16);

      c.fillStyle = `${accent}26`;
      c.fillRect(20, 22, w - 40, h - 54);

      c.fillStyle = accent;
      c.font = 'bold 34px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(glyph, w / 2, h * 0.43);

      c.fillStyle = '#ffffff';
      c.font = 'bold 13px sans-serif';
      c.fillText(code, w / 2, h * 0.70);

      c.fillStyle = accent;
      c.font = 'bold 9px sans-serif';
      c.fillText(title, w / 2, h * 0.86);
    }, 132, 132);

    tex.CAT = makePlaceholderTex('CAT', 'CATALIZATOR', '#db9459', '⚙');
    tex.E85 = makePlaceholderTex('E85', 'DAMELE E85', '#fc87b3', '✦');
    tex.CAT?.baseTexture?.update?.();
    tex.CAT?.update?.();
    tex.E85?.baseTexture?.update?.();
    tex.E85?.update?.();

    tex.RAF_WIN=art.images.RAF??tex.RAF;
    tex.CAT_LOSS=tex.CAT;
    tex.DETOUR=tex.E85;
    tex.SMEN=art.images.WITCH??tex.WITCH;
  },
  describe:`<h2>REGULILE SATULUI</h2><p>Cele 20 de linii fixe plătesc de la stânga la dreapta. Damele de pe E85 plătesc oriunde. Bora RAF este joker și se extinde pe rolele 2–4, fără a acoperi simbolurile speciale.</p><p><b>Rulaj pe blat:</b> împreună cu Bora ori Dacia aduce un bonus de 0,65× miza sau taie 25% din câștigul rotirii. Ocolul pe E85 dă bacșiș sau înjumătățește câștigul. În Ispita Borei, încasezi sau riști: 50% pentru 5× și 50% pentru nimic.</p><p><b>Întâlniri de gradul trei:</b> 3+ OZN-uri dau 10 rotiri fără simboluri mici. <b>Energie ciudată:</b> 3+ pietre declanșează 3 rerotiri, resetate la fiecare piatră nouă. <b>Noaptea Minții:</b> Bora + „Rulaj pe blat” + cristale dau 5 rotiri la 2×.</p><p><b>Șmen:</b> după un câștig cu Vrăjitoarea lângă Bora, Nicu se întâlnește cu un necunoscut la 02:30. Încasează sau acceptă: 50% șanse să dublezi câștigul, 50% să pierzi 25% din el. Șmenul are prioritate față de Ispita Borei. Uneori, după o pierdere, Bora posedată forțează un câștig cu cristale sau „roșii”. FM Specii favorizează OZN-urile și cristalele.</p>`,
  hooks:{
    winSound(total,sound) {
      const pitches=total>=10?[262,330,392,523,659,784]:total>=2?[330,440,554,660]:[520,690];
      pitches.forEach((pitch,index)=>sound.tone(pitch,total>=10?.28:.15,{type:index%2?'sine':'triangle',at:index*.085,v:.095}));
      if(total>=10) sound.noise(.28,{f:1400,to:350,v:.05});
/* hide-pixi-title-text */
(() => {
  const hideBookTitle = () => {
    try {
      const root = game?.app?.stage || window.__game?.app?.stage;
      if (!root) return;
      const walk = (n) => {
        if (!n) return;
        if (typeof n.text === 'string' && n.text.trim().toUpperCase() === 'BOOK OF RAF') {
          n.visible = false;
          n.alpha = 0;
        }
        (n.children || []).forEach(walk);
      };
      walk(root);
    } catch {}
  };
  hideBookTitle();
  setTimeout(hideBookTitle, 100);
  setTimeout(hideBookTitle, 500);
})();

/* hide-player-ro-titleText */
try {
  for (const ch of (game?.world?.children ?? [])) {
    if (typeof ch?.text === 'string' && ch.text.trim().toUpperCase() === 'BOOK OF RAF') {
      ch.visible = false;
    }
  }
} catch {}

/* hide-canvas-title-layer */
try {
  const layers = game?.layers ?? {};
  for (const [k, layer] of Object.entries(layers)) {
    if (/title|header|mast|logo|banner/i.test(k) && layer) {
      layer.visible = false;
    }
    if (layer?.children) {
      for (const ch of layer.children) {
        const name = String(ch?.name || ch?.texture?.textureCacheIds?.[0] || '');
        if (/TITLE/i.test(name)) ch.visible = false;
      }
    }
  }
} catch {}

/* remove-dup-title */
for (const el of document.querySelectorAll('#stage *')) {
  if (el.closest('.mast, .news, .radio, .mode, .mascot, #dashboard-alert, #specii-bora-bg') || el.tagName === 'CANVAS') continue;
  const src = el.getAttribute?.('src') || el.src || '';
  if (src.includes('/TITLE/') || src.includes('TITLE')) {
    el.remove();
  }
}

    },
    modeSound(mode) {
      const effect=effectForMode(mode);
      if(!effect) return false;
      return true;
    },
    skipBoard:mode=>/^(drive|collect|smen)/.test(mode),
    async beforeLand(pass,{grid,next,fresh,activeMode}) {
      if(activeMode && activeMode!=='base' && !fresh && (pass.resolve?.iteration ?? 0)>0 && grid?.reels?.[0]?.mode==='idle') {
        grid.start(2.4);
        await new Promise(r=>setTimeout(r,220));
        await grid.stop(next,140,pass.resolve?.stops);
        return { skipDefault: true };
      }
      return null;
    },
    afterLand(pass,{activeMode}) {
      stage.dataset.mode=activeMode;
      bonusFx.dataset.scene=effectForMode(activeMode)??'';
      if(isStreet(activeMode)) { dashboard.hidden=true; reaction.textContent='De gardă la miezul nopții'; }
      const symbols=pass.resolve?.board?.cells?.flat?.()??[];
      if(symbols.some(cell=>cell.symbol==='UFO')) {}
    },
    async event(event,{banner,sound,wait}) {
      if(event.type==='mode-enter') {
        playBonusVocalsOnce(event.modeId);
        stage.dataset.mode=event.modeId;
        const effect=effectForMode(event.modeId);
        bonusFx.dataset.scene=effect??'';
        if(effect) bonusBurst(effect,sound,38);
        counter.textContent=names[event.modeId]??'';
        if(event.modeId.startsWith('possession')) { stage.classList.add('shake'); sound.noise(.65,{f:140,v:.18}); reaction.textContent='Mâinile mele nu-s pe volan!'; stage.dataset.mood='panic'; setTimeout(()=>stage.classList.remove('shake'),700); }
        if(event.modeId==='close') {stage.dataset.mood='alien';}
        if(event.modeId==='blackout') reaction.textContent='Nicu a pierdut semnalul';
        if(isStreet(event.modeId)||/^(drive|collect|smen)/.test(event.modeId)) return true;
      }

const nicuNoWinLines = [
  "Nu mai vin niciodată aici.",
  "La Max Bet la Pitești era treabă...",
  "Îl sparg.",
  "Bă, nimic nu-mi dă azi.",
  "Aoleo.",
  "Bă, nimica, bă.",
  "Te fură pe față."
];

const nicuWinLines = [
  "Da, băăăă, daa.",
  "RAF.",
  "Fac poză să le trimit.",
  "Îmi iau X6.",
  "Așa, tată, așa!",
  "Bă, a început să scuipe.",
  "Lasă că știe el cine e Nicu.",
  "Ăsta da început de seară.",
  "Punem la loc ce-am pierdut azi?",
  "Bă, nu mai e glumă, s-a încălzit aparatul.",
  "Ia uite ce frumos pică pe linie.",
  "Așa-i când stai cuminte și aștepți."
];

let lastNicuLine = "";
function pickNicuLine(list) {
  if (!list.length) return "";
  if (list.length === 1) return list[0];
  const pool = list.filter((line) => line !== lastNicuLine);
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  lastNicuLine = chosen;
  return chosen;
}

      if(event.type==='spin-settle' && effectForMode(stage.dataset.mode)) bonusBurst(effectForMode(stage.dataset.mode),sound,Number(event.totalWin)>0?26:12);
      if(event.type==='win' && Number(event.payAmount ?? event.totalWin ?? 0)>0) reaction.textContent=pickNicuLine(nicuWinLines);
      if(event.type==='spin-settle') {
        const winAmount=Number(event.totalWin ?? 0);
        if(winAmount>0) reaction.textContent=pickNicuLine(nicuWinLines);
        else if(!isStreet(stage.dataset.mode) && !/^(drive|collect|smen)/.test(stage.dataset.mode ?? '')) reaction.textContent=pickNicuLine(nicuNoWinLines);
        if(event.modeId && event.modeId!=='base') {
          counter.textContent=`${names[event.modeId] ?? event.modeId} · pas finalizat (${Number(event.totalWin ?? 0).toFixed(2)}×)`;
          await wait(650);
        }
      }
      if(event.type==='prize-resolved' && ['detour-tip','blat-run'].includes(event.prizeId)) bonusBurst('road',sound,30);
      if(event.type==='symbol-mutate' && event.symbols?.some(symbol=>['DETOUR','BLAT_RUN'].includes(symbol))) bonusBurst('possession',sound,16);
      if(event.type==='symbol-mutate' && event.symbols?.includes('DETOUR')) reaction.textContent='Ocol pe E85 · câștig înjumătățit';
      if(event.type==='choice-requested') {
        auto=false;updateAuto();
        if(event.id.startsWith('smen-')) {
          const meetup=document.querySelector('#meetup');
          delete meetup.dataset.reveal;
          document.querySelector('#meetup-message').textContent='Un necunoscut îi promite lui Nicu bani rapizi. Încasezi câștigul sau accepți? Șanse egale: câștig dublu sau mită de 25% din câștig.';
          meetup.hidden=false;
        } else {
          dashboard.hidden=false;
          dashboard.querySelector('b').textContent='ISPITA BOREI';
          dashboard.querySelector('span').textContent='Bora albastră cu numărul RAF a încuiat portierele. Spiritul ei vrea să zboare la 03:00.';
          dashboard.querySelector('small').textContent='Încasează sau încearcă: 50% șanse la 5×, altfel nimic.';
          reaction.textContent='S-au încuiat portierele.';
        }
      }
      if(event.type==='symbol-mutate' && event.symbols?.includes('BLAT_RUN')) reaction.textContent='Rulaj pe blat · minus 25%';
      if(event.type==='choice-resolved') dashboard.hidden=true;
      if(event.type==='state-update' && event.key==='respins') counter.textContent=`Energie ciudată · ${event.newValue} rerotiri`;
      if(event.type==='state-update' && event.namespace==='spin-counter' && ['close','blackout'].includes(event.key)) counter.textContent=`${names[event.key]} · ${event.newValue} rămase`;
      if(event.type==='state-update' && event.key==='roadOutcome' && ['3','4'].includes(event.newValue)) {
        const meetup=document.querySelector('#meetup');
        const cop=event.newValue==='4';
        meetup.dataset.reveal=cop?'cop':'deal';
        bonusBurst(cop?'cop':'road',sound,28);
        document.querySelector('#meetup-message').textContent=cop?'Era polițist sub acoperire. Nicu scapă, dar mita îi ia 25% din câștig.':'Omul se ține de cuvânt. Nicu încasează dublu!';
        const button=document.createElement('button');
        button.type='button';button.textContent='Continuă la role';
        document.querySelector('#meetup-actions').replaceChildren(button);
        button.focus();
        await new Promise(resolve=>{button.onclick=resolve;});
        button.remove();meetup.hidden=true;
      }
      if(event.type==='state-update' && event.key==='roadOutcome' && ['1','2'].includes(event.newValue)) {
        const escaped=event.newValue==='1';
        bonusBurst(escaped?'road':'cop',sound,30);
        roadFx.hidden=false;roadFx.dataset.result=escaped?'escape':'crash';
        sound.tone(escaped?72:135,.55,{to:escaped?260:34,type:'sawtooth',v:.10});
        if (!escaped) sound.noise(.45,{f:220,to:70,v:.13,at:.4});
        await wait(720);roadFx.hidden=true;
        await banner([[escaped?'RAF A SCĂPAT':'ARESTUL JUDEȚEAN',52],[escaped?'BORA ȘI-A LUAT ZBORUL':'BORA A PIERDUT CÂȘTIGUL',24]],{hold:850});
      }
      if(event.type==='mode-exit' && (isStreet(event.modeId)||/^(drive|collect|smen)/.test(event.modeId))) return true;
      return false;
    },
    afterRound(result) {
      lastBonusVocalMode = null;
      bonusFx.dataset.scene='';
      stage.dataset.mode='base';counter.textContent='Tură de noapte · 20 de linii';
      stage.dataset.mood=result.totalWin>0?'win':'idle';
      reaction.textContent=result.totalWin>0?pickNicuLine(nicuWinLines):pickNicuLine(nicuNoWinLines);
      if(auto) setTimeout(()=>{if(auto && !window.__game.busy) spinAtStation();},750);
    },
  },
});

function syncSpeciiFmBackdrop(isSpecii) {
  const stageEl = document.querySelector("#stage");
  if (!stageEl) return;

  let layer = stageEl.querySelector("#specii-fm-bg");
  if (!isSpecii) {
    if (layer) layer.style.display = "none";
    return;
  }

  if (!layer) {
    layer = document.createElement("div");
    layer.id = "specii-fm-bg";
    layer.setAttribute("aria-hidden", "true");
    stageEl.insertBefore(layer, stageEl.firstChild);
  }

  Object.assign(layer.style, {
    position: "absolute",
    inset: "0",
    backgroundImage: `url("${speciiFmBgArt.src}")`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    pointerEvents: "none",
    zIndex: "1",
    opacity: "1",
    display: "block",
  });
}

function syncParazitiiFmBackdrop(isParazitii) {
  const stageEl = document.querySelector("#stage");
  if (!stageEl) return;

  let layer = stageEl.querySelector("#parazitii-fm-bg");
  if (!isParazitii) {
    if (layer) layer.style.display = "none";
    return;
  }

  if (!layer) {
    layer = document.createElement("canvas");
    layer.id = "parazitii-fm-bg";
    layer.width = 1280;
    layer.height = 720;
    layer.setAttribute("aria-hidden", "true");
    stageEl.insertBefore(layer, stageEl.firstChild);
  }

  Object.assign(layer.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    objectFit: "cover",
    pointerEvents: "none",
    zIndex: "1",
    opacity: "1",
    display: "block",
  });

  const ctx = layer.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, layer.width, layer.height);

  if (typeof scenic === "function") {
    try {
      scenic(ctx, layer.width, layer.height);
      return;
    } catch {}
  }

  const grad = ctx.createLinearGradient(0, 0, 0, layer.height);
  grad.addColorStop(0, "#090c14");
  grad.addColorStop(0.62, "#192033");
  grad.addColorStop(1, "#080b12");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, layer.width, layer.height);

  const radial = ctx.createRadialGradient(
    layer.width * 0.5,
    layer.height * 0.68,
    20,
    layer.width * 0.5,
    layer.height * 0.68,
    layer.width * 0.45
  );
  radial.addColorStop(0, "rgba(255, 90, 38, 0.25)");
  radial.addColorStop(1, "rgba(255, 90, 38, 0)");
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, layer.width, layer.height);

  ctx.fillStyle = "#06080d";
  ctx.fillRect(0, layer.height * 0.7, layer.width, layer.height * 0.3);

  const img = new Image();
  img.onload = () => {
    if (stageEl.dataset.station !== "0") return;
    ctx.clearRect(0, 0, layer.width, layer.height);
    ctx.drawImage(img, 0, 0, layer.width, layer.height);
  };
  img.src = "art/local/parazitii-fm-bg.svg";
}

function applyStationBackgrounds(isSpecii) {
  const stageEl = document.querySelector("#stage");
  if (!stageEl) return;

  const speciiActive = Boolean(isSpecii);
  const parazitiiActive = !speciiActive;

  const boraBg = stageEl.querySelector("#specii-bora-bg");
  if (boraBg) {
    boraBg.style.display = "none";
  }

  syncSpeciiFmBackdrop(speciiActive);
  syncParazitiiFmBackdrop(parazitiiActive);

  const canvasEl = stageEl.querySelector("canvas:not(#parazitii-fm-bg)");
  if (canvasEl) {
    canvasEl.style.position = "relative";
    canvasEl.style.zIndex = "2";
    canvasEl.style.background = "transparent";
  }
}

function setStation(next) {
  window.__stationMp3Controller?.applyTrack(next ? 1 : 0, true);
  station = next ? 1 : 0;
  beat = 0;
  playing = true;
  if (game?.sound) game.sound.on = true;
  const powerBtn = document.querySelector("#radio-power");
  if (powerBtn) powerBtn.setAttribute("aria-pressed", "true");
  const stageEl = document.querySelector("#stage");
  const freqEl = document.querySelector(".radio .frequency");
  if (stageEl) {
    stageEl.dataset.station = String(station);
    stageEl.dataset.mode = station ? "speciiFM" : "base";
    applyStationBackgrounds(station === 1);
  }
  if (typeof radio !== "undefined" && radio) {
    radio.textContent = station ? "FM Specii" : "FM Paraziții";
    radio.setAttribute("aria-pressed", String(Boolean(station)));
  }
  if (freqEl) freqEl.textContent = station ? "▂ ▇ ▄ ▆ ▇ ▃ ▅ ▇ ▄ ▂" : "▂ ▅ ▃ ▇ ▅ ▂ ▃ ▆ ▄ ▂";
  if (typeof triggerBeatNow === "function") triggerBeatNow();
  requestAnimationFrame(() => applyStationBackgrounds(station === 1));
}



if (!window.__stationBgSpinHooked) {
  window.__stationBgSpinHooked = true;
  document.addEventListener(
    "click",
    (e) => {
      const btn = e.target?.closest?.("button, [role='button'], .spin-btn, #spin");
      if (!btn || btn.id === "station" || btn.id === "radio-power") return;
      requestAnimationFrame(() => {
        if (typeof applyStationBackgrounds === "function" && typeof station !== "undefined") {
          applyStationBackgrounds(station === 1);
        }
      });
    },
    true
  );
}

setStation(station);
setTimeout(() => { if (station === 1) setStation(1); }, 120);
setStation(station);
radio?.addEventListener('click', () => setStation(station ? 0 : 1));
document.querySelector('#radio-power')?.addEventListener('click', (e) => {
  e.stopPropagation();
  playing = !playing;
  e.currentTarget.setAttribute('aria-pressed', String(playing));
  if (game?.sound) game.sound.on = playing;
  if (window.__stationMp3Controller) {
    window.__stationMp3Controller.setEnabled(playing, typeof station !== 'undefined' ? station : 0);
  }
});
autotoggle?.addEventListener('click', () => {
  auto = !auto;
  updateAuto();
  if (auto && !window.__game?.busy) spinAtStation();
});
function spinAtStation() { return game.spin(station?'specii-radio':undefined); }
function updateAuto() { autotoggle.setAttribute('aria-pressed',String(auto)); autotoggle.textContent=auto?'Oprește rotirea automată':'Rotire automată'; }
if(game) {
  const { x, y, w, h } = window.__game.grid.bounds;

  const outerX = 20;
  const outerY = 15;
  const borderInset = 8;

  const plate = new PIXI.Graphics();

  plate.lineStyle(2, 0x848653, 0.85);
  plate.beginFill(0x0b151e, 0.97);
  plate.drawRoundedRect(
    x - outerX,
    y - outerY,
    w + 2 * outerX,
    h + 2 * outerY,
    15
  );
  plate.endFill();

  plate.lineStyle(1, 0xb0cf6a, 0.42);
  plate.drawRoundedRect(
    x - outerX + borderInset,
    y - outerY + borderInset,
    w + 2 * (outerX - borderInset),
    h + 2 * (outerY - borderInset),
    10
  );

  game.layers.boardUnderlay.addChild(plate);
  let musicTimer = null;
  const stepMusic=()=>{
    clearTimeout(musicTimer);
    const sound=game.sound;
    if(playing && sound.on && !document.hidden) {
      const step=beat++%8;
      if(station===0) {
        if([0,3,4].includes(step)) sound.tone(92,.19,{to:43,v:.022});
        if(step===2||step===6) sound.noise(.12,{f:2400,v:.012});
        sound.noise(.035,{f:7200,v:.005});
        if(step%2===0) sound.tone([55,55,65.4,49][step/2],.27,{type:'triangle',v:.014});
      } else {
        if(step%2===0) sound.tone([48,50.4,47,57][step/2],.34,{type:'sawtooth',v:.006,to:44});
        sound.tone([311,233,185,0,277,0,208,155][step]||78,.25,{type:'triangle',v:.0075,to:65});
        if(step===0||step===5) sound.noise(.26,{f:540,to:95,v:.01});
      }
    }
    musicTimer = setTimeout(stepMusic,station?174:157);
  };
  window.triggerBeatNow = () => { clearTimeout(musicTimer); if (playing) stepMusic(); };
  stepMusic();
}

/* kill-dup-book-title-loop */
(() => {
  let checks = 0;
  const kill = () => {
    checks++;
    try {
      const root = window.__game?.app?.stage || game?.app?.stage;
      if (root) {
        const walk = (n) => {
          if (!n) return;
          const val = String(n.text ?? '').trim().toUpperCase();
          if (val === 'BOOK OF RAF') {
            n.visible = false;
            n.renderable = false;
            n.alpha = 0;
            n.y = -9999;
            if (n.parent && typeof n.parent.removeChild === 'function') {
              n.parent.removeChild(n);
            }
          }
          (n.children || []).forEach(walk);
        };
        walk(root);
      }
    } catch {}
    if (checks < 180) requestAnimationFrame(kill);
  };
  requestAnimationFrame(kill);
})();


/* === SPECII BACKDROP & BONUS EFFECTS === */
function runBonusBurst(kind = 'win', sound = null, count = 16) {
  const stageEl = document.querySelector('#stage') || document.body;
  let layer = stageEl.querySelector('.bonus-burst-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.className = 'bonus-burst-layer';
    stageEl.appendChild(layer);
  }

  const flash = document.createElement('div');
  flash.className = 'bonus-flash-overlay';
  layer.appendChild(flash);
  setTimeout(() => flash.remove(), 460);

  const tagsByKind = {
    possession: ['VOLAN!', 'ȘMEN!', 'FULL GAS!', 'RAF!'],
    close: ['OZN!', 'FARFURIE!', 'CONTACT!'],
    win: ['+RAF', 'BINE!', 'HIT!', 'BOOM!'],
  };
  const pool = tagsByKind[kind] || tagsByKind.win;
  const total = Math.max(6, Math.min(36, Number(count) || 14));

  for (let i = 0; i < total; i++) {
    const p = document.createElement('span');
    p.className = 'bonus-particle';
    p.textContent = pool[i % pool.length];
    const angle = (Math.PI * 2 * i) / total + (Math.random() - 0.5) * 0.35;
    const dist = 70 + Math.random() * 190;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist - 40;
    p.style.setProperty('--dur', `${580 + Math.round(Math.random() * 340)}ms`);
    p.style.fontSize = `${14 + Math.round(Math.random() * 12)}px`;
    p.style.marginLeft = `${Math.round(tx)}px`;
    p.style.marginTop = `${Math.round(ty)}px`;
    layer.appendChild(p);
    setTimeout(() => p.remove(), 980);
  }

  try {
    if (sound && typeof sound.noise === 'function') {
      sound.noise(kind === 'possession' ? 0.35 : 0.16, { f: kind === 'close' ? 620 : 260, v: 0.14 });
    }
  } catch {}
}


/* === SPECII BACKDROP === */
if (typeof game !== 'undefined' && game && game.backdrop) {
  if (game.backdrop.sortableChildren !== undefined) game.backdrop.sortableChildren = true;
  const speciiBackdrop = new PIXI.Sprite(
    PIXI.Texture.from(new URL('art/local/specii-bora.svg', import.meta.url).href)
  );
  speciiBackdrop.width = 1280;
  speciiBackdrop.height = 720;
  speciiBackdrop.zIndex = 1001;
  game.backdrop.addChild(speciiBackdrop);

  const syncSpeciiBackdrop = () => {
    const activeStation = typeof station !== 'undefined' ? station : Number(document.querySelector('#stage')?.dataset?.station || 0);
    speciiBackdrop.visible = activeStation === 1;
  };
  syncSpeciiBackdrop();
  document.addEventListener('click', (ev) => {
    if (ev.target && ev.target.closest && ev.target.closest('.radio')) {
      setTimeout(syncSpeciiBackdrop, 0);
    }
  });
}


if (!window.__initialParazitiiSynced) {
  window.__initialParazitiiSynced = true;
  const syncInitialStation = () => {
    const stageEl = document.querySelector("#stage");
    const freqEl = document.querySelector(".radio .frequency");
    const isSpecii = typeof station !== "undefined" && station === 1;
    if (stageEl) {
      stageEl.dataset.station = String(isSpecii ? 1 : 0);
      stageEl.dataset.mode = isSpecii ? "speciiFM" : "base";
    }
    if (typeof radio !== "undefined" && radio) {
      radio.textContent = isSpecii ? "FM Specii" : "FM Paraziții";
      radio.setAttribute("aria-pressed", String(Boolean(isSpecii)));
    }
    if (freqEl) {
      freqEl.textContent = isSpecii ? "▂ ▇ ▄ ▆ ▇ ▃ ▅ ▇ ▄ ▂" : "▂ ▅ ▃ ▇ ▅ ▂ ▃ ▆ ▄ ▂";
    }
    if (typeof applyStationBackgrounds === "function") {
      applyStationBackgrounds(isSpecii);
    }
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncInitialStation, { once: true });
  } else {
    requestAnimationFrame(syncInitialStation);
  }
}


if (!window.__stationMp3Controller) {
  window.__stationMp3Controller = (() => {
    const TRACKS = {
      0: "art/Parazitii1.mp3",
      1: "art/Specii1.mp3",
    };

    const STATION_MUSIC_VOLUME = 0.7;
    const player = new Audio();
    player.loop = true;
    player.preload = "auto";
    player.volume = STATION_MUSIC_VOLUME;
    let currentSrc = "";
    let wantsPlay = false;
    let userMuted = false;

    function applyTrack(stationIdx, forceRestart = false) {
      const idx = stationIdx === 1 ? 1 : 0;
      const nextSrc = TRACKS[idx];
      if (!nextSrc) return;

      const changed = currentSrc !== nextSrc;
      if (changed || forceRestart) {
        currentSrc = nextSrc;
        player.src = nextSrc;
        player.currentTime = 0;
      }

      if (wantsPlay && !userMuted) {
        player.muted = false;
        const prom = player.play();
        if (prom && typeof prom.catch === "function") {
          prom.catch(() => {});
        }
      }
    }

    function setEnabled(enabled, stationIdx) {
      userMuted = !enabled;
      if (!enabled) {
        wantsPlay = false;
        player.muted = true;
        player.pause();
        return;
      }
      wantsPlay = true;
      player.muted = false;
      const idx =
        typeof stationIdx === "number"
          ? (stationIdx === 1 ? 1 : 0)
          : (typeof station !== "undefined" && station === 1 ? 1 : 0);
      applyTrack(idx, false);
    }

    function unlockAndPlay(stationIdx) {
      if (userMuted) return;
      wantsPlay = true;
      const idx =
        typeof stationIdx === "number"
          ? (stationIdx === 1 ? 1 : 0)
          : (typeof station !== "undefined" && station === 1 ? 1 : 0);
      applyTrack(idx, false);
    }

    document.addEventListener(
      "pointerdown",
      (ev) => {
        if (ev.target?.closest?.("#radio-power")) return;
        if (userMuted) return;
        if (!wantsPlay) {
          unlockAndPlay(typeof station !== "undefined" ? station : 0);
        } else if (player.paused && currentSrc) {
          player.play().catch(() => {});
        }
      },
      { passive: true }
    );

    return { applyTrack, unlockAndPlay, setEnabled, player };
  })();
}


if (window.__stationMp3Controller && typeof station !== "undefined") {
  window.__stationMp3Controller.applyTrack(station, false);
}

if (typeof e85Art !== "undefined" && e85Art && typeof tex !== "undefined" && tex.E85) {
  const refreshE85 = () => {
    try {
      tex.E85.baseTexture?.update?.();
      tex.E85.update?.();
      if (tex.DETOUR && tex.DETOUR !== tex.E85) {
        tex.DETOUR.baseTexture?.update?.();
        tex.DETOUR.update?.();
      }
    } catch (_) {}
  };
  if (e85Art.complete && e85Art.naturalWidth > 0) {
    refreshE85();
  } else {
    e85Art.addEventListener("load", refreshE85, { once: true });
  }
}


window.addEventListener('pointerdown', () => {
  try {
    if (game?.sound) {
      game.sound.on = true;
      game.sound.ensure?.();
    }
  } catch {}
}, { passive: true });

(() => {
  if (window.__spinPressSoundHooked) return;
  window.__spinPressSoundHooked = true;
  const isSpinButton = (el) => {
    if (!el || !el.closest) return false;
    const hit = el.closest("button, [role='button'], .spin-btn, #spin, [data-spin]");
    if (!hit) return false;
    if (hit.id === "spin" || hit.classList?.contains("spin-btn") || hit.hasAttribute("data-spin")) return true;
    const txt = (hit.textContent || "").trim().toLowerCase();
    const aria = (hit.getAttribute("aria-label") || "").trim().toLowerCase();
    return txt === "spin" || aria.includes("spin");
  };
  document.addEventListener("pointerdown", (e) => {
    if (!isSpinButton(e.target)) return;
    try {
      const snd = window.__game?.sound || (typeof game !== "undefined" ? game?.sound : null);
      snd?.pressSpin?.();
    } catch {}
  }, { capture: true });
})();

(() => {
  if (window.__mysteryBonusMeetupBedHooked) return;
  window.__mysteryBonusMeetupBedHooked = true;
  let inBonusBed = false;
  let inMeetupBed = false;

  const getSound = () => window.__game?.sound || (typeof game !== "undefined" ? game?.sound : null);
  const syncBed = () => {
    const snd = getSound();
    if (!snd) return;
    if (inMeetupBed) {
      snd.stopMysteryBed?.();
      return;
    }
    if (inBonusBed) {
      snd.startMysteryBed?.();
    } else {
      snd.stopMysteryBed?.();
    }
  };

  // Observam deschiderea / inchiderea #meetup (Intalnirea de la 02:30)
  const watchMeetup = () => {
    const meetup = document.querySelector("#meetup");
    if (!meetup) return;
    const checkMeetup = () => {
      const visible = !meetup.hidden && getComputedStyle(meetup).display !== "none";
      if (visible !== inMeetupBed) {
        inMeetupBed = visible;
        syncBed();
      }
    };
    new MutationObserver(checkMeetup).observe(meetup, { attributes: true, attributeFilter: ["hidden", "style", "class"] });
    checkMeetup();
  };
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", watchMeetup, { once: true });
  } else {
    watchMeetup();
  }

  // Ascultam intrarea / iesirea din modurile bonus pe stage
  const stageEl = document.querySelector("#stage");
  if (stageEl) {
    const checkStageMode = () => {
      const m = stageEl.dataset.mode || "base";
      const bonusActive = m !== "base" && m !== "speciiFM" && m !== "specii-radio";
      if (bonusActive !== inBonusBed) {
        inBonusBed = bonusActive;
        syncBed();
      }
    };
    new MutationObserver(checkStageMode).observe(stageEl, { attributes: true, attributeFilter: ["data-mode"] });
    checkStageMode();
  }
})();

(() => {
  if (window.__bonusLoudWinHooked) return;
  window.__bonusLoudWinHooked = true;
  const isBonusMode = (m) => Boolean(m && m !== "base" && m !== "speciiFM" && m !== "specii-radio");
  const getSound = () => window.__game?.sound || (typeof game !== "undefined" ? game?.sound : null);

  window.addEventListener("message", (ev) => {
    const data = ev?.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "spin-settle" && Number(data.totalWin) > 0) {
      const m = document.querySelector("#stage")?.dataset?.mode || "";
      if (isBonusMode(m)) {
        const snd = getSound();
        snd?.bonusWin?.(Number(data.totalWin) >= 100);
      }
    }
  });
})();

(() => {
  if (window.__bonusTextAndMeetupMusicHooked) return;
  window.__bonusTextAndMeetupMusicHooked = true;

  const isBonusMode = (m) => Boolean(m && m !== "base" && m !== "speciiFM" && m !== "specii-radio");
  const getSound = () => window.__game?.sound || (typeof game !== "undefined" ? game?.sound : null);

  let meetupMusicTimer = null;
  let meetupMusicStep = 0;
  let inMeetupMusic = false;
  let wasStationPlayingBeforeMeetup = false;

  const stopMeetupMusic = () => {
    inMeetupMusic = false;
    if (meetupMusicTimer) {
      clearTimeout(meetupMusicTimer);
      meetupMusicTimer = null;
    }
    const mp3 = window.__stationMp3Controller;
    if (mp3 && wasStationPlayingBeforeMeetup) {
      try {
        if (mp3.player) {
          mp3.player.volume = typeof STATION_MUSIC_VOLUME !== "undefined" ? STATION_MUSIC_VOLUME : 0.7;
          mp3.player.play().catch(() => {});
        }
      } catch {}
    }
    wasStationPlayingBeforeMeetup = false;
    const m = document.querySelector("#stage")?.dataset?.mode || "base";
    if (m && m !== "base" && m !== "speciiFM" && m !== "specii-radio") {
      try { getSound()?.startMysteryBed?.(); } catch {}
    }
  };

  const stepMeetupMusic = () => {
    if (!inMeetupMusic) return;
    const snd = getSound();
    if (snd && snd.on && !document.hidden) {
      const bassNotes = [55, 55, 65.41, 61.74, 49, 49, 58.27, 55];
      const leadNotes = [220, 261.63, 329.63, 392.0, 329.63, 293.66, 261.63, 329.63];
      const i = meetupMusicStep++ % 8;
      snd.tone(bassNotes[i], 0.36, { type: "sawtooth", v: 0.16, to: bassNotes[i] * 0.96 });
      snd.tone(leadNotes[i], 0.24, { type: "triangle", v: 0.14, to: leadNotes[i] * 1.01, at: 0.06 });
      if (i === 2 || i === 6) {
        snd.tone(leadNotes[i] * 1.5, 0.2, { type: "sine", v: 0.1, at: 0.12 });
      }
    }
    meetupMusicTimer = setTimeout(stepMeetupMusic, 290);
  };

  const startMeetupMusic = () => {
    if (inMeetupMusic) return;
    inMeetupMusic = true;
    meetupMusicStep = 0;
    try { getSound()?.stopMysteryBed?.(); } catch {}
    const mp3 = window.__stationMp3Controller;
    if (mp3?.player && !mp3.player.paused) {
      wasStationPlayingBeforeMeetup = true;
      try { mp3.player.pause(); } catch {}
    } else {
      wasStationPlayingBeforeMeetup = false;
    }
    stepMeetupMusic();
  };

  // Observam deschiderea / inchiderea #meetup si schimbarile de text din #meetup-message
  const bindMeetupObservers = () => {
    const meetup = document.querySelector("#meetup");
    const msgEl = document.querySelector("#meetup-message");
    if (meetup) {
      const checkMeetup = () => {
        const visible = !meetup.hidden && getComputedStyle(meetup).display !== "none";
        if (visible) {
          startMeetupMusic();
          getSound()?.bonusTextSfx?.();
        } else {
          stopMeetupMusic();
        }
      };
      new MutationObserver(checkMeetup).observe(meetup, {
        attributes: true,
        attributeFilter: ["hidden", "style", "class"]
      });
      checkMeetup();
    }
    if (msgEl) {
      let lastMsg = msgEl.textContent || "";
      const onMsgChange = () => {
        const cur = msgEl.textContent || "";
        if (cur && cur !== lastMsg) {
          lastMsg = cur;
          if (meetup && !meetup.hidden) {
            getSound()?.bonusTextSfx?.();
          }
        }
      };
      new MutationObserver(onMsgChange).observe(msgEl, {
        childList: true,
        characterData: true,
        subtree: true
      });
    }
  };

  // Observam bannerele / textele aparute pe ecran in modurile bonus
  const bindBonusTextObserver = () => {
    let lastBannerText = "";
    const checkMutations = (mutations) => {
      const m = document.querySelector("#stage")?.dataset?.mode || "";
      if (!isBonusMode(m)) return;
      for (const mut of mutations) {
        for (const node of mut.addedNodes) {
          if (!(node instanceof HTMLElement)) continue;
          const txt = (node.textContent || "").trim();
          if (!txt || txt.length > 140) continue;
          const looksLikeBanner =
            node.matches('[class*="banner"], [id*="banner"], [class*="toast"], [class*="callout"], [class*="overlay"]') ||
            Boolean(node.querySelector?.('[class*="banner"], [id*="banner"]')) ||
            (node.parentElement === document.body && node.offsetHeight > 24);
          if (looksLikeBanner && txt !== lastBannerText) {
            lastBannerText = txt;
            getSound()?.bonusTextSfx?.();
            return;
          }
        }
      }
    };
    new MutationObserver(checkMutations).observe(document.body, {
      childList: true,
      subtree: true
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      bindMeetupObservers();
      bindBonusTextObserver();
    }, { once: true });
  } else {
    bindMeetupObservers();
    bindBonusTextObserver();
  }
})();
