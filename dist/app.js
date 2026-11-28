'use strict';
(() => {
  const model = PerformanceModel;
  const featured = window.pairformSnapshot;
  const records = new Map(featured.map(record => [record.address, record]));
  const main = document.querySelector('main');
  const dialog = document.querySelector('dialog');
  const storageKey = 'pairform.watchlist.v1';
  const addressPattern = /^0x[0-9a-f]{40}$/i;
  const initialPair = featured.slice(0, 2).map(r => r.address);
  let pair = [...initialPair], drafts = [...initialPair], period = 'week';
  let watchlist = [], requestId = 0, busy = false, message = '', feedback = '', noticeTimer;
  let chartObserver, chartDraw;
  let replayPosition = 1;
  const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const shortMoney = n => money.format(n);
  const pct = value => (value > .000049 ? '+' : '') + (Math.abs(value) < .000049 ? 0 : value * 100).toFixed(2) + '%';
  const short = address => address.slice(0, 6) + '…' + address.slice(-4);
  const escape = raw => String(raw).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const formatDate = (t, hour = false) => new Date(t).toLocaleString('en-US', { month:'short', day:'numeric', ...(hour ? { hour:'2-digit', minute:'2-digit', hour12:false } : {}), timeZone:'UTC' });
  const getRecord = address => records.get(address) || { address, name:short(address), color:'blue', windows:[] };
  const currentView = () => ['compare','watchlist'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'overview';
  const paths = {
    star:'<path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.2-5.6-3.1-5.6 3.1 1.2-6.2L3 9.6l6.3-.8z"/>',
    compare:'<path d="M4 8h15M4 16h15M9 5v6M15 13v6"/>',
    bookmark:'<path d="M6 4h12v16l-6-4-6 4z"/>',
    shield:'<path d="M12 3 4.5 6v5.1c0 4.4 3.4 7.4 7.5 9.4 4.1-2 7.5-5 7.5-9.4V6z"/><path d="m8.5 11.9 2.3 2.3 4.4-5"/>',
    grow:'<path d="M4 18v-5m5 5V9m5 9V5m5 13V3"/>',
    wave:'<path d="M2.5 8c4-6 5 6 9 0s5 6 10 0m-19 7c4-6 5 6 9 0s5 6 10 0"/>',
    stack:'<path d="m12 2 9 6-9 6-9-6zm-9 11 9 6 9-6M3 17l9 6 9-6"/>',
    orbit:'<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-38 12 12)"/>',
  };
  const icon = (name, filled=false) => '<svg viewBox="0 0 24 24" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
  const isSaved = address => watchlist.includes(address);
  function announce(text) {
    const notice = document.getElementById('notice');
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => notice.textContent='', 2800);
  }
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(saved)) watchlist = [...new Set(saved.filter(a => typeof a === 'string' && addressPattern.test(a)).map(a=>a.toLowerCase()))];
  } catch { /* The session remains usable without browser storage. */ }

  function save(address) {
    if (!addressPattern.test(address)) return;
    watchlist = isSaved(address) ? watchlist.filter(a => a !== address) : [...watchlist, address];
    let status = isSaved(address) ? 'Wallet saved in this browser.' : 'Wallet removed from this browser’s list.';
    try { localStorage.setItem(storageKey, JSON.stringify(watchlist)); }
    catch { status += ' This change is available for this session only.'; }
    render();
    document.querySelector('[data-action="save"][data-address="'+address+'"]')?.focus({preventScroll:true});
    announce(status);
  }
  function saveButton(r, compact=false) {
    const saved = isSaved(r.address);
    const label = (saved ? 'Remove ' : 'Save ') + r.name + (saved ? ' from saved wallets' : ' to saved wallets');
    return '<button type="button" class="'+(compact?'save-mini':'icon-button')+'" data-action="save" data-address="'+r.address+'" aria-label="'+escape(label)+'" title="'+escape(label)+'" aria-pressed="'+saved+'">'+icon('bookmark',saved)+(compact?(saved?'Saved':'Save'):'')+'</button>';
  }
  function walletCard(r) {
    const line = model.series(r, 'week');
    const rate = line.length ? line.at(-1)[1]/line[0][1]-1 : null;
    const symbols = { orange:'grow', blue:'wave', olive:'stack', purple:'orbit' };
    return '<article class="wallet-card"><div class="wallet-card-head"><span class="avatar '+r.color+'">'+icon(symbols[r.color])+'</span>'+saveButton(r)+'</div><h3>'+escape(r.name)+'</h3><span class="address" title="'+r.address+'">'+short(r.address)+'</span><canvas aria-hidden="true" class="spark" data-spark="'+r.address+'"></canvas><div class="wallet-card-bottom"><span class="rate '+(rate>=0?'up':'down')+'" title="Estimated seven-day wallet return">'+(rate===null?'—':pct(rate))+'</span><button class="wallet-action" data-action="use" data-address="'+r.address+'" aria-label="Replay '+escape(r.name)+'">Replay</button></div></article>';
  }
  function chartMarkup(owners, stats) {
    const buttons = Object.entries(model.labels).map(([key,label])=>'<button type="button" class="period" aria-label="Show '+({day:'1 day',week:'7 days',month:'30 days'})[key]+'" data-action="period" data-value="'+key+'" aria-pressed="'+(period===key)+'">'+label+'</button>').join('');
    const legends = owners.map((r,i)=>'<div class="legend-item"><i class="legend-swatch '+(i?'mint':'')+'"></i><span class="legend-name">'+escape(r.name)+'</span><strong>'+(stats?shortMoney(stats[i].balance):'—')+'</strong></div>').join('');
    const end = stats?.[0].points.at(-1)[0];
    return '<section class="chart-card" aria-label="Trader wallet performance replay"><div class="chart-top"><span class="kicker">Wallet history</span><div class="segments" aria-label="Comparison period">'+buttons+'</div></div><h2 class="chart-title">Two wallets, $1,000 each</h2><div class="chart-pair">'+legends+'</div>'+(stats?'<div class="plot-wrap"><canvas class="main-plot" tabindex="0" aria-label="Hypothetical balances based on wallet returns. Use the left and right arrow keys to explore."></canvas><div class="chart-tip" hidden role="status"></div></div>':'<p class="missing-chart">These addresses have too little shared history for this period.</p>')+'<div class="chart-bottom"><span>'+(end?'Data through '+formatDate(end)+' UTC':'Historical public data')+'</span><button data-action="method" type="button">Methodology</button></div></section>';
  }
  function home() {
    const owners = initialPair.map(getRecord), stats = model.compare(...owners,period);
    const wallets = featured.map(r => getRecord(r.address));
    main.innerHTML = PairformLanding.page({
      wallets, owners, chart: chartMarkup(owners,stats),
      cards: wallets.map(walletCard).join(''), pct, escape
    });
    return {owners,stats};
  }
  function controls() {
    const choices = [...new Set([...featured.map(r=>r.address), ...watchlist, ...pair])];
    return '<aside class="controls"><h2>Select two addresses</h2><form id="compare-form"><div class="field"><label for="wallet-a">First address</label>'+selectWallet(0,'wallet-a')+'</div><div class="field"><label for="wallet-b">Second address</label>'+selectWallet(1,'wallet-b')+'</div><button class="btn primary" type="submit" '+(busy?'disabled':'')+'>'+icon('compare')+(busy?'Loading history…':'Load latest')+'</button><p class="field-error" id="error" role="alert">'+escape(message)+'</p></form><p class="data-note" role="status">'+escape(feedback || 'The featured wallets use dated Hyperliquid snapshots. Choose Load latest to fetch history for both addresses.')+'</p></aside>';
    function selectWallet(i,id) {
      const current = drafts[i];
      const custom = !choices.includes(current) || !records.has(current) && !watchlist.includes(current);
      return '<select id="'+id+'" data-index="'+i+'">'+choices.map(a=>'<option value="'+a+'" '+(!custom&&a===current?'selected':'')+'>'+escape(getRecord(a).name)+'</option>').join('')+'<option value="custom" '+(custom?'selected':'')+'>Enter a Hyperliquid address…</option></select><input id="'+id+'-custom" aria-label="Custom '+(i?'second':'first')+' wallet address" data-input="'+i+'" type="text" autocomplete="off" spellcheck="false" maxlength="42" placeholder="0x…" value="'+(custom?escape(current):'')+'" '+(custom?'':'hidden')+'>';
    }
  }
  function comparison() {
    const owners = pair.map(getRecord), stats = model.compare(...owners, period);
    const rows = [['Starting balance',()=>'$1,000'],['Ending balance',s=>shortMoney(s.balance)],['Estimated return',s=>pct(s.returnRate)],['Maximum drawdown',s=>pct(s.drawdown)]];
    main.innerHTML = '<section class="workspace"><div class="eyebrow">Wallet research</div><div class="page-head"><div><h1>Compare two traders</h1><p class="lead">Give two wallets the same hypothetical starting balance and see how their returns diverged. Open <a class="source-link" href="https://pairform-dapp.vercel.app/#compare">trader comparison</a> for equity and trading profit or loss in dollars.</p></div></div><div class="work-layout">'+controls()+'<div class="results">'+chartMarkup(owners,stats)+'<section class="stat-panel"><h2>Replay metrics</h2><table class="stat-table"><thead><tr><th scope="col">Metric</th>'+owners.map(r=>'<th scope="col">'+escape(r.name)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(([name,display])=>'<tr><th scope="row">'+name+'</th>'+owners.map((_,i)=>'<td>'+(stats?display(stats[i]):'—')+'</td>').join('')+'</tr>').join('')+'<tr><th scope="row">Saved here</th>'+owners.map(r=>'<td>'+saveButton(r,true)+'</td>').join('')+'</tr></tbody></table></section></div></div></section>';
    return {owners,stats};
  }
  function watch() {
    main.innerHTML = '<section class="workspace"><div class="eyebrow">Trader research</div><div class="page-head"><div><h1>Saved wallets</h1><p class="lead">These are the addresses you bookmarked in this browser. You can also follow traders in your <a class="source-link" href="https://pairform-dapp.vercel.app/#watchlist">dapp watchlist</a>.</p></div><a class="btn secondary" href="#compare">'+icon('compare')+'Open the replay</a></div>'+(watchlist.length?'<div class="section-head"><span class="micro">7-day estimated returns</span></div><div class="wallet-grid">'+watchlist.map(a=>walletCard(getRecord(a))).join('')+'</div>':'<div class="empty"><h2>No saved wallets yet</h2><p>Bookmark a trader’s card or save an address from a comparison to keep it here.</p><button class="btn primary" data-action="browse">Explore traders</button></div>')+'</section>';
  }
  function render() {
    PairformLanding.unmount();
    chartObserver?.disconnect();
    chartDraw = null;
    const view = currentView();
    document.body.dataset.view = view;
    replayPosition = 1;
    document.title = 'Pairform — '+({overview:'Trader Tokens on HyperEVM',compare:'Compare Two Traders',watchlist:'Saved Wallets'})[view];
    document.querySelectorAll('nav a').forEach(el=>el.getAttribute('href')==='#'+view?el.setAttribute('aria-current','page'):el.removeAttribute('aria-current'));
    document.getElementById('nav-count').textContent = watchlist.length;
    const chart = view==='overview'?home():view==='compare'?comparison():watch();
    chartDraw = preparePlot(chart);
    if (view === 'overview') {
      PairformLanding.mount({ chart, formatDate, shortMoney, pct, seek(value) {
        replayPosition = value;
        chartDraw?.();
      } });
    }
    const drawAll = () => {
      chartDraw?.();
      main.querySelectorAll('[data-spark]').forEach(canvas=>drawSpark(canvas,model.series(getRecord(canvas.dataset.spark),'week')));
    };
    drawAll();
    if (window.ResizeObserver) {
      chartObserver = new ResizeObserver(drawAll);
      chartObserver.observe(main);
    }
  }
  function context(canvas) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return null;
    const scale = Math.min(devicePixelRatio||1, 3);
    if (canvas.width!==Math.round(width*scale) || canvas.height!==Math.round(height*scale)) {
      canvas.width=Math.round(width*scale); canvas.height=Math.round(height*scale);
    }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,width,height);
    return {ctx,width,height};
  }
  function path(ctx,points,x,y) {
    ctx.beginPath();
    points.forEach(([t,v],i)=>i?ctx.lineTo(x(t),y(v)):ctx.moveTo(x(t),y(v)));
  }
  function drawSpark(canvas,points) {
    const surface=context(canvas);if(!surface||points.length<2)return;
    const {ctx,width,height}=surface, start=points[0][0], end=points.at(-1)[0];
    const vals=points.map(p=>p[1]),min=Math.min(...vals),max=Math.max(...vals);
    const x=t=>1+(t-start)/(end-start)*(width-2),y=v=>max===min?height/2:height-4-(v-min)/(max-min)*(height-8);
    const positive=vals.at(-1)>=vals[0];
    path(ctx,points,x,y);ctx.strokeStyle=positive?'#538866':'#b96b50';ctx.lineWidth=1.6;ctx.stroke();
    ctx.lineTo(width-1,height);ctx.lineTo(1,height);ctx.closePath();
    const fade=ctx.createLinearGradient(0,0,0,height);fade.addColorStop(0,positive?'#a1c4a64a':'#ddbbaa50');fade.addColorStop(1,'#fff0');ctx.fillStyle=fade;ctx.fill();
  }
  function preparePlot(chart) {
    const canvas=main.querySelector('.main-plot');
    if(!canvas||!chart?.stats)return null;
    const {stats,owners}=chart, tip=canvas.nextElementSibling;
    const start=stats[0].points[0][0], end=stats[0].points.at(-1)[0];
    const vals=stats.flatMap(s=>s.points.map(p=>p[1]));
    const buffer=Math.max(1,(Math.max(...vals)-Math.min(...vals))*.12);
    const lo=Math.min(...vals)-buffer,hi=Math.max(...vals)+buffer;
    let fraction=null;
    function draw() {
      const surface=context(canvas);if(!surface)return;
      const {ctx,width:w,height:h}=surface;
      const left=3,right=w-52,top=9,bottom=h-25;
      const x=t=>left+(t-start)/(end-start)*(right-left), y=v=>bottom-(v-lo)/(hi-lo)*(bottom-top);
      ctx.font='11px Consolas, monospace';ctx.fillStyle='#afbcb2';ctx.lineWidth=1;
      for(let i=0;i<4;i++){
        const val=lo+(hi-lo)*i/3,cy=y(val);
        ctx.setLineDash([2,4]);ctx.strokeStyle='#56625a';ctx.beginPath();ctx.moveTo(left,cy);ctx.lineTo(right,cy);ctx.stroke();
        ctx.fillText(shortMoney(val),right+6,cy+3);
      }
      const ticks=w<380?3:5;
      for(let i=0;i<ticks;i++){
        const time=start+(end-start)*i/(ticks-1),cx=x(time);
        ctx.strokeStyle='#414e46';ctx.beginPath();ctx.moveTo(cx,top);ctx.lineTo(cx,bottom);ctx.stroke();
        const label=period==='day'?new Date(time).toISOString().slice(11,16):formatDate(time);
        ctx.textAlign=i===0?'left':i===ticks-1?'right':'center';ctx.fillText(label,cx,h-7);
      }
      ctx.textAlign='left';ctx.setLineDash([]);
      const colors=['#ff906d','#a2debf'];
      stats.forEach((s,i)=>{
        const cutoff = start + (end - start) * replayPosition;
        const visible = replayPosition === 1 ? s.points : s.points.filter(([t]) => t <= cutoff);
        const last = visible.at(-1);
        path(ctx,visible,x,y);
        ctx.lineTo(x(last[0]),bottom);ctx.lineTo(left,bottom);ctx.closePath();
        const fade=ctx.createLinearGradient(0,top,0,bottom);fade.addColorStop(0,i?'#a2debf22':'#ff906d23');fade.addColorStop(1,'#ffffff00');ctx.fillStyle=fade;ctx.fill();
        path(ctx,visible,x,y);ctx.strokeStyle=colors[i];ctx.lineWidth=2.6;ctx.lineJoin='round';ctx.stroke();
        ctx.beginPath();ctx.arc(x(last[0]),y(last[1]),3.3,0,Math.PI*2);ctx.fillStyle=colors[i];ctx.fill();
      });
      if(fraction===null){tip.hidden=true;return;}
      const time=start+(end-start)*Math.min(fraction,replayPosition),cx=x(time);
      ctx.beginPath();ctx.strokeStyle='#c9cec6';ctx.lineWidth=1;ctx.moveTo(cx,top);ctx.lineTo(cx,bottom);ctx.stroke();
      tip.textContent=[formatDate(time,true)+' UTC',...stats.map((s,i)=>owners[i].name+' '+shortMoney(model.valueAt(s.points,time)))].join('\n');
      tip.hidden=false;tip.style.left=Math.max(0,Math.min(cx+8,w-tip.offsetWidth))+'px';
    }
    canvas.onpointermove=e=>{fraction=Math.max(0,Math.min(1,(e.clientX-canvas.getBoundingClientRect().left-3)/Math.max(1,canvas.clientWidth-55)));draw();};
    canvas.onpointerleave=canvas.onblur=()=>{fraction=null;draw();};
    canvas.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const step=e.key==='ArrowRight' ? 0.025 : -0.025;fraction=Math.max(0,Math.min(1,(fraction??.5)+step));draw();}};
    return draw;
  }
  async function fetchWallet(address,signal) {
    const response=await fetch('https://api.hyperliquid.xyz/info',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'portfolio',user:address}),signal});
    if(!response.ok)throw new Error(response.status===429?'Hyperliquid’s rate limit was reached. Try again shortly.':'Hyperliquid is unavailable. Try again shortly.');
    const payload=await response.json();
    if(!Array.isArray(payload))throw new Error('Hyperliquid returned an unexpected wallet response.');
    const windows=payload.filter(item=>Array.isArray(item)&&Object.hasOwn(model.labels,item[0])&&Array.isArray(item[1]?.pnlHistory)&&Array.isArray(item[1]?.accountValueHistory));
    const record={...getRecord(address),windows,retrieved:new Date().toISOString()};
    if(!windows.some(([p])=>model.series(record,p).length>=2))throw new Error('No usable wallet history for '+short(address)+'. Choose a wallet with trading history.');
    return record;
  }
  async function loadPair() {
    const addresses=drafts.map(a=>a.trim().toLowerCase());
    if(addresses.some(a=>!addressPattern.test(a))||addresses[0]===addresses[1]){
      message=addresses[0]===addresses[1]&&addressPattern.test(addresses[0])?'Choose two different wallets.':'Enter two valid 0x wallet addresses with 40 hexadecimal characters.';
      render();return;
    }
    const id=++requestId;
    busy=true;message='';feedback='Requesting current history from Hyperliquid…';render();
    const ctrl=new AbortController(), timer=setTimeout(()=>ctrl.abort(),12000);
    try{
      const next=await Promise.all(addresses.map(a=>fetchWallet(a, ctrl.signal)));
      if(id!==requestId)return;
      next.forEach(r=>records.set(r.address,r));pair=addresses;drafts=[...pair];
      feedback='Latest data retrieved '+formatDate(Date.now(),true)+' UTC.';
    }catch(error){
      if(id!==requestId)return;
      message=error.name==='AbortError'?'The request timed out. Try again.':error instanceof TypeError?'Could not reach Hyperliquid. Check your connection and retry.':error.message;
      if(addresses.every(a=>records.get(a)?.windows.length)){
        pair=addresses;feedback='Showing previously retrieved data for these wallets.';
      }else feedback='The chart still shows the previous comparison.';
    }finally{clearTimeout(timer);if(id===requestId){busy=false;render();}}
  }
  function useWallet(address) {
    const other=pair.find(a=>a!==address) || featured.find(r=>r.address!==address).address;
    pair=[address,other];drafts=[...pair];message='';feedback=records.get(address)?.windows.length?'Showing saved history. Choose Load latest to refresh.':'Choose Load latest to fetch this address’s history.';
    if(currentView()==='compare')render();else location.hash='compare';
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');if(!el)return;
    switch(el.dataset.action){
      case 'method':dialog.showModal();break;
      case 'close':dialog.close();break;
      case 'save':save(el.dataset.address);break;
      case 'period':period=el.dataset.value;render();main.querySelector('[data-value="'+period+'"]')?.focus({preventScroll:true});break;
      case 'use':useWallet(el.dataset.address);break;
      case 'browse':if(currentView()!=='overview'){location.hash='directory';}else{const directory=document.getElementById('directory');directory.focus({preventScroll:true});directory.scrollIntoView();}break;
    }
  });
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
  function invalidateRequest() {
    if(!busy)return;
    requestId++;busy=false;
    const submit=main.querySelector('[type=submit]');
    submit.disabled=false;submit.textContent='Load latest';
    feedback='Load the selected wallets to update the chart.';
    main.querySelector('.data-note').textContent=feedback;
  }
  main.addEventListener('change',e=>{
    if(!e.target.matches('select[data-index]'))return;
    const select=e.target, index=Number(select.dataset.index), custom=select.value==='custom';
    const input=document.getElementById(select.id+'-custom');input.hidden=!custom;
    drafts[index]=custom?input.value:select.value;
    if(custom)input.focus();
    invalidateRequest();
    message='';document.getElementById('error').textContent='';
  });
  main.addEventListener('input',e=>{if(e.target.matches('[data-input]')){drafts[Number(e.target.dataset.input)]=e.target.value;invalidateRequest();}});
  main.addEventListener('submit',e=>{if(e.target.id==='compare-form'){e.preventDefault();if(!busy)loadPair();}});
  function visitSection() {
    const id = location.hash.slice(1);
    const section = ['directory','replay','risk'].includes(id) && document.getElementById(id);
    if (section) {
      section.focus({preventScroll:true});
      section.scrollIntoView();
    } else {
      main.focus({preventScroll:true});
      window.scrollTo({top:0,behavior:'instant'});
    }
  }
  window.addEventListener('hashchange',()=>{
    requestId++;if(busy)feedback='';busy=false;
    if (document.body.dataset.view !== currentView()) render();
    visitSection();
  });
  render();
  if (['#directory','#replay','#risk'].includes(location.hash)) visitSection();
})();
