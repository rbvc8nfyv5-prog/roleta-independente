
/* =========================================
   VITÓRIA RADAR V8
   GEOMETRIA + ANÁLISE DE 5 SALTOS

   - Geometria esquerda
   - Geometria direita
   - Geometria unificada
   - Inversão de sentidos
   - Análise do 1º ao 5º vizinho
   - Dois terminais por salto
   - Todos os números dos terminais
   - Um vizinho físico de cada lado
   - GREEN / LOSS
   - Assertividade individual
   - Histórico automático
   - Sem antecipação de resultados
========================================= */

(()=>{
'use strict';

const KEY='vitoria-radar-v1';

const WHEEL=[
  0,32,15,19,4,21,2,25,17,34,
  6,27,13,36,11,30,8,23,10,5,
  24,16,33,1,20,14,31,9,22,18,
  29,7,28,12,35,3,26
];

const POS=new Map(
  WHEEL.map((n,i)=>[n,i])
);

const NUMBERS=Array.from(
  {length:37},(_,i)=>i
);

const LEFT='#ffc45e';
const RIGHT='#60bdf0';
const GREEN='#35ce83';
const LOSS='#ef5266';

const WINDOWS=[
  6,8,10,14,20,30,40,50
];

const RED=new Set([
  1,3,5,7,9,12,14,16,18,19,
  21,23,25,27,30,32,34,36
]);

const SAMPLE=[
  33,22,14,7,20,31,
  16,8,23,5,29,13,
  24,10,6,17,35,19
];

const valid=n=>
  Number.isInteger(n)&&
  n>=0&&n<=36;

const color=n=>
  n===0?'zero':
  RED.has(n)?'red':'black';

const ball=n=>
  `<span class="ball ${color(n)}">${n}</span>`;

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

/* =========================================
   IMPORTAÇÃO
========================================= */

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
      'Insira números de 0 a 36.'
    );
  }

  const numbers=tokens.map(Number);

  return newest
    ?numbers.reverse()
    :numbers;
}

/* =========================================
   GEOMETRIA FÍSICA DA RODA
========================================= */

function wheelNumber(number,step){

  const index=POS.get(number);

  if(index===undefined){

    throw Error('Número inválido.');
  }

  return WHEEL[
    ((index+step)%37+37)%37
  ];
}

function getNeighbor(number,direction){

  return wheelNumber(
    number,
    direction==='clockwise'?1:-1
  );
}

/* =========================================
   TODOS OS NÚMEROS DE UM TERMINAL

   Exemplo:
   Terminal 3 = 3,13,23,33
   Terminal 9 = 9,19,29
========================================= */

function terminalNumbers(terminal){

  return NUMBERS.filter(
    n=>n%10===terminal
  );
}

/* =========================================
   COBERTURA DE UM VIZINHO

   Número central
   Um vizinho esquerdo
   Um vizinho direito
========================================= */

function coverOneNeighbor(number){

  return [

    wheelNumber(number,-1),

    number,

    wheelNumber(number,1)

  ];
}

/* =========================================
   COBERTURA COMPLETA DO TERMINAL

   Todos os números do terminal,
   cada um com um vizinho de cada lado.
========================================= */

function terminalCoverage(terminal){

  const coverage=new Set();

  terminalNumbers(terminal)
    .forEach(number=>{

      coverOneNeighbor(number)
        .forEach(n=>coverage.add(n));

    });

  return [...coverage]
    .sort((a,b)=>a-b);
}

/* =========================================
   MOTOR DE SALTOS

   Exemplo:
   Base 33
   Salto 5

   Esquerdo = 23
   Direito = 9

   Terminais = 3 e 9

   Cobertura:
   Todos os números dos terminais
   3 e 9 com um vizinho físico
   de cada lado.
========================================= */

function buildJump(number,distance){

  const left=wheelNumber(
    number,-distance
  );

  const right=wheelNumber(
    number,distance
  );

  const leftTerminal=left%10;

  const rightTerminal=right%10;

  const terminals=[
    ...new Set([
      leftTerminal,
      rightTerminal
    ])
  ];

  const coverage=new Set();

  terminals.forEach(terminal=>{

    terminalCoverage(terminal)
      .forEach(n=>coverage.add(n));

  });

  return {

    base:number,

    distance,

    left,

    right,

    leftTerminal,

    rightTerminal,

    terminals,

    coverage:[...coverage]
      .sort((a,b)=>a-b),

    count:coverage.size

  };
}

/* =========================================
   TESTE HISTÓRICO

   Cada resultado gera cinco coberturas.

   O resultado seguinte confirma
   GREEN ou LOSS.

   O último resultado fica pendente.

   Nenhum resultado futuro participa
   da construção da cobertura.
========================================= */

function analyzeJumps(history){

  const results=[];

  for(let distance=1;distance<=5;distance++){

    const timeline=[];

    let greens=0;
    let losses=0;
    let totalCoverage=0;

    for(let i=0;i<history.length-1;i++){

      const base=history[i];

      const result=history[i+1];

      const projection=buildJump(
        base,distance
      );

      const hit=
        projection.coverage.includes(
          result
        );

      if(hit){

        greens++;

      }else{

        losses++;
      }

      totalCoverage+=projection.count;

      timeline.push({

        index:i+1,

        base,

        result,

        distance,

        left:projection.left,

        right:projection.right,

        terminals:projection.terminals,

        coverage:projection.coverage,

        count:projection.count,

        hit,

        status:hit?'GREEN':'LOSS'

      });
    }

    const total=greens+losses;

    const accuracy=total
      ?greens/total*100
      :0;

    const averageCoverage=total
      ?totalCoverage/total
      :0;

    const expectedAccuracy=
      averageCoverage/37*100;

    const pending=history.length
      ?buildJump(
        history[history.length-1],
        distance
      )
      :null;

    results.push({

      distance,

      greens,

      losses,

      total,

      accuracy,

      averageCoverage,

      expectedAccuracy,

      difference:
        accuracy-expectedAccuracy,

      timeline,

      pending

    });
  }

  return results;
}

/* =========================================
   MOTOR GEOMÉTRICO ORIGINAL

   Cada giro pertence a um sentido.

   O gráfico utiliza o terminal
   do vizinho físico correspondente.
========================================= */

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
      number,direction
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

/* =========================================
   INSTALAÇÃO
========================================= */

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

  let state={

    seed:[],

    manual:[],

    graphWindow:14,

    firstDirection:'clockwise',

    leftDirection:'counterclockwise'

  };

  const history=()=>
    state.seed.concat(state.manual);

  const rightDirection=()=>
    opposite(state.leftDirection);

  const status=text=>{

    $('status').textContent=text;
  };

  /* RECUPERAÇÃO */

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

  /* SALVAMENTO */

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

  /* =====================================
     LINHA DO TEMPO ORIGINAL
  ===================================== */

  function renderTimeline(points){

    const recent=
      points.slice().reverse();

    $('timeline').innerHTML=

      recent.length

      ?recent.map((p,i)=>`

        <div
          class="timeline-item
          ${i===0?'newest':''}"
          style="border-color:${p.stroke}"
        >

          ${ball(p.number)}

          <small style="color:${p.stroke}">

            ${
              p.direction==='clockwise'
              ?'↷'
              :'↶'
            }

            ${i===0?'Atual':i}

          </small>

        </div>

      `).join('')

      :'<div class="empty">Sem histórico.</div>';
  }

  /* =====================================
     CINCO LINHAS DO TEMPO

     Colunas alinhadas com os giros.

     Cada linha registra o resultado
     independente daquele salto.
  ===================================== */

  function renderJumpTimeline(
    h,
    analysis
  ){

    if(!h.length){

      $('jump-timeline').innerHTML=`

        <div class="empty">
          Importe o histórico.
        </div>

      `;

      return;
    }

    const start=Math.max(
      0,h.length-state.graphWindow
    );

    const indexes=[];

    for(let i=h.length-1;i>=start;i--){

      indexes.push(i);
    }

    const header=indexes.map(i=>`

      <div class="jump-number">

        ${ball(h[i])}

      </div>

    `).join('');

    const rows=analysis.map(item=>{

      const lookup=new Map(
        item.timeline.map(
          entry=>[entry.index,entry]
        )
      );

      const cells=indexes.map(i=>{

        const entry=lookup.get(i);

        if(!entry){

          return `

            <div class="jump-cell neutral">
              —
            </div>

          `;
        }

        return `

          <div

            class="jump-cell
            ${entry.hit?'hit':'miss'}"

            title="
              Base: ${entry.base}
              Resultado: ${entry.result}
              Terminais: ${entry.terminals.join(' e ')}
              Cobertura: ${entry.count}
              ${entry.status}
            "

          >

            ${entry.hit?'G':'L'}

          </div>

        `;

      }).join('');

      return `

        <div class="jump-row">

          <div class="jump-label">

            <strong>
              ${item.distance}º vizinho
            </strong>

            <small>
              ${
                item.total
                ?item.accuracy.toFixed(1)+'%'
                :'—'
              }
            </small>

          </div>

          ${cells}

        </div>

      `;

    }).join('');

    $('jump-timeline').innerHTML=`

      <div class="jump-scroll">

        <div class="jump-grid">

          <div class="jump-row">

            <div class="jump-label">
              Resultado
            </div>

            ${header}

          </div>

          ${rows}

        </div>

      </div>

      <div class="jump-legend">

        <span class="green-text">
          ● GREEN
        </span>

        <span class="loss-text">
          ● LOSS
        </span>

        <span>
          — Sem giro anterior
        </span>

      </div>

    `;
  }

  /* =====================================
     RESUMO DOS CINCO SALTOS
  ===================================== */

  function renderJumpStats(analysis){

    $('jump-stats').innerHTML=

      analysis.map(item=>`

        <div class="jump-stat">

          <div class="jump-stat-head">

            <strong>
              ${item.distance}º VIZINHO
            </strong>

            <strong class="accuracy">

              ${
                item.total
                ?item.accuracy.toFixed(1)+'%'
                :'—'
              }

            </strong>

          </div>

          <div class="progress">

            <div
              class="progress-green"
              style="
                width:${item.accuracy}%
              "
            ></div>

          </div>

          <div class="jump-counts">

            <span class="green-text">
              GREEN ${item.greens}
            </span>

            <span class="loss-text">
              LOSS ${item.losses}
            </span>

          </div>

          <div class="coverage-info">

            Média:
            ${item.averageCoverage.toFixed(1)}
            números cobertos

          </div>

          <div class="coverage-info">

            Referência aleatória:
            ${
              item.total
              ?item.expectedAccuracy.toFixed(1)+'%'
              :'—'
            }

          </div>

          <div class="coverage-info">

            Diferença histórica:

            ${
              item.total
              ?(
                item.difference>=0?'+':''
              )+item.difference.toFixed(1)+' p.p.'
              :'—'
            }

          </div>

        </div>

      `).join('');
  }

  /* =====================================
     COBERTURAS DO ÚLTIMO RESULTADO

     Mostra a composição de cada salto
     sem classificar como acerto antes
     de sair o próximo resultado.
  ===================================== */

  function renderPending(analysis){

    $('pending').innerHTML=

      analysis.map(item=>{

        const p=item.pending;

        if(!p)return '';

        return `

          <details class="pending-card">

            <summary>

              <strong>
                ${p.distance}º vizinho
              </strong>

              <span class="terminal-pair">

                <span style="color:${LEFT}">
                  ${p.leftTerminal}
                </span>

                /

                <span style="color:${RIGHT}">
                  ${p.rightTerminal}
                </span>

              </span>

              <small>
                ${p.count} números
              </small>

            </summary>

            <div class="pending-body">

              <div class="pending-info">

                Base: ${p.base}

                |

                Esquerdo: ${p.left}

                |

                Direito: ${p.right}

              </div>

              <div class="pending-info">

                Terminais:
                ${p.terminals.join(' e ')}

              </div>

              <div class="coverage-balls">

                ${
                  p.coverage.map(ball).join('')
                }

              </div>

              <small>
                Aguardando próximo resultado.
              </small>

            </div>

          </details>

        `;

      }).join('');
  }

  /* =====================================
     GEOMETRIA ORIGINAL
  ===================================== */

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

    const unified=mode==='unified';

    const width=unified?700:350;

    const height=unified?335:295;

    const padLeft=unified?32:23;

    const padRight=unified?23:17;

    const top=30;

    const bottom=unified?245:210;

    const x=i=>

      points.length===1

      ?width/2

      :padLeft+
        i*(width-padLeft-padRight)/
        (points.length-1);

    const y=t=>
      bottom-t*(bottom-top)/9;

    const grid=Array.from(
      {length:10},
      (_,t)=>`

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
          font-size="${unified?13:11}"
          fill="#a49bb9"
        >${t}</text>

      `
    ).join('');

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

    const coords=points.map(
      (p,i)=>
        `${x(i)},${y(p.terminal)}`
    ).join(' ');

    const lineColor=

      unified?'#b6aec8':

      mode==='left'?LEFT:RIGHT;

    const marks=points.map(
      (p,i)=>{

        const fontSize=

          unified

          ?points.length>30?13:18

          :points.length>20?11:16;

        const numberSize=

          unified

          ?points.length>30?11:15

          :points.length>20?9:12;

        return `

          <g>

            <title>

              Sorteado: ${p.number}
              Vizinho: ${p.neighbor}
              Terminal: ${p.terminal}
              ${directionName(p.direction)}

            </title>

            ${
              i===points.length-1

              ?`

                <circle
                  cx="${x(i)}"
                  cy="${y(p.terminal)}"
                  r="10"
                  fill="${p.stroke}"
                  opacity=".22"
                />

              `

              :''
            }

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
              font-size="${fontSize}"
              font-weight="800"
              fill="${p.stroke}"
            >${p.terminal}</text>

            <text
              x="${x(i)}"
              y="${bottom+25}"
              text-anchor="middle"
              font-size="${numberSize}"
              font-weight="700"
              fill="${p.stroke}"
            >${p.neighbor}</text>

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

        <span style="color:${p.stroke}">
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
          stroke-width="2.8"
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

  /* =====================================
     ÚLTIMOS TERMINAIS
  ===================================== */

  function renderLatest(side,points){

    const latest=points[
      points.length-1
    ];

    $('last-'+side).textContent=
      latest?latest.terminal:'—';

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

  /* =====================================
     ATUALIZAÇÃO COMPLETA
  ===================================== */

  function render(){

    const h=history();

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

    const analysis=analyzeJumps(h);

    $('total').textContent=h.length;

    $('last').innerHTML=

      h.length

      ?ball(h[h.length-1])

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

    $('left-sense').textContent=
      directionName(
        state.leftDirection
      );

    $('right-sense').textContent=
      directionName(
        rightDirection()
      );

    $('unified-left').textContent=

      '● '+directionName(
        state.leftDirection
      );

    $('unified-right').textContent=

      '● '+directionName(
        rightDirection()
      );

    const nextDirection=

      h.length%2===0

      ?state.firstDirection

      :opposite(state.firstDirection);

    $('next-direction').textContent=
      directionName(nextDirection);

    $('next-direction').style.color=

      nextDirection===state.leftDirection

      ?LEFT:RIGHT;

    /* LINHA DO TEMPO ORIGINAL */

    renderTimeline(points);

    /* NOVAS CINCO LINHAS */

    renderJumpTimeline(h,analysis);

    /* ESTATÍSTICAS */

    renderJumpStats(analysis);

    /* COBERTURAS ATUAIS */

    renderPending(analysis);

    /* GEOMETRIA ESQUERDA */

    renderGraph(
      'graph-left',
      leftPoints,
      'left'
    );

    /* GEOMETRIA DIREITA */

    renderGraph(
      'graph-right',
      rightPoints,
      'right'
    );

    /* GEOMETRIA UNIFICADA */

    renderGraph(
      'graph-unified',
      points,
      'unified'
    );

    renderLatest(
      'left',leftPoints
    );

    renderLatest(
      'right',rightPoints
    );
  }

  /* =====================================
     TECLADO
  ===================================== */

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

  /* IMPORTAR */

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

  /* EXEMPLO */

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

      status('Exemplo carregado.');
    }
  );

  /* APAGAR ÚLTIMO */

  $('undo').addEventListener(
    'click',
    ()=>{

      if(state.manual.length){

        state.manual.pop();

        commit();
      }
    }
  );

  /* JANELA VISUAL */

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

  /* ESQUERDO */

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

  /* DIREITO */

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

  /* REFERÊNCIA INICIAL */

  $('first-direction').addEventListener(
    'change',
    ()=>{

      const direction=
        $('first-direction').value;

      if(validDirection(direction)){

        state.firstDirection=direction;

        commit();
      }
    }
  );

  /* INVERTER */

  $('invert').addEventListener(
    'click',
    ()=>{

      state.leftDirection=
        opposite(state.leftDirection);

      commit();
    }
  );

  /* COPIAR HISTÓRICO */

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

      }catch(error){

        status(
          'Histórico selecionado para copiar.'
        );
      }
    }
  );

  /* FECHAR */

  $('close').addEventListener(
    'click',
    ()=>host.remove()
  );

  render();
}

/* =========================================
   INTERFACE
========================================= */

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
}

h1 span{
  color:#a88aff;
}

h2{
  margin:0;
  font-size:12px;
  letter-spacing:.7px;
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
  grid-template-columns:1fr 1fr 1fr;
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

/* LINHA DO TEMPO ORIGINAL */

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

/* CINCO LINHAS DO TEMPO */

.jump-scroll{
  overflow-x:auto;
  padding-bottom:8px;
}

.jump-grid{
  width:max-content;
  min-width:100%;
}

.jump-row{

  display:flex;
  align-items:center;
  gap:4px;
  margin-bottom:5px;

}

.jump-label{

  position:sticky;
  left:0;
  z-index:2;
  flex:0 0 94px;
  min-height:35px;
  padding:5px;
  background:#20192f;
  border-radius:5px;
  font-size:10px;

}

.jump-label strong,
.jump-label small{
  display:block;
}

.jump-label small{
  font-size:10px;
  color:#cbbde5;
}

.jump-number{

  flex:0 0 31px;
  text-align:center;

}

.jump-number .ball{
  width:28px;
  height:28px;
}

.jump-cell{

  flex:0 0 31px;
  height:32px;
  display:flex;
  align-items:center;
  justify-content:center;
  border-radius:5px;
  font-size:13px;
  font-weight:800;

}

.jump-cell.hit{
  background:#125337;
  border:1px solid #35ce83;
  color:#7ef4b5;
}

.jump-cell.miss{
  background:#612435;
  border:1px solid #ef5266;
  color:#ff9ba8;
}

.jump-cell.neutral{
  background:#292238;
  color:#a49bb9;
}

.jump-legend{

  display:flex;
  justify-content:center;
  flex-wrap:wrap;
  gap:12px;
  font-size:10px;
  color:#a49bb9;
  margin-top:10px;

}

.green-text{
  color:#35ce83;
}

.loss-text{
  color:#ef5266;
}

/* ESTATÍSTICAS */

.jump-stats{

  display:grid;
  grid-template-columns:
    repeat(auto-fit,minmax(145px,1fr));
  gap:7px;
  margin-top:10px;

}

.jump-stat{

  padding:10px;
  background:#20192f;
  border:1px solid #39304e;
  border-radius:9px;

}

.jump-stat-head{

  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:5px;
  font-size:10px;

}

.accuracy{
  color:#eeeafa;
  font-size:17px;
}

.progress{

  height:7px;
  background:#612435;
  border-radius:8px;
  overflow:hidden;
  margin:9px 0;

}

.progress-green{
  height:100%;
  background:#35ce83;
}

.jump-counts{

  display:flex;
  justify-content:space-between;
  gap:5px;
  font-size:10px;
  font-weight:700;

}

.coverage-info{

  font-size:10px;
  color:#b7aacd;
  margin-top:5px;

}

/* COBERTURAS */

.pending-card{

  background:#20192f;
  border:1px solid #39304e;
  border-radius:8px;
  margin-bottom:6px;

}

.pending-card summary{

  cursor:pointer;
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:7px;
  padding:10px;
  font-size:11px;

}

.terminal-pair{
  font-size:21px;
  font-weight:800;
}

.pending-body{
  padding:10px;
  border-top:1px solid #39304e;
}

.pending-info{
  color:#cbbde5;
  font-size:11px;
  margin-bottom:7px;
}

.coverage-balls{
  display:flex;
  flex-wrap:wrap;
  gap:4px;
  margin:10px 0;
}

/* CONTROLES DA GEOMETRIA */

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

/* GRÁFICOS INDIVIDUAIS */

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

  .jump-label{
    flex-basis:85px;
  }

}

</style>

<main>

<header>

  <div>

    <h1>
      Vitória <span>Radar V8</span>
    </h1>

    <p>
      Geometria + cinco saltos físicos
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

  <div id="keys" class="keys"></div>

</section>

<!-- LINHA DO TEMPO ORIGINAL -->

<section class="panel">

  <div class="panel-head">

    <h2>Linha do tempo</h2>

    <small>Recente → Antigo</small>

  </div>

  <div id="timeline" class="timeline"></div>

</section>

<!-- NOVA LINHA DO TEMPO -->

<section class="panel">

  <div class="panel-head">

    <h2>Linha do tempo dos vizinhos</h2>

    <small>1º ao 5º</small>

  </div>

  <div id="jump-timeline"></div>

  <div class="jump-stats" id="jump-stats">
  </div>

  <p class="note">

    Dois terminais por salto.
    Todos os números dos terminais
    com um vizinho de cada lado.
    Estatísticas do histórico completo.

  </p>

</section>

<!-- COBERTURAS ATUAIS -->

<section class="panel">

  <div class="panel-head">

    <h2>Terminais por salto</h2>

    <small>Último resultado</small>

  </div>

  <div id="pending"></div>

</section>

<!-- GEOMETRIA ORIGINAL -->

<section class="panel">

  <div class="graph-controls">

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

      <option value="40">40 giros</option>

      <option value="50">50 giros</option>

    </select>

  </div>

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

  <div class="terminal-charts">

    <!-- ESQUERDO -->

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

        <strong id="last-left">—</strong>

        <small id="neighbor-left"></small>

        <small id="number-left"></small>

      </div>

    </div>

    <!-- DIREITO -->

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

        <strong id="last-right">—</strong>

        <small id="neighbor-right"></small>

        <small id="number-right"></small>

      </div>

    </div>

  </div>

  <button id="invert">

    ↔ Inverter esquerdo e direito

  </button>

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

    Pontos: terminais dos vizinhos físicos.
    Primeira linha inferior: vizinhos.
    Segunda linha inferior: sorteados.
    Amarelo = esquerdo.
    Azul = direito.

  </p>

</section>

</main>

`;

/* =========================================
   INICIALIZAÇÃO
========================================= */

if(
  typeof module==='object'&&
  module.exports
){

  module.exports={

    WHEEL,

    parse,

    wheelNumber,

    getNeighbor,

    terminalNumbers,

    terminalCoverage,

    coverOneNeighbor,

    buildJump,

    analyzeJumps,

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
