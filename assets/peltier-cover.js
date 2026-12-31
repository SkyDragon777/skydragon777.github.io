// Keep the temperature colours fixed when the proposed source of the contrast changes.
(()=>{
  const root=document.getElementById('lattice'), label=document.getElementById('model');
  const buttons=[...document.querySelectorAll('[data-model]')];
  const L=(zh,en)=>document.documentElement.lang==='zh-CN'?zh:en;
  const point=(x,y=0,z=0)=>[78+54*x+31*y,258+9*x-19*y-50*z];
  const path=(d,attrs='')=>`<path d="${d}" ${attrs}/>`;
  const plate=(x,id,opacity)=>path(`M${point(x,0,-.22)}l93 -57v-172l-93 57Z`,
    `fill="url(#${id})" fill-opacity="${opacity}" stroke="var(--${id})" stroke-width="1.6"`);
  const ball=(name,bright,mid,edge)=>`<radialGradient id="${name}" cx=".34" cy=".26" r=".75"><stop stop-color="#fff"/><stop offset=".28" stop-color="${bright}"/><stop offset=".68" stop-color="${mid}"/><stop offset="1" stop-color="${edge}"/></radialGradient>`;
  const metal=(name,c1,c2)=>`<linearGradient id="${name}" x2=".65" y2="1"><stop stop-color="${c1}"/><stop offset=".24" stop-color="${c2}"/><stop offset=".53" stop-color="${c1}"/><stop offset=".85" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient>`;
  const defs=`<defs>
    ${ball('silver','#f7f6ee','#a6aaa7','#414748')}
    ${ball('cool','#bcebf7','#32819e','#07324a')}
    ${ball('warm','#ffc6a0','#e75632','#802610')}
    ${metal('blue','#175979','#8ed3e9')}${metal('red','#a52b0f','#ff9760')}
    <linearGradient id="heat"><stop stop-color="#136788"/><stop offset=".38" stop-color="#6895a4" stop-opacity=".12"/><stop offset=".6" stop-color="#be956d" stop-opacity=".1"/><stop offset="1" stop-color="#df4a21"/></linearGradient>
    </defs>`;
  let mesh='',sites='';
  for(let z=0;z<=3;z++)for(let y=3;y>=0;y--)for(let x=0;x<=8;x++){
    const p=point(x,y,z);
    if(!x)mesh+='M'+p+'L'+point(8,y,z);
    if(!y)mesh+='M'+p+'L'+point(x,3,z);
    if(!z)mesh+='M'+p+'L'+point(x,y,3);
    const hue=x<2?'cool':x>6?'warm':'silver';
    sites+=`<circle cx="${p[0]}" cy="${p[1]}" r="${(x+y+z)%2?4.5:7.2}" fill="url(#${hue})"/>`;
  }
  const plane=path(`M${point(4,0,-.55)}l93 -57v-205l-93 57Z`,'stroke="var(--sage)" stroke-width="1.6" stroke-dasharray="5 4" fill="var(--sage)" fill-opacity=".14"');
  const wire=`<g stroke="currentColor" stroke-width="1.8" fill="none"><path d="M75 187H33V359H299M559 204H640V359H375"/><circle cx="337" cy="359" r="38" fill="var(--paper)"/><path d="M310 359q13.5 -32 27 0t27 0" stroke="var(--red)" stroke-width="3"/></g>`;
  function render(key){
    const bulk=key==='bulk';
    const arrows=bulk?
      `<g transform="translate(210 156) rotate(9.46)"><path d="M0 -7H220V-18L263 0L220 18V7H0Z" fill="var(--ink)" stroke="var(--paper)" stroke-width="3"/><text x="117" y="-19" fill="var(--ink)" stroke="var(--paper)" stroke-width="5" paint-order="stroke">q</text></g>`:
      [122,557].map((x,i)=>`<g transform="translate(${x} ${i?218:145})"><circle r="24" fill="var(--paper)" stroke="var(--${i?'red':'blue'})" stroke-width="2"/><path d="M-12 0H12${i?'M0 -12V12':''}" stroke="var(--${i?'red':'blue'})" stroke-width="4"/></g>`).join('');
    root.innerHTML=`<svg viewBox="0 0 680 418" aria-hidden="true" font-size="27" font-family="Georgia,serif" font-style="italic">${defs}${wire}
      ${plate(8.16,'red',.85)}
      <path d="M78 108l93 -57 432 72v150l-93 57 -432 -72Z" fill="url(#heat)" opacity=".24"/>
      <path d="${mesh}" stroke="currentColor" opacity=".34" stroke-width="1.1" fill="none"/>${plane}${sites}
      ${plate(-.16,'blue',.82)}
      <g fill="none" stroke="currentColor" stroke-dasharray="4 4"><path d="M98 85L64 49H19M586 115L611 78H664M388 35L388 61"/></g>
      <text x="16" y="38" fill="var(--blue)">−ΔT</text><text x="605" y="67" fill="var(--red)">+ΔT</text>
      <text x="388" y="26" text-anchor="middle" fill="var(--ink)" font-size="22">${document.body.dataset.study==='thermopolarization'?'x = 0':'x = d/2'}</text>${arrows}</svg>`;
    label.textContent=bulk?L('均匀热流在两端中断','Flux ends at the contacts'):L('两侧各自吸热或放热','Local heat exchange');
    root.setAttribute('aria-label',L('左侧冷、右侧热。','Cool left, warm right. ')+label.textContent);
    for(const button of buttons)button.setAttribute('aria-pressed',button.dataset.model===key);
  }
  for(const button of buttons)button.onclick=()=>render(button.dataset.model);
  render('bulk');
})();
