
/* VITÓRIA RADAR V5
   GEOMETRIA PURA DOS TERMINAIS

   - Importação de histórico
   - Teclado 0 a 36
   - Linha do tempo dos resultados
   - Geometria esquerda
   - Geometria direita
   - Sentido horário independente
   - Sentido anti-horário independente
   - Salvamento automático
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

const WINDOWS=[
  6,8,10,14,20,30
];

const valid=n=>
  Number.isInteger(n)&&
  n>=0&&n<=36;

const validDirection=d=>
  d==='clockwise'||
  d==='counterclockwise';

const color=n=>
  n===0?'zero':
  RED.has(n)?'red':'black';

const ball=n=>
  `<span class="ball ${color(n)}">${n}</span>`;

/* ===================================
   IMPORTAÇÃO
=================================== */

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

  const result=tokens.map(Number);

  return newest
    ?result.reverse()
    :result;
}

/* ===================================
   VIZINHO POR SENTIDO DA ROLETA

   Horário:
   próximo número na roda.

   Anti-horário:
   número anterior na roda.
=================================== */

function getNeighbor(
  number,
  direction
){

  const index=POS.get(number);

  if(index===undefined){

    throw Error(
      'Número inválido.'
    );
  }

  const step=
    direction==='clockwise'
    ?1
    :-1;

  return WHEEL[
    (index+step+37)%37
  ];
}

/* ===================================
   GEOMETRIA INDEPENDENTE

   Cada lado pode utilizar qualquer
   um dos dois sentidos físicos.
=================================== */

function terminalData(
  history,
  leftDirection,
  rightDirection
){

  return history.map(number=>{

    const left=getNeighbor(
      number,
      leftDirection
    );

    const right=getNeighbor(
      number,
      rightDirection
    );

    return {
      number,
      left,
      right,
      leftTerminal:left%10,
      rightTerminal:right%10
    };
  });
}

/* ===================================
   INSTALAÇÃO
=================================== */

function install(){

  const old=document.getElementById(
    'vitoria-radar'
  );

  if(old){

    old.remove();
  }

  const host=
    document.createElement('div');

  host.id='vitoria-radar';

  const root=host.attachShadow({
    mode:'open'
  });

  root.innerHTML=VIEW;

  document.body.appendChild(host);

  const $=id=>
    root.getElementById(id);

  let state={

    seed:[],

    manual:[],

    graphWindow:14,

    leftDirection:
      'counterclockwise',

    rightDirection:
      'clockwise'
  };

  const history=()=>
    state.seed.concat(
      state.manual
    );

  const status=text=>{

    $('status').textContent=text;
  };

  /* =================================
     RECUPERAÇÃO DO HISTÓRICO
  ================================= */

  try{

    const saved=JSON.parse(
      localStorage.getItem(KEY)||
      'null'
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
          WINDOWS.includes(
            saved.graphWindow
          )
          ?saved.graphWindow
          :14,

        leftDirection:
          validDirection(
            saved.leftDirection
          )
          ?saved.leftDirection
          :'counterclockwise',

        rightDirection:
          validDirection(
            saved.rightDirection
          )
          ?saved.rightDirection
          :'clockwise'
      };
    }

  }catch(error){

    status(
      'Histórico anterior indisponível.'
    );
  }

  /* =================================
     SALVAMENTO AUTOMÁTICO
  ================================= */

  function commit(){

    let warning='';

    try{

      const old=JSON.parse(
        localStorage.getItem(KEY)||
        '{}'
      );

      localStorage.setItem(
        KEY,
        JSON.stringify({
          ...old,
          ...state
        })
      );

    }catch(error){

      warning=
        'Sessão em memória.';
    }

    render();

    status(warning);
  }

  /* =================================
     GRÁFICO DOS TERMINAIS
  ================================= */

  function renderGraph(
    target,
    points,
    side
  ){

    if(!points.length){

      $(target).innerHTML=`

        <div class="empty">
          Aguardando histórico
        </div>

      `;

      return;
    }

    const stroke=
      side==='left'
      ?LEFT
      :RIGHT;

    const field=
      side==='left'
      ?'leftTerminal'
      :'rightTerminal';

    const width=350;
    const height=265;

    const padLeft=23;
    const padRight=17;

    const top=28;
    const bottom=210;

    const x=i=>
      points.length===1
      ?width/2
      :padLeft+
        i*(width-padLeft-padRight)/
        (points.length-1);

    const y=t=>
      bottom-t*(bottom-top)/9;

    /* Linhas horizontais 0 a 9 */

    const grid=Array.from(
      {length:10},
      (_,t)=>`

        <line
          x1="${padLeft}"
          x2="${width-padRight}"
          y1="${y(t)}"
          y2="${y(t)}"
          stroke="#655477"
          stroke-width="1"
          opacity=".28"
        />

        <text
          x="7"
          y="${y(t)+4}"
          font-size="11"
          fill="#a49bb9"
        >${t}</text>

      `
    ).join('');

    /* Linhas verticais dos giros */

    const guides=points.map(
      (p,i)=>`

        <line
          x1="${x(i)}"
          x2="${x(i)}"
          y1="${top}"
          y2="${bottom}"
          stroke="#655477"
          opacity=".14"
        />

      `
    ).join('');

    /* Linha geométrica */

    const coords=points.map(
      (p,i)=>
        `${x(i)},${y(p[field])}`
    ).join(' ');

    /* Pontos e resultados */

    const marks=points.map(
      (p,i)=>{

        const latest=
          i===points.length-1;

        const fontSize=
          points.length>20
          ?11
          :points.length>14
          ?13
          :16;

        return `

          <g>

            <title>
              Resultado: ${p.number}
              | Vizinho: ${p[side]}
              | Terminal: ${p[field]}
            </title>

            ${
              latest
              ?`

                <circle
                  cx="${x(i)}"
                  cy="${y(p[field])}"
                  r="10"
                  fill="${stroke}"
                  opacity=".20"
                />

              `
              :''
            }

            <circle
              cx="${x(i)}"
              cy="${y(p[field])}"
              r="${latest?5.5:3.5}"
              fill="${stroke}"
            />

            <text
              x="${x(i)}"
              y="${y(p[field])-9}"
              text-anchor="middle"
              font-size="${fontSize}"
              font-weight="700"
              fill="${stroke}"
            >${p[field]}</text>

            <text
              x="${x(i)}"
              y="232"
              text-anchor="middle"
              font-size="${
                points.length>20?9:11
              }"
              fill="${stroke}"
            >${p[side]}</text>

            <text
              x="${x(i)}"
              y="253"
              text-anchor="middle"
              font-size="${
                points.length>20?9:12
              }"
              fill="#e1d9ef"
            >${p.number}</text>

          </g>

        `;
      }
    ).join('');

    $(target).innerHTML=`

      <svg
        class="terminal-svg"
        viewBox="0 0 ${width} ${height}"
      >

        ${grid}

        ${guides}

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

        ${points.map(
          p=>p[field]
        ).join(' · ')}

      </div>

    `;
  }

  /* =================================
     LINHA DO TEMPO

     Somente números sorteados.
     Mais recente primeiro.
  ================================= */

  function renderTimeline(h){

    const recent=h
      .slice(-state.graphWindow)
      .reverse();

    $('timeline').innerHTML=

      recent.length

      ?recent.map((n,i)=>`

        <div class="timeline-item
          ${i===0?'newest':''}">

          ${ball(n)}

          <small>
            ${i===0?'Atual':i}
          </small>

        </div>

      `).join('')

      :`

        <div class="empty">
          Nenhum resultado inserido.
        </div>

      `;
  }

  /* =================================
     ATUALIZAÇÃO GERAL
  ================================= */

  function render(){

    const h=history();

    const points=terminalData(
      h.slice(-state.graphWindow),
      state.leftDirection,
      state.rightDirection
    );

    $('total').textContent=
      h.length;

    $('last').innerHTML=
      h.length
      ?ball(h.at(-1))
      :'—';

    $('undo').disabled=
      !state.manual.length;

    $('graph-window').value=
      String(state.graphWindow);

    $('left-direction').value=
      state.leftDirection;

    $('right-direction').value=
      state.rightDirection;

    renderGraph(
      'graph-left',
      points,
      'left'
    );

    renderGraph(
      'graph-right',
      points,
      'right'
    );

    const latest=points.at(-1);

    $('last-left').textContent=
      latest?.leftTerminal??'—';

    $('last-right').textContent=
      latest?.rightTerminal??'—';

    $('neighbor-left').textContent=
      latest
      ?'Vizinho '+latest.left
      :'—';

    $('neighbor-right').textContent=
      latest
      ?'Vizinho '+latest.right
      :'—';

    $('left-sense').textContent=
      state.leftDirection==='clockwise'
      ?'↷ Sentido horário'
      :'↶ Sentido anti-horário';

    $('right-sense').textContent=
      state.rightDirection==='clockwise'
      ?'↷ Sentido horário'
      :'↶ Sentido anti-horário';

    renderTimeline(h);
  }

  /* =================================
     TECLADO 0 A 36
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
     IMPORTAR HISTÓRICO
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
          ' resultados importados.'
        );

      }catch(error){

        status(error.message);
      }
    }
  );

  /* =================================
     EXEMPLO
  ================================= */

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

      status(
        'Exemplo: 72 resultados.'
      );
    }
  );

  /* =================================
     APAGAR ÚLTIMO
  ================================= */

  $('undo').addEventListener(
    'click',
    ()=>{

      if(state.manual.length){

        state.manual.pop();

        commit();
      }
    }
  );

  /* =================================
     QUANTIDADE DE GIROS VISÍVEIS
  ================================= */

  $('graph-window').addEventListener(
    'change',
    ()=>{

      const value=Number(
        $('graph-window').value
      );

      if(WINDOWS.includes(value)){

        state.graphWindow=value;

        commit();
      }
    }
  );

  /* =================================
     SENTIDO DO LADO ESQUERDO
  ================================= */

  $('left-direction').addEventListener(
    'change',
    ()=>{

      const direction=
        $('left-direction').value;

      if(validDirection(direction)){

        state.leftDirection=direction;

        commit();
      }
    }
  );

  /* =================================
     SENTIDO DO LADO DIREITO
  ================================= */

  $('right-direction').addEventListener(
    'change',
    ()=>{

      const direction=
        $('right-direction').value;

      if(validDirection(direction)){

        state.rightDirection=direction;

        commit();
      }
    }
  );

  /* =================================
     INVERTER OS DOIS SENTIDOS
  ================================= */

  $('invert').addEventListener(
    'click',
    ()=>{

      const invert=d=>
        d==='clockwise'
        ?'counterclockwise'
        :'clockwise';

      state.leftDirection=invert(
        state.leftDirection
      );

      state.rightDirection=invert(
        state.rightDirection
      );

      commit();
    }
  );

  /* =================================
     COPIAR HISTÓRICO
  ================================= */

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

        status(
          'Histórico copiado.'
        );

      }catch(error){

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
  max-width:950px;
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
  margin:5px 0 10px;
  font-size:12px;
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
  min-height:18px;
  font-size:11px;
  color:#d5b9ff;
  margin:7px 0;
}

.ball{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:29px;
  height:29px;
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

/* TECLADO */

.keys{
  display:grid;
  grid-template-columns:
    repeat(7,minmax(0,1fr));
  gap:5px;
  margin-top:10px;
}

.keys button{
  padding:5px 0;
  min-height:42px;
  font-size:15px;
  font-weight:700;
}

/* RESULTADO ATUAL */

.stat-row{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:8px;
  margin-bottom:10px;
}

.stat-row>div{
  padding:8px;
  text-align:center;
  background:#20192f;
  border-radius:8px;
}

.stat-row strong{
  display:block;
  font-size:24px;
  margin-top:4px;
}

.stat-row .ball{
  width:35px;
  height:35px;
  font-size:16px;
}

/* LINHA DO TEMPO */

.timeline{
  display:flex;
  flex-wrap:wrap;
  gap:5px;
  padding:6px 0;
}

.timeline-item{
  display:flex;
  flex-direction:column;
  align-items:center;
  gap:3px;
  padding:3px;
  border-radius:7px;
}

.timeline-item small{
  font-size:9px;
}

.timeline-item.newest{
  background:#392853;
  outline:1px solid #a88aff;
}

.timeline-item.newest small{
  color:#d7c3ff;
}

/* GEOMETRIA */

.terminal-charts{
  display:grid;
  grid-template-columns:
    minmax(0,1fr) minmax(0,1fr);
  gap:7px;
}

.terminal-card{
  min-width:0;
  background:#20192f;
  border:1px solid #39304e;
  border-radius:10px;
  padding:8px 4px;
  overflow:hidden;
}

.left-title{
  color:#ffc45e;
}

.right-title{
  color:#60bdf0;
}

/* SELETORES DE SENTIDO */

.direction-select{
  display:block;
  width:100%;
  min-height:37px;
  padding:7px 3px;
  font-size:11px;
  font-weight:700;
  text-align:center;
  margin-bottom:8px;
  background:#130f21;
}

#left-direction{
  color:#ffc45e;
  border-color:#99743b;
}

#right-direction{
  color:#60bdf0;
  border-color:#376e8c;
}

.sense-label{
  display:block;
  text-align:center;
  font-size:10px;
  margin:5px 0;
}

#left-sense{
  color:#ffc45e;
}

#right-sense{
  color:#60bdf0;
}

.graph-controls{
  display:flex;
  justify-content:space-between;
  align-items:center;
  flex-wrap:wrap;
  gap:7px;
  margin-bottom:10px;
}

#graph-window{
  min-height:34px;
  font-size:11px;
  padding:5px;
}

#invert{
  width:100%;
  margin-top:9px;
  min-height:36px;
  font-size:12px;
  background:#302344;
  border-color:#655087;
}

/* SVG */

.terminal-svg{
  display:block;
  width:100%;
  height:auto;
}

.sequence{
  text-align:center;
  font-size:11px;
  font-weight:650;
  line-height:1.8;
  padding:8px 3px;
  border-top:1px solid #39304e;
  overflow-wrap:anywhere;
}

.latest-terminal{
  text-align:center;
  padding:8px 0;
}

.latest-terminal small{
  display:block;
  font-size:10px;
}

.latest-terminal strong{
  display:block;
  font-size:30px;
  line-height:1.3;
}

#last-left{
  color:#ffc45e;
}

#last-right{
  color:#60bdf0;
}

.note{
  color:#a49bb9;
  font-size:10px;
  line-height:1.7;
  text-align:center;
  margin:8px 0 0;
}

.empty{
  color:#a49bb9;
  font-size:11px;
  text-align:center;
  padding:25px 4px;
}

@media(max-width:600px){

  main{
    padding:7px;
  }

  .panel{
    padding:9px;
  }

  .terminal-charts{
    gap:5px;
  }

  .terminal-card{
    padding:6px 2px;
  }

  .terminal-card h3{
    font-size:10px;
  }

  .direction-select{
    font-size:10px;
  }

  .sequence{
    font-size:10px;
  }

}

</style>

<main>

<header>

  <div>

    <h1>
      Vitória <span>Radar V5</span>
    </h1>

    <p>
      Geometria dos terminais
    </p>

  </div>

  <button id="close">
    Fechar
  </button>

</header>

<!-- IMPORTAÇÃO -->

<section class="panel">

  <div class="panel-head">

    <h2>Importar histórico</h2>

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

  <!-- RESULTADO -->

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

  <!-- TECLADO -->

  <div
    id="keys"
    class="keys"
  ></div>

</section>

<!-- LINHA DO TEMPO DOS RESULTADOS -->

<section class="panel">

  <div class="panel-head">

    <h2>Linha do tempo</h2>

    <small>Recente → Antigo</small>

  </div>

  <div
    id="timeline"
    class="timeline"
  ></div>

</section>

<!-- GEOMETRIA DOS TERMINAIS -->

<section class="panel">

  <div class="graph-controls">

    <h2>Geometria dos terminais</h2>

    <select id="graph-window">

      <option value="6">
        6 giros
      </option>

      <option value="8">
        8 giros
      </option>

      <option value="10">
        10 giros
      </option>

      <option value="14" selected>
        14 giros
      </option>

      <option value="20">
        20 giros
      </option>

      <option value="30">
        30 giros
      </option>

    </select>

  </div>

  <div class="terminal-charts">

    <!-- LADO ESQUERDO -->

    <div class="terminal-card">

      <h3 class="left-title">
        LADO ESQUERDO
      </h3>

      <select
        id="left-direction"
        class="direction-select"
      >

        <option value="counterclockwise">
          ↶ Anti-horário
        </option>

        <option value="clockwise">
          ↷ Horário
        </option>

      </select>

      <small
        id="left-sense"
        class="sense-label"
      ></small>

      <div id="graph-left"></div>

      <div class="latest-terminal">

        <small>Último terminal</small>

        <strong id="last-left">
          —
        </strong>

        <small id="neighbor-left"></small>

      </div>

    </div>

    <!-- LADO DIREITO -->

    <div class="terminal-card">

      <h3 class="right-title">
        LADO DIREITO
      </h3>

      <select
        id="right-direction"
        class="direction-select"
      >

        <option value="clockwise">
          ↷ Horário
        </option>

        <option value="counterclockwise">
          ↶ Anti-horário
        </option>

      </select>

      <small
        id="right-sense"
        class="sense-label"
      ></small>

      <div id="graph-right"></div>

      <div class="latest-terminal">

        <small>Último terminal</small>

        <strong id="last-right">
          —
        </strong>

        <small id="neighbor-right"></small>

      </div>

    </div>

  </div>

  <button id="invert">
    ↔ Inverter os dois sentidos
  </button>

  <p class="note">

    Gráficos: antigo → recente.<br>

    Pontos: terminais dos vizinhos.<br>

    Primeira linha inferior: vizinhos.<br>

    Segunda linha inferior: resultados sorteados.

  </p>

</section>

</main>

`;

if(
  typeof module==='object'&&
  module.exports
){

  module.exports={
    WHEEL,
    parse,
    getNeighbor,
    terminalData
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
