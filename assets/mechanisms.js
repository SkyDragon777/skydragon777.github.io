// Interactive figures for Study 03. Phasors use the positive exponential convention.
(()=>{
  const L=(zh,en)=>document.documentElement.lang==='zh-CN'?zh:en;
  const {sin,cos,PI,abs}=Math;
  const rad=PI/180;
  const red='var(--red)',blue='var(--blue)',ink='var(--ink)',muted='var(--muted)',rule='var(--rule)';
  const fmt=(n,d=2)=>String(Number(n.toFixed(d))).replace('-','−');
  const label=(x,y,t,c=muted,anchor='middle')=>
    `<text x="${x}" y="${y}" fill="${c}" text-anchor="${anchor}">${t}</text>`;
  const line=(x,y,X,Y,c=rule,w=1.4,dash='none')=>
    `<path d="M${x} ${y}L${X} ${Y}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}"/>`;
  const dot=(x,y,c,r=6,fill='var(--panel)')=>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="2.7"/>`;
  function arrow(x,y,X,Y,c,dash='none'){
    const len=Math.hypot(X-x,Y-y);
    if(len<.01)return '';
    const angle=180*Math.atan2(Y-y,X-x)/PI;
    const head=Math.min(14,len/2);
    return `<g transform="translate(${x} ${y}) rotate(${angle})">`+
      line(0,0,len-head*.85,0,c,dash==='none'?4:2.4,dash)+
      `<path d="M${len} 0l${-head} ${head*.45}v${-head*.9}Z" fill="${c}"/></g>`;
  }
  const x=t=>75+525*t;
  const curve=(fn,c)=>`<polyline points="${Array.from({length:241},(_,i)=>
    x(i/240).toFixed(2)+','+fn(i/240).toFixed(2)).join(' ')}" stroke="${c}" stroke-width="3.6" fill="none"/>`;
  const axes=(y,ticks,n,scale,unit,title,guide)=>
    label(x(0),28,title,ink,'start')+
    ticks.map(t=>line(x(0),y(t),x(1),y(t),t===0?muted:rule)+label(x(0)-12,y(t)+6,fmt(t),muted,'end')).join('')+
    line(x(guide),y(ticks[0]),x(guide),y(ticks.at(-1)),muted,1.6,'5 6')+
    Array.from({length:n+1},(_,i)=>label(x(i/n),y(ticks[0])+30,fmt(i*scale/n))).join('')+
    label(x(.5),y(ticks[0])+64,unit,ink);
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

  setup('parity',362,[['+k',red],['−k',blue],[L('配对和','Pair sum'),ink]],
    [['a',-1,1,.01,0],['φ',-90,90,1,60]],(a,phi)=>{
      const g=sin(phi*rad);
      function row(y,title,u,v){
        return label(20,y,title,ink,'start')+line(316,y+12,316,y+119,muted)+
          [u,v,u+v].map((n,i)=>{
            const Y=y+32+i*34,c=[red,blue,ink][i],X=316+106*n;
            return label(70,Y+7,['+k','−k','Σ'][i],c,'end')+
              (abs(n)<1e-8?dot(316,Y,c,4):line(316,Y,X,Y,c,14))+
              label(615,Y+7,fmt(n),c,'end');
          }).join('');
      }
      const graphic=row(28,L('占据数贡献','Population term'),1+a,a-1)+line(20,175,620,175)+
        row(209,L('模间方向因子','Interbranch factor'),g,g);
      return {graphic,values:[fmt(a),phi+'°'],summary:`Σ n v = ${fmt(2*a)}　·　Σ G = ${fmt(2*g)}`};
    });

  // d0=3, a=g=m=kBT=1. Probe eigenvalues at E=.6, linear response at E=0.
  setup('isospectral',527,[['d₁',blue],['d₂',red],['−R₀ G',ink]],
    [['λ',-1,1,.01,1],['ka / π',-1,1,.01,.5]],(lambda,h)=>{
      const u=(h+1)/2;
      const spectrum=t=>Math.hypot(1,cos(2*PI*t-PI),.6*lambda*sin(2*PI*t-PI));
      const weight=t=>{
        const k=2*PI*t-PI,r2=1+cos(k)**2;
        return 3*lambda*sin(k)**2/(r2*(9-r2));
      };
      function panel(y,ticks,title){
        return label(x(0),y(ticks.at(-1))-22,title,ink,'start')+
          ticks.map(n=>line(x(0),y(n),x(1),y(n),n===0?muted:rule)+
            label(x(0)-12,y(n)+7,fmt(n),muted,'end')).join('')+
          line(x(u),y(ticks[0]),x(u),y(ticks.at(-1)),muted,1.5,'5 6');
      }
      const y1=n=>230-56*(n-1.5),y2=n=>369-210*n;
      const graphic=panel(y1,[1.5,2,3,4,4.5],L('频率平方','Squared frequencies')+'    E = 0.6')+
        curve(t=>y1(3-spectrum(t)),blue)+curve(t=>y1(3+spectrum(t)),red)+
        dot(x(u),y1(3-spectrum(u)),blue)+dot(x(u),y1(3+spectrum(u)),red)+
        panel(y2,[-.4,-.2,0,.2,.4],L('慢驱权重','Slow response weight')+'    E → 0')+
        curve(t=>y2(weight(t)),ink)+dot(x(u),y2(weight(u)),ink)+
        [-1,-.5,0,.5,1].map(n=>label(x((n+1)/2),482,fmt(n))).join('')+
        label(x(.5),515,'ka / π',ink);
      const summary='d₁ = '+fmt(3-spectrum(u),3)+'　·　d₂ = '+fmt(3+spectrum(u),3)+'　·　−R₀ G = '+fmt(weight(u),3);
      return {graphic,values:[fmt(lambda),fmt(h)],summary};
    });
  const comparison=document.querySelector('[data-plot="isospectral"] .controls');
  if(comparison){
    const flip=document.createElement('button'),field=comparison.querySelector('input');
    flip.type='button';
    flip.className='reverse-sign';
    flip.textContent=L('交换左右键 · λ → −λ','Swap bonds · λ → −λ');
    flip.onclick=()=>{
      field.value=-Number(field.value);
      field.dispatchEvent(new Event('input',{bubbles:true}));
    };
    comparison.append(flip);
    const refresh=()=>{flip.disabled=Number(field.value)===0};
    field.addEventListener('input',refresh);
    refresh();
  }

  setup('paths',399,[[L('通道 1','Path 1'),red],[L('通道 2','Path 2'),blue],[L('合振幅','Resultant'),ink,true]],
    [['θ',-180,180,1,65],['φ',-180,180,1,75]],(theta,phi)=>{
      function pair(y,sign,sub){
        const phase=(theta+sign*phi)*rad,X=211+77*cos(phase),Y=y-77*sin(phase);
        const W=2+2*cos(phase);
        const graphic=line(38,y,321,y)+line(134,y-90,134,y+90)+
          label(123,y-72,'Im',muted,'end')+label(322,y-10,'Re')+
          `<circle cx="211" cy="${y}" r="77" stroke="${rule}" fill="none" stroke-dasharray="4 6"/>`+
          arrow(134,y,211,y,red)+arrow(211,y,X,Y,blue)+
          arrow(134,y,X,Y,ink,'7 5')+dot(134,y,ink,4)+dot(X,Y,ink,4,ink)+
          label(482,y-22,`θ ${sign===1?'+':'−'} φ = ${fmt(theta+sign*phi)}°`)+
          label(482,y+22,`|A${sub}|² = ${fmt(W)}`,ink);
        return {graphic,W};
      }
      const p=pair(98,1,'₊'),m=pair(301,-1,'₋');
      return {graphic:p.graphic+line(24,199,616,199)+m.graphic,values:[theta+'°',phi+'°'],
        summary:`|A₊|² − |A₋|² = −4 sin θ sin φ = ${fmt(p.W-m.W)}`};
    });

  setup('delay',393,[[L('实部','Real part'),red],[L('虚部','Imaginary part'),blue]],
    [['τP',0,10,.01,0],['τq',0,10,.01,5.29]],(p,q)=>{
      function ratio(f){
        const a=2*PI*f*p/1000,b=2*PI*f*q/1000;
        return [-31.42*(1+a*b)/(1+b*b),31.42*(b-a)/(1+b*b)];
      }
      const complex=f=>{
        const [re,im]=ratio(f);
        return fmt(re,1)+(im<0?' − ':' + ')+fmt(abs(im),1)+'i V';
      };
      const min=Math.min(-40,...Array.from({length:241},(_,i)=>Math.min(...ratio(i/4))));
      const lo=20*Math.floor(min/20),y=t=>315-261*(t-lo)/(20-lo);
      const ticks=Array.from({length:2-lo/20},(_,i)=>lo+i*20);
      const graphic=axes(y,ticks,6,60,L('频率 (Hz)','Frequency (Hz)'),'Π (V)',1/6)+
        curve(t=>y(ratio(t*60)[0]),red)+curve(t=>y(ratio(t*60)[1]),blue)+
        dot(x(1/6),y(-28.3),red)+dot(x(1/6),y(9.4),blue);
      return {graphic,values:[fmt(p)+' ms',fmt(q)+' ms'],summary:`Π(10 Hz) = ${complex(10)}　·　Π(30 Hz) = ${complex(30)}`};
    });

  setup('walls',356,[[L('左壁','Left wall'),blue],[L('右壁','Right wall'),red]],
    [['dᵥ',-1,1,.01,.35],['c',0,1,.01,.6]],(d,c)=>{
      const left=1-d,right=1+d,j=c*d;
      const graphic=label(320,25,L('沿畴扩张方向','Along the expansion axis'),ink)+
        arrow(210,90,210-91*left,90,blue)+arrow(430,90,430+91*right,90,red)+
        label(175,65,'vL = '+fmt(left),blue)+label(465,65,'vR = '+fmt(right),red)+
        `<rect x="28" y="117" width="584" height="75" fill="var(--hover)" stroke="${rule}"/>
        <rect x="210" y="117" width="220" height="75" fill="var(--sage)" fill-opacity=".17"/>`+
        line(210,113,210,196,blue,6)+line(430,113,430,196,red,6)+
        [119,320,521].map((X,i)=>label(X,163,(i===1?'+':'−')+'Pₛ',ink)).join('')+
        label(320,245,L('沿电场的净投影','Net projection along the field'),ink)+
        line(76,285,564,285)+line(320,272,320,298,muted)+
        arrow(320,285,320+244*j,285,ink)+dot(320,285,ink,4)+
        label(76,330,'−1')+label(320,330,'0')+label(564,330,'+1');
      return {graphic,values:[fmt(d),fmt(c)],summary:L('归一化翻转率 = 1　·　熵流因子','Normalized switching rate = 1　·　Entropy factor')+' c dᵥ = '+fmt(j,3)};
    });

  // The exact initial fraction 92/105 makes the fundamental pass through (0.5,120).
  setup('cubic',393,[[L('基波','Fundamental'),red],[L('三次谐波','Third harmonic'),blue]],
    [[L('三次项','Cubic share'),0,105,1,92],['V₀',0,1,.01,.8]],(share,v)=>{
      const r=share/105,q3=t=>700*r*t**3,q1=t=>700*(1-r)*t+q3(t);
      const y=n=>315-260*n/700;
      const graphic=axes(y,[0,175,350,525,700],5,1,L('电压幅值 (kV)','Voltage amplitude (kV)'),'q (W/m²)',v)+
        curve(t=>y(q1(t)),red)+curve(t=>y(q3(t)),blue)+
        dot(x(v),y(q1(v)),red,5,red)+dot(x(v),y(q3(v)),blue,5,blue)+
        [[.5,120],[.8,410],[1,700]].map(([u,w])=>dot(x(u),y(w),ink,7)).join('');
      return {graphic,values:[fmt(r*100,1)+'%',fmt(v)+' kV'],
        summary:`q₁ = ${fmt(q1(v),1)} W/m²　·　q₃ = ${fmt(q3(v),1)} W/m²`};
    });
})();
