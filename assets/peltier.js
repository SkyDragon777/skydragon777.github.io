// Figures for the dielectric Peltier manuscript. All readouts use the plotted functions.
(()=>{
  const L=(cn,en)=>document.documentElement.lang==='zh-CN'?cn:en;
  const {PI,sin,cos,sinh,cosh,sqrt,log10,abs}=Math;
  const x=t=>72+516*t;
  const red='var(--red)',blue='var(--blue)',muted='var(--muted)',ink='var(--ink)';
  const fmt=(n,d=1)=>Number(n.toFixed(d)).toString().replace('-','−');
  const label=(px,py,t,fill=muted,anchor='middle')=>
    `<text x="${px}" y="${py}" fill="${fill}" text-anchor="${anchor}">${t}</text>`;
  const line=(a,b,c,d,stroke='var(--rule)',dash='')=>
    `<path d="M${a} ${b}L${c} ${d}" stroke="${stroke}" stroke-width="1.4" stroke-dasharray="${dash||'none'}"/>`;
  const dot=(t,y,color)=>`<circle cx="${x(t)}" cy="${y}" r="6" fill="${color}" stroke="var(--panel)" stroke-width="2"/>`;
  const curve=(fn,color,dash='none',steps=200)=>{
    const path=Array.from({length:steps+1},(_,i)=>x(i/steps).toFixed(2)+','+fn(i/steps).toFixed(2)).join(' ');
    return `<polyline points="${path}" stroke="${color}" fill="none" stroke-width="3.6" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  };
  const grid=(top,bottom,name,ticks,axis,guide=.5)=>
    label(x(0),top-21,name,ink,'start')+
    ticks.map(([v,t])=>line(x(0),v,x(1),v)+label(x(0)-11,v+6,t,muted,'end')).join('')+
    (guide===null?'':line(x(guide),top,x(guide),bottom,muted,'5 6'))+
    axis.map(([t,val])=>label(x(t),bottom+29,val)).join('');
  const halves=(y,m)=>[[y(m),fmt(m,2)],[y(0),0],[y(-m),fmt(-m,2)]];
  function setup(key,height,keys,controls,draw,choices,presets){
    const figure=document.querySelector('[data-plot="'+key+'"]'),plot=figure.querySelector('.plot');
    plot.classList.add('peltier-plot');
    const options=choices?`<div class="switch" role="group" aria-label="${presets?L('端点阻尼','End damping'):L('局域刚度','Local stiffnesses')}">${choices.map(c=>'<button>'+c+'</button>').join('')}</div>`:'';
    const legend=keys.map(([t,c,dashed])=>`<span style="--color:${c}" class="${dashed?'dashed':''}">${t}</span>`).join('');
    const sliders=controls.map(([t,min,max,step,v])=>
      `<label class="control">${t}<input aria-label="${t}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"><output></output></label>`).join('');
    plot.innerHTML=options+`<div class="legend">${legend}</div>
      <svg role="img" aria-label="${figure.querySelector('strong').textContent}" viewBox="0 0 640 ${height}"></svg>
      <div class="controls">${sliders}</div><div class="readout" aria-live="polite"></div>`;
    const inputs=[...plot.querySelectorAll('input')],buttons=[...plot.querySelectorAll('button')];
    let selected=0;
    function update(){
      const {graphic,values,summary}=draw(...inputs.map(el=>Number(el.value)),selected);
      inputs.forEach((el,i)=>{
        el.nextElementSibling.value=values[i];
        el.setAttribute('aria-valuetext',values[i]);
      });
      buttons.forEach((b,i)=>{
        const active=presets?Number(inputs[0].value)===presets[i]:i===selected;
        b.setAttribute('aria-pressed',active);
      });
      plot.querySelector('svg').innerHTML=graphic;
      plot.querySelector('.readout').textContent=summary;
    }
    inputs.forEach(el=>el.oninput=update);
    buttons.forEach((b,i)=>b.onclick=()=>{
      if(presets)inputs[0].value=presets[i];
      else selected=i;
      update();
    });
    update();
  }

  // Re[e^(i phase) (a+ib)/(c+id)]. Distances below are measured in diffusion lengths.
  function slab(f,phase){
    const ell=sqrt(3/(PI*f*2.5e6)),h=.0005/ell;
    const c=cosh(h)*cos(h),d=sinh(h)*sin(h);
    const re=(a,b)=>((a*c+b*d)*cos(phase)-(b*c-a*d)*sin(phase))/(c*c+d*d);
    const temperature=t=>{
      const z=(2*t-1)*h,a=sinh(z)*cos(z),b=cosh(z)*sin(z);
      return 1000*200*ell/6*re(a+b,b-a);
    };
    const flux=t=>{
      const z=(2*t-1)*h;
      return -200*re(cosh(z)*cos(z),sinh(z)*sin(z));
    };
    // Exact spatial mean over the last 170 micrometres. Integrate sinh(mu*x)
    // before the phase projection, with mu=(1+i)/ell and mu²=2i/ell².
    const width=.00017,z=h-width/ell;
    const windowMean=1000*200*ell**2/(6*width)*re(d-sinh(z)*sin(z),cosh(z)*cos(z)-c);
    return {ell,temperature,flux,drive:200*cos(phase),windowMean};
  }
  setup('diffusion',479,[[L('体热流模型','Bulk model'),red],[L('面热源模型','Surface model'),blue,true]],
    [[L('频率','Frequency'),.2,60,.2,10],[L('相位','Phase'),0,360,5,0]],(f,deg)=>{
      const {ell,temperature,flux,drive}=slab(f,deg*PI/180);
      // Set the scale from the edge phasor so it stays fixed over a phase sweep.
      const inPhase=slab(f,0),quadrature=slab(f,PI/2);
      const edgeAmplitude=Math.hypot(inPhase.temperature(1),quadrature.temperature(1));
      const windowAmplitude=Math.hypot(inPhase.windowMean,quadrature.windowMean);
      const range=[4,5,6,8,10,12,16,20,25,30,35,40].find(limit=>limit>edgeAmplitude);
      const yt=v=>132-80*v/range,yj=v=>366-80*v/260;
      const mid=flux(.5);
      const windows=[0,.83].map(t=>
        `<rect x="${x(t)}" y="52" width="${x(.17)-x(0)}" height="160" fill="var(--sage)" opacity=".16"/>`).join('');
      const graphic=windows+grid(52,212,L('瞬时温变 θ  (mK)  ·  两模型重合','Instantaneous θ  (mK)  ·  both models'),halves(yt,range),[])+
        curve(t=>yt(temperature(t)),ink)+
        label(x(.5),240,L('温差幅值  端面 / 取样区  ','Amplitude  ·  faces / windows   ')+
          (2*edgeAmplitude).toFixed(1)+' / '+(2*windowAmplitude).toFixed(1)+' mK',ink)+
        grid(286,446,L('总热流 J  (W/m²)','Total flux J  (W/m²)'),halves(yj,260),[[0,'0'],[.5,L('位置 x  (mm)','Position x  (mm)')],[1,'1']])+
        curve(t=>yj(flux(t)+drive),red)+curve(t=>yj(flux(t)),blue,'9 6')+
        dot(.5,yj(mid+drive),red)+dot(.5,yj(mid),blue);
      return {graphic,values:[fmt(f)+' Hz',deg+'°'],
        summary:L('扩散长度 ','Diffusion length ')+fmt(ell*1e3,3)+' mm   ·   '+L('中央瞬时热流（体 / 面）','Midpoint now (bulk / surface) ')+fmt(mid+drive)+' / '+fmt(mid)+' W/m²'};
    });

  setup('layer',352,[['200 W/m²',blue,true],['700 W/m²',red]],[[L('层厚','Thickness'),-1,2,.01,1]],power=>{
    const t=(power+1)/3,thickness=10**power;
    const amplitude=(pos,q)=>q/(20*PI*2.5*10**(3*pos-1));
    const y=k=>52+(2-log10(k))*58;
    const graphic=grid(52,284,L('绝热温变幅值  (K)','Adiabatic amplitude  (K)'),
      [100,10,1,.1,.01].map(k=>[y(k),k]),[.1,1,10,100].map((k,i)=>[i/3,k]),t)+
      label(x(.5),346,L('活性层厚度  (μm)','Active thickness  (μm)'))+
      curve(u=>y(amplitude(u,200)),blue,'9 6')+curve(u=>y(amplitude(u,700)),red)+
      dot(t,y(amplitude(t,200)),blue)+dot(t,y(amplitude(t,700)),red);
    return {graphic,values:[fmt(thickness,2)+' μm'],summary:L('所需温变','Required amplitude')+
      '   ·   200 W/m² → '+fmt(amplitude(t,200),3)+' K   ·   700 W/m² → '+fmt(amplitude(t,700),3)+' K'};
  });

  setup('bond',346,[['uᵢ',blue],['uⱼ',red,true]],[[L('相位差','Phase shift'),-180,180,5,60]],degrees=>{
    const phi=degrees*PI/180,v=sin(phi),y=u=>126-74*u;
    const graphic=grid(52,200,L('归一化位移','Normalized displacement'),halves(y,1),[[0,'0'],[.25,'π/2'],[.5,'π'],[.75,'3π/2'],[1,'2π']],null)+
      label(x(1),31,'Ωt',muted,'end')+curve(t=>y(cos(2*PI*t)),blue)+curve(t=>y(cos(2*PI*t+phi)),red,'10 6')+
      label(x(0),271,L('归一化键能流','Normalized bond current'),ink,'start')+
      line(x(0),302,x(1),302)+line(x(.5),290,x(.5),314,muted)+
      `<path d="M${x(.5)} 302h${v*258}" stroke="${v<0?blue:red}" stroke-width="10"/>`+
      label(x(0),335,'−1')+label(x(.5),335,'0')+label(x(1),335,'+1');
    return {graphic,values:[fmt(degrees)+'°'],summary:'sin φ = '+fmt(v,3)+'   ·   '+
      (abs(v)<1e-9?L('键能流为零','Zero current'):L('反转相位差，能流反向','Changing the sign of φ reverses the current'))};
  });

  setup('modes',481,[[L('低频支','Lower branch'),blue],[L('高频支','Upper branch'),red],[L('能流权重','Current weight'),ink]],
    [[L('波矢 ka/π','Wavevector ka/π'),0,1,.01,.65],[L('耦合 g','Coupling g'),0,1,.01,.6]],(k,g,swap)=>{
      const w=.1,delta=swap?-3:3;
      function modes(t){
        const h=PI*(t-.5),b=4*g*g*cos(h)**2,split=9+4*b;
        return [sqrt((7-sqrt(split))/2),sqrt((7+sqrt(split))/2),
          g*delta*(7-w*w)*sin(h)**2/((10-b)*(split-14*w*w+w**4))];
      }
      const yo=v=>211-(v-1)*100,yr=v=>355-340*v;
      const selected=[(1-k)/2,(1+k)/2];
      const graphic=grid(51,211,L('频率 Ω','Frequency Ω'),[1,1.5,2,2.5].map(v=>[yo(v),v]),[],null)+
        grid(270,440,L('能流权重 r','Current weight r'),halves(yr,.25),[[0,'−1'],[.25,'−0.5'],[.5,'0'],[.75,'0.5'],[1,'1']],null)+
        label(x(1),249,'ka/π',muted,'end')+
        selected.map(t=>line(x(t),51,x(t),211,muted,'5 6')+line(x(t),270,x(t),440,muted,'5 6')).join('')+
        [blue,red,ink].map((color,i)=>{
          const y=t=>(i===2?yr:yo)(modes(t)[i]);
          return curve(y,color)+selected.map(t=>dot(t,y(t),color)).join('');
        }).join('');
      let mean=0;
      for(let i=0;i<32;i++)mean+=modes(i/32)[2]/32;
      return {graphic,values:[fmt(k,2),fmt(g,2)],summary:'r(−k) = r(k) = '+fmt(modes(selected[1])[2],5)+
        '   ·   '+L('32 个波矢的平均值 ','32-point mean ')+fmt(mean,6)};
    },['A = 2, B = 5','A = 5, B = 2']);

  // Independent real-space calculation from scripts/check-peltier.py.
  const chain=JSON.parse(document.getElementById('spectrum').textContent);
  setup('cut',390,[[L('坐标 x','Site x'),blue],[L('坐标 y','Site y'),red]],
    [[L('第几条键','Bond'),1,12,1,6],[L('相位','Phase'),0,360,5,0]],(m,angle)=>{
      const phase=angle*PI/180;
      const now=([a,b])=>a*cos(phase)-b*sin(phase);
      const cut=chain.cuts[m-1], pos=i=>80+40*i, face=pos(m)-20;
      const values=[chain.left,cut.work,cut.storage,cut.current].map(now);
      const names=[L('热浴输入','Bath input'),L('外场做功','Drive power'),
        L('储能变化率','Storage rate'),L('向右流出','Outflow')];
      const signed=v=>(v>=0?'+':'−')+abs(v).toFixed(4);
      const graphic=`<rect x="49" width="${face-49}" y="31" height="62" rx="4" fill="var(--sage)" opacity=".17"/>`+
        label(22,70,'L',ink)+label(618,70,'R',ink)+line(38,63,602,63,muted)+
        Array.from({length:13},(_,i)=>`<circle cx="${pos(i)}" cy="63" r="10" stroke="var(--panel)" stroke-width="2" fill="${i%2?red:blue}"/>`).join('')+
        line(face,24,face,101,ink,'5 3')+label(face,19,'m = '+m,ink)+
        label(320,125,L('截面能流向右为正','Positive current points right'))+
        line(344,149,344,350,muted)+
        values.map((v,i)=>{
          const y=173+51*i,colour=i===3?red:blue;
          return label(19,y+7,names[i],i===3?red:ink,'start')+line(186,y,502,y)+
            `<path d="M344 ${y}h${1540*v}" stroke="${colour}" stroke-width="13"/>`+
            label(622,y+7,signed(v),colour,'end');
        }).join('')+line(18,298,622,298)+
        label(320,377,L('流出 = 热浴输入 + 外场做功 − 储能变化率','Outflow = bath input + drive power − storage rate'),ink);
      return {graphic,values:[String(m),angle+'°'],summary:
        L('左热浴输入 ','Left bath ')+signed(values[0])+L('　·　截面能流 ','   ·   Across cut ')+signed(values[3])};
    });

  // Fig. 6: precomputed real Lyapunov solutions, including the actual sign change.
  const samples=chain.contacts;
  const zeroIndex=samples.findIndex(row=>row[2]===0);
  const logPosition=gamma=>(log10(gamma)+2)/2;
  const contactTrace=(col,y,color,dash='none')=>{
    const points=samples.map(row=>x(logPosition(row[0])).toFixed(3)+','+y(row[col]).toFixed(4)).join(' ');
    return `<polyline points="${points}" stroke="${color}" fill="none" stroke-width="3.6" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  };
  setup('contacts',384,[[L('左热浴输入','Left bath input'),blue],[L('第六条键流出','Outflow on bond six'),red,true]],
    [['γ / Ω*',0,samples.length-1,1,zeroIndex]],index=>{
      const [gamma,bath,current]=samples[index],t=logPosition(gamma);
      const y=v=>247-1840*v;
      const ticks=[-.03,0,.03,.06,.09].map(v=>[y(v),fmt(v,2)]);
      const axis=[.01,.03,.1,.3,1].map(v=>[logPosition(v),v]);
      const fixed=logPosition(samples[zeroIndex][0]);
      const graphic=grid(52,302,L('慢驱功率系数','Slow-drive power coefficient'),ticks,axis,t)+
        line(x(0),y(0),x(1),y(0),muted)+contactTrace(1,y,blue)+contactTrace(2,y,red,'9 5')+
        `<circle cx="${x(fixed)}" cy="${y(0)}" r="6" fill="var(--panel)" stroke="${red}" stroke-width="2"/>`+
        label(x(fixed)+14,281,L('零点 0.032606','Zero at 0.032606'),red,'start')+
        dot(t,y(bath),blue)+dot(t,y(current),red)+
        label(x(.5),370,L('端点阻尼 γ / Ω*（对数刻度）','End damping γ / Ω*   (log scale)'),ink);
      const signed=v=>(v>0?'+':'')+v.toFixed(6).replace('-','−');
      return {graphic,values:[fmt(gamma,6)],summary:
        L('左热浴 ','Bath ')+signed(bath)+L('　·　外功 ','   ·   Work ')+signed(current-bath)+
        L('　·　流出 ','   ·   Outflow ')+signed(current)};
    },['γ / Ω* = 0.01',L('定位零点','Find zero'),'γ / Ω* = 0.5'],
    [0,zeroIndex,samples.findIndex(row=>row[0]===.5)]);

  // Fig. 7: dimensionless slope, with an open endpoint at loss of stiffness.
  const limitFlux=1.380649e-23*340*2*PI*10/(.4e-9)**2/4;
  setup('envelope',370,[[L('全区平均斜率 2Q|r̄₀|','Zone slope 2Q|r̄₀|'),blue],[L('上限 1','Bound 1'),red,true]],
    [[L('耦合 ρ','Coupling ρ'),0,.999,.001,.38],[L('刚度差 z','Contrast z'),.01,.99,.01,.43]],(rho,z)=>{
      const slope=u=>{
        const xi=z*sqrt(1-u*u);
        return u/(Math.hypot(xi,u)+xi);
      };
      const y=v=>283-221*v,s=slope(rho);
      const ticks=[0,.25,.5,.75,1].map(v=>[y(v),v]);
      const graphic=grid(54,283,L('无量纲斜率','Dimensionless slope'),ticks,[[0,0],[.25,.25],[.5,.5],[.75,.75],[1,1]],rho)+
        line(x(0),y(1),x(1),y(1),red,'9 6')+
        curve(t=>y(slope(t)),blue,'none',1000)+line(x(0),y(s),x(rho),y(s),muted,'4 6')+
        dot(rho,y(s),blue)+
        `<circle cx="${x(1)}" cy="${y(1)}" r="5" fill="var(--panel)" stroke="${blue}" stroke-width="2.5"/>`+
        label(x(.5),350,L('零场耦合 ρ = 2|g| / Q','Zero-field coupling ρ = 2|g| / Q'),ink);
      return {graphic,values:[fmt(rho,3),fmt(z,2)],summary:
        L('斜率 ','Slope ')+fmt(s,5)+L('　·　线性外推至 η₀ = Q/2 时 ','   ·   Linear extrapolation to η₀ = Q/2 gives ')+
        fmt(limitFlux*s,5)+' W/m²'};
    });
})();
