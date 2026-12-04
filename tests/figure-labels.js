// tests/site-check.py runs this in the page: draws every figure question (12 versions each) and lists label problems
// run in the page: returns problems found in every figure question
(() => {
  const segD = (p, [a, b]) => { const d = [b[0] - a[0], b[1] - a[1]], L = d[0] * d[0] + d[1] * d[1], u = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / L)) : 0; return Math.hypot(p[0] - a[0] - d[0] * u, p[1] - a[1] - d[1] * u); };
  const same = (s, o) => o && ((Math.hypot(s[0][0] - o[0][0], s[0][1] - o[0][1]) < 1 && Math.hypot(s[1][0] - o[1][0], s[1][1] - o[1][1]) < 1) || (Math.hypot(s[0][0] - o[1][0], s[0][1] - o[1][1]) < 1 && Math.hypot(s[1][0] - o[0][0], s[1][1] - o[0][1]) < 1));
  const hits = (b, [a, c], pad) => { for (let k = 0; k <= 40; k++) { const x = a[0] + (c[0] - a[0]) * k / 40, y = a[1] + (c[1] - a[1]) * k / 40; if (Math.abs(x - b.x) < b.w / 2 - pad && Math.abs(y - b.y) < b.h / 2 - pad) return true; } return false; };
  const touches = (b, s) => (b.at && (Math.hypot(s[0][0] - b.at[0], s[0][1] - b.at[1]) < 1 || Math.hypot(s[1][0] - b.at[0], s[1][1] - b.at[1]) < 1));
  const out = []; let figs = 0;
  for (const id of Object.keys(TEMPLATES)) for (let sd = 1; sd <= 12; sd++) {
    let q; try { q = TEMPLATES[id](mulberry32(sd * 7919)); } catch (e) { continue; } if (!q || !q.draw) continue;
    window.__figAudit = []; const sz = q.size || [400, 260]; const cv = makeCanvas(sz[0], sz[1]); try { q.draw(cv); } catch (e) { window.__figAudit = null; continue; }
    const A = window.__figAudit; window.__figAudit = null;
    for (const F of A) { figs++;
      const why = [];
      for (const b of F.placed) {
        if (b.kind === 'side') {
          if (F.segs.some((s) => !(b.onSeg && same(s, b.own)) && hits(b, s, 3))) why.push(`length "${b.t}" sits on a line`);
          else if (b.onSeg) {}
          else { const mine = segD([b.x, b.y], b.own); const o = F.segs.find((s) => !same(s, b.own) && segD([b.x, b.y], s) + 2 < mine); if (o) why.push(`length "${b.t}" is closer to another side than its own`); }
        } else if (b.kind === 'vertex') { if (F.segs.some((s) => !touches(b, s) && hits(b, s, 3))) why.push(`letter ${b.t} sits on a line`); }
        else if (b.kind === 'angle' && !b.leader) { if (F.segs.some((s) => hits(b, s, 4))) why.push(`angle "${b.t}" sits on a line`); }
      }
      for (let i = 0; i < F.placed.length; i++) for (let j = i + 1; j < F.placed.length; j++) { const a = F.placed[i], c = F.placed[j]; if (Math.abs(a.x - c.x) < (a.w + c.w) / 2 - 2 && Math.abs(a.y - c.y) < (a.h + c.h) / 2 - 2) why.push(`"${a.t}" overlaps "${c.t}"`); }
      if (why.length) out.push(`${id} (seed ${sd * 7919}): ${[...new Set(why)].join('; ')}`);
    }
  }
  return { figs, out };
})()
