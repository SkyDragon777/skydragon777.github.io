// An oblique projection of local variables on a lattice. A highlighted bond
// identifies the two sites whose pair energy is being compared.
(()=>{
  const root=document.querySelector('#lattice');
  const label=document.querySelector('#model');
  const buttons=document.querySelectorAll('[data-model]');
  const zh=document.documentElement.lang==='zh-CN';
  const project=(i,j)=>[340+(i-2.5)*74+(j-1.5)*57,245+(i-2.5)*17-(j-1.5)*35];
  const ink={
    red:['#751b0d','#c03217','#ff8050','#ec4f29','#952208'],
    blue:['#072c3f','#0f536b','#74b2c0','#2b778d','#0a3a51']
  };
  const fills=Object.entries(ink).map(([id,c])=>`<linearGradient id="${id}">
    <stop stop-color="${c[0]}"/><stop offset=".15" stop-color="${c[1]}"/><stop offset=".52" stop-color="${c[2]}"/><stop offset=".75" stop-color="${c[3]}"/><stop offset="1" stop-color="${c[4]}"/></linearGradient>`).join('');
  const defs=`<defs>${fills}
    <radialGradient id="metal" cx=".7" cy=".25" r=".77"><stop stop-color="#fff"/><stop offset=".24" stop-color="#e8e9e4"/><stop offset=".52" stop-color="#a2a7a6"/><stop offset=".9" stop-color="#42484a"/><stop offset="1" stop-color="#25292c"/></radialGradient>
    <radialGradient id="ion" cx=".68" cy=".24" r=".78"><stop stop-color="#ffdac3"/><stop offset=".38" stop-color="#f47143"/><stop offset=".84" stop-color="#bc3016"/><stop offset="1" stop-color="#701a0e"/></radialGradient>
    <linearGradient id="face" x2="0" y2="1"><stop stop-color="#b2a890" stop-opacity=".04"/><stop offset="1" stop-color="#938c78" stop-opacity=".18"/></linearGradient>
    </defs>`;
  function crystal(){
    let mesh='';
    for(let i=0;i<=5;i++)mesh+=`M${project(i,-.45)}L${project(i,3.45)}`;
    for(let j=0;j<=3;j++)mesh+=`M${project(-.36,j)}L${project(5.36,j)}`;
    const rim=`M${project(0,0)}L${project(5,0)}L${project(5,3)}L${project(0,3)}Z`;
    let legs='';
    for(let i=0;i<=5;i++)legs+=`M${project(i,0)}v36`;
    for(let j=1;j<=3;j++)legs+=`M${project(5,j)}v36`;
    return `<g stroke="currentColor" fill="none">
      <g opacity=".33" stroke-dasharray="4 5"><path d="${rim}" transform="translate(0 36)"/><path d="${legs}"/></g>
      <path d="${rim}" fill="url(#face)" opacity=".8"/><path d="${mesh}" opacity=".55" stroke-width="1.25"/></g>`;
  }
  function arrow(color,length,angle){
    const w=length*.121;
    const base=-length*.66;
    return `<g transform="rotate(${angle})">
      <rect x="${-w*.32}" y="${base-2}" width="${w*.64}" height="${2-base}" rx="2" fill="url(#${color})"/>
      <ellipse rx="${w}" ry="4.4" cy="${base}" fill="${ink[color][0]}"/>
      <path d="M0 ${-length}L${-w} ${base} Q0 ${base-7} ${w} ${base}Z" fill="url(#${color})"/>
      <path d="M0 ${-length}L${w*.3} ${base-3}h-3Z" fill="#fff" opacity=".22"/></g>`;
  }
  function site(i,j,magnetic){
    const [x,y]=project(i,j);
    const selected=j===0&&(i===2||i===3);
    const ball='<circle r="11" fill="url(#metal)" stroke="#111" stroke-opacity=".2" stroke-width=".7"/>';
    const spin=arrow(selected?'blue':'red',110,selected?(i===2?-15:12):0);
    const polar=`<circle r="11" stroke="currentColor" fill="var(--paper)" stroke-dasharray="3 3"/>
      <path d="M0 0V-98" stroke="currentColor" stroke-dasharray="3 4" opacity=".4"/>
      ${arrow(selected?'red':'blue',91,0)}
      <circle cy="-32" r="12.5" fill="url(#ion)"/>`;
    return `<g transform="translate(${x} ${y})"><ellipse rx="19" ry="6" cx="-6" cy="5" opacity=".12"/>${magnetic?ball+spin:polar}</g>`;
  }
  function render(magnetic){
    let sites='';
    for(let j=3;j>=0;j--)for(let i=0;i<=5;i++)sites+=site(i,j,magnetic);
    const name=magnetic?'S':'u';
    const left=magnetic?135:153;
    const right=magnetic?129:148;
    const coupling=magnetic?'J':'J<tspan font-size="15" dy="-11">SR</tspan>';
    root.innerHTML=`<svg viewBox="0 0 680 418" aria-hidden="true">${defs}${crystal()}${sites}
      <g fill="none" stroke="currentColor" stroke-width="1.1">
        <path d="M32 105H81L123 ${left}M540 ${right}L569 88h51" stroke-dasharray="4 3"/>
        <circle cx="123" cy="${left}" r="2.6" fill="currentColor"/><circle cx="540" cy="${right}" r="2.6" fill="currentColor"/>
        <path d="M218 302 Q231 356 292 319" stroke="var(--blue)" stroke-width="1.7" stroke-dasharray="4 4"/>
      </g>
      <g font-family="Georgia,serif" font-style="italic" font-size="26" fill="currentColor">
        <text x="36" y="93">${name}<tspan dy="7" font-size="17">k</tspan></text>
        <text x="594" y="75">${name}<tspan dy="7" font-size="17">ℓ</tspan></text>
        <text x="192" y="308">i</text><text x="306" y="335">j</text>
        <text x="236" y="369" fill="var(--blue)">${coupling}<tspan dx="${magnetic?'0':'-19'}" dy="${magnetic?'7':'19'}" font-size="17">ij</tspan></text>
      </g></svg>`;
    label.textContent=magnetic?(zh?'局域自旋与交换作用':'Spins and exchange'):(zh?'极性位移与短程耦合':'Polar displacements and coupling');
    root.setAttribute('aria-label',label.textContent);
    for(const button of buttons)button.setAttribute('aria-pressed',(button.dataset.model==='m')===magnetic);
  }
  for(const button of buttons)button.onclick=()=>render(button.dataset.model==='m');
  render(true);
})();
