import React, { useState, useEffect, useRef } from 'react';

const FRAMES = 120;
const DEPTH = { x: 0.0144, y: 0.0108 };

const PROJECTS = [
  { title: 'Statistical Analytics', desc: 'Applying 30 years of Malaysian mortality datasets to forecast disease trends using RStudio and SPSS.' },
  { title: 'Mobility Dashboard', desc: 'Interactive Power BI dashboards tracking population mobility and aggregated MPD statistics at DOSM.' },
  { title: 'Workflow Automation', desc: 'Developing interactive VBA macros for 222 Parliament and 600 DUN subnational publications.' },
  { title: 'Operational Risk (RCSA)', desc: 'Quarterly RCSA refresh exercises, Loss Event tracking, and BNM KRI compliance reporting at Sun Life.' }
];

export default function App() {
  const [progress, setProgress] = useState(0);
  const [doneLoad, setDoneLoad] = useState(false);
  const [startupReady, setStartupReady] = useState(false);
  const [counter, setCounter] = useState(0);
  const [caveReady, setCaveReady] = useState(false);
  const [vw, setVw] = useState(typeof window !== 'undefined' ? window.innerWidth : 1440);

  const shaderRef = useRef(null);
  const caveRef = useRef(null);
  const burnRef = useRef(null);
  const framesRef = useRef([]);
  const readyRef = useRef(false);
  const mouseRef = useRef({ x: 0, y: 0 });
  const ptrRef = useRef({ x: 0, y: 0 });
  const scrollRef = useRef({ target: 0, current: 0 });
  const cursorRef = useRef(null);
  const emblemRef = useRef(null);

  const isTablet = vw <= 1023;
  const isMobile = vw <= 767;
  const padX = isMobile ? '14px' : isTablet ? '18px' : '28px';

  useEffect(() => {
    const onRsz = () => setVw(window.innerWidth);
    window.addEventListener('resize', onRsz);
    return () => window.removeEventListener('resize', onRsz);
  }, []);

  // 1. Preloader + 120-Frame Loader
  useEffect(() => {
    let alive = true;
    const t0 = performance.now();
    const img0 = new Image(), d0 = new Image();
    img0.crossOrigin = 'anonymous'; d0.crossOrigin = 'anonymous';
    img0.src = 'https://assets.uberdesigner.ai/alpha-project/cave-000.jpg';
    d0.src = 'https://assets.uberdesigner.ai/alpha-project/depth-000.webp';

    const mark = () => { if (alive) readyRef.current = true; };
    Promise.all([
      new Promise((r) => { img0.onload = r; img0.onerror = r; }),
      new Promise((r) => { d0.onload = r; d0.onerror = r; })
    ]).then(() => {
      if (!alive) return;
      if (img0.complete && img0.naturalWidth > 0 && d0.complete && d0.naturalWidth > 0) {
        framesRef.current[0] = { img: img0, depth: d0 };
        const q = Array.from({ length: 119 }, (_, i) => i + 1);
        const batch = (ids) => ids.forEach((id) => {
          const i = new Image(), d = new Image();
          i.crossOrigin = 'anonymous'; d.crossOrigin = 'anonymous';
          i.src = `https://assets.uberdesigner.ai/alpha-project/cave-${String(id).padStart(3, '0')}.jpg`;
          d.src = `https://assets.uberdesigner.ai/alpha-project/depth-${String(id).padStart(3, '0')}.webp`;
          i.onload = () => { d.onload = () => { framesRef.current[id] = { img: i, depth: d }; }; };
        });
        batch(q.splice(0, 8));
        const next = () => { if (q.length && alive) { batch(q.splice(0, 4)); setTimeout(next, 25); } };
        setTimeout(next, 100);
      }
      mark();
    });

    const timer = setTimeout(mark, 2000);
    let raf;
    const tick = () => {
      if (!alive) return;
      const val = Math.floor(Math.min((performance.now() - t0) / 1100, 1) * (readyRef.current ? 1 : 0.99) * 100);
      setCounter(val);
      if (val >= 100) { setDoneLoad(true); runBurn(); }
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; clearTimeout(timer); cancelAnimationFrame(raf); };
  }, []);

  const runBurn = () => {
    const c = burnRef.current;
    if (!c) { setStartupReady(true); return; }
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (!gl) { setStartupReady(true); return; }
    const vs = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
    const fs = `precision mediump float;varying vec2 v;uniform vec2 r;uniform float p,t;
      float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 x){vec2 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),f.x),f.y);}
      void main(){vec2 q=v-.5;q.x*=r.x/r.y;float f=length(q)+(n(v*4.+t*.05)-.5)*.22;float th=mix(-.2,1.3,p);
        float al=smoothstep(th-.05,th+.05,f),rm=1.-smoothstep(.006,.05,abs(f-th)),cv=max(al,rm*.2);
        gl_FragColor=vec4(mix(vec3(.38,.6,.79),vec3(1.),rm*.7)*cv,cv);}`;
    const mk = (tp, s) => { const sh = gl.createShader(tp); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = window.innerWidth * dpr; c.height = window.innerHeight * dpr; gl.viewport(0, 0, c.width, c.height);
    const t0 = performance.now();
    const loop = (now) => {
      const t = Math.min(Math.max(0, now - t0) / 1000, 1);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      gl.uniform2f(gl.getUniformLocation(pr, 'r'), c.width, c.height);
      gl.uniform1f(gl.getUniformLocation(pr, 'p'), e);
      gl.uniform1f(gl.getUniformLocation(pr, 't'), now * 0.001);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (t < 1) {
        requestAnimationFrame(loop);
      } else {
        c.style.display = 'none';
        setStartupReady(true);
      }
    };
    requestAnimationFrame(loop);
  };

  // 2. Volumetric Blue Ice-Cave Backdrop
  useEffect(() => {
    const c = shaderRef.current; if (!c) return;
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl'); if (!gl) return;
    const vs = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
    const fs = `precision mediump float;uniform vec2 r,m;uniform float t;
      float h(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 x){vec2 i=floor(x),f=fract(x),u=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),u.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.)),u.x),u.y);}
      void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv-vec2(.5+m.x*.08,1.05);p.x*=r.x/r.y;
        float d=length(p),ang=atan(p.x,-p.y),ray=pow(sin(ang*7.+t*.35+n(vec2(ang*2.,t*.15))*2.)*.5+.5,2.2);
        float cone=exp(-abs(ang)*2.1)*exp(-d*1.35);
        vec3 col=vec3(.02,.045,.09)+mix(vec3(.18,.48,.85),vec3(.5,.33,.63),uv.x)*cone*(.65+ray*.75);
        col+=vec3(.85,.93,1.)*(exp(-d*3.)*.65+cone*ray*.4);gl_FragColor=vec4(col,1.);}`;
    const mk = (tp, s) => { const sh = gl.createShader(tp); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const rsz = () => { const dpr = Math.min(window.devicePixelRatio || 1, 2); c.width = window.innerWidth * dpr; c.height = window.innerHeight * dpr; gl.viewport(0, 0, c.width, c.height); };
    window.addEventListener('resize', rsz); rsz();
    let raf; const t0 = performance.now();
    const loop = (now) => {
      gl.uniform2f(gl.getUniformLocation(pr, 'r'), c.width, c.height);
      gl.uniform1f(gl.getUniformLocation(pr, 't'), (now - t0) * 0.001);
      gl.uniform2f(gl.getUniformLocation(pr, 'm'), ptrRef.current.x, ptrRef.current.y);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', rsz); };
  }, []);

  // 3. 120-Frame Cave Parallax + Scroll Loop + Continuous/Scroll-Velocity Spinning Emblem
  useEffect(() => {
    const c = caveRef.current;
    const gl = c ? (c.getContext('webgl', { alpha: false }) || c.getContext('experimental-webgl')) : null;
    let pr, tc, td;
    if (gl) {
      const vs = `attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}`;
      const fs = `precision mediump float;uniform sampler2D c,d;uniform vec2 p,s,sc;varying vec2 v;
        void main(){vec2 uv=(v-.5)*sc+.5;float dp=texture2D(d,uv).r;gl_FragColor=texture2D(c,clamp(uv+p*s*(dp-.5)*2.,vec2(.008),vec2(.992)));}`;
      const mk = (tp, s) => { const sh = gl.createShader(tp); gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
      pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(pr); gl.useProgram(pr);
      const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]), gl.STATIC_DRAW);
      const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
      tc = gl.createTexture(); td = gl.createTexture(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    }
    const rsz = () => { if (!c || !gl) return; const dpr = Math.min(window.devicePixelRatio || 1, 2); c.width = window.innerWidth * dpr; c.height = window.innerHeight * dpr; gl.viewport(0, 0, c.width, c.height); };
    window.addEventListener('resize', rsz); rsz();
    let lastIdx = -1, raf;
    let angle = 0, vel = 24, lastTime = performance.now(), lastY = window.scrollY;

    const render = () => {
      scrollRef.current.current += (scrollRef.current.target - scrollRef.current.current) * 0.09;
      ptrRef.current.x += (mouseRef.current.x - ptrRef.current.x) * 0.055;
      ptrRef.current.y += (mouseRef.current.y - ptrRef.current.y) * 0.055;
      setProgress(scrollRef.current.current);

      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      vel += dy * 0.85;
      vel += (24 - vel) * 0.08;
      angle = (angle + vel * dt) % 360;
      if (emblemRef.current) {
        const sc = 0.58 + scrollRef.current.current * 0.52;
        emblemRef.current.style.transform = `translate(-50%, -50%) rotate(${angle.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
      }

      if (gl && pr) {
        const idx = Math.round(scrollRef.current.current * 119);
        let fr = null;
        for (let o = 0; o < FRAMES; o++) {
          if (idx - o >= 0 && framesRef.current[idx - o]) { fr = framesRef.current[idx - o]; break; }
          if (idx + o < FRAMES && framesRef.current[idx + o]) { fr = framesRef.current[idx + o]; break; }
        }
        if (fr) {
          if (idx !== lastIdx) {
            gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tc);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fr.img);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, td);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fr.depth);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            lastIdx = idx; setCaveReady(true);
          }
          gl.useProgram(pr);
          const wA = c.width / c.height, iA = 1920 / 1080;
          gl.uniform2f(gl.getUniformLocation(pr, 'sc'), wA > iA ? 1 : wA / iA, wA > iA ? iA / wA : 1);
          gl.uniform2f(gl.getUniformLocation(pr, 'p'), ptrRef.current.x, ptrRef.current.y);
          gl.uniform2f(gl.getUniformLocation(pr, 's'), DEPTH.x, DEPTH.y);
          gl.uniform1i(gl.getUniformLocation(pr, 'c'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'd'), 1);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }
      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);
    const onScr = () => { const m = Math.max(1, document.documentElement.scrollHeight - window.innerHeight); scrollRef.current.target = Math.max(0, Math.min(window.scrollY / m, 1)); };
    const onMv = (e) => { mouseRef.current.x = (e.clientX / window.innerWidth - 0.5) * 2; mouseRef.current.y = (0.5 - e.clientY / window.innerHeight) * 2; };
    window.addEventListener('scroll', onScr); window.addEventListener('pointermove', onMv);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', rsz); window.removeEventListener('scroll', onScr); window.removeEventListener('pointermove', onMv); };
  }, []);

  // 4. Custom Cursor (Desktop)
  useEffect(() => {
    const cur = cursorRef.current;
    if (!cur || !window.matchMedia?.('(pointer: fine)').matches) return;
    let tx = window.innerWidth / 2, ty = window.innerHeight / 2, cx = tx, cy = ty, raf;
    const onMv = (e) => { tx = e.clientX; ty = e.clientY; cur.style.opacity = '1'; };
    const onLv = () => { cur.style.opacity = '0'; };
    window.addEventListener('mousemove', onMv); document.addEventListener('mouseleave', onLv);
    const tick = () => { cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2; cur.style.transform = `translate3d(${cx}px,${cy}px,0)`; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('mousemove', onMv); document.removeEventListener('mouseleave', onLv); };
  }, []);

  // 5. Continuous 4-Section Loop (About Me -> Projects -> Skills -> Resume -> About Me)
  useEffect(() => {
    const stops = [0, 0.38, 0.72, 0.95];
    let cooldown = 0;

    const onWheel = (e) => {
      const now = performance.now();
      if (now - cooldown < 900) return;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      if (window.scrollY >= max - 4 && e.deltaY > 15) {
        cooldown = now;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (window.scrollY <= 4 && e.deltaY < -15) {
        cooldown = now;
        window.scrollTo({ top: 0.95 * max, behavior: 'smooth' });
      }
    };

    const onKeyDown = (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const p = scrollRef.current.target;
      const idx = p > 0.82 ? 3 : p > 0.58 ? 2 : p > 0.25 ? 1 : 0;
      const next = e.key === 'ArrowRight' ? (idx + 1) % 4 : (idx + 3) % 4;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      window.scrollTo({ top: stops[next] * max, behavior: 'smooth' });
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const scrollTo = (pct) => {
    const m = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo({ top: pct * m, behavior: 'smooth' });
  };

  const activeNav = progress > 0.82 ? 3 : progress > 0.58 ? 2 : progress > 0.25 ? 1 : 0;
  const glass = { boxSizing: 'border-box', background: 'rgba(10,18,34,0.62)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)', border: '1px solid rgba(255,255,255,0.24)', color: '#ffffff' };
  const pdfBtnStyle = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', padding: isMobile ? '7px 12px' : '8px 16px', minHeight: '36px', borderRadius: '99px', border: 'none', background: '#ffffff', color: '#000000', cursor: 'pointer', fontWeight: 700, fontSize: isMobile ? '12px' : '13px', whiteSpace: 'nowrap', flexShrink: 0 };

  return (
    <div style={{ boxSizing: 'border-box', background: '#02060b', color: '#ffffff', minHeight: '100%', overflowX: 'clip', fontFamily: '"Instrument Sans", system-ui, sans-serif' }}>
      <main style={{ position: 'relative', height: '380vh', width: '100%' }}>
        <div style={{ position: 'sticky', top: 0, left: 0, width: '100%', height: '100svh', overflow: 'hidden', background: '#061120' }}>
          <canvas ref={shaderRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 0 }} />
          <canvas ref={caveRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1, opacity: caveReady ? 1 : 0, transition: 'opacity 0.6s ease' }} />
          <div style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(0,0,0,0.16), transparent 25%, transparent 62%, rgba(0,0,0,0.54))' }} />

          {/* Continuous + Scroll-Velocity Rotating Ice Emblem */}
          <svg
            ref={emblemRef}
            viewBox="0 0 200 200"
            fill="none"
            style={{
              position: 'absolute', left: '50%', top: '48%',
              width: 'clamp(140px, 24vw, 310px)', height: 'clamp(140px, 24vw, 310px)',
              transform: 'translate(-50%, -50%)', zIndex: 3, pointerEvents: 'none',
              opacity: startupReady ? 0.82 : 0, transition: 'opacity 0.8s ease',
              filter: 'drop-shadow(0 0 22px rgba(96,154,202,0.55))'
            }}
          >
            <path d="M100 18 L128 34 L128 68 L156 84 L172 114 L156 146 L124 146 L100 162 L76 146 L44 146 L28 114 L44 84 L72 68 L72 34 Z" fill="rgba(186,230,253,0.12)" stroke="rgba(224,242,254,0.85)" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M100 58 L114 96 L142 122 L100 112 L58 122 L86 96 Z" fill="rgba(224,242,254,0.16)" stroke="#e0f2fe" strokeWidth="2" strokeLinejoin="round" />
          </svg>

          {/* Header (hidden until startup finishes 100%) */}
          <header style={{ boxSizing: 'border-box', position: 'absolute', top: 0, left: 0, width: '100%', padding: isMobile ? '12px 14px' : '18px 28px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '10px', zIndex: 15, opacity: startupReady ? 1 : 0, pointerEvents: startupReady ? 'auto' : 'none', transition: 'opacity 0.8s ease' }}>
            <div onClick={() => scrollTo(0)} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', fontSize: isMobile ? '14px' : '18px', fontWeight: 800, letterSpacing: '0.14em' }}>
              <span style={{ width: '9px', height: '9px', background: 'linear-gradient(135deg, #8053A1, #4f6bff)', borderRadius: '50%' }} />
              <span>AHMAD FAIZUDDIN</span>
            </div>
            <nav style={{ order: isTablet ? 3 : 0, width: isTablet ? '100%' : 'auto', display: 'flex', gap: '4px', padding: '4px', border: '1px solid rgba(255,255,255,0.25)', borderRadius: '99px', background: 'rgba(255,255,255,0.12)', overflowX: 'auto' }}>
              {[['1. About Me', 0], ['2. Projects', 0.38], ['3. Skills', 0.72], ['4. Resume', 0.92]].map(([l, p], i) => (
                <button key={l} onClick={() => scrollTo(p)} style={{ fontSize: isMobile ? '12px' : '14px', fontWeight: 600, padding: isMobile ? '7px 10px' : '6px 16px', minHeight: '36px', borderRadius: '99px', border: 'none', background: activeNav === i ? '#ffffff' : 'transparent', color: activeNav === i ? '#000000' : '#ffffff', cursor: 'pointer', whiteSpace: 'nowrap', flex: isTablet ? '1 0 auto' : 'none' }}>{l}</button>
              ))}
            </nav>
            <a href="/AHMAD_FAIZUDDIN_RESUME.pdf" download="AHMAD_FAIZUDDIN_RESUME.pdf" style={pdfBtnStyle}>📥 Download PDF</a>
          </header>

          {/* SLIDE 1: ABOUT ME */}
          <section style={{ position: 'absolute', left: padX, right: padX, bottom: isMobile ? '14px' : '28px', maxHeight: isTablet ? 'calc(100svh - 116px)' : 'none', overflowY: isTablet ? 'auto' : 'visible', zIndex: 10, display: 'grid', gridTemplateColumns: isTablet ? '1fr' : 'minmax(0, 780px) minmax(240px, 330px)', gap: '20px', alignItems: 'end', opacity: startupReady && progress < 0.28 ? 1 - progress / 0.28 : 0, visibility: startupReady && progress < 0.28 ? 'visible' : 'hidden', transition: 'opacity 0.6s ease' }}>
            <div style={{ ...glass, display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'minmax(200px, 245px) 1fr', borderRadius: '20px', overflow: 'hidden' }}>
              <div style={{ padding: isMobile ? '14px 16px' : '28px 20px', background: 'rgba(255,255,255,0.03)', borderRight: isMobile ? 'none' : '1px solid rgba(255,255,255,0.2)', borderBottom: isMobile ? '1px solid rgba(255,255,255,0.2)' : 'none', display: 'flex', flexDirection: isMobile ? 'row' : 'column', alignItems: 'center', textAlign: isMobile ? 'left' : 'center', justifyContent: 'space-between', gap: '12px' }}>
                <div style={{ display: isMobile ? 'flex' : 'block', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: isMobile ? '64px' : '112px', height: isMobile ? '64px' : '112px', borderRadius: '50%', padding: '3px', background: 'linear-gradient(135deg, #8053A1, #4f6bff)', margin: isMobile ? 0 : '0 auto 14px', overflow: 'hidden' }}>
                    <img src="/profile.jpg" onError={(e) => { e.target.style.display = 'none'; }} alt="Ahmad Faizuddin" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                  </div>
                  <h2 style={{ fontSize: isMobile ? '0.95rem' : '1.15rem', fontWeight: 800, textTransform: 'uppercase', margin: 0 }}>AHMAD<br />FAIZUDDIN</h2>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <a href="https://github.com" target="_blank" rel="noreferrer" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', color: '#ffffff' }}>💻</a>
                  <a href="https://linkedin.com/in/ahmad-faizuddin-a75368267" target="_blank" rel="noreferrer" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', color: '#ffffff', fontWeight: 700 }}>in</a>
                  <a href="tel:0132117762" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '1px solid rgba(255,255,255,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', color: '#ffffff' }}>📞</a>
                </div>
              </div>
              <div style={{ padding: isMobile ? '16px' : '28px 32px' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '10px', fontWeight: 700, color: '#d8b4fe', backgroundColor: 'rgba(128,83,161,0.22)', padding: '5px 12px', borderRadius: '99px', marginBottom: '8px' }}>
                  <span>ACTUARIAL SCIENCE (HONS) • ANALYTICS • RISK</span>
                </div>
                <h1 style={{ fontSize: isMobile ? 'clamp(28px, 8vw, 40px)' : 'clamp(36px, 3.6vw, 52px)', fontWeight: 900, margin: '0 0 4px', lineHeight: 1.05 }}>Hi, I'm Din</h1>
                <p style={{ fontSize: '14px', color: '#cbd5e1', margin: '0 0 10px' }}>Here's who I am &amp; what I do</p>
                <p style={{ fontSize: '13.5px', color: '#e2e8f0', lineHeight: 1.55, margin: '0 0 12px' }}>
                  I am an Actuarial Science graduate from UiTM with strong analytical skills, specializing in data restructuring, risk mitigation and statistical forecasting. Ready to tackle complex enterprise datasets.
                </p>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {['Excel VBA', 'Power BI', 'RStudio', 'Python'].map((t) => (
                    <span key={t} style={{ fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '99px', border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.08)' }}>{t}</span>
                  ))}
                </div>
              </div>
            </div>
            {!isTablet && (
              <div>
                <p style={{ fontSize: '17px', lineHeight: 1.35, margin: 0 }}>Scroll down to explore my statistical publication dashboards, predictive mortality models, and continuous risk monitoring workflows.</p>
                <button onClick={() => scrollTo(0.38)} style={{ marginTop: '20px', padding: '14px 26px', borderRadius: '99px', background: '#ffffff', color: '#000000', fontSize: '16px', fontWeight: 800, border: 'none', cursor: 'pointer' }}>Explore Alpha ➔</button>
              </div>
            )}
          </section>

          {/* SLIDE 2: 4 PROJECT CARDS */}
          <section style={{ position: 'absolute', left: padX, right: padX, bottom: isMobile ? '14px' : '28px', zIndex: 10, display: 'grid', gridTemplateColumns: isTablet ? '1fr' : 'minmax(0, 780px) minmax(240px, 330px)', gap: '14px', alignItems: 'end', opacity: startupReady && progress >= 0.30 && progress <= 0.66 ? 1 : 0, visibility: startupReady && progress >= 0.30 && progress <= 0.66 ? 'visible' : 'hidden', transition: 'opacity 0.35s ease', pointerEvents: 'none' }}>
            <div>
              <span style={{ fontFamily: 'monospace', fontSize: '11px', letterSpacing: '0.14em', color: '#a5b4fc' }}>SECTION 02 · PORTFOLIO SHOWCASE</span>
              <h2 style={{ fontSize: 'clamp(32px, 4.6vw, 68px)', fontWeight: 800, margin: '4px 0 0', lineHeight: 1 }}>Complex systems.</h2>
              <h2 style={{ fontFamily: '"Instrument Serif", Georgia, serif', fontSize: 'clamp(38px, 5.4vw, 80px)', fontStyle: 'italic', margin: 0, lineHeight: 1 }}>Clear direction.</h2>
            </div>
            <p style={{ fontSize: 'clamp(14px, 1.2vw, 17px)', lineHeight: 1.35, margin: 0 }}>From raw mobile phone datasets at DOSM to quarterly risk self-assessments at Sun Life, I bring clarity to fragmented data.</p>
          </section>

          <div style={{ position: 'absolute', top: isTablet ? '108px' : '84px', left: padX, right: padX, zIndex: 9, display: 'flex', flexDirection: isMobile ? 'column' : 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: '14px', opacity: startupReady && progress >= 0.32 && progress <= 0.65 ? 1 : 0, visibility: startupReady && progress >= 0.32 && progress <= 0.65 ? 'visible' : 'hidden', transition: 'opacity 0.35s ease', pointerEvents: 'none' }}>
            {[PROJECTS.slice(0, 2), PROJECTS.slice(2, 4)].map((col, ci) => (
              <div key={ci} style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? '10px' : '14px', width: isMobile ? '100%' : 'min(330px, 28vw)' }}>
                {col.map((proj) => (
                  <article key={proj.title} style={{ ...glass, borderRadius: '22px', padding: isMobile ? '12px 14px' : '18px 20px', pointerEvents: 'auto' }}>
                    <h3 style={{ fontSize: isMobile ? '16px' : 'clamp(16px, 1.35vw, 22px)', fontWeight: 800, margin: '0 0 6px' }}>{proj.title}</h3>
                    <p style={{ fontSize: isMobile ? '13px' : 'clamp(12px, 0.95vw, 15px)', color: '#cbd5e1', margin: 0, lineHeight: 1.35 }}>{proj.desc}</p>
                  </article>
                ))}
              </div>
            ))}
          </div>

          {/* SLIDE 3: SKILLS */}
          <section style={{ position: 'absolute', left: padX, right: padX, bottom: isMobile ? '14px' : '28px', zIndex: 10, display: 'grid', gridTemplateColumns: isTablet ? '1fr' : 'minmax(0, 780px) minmax(240px, 330px)', gap: '14px', alignItems: 'end', opacity: startupReady && progress >= 0.66 && progress <= 0.85 ? 1 : 0, visibility: startupReady && progress >= 0.66 && progress <= 0.85 ? 'visible' : 'hidden', transition: 'opacity 0.35s ease' }}>
            <div>
              <span style={{ fontFamily: 'monospace', fontSize: '11px', letterSpacing: '0.14em', color: '#a5b4fc' }}>SECTION 03 · SKILLS MATRIX</span>
              <h2 style={{ fontSize: 'clamp(34px, 5vw, 72px)', fontWeight: 800, margin: '4px 0 0', lineHeight: 1 }}>Built around</h2>
              <h2 style={{ fontFamily: '"Instrument Serif", Georgia, serif', fontSize: 'clamp(40px, 5.8vw, 84px)', fontStyle: 'italic', margin: '0 0 12px', lineHeight: 1 }}>what matters.</h2>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)', gap: '10px' }}>
                {[['Microsoft Excel & VBA', 'Subnational data restructuring and quality validation checks.'], ['Power BI', 'Interactive population mobility dashboards and aggregated MPD stats.'], ['R & RStudio', 'Statistical modelling and mortality forecasting on 30-year datasets.']].map(([t, d]) => (
                  <div key={t} style={{ ...glass, borderRadius: '14px', padding: isMobile ? '10px 12px' : '14px' }}>
                    <strong style={{ fontSize: '13px' }}>{t}</strong>
                    <p style={{ fontSize: '12px', color: '#cbd5e1', margin: '4px 0 0' }}>{d}</p>
                  </div>
                ))}
              </div>
            </div>
            <p style={{ fontSize: 'clamp(14px, 1.2vw, 17px)', lineHeight: 1.35, margin: 0 }}>An automated toolkit designed to model probability, trace operational gaps, and secure corporate compliance.</p>
          </section>

          {/* SLIDE 4: RESUME */}
          <section style={{ position: 'absolute', left: padX, right: padX, bottom: isMobile ? '14px' : '28px', maxHeight: isTablet ? 'calc(100svh - 116px)' : 'none', overflowY: isTablet ? 'auto' : 'visible', zIndex: 10, opacity: startupReady && progress > 0.85 ? 1 : 0, visibility: startupReady && progress > 0.85 ? 'visible' : 'hidden', transition: 'opacity 0.35s ease' }}>
            <span style={{ fontFamily: 'monospace', fontSize: '11px', letterSpacing: '0.14em', color: '#a5b4fc' }}>SECTION 04 · COMPLETE CURRICULUM VITAE</span>
            <h2 style={{ fontSize: isMobile ? '24px' : '36px', fontWeight: 800, margin: '4px 0 12px' }}>Curriculum Vitae</h2>
            <div style={{ display: 'grid', gridTemplateColumns: isTablet ? '1fr' : '1.35fr 1fr', gap: '14px' }}>
              <div style={{ ...glass, borderRadius: '14px', padding: isMobile ? '14px' : '18px' }}>
                <h4 style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#d8b4fe', borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '6px', margin: '0 0 10px' }}>💼 Professional Experience</h4>
                <div style={{ marginBottom: '10px' }}>
                  <strong style={{ fontSize: '13px' }}>Data Analyst (MyStep E9) — DOSM (Apr 2026 – Present)</strong>
                  <p style={{ fontSize: '12px', color: '#cbd5e1', margin: '3px 0 0' }}>Power BI mobility dashboards, subnational data restructuring, and VBA publication automation for 222 Parliament &amp; 600 DUN areas.</p>
                </div>
                <div>
                  <strong style={{ fontSize: '13px' }}>Operational Risk Management — Sun Life Malaysia (Oct 2025 – Feb 2026)</strong>
                  <p style={{ fontSize: '12px', color: '#cbd5e1', margin: '3px 0 0' }}>Loss Event Report tracking, quarterly RCSA refresh exercises, and BNM KRI regulatory compliance reporting.</p>
                </div>
              </div>
              <div style={{ ...glass, borderRadius: '14px', padding: isMobile ? '14px' : '18px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
                <div>
                  <h4 style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#d8b4fe', borderBottom: '1px solid rgba(255,255,255,0.2)', paddingBottom: '6px', margin: '0 0 8px' }}>🎓 Education &amp; Contact</h4>
                  <strong style={{ fontSize: '13px' }}>B.Sc (Hons) Actuarial Science — UiTM Shah Alam (Oct 2021 – Mac 2025)</strong>
                  <p style={{ fontSize: '12px', color: '#cbd5e1', margin: '6px 0 0' }}>Email: A.faizuddin59@gmail.com | Phone: 0132117762 | Puchong, Selangor</p>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <a href="/AHMAD_FAIZUDDIN_RESUME.pdf" download="AHMAD_FAIZUDDIN_RESUME.pdf" style={{ ...pdfBtnStyle, minHeight: '40px', borderRadius: '8px' }}>📥 Download PDF</a>
                  <button onClick={() => navigator.clipboard?.writeText('Ahmad Faizuddin\nEmail: A.faizuddin59@gmail.com\nPhone: 0132117762')} style={{ fontSize: '12px', fontWeight: 700, padding: '8px 14px', minHeight: '40px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.08)', color: '#ffffff', cursor: 'pointer' }}>📋 Copy Contact Card</button>
                </div>
              </div>
            </div>
          </section>

          {/* PRELOADER (stays opaque frost-blue until 100%, then melts away before revealing portfolio) */}
          <div style={{ position: 'absolute', inset: 0, zIndex: 25, background: doneLoad ? 'transparent' : '#609aca', opacity: startupReady ? 0 : 1, transition: 'opacity 0.35s ease', pointerEvents: startupReady ? 'none' : 'auto' }}>
            <canvas ref={burnRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', zIndex: 1 }} />
            <div style={{ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: isMobile ? '24px' : '48px', opacity: doneLoad ? 0 : 1, transition: 'opacity 0.3s ease' }}>
              <div style={{ fontFamily: '"Instrument Serif", Georgia, serif', fontSize: isMobile ? '64px' : '92px', fontStyle: 'italic', marginBottom: '28px', lineHeight: 0.8 }}>{counter}%</div>
              <div style={{ position: 'absolute', bottom: 0, left: 0, width: '100%', height: '4px', background: 'rgba(31,72,91,0.22)' }}>
                <div style={{ height: '100%', width: '100%', background: '#ffffff', transform: `scaleX(${counter / 100})`, transformOrigin: 'left center' }} />
              </div>
            </div>
          </div>
        </div>
      </main>

      <div ref={cursorRef} style={{ position: 'fixed', left: 0, top: 0, width: '1px', height: '1px', zIndex: 150, pointerEvents: 'none', transition: 'opacity 0.2s ease', opacity: 0 }}>
        <div style={{ position: 'absolute', width: '36px', height: '36px', border: '1px solid #ffffff', background: 'rgba(255,255,255,0.35)', borderRadius: '50%', transform: 'translate(-50%, -50%)' }} />
        <div style={{ position: 'absolute', width: '10px', height: '10px', borderRadius: '50%', background: '#ffffff', transform: 'translate(-50%, -50%)' }} />
      </div>
    </div>
  );
}
