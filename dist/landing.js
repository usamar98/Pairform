'use strict';
const PairformLanding = (() => {
  const model = PerformanceModel;
  const root = document.documentElement;
  const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let clean = () => {}, entered = false;
  const canMove = () => !motionQuery.matches;
  function applyPreference() { root.classList.toggle('motion-off', !canMove()); }
  applyPreference();
  motionQuery.addEventListener('change', applyPreference);

  const questions = [
    ['How could a token follow someone’s trades?', 'In a vault-backed model, a separate account takes positions in proportion to the trader’s book. If the trader holds $2 of ETH exposure for every $10 of equity, the vault aims for the same ratio using its own capital. Changes in those positions flow through to the value of its shares.'],
    ['How would someone enter or exit a vault?', 'The first deposit gives the vault capital to trade. Divide its net assets by the shares outstanding to get the value of one share. With $12,000 in net assets and 600 shares, that comes to $20 per share. At that valuation, $100 would mint five shares, and redeeming five would return $100 before fees.'],
    ['What does an Imprint reference token represent?', 'The contract records the public address of one trader and issues a fixed number of tokens to the creator. The trader keeps control of their account and its profits. The inverse, pair and basket charts on this page are historical illustrations. You can inspect issued contracts in <a class="source-link" href="https://pairform-dapp.vercel.app/#reference-contracts">Reference contracts</a>.'],
    ['How do I issue a token for a trader?', 'Connect MetaMask, pick a wallet from the <a class="source-link" href="https://pairform-dapp.vercel.app/#traders">trader directory</a>, and set the name, symbol and supply in <a class="source-link" href="https://pairform-dapp.vercel.app/#legacy-studio">Token Studio</a>. Test the contract on HyperEVM testnet, then use the confirmed test to launch with the same settings on mainnet. You can find your deployment in <a class="source-link" href="https://pairform-dapp.vercel.app/#issuances">My tokens</a>.'],
  ];
  function page({ wallets, owners, chart, cards, pct, escape }) {
    const ticker = wallets.map(wallet => {
      const line = model.series(wallet,'week');
      const rate = line.length ? line.at(-1)[1]/line[0][1]-1 : null;
      return '<span class="tape-item"><b>'+escape(wallet.name)+'</b><em class="'+(rate<0?'negative':'')+'">'+(rate===null?'—':pct(rate))+'</em></span>';
    }).join('');
    return `<section class="opening" aria-labelledby="opening-title">
      <div class="opening-art" aria-hidden="true">
        <canvas class="ribbon-mesh"></canvas>
        <canvas class="ribbon-frames" width="576" height="384"></canvas>
        <picture><source media="(max-width:650px)" srcset="ribbons-sm.webp"><img src="ribbons.webp" alt="" width="1536" height="1024" fetchpriority="high"></picture>
      </div>
      <div class="shell opening-inner">
        <div class="opening-copy"><span class="section-label"><i></i>Trader tokens on HyperEVM</span>
          <h1 id="opening-title"><span class="title-mask"><span>Pick a trader.</span></span> <span class="title-mask"><em>Build a token.</em></span></h1>
          <p>Start with a public Hyperliquid wallet. Explore how its returns shape a pair or a basket, then create a token that records the trader’s address on HyperEVM.</p>
          <div class="opening-actions"><a class="btn primary" href="https://pairform-dapp.vercel.app/#traders">Find a trader</a><a class="quiet-link" href="#replay">Watch the replay</a></div>
        </div>
      </div>
      <div class="hero-foot shell"><span><i class="scroll-mark" aria-hidden="true"></i><span data-ribbon-hint>Trader wallet research</span></span></div>
    </section>
    <div class="data-tape" aria-label="Estimated seven-day returns for the featured trader wallets in this snapshot"><span class="tape-title">7D wallet returns</span><div class="tape-window"><div class="tape-track"><div class="tape-set">${ticker}</div><div class="tape-set" aria-hidden="true">${ticker}</div><div class="tape-set" aria-hidden="true">${ticker}</div></div></div></div>
    <section class="chapter replay-chapter" id="replay" tabindex="-1"><div class="shell replay-layout">
      <div class="chapter-copy reveal"><span class="section-label"><i></i>Long exposure</span><h2>Follow the <em>wallet.</em></h2>
        <p>What would the same $1,000 have done following two different traders? Each line traces one wallet’s reported returns. Switch the time window to see where their paths diverged, or <a class="source-link" href="https://pairform-dapp.vercel.app/#compare">compare their accounts</a> in the dapp.</p>
        <div class="balance-note"><span>Illustrative starting amount per wallet</span><strong>$1,000</strong></div>
      </div><div class="replay-instrument reveal">${chart}</div>
    </div></section>
    <section class="risk-chapter" id="risk" tabindex="-1"><div class="shell">
      <div class="risk-heading reveal"><span class="section-label"><i></i>Strategy examples</span><h2>Choose a <em>position.</em></h2><p>Use the same week of trading to try three positions on paper. Start with $1,000 of exposure and vary its size to see how it changes both gains and losses.</p></div>
      <div class="risk-layout"><div class="risk-panel"><div class="risk-panel-top"><span class="section-label">Exposure multiple</span><div class="risk-choices">${[1,2,3].map(m=>'<button type="button" data-multiple="'+m+'" aria-pressed="'+(m===1)+'">'+m+'×</button>').join('')}</div></div>
        <div data-risk-graphic></div><div class="phase-controls" role="group" aria-label="Strategy example">${['Inverse','Pair','Basket'].map((s,i)=>'<button type="button" data-phase="'+i+'" aria-pressed="'+(i===0)+'">'+s+'</button>').join('')}</div></div>
        <div class="risk-steps">${[['Take the other side.','An inverse position gains when '+escape(owners[0].name)+' loses and gives back gains when the wallet recovers. At 2×, a 1% rise in the wallet means a 2% loss on the starting amount.'],['Trade the difference.','Put half the exposure long '+escape(owners[0].name)+' and half short '+escape(owners[1].name)+'. The result depends on how far the first wallet finishes ahead of the second.'],['Build a basket.','Split the starting exposure evenly between both traders. Each wallet contributes half its return, so a gain in one can offset a loss in the other.']].map(([title,body],i)=>'<article data-step="'+i+'"><span class="step-rule"></span><h3>'+title+'</h3><p>'+body+'</p><strong data-step-value="'+i+'"></strong></article>').join('')}</div>
      </div>
    </div></section>
    <section class="chapter lab-directory" id="directory" tabindex="-1"><div class="shell"><div class="directory-head reveal"><div><span class="section-label"><i></i>Trader directory</span><h2>Whose <em>strategy?</em></h2></div><p>Open a replay for any of these four public wallets. For account equity, trading volume and a profile you can use to create a token, visit the <a class="source-link" href="https://pairform-dapp.vercel.app/#traders">full trader directory</a>.</p></div><div class="wallet-grid reveal">${cards}</div></div></section>
    <section class="field-guide"><div class="shell guide-layout"><div class="reveal"><span class="section-label"><i></i>Trader token guide</span><h2>From wallet <em>to token.</em></h2></div>
      <div class="qa-list reveal">${questions.map(([q,a])=>'<details><summary>'+q+'<span aria-hidden="true"></span></summary><p>'+a+'</p></details>').join('')}</div></div></section>
    <section class="closing"><div class="closing-stripes" aria-hidden="true"></div><div class="shell closing-inner reveal"><div><span class="section-label"><i></i>Imprint Token Studio</span><h2>Give a trader <em>a ticker.</em></h2></div><a class="btn closing-btn" href="https://pairform-dapp.vercel.app/#legacy-studio">Create a trader token</a></div></section>`;
  }

  function strategyChapter(owners, formatDate, signal) {
    const stage = document.querySelector('[data-risk-graphic]');
    const steps = [...document.querySelectorAll('[data-step]')];
    const phaseButtons = [...document.querySelectorAll('[data-phase]')];
    const sizeButtons = [...document.querySelectorAll('[data-multiple]')];
    const history = model.strategyHistory(...owners, 'week');
    if (!history.length) {
      stage.textContent = 'These traders have too little shared history for a seven-day illustration.';
      [...phaseButtons, ...sizeButtons].forEach(button => { button.disabled = true; });
      return () => {};
    }

    const strategies = ['inverse', 'pair', 'basket'];
    const money = new Intl.NumberFormat('en-US', {
      style: 'currency', currency: 'USD', signDisplay: 'exceptZero'
    });
    const first = history[0], last = history.at(-1);
    let phase = 0, multiple = 1, lastScroll = window.scrollY, manualPhase = false;
    const x = time => 30 + 456 * (time - first.time) / (last.time - first.time);
    const through = formatDate(last.time, true) + ' UTC';

    function setPhase(index) {
      phase = index;
      const strategy = strategies[index];
      const name = phaseButtons[index].textContent.trim();
      const limit = 3 * Math.max(0.01, ...history.map(sample => Math.abs(sample[strategy])));
      const y = pnl => 78 - 60 * pnl / limit;
      const pnl = multiple * last[strategy];
      const points = history.map(sample => x(sample.time).toFixed(1) + ',' + y(multiple * sample[strategy]).toFixed(1)).join(' ');
      stage.innerHTML = `<div class="risk-readout"><strong class="risk-value">${money.format(pnl)}</strong><span class="risk-when">${name} · ${multiple}× · 7D P&amp;L<br>${through}</span></div>
        <svg class="risk-plot" viewBox="0 0 500 157" role="img" aria-label="${name} at ${multiple}×, seven-day illustrative profit and loss, ending at ${money.format(pnl)}">
          <defs><pattern id="risk-hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8L8 0" stroke="#ff8961" opacity=".25"/></pattern></defs>
          <rect x="30" y="78" width="456" height="62" fill="url(#risk-hatch)"/>
          <path d="M30 18H486M30 48H486M30 108H486M30 138H486" stroke="#414842" stroke-dasharray="3 5"/>
          <path d="M30 78H486" stroke="#92a092"/><text x="4" y="82" fill="#bdc9bd" font-size="12">$0</text>
          <line x1="486" x2="486" y1="12" y2="140" stroke="#f3e9ce" stroke-dasharray="2 4"/>
          <polyline points="${points}" stroke="#ff916a" fill="none" stroke-linejoin="round" stroke-width="2.8"/>
          <circle cx="486" cy="${y(pnl)}" r="5.5" fill="#fff1d9" stroke="#171c18" stroke-width="2"/>
        </svg>`;
      steps.forEach((step, i) => {
        step.classList.toggle('active', i === index);
        step.querySelector('strong').textContent = money.format(last[strategies[i]] * multiple) + ' · 7D P&L';
      });
      phaseButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      sizeButtons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.multiple) === multiple)));
    }

    sizeButtons.forEach(button => button.addEventListener('click', () => {
      multiple = Number(button.dataset.multiple);
      setPhase(phase);
    }, {signal}));
    phaseButtons.forEach((button, i) => button.addEventListener('click', () => {
      manualPhase = true;
      setPhase(i);
    }, {signal}));
    const resumeScroll = () => {manualPhase=false;};
    window.addEventListener('wheel',resumeScroll,{passive:true,signal});
    window.addEventListener('touchmove',resumeScroll,{passive:true,signal});
    window.addEventListener('keydown',e=>{
      if(['PageDown','PageUp','Home','End','ArrowUp','ArrowDown',' '].includes(e.key) && !e.target.closest('input,button,select,summary'))resumeScroll();
    },{signal});
    setPhase(0);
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

  function prepareReplay(stats, seek, shortMoney, formatDate) {
    if (!stats) return () => false;
    const card = document.querySelector('.replay-instrument');
    const balances = card.querySelectorAll('.legend-item strong');
    const caption = card.querySelector('.chart-bottom span');
    const finalCaption = caption.textContent;
    const points = stats[0].points;
    const start = points[0][0], end = points.at(-1)[0];
    const duration = 3600;
    let elapsed = 0, previousFrame = null, position = 1;

    function show(fraction) {
      if (position === fraction) return;
      position = fraction;
      seek(fraction);
      const time = start + (end - start) * fraction;
      balances.forEach((label, i) => {
        label.textContent = shortMoney(model.valueAt(stats[i].points, time));
      });
      caption.textContent = fraction === 1 ? finalCaption : 'Replay · ' + formatDate(time, true) + ' UTC';
    }

    if (canMove()) show(0);
    return now => {
      if (!canMove()) {
        previousFrame = null;
        elapsed = 0;
        show(1);
        return false;
      }
      if (document.hidden) {
        previousFrame = null;
        return false;
      }
      const bounds = card.getBoundingClientRect();
      const visibleHeight = Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0);
      if (visibleHeight <= 0) {
        elapsed = 0;
        show(0);
      }
      if (visibleHeight < Math.min(bounds.height, innerHeight) / 3) {
        previousFrame = null;
        return false;
      }
      if (previousFrame !== null) elapsed = Math.min(duration, elapsed + now - previousFrame);
      previousFrame = now;
      show(elapsed / duration);
      return elapsed < duration;
    };
  }

  function mount({ chart, formatDate, shortMoney, pct, seek }) {
    const abort=new AbortController(), signal=abort.signal;
    const hero=document.querySelector('.opening');
    const progress=document.querySelector('.reading-progress');
    let effectFrame=0, observer;
    const first=!entered;
    if(first && canMove() && (!location.hash||location.hash==='#overview')) {
      root.classList.add('studio-enter');
      setTimeout(()=>root.classList.remove('studio-enter'),1500);
    }
    entered=true;
    const updateStrategy = strategyChapter(chart.owners, formatDate, signal);
    const updateReplay = prepareReplay(chart.stats, seek, shortMoney, formatDate);
    const updateMotion=()=>{
      hero.querySelector('[data-ribbon-hint]').textContent=canMove()?'Scroll to twist the ribbons':'Trader wallet research';
      schedule();
    };
    motionQuery.addEventListener('change',updateMotion,{signal});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden) updateReplay(performance.now());
      schedule();
    },{signal});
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
    function update(now){
      effectFrame=0;
      const height=document.documentElement.scrollHeight-window.innerHeight;
      progress.style.transform='scaleX('+Math.min(1,height>0?scrollY/height:0)+')';
      updateRibbons();
      const distance=innerHeight-closing.getBoundingClientRect().top;
      if(canMove()&&distance>0)closing.style.setProperty('--stripe-shift',Math.min(52,distance*.07)+'px');
      updateStrategy();
      if(updateReplay(now)) schedule();
    }
    function schedule(){if(!effectFrame)effectFrame=requestAnimationFrame(update);}
    window.addEventListener('scroll',schedule,{passive:true,signal});
    window.addEventListener('resize',schedule,{passive:true,signal});
    updateMotion();
    clean=()=>{abort.abort();observer?.disconnect();cancelAnimationFrame(effectFrame);progress.style.removeProperty('transform');};
  }
  return {page,mount,unmount(){clean();clean=()=>{};}};
})();
