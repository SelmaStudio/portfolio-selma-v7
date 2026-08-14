(function(){
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const body = document.body;

  // Loader
  window.addEventListener('load', () => setTimeout(() => $('#pageLoader')?.classList.add('done'), 450));

  // Theme
  const themeBtn = $('#themeBtn');
  const themeUse = $('#themeIcon use');
  function applyTheme(mode){
    body.classList.toggle('dark', mode === 'dark');
    localStorage.setItem('selma-theme', mode);
    if(themeUse) themeUse.setAttribute('href', mode === 'dark' ? '#i-sun' : '#i-moon');
  }
  let saved = localStorage.getItem('selma-theme');
  if(!saved) saved = window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(saved);
  themeBtn?.addEventListener('click', () => applyTheme(body.classList.contains('dark') ? 'light' : 'dark'));

  // Mobile menu — all references live in this scope, no stale ReferenceError.
  const menu = $('#mobileMenu');
  const backdrop = $('#mobileBackdrop');
  const openBtn = $('#menuBtn');
  const closeBtn = $('#mobileClose');
  function openMenu(){
    if(!menu) return;
    menu.classList.add('open');
    backdrop?.classList.add('open');
    menu.setAttribute('aria-hidden','false');
    body.style.overflow = 'hidden';
  }
  function closeMenu(){
    if(!menu) return;
    menu.classList.remove('open');
    backdrop?.classList.remove('open');
    menu.setAttribute('aria-hidden','true');
    body.style.overflow = '';
  }
  openBtn?.addEventListener('click', openMenu);
  closeBtn?.addEventListener('click', closeMenu);
  backdrop?.addEventListener('click', closeMenu);
  $$('.mobile-links a').forEach(a => a.addEventListener('click', closeMenu));
  document.addEventListener('keydown', e => { if(e.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', () => { if(window.innerWidth > 980) closeMenu(); }, {passive:true});

  // Project filters
  const filterButtons = $$('.filter-btn');
  const projects = $$('.project-card');
  filterButtons.forEach(btn => btn.addEventListener('click', () => {
    filterButtons.forEach(x => x.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    projects.forEach(p => p.classList.toggle('hidden', !(f === 'all' || p.dataset.category === f)));
  }));

  // Clicking a project image opens the same existing project URL from its visible "مشاهده سایت" link.
  $$('.project-image').forEach(box => {
    box.addEventListener('click', () => {
      const link = box.parentElement?.querySelector('.project-links a[href]');
      if(!link || !link.href || link.getAttribute('href') === '#') return;
      window.open(link.href, '_blank', 'noopener,noreferrer');
    });
  });

  // Scroll progress + back to top + active nav
  const progress = $('#scrollProgress');
  const back = $('#backTop');
  const navLinks = $$('.nav-link');
  const sections = $$('section[id]');
  function onScroll(){
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if(progress) progress.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + '%';
    back?.classList.toggle('show', window.scrollY > 550);
    let current = 'home';
    sections.forEach(s => { if(window.scrollY >= s.offsetTop - 220) current = s.id; });
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  onScroll();
  back?.addEventListener('click', () => window.scrollTo({top:0, behavior:'smooth'}));

  // Reveal animation
  const reveal = $$('.reveal');
  if('IntersectionObserver' in window){
    const io = new IntersectionObserver(entries => entries.forEach(entry => {
      if(entry.isIntersecting){
        const parent = entry.target.parentElement;
        const siblings = parent ? Array.from(parent.querySelectorAll(':scope > .reveal')) : [];
        const index = Math.max(0, siblings.indexOf(entry.target));
        entry.target.style.setProperty('--delay', (index * 70) + 'ms');
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    }), {threshold:.12, rootMargin:'0px 0px -7% 0px'});
    reveal.forEach(el => io.observe(el));
  } else reveal.forEach(el => el.classList.add('visible'));

  // Cursor glow — desktop only
  const glow = $('#cursorGlow');
  if(glow && window.matchMedia?.('(pointer:fine)').matches){
    let x = innerWidth/2, y = innerHeight/2, tx = x, ty = y;
    window.addEventListener('pointermove', e => { tx=e.clientX; ty=e.clientY; glow.style.opacity=''; }, {passive:true});
    window.addEventListener('pointerleave', () => glow.style.opacity='0', {passive:true});
    function loop(){
      x += (tx-x)*.09; y += (ty-y)*.09;
      glow.style.left = x+'px'; glow.style.top = y+'px';
      requestAnimationFrame(loop);
    }
    loop();
  }

  // Magnetic buttons — desktop only
  if(window.matchMedia?.('(pointer:fine)').matches){
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r=el.getBoundingClientRect();
        el.style.transform=`translate(${(e.clientX-r.left-r.width/2)*.08}px,${(e.clientY-r.top-r.height/2)*.08}px)`;
      });
      el.addEventListener('pointerleave', () => el.style.transform='');
    });
  }

  // Subtle profile tilt — the image itself never rotates.
  const card = $('#tiltCard');
  if(card && window.matchMedia?.('(pointer:fine)').matches){
    card.addEventListener('pointermove', e => {
      const r=card.getBoundingClientRect();
      const rx=((e.clientY-r.top)/r.height-.5)*-7;
      const ry=((e.clientX-r.left)/r.width-.5)*9;
      card.style.transform=`perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-5px)`;
    });
    card.addEventListener('pointerleave', () => card.style.transform='');
  }

  // 3D wireframe orb — hand-rolled perspective projection, no external library needed.
  (function initHeroOrb(){
    const canvas = $('#heroOrb');
    if(!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    if(!ctx) return;
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Regular icosahedron vertices (golden-ratio construction).
    const phi = (1 + Math.sqrt(5)) / 2;
    const raw = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ];
    const len = Math.hypot(1, phi);
    const verts = raw.map(v => v.map(n => n / len));

    // Edges = every vertex pair at the (shared) minimum distance.
    const edges = [];
    let minDist = Infinity;
    for(let i = 0; i < verts.length; i++){
      for(let j = i + 1; j < verts.length; j++){
        const d = Math.hypot(verts[i][0]-verts[j][0], verts[i][1]-verts[j][1], verts[i][2]-verts[j][2]);
        if(d < minDist) minDist = d;
      }
    }
    for(let i = 0; i < verts.length; i++){
      for(let j = i + 1; j < verts.length; j++){
        const d = Math.hypot(verts[i][0]-verts[j][0], verts[i][1]-verts[j][1], verts[i][2]-verts[j][2]);
        if(d < minDist + 0.01) edges.push([i, j]);
      }
    }

    let w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    function resize(){
      const rect = canvas.parentElement.getBoundingClientRect();
      w = rect.width; h = rect.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    }
    resize();
    window.addEventListener('resize', resize, {passive:true});

    let ry = .6, rx = .3, targetTiltX = 0, targetTiltY = 0, tiltX = 0, tiltY = 0;
    const isFine = window.matchMedia?.('(pointer:fine)').matches;
    if(isFine){
      window.addEventListener('pointermove', e => {
        const rect = canvas.getBoundingClientRect();
        const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
        targetTiltY = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width || 1))) * .35;
        targetTiltX = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height || 1))) * -.25;
      }, {passive:true});
    }

    function project(p, cosY, sinY, cosX, sinX){
      // rotate around Y then X
      let x = p[0]*cosY + p[2]*sinY;
      let z = -p[0]*sinY + p[2]*cosY;
      let y = p[1]*cosX - z*sinX;
      z = p[1]*sinX + z*cosX;
      const scale = Math.min(w, h) * .43;
      const focal = 3.1;
      const persp = focal / (focal - z);
      return { x: w/2 + x*scale*persp, y: h/2 + y*scale*persp, z, persp };
    }

    function draw(){
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,w,h);
      if(w === 0 || h === 0) return;

      tiltX += (targetTiltX - tiltX) * .06;
      tiltY += (targetTiltY - tiltY) * .06;
      const cosY = Math.cos(ry+tiltY), sinY = Math.sin(ry+tiltY);
      const cosX = Math.cos(rx+tiltX), sinX = Math.sin(rx+tiltX);
      const pts = verts.map(v => project(v, cosY, sinY, cosX, sinX));

      const sorted = edges.map(([a,b]) => ({a,b,z:(pts[a].z+pts[b].z)/2})).sort((e1,e2) => e1.z - e2.z);
      const isDark = body.classList.contains('dark');
      sorted.forEach(({a,b,z}) => {
        const pa = pts[a], pb = pts[b];
        const depth = (z + 1) / 2; // 0..1
        const alpha = isDark ? .14 + depth*.36 : .18 + depth*.40;
        const grad = ctx.createLinearGradient(pa.x, pa.y, pb.x, pb.y);
        grad.addColorStop(0, `rgba(241,61,155,${alpha})`);
        grad.addColorStop(1, `rgba(81,215,255,${alpha})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = .7 + depth*1.1;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      });

      pts.slice().sort((p1,p2) => p1.z - p2.z).forEach(p => {
        const depth = (p.z + 1) / 2;
        const r = 1.6 + depth*2.6;
        ctx.beginPath();
        ctx.fillStyle = isDark ? `rgba(159,92,255,${.35+depth*.5})` : `rgba(190,60,150,${.35+depth*.45})`;
        ctx.arc(p.x, p.y, r, 0, Math.PI*2);
        ctx.fill();
      });

      if(!reduceMotion) ry += .0022;
    }

    if(reduceMotion){
      draw();
    } else {
      (function loop(){ draw(); requestAnimationFrame(loop); })();
    }
  })();

  // 3D pointer-tilt for project & skill cards (desktop only; CSS vars drive the rotation).
  if(window.matchMedia?.('(pointer:fine)').matches){
    $$('.project-card, .skill-card').forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;   // 0..1
        const py = (e.clientY - r.top) / r.height;   // 0..1
        const ry = (px - .5) * 14;   // deg
        const rx = (.5 - py) * 10;   // deg
        card.style.setProperty('--ry', ry.toFixed(2) + 'deg');
        card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });
  }

  // Local-file friendly smooth anchor scrolling
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id=a.getAttribute('href');
    if(id && id.length>1){
      const target=$(id);
      if(target){ e.preventDefault(); target.scrollIntoView({behavior:'smooth',block:'start'}); }
    }
  }));
})();
