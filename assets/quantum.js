// Fig. 9. Reduced units k = hbar = k_B = 1. The two calculations share
// the bare on-site potential and mass, never a fitted tunnelling amplitude.
function quantumPolarModel(){
  const potential=(u,g)=>u*u*(g*u*u/4-.5);
  function well(m,g){
    // Midpoint grid, even reflection across u=0, zero outer ghost value.
    const h=.0125,n=480,c=1/(2*m*h*h);
    const diag=Float64Array.from({length:n},(_,i)=>(i?2:1)*c+potential((i+.5)*h,g));
    const piv=new Float64Array(n);
    function positive(E){
      piv[0]=diag[0]-E;
      for(let i=1;i<n;i++){
        if(piv[i-1]<=0)return false;
        piv[i]=diag[i]-E-c*c/piv[i-1];
      }
      return piv[n-1]>0;
    }
    let lo=-.25/g,hi=1;
    while(positive(hi))hi*=2;
    for(let i=0;i<43;i++){
      const mid=(hi+lo)/2;
      if(positive(mid))lo=mid;else hi=mid;
    }
    // Shifted inverse iteration using the tridiagonal LDL factors.
    positive(lo-1e-7);
    const psi=new Float64Array(n).fill(1);
    for(let step=0;step<2;step++){
      for(let i=1;i<n;i++)psi[i]+=c*psi[i-1]/piv[i-1];
      psi[n-1]/=piv[n-1];
      for(let i=n-2;i>=0;i--)psi[i]=(psi[i]+c*psi[i+1])/piv[i];
      const norm=Math.sqrt(2*h*psi.reduce((s,v)=>s+v*v,0));
      for(let i=0;i<n;i++)psi[i]/=norm;
    }
    return {h,E:(lo+hi)/2,density:psi.map(v=>v*v)};
  }

  // Integrate over [0,pi]^3, splitting it by its largest component.
  // (qx,qy,qz) a = pi t^2 (1,v,w), with combined weight 6 t^5 dt dv dw.
  function gauss(n){
    return Array.from({length:n},(_,i)=>{
      let z=Math.cos(Math.PI*(i+.75)/(n+.5)),deriv;
      for(let k=0;k<7;k++){
        let p=1,prev=0;
        for(let l=1;l<=n;l++)[prev,p]=[p,((2*l-1)*z*p-(l-1)*prev)/l];
        deriv=n*(prev-z*p)/(1-z*z);
        z-=p/deriv;
      }
      return [(1+z)/2,1/((1-z*z)*deriv**2)];
    });
  }
  const radius=gauss(16),angle=gauss(8),rays=[],d=[],linear=[],weights=[];
  for(const [v,wv] of angle)for(const [w,ww] of angle){
    if(v>w)continue;
    const weight=wv*ww*(v===w?1:2),a=Math.PI**2*(1+v*v+w*w)/6;
    rays.push([a,weight]);
    for(const [t,wt] of radius){
      const q=Math.PI*t*t/2;
      d.push(2*(Math.sin(q)**2+Math.sin(q*v)**2+Math.sin(q*w)**2)/3);
      linear.push(a*t**4);
      weights.push(weight*wt*6*t**5);
    }
  }
  function crystal(m,g,j){
    const dispersion=d.map(v=>j*v),continuum=linear.map(v=>j*v);
    function variance(r,T,quantum){
      let s=0;
      // Integrate the leading small-q term T/(r+j*a*t^4) analytically
      // along each ray. This keeps the classical limit accurate as r -> 0+.
      if(T>0)for(const [a,w] of rays){
        const b=Math.sqrt(r/(j*a));
        s+=3*T*w/(j*a)*(1-b*Math.atan2(1,b));
      }
      for(let i=0;i<dispersion.length;i++){
        if(T>0)s-=weights[i]*T/(r+continuum[i]);
        const c=r+dispersion[i];
        if(!quantum){s+=weights[i]*T/c;continue;}
        const omega=Math.sqrt(c/m);
        const invCoth=T===0||omega>40*T?1:Math.tanh(omega/(2*T));
        s+=weights[i]/(2*m*omega*invCoth);
      }
      return s;
    }
    function residual(r,T,q){return r+1+j-3*g*variance(r,T,q)}
    function root(T,q){
      if(residual(0,T,q)>=0)return null;
      let lo=0,hi=1;
      while(residual(hi,T,q)<0)hi*=2;
      for(let i=0;i<34;i++){
        const mid=(hi+lo)/2;
        if(residual(mid,T,q)<0)lo=mid;else hi=mid;
      }
      return (lo+hi)/2;
    }
    function sample(q){
      let start=0;
      if(residual(0,0,q)>=0){
        if(residual(0,.6,q)>=0)return [];
        let lo=0,hi=.6;
        for(let i=0;i<34;i++){
          const t=(lo+hi)/2;
          if(residual(0,t,q)<0)hi=t;else lo=t;
        }
        start=hi;
      }
      const points=[];
      for(let i=0;i<=60;i++){
        const t=start+(.6-start)*(i/60)**1.65;
        const r=root(t,q);
        if(r!==null)points.push([t,r]);
      }
      return points;
    }
    return {root,variance,sample};
  }
  return {well,crystal,potential};
}

(()=>{
  const root=document.querySelector('[data-plot="quantum"] .plot');
  if(!root)return;
  const model=quantumPolarModel(),zh=document.documentElement.lang==='zh-CN';
  const L=(cn,en)=>zh?cn:en;
  const blue='var(--blue)',red='var(--red)',muted='var(--muted)',rule='var(--rule)',ink='var(--ink)';
  const fmt=(n,p=3)=>n.toFixed(p).replace('-','−');
  const controls=[
    ['m',L('模式质量 M','Mode mass M'),1,12,.25,4],
    ['g',L('四次项 g','Quartic term g'),.5,1.2,.05,.8],
    ['j',L('胞间耦合 j','Coupling j'),.04,.50,.01,.2],
    ['T',L('温度 T','Temperature T'),0,.6,.005,0]
  ];
  const panel=(key,title)=>`<div><div class="art-title">${title}</div><div data-qview="${key}"></div></div>`;
  root.classList.add('illustration','quantum');
  root.innerHTML=`<div class="presets">
    <button type="button" data-case="0">${L('恢复初值','Reset')}</button>
    <button type="button" data-case="1">${L('只增强耦合','Stronger coupling only')}</button>
    <button type="button" data-case="2">${L('只增大质量','Heavier mass only')}</button></div>
    <div class="q-controls">${controls.map(([key,label,min,max,step,val])=>`<label class="art-range"><span>${label}</span><input type="range" data-param="${key}" aria-label="${label}" min="${min}" max="${max}" step="${step}" value="${val}"><output></output></label>`).join('')}</div>
    <div class="art-pair">${panel('well',L('孤立双阱 · 势能 V(u)','Isolated well · Potential V(u)'))}
    ${panel('density',L('基态概率密度 |ψ₀(u)|²','Ground-state density |ψ₀(u)|²'))}</div>
    <div class="q-key"><span>${L('晶体','Crystal')}</span><span class="q-blue">${L('量子','Quantum')}</span><span class="q-red">${L('经典','Classical')}</span></div>
    <div class="art-pair">${panel('mode',L('均匀模频率平方 r/M','Squared frequency r/M'))}
    ${panel('response',L('介电响应 1/r','Dielectric response 1/r'))}</div>
    <div class="q-read" aria-live="polite" aria-atomic="true"></div>`;
  const inputs=[...root.querySelectorAll('input')];
  const view=key=>root.querySelector(`[data-qview="${key}"]`);
  const svg=(body,title)=>`<svg role="img" aria-label="${title}" viewBox="0 0 326 184">${body}</svg>`;
  const label=(x,y,s,anchor='middle',fill=muted)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${fill}" style="font-size:13px">${s}</text>`;
  const line=(x,y,X,Y,c=rule,dash='')=>`<path d="M${x},${y}L${X},${Y}" fill="none" stroke="${c}" stroke-dasharray="${dash}"/>`;
  const dot=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="var(--panel)" stroke-width="1.3"/>`;
  const left=47,right=302,top=12,bottom=150;
  function axes(X,Y,xTicks,yTicks,unit){
    return yTicks.map(y=>line(left,Y(y),right,Y(y))+label(left-7,Y(y)+4,String(+y.toPrecision(4)).replace('-','−'),'end')).join('')
      +xTicks.map(x=>line(X(x),bottom,X(x),bottom+5,muted)+label(X(x),bottom+20,String(x).replace('-','−'))).join('')
      +line(left,bottom,right,bottom,muted)+line(left,top,left,bottom,muted)+label(324,170,unit,'end',ink);
  }
  function path(points,X,Y,color,dash=''){
    const d=points.map(([x,y],i)=>(i?'L':'M')+X(x).toFixed(2)+','+Y(y).toFixed(2)).join('');
    return `<path d="${d}" stroke="${color}" stroke-width="2.35" stroke-dasharray="${dash}" fill="none" stroke-linejoin="round"/>`;
  }
  function drawWell(m,g){
    const {E,density,h}=model.well(m,g);
    const X=x=>left+(x+3)*(right-left)/6,Y=y=>bottom-(y+.6)*(bottom-top)/1.2;
    const Z=y=>bottom-y*(bottom-top)/.8;
    const p=[],rho=[];
    for(let i=-240;i<240;i++){
      const u=(i+.5)*h,v=model.potential(u,g);
      if(v<=.6)p.push([u,v]);
      rho.push([u,density[i<0?-i-1:i]]);
    }
    const ticks=[-3,-2,-1,0,1,2,3];
    const pot=axes(X,Y,ticks,[-.6,-.3,0,.3,.6],'u')+line(left,Y(0),right,Y(0),muted,'2 3')
      +path(p,X,Y,ink)+line(X(-2.45),Y(E),X(2.45),Y(E),blue,'6 3')
      +label((left+right)/2,29,`E₀ = ${fmt(E,4)}`,'middle',blue);
    const prob=axes(X,Z,ticks,[0,.2,.4,.6,.8],'u')+line(X(0),top,X(0),bottom,muted,'2 3')
      +path(rho,X,Z,blue)+label(right-4,29,'⟨u⟩₀ = 0','end',ink);
    const s2=2*h*density.reduce((s,p,i)=>s+p*((i+.5)*h)**2,0);
    const read=s=>'<div class="q-local">'+s+'</div>';
    view('well').innerHTML=svg(pot,L('双阱势能与基态能量','Potential and ground energy')+' '+fmt(E,4))+read(L('势垒高度 ','Barrier height ')+fmt(.25/g,4));
    view('density').innerHTML=svg(prob,L('偶对称的基态概率密度','Even ground-state probability density'))+read('⟨u²⟩₀ = '+fmt(s2,4));
  }

  let previousWell,previousCrystal,lattice,curves;
  function drawCrystal(m,T){
    const roots=[true,false].map(q=>lattice.root(T,q));
    const X=t=>left+t*(right-left)/.6;
    for(const response of [false,true]){
      const peak=Math.max(...curves.map(arr=>arr.at(-1)?.[1]??0))/m;
      const ymax=[.02,.04,.08,.12,.2,.4,.6,.8,1,1.2,1.6].find(v=>v>=peak);
      const Y=r=>bottom-(bottom-top)*(response?(Math.log10(1/r)+1)/4:r/m/ymax);
      const ticks=response?[.1,1,10,100,1000]:[0,1,2,3,4].map(i=>i*ymax/4);
      let graph=axes(X,v=>Y(response?1/v:v*m),[0,.1,.2,.3,.4,.5,.6],ticks,'T');
      graph+=line(X(T),top,X(T),bottom,ink,'3 3');
      for(const i of [0,1]){
        const c=i?red:blue;
        let points=curves[i];
        if(response){
          // Intersect the polyline with the frame at 1/r=1000.
          const k=points.findIndex(([,r])=>r>=.001);
          if(k<0)continue;
          if(k>0){
            const [a,lo]=points[k-1],[b,hi]=points[k];
            points=[[a+(b-a)*(.001-lo)/(hi-lo),.001],...points.slice(k)];
          }
        }
        graph+=path(points,X,Y,c,i?'6 4':'');
      }
      roots.forEach((r,i)=>{if(r!==null&&Y(r)>=top)graph+=dot(X(T),Y(r),i?red:blue)});
      const key=response?'response':'mode';
      view(key).innerHTML=svg(graph,view(key).previousElementSibling.textContent+L('随温度变化',' vs temperature'));
    }
    const value=x=>x<.0001||x>1e4?x.toExponential(2):String(+x.toPrecision(4));
    root.querySelector('.q-read').innerHTML=roots.map((r,i)=>{
      const name=i?L('经典','Classical'):L('量子','Quantum');
      const desc=r===null?L('无正根','No positive root'):`<span>s² = ${value(lattice.variance(r,T,!i))}</span><span>r/M = ${value(r/m)}</span><span>1/r = ${value(1/r)}${r<.001?L('（超出纵轴）',' (off scale)'):''}</span>`;
      return `<div><b>${name}</b>${desc}</div>`;
    }).join('');
  }
  function update(){
    const [m,g,j,T]=inputs.map(input=>{
      const val=input.valueAsNumber;
      input.nextElementSibling.value=fmt(val,input.dataset.param==='T'?3:2);
      return val;
    });
    if(previousWell!==m+','+g){
      drawWell(m,g);
      previousWell=m+','+g;
    }
    if(previousCrystal!==previousWell+','+j){
      lattice=model.crystal(m,g,j);
      curves=[true,false].map(q=>lattice.sample(q));
      previousCrystal=previousWell+','+j;
    }
    drawCrystal(m,T);
  }
  root.querySelectorAll('[data-case]').forEach(button=>button.onclick=()=>{
    const example=Number(button.dataset.case);
    inputs.forEach((input,i)=>{input.value=controls[i][5]});
    if(example===1)inputs[2].value=.24;
    if(example===2)inputs[0].value=6;
    update();
  });
  inputs.forEach(input=>input.oninput=update);
  update();
})();
