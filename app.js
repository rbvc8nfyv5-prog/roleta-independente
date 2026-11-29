
/* VITÓRIA RADAR V3
   GEOMETRIA DE BLOCOS
   Pares e ímpares
   Saltos 2 e 4
   Continuidade e retorno
   Geometria bilateral e unificada
*/

(() => {
  'use strict';

  const WHEEL = [
    0,32,15,19,4,21,2,25,17,34,
    6,27,13,36,11,30,8,23,10,5,
    24,16,33,1,20,14,31,9,22,18,
    29,7,28,12,35,3,26
  ];

  const RED = new Set([
    1,3,5,7,9,12,14,16,18,19,
    21,23,25,27,30,32,34,36
  ]);

  const POS = new Map(
    WHEEL.map((n,i)=>[n,i])
  );

  const LEFT = '#ffc45e';
  const RIGHT = '#60bdf0';

  const SAMPLE = [
    15,16,33,7,27,24,3,0,9,20
  ];

  const valid = n =>
    Number.isInteger(n) &&
    n >= 0 && n <= 36;

  const mod10 = n =>
    ((n % 10) + 10) % 10;

  const color = n =>
    n === 0
    ? 'zero'
    : RED.has(n)
    ? 'red'
    : 'black';

  function parse(text,newest=false){

    const tokens=text.trim()
      .split(/[\s,;|]+/)
      .filter(Boolean);

    if(
      !tokens.length ||
      tokens.length>200 ||
      tokens.some(t=>
        !/^\d{1,2}$/.test(t) ||
        !valid(Number(t))
      )
    ){
      throw Error(
        'Cole de 1 a 200 números de 0 a 36.'
      );
    }

    const result=tokens.map(Number);

    return newest
      ? result.reverse()
      : result;
  }

  function neighbors(n){

    const i=POS.get(n);

    if(i===undefined){
      throw Error('Número inválido.');
    }

    return {
      number:n,
      left:WHEEL[(i+36)%37],
      right:WHEEL[(i+1)%37]
    };
  }

  function terminalData(history,limit=14){

    return history.slice(-limit).map(n=>{

      const p=neighbors(n);

      return {
        number:n,
        left:p.left,
        right:p.right,
        leftTerminal:p.left%10,
        rightTerminal:p.right%10
      };
    });
  }

  /* =====================================
     MOTOR GEOMÉTRICO DE BLOCOS
  ===================================== */

  function circularStep(a,b){

    const delta=mod10(b-a);

    if(delta===2)return 2;
    if(delta===4)return 4;
    if(delta===6)return -4;
    if(delta===8)return -2;

    return null;
  }

  function detectBlock(values){

    if(values.length<2){
      return null;
    }

    const end=values.length-1;

    const a=values[end-1];
    const b=values[end];

    if(a%2!==b%2 || a===b){
      return null;
    }

    const step=circularStep(a,b);

    if(step===null){
      return null;
    }

    let start=end-1;

    while(start>0){

      const previous=values[start-1];
      const current=values[start];

      if(previous%2!==b%2){
        break;
      }

      if(
        mod10(previous+step)!==current
      ){
        break;
      }

      start--;
    }

    const block=values.slice(start);

    const first=block[0];
    const last=block.at(-1);

    const continuation=mod10(
      last+step
    );

    const returnTerminal=mod10(
      first-step
    );

    const targets=[
      ...new Set([
        continuation,
        returnTerminal
      ])
    ];

    return {
      block,
      start,
      end,
      length:block.length,
      step,
      jump:Math.abs(step),
      parity:b%2===0?'PAR':'ÍMPAR',
      direction:step>0
        ? 'CRESCENTE'
        : 'DECRESCENTE',
      continuation,
      returnTerminal,
      targets,
      confirmed:block.length>=3
    };
  }

  /* =====================================
     ANÁLISE DOS DOIS LADOS
  ===================================== */

  function analyzeGeometry(history){

    const points=terminalData(
      history,
      history.length
    );

    const leftValues=points.map(
      p=>p.leftTerminal
    );

    const rightValues=points.map(
      p=>p.rightTerminal
    );

    const left=detectBlock(leftValues);
    const right=detectBlock(rightValues);

    const commonTerminals=
      left && right
      ? left.targets.filter(
          t=>right.targets.includes(t)
        )
      : [];

    return {
      left,
      right,
      commonTerminals
    };
  }

  /* =====================================
     TIMELINE ORIGINAL
  ===================================== */

  function directionRuns(signs){

    const runs=[];

    let start=0;

    while(start<signs.length){

      if(!signs[start]){
        start++;
        continue;
      }

      let end=start+1;

      while(
        end<signs.length &&
        signs[end]===signs[start]
      ){
        end++;
      }

      runs.push({
        start,
        length:end-start,
        sign:signs[start]
      });

      start=end;
    }

    const current=
      runs[0]?.start===0
      ? runs[0]
      : {start:0,length:0,sign:0};

    const longest=runs.reduce(
      (best,run)=>
        run.length>best.length
        ? run
        : best,
      {start:0,length:0,sign:0}
    );

    return {
      runs,
      current,
      longest
    };
  }

  function neighborTimeline(
    history,
    limit=15
  ){

    const rows=history
      .slice(-limit)
      .reverse()
      .map(neighbors);

    rows.forEach((row,i)=>{

      row.leftSign=
        i+1<rows.length
        ? Math.sign(
            row.left-rows[i+1].left
          )
        : null;

      row.rightSign=
        i+1<rows.length
        ? Math.sign(
            row.right-rows[i+1].right
          )
        : null;
    });

    return {
      rows,
      left:directionRuns(
        rows.map(r=>r.leftSign)
      ),
      right:directionRuns(
        rows.map(r=>r.rightSign)
      )
    };
  }

  /* =====================================
     INSTALAÇÃO
  ===================================== */

  function install(){

    const id='vitoria-radar';

    const previous=
      document.getElementById(id);

    if(previous){
      previous.remove();
    }

    const host=
      document.createElement('div');

    host.id=id;
    host.tabIndex=-1;

    const root=host.attachShadow({
      mode:'open'
    });

    root.innerHTML=VIEW;

    document.body.appendChild(host);

    const $=name=>
      root.getElementById(name);

    const key='vitoria-radar-v1';

    let state={
      seed:[],
      manual:[],
      graphWindow:14
    };

    const history=()=>
      state.seed.concat(state.manual);

    const ball=n=>
      '<span class="ball '+
      color(n)+'">'+n+'</span>';

    const status=text=>{
      $('status').textContent=text;
    };

    const arrow=sign=>
      sign===null?''
      :sign>0?'↑'
      :sign<0?'↓':'=';

    const trend=run=>
      !run.length
      ? 'Sem sequência'
      : run.length+
        (run.sign>0?' subida':' descida')+
        (run.length===1?'':'s');

    /* =====================================
       QUADROS DE PADRÕES
    ===================================== */

    function renderPattern(
      target,
      pattern,
      side
    ){

      const stroke=
        side==='left'?LEFT:RIGHT;

      if(!pattern){

        $(target).innerHTML=
          '<div class="waiting">'+
          '<span class="waiting-dot"></span>'+
          '<b>AGUARDANDO BLOCO</b>'+
          '<small>Sem progressão compatível</small>'+
          '</div>';

        return;
      }

      const blockHTML=pattern.block
        .map(n=>
          '<span class="terminal-ball"'+
          ' style="color:'+stroke+
          ';border-color:'+stroke+'">'+
          n+'</span>'
        )
        .join(
          '<span class="block-arrow">→</span>'
        );

      $(target).innerHTML=

        '<div class="pattern-status">'+

        '<span class="pattern-tag">'+
        pattern.parity+
        '</span>'+

        '<span class="pattern-tag">'+
        'SALTO '+pattern.jump+
        '</span>'+

        '</div>'+

        '<div class="pattern-direction">'+
        pattern.direction+
        '</div>'+

        '<div class="pattern-level">'+
        (
          pattern.confirmed
          ? 'BLOCO AMPLIADO'
          : 'BLOCO INICIAL'
        )+
        ' · '+pattern.length+
        ' pontos</div>'+

        '<div class="block-flow">'+
        blockHTML+
        '</div>'+

        '<div class="projection-grid">'+

        '<div class="projection">'+
        '<small>CONTINUIDADE</small>'+
        '<strong style="color:'+stroke+'">'+
        pattern.continuation+
        '</strong>'+
        '</div>'+

        '<div class="projection">'+
        '<small>RETORNO</small>'+
        '<strong style="color:'+stroke+'">'+
        pattern.returnTerminal+
        '</strong>'+
        '</div>'+

        '</div>'+

        '<div class="pattern-target">'+
        '<small>PROJEÇÃO GEOMÉTRICA</small>'+
        '<b style="color:'+stroke+'">'+
        pattern.targets.join(' · ')+
        '</b>'+
        '</div>';
    }

    function renderConfluence(data){

      if(!data.left && !data.right){

        $('confluence').innerHTML=
          '<div class="waiting">'+
          '<b>AGUARDANDO FORMAÇÃO</b>'+
          '<small>Nenhum bloco identificado</small>'+
          '</div>';

        return;
      }

      if(!data.left || !data.right){

        const side=data.left
          ? 'ESQUERDO'
          : 'DIREITO';

        $('confluence').innerHTML=
          '<div class="waiting">'+
          '<b>BLOCO NO LADO '+side+'</b>'+
          '<small>Sem formação simultânea</small>'+
          '</div>';

        return;
      }

      if(!data.commonTerminals.length){

        $('confluence').innerHTML=
          '<div class="waiting">'+
          '<b>BLOCOS INDEPENDENTES</b>'+
          '<small>Sem terminais em comum</small>'+
          '</div>';

        return;
      }

      $('confluence').innerHTML=

        '<div class="confluence-active">'+

        '<small>TERMINAIS EM CONFLUÊNCIA</small>'+

        '<div class="confluence-numbers">'+

        data.commonTerminals.map(t=>

          '<span>'+t+'</span>'

        ).join('')+

        '</div>'+

        '<small>'+
        'Projeções coincidentes nos dois lados'+
        '</small>'+

        '</div>';
    }

    /* =====================================
       CONSTRUÇÃO DOS GRÁFICOS
    ===================================== */

    function renderGraph(
      target,
      points,
      sides,
      combined=false,
      patterns={}
    ){

      if(!points.length){

        $(target).innerHTML=
          '<p class="empty">'+
          'Aguardando histórico.</p>';

        return;
      }

      const width=combined?700:350;
      const height=combined?300:245;

      const padLeft=combined?32:18;
      const padRight=combined?26:18;

      const top=30;
      const bottom=height-45;

      const x=i=>
        points.length===1
        ? width/2
        : padLeft+
          i*(width-padLeft-padRight)/
          (points.length-1);

      const y=t=>
        bottom-t*(bottom-top)/9;

      const grid=Array.from(
        {length:10},
        (_,t)=>

          '<line x1="'+padLeft+
          '" x2="'+(width-padRight)+
          '" y1="'+y(t)+
          '" y2="'+y(t)+
          '" stroke="#655477"'+
          ' stroke-width="1"'+
          ' opacity=".25"/>'+

          (
            combined
            ? '<text x="8" y="'+
              (y(t)+4)+
              '" font-size="12"'+
              ' fill="#9f93b8">'+
              t+'</text>'
            : ''
          )

      ).join('');

      const guides=points.map((p,i)=>

        '<line x1="'+x(i)+
        '" x2="'+x(i)+
        '" y1="'+top+
        '" y2="'+bottom+
        '" stroke="#655477"'+
        ' stroke-width="1"'+
        ' opacity=".12"/>'

      ).join('');

      /* Linhas originais */

      const lines=sides.map(side=>{

        const stroke=
          side==='left'?LEFT:RIGHT;

        const field=
          side==='left'
          ? 'leftTerminal'
          : 'rightTerminal';

        const coords=points.map(
          (p,i)=>x(i)+','+y(p[field])
        ).join(' ');

        return '<polyline points="'+
          coords+
          '" fill="none" stroke="'+
          stroke+
          '" stroke-width="'+
          (combined?3.5:3)+
          '" stroke-linecap="round"'+
          ' stroke-linejoin="round"/>';

      }).join('');

      /* Destaque dos blocos reconhecidos */

      const highlights=sides.map(side=>{

        const pattern=patterns[side];

        if(!pattern)return '';

        const stroke=
          side==='left'?LEFT:RIGHT;

        const field=
          side==='left'
          ? 'leftTerminal'
          : 'rightTerminal';

        const start=Math.max(
          0,
          points.length-pattern.length
        );

        const coords=points
          .slice(start)
          .map(
            (p,i)=>
              x(start+i)+','+y(p[field])
          )
          .join(' ');

        return '<polyline points="'+
          coords+
          '" fill="none" stroke="'+
          stroke+
          '" stroke-width="12"'+
          ' opacity=".19"'+
          ' stroke-linecap="round"'+
          ' stroke-linejoin="round"/>';

      }).join('');

      /* Pontos dos gráficos */

      const marks=sides.map(side=>{

        const isLeft=side==='left';

        const stroke=isLeft?LEFT:RIGHT;

        const field=isLeft
          ? 'leftTerminal'
          : 'rightTerminal';

        const pattern=patterns[side];

        return points.map((p,i)=>{

          const px=x(i);
          const py=y(p[field]);

          const latest=
            i===points.length-1;

          const inBlock=
            pattern &&
            i>=points.length-pattern.length;

          const equal=
            p.leftTerminal===
            p.rightTerminal;

          const labelY=combined
            ? isLeft?py-12:py+20
            : py-10;

          return '<g>'+

            '<title>'+
            'Saiu: '+p.number+
            ' | Vizinho: '+p[side]+
            ' | Terminal: '+p[field]+
            '</title>'+

            (
              latest || inBlock
              ? '<circle cx="'+px+
                '" cy="'+py+
                '" r="10" fill="'+
                stroke+
                '" opacity=".20"/>'
              : ''
            )+

            '<circle cx="'+px+
            '" cy="'+py+
            '" r="'+
            (
              combined&&equal
              ? isLeft?7:3.5
              : latest?6:4.5
            )+
            '" fill="'+stroke+'"/>'+

            '<text x="'+px+
            '" y="'+labelY+
            '" text-anchor="middle"'+
            ' font-size="'+
            (combined?19:17)+
            '" font-weight="700"'+
            ' fill="'+stroke+'">'+
            p[field]+
            '</text>'+

            '</g>';

        }).join('');

      }).join('');

      const results=points.map((p,i)=>

        '<text x="'+x(i)+
        '" y="'+(height-9)+
        '" text-anchor="middle"'+
        ' font-size="'+
        (combined?15:12)+
        '" fill="#b3a8c7">'+
        p.number+
        '</text>'

      ).join('');

      const sequences=sides.map(side=>{

        const isLeft=side==='left';

        const stroke=isLeft?LEFT:RIGHT;

        const field=isLeft
          ? 'leftTerminal'
          : 'rightTerminal';

        return '<div class="sequence"'+
          ' style="color:'+stroke+'">'+

          (
            combined
            ? '<small>'+
              (isLeft?'ESQ.':'DIR.')+
              '</small> '
            : ''
          )+

          points.map(p=>p[field])
            .join(' · ')+

          '</div>';

      }).join('');

      $(target).innerHTML=

        '<svg class="terminal-svg"'+
        ' viewBox="0 0 '+width+
        ' '+height+'" role="img">'+

        grid+
        guides+
        highlights+
        lines+
        marks+
        results+

        '</svg>'+

        sequences;
    }

    /* =====================================
       ATUALIZAÇÃO DOS GRÁFICOS
    ===================================== */

    function renderGraphs(h,data){

      const points=terminalData(
        h,
        state.graphWindow
      );

      renderGraph(
        'graph-left',
        points,
        ['left'],
        false,
        data
      );

      renderGraph(
        'graph-right',
        points,
        ['right'],
        false,
        data
      );

      renderGraph(
        'graph-combined',
        points,
        ['left','right'],
        true,
        data
      );

      const latest=points.at(-1);

      $('last-left').textContent=
        latest?.leftTerminal ?? '—';

      $('last-right').textContent=
        latest?.rightTerminal ?? '—';

      $('neighbor-left').textContent=
        latest
        ? 'Vizinho '+latest.left
        : '—';

      $('neighbor-right').textContent=
        latest
        ? 'Vizinho '+latest.right
        : '—';

      $('graph-caption').textContent=
        points.length+
        ' giros · Antigo → Recente';
    }

    /* =====================================
       TIMELINE
    ===================================== */

    function renderTimeline(data){

      const {rows,left,right}=data;

      $('left-current').textContent=
        trend(left.current);

      $('right-current').textContent=
        trend(right.current);

      $('left-max').textContent=
        'Maior · '+trend(left.longest);

      $('right-max').textContent=
        'Maior · '+trend(right.longest);

      const cells=[

        '<small class="head-left">'+
        'Esq.</small>'+

        '<small class="head-center">'+
        'Saiu</small>'+

        '<small class="head-right">'+
        'Dir.</small>'
      ];

      rows.forEach((row,i)=>{

        const cls=i===0
          ? ' newest'
          : '';

        cells.push(

          '<div class="neighbor-row'+
          cls+
          '" style="grid-row:'+
          (i+2)+'">'+

          ball(row.left)+

          '<span class="sign '+
          (
            row.leftSign>0?'up':
            row.leftSign<0?'down':''
          )+'">'+
          arrow(row.leftSign)+
          '</span>'+

          ball(row.number)+

          '<span class="sign '+
          (
            row.rightSign>0?'up':
            row.rightSign<0?'down':''
          )+'">'+
          arrow(row.rightSign)+
          '</span>'+

          ball(row.right)+

          '</div>'
        );
      });

      for(
        const [side,stats]
        of [['left',left],['right',right]]
      ){

        stats.runs
          .filter(run=>run.length>=2)
          .forEach(run=>{

            cells.push(

              '<div class="run '+side+
              ' '+(run.sign>0?'up':'down')+
              '" style="grid-row:'+
              (run.start+2)+
              '/span '+(run.length+1)+
              '"><b>'+

              arrow(run.sign)+
              run.length+

              '</b></div>'
            );
          });
      }

      $('neighbors').innerHTML=
        rows.length
        ? cells.join('')
        : '<p class="empty">'+
          'Importe ou insira resultados.</p>';
    }

    /* =====================================
       ATUALIZAÇÃO GERAL
    ===================================== */

    function render(){

      const h=history();

      const data=analyzeGeometry(h);

      $('total').textContent=h.length;

      $('last').innerHTML=
        h.length
        ? ball(h.at(-1))
        : '—';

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
        data.left,
        'left'
      );

      renderPattern(
        'pattern-right',
        data.right,
        'right'
      );

      renderConfluence(data);

      renderGraphs(h,data);

      renderTimeline(
        neighborTimeline(h,15)
      );
    }

    /* =====================================
       SALVAMENTO
    ===================================== */

    function commit(next){

      state=next;

      let warning='';

      try{

        const old=JSON.parse(
          localStorage.getItem(key)||
          '{}'
        );

        localStorage.setItem(
          key,
          JSON.stringify({
            ...old,
            ...state
          })
        );

      }catch{

        warning=
          'Sessão em memória. '+
          'Salvamento indisponível.';
      }

      render();

      status(warning);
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
        ()=>commit({
          ...state,
          manual:state.manual.concat(n)
        })
      );

      $('keys').appendChild(button);
    }

    /* =====================================
       IMPORTAÇÃO
    ===================================== */

    $('import').addEventListener(
      'click',
      ()=>{

        try{

          const seed=parse(
            $('input').value,
            $('order').value==='newest'
          );

          commit({
            ...state,
            seed,
            manual:[]
          });

          $('input').value='';

        }catch(error){

          status(error.message);
        }
      }
    );

    $('sample').addEventListener(
      'click',
      ()=>{

        commit({
          ...state,
          seed:[...SAMPLE],
          manual:[]
        });

        status('Exemplo · 10 giros.');
      }
    );

    $('undo').addEventListener(
      'click',
      ()=>{

        if(state.manual.length){

          commit({
            ...state,
            manual:state.manual.slice(0,-1)
          });
        }
      }
    );

    $('graph-window').addEventListener(
      'change',
      ()=>{

        const value=Number(
          $('graph-window').value
        );

        if(
          [6,8,10,14,20,30].includes(value)
        ){

          commit({
            ...state,
            graphWindow:value
          });
        }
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

          status(
            'Histórico copiado.'
          );

        }catch{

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

    /* =====================================
       RECUPERAR HISTÓRICO ANTERIOR
    ===================================== */

    try{

      const saved=JSON.parse(
        localStorage.getItem(key)||'null'
      );

      if(saved){

        if(
          !Array.isArray(saved.seed) ||
          saved.seed.length>200 ||
          !saved.seed.every(valid) ||
          !Array.isArray(saved.manual) ||
          !saved.manual.every(valid)
        ){

          throw Error(
            'Sessão salva inválida.'
          );
        }

        state={
          seed:saved.seed,
          manual:saved.manual,
          graphWindow:
            [6,8,10,14,20,30].includes(
              saved.graphWindow
            )
            ? saved.graphWindow
            : 14
        };
      }

    }catch(error){

      status(error.message);
    }

    render();
  }

  /* =====================================
     INTERFACE VISUAL
  ===================================== */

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

button,input,textarea,select{
  font:inherit;
}

button{
  cursor:pointer;
}

button:disabled{
  opacity:.45;
  cursor:default;
}

main{
  max-width:900px;
  margin:auto;
  padding:12px;
}

header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px;
  margin-bottom:15px;
}

h1{
  margin:0;
  font-size:25px;
  letter-spacing:-.7px;
}

h1 span{
  color:#9c7bff;
}

h2{
  margin:0;
  font-size:12px;
  letter-spacing:1.4px;
  text-transform:uppercase;
  font-weight:700;
}

p{
  margin:8px 0;
}

small{
  color:#a49bb9;
  font-size:11px;
}

header p{
  color:#a49bb9;
  font-size:12px;
  margin:3px 0 0;
}

button,select,input{
  border:1px solid #39304e;
  border-radius:8px;
  background:#201932;
  color:#eeeafa;
  padding:9px 11px;
  min-height:40px;
}

button.primary{
  background:#7650e7;
  border-color:#a88aff;
  color:#fff;
}

button:hover{
  filter:brightness(1.16);
}

button:focus-visible,
textarea:focus-visible,
select:focus-visible{
  outline:2px solid #b79cff;
  outline-offset:2px;
}

.panel{
  background:#181227;
  border:1px solid #30263f;
  border-radius:12px;
  padding:14px;
  margin-bottom:12px;
  min-width:0;
}

.panel-head{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:10px;
  margin-bottom:12px;
}

textarea{
  display:block;
  width:100%;
  border:1px solid #3f3356;
  border-radius:8px;
  background:#100c1c;
  color:#eeeafa;
  padding:10px;
  resize:vertical;
  min-height:72px;
}

.actions{
  display:flex;
  gap:7px;
  flex-wrap:wrap;
  align-items:center;
  margin-top:10px;
}

.actions select{
  flex:1;
  min-width:0;
}

#status{
  min-height:20px;
  margin:8px 0 0;
  color:#d5b9ff;
  font-size:12px;
}

.numbers{
  display:flex;
  gap:5px;
  flex-wrap:wrap;
  min-height:32px;
}

.ball{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:29px;
  height:29px;
  flex:none;
  border-radius:50%;
  font-size:12px;
  font-weight:650;
  border:1px solid #6a5c80;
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
  margin:14px 0 0;
}

.keys button{
  padding:5px 0;
  min-height:40px;
  font-weight:700;
  font-size:15px;
}

.stat-row{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
}

.stat-row>div{
  padding:10px;
  text-align:center;
  background:#20192f;
  border-radius:8px;
}

.stat-row strong{
  display:block;
  font-size:24px;
  margin:5px 0;
}

.stat-row .ball{
  width:37px;
  height:37px;
  font-size:17px;
}

/* MOTOR DE PADRÕES */

.pattern-grid{
  display:grid;
  grid-template-columns:
    minmax(0,1fr) minmax(0,1fr);
  gap:8px;
}

.pattern-card{
  padding:10px 6px;
  border:1px solid #443758;
  background:#20192f;
  border-radius:10px;
  min-width:0;
}

.pattern-card h3{
  margin:3px 0 12px;
  font-size:11px;
  text-align:center;
  letter-spacing:.5px;
}

.left-title{
  color:#ffc45e;
}

.right-title{
  color:#60bdf0;
}

.pattern-status{
  display:flex;
  flex-wrap:wrap;
  justify-content:center;
  gap:5px;
}

.pattern-tag{
  padding:4px 7px;
  background:#352748;
  color:#ded1fa;
  border-radius:5px;
  font-size:10px;
  font-weight:700;
}

.pattern-direction{
  text-align:center;
  font-size:10px;
  margin:8px 0 4px;
  color:#d0c4e7;
  font-weight:650;
}

.pattern-level{
  text-align:center;
  font-size:9px;
  color:#a99abb;
  margin:3px 0 10px;
}

.block-flow{
  display:flex;
  flex-wrap:wrap;
  justify-content:center;
  align-items:center;
  gap:4px;
  padding:10px 0;
}

.terminal-ball{
  display:inline-flex;
  width:29px;
  height:29px;
  align-items:center;
  justify-content:center;
  border:1px solid;
  border-radius:50%;
  background:#130f21;
  font-size:17px;
  font-weight:750;
}

.block-arrow{
  color:#a49bb9;
  font-size:12px;
}

.projection-grid{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:5px;
  margin:9px 0;
}

.projection{
  background:#130f21;
  border:1px solid #39304e;
  border-radius:7px;
  padding:8px 2px;
  text-align:center;
}

.projection small{
  display:block;
  font-size:8px;
  letter-spacing:.2px;
}

.projection strong{
  display:block;
  font-size:31px;
  font-weight:800;
  line-height:1.3;
}

.pattern-target{
  padding:10px 3px;
  text-align:center;
  background:#171124;
  border-radius:7px;
}

.pattern-target small{
  display:block;
  font-size:9px;
}

.pattern-target b{
  display:block;
  font-size:28px;
  margin-top:3px;
}

.waiting{
  text-align:center;
  padding:22px 4px;
  color:#a49bb9;
}

.waiting b{
  display:block;
  font-size:10px;
  margin:6px 0;
}

.waiting small{
  display:block;
  font-size:10px;
}

.waiting-dot{
  display:inline-block;
  width:9px;
  height:9px;
  background:#756787;
  border-radius:50%;
}

.confluence-card{
  margin-top:9px;
  background:#130f21;
  border:1px solid #39304e;
  border-radius:9px;
  padding:10px;
  text-align:center;
}

.confluence-active{
  padding:8px 0;
}

.confluence-active small{
  display:block;
  color:#c3b3de;
  font-size:10px;
}

.confluence-numbers{
  display:flex;
  flex-wrap:wrap;
  justify-content:center;
  gap:8px;
  margin:12px 0;
}

.confluence-numbers span{
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:49px;
  height:49px;
  border:2px solid #b79cff;
  background:#352748;
  color:#e3d7ff;
  border-radius:50%;
  font-size:28px;
  font-weight:800;
}

/* GRÁFICOS */

.graph-header{
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:8px;
  margin-bottom:8px;
}

#graph-window{
  padding:5px;
  min-height:32px;
  font-size:12px;
}

.graph-caption{
  display:block;
  text-align:center;
  margin:6px 0 12px;
}

.terminal-charts{
  display:grid;
  grid-template-columns:
    minmax(0,1fr) minmax(0,1fr);
  gap:7px;
}

.terminal-card{
  background:#20192f;
  border:1px solid #39304e;
  border-radius:10px;
  padding:7px 4px;
  min-width:0;
  overflow:hidden;
}

.terminal-card h3{
  font-size:11px;
  text-align:center;
  letter-spacing:.5px;
  margin:5px 0 7px;
}

.terminal-svg{
  display:block;
  width:100%;
  height:auto;
  overflow:visible;
}

.sequence{
  text-align:center;
  font-size:11px;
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
  line-height:1.3;
}

#last-left{
  color:#ffc45e;
}

#last-right{
  color:#60bdf0;
}

.combined-card{
  background:#20192f;
  border:1px solid #443758;
  border-radius:10px;
  margin-top:10px;
  padding:10px 5px;
}

.combined-card h3{
  margin:3px 0 10px;
  font-size:12px;
  letter-spacing:1px;
  text-align:center;
}

.legend{
  display:flex;
  justify-content:center;
  align-items:center;
  gap:16px;
  margin:7px 0;
  font-size:11px;
  font-weight:650;
}

.legend-left{
  color:#ffc45e;
}

.legend-right{
  color:#60bdf0;
}

.legend-line{
  display:inline-block;
  width:19px;
  height:3px;
  vertical-align:middle;
  background:currentColor;
  margin-right:4px;
  border-radius:2px;
}

.graph-note{
  text-align:center;
  font-size:10px;
  color:#a49bb9;
  margin:8px 0 0;
}

/* TIMELINE */

.trend-cards{
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:9px;
  margin-bottom:15px;
}

.trend-cards>div{
  text-align:center;
  background:#20192f;
  padding:9px;
  border-radius:7px;
}

.trend-cards b{
  display:block;
  color:#bdabeb;
  font-size:13px;
  margin:6px 0;
}

.trend-cards small{
  display:block;
  font-size:10px;
}

.neighbor-grid{
  display:grid;
  grid-template-columns:
    37px repeat(5,minmax(0,1fr)) 37px;
  grid-auto-rows:41px;
  position:relative;
  align-items:center;
  text-align:center;
}

.neighbor-grid>.empty{
  grid-column:1/-1;
}

.head-left{
  grid-column:2/4;
}

.head-center{
  grid-column:4;
}

.head-right{
  grid-column:5/7;
}

.neighbor-row{
  display:grid;
  grid-template-columns:
    repeat(5,minmax(0,1fr));
  grid-column:2/7;
  align-items:center;
  justify-items:center;
  height:41px;
}

.neighbor-row.newest{
  background:#2b1f42;
  outline:1px solid #523c76;
}

.sign{
  font-size:15px;
  font-weight:700;
}

.up{
  color:#6ccee4;
}

.down{
  color:#ffb274;
}

.run{
  height:100%;
  display:flex;
  align-items:center;
  font-size:10px;
  z-index:1;
}

.run.left{
  grid-column:1;
  border-right:2px solid currentColor;
  justify-content:flex-start;
}

.run.right{
  grid-column:7;
  border-left:2px solid currentColor;
  justify-content:flex-end;
}

.run b{
  background:#211a30;
  padding:2px;
}

.empty{
  color:#9c90b0;
  font-size:12px;
  text-align:center;
  padding:15px 0;
}

details{
  margin-top:12px;
}

summary{
  cursor:pointer;
  color:#ad9cc6;
  font-size:11px;
}

.note{
  color:#9f92b5;
  font-size:11px;
  line-height:1.6;
}

@media(max-width:700px){

  main{
    padding:8px;
  }

  h1{
    font-size:23px;
  }

  .panel{
    padding:10px;
  }

  .terminal-charts{
    gap:5px;
  }

  .terminal-card{
    padding:5px 2px;
  }

  .terminal-card h3{
    font-size:10px;
  }

  .sequence{
    font-size:10px;
  }

  .combined-card{
    padding:8px 2px;
  }

  .pattern-card{
    padding:8px 4px;
  }

  .pattern-grid{
    gap:5px;
  }

  .actions button{
    min-height:44px;
  }
}

</style>

<main>

<header>

  <div>

    <h1>
      Vitória <span>Radar V3</span>
    </h1>

    <p>Geometria de blocos · Pares e ímpares</p>

  </div>

  <button id="close" type="button">
    Fechar
  </button>

</header>

<!-- HISTÓRICO E TECLADO -->

<section class="panel">

  <div class="panel-head">

    <h2>Histórico</h2>

    <button id="sample" type="button">
      Exemplo
    </button>

  </div>

  <textarea
    id="input"
    rows="3"
    placeholder="Cole até 200 números de 0 a 36"
    aria-label="Histórico">
  </textarea>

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
      type="button"
      class="primary">
      Importar
    </button>

  </div>

  <div class="actions">

    <button id="undo" type="button">
      Apagar último
    </button>

    <button id="export" type="button">
      Copiar histórico
    </button>

  </div>

  <div id="status" role="status"></div>

  <div id="numbers" class="numbers"></div>

  <div id="keys" class="keys"></div>

</section>

<!-- ÚLTIMO RESULTADO -->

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

<!-- RADAR DE PADRÕES -->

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

  <div class="confluence-card">

    <h2>Confluência bilateral</h2>

    <div id="confluence"></div>

  </div>

  <details>

    <summary>
      Regras geométricas
    </summary>

    <p class="note">

      Pares: 0, 2, 4, 6, 8.<br>

      Ímpares: 1, 3, 5, 7, 9.<br>

      Saltos circulares: +2, -2, +4, -4.<br><br>

      3 → 5: continuidade 7, retorno 1.<br>

      3 → 7: continuidade 1, retorno 9.<br>

      4 → 6: continuidade 8, retorno 2.<br>

      4 → 8: continuidade 2, retorno 0.<br>

      7 → 5: continuidade 3, retorno 9.<br><br>

      O retorno parte do primeiro ponto
      do bloco. A continuidade parte
      do último ponto.<br><br>

      Dois pontos formam um bloco inicial.
      Três ou mais pontos formam um bloco
      ampliado, desde que mantenham
      o mesmo salto circular.<br><br>

      As projeções são geométricas e não
      demonstram capacidade de prever
      resultados aleatórios.

    </p>

  </details>

</section>

<!-- GEOMETRIA DOS TERMINAIS -->

<section class="panel">

  <div class="graph-header">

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

  <small
    id="graph-caption"
    class="graph-caption">
  </small>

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

  <!-- GEOMETRIA UNIFICADA -->

  <div class="combined-card">

    <h3>GEOMETRIA UNIFICADA</h3>

    <div class="legend">

      <span class="legend-left">

        <i class="legend-line"></i>

        Esquerdo

      </span>

      <span class="legend-right">

        <i class="legend-line"></i>

        Direito

      </span>

    </div>

    <div id="graph-combined"></div>

    <p class="graph-note">

      As duas linhas utilizam os mesmos
      giros e a mesma escala de 0 a 9.

    </p>

  </div>

  <p class="graph-note">

    Pontos: terminais dos vizinhos.<br>

    Números inferiores: resultados sorteados.<br>

    Linhas destacadas: blocos identificados.

  </p>

</section>

<!-- TIMELINE -->

<section class="panel">

  <div class="panel-head">

    <h2>Timeline de vizinhos</h2>

    <small>15 últimos</small>

  </div>

  <div class="trend-cards">

    <div>

      <small>Vizinho esquerdo</small>

      <b id="left-current"></b>

      <small id="left-max"></small>

    </div>

    <div>

      <small>Vizinho direito</small>

      <b id="right-current"></b>

      <small id="right-max"></small>

    </div>

  </div>

  <div
    id="neighbors"
    class="neighbor-grid">
  </div>

  <details>

    <summary>
      Como as setas são calculadas
    </summary>

    <p class="note">

      Cada seta compara o valor numérico
      completo do vizinho atual com o
      vizinho do giro anterior.

      ↑ aumentou, ↓ diminuiu, = repetiu.

      Os gráficos utilizam os terminais
      de 0 a 9.

    </p>

  </details>

</section>

</main>

`;

  if(
    typeof module==='object' &&
    module.exports
  ){

    module.exports={
      WHEEL,
      parse,
      neighbors,
      terminalData,
      circularStep,
      detectBlock,
      analyzeGeometry,
      directionRuns,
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
