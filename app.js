(()=>{
'use strict';

const KEY='vitoria-radar-v1';

const WHEEL=[
0,32,15,19,4,21,2,25,17,34,
6,27,13,36,11,30,8,23,10,5,
24,16,33,1,20,14,31,9,22,18,
29,7,28,12,35,3,26
];

const NUMBERS=Array.from({length:37},(_,i)=>i);
const TERMINALS=Array.from({length:10},(_,i)=>i);
const DISTANCES=[1,2,3,4,5,6,7,8];
const WINDOWS=[6,8,10,14,20,30,40,50,70,100,150,200];

const RED=new Set([
1,3,5,7,9,12,14,16,18,19,
21,23,25,27,30,32,34,36
]);

const LEFT='#ffc45e';
const RIGHT='#60bdf0';

const META=90;
const MIN_TESTS=20;

const SAMPLE=[
35,5,17,25,32,19,33,34,
33,27,14,17,23,8,29,28,
15,31,34,32,16,1,24,30
];

const valid=n=>
Number.isInteger(n)&&n>=0&&n<=36;

const unique=a=>[...new Set(a)];

const percent=(g,t)=>t?100*g/t:0;

const mod10=n=>((n%10)+10)%10;

const opposite=d=>
d==='clockwise'
?'counterclockwise'
:'clockwise';

const directionName=d=>
d==='clockwise'
?'Horário'
:'Anti-horário';

const color=n=>
n===0?'zero':RED.has(n)?'red':'black';

const ball=n=>
`<span class="ball ${color(n)}">${n}</span>`;

/* =====================================
 IMPORTAÇÃO
===================================== */

function parse(text,newest){

const tokens=text.trim()
.split(/[\s,;|]+/)
.filter(Boolean);

if(!tokens.length||
tokens.some(t=>
!/^\d{1,2}$/.test(t)||
!valid(Number(t))
)){
throw Error('Insira números de 0 a 36.');
}

const numbers=tokens.map(Number);

return newest?numbers.reverse():numbers;

}

/* =====================================
 VIZINHOS FÍSICOS
===================================== */

function wheelNumber(n,step){

const index=WHEEL.indexOf(n);

return WHEEL[
((index+step)%37+37)%37
];

}

function terminalNumbers(t){

return NUMBERS.filter(n=>n%10===t);

}

function physicalStep(direction,inverted=false){

const step=direction==='clockwise'?1:-1;

return inverted?-step:step;

}

function physicalNeighbor(
number,
direction,
inverted=false,
distance=1
){

return wheelNumber(
number,
physicalStep(direction,inverted)*distance
);

}

/* =====================================
 CORREÇÃO V13

 O LADO DO SORTEADO É FIXO.
 O SENTIDO ALTERA SOMENTE O VIZINHO.
===================================== */

function fixedSide(index,firstSide='left'){

return index%2===0
?firstSide
:firstSide==='left'?'right':'left';

}

function sideDirection(side,leftDirection){

return side==='left'
?leftDirection
:opposite(leftDirection);

}

function terminalData(
history,
firstSide,
leftDirection
){

return history.map((number,index)=>{

const side=fixedSide(index,firstSide);

const direction=sideDirection(
side,leftDirection
);

const neighbor=physicalNeighbor(
number,
direction,
false,
1
);

return {

index,
number,
neighbor,
terminal:neighbor%10,
direction,
physicalDirection:direction,
side,
stroke:side==='left'?LEFT:RIGHT

};

});

}

/* =====================================
 MOTOR DOS OITO SALTOS — OCULTO
===================================== */

function buildJump(n,distance,leftDirection){

const left=physicalNeighbor(
n,leftDirection,false,distance
);

const right=physicalNeighbor(
n,opposite(leftDirection),false,distance
);

const leftTerminal=left%10;
const rightTerminal=right%10;

const terminals=unique([
leftTerminal,rightTerminal
]);

const coverage=NUMBERS.filter(
n=>terminals.includes(n%10)
);

return {

base:n,
distance,
left,
right,
leftTerminal,
rightTerminal,
terminals,
coverage,
count:coverage.length

};

}

function analyzeJumps(
history,
windowSize,
leftDirection
){

const h=history.slice(-windowSize);

return DISTANCES.map(distance=>{

let greens=0;
let losses=0;
let leftGreens=0;
let rightGreens=0;
let totalCoverage=0;

const timeline=[];

for(let i=0;i<h.length-1;i++){

const p=buildJump(
h[i],distance,leftDirection
);

const result=h[i+1];
const terminal=result%10;

const leftHit=terminal===p.leftTerminal;
const rightHit=terminal===p.rightTerminal;

const hit=leftHit||rightHit;

if(hit)greens++;
else losses++;

if(leftHit)leftGreens++;
if(rightHit)rightGreens++;

totalCoverage+=p.count;

timeline.push({

...p,
index:i+1,
result,
terminal,
leftHit,
rightHit,
hit,
status:hit?'GREEN':'LOSS'

});

}

const total=greens+losses;

const accuracy=percent(greens,total);

const averageCoverage=
total?totalCoverage/total:0;

const expectedAccuracy=
averageCoverage/37*100;

return {

distance,
greens,
losses,
leftGreens,
rightGreens,
leftAccuracy:percent(leftGreens,total),
rightAccuracy:percent(rightGreens,total),
total,
accuracy,
averageCoverage,
expectedAccuracy,
difference:accuracy-expectedAccuracy,
timeline,

pending:h.length
?buildJump(
h[h.length-1],
distance,
leftDirection
)
:null

};

});

}

function rankJumps(analysis){

return [...analysis].sort((a,b)=>

b.accuracy-a.accuracy||
b.difference-a.difference||
a.distance-b.distance

);

}

function frequency(history,windowSize){

const h=history.slice(-windowSize);

return TERMINALS.map(terminal=>({

terminal,

count:h.filter(
n=>n%10===terminal
).length

}));

}

/* =====================================
 MOTOR ORIGINAL — OCULTO
===================================== */

function originalSelection(
history,
windowSize,
leftDirection
){

if(history.length<2)return [];

const ranking=rankJumps(
analyzeJumps(
history,windowSize,leftDirection
)
);

const selected=[];

for(const a of ranking){

if(!a.pending)continue;

const p=a.pending;

const candidates=[

{
terminal:p.leftTerminal,
score:a.leftAccuracy
},

{
terminal:p.rightTerminal,
score:a.rightAccuracy
}

].sort((a,b)=>b.score-a.score);

for(const c of candidates){

if(selected.length>=6)break;

if(!selected.includes(c.terminal)){

selected.push(c.terminal);

}

}

if(selected.length>=6)break;

}

const freq=frequency(
history,windowSize
).sort((a,b)=>b.count-a.count);

for(const f of freq){

if(selected.length>=6)break;

if(!selected.includes(f.terminal)){

selected.push(f.terminal);

}

}

return selected;

}

/* =====================================
 MOTOR DE PONTUAÇÃO — OCULTO
===================================== */

function scoreTerminals(
history,
windowSize,
mode,
leftDirection
){

if(history.length<2)return [];

const h=history.slice(-windowSize);

const ranking=rankJumps(
analyzeJumps(
h,windowSize,leftDirection
)
);

const scores=TERMINALS.map(terminal=>({

terminal,
score:0

}));

const add=(t,value)=>{

scores[t].score+=value;

};

for(let i=0;i<ranking.length;i++){

const a=ranking[i];

if(!a.pending)continue;

const p=a.pending;

const rankWeight=(8-i)/8;

let leftScore;
let rightScore;

if(mode==='BILATERAL'){

leftScore=a.accuracy*rankWeight;
rightScore=a.accuracy*rankWeight;

}else if(mode==='INDIVIDUAL'){

leftScore=a.leftAccuracy;
rightScore=a.rightAccuracy;

}else if(mode==='AJUSTADO'){

leftScore=a.leftAccuracy-
terminalNumbers(p.leftTerminal).length/37*100;

rightScore=a.rightAccuracy-
terminalNumbers(p.rightTerminal).length/37*100;

}else{

leftScore=
a.leftAccuracy*.6+
a.accuracy*.4*rankWeight;

rightScore=
a.rightAccuracy*.6+
a.accuracy*.4*rankWeight;

}

add(p.leftTerminal,leftScore);
add(p.rightTerminal,rightScore);

}

return scores.sort((a,b)=>

b.score-a.score||
a.terminal-b.terminal

).slice(0,6).map(a=>a.terminal);

}

/* =====================================
 MOTOR DE TRANSIÇÃO — OCULTO
===================================== */

function transitionSelection(
history,
windowSize,
leftDirection
){

if(history.length<2)return [];

const h=history.slice(-windowSize);

const last=h[h.length-1];

const terminal=last%10;

const scores=TERMINALS.map(t=>({

terminal:t,
score:0

}));

for(let i=0;i<h.length-1;i++){

const current=h[i];

const next=h[i+1]%10;

const weight=1+i/h.length;

if(current===last){

scores[next].score+=3*weight;

}else if(current%10===terminal){

scores[next].score+=weight;

}

}

originalSelection(
h,windowSize,leftDirection
).forEach((t,i)=>{

scores[t].score+=(6-i)*.1;

});

return scores.sort((a,b)=>

b.score-a.score||
a.terminal-b.terminal

).slice(0,6).map(a=>a.terminal);

}

/* =====================================
 MOTOR DE RECÊNCIA — OCULTO
===================================== */

function recentSelection(history,windowSize){

const h=history.slice(-windowSize);

const scores=TERMINALS.map(terminal=>({

terminal,
score:0

}));

h.forEach((n,i)=>{

const weight=.5+(i+1)/h.length;

scores[n%10].score+=weight;

});

return scores.sort((a,b)=>

b.score-a.score||
a.terminal-b.terminal

).slice(0,6).map(a=>a.terminal);

}

/* =====================================
 MOTOR DIRECIONAL — OCULTO
===================================== */

function directionalSelection(
history,
windowSize,
leftDirection,
firstSide,
offset=0
){

if(history.length<2)return [];

const h=history.slice(-windowSize);

const start=offset+history.length-h.length;

const scores=TERMINALS.map(terminal=>({

terminal,
score:0

}));

const stats=DISTANCES.map(distance=>{

let hits=0;
let total=0;

for(let i=0;i<h.length-1;i++){

const side=fixedSide(start+i,firstSide);

const direction=sideDirection(
side,leftDirection
);

const neighbor=physicalNeighbor(
h[i],direction,false,distance
);

if(neighbor%10===h[i+1]%10){

hits++;

}

total++;

}

return {

distance,
accuracy:percent(hits,total)

};

});

const last=h[h.length-1];

const side=fixedSide(
start+h.length-1,firstSide
);

const direction=sideDirection(
side,leftDirection
);

for(const a of stats){

const neighbor=physicalNeighbor(
last,direction,false,a.distance
);

scores[neighbor%10].score+=a.accuracy;

}

originalSelection(
h,windowSize,leftDirection
).forEach((t,i)=>{

scores[t].score+=(6-i)*.1;

});

return scores.sort((a,b)=>

b.score-a.score||
a.terminal-b.terminal

).slice(0,6).map(a=>a.terminal);

}

const MODES=[

'ORIGINAL',
'BILATERAL',
'INDIVIDUAL',
'AJUSTADO',
'COMBINADO',
'TRANSICAO',
'RECENCIA',
'DIRECIONAL'

];

function selectByMode(
history,
windowSize,
mode,
leftDirection,
firstSide,
offset=0
){

if(mode==='ORIGINAL'){

return originalSelection(
history,windowSize,leftDirection
);

}

if(mode==='TRANSICAO'){

return transitionSelection(
history,windowSize,leftDirection
);

}

if(mode==='RECENCIA'){

return recentSelection(
history,windowSize
);

}

if(mode==='DIRECIONAL'){

return directionalSelection(
history,
windowSize,
leftDirection,
firstSide,
offset
);

}

return scoreTerminals(
history,windowSize,mode,leftDirection
);

}

/* =====================================
 VALIDAÇÃO ESTATÍSTICA CRONOLÓGICA
===================================== */

function evaluateReference(
history,
windowSize,
mode,
start,
end,
leftDirection,
firstSide,
offset=0
){

let greens=0;
let losses=0;
let totalCoverage=0;

const timeline=[];

for(let i=Math.max(windowSize,start);i<end;i++){

const previous=history.slice(
i-windowSize,i
);

const terminals=selectByMode(
previous,
windowSize,
mode,
leftDirection,
firstSide,
offset+i-windowSize
);

if(terminals.length!==6)continue;

const result=history[i];

const hit=terminals.includes(result%10);

const coverage=NUMBERS.filter(
n=>terminals.includes(n%10)
);

if(hit)greens++;
else losses++;

totalCoverage+=coverage.length;

timeline.push({

index:i,
result,
terminals,
hit,
status:hit?'GREEN':'LOSS'

});

}

const total=greens+losses;

return {

windowSize,
mode,
greens,
losses,
total,
accuracy:percent(greens,total),

expectedAccuracy:total
?totalCoverage/total/37*100
:0,

timeline

};

}

/* =====================================
 BUSCA DE REFERÊNCIA HISTÓRICA
===================================== */

function findBestReference(
history,
analysisWindow,
leftDirection,
firstSide
){

const h=history.slice(-analysisWindow);

const offset=history.length-h.length;

const split=Math.floor(h.length*.65);

const candidateWindows=WINDOWS.filter(
w=>w<=split-5
);

const candidates=[];

for(const windowSize of candidateWindows){

for(const mode of MODES){

const training=evaluateReference(

h,
windowSize,
mode,
windowSize,
split,
leftDirection,
firstSide,
offset

);

if(training.total<5)continue;

candidates.push(training);

}

}

candidates.sort((a,b)=>

b.accuracy-a.accuracy||

(b.accuracy-b.expectedAccuracy)-
(a.accuracy-a.expectedAccuracy)||

b.total-a.total||

a.windowSize-b.windowSize

);

if(!candidates.length){

return {

qualified:false,
reason:'Histórico insuficiente',
terminals:[],
numbers:[],
accuracy:null,
total:0

};

}

const best=candidates[0];

const validation=evaluateReference(

h,
best.windowSize,
best.mode,
split,
h.length,
leftDirection,
firstSide,
offset

);

const terminals=selectByMode(

h,
best.windowSize,
best.mode,
leftDirection,
firstSide,
offset

);

const numbers=NUMBERS.filter(
n=>terminals.includes(n%10)
);

const qualified=

validation.total>=MIN_TESTS&&

validation.accuracy>META&&

terminals.length===6;

return {

qualified,

reason:validation.total<MIN_TESTS

?'Aguardando mais avaliações'

:validation.accuracy<=META

?'Referência abaixo da meta'

:'Referência histórica aprovada',

terminals,
numbers,
accuracy:validation.accuracy,
total:validation.total,
greens:validation.greens,
losses:validation.losses,
mode:best.mode,
windowSize:best.windowSize,
training:best,
validation,
candidates,
expectedAccuracy:numbers.length/37*100

};

}

/* =====================================
 MOTOR GEOMÉTRICO V13
===================================== */

function geometryProjection(values){

const v=values.slice();

if(v.length<3)return null;

const n=v.length;

const last=v[n-1];
const prev=v[n-2];
const third=v[n-3];

const d1=last-prev;
const d2=prev-third;

const scores=TERMINALS.map(t=>({

terminal:t,
score:0,
reasons:[]

}));

function add(t,weight,reason){

if(!Number.isInteger(t))return;

if(t<0||t>9)return;

scores[t].score+=weight;

scores[t].reasons.push(reason);

}

let main=null;

let type='Referência histórica';

/* CONTINUIDADE CONSTANTE */

if(d1!==0&&d1===d2){

const next=last+d1;

if(next>=0&&next<=9){

main=next;

type='Continuidade constante';

add(next,100,type);

}else{

main=last-d1;

type='Retorno no limite';

add(main,100,type);

}

add(prev,45,'Retorno imediato');

add(third,35,'Retorno ampliado');

}

/* RETORNO SIMÉTRICO */

else if(d1!==0&&d1===-d2){

const next=last+d1;

if(next>=0&&next<=9){

main=next;

type='Retorno simétrico';

add(next,100,type);

}else{

main=last-d1;

type='Retorno no limite';

add(main,100,type);

}

add(prev,45,'Retorno ao fundo');

add(
last-2*d1,
35,
'Extensão do retorno'
);

}

/* ALTERNÂNCIA DE MOVIMENTOS */

else if(

d1!==0&&
d2!==0&&
Math.sign(d1)!==Math.sign(d2)

){

main=mod10(last+d2);

type='Alternância de movimentos';

add(main,100,type);

add(prev,45,'Retorno imediato');

add(
mod10(last+d1),
35,
'Continuidade alternativa'
);

}

/* REPETIÇÃO */

else if(d1===0){

main=last;

type='Repetição de nível';

add(last,100,type);

add(
mod10(last+d2),
45,
'Continuidade anterior'
);

add(
mod10(last-d2),
35,
'Retorno anterior'
);

}

/* CONTINUIDADE SIMPLES */

else{

main=mod10(last+d1);

type='Continuidade simples';

add(main,100,type);

add(
mod10(last-d1),
45,
'Retorno'
);

add(
mod10(last+d2),
35,
'Movimento anterior'
);

}

/* REPETIÇÕES HISTÓRICAS */

const matches=[];

for(let size=2;size<=5;size++){

if(n<=size)continue;

const pattern=v.slice(-size);

for(let i=0;i+size<n;i++){

const block=v.slice(i,i+size);

if(!block.every(
(t,j)=>t===pattern[j]
))continue;

const next=v[i+size];

add(
next,
size*3,
'Bloco histórico de '+size
);

matches.push({

size,
index:i,
pattern:[...pattern],
next

});

}

}

/* MESMA GEOMETRIA EM OUTRO NÍVEL */

const deltas=[];

for(let i=1;i<n;i++){

deltas.push(v[i]-v[i-1]);

}

for(let size=2;size<=4;size++){

if(deltas.length<=size)continue;

const pattern=deltas.slice(-size);

for(let i=0;i+size<deltas.length;i++){

const block=deltas.slice(i,i+size);

if(!block.every(
(d,j)=>d===pattern[j]
))continue;

const next=last+deltas[i+size];

add(
next,
size*2,
'Geometria histórica semelhante'
);

}

}

/* TRANSIÇÕES DO TERMINAL ATUAL */

for(let i=0;i<n-1;i++){

if(v[i]===last){

add(
v[i+1],
3,
'Transição histórica'
);

}

}

/* FREQUÊNCIA RECENTE */

v.slice(-10).forEach((t,i)=>{

add(
t,
.1+i*.02,
'Frequência recente'
);

});

const ranking=scores.sort((a,b)=>

b.score-a.score||
a.terminal-b.terminal

);

const supports=ranking.filter(

a=>a.terminal!==main

).slice(0,2).map(a=>a.terminal);

const targets=unique([

main,
...supports

]);

return {

main,
supports,
targets,
type,
sequence:v.slice(-4),
last,
lastDelta:d1,
previousDelta:d2,
ranking,
matches,

numbers:NUMBERS.filter(
n=>targets.includes(n%10)
)

};

}

/* =====================================
 CONFLUÊNCIA GEOMÉTRICA
===================================== */

function geometryAnalysis(
points,
nextSide
){

const left=points.filter(
p=>p.side==='left'
);

const right=points.filter(
p=>p.side==='right'
);

const leftProjection=geometryProjection(
left.map(p=>p.terminal)
);

const rightProjection=geometryProjection(
right.map(p=>p.terminal)
);

const unifiedPattern=geometryProjection(
points.map(p=>p.terminal)
);

const active=nextSide==='left'
?leftProjection
:rightProjection;

const inactive=nextSide==='left'
?rightProjection
:leftProjection;

let unified=null;

if(active){

unified={

...active,

side:nextSide,

unifiedPattern,

type:'Próximo lado: '+(

nextSide==='left'
?'esquerdo'
:'direito'

)

};

}

const common=leftProjection&&rightProjection

?leftProjection.targets.filter(
t=>rightProjection.targets.includes(t)
)

:[];

const six=unique([

...(active?[active.main]:[]),

...(inactive?[inactive.main]:[]),

...common,

...(active?active.supports:[]),

...(inactive?inactive.supports:[])

]).slice(0,6);

return {

left:leftProjection,
right:rightProjection,
unified,
unifiedPattern,
common,
six,
nextSide

};

}

/* =====================================
 VALIDAÇÃO GEOMÉTRICA OCULTA
===================================== */

function evaluateGeometry(points,windowSize){

const records=[];

for(let i=0;i<points.length;i++){

const current=points[i];

const previous=points.slice(
Math.max(0,i-windowSize),
i
);

const sameSide=previous.filter(
p=>p.side===current.side
);

const projection=geometryProjection(
sameSide.map(p=>p.terminal)
);

if(!projection)continue;

const exact=
current.terminal===projection.main;

const support=
projection.supports.includes(
current.terminal
);

records.push({

index:current.index,
number:current.number,
neighbor:current.neighbor,
terminal:current.terminal,
side:current.side,
main:projection.main,
supports:[...projection.supports],
type:projection.type,
exact,
support,
hit:exact||support,

status:exact
?'GREEN'
:support
?'APOIO'
:'LOSS'

});

}

function summarize(rows){

const total=rows.length;

const exact=rows.filter(
r=>r.exact
).length;

const support=rows.filter(
r=>r.support
).length;

return {

total,
exact,
support,
loss:total-exact-support,
exactAccuracy:percent(exact,total),
coverageAccuracy:percent(
exact+support,total
),

last:rows.length
?rows[rows.length-1]
:null

};

}

return {

records,

left:summarize(
records.filter(r=>r.side==='left')
),

right:summarize(
records.filter(r=>r.side==='right')
),

unified:summarize(records)

};

}

/* =====================================
 INSTALAÇÃO
===================================== */

function install(){

const old=document.getElementById(
'vitoria-radar'
);

if(old)old.remove();

const host=document.createElement('div');

host.id='vitoria-radar';

const root=host.attachShadow({
mode:'open'
});

root.innerHTML=VIEW;

document.body.appendChild(host);

const $=id=>root.getElementById(id);

let state={

version:13,
seed:[],
manual:[],
graphWindow:20,
analysisWindow:200,

firstSide:'left',

leftDirection:'clockwise'

};

/* RECUPERAÇÃO E MIGRAÇÃO DA V12 */

try{

const saved=JSON.parse(
localStorage.getItem(KEY)||'null'
);

if(saved&&
Array.isArray(saved.seed)&&
Array.isArray(saved.manual)
){

state.seed=saved.seed.filter(valid);

state.manual=saved.manual.filter(valid);

state.graphWindow=
WINDOWS.includes(saved.graphWindow)
?saved.graphWindow:20;

state.analysisWindow=
WINDOWS.includes(saved.analysisWindow)
?saved.analysisWindow:200;

if(saved.version===13){

state.firstSide=saved.firstSide==='right'
?'right':'left';

state.leftDirection=
saved.leftDirection==='counterclockwise'
?'counterclockwise':'clockwise';

}else{

const oldFirst=
saved.firstDirection==='counterclockwise'
?'counterclockwise':'clockwise';

const oldLeft=
saved.leftDirection==='clockwise'
?'clockwise':'counterclockwise';

const effectiveFirst=saved.inverted
?opposite(oldFirst)
:oldFirst;

/* PRESERVA A DIVISÃO ANTERIOR */

state.firstSide=effectiveFirst===oldLeft
?'left':'right';

state.leftDirection=oldLeft;

}

}

}catch(e){}

const history=()=>
state.seed.concat(state.manual);

const status=text=>
$('status').textContent=text;

let hiddenAnalysis=null;

let statisticalCache={
key:null
};

function commit(){

let warning='';

try{

const saved=JSON.parse(
localStorage.getItem(KEY)||'{}'
);

localStorage.setItem(

KEY,

JSON.stringify({

...saved,
...state,
inverted:false

})

);

}catch(e){

warning='Histórico mantido nesta sessão.';

}

render();

status(warning);

}

async function copyText(text){

try{

await navigator.clipboard.writeText(text);

status('Copiado.');

}catch(e){

$('input').value=text;

$('input').focus();

$('input').select();

status('Texto selecionado para copiar.');

}

}

/* =====================================
 REFERÊNCIA DOS SEIS TERMINAIS
===================================== */

function renderSelection(reference,h){

if(!reference.qualified){

$('selection').innerHTML=`

<div class="waiting">

<strong>
AGUARDANDO REFERÊNCIA ESTATÍSTICA
</strong>

<small>${reference.reason}</small>

<small>
Meta histórica: superior a ${META}%
</small>

</div>

`;

return;

}

$('selection').innerHTML=`

<div class="signal">

<div class="signal-title">
REFERÊNCIA HISTÓRICA APROVADA
</div>

<div class="accuracy">
${reference.accuracy.toFixed(1)}%
</div>

<small>
${reference.total} avaliações históricas
</small>

</div>

<div class="base">

Base: ${ball(h[h.length-1])}

</div>

<div class="targets">

${reference.terminals.map(t=>`

<div class="target">${t}</div>

`).join('')}

</div>

<div class="coverage">

${reference.numbers.map(ball).join('')}

</div>

<button id="copy-six" class="primary full">
Copiar seis terminais
</button>

<button id="copy-numbers" class="full">
Copiar números
</button>

<p class="note">

${reference.numbers.length} números cobertos.

Desempenho histórico não garante
o próximo giro.

</p>

`;

$('copy-six').onclick=()=>

copyText(reference.terminals.join(' '));

$('copy-numbers').onclick=()=>

copyText(reference.numbers.join(' '));

}

/* =====================================
 PROJEÇÃO GEOMÉTRICA
===================================== */

function renderProjection(
target,
projection,
stroke,
previous
){

if(!projection){

$(target).innerHTML=`

<div class="empty">
Aguardando formação geométrica.
</div>

`;

return;

}

let previousHTML='';

if(previous){

const statusColor=previous.exact

?'#49dc92'

:previous.support

?'#ffc45e'

:'#ff7085';

previousHTML=`

<div class="previous">

<small>
Última avaliação retrospectiva
</small>

<span style="color:${statusColor}">

${previous.status}

· saiu ${previous.terminal}

</span>

</div>

`;

}

$(target).innerHTML=`

<div class="projection">

<div class="projection-type">

${projection.type}

</div>

<div class="pattern">

${projection.sequence.join(' → ')}

→ ?

</div>

<div class="projection-row">

<div class="principal">

<small>PRINCIPAL</small>

<strong style="color:${stroke}">

${projection.main}

</strong>

</div>

<div class="supports">

<small>APOIO</small>

<strong>

${projection.supports.join(' · ')}

</strong>

</div>

</div>

${previousHTML}

</div>

`;

}

/* =====================================
 CONFLUÊNCIA COMPACTA
===================================== */

function renderConfluence(analysis){

const common=analysis.common;

const nextColor=analysis.nextSide==='left'
?LEFT:RIGHT;

$('confluence').innerHTML=`

<div class="confluence-row">

<div>

<small>Próximo quadro</small>

<strong style="color:${nextColor}">

${analysis.nextSide==='left'
?'ESQUERDA'
:'DIREITA'}

</strong>

</div>

<div>

<small>Confluência</small>

<strong>

${common.length
?common.join(' · ')
:'Sem coincidência'}

</strong>

</div>

</div>

`;

}

/* =====================================
 LINHA DO TEMPO
===================================== */

function renderTimeline(points){

$('timeline').innerHTML=

points.slice().reverse().map((p,i)=>`

<div class="timeline-item"
style="border-color:${p.stroke}">

${ball(p.number)}

<small style="color:${p.stroke}">

${p.direction==='clockwise'?'↷':'↶'}

${i===0?'Atual':i}

</small>

</div>

`).join('')||

'<div class="empty">Sem histórico.</div>';

}

/* =====================================
 GRÁFICOS
===================================== */

function renderGraph(
target,
points,
mode,
projection
){

if(!points.length){

$(target).innerHTML=

'<div class="empty">Aguardando resultados.</div>';

return;

}

const unified=mode==='unified';

const standardWidth=unified?700:350;

const slots=points.length+
(projection?1:0);

const width=Math.max(
standardWidth,
slots*28+55
);

const height=unified?335:295;

const top=30;

const bottom=unified?245:210;

const padLeft=25;

const padRight=20;

const x=i=>slots===1

?width/2

:padLeft+
i*(width-padLeft-padRight)/
(slots-1);

const y=t=>bottom-t*(bottom-top)/9;

const grid=TERMINALS.map(t=>`

<line
x1="${padLeft}"
x2="${width-padRight}"
y1="${y(t)}"
y2="${y(t)}"
stroke="#655477"
opacity=".35"
/>

<text
x="5"
y="${y(t)+4}"
font-size="12"
fill="#a49bb9"
>${t}</text>

`).join('');

const guides=points.map((p,i)=>`

<line
x1="${x(i)}"
x2="${x(i)}"
y1="${top}"
y2="${bottom}"
stroke="#655477"
opacity=".17"
/>

`).join('');

const coords=points.map((p,i)=>

`${x(i)},${y(p.terminal)}`

).join(' ');

const lineColor=unified

?'#b6aec8'

:mode==='left'?LEFT:RIGHT;

const marks=points.map((p,i)=>`

<g>

<title>

Sorteado: ${p.number}
Vizinho físico: ${p.neighbor}
Terminal: ${p.terminal}
${directionName(p.direction)}

</title>

${i===points.length-1?`

<circle
cx="${x(i)}"
cy="${y(p.terminal)}"
r="10"
fill="${p.stroke}"
opacity=".22"
/>

`:''}

<circle
cx="${x(i)}"
cy="${y(p.terminal)}"
r="4"
fill="${p.stroke}"
/>

<text
x="${x(i)}"
y="${y(p.terminal)-10}"
text-anchor="middle"
font-size="17"
font-weight="800"
fill="${p.stroke}"
>${p.terminal}</text>

<text
x="${x(i)}"
y="${bottom+25}"
text-anchor="middle"
font-size="13"
font-weight="700"
fill="${p.stroke}"
>${p.neighbor}</text>

<text
x="${x(i)}"
y="${bottom+48}"
text-anchor="middle"
font-size="13"
fill="#eeeafa"
>${p.number}</text>

</g>

`).join('');

let projected='';

if(projection){

const p=points[points.length-1];

const nextX=x(points.length);

const nextY=y(projection.main);

const stroke=unified

?projection.side==='left'
?LEFT:RIGHT

:mode==='left'?LEFT:RIGHT;

projected=`

<line

x1="${x(points.length-1)}"

y1="${y(p.terminal)}"

x2="${nextX}"

y2="${nextY}"

stroke="${stroke}"

stroke-width="2.5"

stroke-dasharray="5 5"

opacity=".9"

/>

<circle

cx="${nextX}"

cy="${nextY}"

r="6"

fill="none"

stroke="${stroke}"

stroke-width="2"

stroke-dasharray="3 2"

/>

<text

x="${nextX}"

y="${nextY-12}"

text-anchor="middle"

font-size="17"

font-weight="900"

fill="${stroke}"

>${projection.main}?</text>

<text

x="${nextX}"

y="${bottom+25}"

text-anchor="middle"

font-size="12"

fill="${stroke}"

>?</text>

`;

}

$(target).innerHTML=`

<div class="scroll">

<svg

viewBox="0 0 ${width} ${height}"

style="width:${width/standardWidth*100}%;display:block"

>

${grid}

${guides}

<polyline

points="${coords}"

fill="none"

stroke="${lineColor}"

stroke-width="2.8"

stroke-linecap="round"

stroke-linejoin="round"

/>

${marks}

${projected}

</svg>

</div>

<div class="sequence">

${points.map(p=>`

<span style="color:${p.stroke}">
${p.terminal}
</span>

`).join(' · ')}

</div>

`;

}

function renderLatest(side,points){

const p=points[points.length-1];

$('last-'+side).textContent=

p?p.terminal:'—';

$('neighbor-'+side).textContent=

p?'Vizinho: '+p.neighbor:'—';

$('number-'+side).textContent=

p?'Sorteado: '+p.number:'—';

$('count-'+side).textContent=

points.length+' giros';

}

/* =====================================
 ATUALIZAÇÃO GERAL
===================================== */

function render(){

const h=history();

const allPoints=terminalData(

h,

state.firstSide,

state.leftDirection

);

const points=allPoints.slice(
-state.graphWindow
);

const leftPoints=points.filter(
p=>p.side==='left'
);

const rightPoints=points.filter(
p=>p.side==='right'
);

/* PRÓXIMO LADO FIXO */

const nextSide=fixedSide(
h.length,state.firstSide
);

/* SENTIDO INDEPENDENTE */

const nextDirection=sideDirection(
nextSide,state.leftDirection
);

const geometry=geometryAnalysis(
points,nextSide
);

const geometryPerformance=evaluateGeometry(

allPoints,

state.graphWindow

);

/* ANÁLISES ESTATÍSTICAS OCULTAS */

const cacheKey=JSON.stringify([

h.slice(-state.analysisWindow),

h.length,

state.analysisWindow,

state.leftDirection,

state.firstSide

]);

if(statisticalCache.key!==cacheKey){

const jumps=analyzeJumps(

h,

state.analysisWindow,

state.leftDirection

);

const ranking=rankJumps(jumps);

const original=originalSelection(

h,

state.analysisWindow,

state.leftDirection

);

const reference=findBestReference(

h,

state.analysisWindow,

state.leftDirection,

state.firstSide

);

const originalPerformance=evaluateReference(

h,

state.analysisWindow,

'ORIGINAL',

Math.max(
state.analysisWindow,
h.length-state.analysisWindow
),

h.length,

state.leftDirection,

state.firstSide,

0

);

statisticalCache={

key:cacheKey,

jumps,

ranking,

original,

originalPerformance,

reference

};

}

const reference=statisticalCache.reference;

hiddenAnalysis={

...statisticalCache,

geometry:allPoints,

geometryProjection:geometry,

geometryPerformance

};

/* INTERFACE */

$('total').textContent=h.length;

$('last').innerHTML=

h.length?ball(h[h.length-1]):'—';

$('undo').disabled=!state.manual.length;

$('graph-window').value=

String(state.graphWindow);

$('analysis-window').value=

String(state.analysisWindow);

$('first-side').value=

state.firstSide;

$('left-direction').value=

state.leftDirection;

$('right-direction').value=

opposite(state.leftDirection);

$('left-sense').textContent=

directionName(state.leftDirection);

$('right-sense').textContent=

directionName(opposite(state.leftDirection));

$('unified-left').textContent=

'● '+directionName(state.leftDirection);

$('unified-right').textContent=

'● '+directionName(opposite(state.leftDirection));

$('invert').textContent=

'↔ Inverter somente os vizinhos';

$('next-direction').textContent=

directionName(nextDirection);

$('next-direction').style.color=

nextSide==='left'?LEFT:RIGHT;

/* CONFERÊNCIA DO VIZINHO */

const lastPoint=allPoints[allPoints.length-1];

$('physical-check').innerHTML=lastPoint?`

<div class="physical-result">

<div>

<small>Sorteado</small>

${ball(lastPoint.number)}

</div>

<span>→</span>

<div>

<small>Vizinho físico</small>

<strong style="color:${lastPoint.stroke}">

${lastPoint.neighbor}

</strong>

</div>

<span>→</span>

<div>

<small>Terminal</small>

<strong style="color:${lastPoint.stroke}">

${lastPoint.terminal}

</strong>

</div>

</div>

`:'';

renderSelection(reference,h);

renderTimeline(points);

renderGraph(

'graph-left',

leftPoints,

'left',

geometry.left

);

renderGraph(

'graph-right',

rightPoints,

'right',

geometry.right

);

renderGraph(

'graph-unified',

points,

'unified',

geometry.unified

);

renderLatest('left',leftPoints);

renderLatest('right',rightPoints);

renderProjection(

'projection-left',

geometry.left,

LEFT,

geometryPerformance.left.last

);

renderProjection(

'projection-right',

geometry.right,

RIGHT,

geometryPerformance.right.last

);

renderProjection(

'projection-unified',

geometry.unified,

nextSide==='left'?LEFT:RIGHT,

geometryPerformance.unified.last

);

renderConfluence(geometry);

}

/* =====================================
 TECLADO
===================================== */

for(let n=0;n<=36;n++){

const b=document.createElement('button');

b.className=color(n);

b.textContent=n;

b.onclick=()=>{

state.manual.push(n);

commit();

};

$('keys').appendChild(b);

}

/* IMPORTAÇÃO */

$('import').onclick=()=>{

try{

state.seed=parse(

$('input').value,

$('order').value==='newest'

);

state.manual=[];

$('input').value='';

commit();

status(

state.seed.length+' resultados importados.'

);

}catch(e){

status(e.message);

}

};

/* EXEMPLO */

$('sample').onclick=()=>{

state.seed=[...SAMPLE];

state.manual=[];

state.graphWindow=20;

state.firstSide='left';

state.leftDirection='clockwise';

commit();

status('Exemplo carregado.');

};

/* APAGAR ÚLTIMO */

$('undo').onclick=()=>{

if(state.manual.length){

state.manual.pop();

commit();

}

};

/* COPIAR HISTÓRICO */

$('export').onclick=()=>{

const text=history().join(' ');

$('input').value=text;

$('order').value='oldest';

copyText(text);

};

/* JANELAS */

$('graph-window').onchange=e=>{

const n=Number(e.target.value);

if(WINDOWS.includes(n)){

state.graphWindow=n;

commit();

}

};

$('analysis-window').onchange=e=>{

const n=Number(e.target.value);

if(WINDOWS.includes(n)){

state.analysisWindow=n;

commit();

}

};

/* =====================================
 CONTROLES CORRIGIDOS V13
===================================== */

/* ESTE CONTROLE DEFINE O QUADRO
   DO PRIMEIRO GIRO IMPORTADO */

$('first-side').onchange=e=>{

state.firstSide=e.target.value==='right'
?'right':'left';

commit();

status('Quadro inicial alterado.');

};

/* ALTERA SOMENTE O VIZINHO */

$('left-direction').onchange=e=>{

state.leftDirection=e.target.value;

commit();

status(

'Vizinho alterado. Sorteados preservados.'

);

};

$('right-direction').onchange=e=>{

state.leftDirection=opposite(
e.target.value
);

commit();

status(

'Vizinho alterado. Sorteados preservados.'

);

};

/* INVERTE OS DOIS SENTIDOS
   SEM MOVER OS SORTEADOS */

$('invert').onclick=()=>{

state.leftDirection=opposite(
state.leftDirection
);

commit();

status(

'Vizinhos invertidos. Quadros preservados.'

);

};

$('close').onclick=()=>host.remove();

render();

}

/* =====================================
 INTERFACE
===================================== */

const OPTIONS=WINDOWS.map(n=>`

<option value="${n}">
${n} giros
</option>

`).join('');

const DIRECTIONS=`

<option value="clockwise">
↷ Horário
</option>

<option value="counterclockwise">
↶ Anti-horário
</option>

`;

const VIEW=`

<style>

:host{

display:block;
position:fixed;
inset:0;
z-index:2147483647;
overflow:auto;
background:#100d20;
color:#eeeafa;
font:14px/1.45 system-ui,sans-serif;
color-scheme:dark;

}

*{box-sizing:border-box}

main{

max-width:950px;
margin:auto;
padding:10px;

}

header{

display:flex;
justify-content:space-between;
align-items:center;
margin-bottom:12px;

}

h1{

margin:0;
font-size:24px;

}

h1 span{color:#a88aff}

h2{

margin:0;
font-size:12px;
text-transform:uppercase;
letter-spacing:.5px;

}

h3{

text-align:center;
font-size:12px;
margin:5px 0 10px;

}

small{

color:#b7aacd;
font-size:10px;

}

button,select,textarea{

font:inherit;
color:#eeeafa;
background:#201932;
border:1px solid #443758;
border-radius:8px;

}

button,select{

min-height:40px;
padding:8px;

}

button{cursor:pointer}

button:disabled{opacity:.4}

.primary{

background:#7650e7;
border-color:#a88aff;

}

.full{

width:100%;
margin-top:6px;

}

.panel{

padding:12px;
background:#181227;
border:1px solid #30263f;
border-radius:12px;
margin-bottom:10px;

}

.head{

display:flex;
justify-content:space-between;
align-items:center;
flex-wrap:wrap;
gap:6px;
margin-bottom:10px;

}

textarea{

width:100%;
min-height:75px;
padding:10px;
resize:vertical;

}

.actions{

display:flex;
flex-wrap:wrap;
gap:6px;
margin-top:7px;

}

.actions select{

flex:1;
min-width:0;

}

#status{

min-height:18px;
margin:7px 0;
color:#d5b9ff;
font-size:11px;

}

.ball{

display:inline-flex;
justify-content:center;
align-items:center;
width:29px;
height:29px;
border-radius:50%;
border:1px solid #665c7b;
font-size:12px;
font-weight:700;
flex:none;

}

.ball.red,.keys .red{

background:#be2044;
border-color:#d34665;

}

.ball.black,.keys .black{

background:#211b32;
border-color:#665c7b;

}

.ball.zero,.keys .zero{

background:#007d62;
border-color:#22ac8c;

}

.keys{

display:grid;
grid-template-columns:repeat(7,minmax(0,1fr));
gap:5px;
margin-top:10px;

}

.keys button{

min-height:42px;
font-size:15px;
font-weight:700;

}

.stat-row{

display:grid;
grid-template-columns:repeat(3,minmax(0,1fr));
gap:6px;
margin:8px 0;

}

.stat-row>div{

padding:8px 3px;
text-align:center;
background:#20192f;
border-radius:8px;

}

.stat-row strong{

display:block;
font-size:23px;
margin-top:4px;

}

#next-direction{

font-size:12px;
margin-top:12px;

}

.waiting{

text-align:center;
padding:15px 8px;
border:1px solid #66513b;
background:#292136;
border-radius:9px;

}

.waiting strong{

display:block;
font-size:12px;
color:#ffc45e;

}

.waiting small{

display:block;
margin-top:7px;

}

.signal{

text-align:center;
padding:12px;
background:#143b2b;
border:1px solid #35ce83;
border-radius:10px;
margin-bottom:12px;

}

.signal-title{

font-size:12px;
font-weight:800;
color:#7ef4b5;

}

.accuracy{

font-size:36px;
font-weight:900;
color:#35ce83;

}

.base{

display:flex;
align-items:center;
justify-content:center;
gap:8px;
margin-bottom:12px;

}

.targets{

display:grid;
grid-template-columns:repeat(6,minmax(0,1fr));
gap:5px;

}

.target{

background:#2c2045;
border:1px solid #8064bd;
border-radius:8px;
text-align:center;
padding:10px 2px;
font-size:32px;
font-weight:800;
color:#e4d5ff;

}

.coverage{

display:flex;
flex-wrap:wrap;
justify-content:center;
gap:4px;
margin:10px 0;

}

.timeline{

display:flex;
flex-wrap:wrap;
gap:5px;

}

.timeline-item{

display:flex;
flex-direction:column;
align-items:center;
gap:3px;
padding:4px;
border:1px solid;
border-radius:7px;

}

.timeline-item:first-child{

background:#392853;
border-width:2px;

}

.scroll{overflow-x:auto}

.charts{

display:grid;
grid-template-columns:repeat(2,minmax(0,1fr));
gap:7px;

}

.chart-card{

min-width:0;
background:#20192f;
border:1px solid #39304e;
border-radius:10px;
padding:8px 4px;
overflow:hidden;

}

.chart-card select{

width:100%;
font-size:11px;

}

.left-title,#left-direction,#left-sense,
#last-left,#neighbor-left,#unified-left{

color:#ffc45e;

}

.right-title,#right-direction,#right-sense,
#last-right,#neighbor-right,#unified-right{

color:#60bdf0;

}

.sense,.count{

display:block;
text-align:center;
margin:5px 0;

}

.reference{

display:flex;
justify-content:space-between;
align-items:center;
gap:6px;
padding:8px;
background:#20192f;
border-radius:8px;
margin-bottom:10px;
font-size:11px;

}

.reference select{

font-size:11px;

}

#invert{

width:100%;
margin:10px 0;
background:#302344;
border-color:#655087;
font-weight:800;

}

.physical-result{

display:flex;
align-items:center;
justify-content:center;
gap:18px;
background:#20192f;
border:1px solid #443758;
border-radius:9px;
padding:12px 5px;
margin-bottom:10px;

}

.physical-result>div{

text-align:center;

}

.physical-result small{

display:block;
margin-bottom:5px;

}

.physical-result strong{

display:block;
font-size:26px;

}

.physical-result>span{

font-size:20px;
color:#a49bb9;

}

.unified{

background:#20192f;
border:1px solid #443758;
border-radius:10px;
padding:8px 4px;
margin-top:8px;

}

.legend{

display:flex;
justify-content:center;
flex-wrap:wrap;
gap:12px;
margin:10px 0;
font-size:11px;

}

.sequence{

text-align:center;
font-size:12px;
font-weight:750;
padding:8px 3px;
border-top:1px solid #39304e;
overflow-wrap:anywhere;

}

.latest{

text-align:center;
padding:8px 0;

}

.latest small{display:block}

.latest strong{

display:block;
font-size:30px;

}

.note{

text-align:center;
color:#a49bb9;
font-size:10px;
line-height:1.7;
margin:8px 0;

}

.empty{

text-align:center;
padding:20px 5px;
color:#a49bb9;
font-size:11px;

}

.projection{

border-top:1px solid #443758;
padding:10px 3px;
margin-top:6px;
text-align:center;

}

.projection-type{

font-size:11px;
font-weight:800;
color:#d8c9f5;
min-height:30px;
display:flex;
align-items:center;
justify-content:center;

}

.pattern{

font-size:11px;
color:#b7aacd;
margin:4px 0 8px;

}

.projection-row{

display:grid;
grid-template-columns:1fr 1fr;
gap:5px;

}

.principal,.supports{

background:#171224;
border:1px solid #443758;
border-radius:8px;
padding:8px 2px;

}

.principal small,.supports small{

display:block;
font-size:9px;

}

.principal strong{

display:block;
font-size:36px;
font-weight:900;

}

.supports strong{

display:block;
font-size:23px;
font-weight:800;
padding-top:9px;

}

.previous{

display:flex;
flex-direction:column;
gap:3px;
padding:8px 0 0;
font-size:11px;
font-weight:700;

}

.confluence-row{

display:grid;
grid-template-columns:1fr 1fr;
gap:6px;
margin:8px 0;

}

.confluence-row>div{

text-align:center;
background:#20192f;
border:1px solid #443758;
border-radius:8px;
padding:9px 4px;

}

.confluence-row small{

display:block;

}

.confluence-row strong{

display:block;
font-size:15px;
margin-top:5px;

}

@media(max-width:600px){

main{padding:7px}

.panel{padding:9px}

.target{font-size:28px}

.chart-card{padding:6px 2px}

.chart-card h3{font-size:10px}

.chart-card select{font-size:10px}

.sequence{font-size:10px}

.principal strong{font-size:30px}

.supports strong{font-size:19px}

.pattern{font-size:10px}

}

</style>

<main>

<header>

<div>

<h1>
Vitória <span>Radar V13</span>
</h1>

<small>
Geometria com lados fixos
</small>

</div>

<button id="close">
Fechar
</button>

</header>

<section class="panel">

<div class="head">

<h2>Importar histórico</h2>

<button id="sample">Exemplo</button>

</div>

<textarea

id="input"

placeholder="Cole o histórico completo"

></textarea>

<div class="actions">

<select id="order">

<option value="newest">
Mais recente primeiro
</option>

<option value="oldest">
Mais antigo primeiro
</option>

</select>

<button id="import" class="primary">
Importar
</button>

</div>

<div class="actions">

<button id="undo">
Apagar último
</button>

<button id="export">
Copiar histórico
</button>

</div>

<div id="status"></div>

<div class="stat-row">

<div>

<small>Último resultado</small>

<strong id="last">—</strong>

</div>

<div>

<small>Total de giros</small>

<strong id="total">0</strong>

</div>

<div>

<small>Próximo vizinho</small>

<strong id="next-direction">—</strong>

</div>

</div>

<div id="keys" class="keys"></div>

</section>

<section class="panel">

<div class="head">

<h2>Referência dos seis terminais</h2>

<select id="analysis-window">
${OPTIONS}
</select>

</div>

<div id="selection"></div>

</section>

<section class="panel">

<div class="head">

<h2>Linha do tempo</h2>

<small>Recente → Antigo</small>

</div>

<div id="timeline" class="timeline"></div>

</section>

<section class="panel">

<div class="head">

<h2>Geometria dos terminais</h2>

<select id="graph-window">
${OPTIONS}
</select>

</div>

<div class="reference">

<label>
Quadro do giro mais antigo
</label>

<select id="first-side">

<option value="left">
Esquerdo
</option>

<option value="right">
Direito
</option>

</select>

</div>

<button id="invert">

↔ Inverter somente os vizinhos

</button>

<div id="physical-check"></div>

<div id="confluence"></div>

<div class="charts">

<div class="chart-card">

<h3 class="left-title">
LADO ESQUERDO
</h3>

<select id="left-direction">
${DIRECTIONS}
</select>

<small id="left-sense" class="sense"></small>

<small id="count-left" class="count"></small>

<div id="graph-left"></div>

<div class="latest">

<small>Último terminal</small>

<strong id="last-left">—</strong>

<small id="neighbor-left"></small>

<small id="number-left"></small>

</div>

<div id="projection-left"></div>

</div>

<div class="chart-card">

<h3 class="right-title">
LADO DIREITO
</h3>

<select id="right-direction">
${DIRECTIONS}
</select>

<small id="right-sense" class="sense"></small>

<small id="count-right" class="count"></small>

<div id="graph-right"></div>

<div class="latest">

<small>Último terminal</small>

<strong id="last-right">—</strong>

<small id="neighbor-right"></small>

<small id="number-right"></small>

</div>

<div id="projection-right"></div>

</div>

</div>

<div class="unified">

<h3>GEOMETRIA UNIFICADA</h3>

<div class="legend">

<span id="unified-left"></span>

<span id="unified-right"></span>

</div>

<div id="graph-unified"></div>

<div id="projection-unified"></div>

</div>

<p class="note">

Primeira linha inferior: vizinhos físicos.

Segunda linha inferior: sorteados.

Amarelo = esquerdo.

Azul = direito.

A inversão altera somente os vizinhos.

Linha tracejada = projeção experimental.

As projeções não representam probabilidades
validadas de acerto futuro.

</p>

</section>

</main>

`;

if(document.body){

install();

}else{

document.addEventListener(

'DOMContentLoaded',

install,

{once:true}

);

}

})();
