
/* VITÓRIA RADAR V7
   GEOMETRIA DOS VIZINHOS FÍSICOS

   - Esquerdo amarelo
   - Direito azul
   - Separação alternada dos giros
   - Terminais dos vizinhos físicos
   - Geometria unificada em linha única
   - Inversão simultânea
   - Histórico e teclado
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

const POS=new Map(
  WHEEL.map((n,i)=>[n,i])
);

const KEY='vitoria-radar-v1';

const LEFT='#ffc45e';
const RIGHT='#60bdf0';

const WINDOWS=[
  6,8,10,14,20,30,40,50
];

const RED=new Set([
  1,3,5,7,9,12,14,16,18,19,
  21,23,25,27,30,32,34,36
]);

const SAMPLE=[
  20,7,33,14,23,8,31,5
];

const valid=n=>
  Number.isInteger(n)&&
  n>=0&&n<=36;

const validDirection=d=>
  d==='clockwise'||
  d==='counterclockwise';

const opposite=d=>
  d==='clockwise'
  ?'counterclockwise'
  :'clockwise';

const directionName=d=>
  d==='clockwise'
  ?'Horário'
  :'Anti-horário';

const color=n=>
  n===0?'zero':
  RED.has(n)?'red':'black';

const ball=n=>
  `<span class="ball ${color(n)}">${n}</span>`;

/* ===================================
   IMPORTAÇÃO DO HISTÓRICO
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

  const numbers=tokens.map(Number);

  return newest
    ?numbers.reverse()
    :numbers;
}

/* ===================================
   VIZINHOS FÍSICOS DA ROLETA

   Horário = próximo número.
   Anti-horário = número anterior.
=================================== */

function getNeighbor(number,direction){

  const index=POS.get(number);

  if(index===undefined){

    throw Error('Número inválido.');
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
   MOTOR GEOMÉTRICO

   Cada giro pertence a um sentido.

   Busca somente o vizinho físico
   correspondente ao sentido.

   O terminal utilizado é o terminal
   do vizinho, não do número sorteado.
=================================== */

function terminalData(
  history,
  firstDirection,
  leftDirection
){

  return history.map((number,index)=>{

    const direction=
      index%2===0
      ?firstDirection
      :opposite(firstDirection);

    const side=
      direction===leftDirection
      ?'left'
      :'right';

    const neighbor=getNeighbor(
      number,
      direction
    );

    return {

      index,

      number,

      neighbor,

      terminal:neighbor%10,

      direction,

      side,

      stroke:
        side==='left'
        ?LEFT
        :RIGHT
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

  if(old)old.remove();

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

  /* =================================
     ESTADO
  ================================= */

  let state={

    seed:[],

    manual:[],

    graphWindow:14,

    firstDirection:
      'clockwise',

    leftDirection:
      'counterclockwise'
  };

  const history=()=>
    state.seed.concat(
      state.manual
    );

  const rightDirection=()=>
    opposite(
      state.leftDirection
    );

  const status=text=>{

    $('status').textContent=text;
  };

  /* =================================
     RECUPERAÇÃO AUTOMÁTICA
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

        firstDirection:
          validDirection(
            saved.firstDirection
          )
          ?saved.firstDirection
          :'clockwise',

        leftDirection:
          validDirection(
            saved.leftDirection
          )
          ?saved.leftDirection
          :'counterclockwise'
      };
    }

  }catch(error){

    status(
      'Histórico anterior indisponível.'
    );
  }

  /* =================================
     SALVAMENTO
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

          ...state,

          rightDirection:
            rightDirection()
        })
      );

    }catch(error){

      warning='Sessão em memória.';
    }

    render();

    status(warning);
  }

  /* =================================
     GEOMETRIA DOS TERMINAIS

     INDIVIDUAL:
     Apenas os giros daquele sentido.

     UNIFICADA:
     Todos os giros em uma linha.

     Ponto = terminal do vizinho.
     Primeira linha = vizinho físico.
     Segunda linha = número sorteado.
  ================================= */

  function renderGraph(
    target,
    points,
    mode
  ){

    if(!points.length){

      $(target).innerHTML=`

        <div class="empty">
          Aguardando resultados
        </div>

      `;

      return;
    }

    const unified=
      mode==='unified';

    const width=
      unified?700:350;

    const height=
      unified?335:295;

    const padLeft=
      unified?32:23;

    const padRight=
      unified?23:17;

    const top=30;

    const bottom=
      unified?245:210;

    const x=i=>
      points.length===1
      ?width/2
      :padLeft+
        i*(width-padLeft-padRight)/
        (points.length-1);

    const y=t=>
      bottom-t*(bottom-top)/9;

    /* ESCALA 0 A 9 */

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
          opacity=".32"
        />

        <text
          x="${unified?9:5}"
          y="${y(t)+4}"
          font-size="${unified?13:11}"
          fill="#a49bb9"
        >${t}</text>

      `
    ).join('');

    /* GUIAS VERTICAIS */

    const guides=points.map(
      (p,i)=>`

        <line
          x1="${x(i)}"
          x2="${x(i)}"
          y1="${top}"
          y2="${bottom}"
          stroke="#655477"
          opacity=".17"
        />

      `
    ).join('');

    /* LINHA ÚNICA */

    const coords=points.map(
      (p,i)=>
        `${x(i)},${y(p.terminal)}`
    ).join(' ');

    const lineColor=
      unified
      ?'#b6aec8'
      :mode==='left'
      ?LEFT
      :RIGHT;

    /* PONTOS COLORIDOS */

    const marks=points.map(
      (p,i)=>{

        const latest=
          i===points.length-1;

        const fontSize=
          unified
          ?points.length>30
            ?13
            :18
          :points.length>20
            ?11
            :16;

        const numberSize=
          unified
          ?points.length>30
            ?11
            :15
          :points.length>20
            ?9
            :12;

        return `

          <g>

            <title>
              Sorteado: ${p.number}
              | Vizinho: ${p.neighbor}
              | Terminal: ${p.terminal}
              | ${directionName(p.direction)}
            </title>

            ${
              latest
              ?`

                <circle
                  cx="${x(i)}"
                  cy="${y(p.terminal)}"
                  r="${unified?11:9}"
                  fill="${p.stroke}"
                  opacity=".22"
                />

              `
              :''
            }

            <circle
              cx="${x(i)}"
              cy="${y(p.terminal)}"
              r="${unified?4.5:4}"
              fill="${p.stroke}"
            />

            <!-- TERMINAL DO VIZINHO -->

            <text
              x="${x(i)}"
              y="${y(p.terminal)-10}"
              text-anchor="middle"
              font-size="${fontSize}"
              font-weight="800"
              fill="${p.stroke}"
            >${p.terminal}</text>

            <!-- VIZINHO FÍSICO -->

            <text
              x="${x(i)}"
              y="${bottom+25}"
              text-anchor="middle"
              font-size="${numberSize}"
              font-weight="700"
              fill="${p.stroke}"
            >${p.neighbor}</text>

            <!-- NÚMERO SORTEADO -->

            <text
              x="${x(i)}"
              y="${bottom+48}"
              text-anchor="middle"
              font-size="${numberSize}"
              fill="#e1d9ef"
            >${p.number}</text>

          </g>

        `;
      }
    ).join('');

    const sequence=points.map(
      p=>`

        <span style="
          color:${p.stroke}
        ">
          ${p.terminal}
        </span>

      `
    ).join(
      '<span class="separator"> · </span>'
    );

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
          stroke="${lineColor}"
          stroke-width="${unified?2.8:3}"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        ${marks}

      </svg>

      <div class="sequence">
        ${sequence}
      </div>

    `;
  }

  /* =================================
     LINHA DO TEMPO
  ================================= */

  function renderTimeline(points){

    const recent=
      points.slice().reverse();

    $('timeline').innerHTML=

      recent.length

      ?recent.map((p,i)=>`

        <div
          class="timeline-item
          ${i===0?'newest':''}"
          style="
            border-color:${p.stroke}
          "
        >

          ${ball(p.number)}

          <small style="
            color:${p.stroke}
          ">

            ${
              p.direction==='clockwise'
              ?'↷'
              :'↶'
            }

            ${
              i===0
              ?'Atual'
              :i
            }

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
     ÚLTIMO TERMINAL DE CADA GRUPO
  ================================= */

  function renderLatest(
    side,
    points
  ){

    const latest=points.at(-1);

    $('last-'+side).textContent=
      latest?.terminal??'—';

    $('neighbor-'+side).textContent=
      latest
      ?'Vizinho: '+latest.neighbor
      :'—';

    $('number-'+side).textContent=
      latest
      ?'Sorteado: '+latest.number
      :'—';

    $('count-'+side).textContent=
      points.length+' giros';
  }

  /* =================================
     ATUALIZAÇÃO GERAL
  ================================= */

  function render(){

    const h=history();

    /*
      Classifica o histórico completo
      antes de recortar a janela.

      Mantém os sentidos estáveis
      quando entram novos números.
    */

    const allPoints=terminalData(
      h,
      state.firstDirection,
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
      rightDirection();

    $('first-direction').value=
      state.firstDirection;

    /* IDENTIFICAÇÃO DOS SENTIDOS */

    $('left-sense').textContent=
      directionName(
        state.leftDirection
      );

    $('right-sense').textContent=
      directionName(
        rightDirection()
      );

    /* LEGENDA UNIFICADA */

    $('unified-left').textContent=
      '● '+directionName(
        state.leftDirection
      );

    $('unified-right').textContent=
      '● '+directionName(
        rightDirection()
      );

    /* PRÓXIMO SENTIDO */

    const nextDirection=
      h.length%2===0
      ?state.firstDirection
      :opposite(
        state.firstDirection
      );

    const nextSide=
      nextDirection===
      state.leftDirection
      ?'left'
      :'right';

    $('next-direction').textContent=
      directionName(nextDirection);

    $('next-direction').style.color=
      nextSide==='left'
      ?LEFT
      :RIGHT;

    /* GRÁFICO ESQUERDO */

    renderGraph(
      'graph-left',
      leftPoints,
      'left'
    );

    /* GRÁFICO DIREITO */

    renderGraph(
      'graph-right',
      rightPoints,
      'right'
    );

    /* GRÁFICO UNIFICADO */

    renderGraph(
      'graph-unified',
      points,
      'unified'
    );

    renderLatest(
      'left',
      leftPoints
    );

    renderLatest(
      'right',
      rightPoints
    );

    renderTimeline(points);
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

      state.seed=[...SAMPLE];

      state.manual=[];

      state.firstDirection=
        'clockwise';

      state.leftDirection=
        'counterclockwise';

      commit();

      status(
        'Exemplo: 8 resultados.'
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
     QUANTIDADE DE GIROS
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
     SENTIDO ESQUERDO
  ================================= */

  $('left-direction').addEventListener(
    'change',
    ()=>{

      const direction=
        $('left-direction').value;

      if(validDirection(direction)){

        state.leftDirection=
          direction;

        commit();
      }
    }
  );

  /* =================================
     SENTIDO DIREITO
  ================================= */

  $('right-direction').addEventListener(
    'change',
    ()=>{

      const direction=
        $('right-direction').value;

      if(validDirection(direction)){

        state.leftDirection=
          opposite(direction);

        commit();
      }
    }
  );

  /* =================================
     REFERÊNCIA INICIAL DO HISTÓRICO
  ================================= */

  $('first-direction').addEventListener(
    'change',
    ()=>{

      const direction=
        $('first-direction').value;

      if(validDirection(direction)){

        state.firstDirection=
          direction;

        commit();
      }
    }
  );

  /* =================================
     INVERTER ESQUERDO E DIREITO

     Troca os grupos e as cores.

     Preserva o vizinho físico
     correspondente ao sentido
     de cada giro.
  ================================= */

  $('invert').addEventListener(
    'click',
    ()=>{

      state.leftDirection=
        opposite(
          state.leftDirection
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

  /* =================================
     FECHAR
  ================================= */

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

/* BOLAS */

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

/* RESULTADOS */

.stat-row{
  display:grid;
  grid-template-columns:
    1fr 1fr 1fr;
  gap:6px;
  margin-bottom:10px;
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

.stat-row .ball{
  width:35px;
  height:35px;
  font-size:16px;
}

#next-direction{
  font-size:13px;
  margin-top:12px;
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
  padding:4px;
  border:1px solid;
  border-radius:7px;
  background:#171124;
}

.timeline-item small{
  font-size:9px;
}

.timeline-item.newest{
  background:#392853;
  border-width:2px;
}

/* CONTROLES */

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

.reference-control{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:8px;
  padding:8px;
  background:#20192f;
  border-radius:8px;
  margin-bottom:10px;
}

.reference-control label{
  font-size:11px;
  color:#cbbde5;
}

#first-direction{
  font-size:11px;
  min-height:34px;
  padding:5px;
}

/* GEOMETRIAS INDIVIDUAIS */

.terminal-charts{
  display:grid;
  grid-template-columns:
    minmax(0,1fr)
    minmax(0,1fr);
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
  font-size:11px;
  font-weight:700;
  margin:5px 0;
}

#left-sense{
  color:#ffc45e;
}

#right-sense{
  color:#60bdf0;
}

.count{
  display:block;
  text-align:center;
  font-size:10px;
  margin-bottom:5px;
}

/* BOTÃO INVERTER */

#invert{
  width:100%;
  margin:10px 0;
  min-height:42px;
  font-size:13px;
  font-weight:700;
  background:#302344;
  border-color:#655087;
}

/* GEOMETRIA UNIFICADA */

.unified-card{
  background:#20192f;
  border:1px solid #443758;
  border-radius:10px;
  padding:10px 4px;
  margin-top:4px;
}

.unified-title{
  text-align:center;
  font-size:13px;
  font-weight:750;
  letter-spacing:.5px;
  margin:3px 0 10px;
}

.legend{
  display:flex;
  justify-content:center;
  align-items:center;
  flex-wrap:wrap;
  gap:16px;
  margin:5px 0;
  font-size:11px;
  font-weight:700;
}

#unified-left{
  color:#ffc45e;
}

#unified-right{
  color:#60bdf0;
}

/* SVG */

.terminal-svg{
  display:block;
  width:100%;
  height:auto;
}

.sequence{
  text-align:center;
  font-size:12px;
  font-weight:750;
  line-height:1.8;
  padding:8px 3px;
  border-top:1px solid #39304e;
  overflow-wrap:anywhere;
}

.separator{
  color:#766987;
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

#last-left,
#neighbor-left{
  color:#ffc45e;
}

#last-right,
#neighbor-right{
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

/* CELULAR */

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

  .stat-row small{
    font-size:9px;
  }

  #next-direction{
    font-size:11px;
  }
}

</style>

<main>

<header>

  <div>

    <h1>
      Vitória <span>Radar V7</span>
    </h1>

    <p>
      Geometria dos vizinhos físicos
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

  <!-- RESULTADO ATUAL -->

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

      <small>Próximo sentido</small>

      <strong id="next-direction">
        —
      </strong>

    </div>

  </div>

  <!-- TECLADO -->

  <div
    id="keys"
    class="keys"
  ></div>

</section>

<!-- LINHA DO TEMPO -->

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

      <option value="40">
        40 giros
      </option>

      <option value="50">
        50 giros
      </option>

    </select>

  </div>

  <!-- REFERÊNCIA INICIAL -->

  <div class="reference-control">

    <label for="first-direction">
      Sentido do giro mais antigo
    </label>

    <select id="first-direction">

      <option value="clockwise">
        ↷ Horário
      </option>

      <option value="counterclockwise">
        ↶ Anti-horário
      </option>

    </select>

  </div>

  <!-- GEOMETRIAS INDIVIDUAIS -->

  <div class="terminal-charts">

    <!-- ESQUERDO AMARELO -->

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

      <small
        id="count-left"
        class="count"
      ></small>

      <div id="graph-left"></div>

      <div class="latest-terminal">

        <small>Último terminal</small>

        <strong id="last-left">
          —
        </strong>

        <small id="neighbor-left"></small>

        <small id="number-left"></small>

      </div>

    </div>

    <!-- DIREITO AZUL -->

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

      <small
        id="count-right"
        class="count"
      ></small>

      <div id="graph-right"></div>

      <div class="latest-terminal">

        <small>Último terminal</small>

        <strong id="last-right">
          —
        </strong>

        <small id="neighbor-right"></small>

        <small id="number-right"></small>

      </div>

    </div>

  </div>

  <!-- INVERSÃO -->

  <button id="invert">
    ↔ Inverter esquerdo e direito
  </button>

  <!-- GEOMETRIA UNIFICADA -->

  <div class="unified-card">

    <div class="unified-title">
      GEOMETRIA UNIFICADA
    </div>

    <div class="legend">

      <span id="unified-left"></span>

      <span id="unified-right"></span>

    </div>

    <div id="graph-unified"></div>

  </div>

  <p class="note">

    Antigo → Recente.<br>

    Pontos: terminais dos vizinhos físicos.<br>

    Primeira linha inferior: vizinhos.<br>

    Segunda linha inferior: sorteados.<br>

    Amarelo = esquerdo.<br>

    Azul = direito.

  </p>

</section>

</main>

`;

/* ===================================
   INICIALIZAÇÃO
=================================== */

if(
  typeof module==='object'&&
  module.exports
){

  module.exports={
    WHEEL,
    parse,
    getNeighbor,
    terminalData,
    opposite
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
