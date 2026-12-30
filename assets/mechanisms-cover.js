// A single bond with K_ij < 0. Both coordinates have unit amplitude.
// At the marked time (pi/4) the two displacements are equal in either ordering.
(()=>{
  const root=document.getElementById('lattice'),label=document.getElementById('model');
  const buttons=[...document.querySelectorAll('[data-model]')];
  const L=(zh,en)=>document.documentElement.lang==='zh-CN'?zh:en;
  const path=(d,colour,width=1.5,extra='')=>
    `<path d="${d}" fill="none" stroke="var(--${colour})" stroke-width="${width}" ${extra}/>`;
  const text=(x,y,t,c='ink')=>`<text x="${x}" y="${y}" fill="var(--${c})">${t}</text>`;
  const arrow=(x,y,width,colour)=>`<g transform="translate(${x} ${y}) scale(${Math.sign(width)} 1)" fill="var(--${colour})">
    <path d="M0 -3H${Math.abs(width)-20}v-7l20 10-20 10v-7H0Z"/></g>`;
  const wave=(phase,colour)=>{
    let d='';
    for(let i=0;i<=240;i++)d+=(i?'L':'M')+(60+560*i/240)+' '+(306-62*Math.cos(i*Math.PI/120-phase)).toFixed(2);
    return path(d,colour,4)+`<circle cx="130" cy="${306-62/Math.sqrt(2)}" r="6" fill="var(--${colour})"/>`;
  };
  function render(key){
    const left=key==='lead',dir=left?1:-1;
    let chain='',defs='';
    for(const c of ['blue','red','muted']){
      defs+=`<radialGradient id="bead-${c}" cx=".32" cy=".24" r=".83">
        <stop stop-color="var(--paper)"/><stop offset=".42" stop-color="var(--${c})"/>
        <stop offset="1" stop-color="var(--${c})" stop-opacity=".62"/></radialGradient>`;
    }
    const positions=[60,156,269,447,556,651];
    positions.forEach((x,i)=>{
      const c=i===2?'blue':i===3?'red':'muted',r=c==='muted'?15:27;
      if(i){
        const a=positions[i-1]+(i===3||i===4?27:15),dx=(x-a-r)/20;
        let d=`M${a} 125h${dx*1.5}`;
        d+='l'+dx+' -9';
        for(let j=0;j<7;j++)d+='l'+dx+' 18 '+dx+' -18';
        d+='l'+dx+' 9H'+(x-r);
        chain+=path(d,i===3?'ink':'muted',2.3,i===3?'':'opacity=".57"');
      }
      chain+=`<circle cx="${x}" cy="125" r="${r}" fill="url(#bead-${c})" stroke="var(--${c})" stroke-width="1.2"/>`;
    });
    root.innerHTML=`<svg viewBox="0 0 680 416" aria-hidden="true" text-anchor="middle" font-family="Georgia,serif" font-size="27" font-style="italic">
      <defs>${defs}</defs>
      ${text(358,33,'Iᵢⱼ'+(left?' > 0':' < 0'))}
      ${arrow(358-84*dir,57,168*dir,'ink')}
      ${path('M230 85V165M408 85V165','muted',1.3,'stroke-dasharray="4 5"')}
      ${chain}
      ${arrow(269+40*dir,180,-80*dir,'blue')+arrow(447-40*dir,180,80*dir,'red')}
      ${text(269,212,'vᵢ','blue')+text(447,212,'vⱼ','red')}
      ${path('M60 306H637l-12 -6m12 6-12 6M60 236V375','muted')}
      ${path('M130 236V378M340 236V378M620 236V378','muted',1.2,'stroke-dasharray="4 6"')}
      ${wave(left?0:Math.PI/2,'blue')+wave(left?Math.PI/2:0,'red')}
      ${text(27,253,left?'uᵢ':'uⱼ',left?'blue':'red')+text(27,315,left?'uⱼ':'uᵢ',left?'red':'blue')}
      ${text(130,404,'π/4','muted')+text(340,404,'π','muted')+text(620,404,'2π','muted')+text(656,295,'ωt','muted')}
    </svg>`;
    label.textContent='Kᵢⱼ < 0 · '+(left?L('能量向右','Energy flows right'):L('能量向左','Energy flows left'));
    root.setAttribute('aria-label',L('两坐标相差四分之一周期。','Two coordinates a quarter period apart. ')+label.textContent);
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.model===key);
  }
  for(const b of buttons)b.onclick=()=>render(b.dataset.model);
  render('lead');
})();
