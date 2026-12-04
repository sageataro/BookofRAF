import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mulberry32, buildStrip, thresholdRule, stopWeights, PAYLINES } from '../../lib/strips.mjs';
import { writeDefinition } from '../../lib/load.mjs';

export const name = 'Book of RAF';
const lows = ['A','K','Q','J','BOTTLE'];
const pays = {
  CRYSTAL: ['0.9','3','12'], NICU: ['0.7','2.5','9'], CAT: ['0.55','1.8','7'],
  WITCH: ['0.42','1.4','5'], LUTON: ['0.35','1.2','4'], TOMATO: ['0.28','0.9','3'], POLICE: ['0.25','0.8','2.5'],
  A: ['0.20','0.62','2'], K: ['0.18','0.55','1.8'], Q: ['0.16','0.50','1.6'], J: ['0.14','0.45','1.4'], BOTTLE: ['0.12','0.4','1.2'],
};
const node = (use, params = {}) => ({use, params});
const tagged = (tag, count = 1) => node('grid-count',{tag,count});
const every = (...conditions) => node('composite',{op:'all',conditions});
const enter = (modeId, spins) => node('enter-mode',{modeId,spins});
const ids = (...ids) => ({type:'symbols',ids});
const all = (...selectors) => ({type:'all',selectors});
const adjacent = selector => ({type:'adjacent',selector});
const inject = (symbol, _targets, options = {}) => node('inject-symbols',{symbols:[symbol],_targets,count:15,...options});
const trigger = (id,when,then,at) => ({id,when,then,...(at ? {at} : {})});
const exit = trigger('return-to-village',node('spins-exhausted'),node('exit-mode'),'spin-settle');
const values = node('assign-values',{symbol:'ROCK',values:['0.2','0.4','0.85','1.65','4.4'],weights:[45,30,17,7,1]});
const wild = (id, multiplier) => ({id,tags:['wild',...(id === 'RAF' ? ['bora','traffic'] : [])],multiplier,substitution:{substitutions:{}},winRules:[]});

const pick = (...actions) => node('weighted-action',{choices:actions.map(action => ({weight:1,action}))});
const actions = (...actions) => node('composite',{actions});
const set = (accId,value) => node('set-accumulator',{accId,value});
const bank = 'dashboardBank';
const multiplied = value => actions(set('driveFactor',value),node('settle-deferred-win',{bankId:bank,multiplierAccId:'driveFactor'}));

export function buildDef() {
  const rand = mulberry32(2602);
  const symbols = [
    ...Object.entries(pays).map(([id,[three,four,five]]) => ({id,tags:[id.toLowerCase(),...(id==='POLICE'?['traffic']:[])],winRules:[thresholdRule({3:three,4:four,5:five},0.56)]})),
    wild('RAF','1'),{...wild('RAF_WIN','1'),tags:['wild','bora','raf-win','traffic']},{id:'SMEN',tags:['smen']},{id:'UFO',tags:['ufo','scatter']},{id:'ROCK',tags:['rock']},{id:'BLANK',tags:['blank']},
    {id:'CAT_LOSS',tags:['cat','cat-loss']},
    {id:'DETOUR',tags:['e85','detour']},
    {id:'E85',tags:['e85','scatter'],winRules:[{anywhere:true,threshold:{3:{pay:'0.4'},4:{pay:'1.5'},5:{pay:'5'}}}]},
  ];
  const counts = { NICU:[4,4,9,4,4], CRYSTAL:3, CAT:4, WITCH:4, LUTON:5, TOMATO:6, POLICE:5, A:8,K:9,Q:9,J:10,BOTTLE:10,RAF:[1,1,1,1,1],UFO:2,ROCK:2,E85:3 };
  const reels = (id, inventory) => ({id,strips:[0,1,2,3,4].map(reel => buildStrip({counts:inventory,reel,rand,spacing:{UFO:2,ROCK:2,RAF:2,E85:2}}))});
  const boardConfig = {width:5,height:3};
  const evaluator = node('lines',{paylines:PAYLINES['5x3']});

  const combos = [
    node('expand-symbol',{symbol:'RAF',_targets:all({type:'columns',columns:[1,2,3]},{type:'not',selector:ids('UFO','ROCK','E85','WITCH','POLICE','CAT')})}),
    values,
  ];
  const absent = tag => node('grid-count',{tag,count:0,maxCount:0});
  const marked = ['detour','cat-loss'];
  const dashboardModes = [];
  const streetTriggers = fm => {
    const triggers = [
      trigger('close-encounters',tagged('ufo',3),enter('close',10)),
      trigger('weird-energy',tagged('rock',3),enter('hold',1)),
      trigger('noaptea-mintii',every(tagged('bora'),tagged('cat'),tagged('crystal')),enter('blackout',5)),
      trigger('detour-tip',every(tagged('bora'),tagged('e85'),absent('detour')),node('award-prize',{prizeId:'detour-tip',amount:'0.5'}),'spin-settle'),
      trigger('catalyst-cash',every(tagged('cat'),tagged('traffic'),absent('cat-loss')),node('award-prize',{prizeId:'catalyst-cash',amount:'0.65'}),'spin-settle'),
      trigger('possession',every(node('no-win'),node('random',{probability:0.012})),pick(enter('possession',1),enter('possessionCrystal',1))),
    ];
    for (const [index,factor] of [1,0.5,0.75,0.375].entries()) {
      const flags=marked.map((tag,bit)=>(index & (1<<bit)) ? tagged(tag) : absent(tag));
      const suffix=`${fm}${index}`;
      const collect=`collect${suffix}`,driveMode=`drive${suffix}`;
      dashboardModes.push([collect,multiplied(String(factor))], [driveMode,drive(String(factor*5))]);
      const choice=(id,options)=>node('choose',{id:`${id}-${suffix}`,options:options.map(([id,label,mode])=>({id,label,actions:[enter(mode,1)]}))});
      const deal=`smenDeal${suffix}`;
      dashboardModes.push([deal,pick(
        actions(multiplied(String(factor*2)),set('roadOutcome','3')),
        actions(multiplied(String(factor*0.75)),set('roadOutcome','4')),
      )]);
      triggers.push(
        trigger(`smen-${suffix}`,every(...flags,tagged('smen'),node('accumulator-threshold',{accId:bank,value:'0.001'})),choice('smen',[
          ['collect','Încasează',collect],['deal','Acceptă afacerea',deal],
        ]),'spin-settle'),
        trigger(`gamble-${suffix}`,every(...flags,absent('smen'),tagged('raf-win')),choice('devils-temptation',[
          ['resist','Încasează',collect],['drive','Lasă Bora la volan',driveMode],
        ]),'spin-settle'),
        trigger(`settle-${suffix}`,every(...flags,absent('raf-win'),node('composite',{op:'any',conditions:[absent('smen'),node('no-win')]})),multiplied(String(factor)),'spin-settle'),
      );
    }
    return triggers;
  };
  const paidPlugins = [...combos,inject('RAF_WIN',all(ids('RAF'),{type:'winning-cells'}),{at:'post-eval'}),inject('DETOUR',ids('E85'),{at:'post-eval',requireTag:'bora',probability:0.5}),inject('CAT_LOSS',ids('CAT'),{at:'post-eval',requireTag:'traffic',probability:0.5}),inject('SMEN',all(ids('WITCH'),adjacent(ids('RAF','RAF_WIN'))),{at:'post-eval'})];
  const winSettlement = {type:'deferred',bankId:bank};
  const highOnly = Object.fromEntries(Object.entries(counts).filter(([id]) => !lows.includes(id)));
  const dashboard = (id, settlement) => ({id,boardConfig,evaluator:node('composite'),reelSet:reels(id,{RAF:3,BLANK:20}),plugins:[node('reset-accumulator',{accId:'roadOutcome',at:'spin-start'})],stateTriggers:[trigger('dashboard-payout',every(),settlement),exit]});
  const drive = factor => pick(actions(multiplied(factor),set('roadOutcome','1')),actions(set(bank,'0'),set('roadOutcome','2')));
  const baseReels = reels('base',counts);
  const speciiReels = {...baseReels,id:'speciiFM',weights:baseReels.strips.map(strip => {
    const cosmic = stopWeights(strip,{symbols:['CRYSTAL','UFO'],weight:1.07,rows:3});
    const street = stopWeights(strip,{symbols:['POLICE'],weight:0.94,rows:3});
    return cosmic.map((weight,index) => weight * street[index]);
  })};
  const baseTriggers=streetTriggers('P'), speciiTriggers=streetTriggers('S');
  return {id:'game',name,symbols,featureBuys:[{id:'specii-radio',cost:'1',action:enter('speciiFM',1)}],modes:[
    {id:'base',boardConfig,evaluator,reelSet:baseReels,accumulators:[{id:bank,scope:'mode'},{id:'driveFactor',scope:'session'},{id:'roadOutcome',scope:'session'}],winSettlement,plugins:paidPlugins,stateTriggers:baseTriggers},
    {id:'speciiFM',boardConfig,evaluator,reelSet:speciiReels,winSettlement,plugins:paidPlugins,stateTriggers:[...speciiTriggers,exit]},
    ...dashboardModes.map(([id,settlement])=>dashboard(id,settlement)),
    {id:'close',boardConfig,evaluator,reelSet:reels('close',highOnly),plugins:combos,stateTriggers:[exit]},
    {id:'blackout',boardConfig,evaluator,payMultiplier:'2',reelSet:reels('blackout',counts),plugins:combos,stateTriggers:[exit]},
    {id:'possession',boardConfig,evaluator,reelSet:reels('possession',counts),plugins:[node('inject-symbols',{symbols:['TOMATO'],positions:[[0,1],[1,1],[2,1]]})],stateTriggers:[exit]},
    {id:'possessionCrystal',boardConfig,evaluator,reelSet:reels('possessionCrystal',counts),plugins:[node('inject-symbols',{symbols:['CRYSTAL'],positions:[[0,1],[1,1],[2,1]]})],stateTriggers:[exit]},
    {id:'hold',boardConfig,evaluator:node('composite'),reelSet:reels('hold',{BLANK:24,ROCK:2}),plugins:[node('lock-cells',{at:'mode-enter',symbols:['ROCK']}),{...values,params:{...values.params,onlyUnassigned:true}},node('hold-and-win',{coinSymbol:'ROCK',respins:3})],stateTriggers:[exit]},
  ]};
}
if (process.argv[1] === fileURLToPath(import.meta.url)) writeDefinition(dirname(fileURLToPath(import.meta.url)),buildDef());
