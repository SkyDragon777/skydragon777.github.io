(()=>{
  const one = sel=>document.querySelector(sel);
  const all = sel=>document.querySelectorAll(sel);
  const page=document.documentElement;
  const drawer=one('#drawer');
  const viewer=one('#viewer');
  const theme=one('.theme');
  // Compound equations wrap at relation boundaries. Fit single long terms
  // within the text column once the local mathematical fonts are available.
  const formulas=[...all('.equation .katex-display')];
  function fitEquations(){
    for(const el of formulas)el.style.zoom='';
    const scales=formulas.map(el=>Math.min(1,(el.parentElement.clientWidth-(el.classList.contains("annotated")?22:2))/el.offsetWidth));
    formulas.forEach((el,i)=>{if(scales[i]<1)el.style.zoom=Math.max(.77,scales[i])});
  }
  document.fonts.ready.then(fitEquations);
  addEventListener('resize',fitEquations);
  // Use the same note on both screen sizes so anchors and focus stay unique.
  const margin=one('#margin'),sideList=one('#sidelist'),sideLinks=one('#side-links');
  const wide=matchMedia('screen and (min-width:960px)');
  function moveNote(trigger){
    const card=getCard(trigger);
    const parent=wide.matches?margin:trigger.closest('.equation');
    if(card.parentElement!==parent)parent.append(card);
    sideList.hidden=wide.matches;
    margin.scrollTop=0;
  }
  wide.addEventListener('change',()=>{
    if(selected)moveNote(selected);
    fitEquations();
  });
  function setSideLinks(section){
    sideLinks.replaceChildren();
    const list=section.querySelectorAll('.annotated');
    for(const el of list){
      const card=getCard(el), link=document.createElement('a');
      link.href='#'+el.id;
      const no=document.createElement('span');
      no.textContent=card.querySelector('small').textContent.replace(/^.*?\(/,'(');
      link.append(no,card.querySelector('strong').textContent);
      sideLinks.append(link);
    }
    sideList.hidden=!!selected||!list.length;
    if(!selected)margin.scrollTop=0;
  }
  function highlightLinks(card,on){
    for(const a of card.querySelectorAll('[data-edge]')){
      const other=document.getElementById(a.hash.slice(1));
      if(on)other.dataset.related=a.dataset.edge;
      else delete other.dataset.related;
    }
  }
  const triggers=all('.annotated');
  let selected=null;
  const getCard=el=>document.getElementById(el.getAttribute('aria-controls'));
  function closeNote(restoreFocus=false){
    if(!selected)return;
    const trigger=selected;
    selected=null;
    const card=getCard(trigger);
    highlightLinks(card,false);
    card.hidden=true;
    trigger.closest('.equation').append(card);
    sideList.hidden=!sideLinks.childElementCount;
    margin.scrollTop=0;
    trigger.setAttribute('aria-expanded','false');
    if(restoreFocus)trigger.focus({preventScroll:true});
    requestAnimationFrame(update);
  }
  function showNote(trigger,fromIndex=false){
    const before=trigger.getBoundingClientRect().top;
    closeNote();
    selected=trigger;
    const card=getCard(trigger);
    moveNote(trigger);
    card.hidden=false;
    highlightLinks(card,true);
    trigger.setAttribute('aria-expanded','true');
    const row=trigger.closest('.equation');
    const top=trigger.getBoundingClientRect().top;
    if(fromIndex){
      row.scrollIntoView({block:'start',behavior:'instant'});
      trigger.focus({preventScroll:true});
    }else{
      if(Math.abs(top-before)>1)scrollBy({top:top-before,behavior:'instant'});
      if(wide.matches)return;
      const d=card.getBoundingClientRect().bottom-innerHeight+16;
      const spare=trigger.getBoundingClientRect().top-one('header').offsetHeight-22;
      if(d>0&&spare>0)scrollBy({top:Math.min(d,spare),behavior:'instant'});
    }
  }
  function toggleNote(trigger){
    if(trigger===selected)closeNote();
    else showNote(trigger);
  }
  for(const trigger of triggers){
    trigger.addEventListener('click',()=>{
      if(!window.getSelection()?.isCollapsed)return;
      toggleNote(trigger);
    });
    trigger.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){
        e.preventDefault();
        if(!e.repeat)toggleNote(trigger);
      }
    });
    getCard(trigger).querySelector('button').onclick=()=>closeNote(true);
  }
  document.addEventListener('click',event=>{
    if(!selected||event.target.closest('.annotated'))return;
    if(event.target.closest('.formula-card')&&!event.target.closest('a[href^="#r"]'))return;
    closeNote();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&selected&&!drawer.open&&!viewer.open)closeNote(true);
  });
  function showLinkedNote(){
    const target=document.getElementById(location.hash.slice(1));
    if(target?.classList.contains('annotated'))showNote(target,true);
    else closeNote();
  }
  document.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#formula-"]');
    if(!link||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(link.hash===location.hash){
      e.preventDefault();
      requestAnimationFrame(showLinkedNote);
    }
  });
  for(const history of all('.history')){
    const options=history.querySelectorAll('[data-term]');
    const status=history.querySelector('[data-state]');
    const subtitle=status.textContent;
    const reset=history.querySelector('.all-years');
    const expand=history.querySelector('.history-expand');
    const zh=page.lang==='zh-CN';
    let full=false;
    function setDensity(filtered){
      history.classList.toggle('condensed',!filtered&&!full);
      expand.hidden=filtered;
      expand.setAttribute('aria-expanded',String(full||filtered));
      expand.textContent=full?(zh?'收起史料':'Hide details'):(zh?'展开史料':'Show details');
    }
    expand.onclick=()=>{full=!full;setDensity(false)};
    setDensity(false);
    const heading=history.querySelector('.history-top');
    function choose(btn){
      const term=btn?.dataset.term;
      for(const b of options)b.setAttribute('aria-pressed',b===btn);
      let count=0;
      for(const li of history.querySelectorAll('[data-events]')){
        li.hidden=!!term&&!li.dataset.events.split(' ').includes(term);
        if(!li.hidden)count++;
      }
      reset.hidden=!term;
      setDensity(!!term);
      status.textContent=term?btn.querySelector('b').textContent+'  ·  '+btn.querySelector('span').textContent+'  /  '+count+(page.lang==='zh-CN'?' 个节点':' milestones'):subtitle;
      // Keep the term selector in view if there is room for the first event below it.
      if(term){
        const grid=history.querySelector('.contributions');
        const room=innerHeight-one('header').offsetHeight-grid.offsetHeight;
        (room>=410?grid:heading).scrollIntoView({block:'start'});
      }
    }
    for(const btn of options)btn.onclick=()=>choose(btn.getAttribute('aria-pressed')==='true'?null:btn);
    reset.onclick=()=>choose(null);
  }
  addEventListener('hashchange',showLinkedNote);
  if(location.hash.startsWith('#formula-'))document.fonts.ready.then(()=>requestAnimationFrame(showLinkedNote));
  theme.onclick=()=>{
    page.dataset.theme=page.dataset.theme==='dark'?'light':'dark';
    try {localStorage.setItem('atlasTheme',page.dataset.theme)} catch {}
  };
  const symbols=one('#symbols');
  if(symbols){
    const input=symbols.querySelector('input'),topic=symbols.querySelector('select');
    // Keep case for single letters (m and M differ), accept TeX and Unicode forms.
    const normalize=s=>s.normalize('NFKC').replace(/\\(?:mathbf|boldsymbol|mathrm|rm)\b/g,'')
      .replace(/[∗⋆]/g,'*').replace(/[′’]/g,"'").replace(/[\\{}\s_^$-]/g,'');
    const rows=[...symbols.querySelectorAll('.definition')].map(el=>({
      el,group:el.parentElement.dataset.group,
      aliases:el.dataset.alias.split(' ').map(normalize),
      meaning:normalize(el.dataset.meaning).toLowerCase()
    }));
    function filterSymbols(){
      const q=normalize(input.value),lower=q.toLowerCase();
      const inTopic=r=>!topic.value||r.group===topic.value;
      const exact=!!q&&rows.some(r=>inTopic(r)&&r.aliases.includes(q));
      let count=0;
      for(const row of rows){
        const match=!q||row.aliases.includes(q)||(!exact&&(
          row.aliases.some(a=>a.toLowerCase().includes(lower))||(q.length>1||/[^\x00-\x7F]/.test(q))&&row.meaning.includes(lower)));
        row.el.hidden=!inTopic(row)||!match;
        if(!row.el.hidden)count++;
      }
      for(const group of symbols.querySelectorAll('[data-group]'))group.hidden=!group.querySelector('.definition:not([hidden])');
      symbols.querySelector('[role="status"]').textContent=count+(page.lang==='zh-CN'?' 项':count===1?' entry':' entries');
      symbols.querySelector('.lookup-empty').hidden=!!count;
      symbols.querySelector('.relations').hidden=!!q||!!topic.value;
      drawer.scrollTop=0;
    }
    input.oninput=topic.onchange=filterSymbols;
    input.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing)symbols.querySelector('[data-group]:not([hidden]) .definition:not([hidden])')?.click();
    };
    symbols.querySelector('.clear-lookup').onclick=()=>{
      input.value=topic.value='';
      filterSymbols();
      input.focus({preventScroll:true});
    };
    filterSymbols();
  }
  all('[data-panel]').forEach(button=>button.onclick=()=>{
    const panel=document.getElementById(button.dataset.panel);
    drawer.querySelectorAll('[data-title]').forEach(p=>p.hidden=p!==panel);
    drawer.querySelector('strong').textContent=panel.dataset.title;
    drawer.setAttribute('aria-label',panel.dataset.title);
    if(!drawer.open)drawer.showModal();
    if(panel===symbols&&matchMedia('(pointer:fine)').matches)symbols.querySelector('input').select();
    drawer.scrollTop=0;
  });
  function openSymbolsFromLink(){
    if(symbols&&location.hash==='#symbols')one('nav [data-panel="symbols"]').click();
  }
  openSymbolsFromLink();
  addEventListener('hashchange',openSymbolsFromLink);
  drawer.addEventListener('close',()=>{
    if(location.hash==='#symbols')history.replaceState(history.state,'',location.pathname+location.search);
  });
  drawer.querySelector('.bare').onclick=()=>drawer.close();
  drawer.querySelectorAll('a').forEach(a=>a.onclick=()=>drawer.close());
  all('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{
    // Switching panels can resize the dialog before the button click bubbles.
    if(event.target!==dialog)return;
    const box=dialog.getBoundingClientRect();
    if(event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)dialog.close();
  }));
  all('.printer').forEach(button=>button.onclick=()=>{drawer.close();window.print()});
  all('.zoom').forEach(button=>button.onclick=()=>{
    const figure=button.closest('figure');
    const marker=document.createElement('div');
    marker.style.height=figure.offsetHeight+'px';
    marker.style.margin=getComputedStyle(figure).margin;
    figure.replaceWith(marker);
    viewer.append(figure);
    viewer.setAttribute('aria-label',figure.querySelector('strong').textContent);
    viewer.showModal();
    viewer.onclose=()=>{marker.replaceWith(figure);button.focus({preventScroll:true})};
  });
  one('.dismiss').onclick=()=>viewer.close();
  const sections=Array.from(all('article section'));
  const progress=one('#progress');
  let current;
  function update(){
    const y=window.scrollY;
    progress.style.width=100*y/Math.max(1,page.scrollHeight-innerHeight)+'%';
    const section=sections.filter(s=>s.getBoundingClientRect().top<=innerHeight*.24).pop()||sections[0];
    if(current===section.id)return;
    current=section.id;
    setSideLinks(section);
    all('.toc a').forEach(a=>{
      if(a.hash==='#'+current)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    });
    const toc=one('.rail .toc');
    const active=toc.querySelector('[aria-current]');
    const offset=active.getBoundingClientRect().top-toc.getBoundingClientRect().top;
    if(offset<0||offset+active.offsetHeight>toc.clientHeight)toc.scrollTop+=offset-toc.clientHeight/2;
    const language=one('.language');
    language.href=language.href.split('#')[0]+'#'+current;
  }
  addEventListener('scroll',update,{passive:true});
  addEventListener('resize',update);
  update();
  one('.language').addEventListener('click',event=>{
    const lang=event.currentTarget;
    const section=document.getElementById(current);
    const readingLine=Number.parseFloat(getComputedStyle(section).scrollMarginTop)+8;
    const nearest=[...section.querySelectorAll('h3[id],.roadmap[id],.history-top[id],figure[id],.equation[id],li[id]')].findLast(el=>el.getBoundingClientRect().top<=readingLine);
    const active=selected?.getBoundingClientRect();
    const inView=active&&active.bottom>readingLine-20&&active.top<innerHeight;
    const id=window.scrollY<one('.hero').clientHeight*.6?'top':inView?selected.id:nearest?.id||current;
    lang.href=lang.href.split('#')[0]+'#'+id;
  });
})();
