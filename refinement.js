(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visual = document.querySelector('.hero-visual');
  const orb = document.createElement('div');
  orb.className = 'orb-stage'; orb.setAttribute('aria-hidden','true');
  orb.innerHTML = '<div class="orbit-ring"></div><div class="orbit-ring"></div><div class="orb-shadow"></div><div class="black-orb"></div>';
  visual.prepend(orb);
  // Keep the existing landmark boundaries and modal siblings intact.
  const main = document.createElement('main'); main.id = 'main-content';
  const sections = [...document.body.children].filter(el => el.tagName === 'SECTION');
  sections[0].before(main); sections.forEach(el => main.append(el));
  const skip = document.createElement('a');skip.href='#main-content';skip.className='skip-content';skip.textContent='Skip to content';document.body.prepend(skip);main.tabIndex=-1;
  const reveal = new IntersectionObserver(entries => entries.forEach(({isIntersecting,target}) => {
    if (isIntersecting) { target.classList.add('visible');reveal.unobserve(target); }
  }), {threshold:.08});
  document.querySelectorAll('main .reveal, .journal-card').forEach(el => {
    if (reduced.matches) el.classList.add('visible');else reveal.observe(el);
  });
  const bento = document.querySelector('#bento');
  const pagination = document.createElement('div');pagination.className='carousel-pagination';pagination.setAttribute('aria-label','Choose project');bento.after(pagination);
  bento.tabIndex=0;bento.setAttribute('role','region');bento.setAttribute('aria-label','Projects carousel. Use left and right arrow keys.');
  let cards=[], active=0, scheduled=false;
  function go(index) {
    const card=cards[Math.max(0,Math.min(cards.length-1,index))];if(!card)return;
    bento.scrollTo({left:card.offsetLeft-bento.offsetLeft-(bento.clientWidth-card.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
  }
  function update() {
    scheduled=false;if(!cards.length)return;
    const center=bento.getBoundingClientRect().left+bento.clientWidth/2;
    active=cards.reduce((best,card,i) => Math.abs(card.getBoundingClientRect().left+card.clientWidth/2-center)<Math.abs(cards[best].getBoundingClientRect().left+cards[best].clientWidth/2-center)?i:best,0);
    cards.forEach((card,i)=>card.classList.toggle('is-active',i===active));
    [...pagination.children].forEach((button,i)=>button.setAttribute('aria-current',String(i===active)));
  }
  function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(update);}}
  function refresh() {
    cards=[...bento.querySelectorAll('.pcard')];pagination.replaceChildren();
    cards.forEach((card,i)=>{const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',`Show project ${i+1}: ${card.querySelector('.ptitle')?.textContent||''}`);button.addEventListener('click',()=>go(i));pagination.append(button);});
    reserveImages(bento);schedule();
  }
  bento.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  bento.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){e.preventDefault();e.stopPropagation();go(e.key==='Home'?0:e.key==='End'?cards.length-1:active+(e.key==='ArrowRight'?1:-1));}},true);
  // Native overflow scrolling already supplies touch swipe and momentum.
  document.querySelectorAll('.carousel-controls button').forEach((button,i)=>button.addEventListener('click',e=>{e.stopImmediatePropagation();go(active+(i?1:-1));},true));
  new MutationObserver(refresh).observe(bento,{childList:true});
  function reserveImages(scope) {
    scope.querySelectorAll('img').forEach(img=>{
      if(!img.hasAttribute('width'))img.setAttribute('width',img.closest('.skill-icon,.skill-cat-icon')?'32':'640');
      if(!img.hasAttribute('height'))img.setAttribute('height',img.closest('.skill-icon,.skill-cat-icon')?'32':'400');
      if(!img.closest('#hero')){img.loading='lazy';img.decoding='async';}
    });
  }
  reserveImages(document);refresh();
})();
