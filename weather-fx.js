/*
 * Weather FX for Home Assistant
 * A short rain / snow / hail / fog / lightning effect over your dashboards,
 * played when you open Home Assistant, based on your real weather entity.
 *
 * Optional settings (set once in the browser console of that device):
 *   localStorage.setItem('weatherfx-entity', 'weather.my_station')  // pick a weather entity
 *   localStorage.setItem('weatherfx-disabled', '1')                 // turn the effect off on this device
 *   localStorage.removeItem('weatherfx-disabled')                   // turn it back on
 * Preview any effect by adding ?wfx=rain|pouring|snow|sleet|hail|storm|fog|now to a dashboard URL.
 */
(() => {
  if (window.__weatherFxLoaded) return;
  window.__weatherFxLoaded = true;

  const DURATION = 6500, FADE_OUT = 2200, COOLDOWN = 5 * 60 * 1000;
  const KINDS = { rainy: 'rain', pouring: 'pouring', snowy: 'snow', 'snowy-rainy': 'sleet', hail: 'hail', lightning: 'storm', 'lightning-rainy': 'storm', fog: 'fog' };
  const VALID = ['rain', 'pouring', 'snow', 'sleet', 'hail', 'storm', 'fog'];

  const store = (k) => { try { return window.localStorage.getItem(k); } catch (e) { return null; } };
  const reduceMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const disabled = () => store('weatherfx-disabled') === '1';
  const getHass = () => { const ha = document.querySelector('home-assistant'); return ha && ha.hass && ha.hass.states ? ha.hass : null; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  let current = null, lastRun = 0;

  function stop() { if (current) { current(); current = null; } }

  function play(kind) {
    stop();
    if (!kind || document.hidden) return;
    lastRun = Date.now();
    const W = window.innerWidth, H = window.innerHeight, area = W * H;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.width = W * dpr; c.height = H * dpr;
    c.style.cssText = 'position:fixed;left:0;top:0;width:' + W + 'px;height:' + H + 'px;pointer-events:none;z-index:2147483000;opacity:0;transition:opacity 700ms ease';
    document.body.appendChild(c);
    const g = c.getContext('2d');
    g.scale(dpr, dpr);

    const heavy = kind === 'pouring' || kind === 'storm';
    const rainy = kind === 'rain' || heavy || kind === 'sleet';
    const snowy = kind === 'snow' || kind === 'sleet';
    const slant = 0.18;

    const newDrop = (anywhere) => ({ x: rnd(-60, W + 60), y: anywhere ? rnd(-H, H) : rnd(-80, -10), len: rnd(12, 26), v: rnd(15, 26) * (heavy ? 1.25 : 1), a: rnd(0.25, 0.6) });
    const drops = [];
    const nDrops = rainy ? Math.round(area / (heavy ? 3200 : kind === 'sleet' ? 9000 : 5200)) : 0;
    for (let i = 0; i < nDrops; i++) drops.push(newDrop(true));

    const newFlake = (anywhere) => ({ x: rnd(0, W), y: anywhere ? rnd(0, H) : rnd(-20, -5), r: rnd(1.2, 3.8), v: rnd(0.7, 1.9), ph: rnd(0, 6.28), amp: rnd(0.4, 1.4), a: rnd(0.5, 0.95) });
    const flakes = [];
    const nFlakes = snowy ? Math.round(area / (kind === 'sleet' ? 12000 : 4200)) : 0;
    for (let i = 0; i < nFlakes; i++) flakes.push(newFlake(true));

    const hail = [];
    if (kind === 'hail') for (let i = 0; i < Math.round(area / 6000); i++) hail.push({ x: rnd(-40, W + 40), y: rnd(-H, H), r: rnd(1.6, 3.4), v: rnd(20, 32) });

    const blobs = [];
    if (kind === 'fog') for (let i = 0; i < 6; i++) blobs.push({ x: rnd(0, W), y: rnd(H * 0.2, H * 0.9), r: rnd(W * 0.5, W * 0.9), v: rnd(0.15, 0.4) * (Math.random() < 0.5 ? -1 : 1) });

    const flashes = kind === 'storm' ? [900, 2300, 2430, 4100] : [];
    const glass = [];
    let acc = 0;
    const rate = rainy ? (heavy ? 26 : 16) : snowy ? 7 : kind === 'hail' ? 14 : 0;

    const start = performance.now();
    let last = start, raf = 0;

    function drawGlass(t) {
      for (let i = glass.length - 1; i >= 0; i--) {
        const d = glass[i];
        const age = t - d.born, p = age / d.life;
        if (p >= 1) { glass.splice(i, 1); continue; }
        const alpha = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
        if (d.type === 'drop') {
          if (d.slide && age > 500) d.y += d.vy * d.dt;
          if (d.slide && d.y > d.y0 + 2) {
            g.strokeStyle = 'rgba(170,200,240,' + (alpha * 0.18) + ')';
            g.lineWidth = d.r * 0.55;
            g.beginPath(); g.moveTo(d.x, d.y0); g.lineTo(d.x, d.y); g.stroke();
          }
          g.beginPath();
          g.ellipse(d.x, d.y, d.r * 0.85, d.r * 1.15, 0, 0, 6.2832);
          g.fillStyle = 'rgba(170,200,240,' + (alpha * 0.28) + ')'; g.fill();
          g.strokeStyle = 'rgba(255,255,255,' + (alpha * 0.45) + ')'; g.lineWidth = 0.8; g.stroke();
          g.beginPath(); g.arc(d.x - d.r * 0.3, d.y - d.r * 0.4, d.r * 0.28, 0, 6.2832);
          g.fillStyle = 'rgba(255,255,255,' + (alpha * 0.8) + ')'; g.fill();
        } else if (d.type === 'flake') {
          const s = d.s * (1 - 0.3 * p);
          g.save(); g.translate(d.x, d.y); g.rotate(d.rot);
          g.strokeStyle = 'rgba(255,255,255,' + (alpha * 0.9) + ')'; g.lineWidth = 1.2; g.lineCap = 'round';
          for (let k = 0; k < 6; k++) {
            g.rotate(Math.PI / 3);
            g.beginPath(); g.moveTo(0, 0); g.lineTo(s, 0);
            g.moveTo(s * 0.6, 0); g.lineTo(s * 0.82, s * 0.2);
            g.moveTo(s * 0.6, 0); g.lineTo(s * 0.82, -s * 0.2);
            g.stroke();
          }
          g.restore();
        } else if (d.type === 'ring') {
          g.beginPath(); g.arc(d.x, d.y, 3 + 12 * p, 0, 6.2832);
          g.strokeStyle = 'rgba(235,245,255,' + (alpha * 0.55) + ')'; g.lineWidth = 1.2; g.stroke();
        }
      }
    }

    function frame(now) {
      const dtMs = Math.min(50, now - last);
      const dt = dtMs / 16.67;
      last = now;
      const t = now - start;
      if (t > DURATION) { stop(); return; }
      g.clearRect(0, 0, W, H);

      if (rainy || kind === 'fog') { g.fillStyle = 'rgba(25,35,55,0.08)'; g.fillRect(0, 0, W, H); }

      for (const b of blobs) {
        b.x += b.v * dt;
        if (b.x > W + b.r) b.x = -b.r;
        if (b.x < -b.r) b.x = W + b.r;
        const gr = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        gr.addColorStop(0, 'rgba(235,240,245,0.22)'); gr.addColorStop(1, 'rgba(235,240,245,0)');
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
      }

      if (rainy) {
        g.lineWidth = heavy ? 1.4 : 1.1; g.lineCap = 'round';
        for (const d of drops) {
          d.y += d.v * dt; d.x += d.v * slant * dt;
          if (d.y - d.len > H) Object.assign(d, newDrop(false));
          g.strokeStyle = 'rgba(190,210,245,' + d.a + ')';
          g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - d.len * slant, d.y - d.len); g.stroke();
        }
      }

      if (snowy) {
        for (const f of flakes) {
          f.y += f.v * dt; f.ph += 0.03 * dt; f.x += Math.sin(f.ph) * f.amp * dt;
          if (f.y > H + 10) Object.assign(f, newFlake(false));
          g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.2832);
          g.fillStyle = 'rgba(255,255,255,' + f.a + ')'; g.fill();
        }
      }

      for (const h of hail) {
        h.y += h.v * dt; h.x += h.v * 0.12 * dt;
        if (h.y > H + 10) { h.y = rnd(-60, -5); h.x = rnd(-40, W + 40); }
        g.beginPath(); g.arc(h.x, h.y, h.r, 0, 6.2832);
        g.fillStyle = 'rgba(235,245,255,0.85)'; g.fill();
      }

      if (rate && t < DURATION - 1200) {
        acc += rate * dtMs / 1000;
        while (acc >= 1) {
          acc -= 1;
          const x = rnd(8, W - 8), y = rnd(8, H * 0.95);
          if (kind === 'hail') glass.push({ type: 'ring', x, y, born: t, life: 450 });
          else if (snowy && (kind === 'snow' || Math.random() < 0.5)) glass.push({ type: 'flake', x, y, s: rnd(6, 13), rot: rnd(0, 6.28), born: t, life: rnd(1800, 2800) });
          else glass.push({ type: 'drop', x, y, y0: y, r: rnd(2, 6.5), born: t, life: rnd(1800, 3200), slide: Math.random() < 0.55, vy: rnd(0.15, 0.6) });
        }
      }
      for (const d of glass) d.dt = dt;
      drawGlass(t);

      let fl = 0;
      for (const ft of flashes) if (t >= ft && t < ft + 260) fl = Math.max(fl, 0.5 * (1 - (t - ft) / 260));
      if (fl > 0) { g.fillStyle = 'rgba(220,230,255,' + fl + ')'; g.fillRect(0, 0, W, H); }

      raf = requestAnimationFrame(frame);
    }

    const fadeTimer = setTimeout(() => { c.style.opacity = '0'; }, DURATION - FADE_OUT);
    requestAnimationFrame(() => { c.style.opacity = '1'; });
    raf = requestAnimationFrame(frame);
    current = () => { cancelAnimationFrame(raf); clearTimeout(fadeTimer); c.remove(); };
  }

  function weatherState() {
    const h = getHass();
    if (!h) return null;
    const chosen = store('weatherfx-entity');
    return (chosen && h.states[chosen]) || h.states['weather.home'] || Object.values(h.states).find((s) => s.entity_id.indexOf('weather.') === 0) || null;
  }

  function currentKind() {
    const st = weatherState();
    return st ? (KINDS[st.state] || null) : null;
  }

  function fromParam() {
    const p = new URLSearchParams(window.location.search).get('wfx');
    if (!p) return false;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('wfx');
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    } catch (e) { /* ignore */ }
    play(p === 'now' ? currentKind() : (VALID.indexOf(p) >= 0 ? p : KINDS[p]));
    return true;
  }

  // Optional dashboard card: an on/off switch (per device) and a preview button.
  // Add it with:  type: custom:weather-fx-card
  class WeatherFxCard extends HTMLElement {
    setConfig(config) { this.cfg = config || {}; }
    getCardSize() { return 2; }
    set hass(hass) {
      this._hass = hass;
      if (this.shadowRoot) return;
      this.attachShadow({ mode: 'open' });
      this.shadowRoot.innerHTML = '<style>' +
        '.wrap{padding:14px 16px;display:flex;flex-direction:column;gap:12px}' +
        '.row{display:flex;align-items:center;justify-content:space-between;gap:12px}' +
        '.ttl{font-size:16px;font-weight:500;color:var(--primary-text-color)}' +
        '.sub{font-size:13px;color:var(--secondary-text-color);margin-top:2px}' +
        '.sw{position:relative;width:46px;height:28px;flex:none}' +
        '.sw input{opacity:0;width:0;height:0;position:absolute}' +
        '.sl{position:absolute;inset:0;background:#8e8e93;border-radius:28px;transition:background .2s;cursor:pointer}' +
        '.sl:before{content:"";position:absolute;height:22px;width:22px;left:3px;top:3px;background:#fff;border-radius:50%;transition:transform .2s}' +
        '.sw input:checked+.sl{background:#34c759}' +
        '.sw input:checked+.sl:before{transform:translateX(18px)}' +
        'button{border:none;border-radius:10px;padding:10px 14px;font-size:14px;background:var(--primary-color,#03a9f4);color:#fff;cursor:pointer}' +
        '</style><ha-card><div class="wrap">' +
        '<div class="row"><div><div class="ttl">Weather effect</div><div class="sub" id="sub"></div></div>' +
        '<label class="sw"><input type="checkbox" id="cb"><span class="sl"></span></label></div>' +
        '<button id="pv">Preview</button></div></ha-card>';
      const cb = this.shadowRoot.getElementById('cb');
      const sub = this.shadowRoot.getElementById('sub');
      const refresh = () => {
        cb.checked = !disabled();
        sub.textContent = cb.checked ? 'On for this device' : 'Off for this device';
      };
      refresh();
      cb.addEventListener('change', () => {
        try {
          if (cb.checked) window.localStorage.removeItem('weatherfx-disabled');
          else window.localStorage.setItem('weatherfx-disabled', '1');
        } catch (e) { /* ignore */ }
        if (!cb.checked) stop();
        refresh();
      });
      this.shadowRoot.getElementById('pv').addEventListener('click', () => play(currentKind() || 'rain'));
    }
  }
  if (!customElements.get('weather-fx-card')) customElements.define('weather-fx-card', WeatherFxCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'weather-fx-card', name: 'Weather FX', description: 'Turn the weather effect on or off for this device, and preview it.' });

  window.weatherFx = play;
  window.addEventListener('location-changed', () => { setTimeout(fromParam, 50); });
  window.addEventListener('popstate', () => { setTimeout(fromParam, 50); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !reduceMotion() && !disabled() && Date.now() - lastRun > COOLDOWN) play(currentKind());
  });

  let tries = 0;
  const boot = setInterval(() => {
    tries++;
    const h = getHass();
    if (h && Object.keys(h.states).length) {
      clearInterval(boot);
      if (!fromParam() && !reduceMotion() && !disabled()) play(currentKind());
    } else if (tries > 80) clearInterval(boot);
  }, 500);
})();
