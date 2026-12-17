// The manuscript ships spectra as data. All model controls run in the browser.
(()=>{
  const zh=document.documentElement.lang==='zh-CN';
  const L=(cn,en)=>zh?cn:en;
  const {modes,path}=JSON.parse(document.querySelector('#spectrum').textContent);
  const red='var(--red)',blue='var(--blue)',gray='var(--muted)',rule='var(--rule)',ink='var(--ink)',sage='var(--sage)';
  const palette=[red,blue,sage,gray];
  const labels=['Γ','X₅','M₃′','R₂₅′'];
  const box=key=>document.querySelector('[data-plot="'+key+'"] .plot');
  const text=(x,y,label,color=ink,anchor='middle',size=16)=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="${anchor}">${label}</text>`;
  const line=(x,y,x2,y2,color=rule,width=1,dash='')=>`<path d="M${x} ${y}L${x2} ${y2}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`;
  const dot=(x,y,color,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
  const svg=(height,content)=>`<svg viewBox="0 0 680 ${height}" aria-hidden="true">${content}</svg>`;
  const legend=items=>`<div class="legend">${items.map(([name,c,style='solid'])=>`<span style="--color:${c};--line:${style}">${name}</span>`).join('')}</div>`;
  const samples=(a,b,fn)=>Array.from({length:201},(_,i)=>{const x=a+(b-a)*i/200;return [x,fn(x)]});
  function chart(xticks,yticks,series,ylabel,xlabel){
    const x=value=>62+588*(value-xticks[0][0])/(xticks.at(-1)[0]-xticks[0][0]);
    const y=value=>290-242*(value-yticks[0])/(yticks.at(-1)-yticks[0]);
    let s=text(62,25,ylabel,gray,'start')+text(650,349,xlabel,gray,'end');
    for(const v of yticks) s+=line(62,y(v),650,y(v),v===0?gray:rule,1,v===0?'5 4':'')+text(48,y(v)+5,v,gray,'end');
    for(const [v,name] of xticks) s+=line(x(v),48,x(v),290)+text(x(v),314,name);
    for(const [points,c,dash] of series) {
      const d=points.map(([a,b])=>x(a).toFixed(2)+' '+y(b).toFixed(2)).join('L');
      s+=`<path fill="none" stroke="${c}" stroke-width="3.1" stroke-linejoin="round" stroke-dasharray="${dash||''}" d="M${d}"/>`;
    }
    return svg(356,s);
  }
  function tabs(i,labels,draw) {
    const target=box(i);
    if(!target)return;
    target.innerHTML=`<div class="switch" role="group">${labels.map(name=>`<button>${name}</button>`).join('')}</div><div class="output"></div>`;
    const buttons=[...target.querySelectorAll('button')];
    const select=choice=>{
      buttons.forEach((b,n)=>b.setAttribute('aria-pressed',n===choice));
      target.querySelector('.output').innerHTML=draw(choice);
    };
    buttons.forEach((b,n)=>b.onclick=()=>select(n));
    select(0);
  }
  function controls(i,values,draw,views=[]) {
    const target=box(i);
    if(!target)return;
    target.innerHTML=`<div class="output"></div><div class="controls">${values.map(([name,min,max,step,v])=>`<label class="control">${name}<input aria-label="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"><output></output></label>`).join('')}<button>↺ ${L('复位','Reset')}</button></div>`;
    let view=0;
    if(views.length){
      const picker=document.createElement('div');
      picker.className='switch';
      picker.setAttribute('role','group');
      views.forEach((name,n)=>{
        const b=document.createElement('button');
        b.textContent=name;
        b.onclick=()=>{view=n;update()};
        picker.append(b);
      });
      target.prepend(picker);
    }
    const inputs=[...target.querySelectorAll('input')];
    function update(){
      const nums=inputs.map(input=>{
        input.nextElementSibling.value=(+input.value).toFixed(2);
        return +input.value;
      });
      target.querySelectorAll('.switch button').forEach((b,n)=>b.setAttribute('aria-pressed',n===view));
      target.querySelector('.output').innerHTML=draw(...nums,view);
    }
    for(const input of inputs)input.oninput=update;
    target.querySelector('.controls button').onclick=()=>{inputs.forEach(el=>el.value=el.defaultValue);update()};
    update();
  }
  const ticks=values=>values.map(n=>[n,n]);
  const readout=s=>`<div class="readout" aria-live="polite">${s}</div>`;
  function arrow(x,y,dx,dy,c){
    const a=Math.atan2(dy,dx)*180/Math.PI;
    const len=Math.hypot(dx,dy);
    if(len<1)return dot(x,y,gray,3);
    return `<g transform="translate(${x} ${y}) rotate(${a})">${line(0,0,len-7,0,c,4)}<path d="M${len} 0l-11 -6v12Z" fill="${c}"/></g>`;
  }
  // Figure 1 uses matched geometry on both sides. Four sites allow exact cancellation.
  if(box('basis')){
    const root=box('basis');
    const buttons=[...root.querySelectorAll('button')];
    function setPattern(alternate){
      buttons.forEach((button,i)=>button.setAttribute('aria-pressed',alternate===i));
      for(const [index,frame] of [...root.querySelectorAll('.motif')].entries()){
        const c=index?blue:red;
        let art='';
        for(let n=0;n<4;n++){
          const x=37+n*72, s=alternate&&n%2?-1:1;
          art+='<rect x="'+(x-33)+'" y="8" width="66" height="78" rx="4" fill="'+c+'" fill-opacity=".055" stroke="'+c+'" stroke-opacity=".28"/>';
          art+=line(x-22,47,x+22,47,c,1,'2 3').replace('<path','<path opacity=".35"');
          if(!index){
            art+='<circle cx="'+x+'" cy="47" r="23" fill="none" stroke="'+c+'" opacity=".36" stroke-dasharray="3 3"/>';
            art+=arrow(x,47+25*s,0,-50*s,c)+dot(x,47,c,6);
          }else{
            for(const a of [-22,22])for(const b of [-25,25])art+=dot(x+a,47+b,c,3.3).replace('<circle','<circle opacity=".36"');
            art+=line(x,47,x,47-24*s,c,3.4)+dot(x,47-24*s,c,7.5);
            art+='<path d="M'+(x-6)+' '+(47-10*s)+'l6 '+(-7*s)+' 6 '+(7*s)+'" fill="none" stroke="'+c+'" stroke-width="2.7"/>';
            art+='<circle cx="'+x+'" cy="47" r="5.4" fill="var(--panel)" stroke="'+c+'" stroke-width="2.4"/>';
          }
        }
        frame.innerHTML='<svg viewBox="0 0 290 94" aria-hidden="true">'+art+'</svg>';
      }
      root.querySelector('.basis-result').textContent=alternate?
        L('等大反向，局域量相互抵消','Equal and opposite contributions cancel')+'　·　M = 0　 ΔP = 0':
        L('同向排列，局域量相加','Aligned contributions add')+'　·　M ≠ 0　 ΔP ≠ 0';
    }
    buttons.forEach((button,i)=>button.onclick=()=>setPattern(i));
    setPattern(0);
  }
  // Each pair has the same distance and dipole magnitude.
  {
    let s='';
    for(let i=0;i<4;i++){
      const x=85+170*i;
      const side=i>=2;
      const sign=i%2?-1:1;
      const energy=[-2,2,1,-1][i];
      s+=line(x-40,93,x+40,93,gray,1.2,'4 4');
      for(const j of [-1,1]){
        const f=j<0?1:sign;
        const dx=side?0:50*f,dy=side?-50*f:0;
        s+=arrow(x+40*j-dx/2,93-dy/2,dx,dy,f===1?red:blue)+dot(x+40*j,93,ink,4);
      }
      s+=text(x,28,side?L('并排','Side by side'):L('共线','Axial'),gray,'middle',18);
      s+=text(x,155,sign>0?L('平行','Parallel'):L('反平行','Antiparallel'),gray,'middle',16);
      s+=text(x,191,(energy>0?'+':'−')+(Math.abs(energy)===1?'':'2')+'C',ink,'middle',23);
      if(i)s+=line(170*i,4,170*i,195);
    }
    if(box('pairs'))box('pairs').innerHTML=svg(208,s);
  }
  tabs('branches',[L('合计','Total'),L('长程偶极','Dipolar'),L('短程','Short range')],mode=>{
    const xt=['Γ','X','M','Γ','R'].map((v,i)=>[path[i*48][0],v]);
    const values=[0,1,2].map(i=>[path.map(row=>[row[0],row[1+3*mode+i]]),palette[i],['','8 4','3 4'][i]]);
    return chart(xt,[[-5,0,5,10,15,20,25],[-12,-6,0,6,12,18],[-9,-6,-3,0,3,6,9]][mode],values,'κ  (eV / Å²)',L('波矢','Wave vector'))+
    legend([L('低支','Lower'),L('中支','Middle'),L('高支','Upper')].map((name,i)=>[name,palette[i],['solid','dashed','dotted'][i]]));
  });
  // Probe actual samples rather than interpolating between sorted branches.
  if(box('branches')){
    const root=box('branches');
    const bar=document.createElement('div');
    bar.className='probe-bar';
    const label=L('色散路径读数','Dispersion path');
    const stations=['Γ','X','M','Γ','R'];
    bar.innerHTML='<div class="probe-values" aria-live="polite"></div><div class="probe-input"><input type="range" min="0" max="192" step="1" value="48" aria-label="'+label+'"><div>'+stations.map((s,i)=>'<button aria-label="'+label+' '+s+' '+(i+1)+'">'+s+'</button>').join('')+'</div></div>';
    root.append(bar);
    const slider=bar.querySelector('input');
    function probe(i){
      const plot=root.querySelector('svg');
      const mode=[...root.querySelectorAll('.switch button')].findIndex(b=>b.getAttribute('aria-pressed')==='true');
      const [lo,hi]=[[-5,25],[-12,18],[-9,9]][mode];
      const values=path[i].slice(1+mode*3,4+mode*3);
      const x=62+588*path[i][0]/path.at(-1)[0];
      const y=v=>290-242*(v-lo)/(hi-lo);
      const leg=Math.min(3,Math.floor(i/48));
      const descriptor=i%48===0?stations[i/48]:stations[leg]+' → '+stations[leg+1]+' · '+((i%48)/48).toFixed(2);
      plot.querySelector('.probe')?.remove();
      let marks=line(x,48,x,290,ink,1.3,'3 3');
      values.forEach((v,j)=>{marks+=dot(x,y(v),palette[j],7-j*1.7)});
      plot.insertAdjacentHTML('beforeend','<g class="probe">'+marks+'</g>');
      slider.value=i;
      slider.setAttribute('aria-valuetext',descriptor);
      bar.querySelector('.probe-values').innerHTML='<b>'+descriptor+'</b>'+values.map((v,j)=>'<span style="color:'+palette[j]+'">'+v.toFixed(3)+'</span>').join('')+'<small>eV/Å²</small>';
      bar.querySelectorAll('button').forEach((btn,k)=>btn.setAttribute('aria-pressed',i===k*48));
    }
    slider.oninput=()=>probe(+slider.value);
    bar.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>probe(i*48));
    root.querySelectorAll('.switch button').forEach(b=>b.addEventListener('click',()=>probe(+slider.value)));
    function locate(e){
      const box=root.querySelector('svg').getBoundingClientRect();
      const q=Math.min(1,Math.max(0,((e.clientX-box.left)/box.width*680-62)/588))*path.at(-1)[0];
      let best=0;
      for(let i=1;i<path.length;i++)if(Math.abs(path[i][0]-q)<Math.abs(path[best][0]-q))best=i;
      if(+slider.value!==best)probe(best);
    }
    root.querySelector('.output').addEventListener('pointermove',e=>{if(e.target.closest('svg')&&e.pointerType==='mouse')locate(e)});
    root.querySelector('.output').addEventListener('click',e=>{if(e.target.closest('svg'))locate(e)});
    probe(48);
  }
  // Each coefficient is affine in (s,d). Clip the square to the lower
  // envelope, including the constant zero plane for nonnegative minima.
  function regions(s,d){
    const x=a=>62+388*a,y=b=>306-174*b;
    const planes=[...modes,[0,0,0]];
    const colors=[red,sage,blue,ink,gray];
    let g=text(60,28,L('偶极因子 d','Dipolar factor d'),gray,'start')+text(650,365,L('短程因子 s','Short-range factor s'),gray,'end');
    for(const t of [0,.5,1,1.5]){
      g+=line(x(t),y(0),x(t),y(1.5))+text(x(t),332,t,gray);
      g+=line(x(0),y(t),x(1.5),y(t))+text(48,y(t)+6,t,gray,'end');
    }
    planes.forEach(([k,a,b],i)=>{
      let polygon=[[0,0],[1.5,0],[1.5,1.5],[0,1.5]];
      planes.forEach(([k2,a2,b2],j)=>{
        if(i===j||!polygon.length)return;
        const f=([u,v])=>k-k2+(a-a2)*u+(b-b2)*v;
        const result=[];
        polygon.forEach((p,m)=>{
          const q=polygon[(m+1)%polygon.length];
          const fp=f(p),fq=f(q);
          if(fp<=0)result.push(p);
          if((fp>0)!==(fq>0)){
            const t=fp/(fp-fq);
            result.push(p.map((n,h)=>n+(q[h]-n)*t));
          }
        });
        polygon=result;
      });
      if(polygon.length<3)return;
      const points=polygon.map(([u,v])=>x(u)+','+y(v)).join(' ');
      g+='<polygon points="'+points+'" fill="'+colors[i]+'" fill-opacity="'+(i===4?.06:.17)+'" stroke="'+colors[i]+'" stroke-width="1.6"/>';
    });
    g+=text(x(.36),y(1.19),'M₃′',blue,'middle',29)+text(x(1.27),y(1.07),'Γ',red,'middle',30);
    g+=text(x(.65),y(.32),L('四个模式均无负曲率','All four curvatures ≥ 0'),gray,'middle',18);
    g+=line(x(0),y(d),x(s),y(d),ink,1.2,'4 5')+line(x(s),y(0),x(s),y(d),ink,1.2,'4 5');
    return svg(376,g+dot(x(s),y(d),'var(--panel)',10)+dot(x(s),y(d),ink,6.6));
  }
  controls('selection',[[L('短程 s','Short s'),0,1.5,.01,1],[L('偶极 d','Dipolar d'),0,1.5,.01,1]],(s,d,view)=>{
    const vals=modes.map(([local,sr,dd])=>local+s*sr+d*dd);
    const min=Math.min(...vals);
    const names=labels.filter((_,i)=>Math.abs(vals[i]-min)<1e-7).join(' / ');
    const difference=vals[2]-vals[0];
    const result=readout(L('最低系数','Minimum')+' · '+names+'　'+min.toFixed(3)+' eV/Å²　·　'+(min<0?L('存在负曲率','Negative curvature'):L('所选模式均无负曲率','All selected curvatures are nonnegative'))+'<br><span class="contrast">κ(M₃′) − κ(Γ) = '+(difference>0?'+':'')+difference.toFixed(3)+' eV/Å²</span>');
    if(view)return regions(s,d)+result;
    let drawing='';
    const x=v=>250+19*v;
    for(const v of [-10,-5,0,5,10,15,20])drawing+=line(x(v),10,x(v),246,v===0?ink:rule)+text(x(v),269,v,gray);
    vals.forEach((v,i)=>{
      const y=40+i*57;
      const c=Math.abs(v-min)<1e-7?red:blue;
      drawing+=text(7,y+7,labels[i],ink,'start',20)+line(x(0),y,x(v),y,c,12)+text(x(v)+(v<0?-10:10),y+6,v.toFixed(3),c,v<0?'end':'start',17);
    });
    return svg(376,'<g transform="translate(0 38)">'+drawing+text(655,295,'eV / Å²',gray,'end')+'</g>')+result;
  },[L('系数比较','Coefficients'),L('失稳区域','Instability map')]);
  const sech=x=>1/Math.cosh(x);
  tabs('walls',['Bloch','Néel','Ising'],n=>{
    const f=x=>n===2?0:sech(x);
    return chart(ticks([-4,-2,0,2,4]),[-1,-.5,0,.5,1],[
      [samples(-4,4,x=>Math.hypot(Math.tanh(x),f(x))),gray,'4 4'],
      [samples(-4,4,x=>-Math.tanh(x)),red],[samples(-4,4,f),blue]],
      L('归一化分量','Reduced components'),'x / ℓ')+
      legend([['z',red],[n===1?'x':'y',blue],[L('模长','Magnitude'),gray,'dashed']])+
      readout([L('壁面内旋转','Rotation in the wall plane'),L('沿壁面法向偏转','Rotation toward the wall normal'),L('中心模长为零','Zero magnitude at the center')][n]);
  });
  controls('paths',[[L('横向代价 r','Transverse cost r'),.02,.9,.01,.25]],r=>{
    const amplitude=Math.sqrt(Math.max(0,1-2*r));
    const w=1/Math.sqrt(Math.min(r,.5));
    return chart(ticks([-1,-.5,0,.5,1]),[0,.25,.5,.75,1],[
      [samples(-1,1,u=>Math.sqrt(1-u*u)),gray,'4 4'],
      [samples(-1,1,u=>amplitude*Math.sqrt(1-u*u)),red]],'v','u')+
      legend([[L('固定模长','Fixed amplitude'),gray,'dashed'],[L('平衡路径','Wall trajectory'),red]])+
      readout(`v(0) = ${amplitude.toFixed(3)}　 ·　 ℓ = ${w.toFixed(3)}　 ·　 ${r>=.5?'Ising':'Bloch'}`);
  });
})();
