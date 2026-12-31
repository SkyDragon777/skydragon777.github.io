(()=>{
  const L=(zh,en)=>document.documentElement.lang==='zh-CN'?zh:en;
  const {sin,cos,PI,abs}=Math;
  const red='var(--red)',blue='var(--blue)',ink='var(--ink)',muted='var(--muted)',rule='var(--rule)';
  const fmt=(n,d=2)=>String(Number(n.toFixed(d))).replace('-','−');
  const label=(x,y,t,c=muted,anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}">${t}</text>`;
  const line=(x,y,X,Y,c=rule,w=1.4,dash='none')=>
    `<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
  const dot=(x,y,c,r=6,fill='var(--panel)')=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="2.7"/>`;
  const x=t=>75+525*t;
  function setup(key,height,keys,controls,draw){
    const figure=document.querySelector('[data-plot="'+key+'"]'),plot=figure.querySelector('.plot');
    plot.classList.add('peltier-plot','mechanism-plot');
    const legend=keys.map(([t,c,dashed])=>
      `<span style="--color:${c}" class="${dashed?'dashed':''}">${t}</span>`).join('');
    const sliders=controls.map(([t,min,max,step,value])=>
      `<label class="control">${t}<input aria-label="${t}" type="range" min="${min}" max="${max}" step="${step}" value="${value}"><output></output></label>`).join('');
    plot.innerHTML=`<div class="legend">${legend}</div>
      <svg role="img" aria-label="${figure.querySelector('strong').textContent}" viewBox="0 0 640 ${height}"></svg>
      <div class="controls">${sliders}</div><div class="readout" aria-live="polite"></div>`;
    const inputs=[...plot.querySelectorAll('input')];
    function update(){
      const {graphic,values,summary}=draw(...inputs.map(el=>Number(el.value)));
      inputs.forEach((el,i)=>{
        el.nextElementSibling.value=values[i];
        el.setAttribute('aria-valuetext',values[i]);
      });
      plot.querySelector('svg').innerHTML=graphic;
      plot.querySelector('.readout').textContent=summary;
    }
    inputs.forEach(el=>el.oninput=update);
    update();
  }


  // Cell-centred finite volumes. The two load cases share the complex tridiagonal
  // factorization. End cells have one neighbour and prescribed source power.
  function profiles(depth,f,skip){
    const n=6000,dx=.001/n,m=6*depth,b=2*PI*f*dx*dx/1.03e-6;
    const re=new Float64Array(n),im=new Float64Array(n);
    for(let j=0;j<n;j++){
      const a=(j===0||j===n-1?1:2)-(j?re[j-1]:0),c=b-(j?im[j-1]:0);
      re[j]=a/(a*a+c*c);
      im[j]=-c/(a*a+c*c);
    }
    function solve(count){
      const r=new Float64Array(n),i=new Float64Array(n);
      for(let j=0;j<n;j++){
        const load=(j<count?-1:j>=n-count?1:0)*225e3*dx/(2.61*count);
        const a=load+(j?r[j-1]:0),c=j?i[j-1]:0;
        r[j]=a*re[j]-c*im[j];
        i[j]=a*im[j]+c*re[j];
      }
      for(let j=n-2;j>=0;j--){
        r[j]+=re[j]*r[j+1]-im[j]*i[j+1];
        i[j]+=re[j]*i[j+1]+im[j]*r[j+1];
      }
      return Array.from({length:60},(_,p)=>{
        let a=0,c=0;
        for(let j=p*100;j<(p+1)*100;j++){a+=r[j];c+=i[j]}
        return [a/100,c/100];
      });
    }
    const sheet=solve(1),layer=solve(m);
    let uu=0,vv=0,rr=0,ii=0,ss=0;
    for(let j=skip;j<60-skip;j++){
      const [u,v]=sheet[j],[a,c]=layer[j];
      uu+=u*u+v*v;vv+=a*a+c*c;rr+=u*a+v*c;ii+=u*c-v*a;
    }
    const pixels=sheet.map(([u,v],j)=>{
      const fit=(rr*u-ii*v)/uu,[a,c]=layer[j];
      const residual=Math.hypot(a-fit,c-(rr*v+ii*u)/uu);
      if(j>=skip&&j<60-skip)ss+=residual**2;
      return {fit,real:a,residual};
    });
    return {pixels:pixels.slice(30),percent:100*Math.sqrt(ss/vv)};
  }
  function ramp(u,eta){return sin(u)+eta*(sin(3*u)+sin(5*u))}
  function pulse(field,eta,tau){
    const crossing=threshold=>{
      let lo=0,hi=PI/2;
      for(let j=0;j<50;j++){
        const v=(lo+hi)/2;
        if(field*ramp(v,eta)<threshold)lo=v;else hi=v;
      }
      return (lo+hi)/2;
    };
    const a=crossing(.08),b=crossing(.14),ms=100/(2*PI);
    const harmonics=[1,3,5].map(n=>{
      const peak=4*abs(sin(n*(b-a)/2))/(n*PI);
      return [peak,peak/Math.hypot(1,n*tau/ms)];
    });
    return {start:a*ms,end:b*ms,dt:(b-a)*ms,harmonics};
  }
  const band=(a,b,y,h)=>`<rect x="${a}" y="${y}" width="${b-a}" height="${h}" fill="var(--sage)" opacity=".22"/>`;
  const grid=(y,ticks,digits=2)=>ticks.map(v=>
    line(x(0),y(v),x(1),y(v),v===0?muted:rule)+label(64,y(v)+6,fmt(v,digits),muted,'end')).join('');
  setup('inverse',452,[[L('有限电卡层','Caloric layer'),red],[L('拟合面源','Sheet fit'),blue,true],
    [L('未参与拟合','Excluded'),muted]],
    [[L('每端层厚','Depth'),5,100,1,50],[L('频率','Frequency'),1,60,1,10],[L('每端舍去','Omit per end'),0,3,1,1]],
    (depth,f,skip)=>{
      const {pixels,percent}=profiles(depth,f,skip),X=j=>x((j+.5)/30);
      const size=Math.ceil(Math.max(...pixels.flatMap(p=>[abs(p.fit),abs(p.real)]))*1.1);
      const y=t=>193-140*t/size;
      const max=Math.max(.001,...pixels.map(p=>p.residual))*1.08;
      const z=t=>376-85*t/max;
      const trace=(name,colour,dash)=>`<polyline points="${pixels.map((p,j)=>X(j)+','+y(p[name])).join(' ')}" stroke="${colour}" stroke-width="3" stroke-dasharray="${dash}" fill="none"/>`;
      let graphic=label(75,26,L('同相温度 / mK','In-phase temperature / mK'),ink,'start')+
        label(600,26,L('中心 → 端面','Centre → face'),muted,'end')+
        band(x(1-skip/30),x(1),44,188)+band(x(1-skip/30),x(1),284,92)+
        grid(y,[-size/4,0,size/2,size])+trace('real',red,'none')+trace('fit',blue,'7 5')+
        label(75,265,L('复残差的模 / mK','Residual magnitude / mK'),ink,'start')+
        grid(z,[0,max/2,max],4);
      pixels.forEach((p,j)=>{
        const c=j>=30-skip?muted:ink;
        graphic+=line(X(j),376,X(j),z(p.residual),c,3)+dot(X(j),z(p.residual),c,2.1,c);
      });
      for(let j=0;j<=5;j++)graphic+=label(x(j/5),403,j*100);
      graphic+=label(x(.5),440,L('到中央截面的距离 / μm','Distance from midplane / μm'),ink);
      return {graphic,values:[depth+' μm',f+' Hz',skip+L(' 像素',' px')],
        summary:L('相对复残差 ','Relative residual ')+(percent<.0005?'< 0.0005':percent.toFixed(3))+'%  ·  '+
        (60-2*skip)+L(' 个像素参与拟合',' fitted pixels')};
    });
  setup('sweep',460,[[L('上升沿','Rising edge'),ink],[L('矩形脉冲','Pulse'),red],[L('弛豫后','Relaxed'),blue]],
    [[L('场幅','Peak field'),.2,1,.01,1],[L('波形权重 η','Weight η'),-.05,.05,.005,0],
      [L('弛豫时间','Relaxation'),0,30,.5,5]],(field,eta,tau)=>{
      const {start,end,dt,harmonics}=pulse(field,eta,tau);
      const span=Math.max(5,5*Math.ceil(end*1.3/5));
      const E=t=>field*ramp(2*PI*t*span/100,eta);
      const y=v=>197-148*v/E(1);
      let graphic=label(75,26,L('电场 / (kV/mm)','Field / (kV/mm)'),ink,'start')+
        label(600,26,'Δt = '+dt.toFixed(3)+' ms',ink,'end')+
        band(x(start/span),x(end/span),44,153)+grid(y,[0,.08,.14])+
        `<polyline points="${Array.from({length:121},(_,j)=>x(j/120)+','+y(E(j/120))).join(' ')}" stroke="${ink}" stroke-width="3" fill="none"/>`;
      for(const t of [start,end])graphic+=dot(x(t/span),y(E(t/span)),red,4);
      for(let j=0;j<=5;j++)graphic+=label(x(j/5),222,fmt(j*span/5)+(j===5?' ms':''));
      graphic+=label(75,272,L('温变振幅 / 脉冲高度 (%)','Amplitude / pulse height (%)'),ink,'start');
      const top=Math.ceil(110*harmonics[0][0]),z=v=>418-117*v/top;
      graphic+=grid(z,[0,top/2,top]);
      harmonics.forEach((pair,j)=>{
        const mid=x((j+.5)/3);
        pair.forEach((v,i)=>{
          const X=mid+(i?32:-32),c=i?blue:red;
          graphic+=line(X,418,X,z(100*v),c,34)+label(X,z(100*v)-8,fmt(100*v),c);
        });
        graphic+=label(mid,448,(1+j*2)+'f',ink);
      });
      return {graphic,values:[fmt(field)+' kV/mm',fmt(eta,3),fmt(tau)+' ms'],
        summary:'Δt = '+dt.toFixed(3)+' ms  ·  '+L('基波上限 ','Fundamental bound ')+fmt(4*dt)+'%  ·  '+
        L('弛豫后 ','Relaxed ')+fmt(100*harmonics[0][1])+'%'};
    });
})();
