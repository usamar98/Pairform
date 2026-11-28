'use strict';
const PairformLanding = (() => {
  const model = PerformanceModel;
  const root = document.documentElement;
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let clean = () => {}, entered = false, revealedReplay = false, chosenWallet = 0;
  let motionOff = false;
  try { motionOff = localStorage.getItem('pairform.motion') === 'off'; } catch {}
  const canMove = () => !motionQuery.matches && !motionOff;
  function applyPreference() { root.classList.toggle('motion-off', !canMove()); }
  applyPreference();
  motionQuery.addEventListener('change', () => {
    applyPreference();
    document.dispatchEvent(new Event('pairform-motion'));
  });

  const questions = [
    ['How do I compare two vaults?', 'Connect MetaMask to Pairform, then choose two vaults in <a class="source-link" href="https://pairform-dapp.vercel.app/#compare">Compare</a>. Read each vault’s dollar profit or loss alongside its capital and reported APR. Vault size matters when comparing dollar gains. Save vaults you want to revisit to your <a class="source-link" href="https://pairform-dapp.vercel.app/#watchlist">watchlist</a>.'],
    ['What can I follow beyond vaults?', 'In <a class="source-link" href="https://pairform-dapp.vercel.app/#markets">Markets</a>, check the mark price, hourly funding and open interest for Hyperliquid perpetuals. Open <a class="source-link" href="https://pairform-dapp.vercel.app/#chain">Chain activity</a> to see recent HyperEVM mainnet blocks and their transaction counts.'],
    ['How do I launch a token?', 'Choose a name, symbol and fixed supply in <a class="source-link" href="https://pairform-dapp.vercel.app/#tokenize">Token Studio</a>. Deploy to HyperEVM testnet first. After a successful test, use the same wallet and settings to deploy on mainnet. Your wallet receives the full supply.'],
    ['What does a token’s wallet reference mean?', 'A creator can attach a public wallet address as a reference. It is metadata and grants no claim on that wallet’s assets or returns. You can revisit deployments recorded for your connected wallet in this browser under <a class="source-link" href="https://pairform-dapp.vercel.app/#issuances">My tokens</a>.'],
  ];
  function page({ wallets, owners, stats, chart, cards, pct, escape }) {
    const ticker = wallets.map(wallet => {
      const line = model.series(wallet,'week');
      const rate = line.length ? line.at(-1)[1]/line[0][1]-1 : null;
      return '<span class="tape-item"><b>'+escape(wallet.name)+'</b><em class="'+(rate<0?'negative':'')+'">'+(rate===null?'—':pct(rate))+'</em></span>';
    }).join('');
    const reader = stats ? '<div class="transport"><button type="button" class="transport-play" data-play aria-label="Play historical replay">Play replay</button><input data-scrub type="range" min="0" max="1000" value="1000" aria-label="Replay position"><output data-replay-date></output></div>' : '';
    return `<section class="opening" aria-labelledby="opening-title">
      <div class="opening-art" aria-hidden="true">
        <canvas class="ribbon-mesh"></canvas>
        <canvas class="ribbon-frames" width="576" height="384"></canvas>
        <picture><source media="(max-width:650px)" srcset="ribbons-sm.webp"><img src="ribbons.webp" alt="" width="1536" height="1024" fetchpriority="high"></picture>
      </div>
      <div class="shell opening-inner">
        <div class="opening-copy"><span class="section-label"><i></i>Hyperliquid &amp; HyperEVM</span>
          <h1 id="opening-title"><span class="title-mask"><span>Explore vaults.</span></span> <span class="title-mask"><em>Issue tokens.</em></span></h1>
          <p>Compare Hyperliquid vaults, follow perpetual markets, and see the latest blocks on HyperEVM. Launch your own fixed-supply token in Token Studio.</p>
          <div class="opening-actions"><a class="btn primary" href="https://pairform-dapp.vercel.app/#overview">Launch Pairform</a><a class="quiet-link" href="#replay">Try the vault replay</a></div>
        </div>
      </div>
      <div class="hero-foot shell"><span><i class="scroll-mark" aria-hidden="true"></i><span data-ribbon-hint>Vault analytics preview</span></span><button class="motion-toggle" type="button" data-motion></button></div>
    </section>
    <div class="data-tape" aria-label="Featured vaults and their estimated seven-day returns in the historical snapshot"><span class="tape-title">7D snapshot</span><div class="tape-window"><div class="tape-track"><div class="tape-set">${ticker}</div><div class="tape-set" aria-hidden="true">${ticker}</div><div class="tape-set" aria-hidden="true">${ticker}</div></div></div></div>
    <section class="chapter replay-chapter" id="replay" tabindex="-1"><div class="shell replay-layout">
      <div class="chapter-copy reveal"><span class="section-label"><i></i>Historical vault replay</span><h2>Compare two <em>vaults.</em></h2>
        <p>Follow a hypothetical $1,000 in Growi HF and BredoStrategy. Scrub through their returns here, or <a class="source-link" href="https://pairform-dapp.vercel.app/#compare">compare vaults in Pairform</a> to see how much each gained or lost in dollars.</p>
        <div class="balance-note"><span>Example starting balance per vault</span><strong>$1,000</strong></div>
      </div><div class="replay-instrument reveal">${chart}${reader}</div>
    </div></section>
    <section class="risk-chapter" id="risk" tabindex="-1"><div class="shell">
      <div class="risk-heading reveal"><span class="section-label"><i></i>Vault drawdown</span><h2>Read the <em>downside.</em></h2><p>Pick a vault and follow the largest drop in its seven-day replay, from the high before the fall to the balance at the end of the week.</p></div>
      <div class="risk-layout"><div class="risk-panel"><div class="risk-panel-top"><span class="section-label">Vault in focus</span><div class="risk-choices">${owners.map((r,i)=>'<button type="button" data-risk-wallet="'+i+'" aria-pressed="'+(chosenWallet===i)+'">'+escape(r.name)+'</button>').join('')}</div></div>
        <div data-risk-graphic></div><div class="phase-controls" aria-label="Chart milestone">${['Peak','Trough','Finish'].map((s,i)=>'<button type="button" data-phase="'+i+'" aria-pressed="false">'+s+'</button>').join('')}</div></div>
        <div class="risk-steps">${[['Find the high.','Start at the peak before the largest percentage drop in this vault’s replay.'],['Measure the fall.','The trough marks the low point of that drop. The percentage below shows how far the balance fell from its peak.'],['Check the finish.','Compare the final balance with the peak and the starting $1,000. Did the vault recover by the last observation?']].map(([title,body],i)=>'<article data-step="'+i+'"><span class="step-rule"></span><h3>'+title+'</h3><p>'+body+'</p><strong data-step-value="'+i+'"></strong></article>').join('')}</div>
      </div>
    </div></section>
    <section class="chapter lab-directory" id="directory" tabindex="-1"><div class="shell"><div class="directory-head reveal"><div><span class="section-label"><i></i>Vault explorer</span><h2>Find a <em>vault.</em></h2></div><p>Preview seven days of returns for four public vaults. In the <a class="source-link" href="https://pairform-dapp.vercel.app/#vaults">vault explorer</a>, you can look up a vault’s total value locked, 30-day P&amp;L and reported APR.</p></div><div class="wallet-grid reveal">${cards}</div></div></section>
    <section class="field-guide"><div class="shell guide-layout"><div class="reveal"><span class="section-label"><i></i>Field guide</span><h2>Inside <em>Pairform.</em></h2></div>
      <div class="qa-list reveal">${questions.map(([q,a])=>'<details><summary>'+q+'<span aria-hidden="true"></span></summary><p>'+a+'</p></details>').join('')}</div></div></section>
    <section class="closing"><div class="closing-stripes" aria-hidden="true"></div><div class="shell closing-inner reveal"><div><span class="section-label"><i></i>HyperEVM Token Studio</span><h2>Test, then <em>launch.</em></h2></div><a class="btn closing-btn" href="https://pairform-dapp.vercel.app/#tokenize">Open Token Studio</a></div></section>`;
  }

  function drawdownChapter({owners, formatDate, shortMoney, pct}, signal) {
    const stage = document.querySelector('[data-risk-graphic]');
    const series = model.compare(...owners,'week');
    if (!series) { stage.textContent='The seven-day comparison has insufficient overlapping history.';return ()=>{}; }
    const steps = [...document.querySelectorAll('[data-step]')];
    const phaseButtons = [...document.querySelectorAll('[data-phase]')];
    const walletButtons = [...document.querySelectorAll('[data-risk-wallet]')];
    let phase = 0, milestones, coordinates, data, lastScroll = window.scrollY, manualPhase = false;
    function setPhase(index) {
      phase = index;
      const [time, balance] = milestones[index];
      const [cx,cy] = coordinates(time,balance);
      stage.querySelector('.focus-dot').setAttribute('cx',cx);
      stage.querySelector('.focus-dot').setAttribute('cy',cy);
      stage.querySelector('.focus-guide').setAttribute('x1',cx);
      stage.querySelector('.focus-guide').setAttribute('x2',cx);
      stage.querySelector('.risk-value').textContent = shortMoney(balance);
      stage.querySelector('.risk-when').textContent = ['Peak','Trough','Finish'][index]+' · '+formatDate(time,true)+' UTC';
      steps.forEach((s,i)=>s.classList.toggle('active',i===index));
      phaseButtons.forEach((s,i)=>s.setAttribute('aria-pressed',String(i===index)));
    }
    function updateWallet(index) {
      chosenWallet = index;
      data = series[index];
      const pts=data.points;
      let high=pts[0], peak=high, trough=high, worst=0;
      for (const point of pts) {
        if (point[1]>high[1]) high=point;
        const drop=point[1]/high[1]-1;
        if (drop<worst) { worst=drop;peak=high;trough=point; }
      }
      milestones=[peak,trough,pts.at(-1)];
      const lo=Math.min(...pts.map(p=>p[1])), hi=Math.max(...pts.map(p=>p[1]));
      coordinates=(t,v)=>[10+480*(t-pts[0][0])/(pts.at(-1)[0]-pts[0][0]),136-111*(v-lo)/(hi-lo||1)];
      const points=pts.map(([t,v])=>coordinates(t,v).map(n=>n.toFixed(1)).join(',')).join(' ');
      const px=coordinates(...peak)[0], tx=coordinates(...trough)[0];
      stage.innerHTML=`<div class="risk-readout"><strong class="risk-value"></strong><span class="risk-when"></span></div>
        <svg class="risk-plot" viewBox="0 0 500 157" role="img" aria-label="Seven-day vault replay balance with the largest drawdown interval highlighted"><defs><pattern id="risk-hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="#ff8961" opacity=".25"/></pattern></defs>
        <path d="M10 26H490M10 63H490M10 100H490M10 137H490" stroke="#414842" stroke-dasharray="3 5"/>
        <rect x="${px}" y="12" width="${Math.max(0,tx-px)}" height="126" fill="url(#risk-hatch)"/>
        <polyline points="${points}" stroke="#ff916a" fill="none" stroke-linejoin="round" stroke-width="2.8"/>
        <line class="focus-guide" y1="12" y2="140" stroke="#f3e9ce" stroke-dasharray="2 4"/><circle class="focus-dot" r="5.5" fill="#fff1d9" stroke="#171c18" stroke-width="2"/></svg>`;
      const values=[shortMoney(peak[1])+' at the peak',pct(worst)+' maximum drawdown',shortMoney(data.balance)+' at the finish'];
      steps.forEach((s,i)=>s.querySelector('strong').textContent=values[i]);
      walletButtons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
      setPhase(phase);
    }
    walletButtons.forEach((btn,i)=>btn.addEventListener('click',()=>updateWallet(i),{signal}));
    phaseButtons.forEach((btn,i)=>btn.addEventListener('click',()=>{manualPhase=true;setPhase(i);},{signal}));
    const resumeScroll = () => {manualPhase=false;};
    window.addEventListener('wheel',resumeScroll,{passive:true,signal});
    window.addEventListener('touchmove',resumeScroll,{passive:true,signal});
    window.addEventListener('keydown',e=>{
      if(['PageDown','PageUp','Home','End','ArrowUp','ArrowDown',' '].includes(e.key) && !e.target.closest('input,button,select,summary'))resumeScroll();
    },{signal});
    updateWallet(chosenWallet);
    return () => {
      if (manualPhase || Math.abs(window.scrollY-lastScroll)<5) return;
      lastScroll=window.scrollY;
      if (!canMove()) return;
      let target=window.innerHeight*.52;
      if(window.innerWidth<820){
        const panelBottom=stage.closest('.risk-panel').getBoundingClientRect().bottom;
        target=panelBottom+Math.max(25,(window.innerHeight-panelBottom)*.45);
      }
      const bounds=steps.map(s=>s.getBoundingClientRect());
      if(bounds[0].top>target || bounds.at(-1).bottom<target)return;
      const next=bounds.findIndex(s=>s.bottom>=target);
      if(next>=0 && next!==phase)setPhase(next);
    };
  }

  let sheetPromise;
  function loadRibbonFrames() {
    if (!sheetPromise) {
      const sheet = new Image();
      sheet.src = 'ribbon-frames.webp';
      sheetPromise = sheet.decode().then(() => sheet).catch(error => {
        sheetPromise = null;
        throw error;
      });
    }
    return sheetPromise;
  }

  function mountRibbons(hero, signal, schedule) {
    const mesh = hero.querySelector('.ribbon-mesh');
    const frames = hero.querySelector('.ribbon-frames');
    let scene, attempted = false, sheet, requestedSheet = false, lastFrame = -1;
    let lost = false, enabled = false;

    function loadFallback() {
      if (requestedSheet) return;
      requestedSheet = true;
      loadRibbonFrames().then(image => {
        if (!signal.aborted) { sheet = image; schedule(); }
      }).catch(() => { /* The static artwork remains available. */ });
    }
    mesh.addEventListener('webglcontextlost', () => {
      lost = true;
      if (enabled) loadFallback();
      schedule();
    }, {signal});
    mesh.addEventListener('webglcontextrestored', () => {
      lost = false;
      schedule();
    }, {signal});
    signal.addEventListener('abort', () => scene?.destroy(), {once:true});

    return () => {
      const bounds = hero.getBoundingClientRect();
      const visible = bounds.bottom > 0 && bounds.top < innerHeight;
      const active = visible && canMove() && !document.hidden;
      if (!active) {
        if (enabled) scene?.setEnabled(false);
        enabled = false;
        return;
      }
      if (!attempted) {
        attempted = true;
        scene = window.PairformRibbons?.mount(mesh);
        if (!scene) loadFallback();
      }
      if (!enabled) scene?.setEnabled(true);
      enabled = true;
      // Finish the twist while the ribbons are still in view.
      const travel = Math.max(180, Math.min(bounds.height, innerHeight) * .65);
      const progress = Math.min(1, Math.max(0, window.scrollY / travel));
      if (scene && !lost) scene.setProgress(progress);
      if (!scene || lost || mesh.dataset.ready !== 'true') {
        loadFallback();
        const frame = Math.round(progress * 29);
        if (!sheet || frame === lastFrame) return;
        const ctx = frames.getContext('2d');
        if (!ctx) return;
        const width = sheet.naturalWidth / 6, height = sheet.naturalHeight / 5;
        ctx.drawImage(sheet, (frame % 6) * width, Math.floor(frame / 6) * height,
          width, height, 0, 0, frames.width, frames.height);
        frames.dataset.ready = 'true';
        lastFrame = frame;
      }
    };
  }

  function mount({ chart, period, formatDate, shortMoney, pct, seek }) {
    const abort=new AbortController(), signal=abort.signal;
    const hero=document.querySelector('.opening'), toggle=hero.querySelector('[data-motion]');
    const progress=document.querySelector('.reading-progress');
    let effectFrame=0, playFrame=0, observer, replayObserver, playing=false, pos=1;
    const first=!entered;
    if(first && canMove() && (!location.hash||location.hash==='#overview')) {
      root.classList.add('studio-enter');
      setTimeout(()=>root.classList.remove('studio-enter'),1500);
    }
    entered=true;
    const drawRisk=drawdownChapter({owners:chart.owners,formatDate,shortMoney,pct},signal);
    const controls=document.querySelector('.transport');
    let playButton, scrub, date, start, end;
    if(controls){
      playButton=controls.querySelector('[data-play]');scrub=controls.querySelector('input');date=controls.querySelector('output');
      const points=chart.stats[0].points;start=points[0][0];end=points.at(-1)[0];
    }
    function position(value) {
      pos=value;seek(pos);
      const time=start+(end-start)*pos;
      scrub.value=String(Math.round(pos*1000));
      date.textContent=formatDate(time,true)+' UTC';
      scrub.setAttribute('aria-valuetext',date.textContent);
      document.querySelectorAll('.replay-instrument .legend-item strong').forEach((el,i)=>el.textContent=shortMoney(model.valueAt(chart.stats[i].points,time)));
    }
    function stop(){
      cancelAnimationFrame(playFrame);playing=false;
      if(playButton){playButton.textContent='Play replay';playButton.setAttribute('aria-label','Play historical replay');}
    }
    if (controls) {
      position(1);
      function play(duration) {
        if(pos>=1)position(0);
        const from=performance.now()-pos*duration;
        playing=true;playButton.textContent='Pause';playButton.setAttribute('aria-label','Pause historical replay');
        function tick(now){position(Math.min(1,(now-from)/duration));if(pos<1)playFrame=requestAnimationFrame(tick);else stop();}
        playFrame=requestAnimationFrame(tick);
      }
      scrub.addEventListener('input',()=>{revealedReplay=true;stop();position(Number(scrub.value)/1000);},{signal});
      playButton.addEventListener('click',()=>{
        revealedReplay=true;
        if(playing)stop();else play(9000);
      },{signal});
      if (!revealedReplay && canMove() && window.IntersectionObserver) {
        replayObserver=new IntersectionObserver(([entry])=>{
          if(!entry.isIntersecting)return;
          replayObserver.disconnect();
          if(!revealedReplay && canMove() && !document.hidden){revealedReplay=true;play(1750);}
        },{threshold:.65});
        replayObserver.observe(document.querySelector('.replay-instrument'));
      }
    }
    const updateMotion=()=>{
      hero.querySelector('[data-ribbon-hint]').textContent=canMove()?'Scroll to twist the ribbons':'Vault analytics preview';
      toggle.textContent=canMove()?'Pause motion':'Motion paused';
      toggle.setAttribute('aria-label',canMove()?'Pause decorative motion':'Resume decorative motion');
      toggle.setAttribute('aria-pressed',String(!canMove()));
      toggle.disabled=motionQuery.matches;
      if(!canMove())stop();
      schedule();
    };
    toggle.addEventListener('click',()=>{
      motionOff=!motionOff;try {localStorage.setItem('pairform.motion',motionOff?'off':'on');} catch {}
      applyPreference();updateMotion();
    },{signal});
    document.addEventListener('pairform-motion',updateMotion,{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();schedule();},{signal});
    const revealed=[...document.querySelectorAll('.reveal')];
    if(window.IntersectionObserver && canMove()){
      observer=new IntersectionObserver(items=>items.forEach(item=>{
        if(item.isIntersecting){item.target.classList.add('seen');observer.unobserve(item.target);}
      }),{threshold:.08});
      for(const el of revealed){
        if(el.getBoundingClientRect().top<innerHeight)el.classList.add('seen');
        else{el.classList.add('waiting');observer.observe(el);}
      }
    }
    const closing=document.querySelector('.closing');
    const updateRibbons=mountRibbons(hero,signal,schedule);
    function update(){
      effectFrame=0;
      const height=document.documentElement.scrollHeight-window.innerHeight;
      progress.style.transform='scaleX('+Math.min(1,height>0?scrollY/height:0)+')';
      updateRibbons();
      const distance=innerHeight-closing.getBoundingClientRect().top;
      if(canMove()&&distance>0)closing.style.setProperty('--stripe-shift',Math.min(52,distance*.07)+'px');
      drawRisk();
    }
    function schedule(){if(!effectFrame)effectFrame=requestAnimationFrame(update);}
    window.addEventListener('scroll',schedule,{passive:true,signal});
    window.addEventListener('resize',schedule,{passive:true,signal});
    updateMotion();
    clean=()=>{stop();abort.abort();observer?.disconnect();replayObserver?.disconnect();cancelAnimationFrame(effectFrame);progress.style.removeProperty('transform');};
  }
  return {page,mount,unmount(){clean();clean=()=>{};}};
})();
