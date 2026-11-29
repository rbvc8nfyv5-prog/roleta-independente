
/* VITÓRIA RADAR V4
   GEOMETRIA DOS TERMINAIS
   MEMÓRIA INDIVIDUAL DE 5 GIROS
   FREQUÊNCIA HISTÓRICA POR TERMINAL
*/

(()=>{
'use strict';

const WHEEL=[
  0,32,15,19,4,21,2,25,17,34,
  6,27,13,36,11,30,8,23,10,5,
  24,16,33,1,20,14,31,9,22,18,
  29,7,28,12,35,3,26
];

const RED=new Set([
  1,3,5,7,9,12,14,16,18,19,
  21,23,25,27,30,32,34,36
]);

const POS=new Map(
  WHEEL.map((n,i)=>[n,i])
);

const KEY='vitoria-radar-v1';

const LEFT='#ffc45e';
const RIGHT='#60bdf0';

const HOUSES=[
  'Primeira casa',
  'Segunda casa',
  'Terceira casa',
  'Quarta casa',
  'Quinta casa'
];

const valid=n=>
  Number.isInteger(n)&&n>=0&&n<=36;

const mod10=n=>
  ((n%10)+10)%10;

const color=n=>
  n===0?'zero':
  RED.has(n)?'red':'black';

const ball=n=>
  `<span class="ball ${color(n)}">${n}</span>`;

function neighbors(n){

  const i=POS.get(n);

  return {
    number:n,
    left:WHEEL[(i+36)%37],
    right:WHEEL[(i+1)%37]
  };
}

function terminalData(history){

  return history.map(n=>{

    const p=neighbors(n);

    return {
      ...p,
      leftTerminal:p.left%10,
      rightTerminal:p.right%10
    };
  });
}

function parse(text,newest){

  const tokens=text.trim()
    .split(/[\s,;|]+/)
    .filter(Boolean);

  if(
    !tokens.length||
    tokens.some(t=>
      !/^\d{1,2}$/.test(t)||
      !valid(Number(t))
    )
  ){
    throw Error(
      'Insira números inteiros de 0 a 36.'
    );
  }

  const h=tokens.map(Number);

  return newest?h.reverse():h;
}

/* ===================================
   MOTOR GEOMÉTRICO
=================================== */

function circularStep(a,b){

  const delta=mod10(b-a);

  if(delta===2)return 2;
  if(delta===4)return 4;
  if(delta===6)return -4;
  if(delta===8)return -2;

  return null;
}

function detectBlock(values){

  if(values.length<2)return null;

  const end=values.length-1;

  const a=values[end-1];
  const b=values[end];

  if(a%2!==b%2||a===b){
    return null;
  }

  const step=circularStep(a,b);

  if(step===null)return null;

  let start=end-1;

  while(start>0){

    if(
      mod10(values[start-1]+step)
      !==values[start]
    ){
      break;
    }

    start--;
  }

  const block=values.slice(start);

  const continuation=mod10(
    block.at(-1)+step
  );

  const returnTerminal=mod10(
    block[0]-step
  );

  return {
    block,
    step,
    jump:Math.abs(step),
    parity:b%2===0?'PAR':'ÍMPAR',
    direction:step>0
      ?'CRESCENTE'
      :'DECRESCENTE',
    continuation,
    returnTerminal,
    targets:[
      ...new Set([
        continuation,
        returnTerminal
      ])
    ],
    length:block.length
  };
}

/* ===================================
   NÚMEROS ASSOCIADOS AO TERMINAL
   PELO VIZINHO CORRESPONDENTE
=================================== */

function numbersForTerminal(
  terminal,
  side
){

  return Array.from(
    {length:37},
    (_,n)=>n
  ).filter(n=>{

    const p=neighbors(n);

    return p[side]%10===terminal;
  });
}

function terminalNumbers(terminal){

  return Array.from(
    {length:37},
    (_,n)=>n
  ).filter(n=>n%10===terminal);
}

/* ===================================
   MEMÓRIA INDIVIDUAL
   DE CADA TERMINAL
=================================== */

function createMemory(){

  return Array.from(
    {length:10},
    ()=>({
      hits:[0,0,0,0,0],
      loss:0,
      completed:0,
      pending:0
    })
  );
}

function createSide(){

  return {
    memory:createMemory(),
    pending:[],
    records:[]
  };
}

function registerSignal(
  side,
  pattern,
  index,
  number
){

  if(!pattern)return;

  for(const terminal of pattern.targets){

    const signal={
      origin:index,
      number,
      terminal,
      block:[...pattern.block],
      age:0,
      result:null
    };

    side.pending.push(signal);

    side.records.push(signal);

    side.memory[terminal].pending++;
  }
}

/* ===================================
   ACOMPANHAMENTO DE CINCO GIROS

   Cada terminal possui sua própria
   memória independente.

   Um acerto do terminal 7 não encerra
   a memória do terminal 1.
=================================== */

function updateMemory(
  side,
  currentTerminal,
  index
){

  const remaining=[];

  for(const signal of side.pending){

    const age=index-signal.origin;

    signal.age=age;

    if(age<=0){

      remaining.push(signal);

      continue;
    }

    const memory=
      side.memory[signal.terminal];

    if(
      age<=5&&
      currentTerminal===signal.terminal
    ){

      signal.result=age;

      memory.hits[age-1]++;

      memory.completed++;

      memory.pending--;

      continue;
    }

    if(age>=5){

      signal.result='LOSS';

      memory.loss++;

      memory.completed++;

      memory.pending--;

      continue;
    }

    remaining.push(signal);
  }

  side.pending=remaining;
}

/* ===================================
   ANÁLISE AUTOMÁTICA DO HISTÓRICO

   Processamento cronológico.
   Sem consultar resultados futuros.
=================================== */

function analyzeHistory(history){

  const points=terminalData(history);

  const left=createSide();

  const right=createSide();

  const lv=[];
  const rv=[];

  let leftPattern=null;
  let rightPattern=null;

  for(let i=0;i<points.length;i++){

    const p=points[i];

    updateMemory(
      left,
      p.leftTerminal,
      i
    );

    updateMemory(
      right,
      p.rightTerminal,
      i
    );

    lv.push(p.leftTerminal);

    rv.push(p.rightTerminal);

    leftPattern=detectBlock(lv);

    rightPattern=detectBlock(rv);

    registerSignal(
      left,
      leftPattern,
      i,
      p.number
    );

    registerSignal(
      right,
      rightPattern,
      i,
      p.number
    );
  }

  /*
    Para comparar as cinco casas
    igualmente, somente indicações
    com cinco giros disponíveis
    entram na frequência histórica.
  */

  function matureMemory(side){

    const memory=createMemory();

    for(const signal of side.records){

      const m=memory[signal.terminal];

      const available=
        points.length-1-signal.origin;

      if(available<5){

        m.pending++;

        continue;
      }

      m.completed++;

      if(
        Number.isInteger(signal.result)&&
        signal.result>=1&&
        signal.result<=5
      ){

        m.hits[signal.result-1]++;

      }else{

        m.loss++;
      }
    }

    return memory;
  }

  const leftMemory=matureMemory(left);

  const rightMemory=matureMemory(right);

  const common=
    leftPattern&&rightPattern
    ?leftPattern.targets.filter(
      t=>rightPattern.targets.includes(t)
    )
    :[];

  return {
    points,
    leftPattern,
    rightPattern,
    leftMemory,
    rightMemory,
    leftRecords:left.records,
    rightRecords:right.records,
    common
  };
}

/* ===================================
   CASA MAIS FREQUENTE
   POR TERMINAL INDIVIDUAL
=================================== */

function bestHouse(memory,terminal){

  const m=memory[terminal];

  if(!m||!m.completed){

    return {
      label:'Sem dados',
      houses:[]
    };
  }

  const max=Math.max(...m.hits);

  if(max===0){

    return {
      label:'Sem acertos no histórico',
      houses:[]
    };
  }

  const houses=m.hits
    .map((n,i)=>n===max?i+1:null)
    .filter(n=>n!==null);

  return {
    label:houses
      .map(n=>HOUSES[n-1])
      .join(' / '),
    houses
  };
}

/* ===================================
   TIMELINE DE VIZINHOS
=================================== */

function neighborTimeline(
  history,
  limit=15
){

  const rows=history
    .slice(-limit)
    .reverse()
    .map(neighbors);

  rows.forEach((p,i)=>{

    p.leftSign=
      i+1<rows.length
      ?Math.sign(
        p.left-rows[i+1].left
      )
      :null;

    p.rightSign=
      i+1<rows.length
      ?Math.sign(
        p.right-rows[i+1].right
      )
      :null;
  });

  return rows;
}

/* ===================================
   INSTALAÇÃO
=================================== */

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
    seed:[],
    manual:[],
    graphWindow:14
  };

  const history=()=>
    state.seed.concat(state.manual);

  const status=text=>{
    $('status').textContent=text;
  };

  try{

    const saved=JSON.parse(
      localStorage.getItem(KEY)||'null'
    );

    if(
      saved&&
      Array.isArray(saved.seed)&&
      saved.seed.every(valid)&&
      Array.isArray(saved.manual)&&
      saved.manual.every(valid)
    ){

      state={
        seed:saved.seed,
        manual:saved.manual,
        graphWindow:
          [6,8,10,14,20,30].includes(
            saved.graphWindow
          )
          ?saved.graphWindow
          :14
      };
    }

  }catch(e){

    status(
      'Histórico anterior indisponível.'
    );
  }

  function commit(){

    let warning='';

    try{

      const old=JSON.parse(
        localStorage.getItem(KEY)||'{}'
      );

      localStorage.setItem(
        KEY,
        JSON.stringify({
          ...old,
          ...state
        })
      );

    }catch(e){

      warning='Sessão em memória.';
    }

    render();

    status(warning);
  }

  /* =================================
     INDICAÇÃO SIMPLES
     TERMINAL + CASA + VIZINHO
  ================================= */

  function renderPattern(
    target,
    pattern,
    memory,
    side
  ){

    const stroke=
      side==='left'?LEFT:RIGHT;

    const sideName=
      side==='left'
      ?'Vizinho esquerdo'
      :'Vizinho direito';

    if(!pattern){

      $(target).innerHTML=`
        <div class="waiting">
          <b>AGUARDANDO BLOCO</b>
          <small>Sem padrão geométrico</small>
        </div>
      `;

      return;
    }

    const block=pattern.block
      .map(n=>`
        <span
          class="terminal-ball"
          style="color:${stroke};
          border-color:${stroke}"
        >${n}</span>
      `)
      .join(
        '<span class="arrow">→</span>'
      );

    const indications=
      pattern.targets.map(terminal=>{

        const best=bestHouse(
          memory,
          terminal
        );

        const actualNumbers=
          numbersForTerminal(
            terminal,
            side
          );

        const neighborsList=
          terminalNumbers(terminal);

        return `
          <div class="indication">

            <small>
              TERMINAL ${terminal}
            </small>

            <div
              class="house"
              style="color:${stroke}"
            >
              ${best.label}
            </div>

            <small>
              ${sideName}
            </small>

            <div class="neighbor-numbers">
              ${neighborsList.join(' · ')}
            </div>

            <small>
              Números correspondentes
            </small>

            <div class="result-balls">
              ${actualNumbers.map(ball).join('')}
            </div>

          </div>
        `;

      }).join('');

    $(target).innerHTML=`

      <div class="tags">

        <span>${pattern.parity}</span>

        <span>SALTO ${pattern.jump}</span>

      </div>

      <div class="direction">
        ${pattern.direction}
      </div>

      <div class="block">
        ${block}
      </div>

      <div class="projection-grid">

        <div>

          <small>CONTINUIDADE</small>

          <strong style="color:${stroke}">
            ${pattern.continuation}
          </strong>

        </div>

        <div>

          <small>RETORNO</small>

          <strong style="color:${stroke}">
            ${pattern.returnTerminal}
          </strong>

        </div>

      </div>

      <div class="projection">

        <small>PROJEÇÃO GEOMÉTRICA</small>

        <strong style="color:${stroke}">
          ${pattern.targets.join(' · ')}
        </strong>

      </div>

      ${indications}
    `;
  }

  /* =================================
     CONFLUÊNCIA BILATERAL

     Exibe apenas terminais comuns
     e suas casas em cada lado.
  ================================= */

  function renderConfluence(data){

    if(!data.common.length){

      $('confluence').innerHTML=`
        <div class="waiting compact">
          Sem terminais em comum
        </div>
      `;

      return;
    }

    $('confluence').innerHTML=
      data.common.map(t=>{

        const l=bestHouse(
          data.leftMemory,
          t
        );

        const r=bestHouse(
          data.rightMemory,
          t
        );

        return `

          <div class="common-card">

            <strong class="common-terminal">
              Terminal ${t}
            </strong>

            <div class="common-row">

              <div>

                <small style="color:${LEFT}">
                  ESQUERDO
                </small>

                <b>${l.label}</b>

              </div>

              <div>

                <small style="color:${RIGHT}">
                  DIREITO
                </small>

                <b>${r.label}</b>

              </div>

            </div>

          </div>
        `;

      }).join('');
  }

  /* =================================
     GRÁFICOS INDIVIDUAIS
  ================================= */

  function renderGraph(
    target,
    points,
    side,
    pattern
  ){

    if(!points.length){

      $(target).innerHTML=`
        <p class="waiting">
          Aguardando histórico.
        </p>
      `;

      return;
    }

    const stroke=
      side==='left'?LEFT:RIGHT;

    const field=
      side==='left'
      ?'leftTerminal'
      :'rightTerminal';

    const width=350;
    const height=245;

    const pad=20;
    const top=26;
    const bottom=202;

    const x=i=>
      points.length===1
      ?width/2
      :pad+i*(width-2*pad)/
        (points.length-1);

    const y=t=>
      bottom-t*(bottom-top)/9;

    const grid=Array.from(
      {length:10},
      (_,t)=>`

        <line
          x1="${pad}"
          x2="${width-pad}"
          y1="${y(t)}"
          y2="${y(t)}"
          stroke="#655477"
          opacity=".25"
        />

        <text
          x="4"
          y="${y(t)+4}"
          fill="#9f93b8"
          font-size="10"
        >${t}</text>

      `
    ).join('');

    const guides=points.map((p,i)=>`

      <line
        x1="${x(i)}"
        x2="${x(i)}"
        y1="${top}"
        y2="${bottom}"
        stroke="#655477"
        opacity=".12"
      />

    `).join('');

    const coords=points.map(
      (p,i)=>`${x(i)},${y(p[field])}`
    ).join(' ');

    let highlight='';

    if(pattern){

      const start=Math.max(
        0,
        points.length-pattern.length
      );

      const blockCoords=points
        .slice(start)
        .map((p,i)=>
          `${x(start+i)},${y(p[field])}`
        ).join(' ');

      highlight=`

        <polyline
          points="${blockCoords}"
          fill="none"
          stroke="${stroke}"
          stroke-width="12"
          stroke-linecap="round"
          stroke-linejoin="round"
          opacity=".18"
        />

      `;
    }

    const marks=points.map((p,i)=>{

      const latest=
        i===points.length-1;

      const active=
        pattern&&
        i>=points.length-pattern.length;

      return `

        <g>

          <title>
            Saiu: ${p.number}
            | Vizinho: ${p[side]}
            | Terminal: ${p[field]}
          </title>

          ${
            latest||active
            ?`
              <circle
                cx="${x(i)}"
                cy="${y(p[field])}"
                r="9"
                fill="${stroke}"
                opacity=".20"
              />
            `
            :''
          }

          <circle
            cx="${x(i)}"
            cy="${y(p[field])}"
            r="${latest?5.5:4}"
            fill="${stroke}"
          />

          <text
            x="${x(i)}"
            y="${y(p[field])-10}"
            text-anchor="middle"
            font-size="16"
            font-weight="700"
            fill="${stroke}"
          >${p[field]}</text>

          <text
            x="${x(i)}"
            y="${height-10}"
            text-anchor="middle"
            font-size="12"
            fill="#b3a8c7"
          >${p.number}</text>

        </g>

      `;

    }).join('');

    $(target).innerHTML=`

      <svg
        class="terminal-svg"
        viewBox="0 0 ${width} ${height}"
      >

        ${grid}

        ${guides}

        ${highlight}

        <polyline
          points="${coords}"
          fill="none"
          stroke="${stroke}"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        ${marks}

      </svg>

      <div
        class="sequence"
        style="color:${stroke}"
      >
        ${points.map(p=>p[field]).join(' · ')}
      </div>

    `;
  }

  /* =================================
     TIMELINE
  ================================= */

  function renderTimeline(history){

    const rows=neighborTimeline(
      history,
      15
    );

    const arrow=sign=>
      sign===null?'':
      sign>0?'↑':
      sign<0?'↓':'=';

    const signClass=sign=>
      sign>0?'up':
      sign<0?'down':'';

    $('timeline').innerHTML=`

      <div class="timeline-header">

        <span>Esquerdo</span>

        <span>Saiu</span>

        <span>Direito</span>

      </div>

      ${rows.map((p,i)=>`

        <div class="timeline-row
          ${i===0?'newest':''}">

          ${ball(p.left)}

          <span
            class="sign ${signClass(p.leftSign)}"
          >
            ${arrow(p.leftSign)}
          </span>

          ${ball(p.number)}

          <span
            class="sign ${signClass(p.rightSign)}"
          >
            ${arrow(p.rightSign)}
          </span>

          ${ball(p.right)}

        </div>

      `).join('')}

    `;
  }

  /* =================================
     ATUALIZAÇÃO AUTOMÁTICA
  ================================= */

  function render(){

    const h=history();

    const data=analyzeHistory(h);

    $('total').textContent=h.length;

    $('last').innerHTML=
      h.length
      ?ball(h.at(-1))
      :'—';

    $('numbers').innerHTML=
      h.slice(-14)
        .map(ball)
        .join('');

    $('undo').disabled=
      !state.manual.length;

    $('graph-window').value=
      String(state.graphWindow);

    renderPattern(
      'pattern-left',
      data.leftPattern,
      data.leftMemory,
      'left'
    );

    renderPattern(
      'pattern-right',
      data.rightPattern,
      data.rightMemory,
      'right'
    );

    renderConfluence(data);

    const points=data.points.slice(
      -state.graphWindow
    );

    renderGraph(
      'graph-left',
      points,
      'left',
      data.leftPattern
    );

    renderGraph(
      'graph-right',
      points,
      'right',
      data.rightPattern
    );

    const last=points.at(-1);

    $('last-left').textContent=
      last?.leftTerminal??'—';

    $('last-right').textContent=
      last?.rightTerminal??'—';

    $('neighbor-left').textContent=
      last
      ?'Vizinho '+last.left
      :'—';

    $('neighbor-right').textContent=
      last
      ?'Vizinho '+last.right
      :'—';

    renderTimeline(h);
  }

  /* =================================
     TECLADO
  ================================= */

  for(let n=0;n<=36;n++){

    const button=
      document.createElement('button');

    button.type='button';

    button.className=color(n);

    button.textContent=n;

    button.addEventListener(
      'click',
      ()=>{

        state.manual.push(n);

        commit();
      }
    );

    $('keys').appendChild(button);
  }

  /* =================================
     IMPORTAÇÃO DO HISTÓRICO
  ================================= */

  $('import').addEventListener(
    'click',
    ()=>{

      try{

        const seed=parse(
          $('input').value,
          $('order').value==='newest'
        );

        state.seed=seed;

        state.manual=[];

        $('input').value='';

        commit();

        status(
          seed.length+
          ' resultados analisados.'
        );

      }catch(error){

        status(error.message);
      }
    }
  );

  $('sample').addEventListener(
    'click',
    ()=>{

      state.seed=[
        31,23,11,12,5,25,13,4,
        10,28,7,2,10,14,16,23,
        14,32,32,1,21,25,3,9,
        18,26,18,31,17,35,7,31,
        23,1,24,22,5,7,9,21,
        33,16,13,23,31,13,4,4,
        23,18,7,24,2,11,30,0,
        4,13,23,1,31,32,36,21,
        27,7,11,27,5,29,20,6
      ];

      state.manual=[];

      commit();

      status('Exemplo: 72 resultados.');
    }
  );

  $('undo').addEventListener(
    'click',
    ()=>{

      if(state.manual.length){

        state.manual.pop();

        commit();
      }
    }
  );

  $('graph-window').addEventListener(
    'change',
    ()=>{

      state.graphWindow=Number(
        $('graph-window').value
      );

      commit();
    }
  );

  $('export').addEventListener(
    'click',
    async()=>{

      const text=history().join(' ');

      $('input').value=text;

      $('order').value='oldest';

      $('input').focus();

      $('input').select();

      try{

        await navigator.clipboard
          .writeText(text);

        status('Histórico copiado.');

      }catch(e){

        status(
          'Histórico selecionado para copiar.'
        );
      }
    }
  );

  $('close').addEventListener(
    'click',
    ()=>host.remove()
  );

  render();
}

/* ===================================
   INTERFACE VISUAL
=================================== */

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

*{
  box-sizing:border-box;
}

main{
  max-width:900px;
  margin:auto;
  padding:10px;
}

header{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:10px;
  margin-bottom:12px;
}

h1{
  margin:0;
  font-size:24px;
  letter-spacing:-.7px;
}

h1 span{
  color:#a88aff;
}

h2{
  margin:0;
  font-size:12px;
  letter-spacing:1px;
  text-transform:uppercase;
}

h3{
  margin:4px 0 12px;
  font-size:11px;
  text-align:center;
}

small{
  color:#a49bb9;
  font-size:11px;
}

header p{
  margin:4px 0;
  color:#a49bb9;
  font-size:11px;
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
  padding:8px 10px;
}

button{
  cursor:pointer;
}

button:disabled{
  opacity:.4;
}

button.primary{
  background:#7650e7;
  border-color:#a88aff;
}

.panel{
  padding:12px;
  background:#181227;
  border:1px solid #30263f;
  border-radius:12px;
  margin-bottom:10px;
}

.panel-head{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:8px;
  margin-bottom:10px;
}

textarea{
  width:100%;
  min-height:70px;
  padding:10px;
  background:#100c1c;
  resize:vertical;
}

.actions{
  display:flex;
  flex-wrap:wrap;
  gap:6px;
  margin-top:8px;
}

.actions select{
  flex:1;
  min-width:0;
}

#status{
  min-height:20px;
  font-size:11px;
  color:#d5b9ff;
  margin:8px 0;
}

.numbers{
  display:flex;
  flex-wrap:wrap;
  gap:5px;
  min-height:30px;
}

.ball{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:28px;
  height:28px;
  border:1px solid #665c7b;
  border-radius:50%;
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
  grid-template-columns:
    repeat(7,minmax(0,1fr));
  gap:5px;
  margin-top:12px;
}

.keys button{
  padding:5px 0;
  min-height:42px;
  font-size:15px;
  font-weight:700;
}

.stat-row{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:8px;
}

.stat-row>div{
  padding:9px;
  text-align:center;
  background:#20192f;
  border-radius:8px;
}

.stat-row strong{
  display:block;
  font-size:24px;
  margin-top:5px;
}

.stat-row .ball{
  width:36px;
  height:36px;
  font-size:16px;
}

/* RADAR DE PADRÕES */

.pattern-grid{
  display:grid;
  grid-template-columns:
    minmax(0,1fr) minmax(0,1fr);
  gap:7px;
}

.pattern-card{
  min-width:0;
  padding:9px 5px;
  background:#20192f;
  border:1px solid #443758;
  border-radius:10px;
}

.left-title{
  color:#ffc45e;
}

.right-title{
  color:#60bdf0;
}

.tags{
  display:flex;
  flex-wrap:wrap;
  justify-content:center;
  gap:4px;
}

.tags span{
  background:#352748;
  border-radius:5px;
  padding:4px 6px;
  font-size:10px;
  font-weight:700;
}

.direction{
  text-align:center;
  font-size:10px;
  margin-top:8px;
  color:#cbbde5;
}

.block{
  display:flex;
  flex-wrap:wrap;
  justify-content:center;
  align-items:center;
  gap:4px;
  padding:12px 0;
}

.terminal-ball{
  display:inline-flex;
  justify-content:center;
  align-items:center;
  width:29px;
  height:29px;
  border:1px solid;
  border-radius:50%;
  background:#130f21;
  font-size:17px;
  font-weight:750;
}

.arrow{
  color:#a49bb9;
  font-size:11px;
}

.projection-grid{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:4px;
}

.projection-grid>div{
  text-align:center;
  background:#130f21;
  border:1px solid #39304e;
  border-radius:7px;
  padding:7px 2px;
}

.projection-grid small{
  display:block;
  font-size:8px;
}

.projection-grid strong{
  display:block;
  font-size:27px;
}

.projection{
  text-align:center;
  background:#171124;
  border-radius:7px;
  padding:9px 3px;
  margin-top:7px;
}

.projection small{
  display:block;
  font-size:9px;
}

.projection strong{
  display:block;
  font-size:29px;
}

/* TERMINAL E CASA */

.indication{
  background:#130f21;
  border:1px solid #443758;
  border-radius:8px;
  margin-top:8px;
  padding:10px 4px;
  text-align:center;
}

.indication>small{
  display:block;
  font-size:10px;
}

.house{
  font-size:17px;
  font-weight:800;
  line-height:1.4;
  margin:6px 0 10px;
}

.neighbor-numbers{
  font-size:12px;
  font-weight:650;
  margin:5px 0 10px;
}

.result-balls{
  display:flex;
  flex-wrap:wrap;
  justify-content:center;
  gap:4px;
  margin-top:7px;
}

.result-balls .ball{
  width:25px;
  height:25px;
  font-size:11px;
}

.waiting{
  text-align:center;
  color:#a49bb9;
  padding:22px 4px;
  font-size:11px;
}

.waiting b,
.waiting small{
  display:block;
  margin:5px 0;
}

.waiting.compact{
  padding:10px 4px;
}

/* CONFLUÊNCIA */

.confluence{
  background:#130f21;
  border:1px solid #39304e;
  border-radius:9px;
  padding:10px 6px;
  margin-top:8px;
  text-align:center;
}

.common-card{
  padding:10px 4px;
}

.common-terminal{
  display:block;
  color:#b79cff;
  font-size:20px;
  margin-bottom:9px;
}

.common-row{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:5px;
}

.common-row>div{
  background:#20192f;
  padding:8px 3px;
  border-radius:7px;
}

.common-row small{
  display:block;
  font-size:10px;
}

.common-row b{
  display:block;
  font-size:14px;
  margin-top:5px;
}

/* GEOMETRIA INDIVIDUAL */

.terminal-charts{
  display:grid;
  grid-template-columns:
    minmax(0,1fr) minmax(0,1fr);
  gap:6px;
}

.terminal-card{
  min-width:0;
  background:#20192f;
  border:1px solid #39304e;
  border-radius:10px;
  padding:6px 3px;
  overflow:hidden;
}

.terminal-svg{
  display:block;
  width:100%;
  height:auto;
}

.sequence{
  text-align:center;
  font-size:10px;
  font-weight:650;
  line-height:1.8;
  padding:7px 3px;
  border-top:1px solid #39304e;
  overflow-wrap:anywhere;
}

.latest-terminal{
  text-align:center;
  padding:7px 0;
}

.latest-terminal small{
  display:block;
  font-size:10px;
}

.latest-terminal strong{
  display:block;
  font-size:28px;
}

#last-left{
  color:#ffc45e;
}

#last-right{
  color:#60bdf0;
}

#graph-window{
  min-height:32px;
  font-size:11px;
  padding:5px;
}

/* TIMELINE */

.timeline-header{
  display:grid;
  grid-template-columns:1fr 1fr 1fr;
  text-align:center;
  color:#a49bb9;
  font-size:11px;
  margin-bottom:7px;
}

.timeline-row{
  display:grid;
  grid-template-columns:
    1fr .5fr 1fr .5fr 1fr;
  justify-items:center;
  align-items:center;
  min-height:40px;
  border-bottom:1px solid #30263f;
}

.timeline-row.newest{
  background:#2b1f42;
  border-radius:6px;
}

.sign{
  font-size:17px;
  font-weight:700;
}

.up{
  color:#60bdf0;
}

.down{
  color:#ffc45e;
}

.note{
  color:#a49bb9;
  font-size:10px;
  line-height:1.6;
  text-align:center;
  margin:8px 0 0;
}

@media(max-width:600px){

  main{
    padding:7px;
  }

  .panel{
    padding:9px;
  }

  .pattern-grid{
    gap:5px;
  }

  .pattern-card{
    padding:8px 4px;
  }

  .house{
    font-size:15px;
  }

  .terminal-card h3{
    font-size:10px;
  }

}

</style>

<main>

<header>

  <div>

    <h1>
      Vitória <span>Radar V4</span>
    </h1>

    <p>
      Geometria · Memória de cinco giros
    </p>

  </div>

  <button id="close">
    Fechar
  </button>

</header>

<!-- HISTÓRICO E TECLADO -->

<section class="panel">

  <div class="panel-head">

    <h2>Histórico</h2>

    <button id="sample">
      Exemplo
    </button>

  </div>

  <textarea
    id="input"
    rows="3"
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

    <button
      id="import"
      class="primary"
    >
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

  <div
    id="numbers"
    class="numbers"
  ></div>

  <div
    id="keys"
    class="keys"
  ></div>

</section>

<!-- RESULTADO -->

<section class="panel">

  <div class="stat-row">

    <div>

      <small>Último resultado</small>

      <strong id="last">—</strong>

    </div>

    <div>

      <small>Total de giros</small>

      <strong id="total">0</strong>

    </div>

  </div>

</section>

<!-- RADAR -->

<section class="panel">

  <div class="panel-head">

    <h2>Radar de padrões</h2>

    <small>Saltos 2 e 4</small>

  </div>

  <div class="pattern-grid">

    <div class="pattern-card">

      <h3 class="left-title">
        LADO ESQUERDO
      </h3>

      <div id="pattern-left"></div>

    </div>

    <div class="pattern-card">

      <h3 class="right-title">
        LADO DIREITO
      </h3>

      <div id="pattern-right"></div>

    </div>

  </div>

  <div class="confluence">

    <h2>Confluência bilateral</h2>

    <div id="confluence"></div>

  </div>

  <p class="note">
    Casa indicada: maior frequência histórica
    do primeiro acerto do terminal
    dentro de cinco giros.
    Não representa previsão garantida.
  </p>

</section>

<!-- GRÁFICOS INDIVIDUAIS -->

<section class="panel">

  <div class="panel-head">

    <h2>Geometria dos terminais</h2>

    <select id="graph-window">

      <option value="6">6 giros</option>

      <option value="8">8 giros</option>

      <option value="10">10 giros</option>

      <option value="14" selected>
        14 giros
      </option>

      <option value="20">20 giros</option>

      <option value="30">30 giros</option>

    </select>

  </div>

  <div class="terminal-charts">

    <div class="terminal-card">

      <h3 class="left-title">
        LADO ESQUERDO
      </h3>

      <div id="graph-left"></div>

      <div class="latest-terminal">

        <small>Último terminal</small>

        <strong id="last-left">—</strong>

        <small id="neighbor-left"></small>

      </div>

    </div>

    <div class="terminal-card">

      <h3 class="right-title">
        LADO DIREITO
      </h3>

      <div id="graph-right"></div>

      <div class="latest-terminal">

        <small>Último terminal</small>

        <strong id="last-right">—</strong>

        <small id="neighbor-right"></small>

      </div>

    </div>

  </div>

  <p class="note">
    Antigo → Recente.
    Números inferiores: resultados sorteados.
  </p>

</section>

<!-- TIMELINE -->

<section class="panel">

  <div class="panel-head">

    <h2>Timeline de vizinhos</h2>

    <small>15 últimos</small>

  </div>

  <div id="timeline"></div>

</section>

</main>

`;

if(
  typeof module==='object'&&
  module.exports
){

  module.exports={
    WHEEL,
    neighbors,
    terminalData,
    circularStep,
    detectBlock,
    analyzeHistory,
    bestHouse,
    numbersForTerminal,
    terminalNumbers,
    neighborTimeline
  };
}

if(typeof document!=='undefined'){

  if(document.body){

    install();

  }else{

    document.addEventListener(
      'DOMContentLoaded',
      install,
      {once:true}
    );
  }
}

})();
