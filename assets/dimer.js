// Half-filled two-site Hubbard model. All energies are in units of U > 0.
// Use rationalized expressions to avoid loss of precision near zero hopping.
function hubbardDimer(x){
  const gap=Math.hypot(1,4*x);
  const singlet=-8*x*x/(1+gap);
  return {singlet,upper:1-singlet,probability:-singlet/gap,second:-4*x*x};
}
(()=>{
  const root=document.querySelector('[data-plot="dimer"] .plot');
  if(!root)return;
  const L=(cn,en)=>document.documentElement.lang==='zh-CN'?cn:en;
  const red='var(--red)',blue='var(--blue)',ink='var(--ink)',gray='var(--muted)',rule='var(--rule)';
  const fmt=(n,d=3)=>n.toFixed(d).replace('-','−');
  const svg=(width,height,body,title)=>`<svg role="img" aria-label="${title}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
  const label=(x,y,s,c=gray,anchor='middle',size=13)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" style="font-size:${size}px" fill="${c}">${s}</text>`;
  const line=(x,y,u,v,c=rule,width=1,dash='')=>`<path d="M${x},${y}L${u},${v}" stroke="${c}" stroke-width="${width}" stroke-dasharray="${dash}" fill="none"/>`;
  const marker=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="4" fill="${c}" stroke="var(--panel)" stroke-width="1"/>`;
  root.classList.add('illustration','dimer');
  root.innerHTML=`<label class="art-range"><span>|t| / U</span><input aria-label="${L('跃迁振幅与排斥能之比','Hopping to repulsion ratio')}" type="range" min="0" max="0.50" step="0.005" value="0.10"><output></output></label>
    <div class="presets">${[0,.1,.25,.5].map(x=>`<button type="button" data-ratio="${x}">${fmt(x,2)}</button>`).join('')}</div>
    <div class="art-pair">
      <div><div class="art-title">${L('两个格点的电子占据','Occupations of the two sites')}</div>
        <div class="switch" role="group" aria-label="${L('选择自旋态','Select spin state')}"><button aria-pressed="true">${L('最低单重态','Lower singlet')}</button><button aria-pressed="false">${L('三重态 T₀','Triplet T₀')}</button></div>
        <div class="occupations"></div><div class="dimer-prob" aria-live="polite"></div></div>
      <div><div class="art-title">${L('两电子能级 E/U','Two-electron levels E/U')}</div>
        <div class="levels"></div><div class="art-key">${L('T 为三重态，D₋ 为反对称双占据态','T is the triplet, D₋ the antisymmetric pair state')}</div></div>
    </div>
    <div class="dimer-bottom">
      <div class="art-title">${L('单重态与三重态的能量差 Jₖᵢₙ / U','Exchange splitting Jₖᵢₙ / U')}</div>
      <div class="splitting"></div>
      <div class="split-values" aria-live="polite"></div>
    </div>`;
  const one=s=>root.querySelector(s);
  const buttons=[...root.querySelectorAll('.switch button')];
  const ratio=one('input');
  let triplet=false;
  function site(x,y,spins){
    const arrow=(a,s)=>line(a,y+9*s,a,y-9*s,ink,1.8)+line(a-4,y-4*s,a,y-9*s,ink,1.8)+line(a+4,y-4*s,a,y-9*s,ink,1.8);
    return `<circle cx="${x}" cy="${y}" r="15" fill="var(--hover)" stroke="${rule}"/>`+
      spins.map((s,i)=>arrow(x+(i-(spins.length-1)/2)*10,s)).join('');
  }
  function occupations(p){
    const configs=[[[1],[-1]],[[-1],[1]],[[1,-1],[]],[[],[1,-1]]];
    let body=label(27,14,L('格点 1','Site 1'))+label(87,14,L('格点 2','Site 2'))+label(239,14,L('测量概率','Probability'));
    configs.forEach(([a,b],i)=>{
      const y=40+i*39,w=(i<2?1-p:p)/2,c=i<2?blue:red;
      body+=line(27,y,87,y)+site(27,y,a)+site(87,y,b);
      body+=line(125,y,250,y,rule,6)+line(125,y,125+250*w,y,c,6)+label(315,y+4,fmt(100*w,2)+'%',c,'end');
    });
    const result=L('双占据总概率 ','Total double occupancy ')+fmt(100*p,2)+'%';
    one('.occupations').innerHTML=svg(322,177,body,L('一上一下的两种构型和两个双占据构型','Two opposite-spin configurations and two double occupancies')+' · '+result);
    one('.dimer-prob').textContent=result;
  }
  function levels(s){
    const Y=e=>158-76*e;
    let body=label(60,224,'t = 0')+label(180,224,L('当前值','Selected'));
    for(const e of [0,1]){
      body+=label(13,Y(e)+4,e,gray,'end')+line(26,Y(e),94,Y(e),ink,2.4)+line(94,Y(e),148,Y(e),gray,1,'4 3');
    }
    // T and D- remain fixed. Only the S and D+ subspace mixes.
    for(const [e,ref,text,y,c,selected] of [[s.upper,1,'E₊',32,blue,false],[1,1,'D₋',94,gray,false],[0,0,'T',150,red,triplet],[s.singlet,0,'E₋',202,blue,!triplet]]){
      const yy=Y(e);
      body+=line(94,Y(ref),148,yy,c,1,'4 3')+line(148,yy,211,yy,c,selected?4:2)
        +line(211,yy,232,y,c)+label(237,y+4,text,c,'start')+label(317,y+4,fmt(e),c,'end');
      if(selected)body+=marker(180,yy,c);
    }
    return svg(322,235,body,L('能级混合，三重态能量保持为零','Level mixing with the triplet fixed at zero'));
  }
  function curve(x,s){
    const X=t=>48+490*t,Y=e=>13-153*e;
    let body='';
    for(const n of [0,-.25,-.5,-.75,-1])body+=line(X(0),Y(n),X(.5),Y(n))+label(41,Y(n)+4,String(n).replace('-','−'),gray,'end');
    for(let i=0;i<=5;i++){
      const x=i/10;
      body+=line(X(x),Y(0),X(x),Y(-1))+label(X(x),184,fmt(x,1));
    }
    body+=label(170,205,'|t| / U',ink);
    for(const [key,c,dash] of [['second',red,'6 4'],['singlet',blue,'']]){
      const path=Array.from({length:151},(_,i)=>{
        const t=i/300;return (i?'L':'M')+fmt(X(t),2)+','+fmt(Y(hubbardDimer(t)[key]),2);
      }).join('');
      body+=`<path d="${path}" stroke="${c}" stroke-width="2.5" stroke-dasharray="${dash}" fill="none"/>`;
    }
    body+=line(X(x),Y(0),X(x),Y(-1),ink,1,'2 3')+marker(X(x),Y(s.second),red)+marker(X(x),Y(s.singlet),blue);
    return svg(322,209,body,L('实线为精确能量差，虚线为二阶近似','Solid exact splitting and dashed second-order approximation'));
  }
  function draw(){
    const x=ratio.valueAsNumber,s=hubbardDimer(x);
    one('output').value=fmt(x);
    for(const b of root.querySelectorAll('[data-ratio]'))b.setAttribute('aria-pressed',Number(b.dataset.ratio)===x);
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',Boolean(i)===triplet));
    occupations(triplet?0:s.probability);
    one('.levels').innerHTML=levels(s);
    one('.splitting').innerHTML=curve(x,s);
    one('.split-values').innerHTML=`<div>${L('精确值','Exact')} <b>${fmt(s.singlet,4)}</b></div><div>${L('二阶近似','Second order')} <b>${fmt(s.second,4)}</b></div>
      <p>${triplet?L('三重态的两个跃迁振幅相消。无论怎样改变跃迁强度，双占据概率始终为零。','The two amplitudes cancel in the triplet. Double occupancy stays at zero as hopping changes.'):L('跃迁使单重态混入双占据构型。两条曲线的间距给出二阶近似的误差。','Hopping mixes double occupancy into the singlet. The gap between curves measures the error of second order.')}</p>`;
  }
  ratio.oninput=draw;
  buttons.forEach((button,i)=>button.onclick=()=>{triplet=Boolean(i);draw()});
  for(const b of root.querySelectorAll('[data-ratio]'))b.onclick=()=>{ratio.value=b.dataset.ratio;draw()};
  draw();
})();
