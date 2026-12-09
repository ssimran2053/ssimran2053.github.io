// Decorative enhancements only. Every piece of content is plain HTML and works without this file.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* ---------- 1. Live network mesh behind the hero (nodes, links, packets) ---------- */
  const canvas = document.getElementById("net");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let W, H, dpr, nodes = [], packets = [], mouse = { x: -9999, y: -9999 };
    const LINK = 150;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(110, (W * H) / 11000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35,
        r: Math.random() * 1.6 + 1
      }));
      packets = [];
    }

    function links() {
      const out = [];
      for (let i = 0; i < nodes.length; i++)
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) out.push([a, b, d]);
        }
      return out;
    }

    function spawn(ls) {
      if (!ls.length) return;
      const [a, b] = ls[(Math.random() * ls.length) | 0];
      packets.push({ a, b, t: 0, speed: 0.012 + Math.random() * 0.012, lost: Math.random() < 0.12 });
    }

    let last = 0;
    function frame(ts) {
      ctx.clearRect(0, 0, W, H);
      for (const n of nodes) {
        if (!reduce) {
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > W) n.vx *= -1;
          if (n.y < 0 || n.y > H) n.vy *= -1;
          const dx = n.x - mouse.x, dy = n.y - mouse.y, dm = Math.hypot(dx, dy);
          if (dm < 120 && dm > 0) { n.x += (dx / dm) * 0.9; n.y += (dy / dm) * 0.9; }
        }
      }
      const ls = links();
      for (const [a, b, d] of ls) {
        const near = Math.hypot((a.x + b.x) / 2 - mouse.x, (a.y + b.y) / 2 - mouse.y) < 160;
        const lightMode = document.documentElement.dataset.theme === "light";
        ctx.strokeStyle = lightMode
          ? (near ? `rgba(11,122,82,${0.6 * (1 - d / LINK)})` : `rgba(11,92,173,${0.22 * (1 - d / LINK)})`)
          : (near ? `rgba(61,220,151,${0.55 * (1 - d / LINK)})` : `rgba(108,182,255,${0.28 * (1 - d / LINK)})`);
        ctx.lineWidth = near ? 1.1 : 0.8;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const n of nodes) {
        ctx.fillStyle = document.documentElement.dataset.theme === "light" ? "rgba(40,80,130,0.5)" : "rgba(170,205,240,0.75)";
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce) {
        if (ts - last > 160) { spawn(ls); last = ts; }
        packets = packets.filter(p => {
          p.t += p.speed;
          if (p.lost && p.t > 0.55) p.fade = (p.fade || 1) - 0.06;
          if (p.t >= 1 || p.fade <= 0) return false;
          const x = p.a.x + (p.b.x - p.a.x) * p.t, y = p.a.y + (p.b.y - p.a.y) * p.t;
          const alpha = p.fade ?? 1;
          ctx.fillStyle = p.lost && p.t > 0.55 ? `rgba(255,107,107,${alpha})` : `rgba(255,181,71,${alpha})`;
          ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
          ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
          return true;
        });
        requestAnimationFrame(frame);
      }
    }

    window.addEventListener("resize", resize);
    canvas.parentElement.addEventListener("mousemove", e => {
      const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    canvas.parentElement.addEventListener("mouseleave", () => { mouse.x = mouse.y = -9999; });
    resize(); requestAnimationFrame(frame);
  }

  /* ---------- 2. Typewriter line ---------- */
  const tw = document.querySelector("[data-type]");
  if (tw && !reduce) {
    const phrases = JSON.parse(tw.dataset.type);
    let p = 0, i = phrases[0].length, deleting = true;
    const tick = () => {
      const word = phrases[p];
      tw.textContent = word.slice(0, i);
      if (deleting) { i--; if (i < 0) { deleting = false; p = (p + 1) % phrases.length; i = 0; } }
      else { i++; if (i > phrases[p].length) { deleting = true; setTimeout(tick, 1800); return; } }
      setTimeout(tick, deleting ? 28 : 55);
    };
    setTimeout(tick, 2200);
  }

  /* ---------- 3. Reveal on scroll ---------- */
  const els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    els.forEach(el => io.observe(el));
  } else els.forEach(el => el.classList.add("in"));

  /* ---------- 4. "Transfer progress" bar = scroll position ---------- */
  const bar = document.getElementById("tx-fill"), label = document.getElementById("tx-label");
  if (bar) {
    const upd = () => {
      const h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      const pct = max > 0 ? Math.round((h.scrollTop / max) * 100) : 100;
      bar.style.width = pct + "%";
      if (label) label.textContent = pct >= 99 ? "ACK · transfer complete" : `TX ${String(pct).padStart(2, "0")}% · seq ${Math.round(pct * 0.48)}/48`;
    };
    window.addEventListener("scroll", upd, { passive: true }); upd();
  }

  /* ---------- 5. Spotlight that follows the cursor on cards ---------- */
  document.querySelectorAll(".spot").forEach(card => {
    card.addEventListener("mousemove", e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - r.left}px`);
      card.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });
})();

/* ---------- 6. Highlight the nav link for the section in view ---------- */
(() => {
  const links = [...document.querySelectorAll('nav .links a[href^="#"]')];
  const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const secs = [...map.keys()].map(id => document.getElementById(id)).filter(Boolean);
  if (!secs.length || !("IntersectionObserver" in window)) return;
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) { links.forEach(l => l.classList.remove("active")); map.get(e.target.id)?.classList.add("active"); }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  secs.forEach(s => spy.observe(s));
})();

/* ---------- 7. Copy buttons on command blocks ---------- */
(() => {
  document.querySelectorAll("pre.cmd").forEach(pre => {
    const wrap = document.createElement("div"); wrap.className = "cmdwrap";
    pre.parentNode.insertBefore(wrap, pre); wrap.appendChild(pre);
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "copy"; btn.textContent = "Copy";
    btn.addEventListener("click", async () => {
      const text = pre.innerText.split("\n").filter(l => !l.trim().startsWith("#")).map(l => l.replace(/\s+#.*$/, "")).join("\n").trim();
      try { await navigator.clipboard.writeText(text); btn.textContent = "Copied"; }
      catch (e) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); btn.textContent = "Selected: press Ctrl+C"; }
      setTimeout(() => { btn.textContent = "Copy"; }, 1800);
    });
    wrap.appendChild(btn);
  });
})();

/* ---------- 8. Conway's Game of Life tiles (CSC 133 project), same input file and rules as the Java version ---------- */
const golStep = (grid) => {
  const n = grid.length, m = grid[0].length;
  return grid.map((row, r) => row.map((alive, c) => {
    let live = 0;
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++)
        if (dr || dc) live += grid[(r + dr + n) % n][(c + dc + m) % m];   // edges wrap around
    return (alive && (live === 2 || live === 3)) || (!alive && live === 3) ? 1 : 0;
  }));
};
if (typeof module !== "undefined") module.exports = { golStep };
(() => {
  if (typeof document === "undefined") return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("canvas.gol").forEach(cv => {
    const start = cv.dataset.gol.split("/").map(r => [...r].map(Number));
    const rows = start.length, cols = start[0].length;
    const colors = start.flat().map(() => `hsl(${(Math.random() * 360) | 0} ${55 + Math.random() * 35}% ${45 + Math.random() * 25}%)`);
    const label = cv.parentElement.querySelector(".gol-gen");
    const ctx = cv.getContext("2d");
    let grid = start, gen = 0, hold = 0, timer = null;

    function draw() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H);
      const pad = Math.max(1.5, W / 220), off = W / 40;
      const tw = (W - 2 * off - (cols - 1) * pad) / cols, th = (H - 2 * off - (rows - 1) * pad) / rows;
      let alive = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r][c]) {
        alive++;
        ctx.fillStyle = colors[r * cols + c];
        ctx.fillRect(off + c * (tw + pad), off + r * (th + pad), tw, th);
      }
      if (label) label.textContent = `gen ${gen} · ${alive} alive`;
    }
    function tick() {
      const next = golStep(grid);
      if (JSON.stringify(next) === JSON.stringify(grid)) {       // settled: hold, then replay
        if (++hold > 10) { grid = start; gen = 0; hold = 0; }
      } else { grid = next; gen++; }
      draw();
    }
    draw();
    if (reduce) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !timer) timer = setInterval(tick, 300);   // 300 ms per generation, like FRAME_DELAY_MS
      else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    });
    io.observe(cv);
    window.addEventListener("resize", draw);
  });
})();

/* ---------- 9. Respect reduced motion for autoplaying videos ---------- */
(() => {
  if (typeof document === "undefined") return;
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.querySelectorAll("video[autoplay]").forEach(v => { v.removeAttribute("autoplay"); v.pause(); v.controls = true; });
})();

/* ---------- 10. Light / dark toggle (dark is the default; choice is remembered on this browser) ---------- */
(() => {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const sync = () => {
    const light = root.dataset.theme === "light";
    document.querySelectorAll(".theme-toggle").forEach(b => {
      b.textContent = light ? "dark mode" : "light mode";
      b.setAttribute("aria-pressed", String(light));
      b.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
    });
    if (meta) meta.setAttribute("content", light ? "#f6f8fa" : "#0a0e13");
  };
  document.querySelectorAll(".theme-toggle").forEach(b => b.addEventListener("click", () => {
    if (root.dataset.theme === "light") delete root.dataset.theme; else root.dataset.theme = "light";
    try { localStorage.setItem("theme", root.dataset.theme === "light" ? "light" : "dark"); } catch (e) {}
    sync();
  }));
  sync();
})();

/* ---------- 11. Whole project card is clickable (the title link stays the real, crawlable link) ---------- */
(() => {
  if (typeof document === "undefined") return;
  document.querySelectorAll("article.pcard").forEach(card => {
    const main = card.querySelector("h3 a[href]");
    if (!main) return;
    card.classList.add("clickable");
    card.addEventListener("click", e => {
      if (e.target.closest("a, button, input, video, [data-ttt]")) return;   // other links and controls keep working
      if (window.getSelection && String(window.getSelection()).length) return; // let people select text
      if (e.metaKey || e.ctrlKey || e.button === 1) window.open(main.href, "_blank", "noopener");
      else main.click();
    });
    card.addEventListener("auxclick", e => {
      if (e.button === 1 && !e.target.closest("a, button")) window.open(main.href, "_blank", "noopener");
    });
  });
})();

/* ---------- 12. Copy email button ---------- */
(() => {
  if (typeof document === "undefined") return;
  document.querySelectorAll(".copy-email").forEach(btn => {
    const label = btn.textContent;
    btn.addEventListener("click", async () => {
      const email = btn.dataset.email;
      let ok = false;
      try { await navigator.clipboard.writeText(email); ok = true; } catch (e) {
        const t = document.createElement("textarea"); t.value = email; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
        document.body.appendChild(t); t.select(); try { ok = document.execCommand("copy"); } catch (e2) {} t.remove();
      }
      btn.textContent = ok ? "Copied!" : email;
      setTimeout(() => { btn.textContent = label; }, 2000);
    });
  });
})();

/* ---------- 13. Soft glow that follows the mouse across the page ---------- */
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  const glow = document.createElement("div");
  glow.className = "cursor-glow";
  glow.setAttribute("aria-hidden", "true");
  document.body.appendChild(glow);
  let x = 0, y = 0, queued = false;
  window.addEventListener("mousemove", e => {
    x = e.clientX; y = e.clientY;
    glow.classList.add("on");
    if (!queued) {
      queued = true;
      requestAnimationFrame(() => {
        glow.style.transform = `translate(${x}px, ${y}px)`;
        queued = false;
      });
    }
  }, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => glow.classList.remove("on"));
})();
