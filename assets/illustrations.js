// Interactive figures use the same coordinates and sign conventions as the manuscript.
(() => {
  const zh=document.documentElement.lang==='zh-CN';
  const L=(cn,en)=>zh?cn:en;
  const {PI:pi,cos,sin,sqrt,abs}=Math;
  const red='var(--red)',blue='var(--blue)',ink='var(--ink)',gray='var(--muted)',rule='var(--rule)',paper='var(--panel)',sage='var(--sage)';
  const fmt=(v,d=2)=> (abs(v)<.5*10**-d?0:v).toFixed(d).replace('-','−');
  const signed=(v,d=2)=>(v>=.5*10**-d?'+':'')+fmt(v,d);
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const tag=(v)=>`<div class="art-title">${v}</div>`;
  const image=(w,h,shapes,desc)=>`<svg role="img" aria-label="${desc}" viewBox="0 0 ${w} ${h}">${shapes}</svg>`;
  const label=(x,y,txt,color=gray,align='middle',size=13)=>`<text x="${x}" y="${y}" text-anchor="${align}" style="font-size:${size}px" fill="${color}">${txt}</text>`;
  const line=(x,y,u,v,c=rule,w=1,dash='')=>`<path d="M${x},${y}L${u},${v}" stroke="${c}" stroke-width="${w}" stroke-dasharray="${dash}" fill="none"/>`;
  const circle=(x,y,r,c,stroke='none',w=1.5)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
  const dot=(x,y,c,r=4.6)=>circle(x,y,r,c,paper,1.3);
  const arrow=(x,y,u,v,c,w=3.5)=>{
    const n=Math.hypot(u-x,v-y),a=Math.atan2(v-y,u-x)*180/pi;
    if(n<1)return circle(x,y,2,c);
    const h=Math.min(n,3*w),b=h*.52;
    return `<g transform="translate(${x},${y}) rotate(${a})">${line(0,0,n-h*.8,0,c,w)}<path d="M${n} 0l-${h} ${b}v-${b*2}Z" fill="${c}"/></g>`;
  };
  function curve(X,Y,fn,a,b,color,width=2.4,dash=''){
    const d=seq(200+1,i=>{
      const x=a+(b-a)*i/200;
      return (i?'L':'M')+X(x).toFixed(2)+','+Y(fn(x)).toFixed(2);
    });
    return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}" stroke-linejoin="round"/>`;
  }
  function plate(key){
    const el=document.querySelector(`[data-plot="${key}"] .plot`);
    el.classList.add('illustration');
    return el;
  }
  function switches(names,title){
    return `<div class="switch" role="group" aria-label="${title}">${names.map(n=>`<button type="button">${n}</button>`).join('')}</div>`;
  }
  function select(root,active,update){
    const buttons=[...root.querySelectorAll('.switch button')];
    const choose=i=>{
      buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
      update(i);
    };
    buttons.forEach((b,i)=>b.onclick=()=>choose(i));
    choose(active);
  }
  const range=(name,min,max,step,value)=>`<label class="art-range"><span>${name}</span><input type="range" aria-label="${name}" min="${min}" max="${max}" step="${step}" value="${value}"><output></output></label>`;
  const key=(name,c,dashed=false)=>`<span style="--color:${c};--line:${dashed?'dashed':'solid'}">${name}</span>`;
  const player=()=>`<button class="art-play" type="button"></button>`;
  // An off-screen, background, or static figure does not consume animation frames.
  function clock(root,paint){
    const button=root.querySelector('.art-play');
    const pref=matchMedia('(prefers-reduced-motion: reduce)');
    let enabled=!pref.matches, visible=false, suspended=false, last=null, raf=0;
    function tick(now){
      if(last===null||now-last>=32){
        paint(last===null?0:Math.min(.08,(now-last)/1000));
        last=now;
      }
      raf=requestAnimationFrame(tick);
    }
    function sync(){
      const run=enabled&&!suspended&&visible&&!document.hidden;
      cancelAnimationFrame(raf);
      last=null;
      button.hidden=suspended;
      button.textContent=enabled?L('Ⅱ  暂停','Ⅱ  Pause'):L('▷  播放','▷  Play');
      if(run)raf=requestAnimationFrame(tick);
    }
    const toggle=on=>{enabled=on;sync()};
    button.onclick=()=>toggle(!enabled);
    pref.addEventListener('change',e=>{if(e.matches)toggle(false)});
    document.addEventListener('visibilitychange',sync);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()},{threshold:0}).observe(root);
    sync();
    return {pause:()=>toggle(false),suspend:b=>{suspended=b;sync()}};
  }

  // One bond, two distinct rotation paths. Each curve is scaled by its own coefficient.
  function rotation(){
    const root=plate('rotation');
    const titles=[L('共同转动','Turn together'),L('只转一个','Turn one spin')];
    root.innerHTML=switches(titles,L('转动路径','Rotation path'))+
      `<div class="art-pair"><div class="spins"></div><div class="rot-cost"></div></div>${range(L('转角 θ','Angle θ'),0,180,1,65)}<div class="art-status"></div>`;
    const input=root.querySelector('input');
    let single=0;
    function update(){
      const t=+input.value*pi/180;
      input.nextElementSibling.value=input.value+'°';
      const exchange=a=>single?1-cos(a):0, anisotropy=a=>(single?1:2)*sin(a)**2;
      let spins=line(82,99,238,99,gray,1.4,'3 5');
      for(const [x,a] of [[82,single?0:t],[238,t]]){
        spins+=circle(x,99,65,'none',rule,1)+line(x,23,x,175,gray,1,'4 4');
        if(a>0)spins+=`<path d="M${x} 44 A55 55 0 0 1 ${x+55*sin(a)} ${99-55*cos(a)}" fill="none" stroke="${red}" stroke-opacity=".45" stroke-width="2"/>`;
        spins+=arrow(x,99,x+58*sin(a),99-58*cos(a),red,4.7)+circle(x,99,5,ink);
      }
      spins+=label(82,193,'S₁',ink)+label(238,193,'S₂',ink);
      root.querySelector('.spins').innerHTML=tag(L('两自旋的相对角','Relative angle')+'  ·  '+(single?input.value:0)+'°')+image(320,207,spins,titles[single])+`<div class="art-key">${L('虚线为易轴','Dashed lines mark the easy axes')}</div>`;
      const X=x=>28+x*272/pi,Y=y=>172-y*73;
      let graph='';
      for(const v of [0,1,2])graph+=line(28,Y(v),300,Y(v))+label(18,Y(v)+4,v,gray,'end');
      for(const v of [0,90,180])graph+=line(X(v*pi/180),26,X(v*pi/180),172)+label(X(v*pi/180),193,v+'°');
      graph+=curve(X,Y,exchange,0,pi,red)+curve(X,Y,anisotropy,0,pi,blue,2.5,'6 4')+
        line(X(t),19,X(t),172,gray,1,'3 3')+dot(X(t),Y(exchange(t)),red,5.5)+dot(X(t),Y(anisotropy(t)),blue,4);
      root.querySelector('.rot-cost').innerHTML=tag(L('相对初态的能量增量','Energy above the initial state'))+image(320,207,graph,L('能量随转角变化','Energy versus rotation'))+`<div class="legend">${key(L('交换','Exchange'),red)}${key(L('各向异性','Anisotropy'),blue,true)}</div>`;
      root.querySelector('.art-status').innerHTML=`<b>ΔE<sub>J</sub> = ${fmt(exchange(t))} JS²</b><b>ΔE<sub>K</sub> = ${fmt(anisotropy(t))} KS²</b>`;
    }
    input.oninput=update;
    select(root,0,i=>{single=i;update()});
  }

  // Orthographic projection of a conventional cubic perovskite. The site weights
  // and axial Born charges are from Nishimatsu et al., Table II, present work.
  function softCell(){
    const root=plate('softcell');
    const names=[L('参考振动','Reference'),L('软化后','Softened'),L('凝聚后','Condensed')];
    root.innerHTML=switches(names,L('模式状态','Mode state'))+`<div class="art-pair crystal-pair"><div>
      ${tag(L('晶胞内的相对位移','Relative ionic displacement'))}
      <div class="cell-model"></div><div class="species"><span>Ba</span><span>Ti</span><span>O</span></div></div>
      <div class="time-panel">${tag(L('极性位移 u  /  Å','Polar displacement u  /  Å'))}
      <div class="trace"></div><div class="orbit-info"></div><div class="mode-read"></div></div></div>
      <div class="art-transport">${player()}${range(L('时间','Time'),0,2,.001,0)}
      <button class="reverse" hidden>${L('反转极化方向','Reverse polarization')}</button></div>`;
    const weights=[.166,.770,-.202,-.202,-.546];
    const charges=[2.741,7.492,-2.150,-2.150,-5.933];
    const zm=weights.reduce((a,x,i)=>a+x*charges[i],0);
    const lattice=3.986, scale=181, az=.605, tilt=.34;
    const pol=zm*1.602176634e-19*1e20/lattice**3;
    const sites=[],edges=[],bonds=[];
    const atom=(x,y,z,s,r,color)=>{
      const t=-x*sin(az)+y*cos(az);
      const pt={x:158+scale*(x*cos(az)+y*sin(az)),y:151-scale*(z*cos(tilt)+t*sin(tilt)),depth:z*sin(tilt)-t*cos(tilt),s,r,color};
      sites.push(pt);
      return pt;
    };
    const ti=atom(0,0,0,1,14,'ti'), corners=[], ox=[];
    for(let n=0;n<8;n++)corners.push(atom((n&1)-.5,((n>>1)&1)-.5,((n>>2)&1)-.5,0,9.4,'ba'));
    for(let n=0;n<8;n++)for(const k of [1,2,4])if(!(n&k))edges.push([corners[n],corners[n|k]]);
    for(let axis=0;axis<3;axis++)for(const sign of [-.5,.5]){
      const v=[0,0,0];v[axis]=sign;
      const oxygen=atom(...v,axis+2,7.4,'ox');
      ox.push(oxygen);
      bonds.push([ti,oxygen]);
    }
    const color={ba:['#ecf1dc','#92a277','#536543'],ti:['#d5f0ff','#3783ab','#12405e'],ox:['#ffded0','#d85c3d','#98361e']};
    const fills=Object.entries(color).map(([name,[light,mid,shadow]])=>`<radialGradient id="cr-${name}" cx=".34" cy=".25" r=".83"><stop stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${shadow}"/></radialGradient>`).join('');
    sites.sort((a,b)=>a.depth-b.depth);
    const rings=sites.map(p=>circle(p.x,p.y,p.r+.6,'none',gray,1)).join('');
    const frame=edges.map(([a,b])=>line(a.x,a.y,b.x,b.y,gray,1.2)).join('');
    const balls=sites.map(p=>`<g class="ion" data-species="${p.color}">${circle(p.x,p.y,p.r,'url(#cr-'+p.color+')')}</g>`).join('');
    const triangles=[];
    for(const i of [0,1])for(const j of [2,3])for(const k of [4,5])triangles.push([ox[i],ox[j],ox[k]]);
    const cell=root.querySelector('.cell-model');
    cell.innerHTML=image(316,302,`<defs>${fills}</defs><g class="cube" opacity=".5">${frame}</g>
      <g class="octahedron" fill="${blue}" fill-opacity=".046" stroke="${blue}" stroke-opacity=".28" stroke-width=".75">${seq(8,()=>'<polygon/>')}</g>
      <g class="bonds" stroke="${gray}" opacity=".68" stroke-width="2.4" stroke-linecap="round">${seq(6,()=>'<line/>')}</g>
      <g opacity=".66" stroke-dasharray="2 2">${rings}</g>${balls}<g class="shifts"></g>
      ${arrow(24,65,24,22,ink,2.1)}${label(35,27,'z',ink,'start',15)}`,L('Ti 与 Ba 同向移动，氧向相反方向移动','Ti and Ba move together, opposite to oxygen'));
    const ions=cell.querySelectorAll('.ion'),oct=cell.querySelectorAll('polygon'),sticks=cell.querySelectorAll('line'),cube=cell.querySelector('.cube');
    const shifts=cell.querySelector('.shifts');
    const slider=root.querySelector('input'),trace=root.querySelector('.trace'),reading=root.querySelector('.mode-read');
    const flip=root.querySelector('.reverse');
    const X=t=>46+127*t,Y=u=>97-1350*u;
    let state=1,time=0,sign=1,cursor,point;
    const amplitude=t=>.05*(state===2?sign:cos((state===1?pi:2*pi)*t));
    function draw(){
      const u=amplitude(time);
      const dy=p=>-scale*cos(tilt)*u*12*weights[p.s]/lattice;
      const y=p=>p.y+dy(p);
      sites.forEach((p,i)=>ions[i].setAttribute('transform','translate(0 '+dy(p)+')'));
      cube.setAttribute('transform','translate(0 '+dy(corners[0])+')');
      triangles.forEach((v,i)=>oct[i].setAttribute('points',v.map(p=>p.x+','+y(p)).join(' ')));
      bonds.forEach(([a,b],i)=>{
        const s=sticks[i];
        s.setAttribute('x1',a.x);s.setAttribute('x2',b.x);s.setAttribute('y1',y(a));s.setAttribute('y2',y(b));
      });
      shifts.innerHTML=[ti,ox[4],ox[5]].map(p=>{
        const px=p.x+(p===ti?21:-15);
        return arrow(px,p.y,px,y(p),p===ti?blue:red,2.35);
      }).join('');
      slider.value=time;
      slider.nextElementSibling.value=fmt(time)+' τ₀';
      cursor.setAttribute('transform','translate('+X(time)+' 0)');
      point.setAttribute('cy',Y(u));
      reading.textContent='u = '+signed(u,3)+' Å     ΔP = '+signed(pol*u,3)+' C/m²';
    }
    function chart(){
      let s='';
      for(const v of [-.05,0,.05])s+=line(46,Y(v),300,Y(v),v===0?gray:rule,1,v===0?'3 4':'')+label(39,Y(v)+4,signed(v,2),gray,'end');
      for(const t of [0,.5,1,1.5,2])s+=line(X(t),14,X(t),180)+label(X(t),199,t);
      s+=label(300,218,'t / τ₀',gray,'end',13);
      if(state!==0)s+=curve(X,Y,t=>.05*cos(t*2*pi),0,2,gray,1.4,'4 4');
      s+=curve(X,Y,amplitude,0,2,blue,2.6);
      s+=`<g class="time-cursor" ${state===2?'opacity="0"':''}>${line(0,13,0,181,blue,1,'3 3')}${dot(0,0,blue,5.5)}</g>`;
      trace.innerHTML=image(320,222,s,names[state]);
      cursor=trace.querySelector('.time-cursor');point=cursor.querySelector('circle');
      root.querySelector('.orbit-info').innerHTML=[
        L('参考振动','Reference')+'　C = C₀　τ = τ₀',
        L('回复力常数减到 ¼，周期加倍','¼ of the stiffness, twice the period')+'<br>C = C₀ / 4　 ·　 τ = 2τ₀',
        L('平均位置偏离中心','Off-center mean position')+'<br>⟨u⟩ = '+signed(sign*.05,2)+' Å'
      ][state];
      flip.hidden=state!==2;
      slider.parentElement.hidden=state===2;
      draw();
    }
    const timer=clock(root,dt=>{time=(time+dt/3.6)%2;draw()});
    slider.oninput=()=>{timer.pause();time=+slider.value;draw()};
    flip.onclick=()=>{sign*=-1;chart()};
    select(root,1,i=>{state=i;time=0;timer.suspend(i===2);chart()});
  }

  function stacking(){
    const root=plate('stacking');
    const {modes}=JSON.parse(document.querySelector('#spectrum').textContent);
    const states=['Γ','X₅','M₃′','R₂₅′'];
    const q=[[0,0,0],[1,0,0],[1,1,0],[1,1,1]];
    const descriptions=[
      L('每个晶胞都沿同一方向偏移。','All cells displace in the same direction.'),
      L('沿 x 交替，沿 y 和 z 同向。','Alternating along x, aligned along y and z.'),
      L('面内呈棋盘格，沿 z 同向。','A checkerboard in each plane, aligned along z.'),
      L('相邻两层的棋盘格完全反向。','The checkerboard reverses between layers.')
    ];
    root.innerHTML=switches(states,L('排列波矢','Ordering wave vector'))+
      '<div class="art-pair"><div class="layers"></div><div class="sum"></div></div><div class="art-status" aria-live="polite"></div>';
    select(root,0,i=>{
      const [h,k,l]=q[i],coeff=modes[i];
      let panel='';
      for(let z=0;z<2;z++){
        const x0=17+z*163;
        panel+=label(x0+59,23,z?'z = a₀':'z = 0',ink);
        for(let y=0;y<4;y++)for(let x=0;x<4;x++){
          const up=(h*x+k*y+l*z)%2===0,c=up?blue:red;
          const a=x0+14+30*x,b=145-y*30;
          panel+=`<rect x="${a-15}" y="${b-15}" width="30" height="30" fill="${c}" fill-opacity=".035" stroke="${rule}" stroke-width=".8"/>`;
          panel+=circle(a,b,9.3,paper,c,1.7)+(up?circle(a,b,3.4,c):line(a-5,b-5,a+5,b+5,c,2.2)+line(a-5,b+5,a+5,b-5,c,2.2));
        }
      }
      panel+=arrow(19,181,57,181,gray,1.6)+label(65,185,'x')+arrow(9,161,9,124,gray,1.6)+label(9,116,'y');
      panel+=label(128,186,'⊙  +z',blue,'middle',16)+label(203,186,'⊗  −z',red,'middle',16);
      const total=coeff.reduce((x,y)=>x+y);
      root.querySelector('.layers').innerHTML=tag('q = ('+q[i].join(', ')+') π / a₀')+image(316,204,panel,descriptions[i])+`<div class="art-key">${descriptions[i]}</div>`;
      const labels=[L('局域','On-site'),L('短程','Short'),L('偶极','Dipole'),L('合计','Total')];
      const X=v=>81+12*v;
      let s='';
      for(const v of [0,5,10,15])s+=line(X(v),15,X(v),174,v===0?gray:rule)+label(X(v),191,v);
      let sum=0;
      [...coeff,total].forEach((delta,j)=>{
        const a=j===3?0:sum,b=a+delta,y=32+40*j,c=j===3?ink:delta<0?blue:red;
        if(j<3)sum=b;
        s+=label(46,y+4,labels[j],j===3?ink:gray,'end',13);
        if(j<2)s+=line(X(b),y+8,X(b),y+32,gray,1,'2 2');
        if(abs(delta)>.001)s+=line(X(a),y,X(b),y,c,12);
        else s+=circle(X(a),y,3.4,c);
        if(j<3&&abs(delta)>.9)s+=`<path d="M${X(b)} ${y}l${delta>0?-5:5} -4v8Z" fill="${paper}"/>`;
        const right=X(Math.max(a,b))+7;
        s+=label(right>265?305:right,y+4,signed(delta,3),c,right>265?'end':'start',13);
      });
      root.querySelector('.sum').innerHTML=tag(L('逐项累加','Cumulative sum')+'　κ  /  eV Å⁻²')+image(316,204,s,labels.join(', '))+`<div class="art-key">${L('每一段接在上一项的终点','Each step starts at the previous endpoint')}</div>`;
      root.querySelector('.art-status').textContent='κ('+states[i]+') = '+signed(total,3)+' eV/Å²　·　'+(total<0?L('偏移降低能量','A small displacement lowers energy'):L('偏移升高能量','A small displacement raises energy'));
    });
  }

  // f(P)=aP²/2+bP⁴/4+P⁶/6. The nonzero minima obey P²=(-b+√(b²−4a))/2.
  function landscape(){
    const root=plate('landscape');
    const types=[L('连续转变','Continuous'),L('一级转变','First order')];
    const captions=[L('顺电相','Paraelectric'),L('相变点','Transition'),L('铁电相','Ferroelectric')];
    root.innerHTML=switches(types,L('相变类型','Transition type'))+`<div class="art-pair"><div class="well"></div><div class="branch"></div></div>
    <div class="cooling">${range(L('降温','Cooling'),-3000,2000,25,-1875)}
    <div class="presets">${captions.map(t=>`<button>${t}</button>`).join('')}</div></div>
    <div class="art-status" aria-live="polite"></div>`;
    const input=root.querySelector('input'),presets=root.querySelectorAll('.presets button');
    let b=-1,at=.1875;
    const stable=a=>sqrt(Math.max(0,(-b+sqrt(Math.max(0,b*b-4*a)))/2));
    function update(){
      const a=-Number(input.value)/10000;
      const eq=a<=at?stable(a):0, coexist=a===at&&b<0;
      input.nextElementSibling.value='a = '+fmt(a,4);
      input.setAttribute('aria-valuetext','a = '+a);
      const f=p=>p*p*(a/2+p*p*(b/4+p*p/6));
      
      // A fixed potential scale in the vicinity of coexistence, widening for deep wells.
      const low=Math.min(-.006,f(stable(a))*1.2),high=Math.max(.009,.011-1.05*low);
      const fy=v=>175-151*(v-low)/(high-low);
      const bounds=b<0?1.51:.91,fx=p=>164+138*p/bounds;
      let left=line(20,fy(0),307,fy(0),gray,1)+line(fx(0),12,fx(0),180,gray,1,'3 4');
      left+=label(16,18,'f',gray,'start',15)+label(307,fy(0)+17,'P',gray,'end',15);
      left+=label(164,198,'0')+label(59,198,'−P')+label(269,198,'+P');
      left+=`<defs><clipPath id="f-window"><rect x="20" y="6" width="288" height="175"/></clipPath></defs><g clip-path="url(#f-window)">${curve(fx,fy,f,-bounds,bounds,blue,2.7)}</g>`;
      const mark=(p,global)=>circle(fx(p),fy(f(p)),4.9,global?red:paper,global?paper:gray,1.5);
      if(a>0||(a===0&&b>0))left+=mark(0,a>=at);
      if((b<0&&a<.25)||(b>0&&a<0)){
        const p=stable(a);
        left+=mark(-p,a<=at)+mark(p,a<=at);
      }
      const desc=coexist?L('三个等深的极小值','Three equal minima'):a===0&&b>0?L('中心变平，二次项为零','A flat center with zero curvature'):a>at?L('中心的能量最低','The center is lowest'):L('两侧的能量最低','Two polar minima');
      root.querySelector('.well').innerHTML=tag(L('自由能 f(P)','Free energy f(P)')+'　 ·　 b = '+signed(b,0))+image(320,209,left,desc)+`<div class="art-key">${desc}</div>`;
      const x=v=>32+(.30-v)*528,y=p=>172-128*p;
      let right='';
      for(const v of [0,.5,1])right+=line(32,y(v),296,y(v))+label(22,y(v)+4,v,gray,'end');
      right+=line(x(at),20,x(at),172,sage,1.3,'4 3')+label(x(at),14,L('相变','Transition'),sage);
      for(const v of [.3,0,-.2])right+=label(x(v),198,fmt(v,1));
      right+=label(310,162,'a',gray,'end',14);
      right+=line(x(.3),y(0),x(at),y(0),blue,2.5)+curve(x,y,stable,at,-.20,blue,2.6);
      if(b<0)right+=line(x(at),y(0),x(at),y(stable(at)),blue,1.5,'4 5');
      right+=line(x(a),27,x(a),177,red,1.2,'3 4')+dot(x(a),y(eq),red,5.5);
      if(coexist)right+=dot(x(a),y(0),red,5.5);
      const eqLabel='|Pₛ| = '+(coexist?L('0 或 ','0 or '):'')+fmt(eq,3);
      root.querySelector('.branch').innerHTML=tag(L('平衡极化 |Pₛ|','Equilibrium |Pₛ|'))+image(320,209,right,eqLabel)+`<div class="art-key">${eqLabel}</div>`;
      presets.forEach((el,j)=>el.setAttribute('aria-pressed',a===[.3,at,-.15][j]));
      root.querySelector('.art-status').textContent=L('中心曲率','Central curvature')+' f″(0) = '+signed(a,4)+'　 ·　'+(b<0?L('相变时极化跳变','Polarization jumps at coexistence'):L('极化从零连续长出','Polarization grows continuously'));
    }
    input.oninput=update;
    presets.forEach((el,i)=>el.onclick=()=>{input.value=-[.30,at,-.15][i]*10000;update()});
    select(root,1,i=>{b=i?-1:1;at=i ? .1875 : 0;input.value=-at*10000;update()});
  }

  function waves(){
    const root=plate('dispersion');
    root.innerHTML=`<div class="art-pair waves-pair">
      <div>${tag(L('相邻格点的运动','Neighboring sites'))}<div class="wavechain"></div></div>
      <div>${tag(L('无量纲频率 ω','Reduced frequency ω'))}<div class="waveline"></div></div>
      </div><div class="wave-controls">${player()}<div>
      ${range(L('相位差 qa','Phase qa'),0,48,1,12)}
      ${range(L('极性模能隙 Δ','Polar gap Δ'),0,1.5,.05,.6)}</div></div>
      <div class="art-status" aria-live="polite"></div>`;
    const [phase,gap]=root.querySelectorAll('input');
    const x=t=>25+269*t/pi,y=w=>206-w*72;
    const spin=q=>1-cos(q),polar=q=>Math.hypot(+gap.value,2*sin(q/2));
    const chain=root.querySelector('.wavechain');
    let tm=0,tp=0,q=pi/4;
    function draw(dt){
      tm=(tm+dt*spin(q)*2.8)%(2*pi);tp=(tp+dt*polar(q)*2.8)%(2*pi);
      let s=label(8,21,L('磁矩 · 进动','Moment · precession'),red,'start',14)+line(16,93,304,93,gray,1)+line(8,123,312,123);
      s+=label(8,151,L('极性坐标 · 往复','Polar displacement · oscillation'),blue,'start',14)+line(14,198,306,198,gray,1.2,'4 3');
      for(let n=0;n<8;n++){
        const cx=27+38*n,theta=tm-q*n,dy=26*cos(tp-q*n);
        s+=line(cx,37,cx,103,rule,1.2,'3 3')+
          `<ellipse cx="${cx}" cy="53" rx="15.4" ry="7.8" fill="${red}" fill-opacity=".05" stroke="${red}" stroke-opacity=".45"/>`+
          arrow(cx,93,cx+15.4*cos(theta),53-7.8*sin(theta),red,2.8)+circle(cx,93,3.4,ink);
        s+=line(cx,169,cx,227,rule,1.2)+circle(cx,198,3.6,paper,gray,1.2)+line(cx,198,cx,198-dy,blue,2.2)+dot(cx,198-dy,blue,5.8);
      }
      chain.innerHTML=image(320,248,s,L('八个格点的进动和极性位移','Precession and polar displacement at eight sites'));
    }
    function update(){
      const n=+phase.value;
      q=pi*n/48;
      const gcd=(a,b)=>b?gcd(b,a%b):a;
      const d=gcd(n,48);
      const phaseName=!n?'0':(n===d?'':n/d)+'π'+(d===48?'':'/'+(48/d));
      phase.nextElementSibling.value=phaseName;
      phase.setAttribute('aria-valuetext',phaseName);
      gap.nextElementSibling.value=fmt(+gap.value);
      let graph='';
      for(const v of [0,1,2,2.5])graph+=line(x(0),y(v),x(pi),y(v))+label(19,y(v)+4,v,gray,'end',12);
      ['0','π/4','π/2','3π/4','π'].forEach((t,n)=>{
        const px=x(n*pi/4);
        graph+=line(px,26,px,206)+label(px,228,t);
      });
      graph+=label(314,245,'qa',gray,'end')+curve(x,y,spin,0,pi,red)+curve(x,y,polar,0,pi,blue,2.6,'6 4');
      graph+=line(x(q),26,x(q),211,ink,1.2,'3 3')+dot(x(q),y(spin(q)),red,5.6)+dot(x(q),y(polar(q)),blue,4.7);
      root.querySelector('.waveline').innerHTML=image(320,248,graph,L('实线为自旋波，虚线为极性振动','Solid spin wave and dashed polar mode'));
      root.querySelector('.art-status').innerHTML=`<b>ω<sub>M</sub> = ${fmt(spin(q),3)}</b><b>ω<sub>P</sub> = ${fmt(polar(q),3)}</b><span>${n===0?L('各处同相','In phase'):n===48?L('相邻反相','Opposite phases'):L('每波长格点数 ','Sites per wavelength ')+fmt(96/n,2)}</span>`;
      draw(0);
    }
    phase.oninput=gap.oninput=update;
    update();
    clock(root,draw);
  }
  rotation(); softCell(); stacking(); landscape(); waves();
})();
