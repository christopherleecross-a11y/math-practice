/* Sylogist helper, shared by practice.html and crossword.html.
 *  - SYLOGIST.copy(rows): copies [{ name, score }] for the "Fill Sylogist" bookmark
 *  - SYLOGIST.installCard(): the card with the bookmark to drag to the bookmarks bar, and how to use it
 *  - SYLOGIST.orderPanel(rows, title): the scores listed in gradebook order, for computers where the bookmark is blocked
 * The bookmark runs on the Sylogist gradebook page: the teacher clicks the score box of the first student in the
 * assignment's column, then clicks the bookmark. It matches each row's student name to the copied names, types the
 * scores into that column, and lists anything it couldn't match. It never saves; the teacher looks it over and saves.
 */
(function () {
  const TAG = 'ATOKA-SYLOGIST-1|';

  // ---- the bookmark itself (runs on the Sylogist page, so it uses nothing from this file) ----
  function fill() {
    const TAG = 'ATOKA-SYLOGIST-1|';
    const say = (m) => alert('Fill Sylogist\n\n' + m);
    // the box the teacher clicked, even inside a frame
    let doc = document, box = document.activeElement;
    try { while (box && /^i?frame$/i.test(box.tagName) && box.contentDocument) { doc = box.contentDocument; box = doc.activeElement; } } catch (e) {}
    const isBox = (x) => x && x.tagName === 'INPUT' && /^(text|number|tel|)$/i.test(x.type || '') && !x.disabled && !x.readOnly;
    if (!isBox(box)) return say('First click the score box for any student in the assignment’s column, then click this bookmark again.');
    const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z, ]/g, '').replace(/\s+/g, ' ').trim();
    const parts = (n) => { // LAST, FIRST is clear; "First Middle Last Last2" could split anywhere, so keep every split
      n = norm(n);
      if (n.includes(',')) { const [l, f] = n.split(','); const p = { last: l.replace(/ /g, ''), first: f.trim() }; p.alts = [p]; return p; }
      const w = n.split(' ').filter(Boolean), alts = [];
      for (let k = w.length - 1; k >= 1; k--) alts.push({ last: w.slice(k).join(''), first: w.slice(0, k).join(' ') });
      const p = alts[0] || { last: w.join(''), first: '' }; p.alts = alts.length ? alts : [p]; return p;
    };
    const same1 = (a, b) => { // last names equal; first names agree on their first word (SARAH vs SARAH ANN)
      if (!a.last || a.last !== b.last) return false;
      const fa = a.first.split(' ')[0] || '', fb = b.first.split(' ')[0] || '';
      return !!fa && !!fb && (fa === fb || fa.startsWith(fb) || fb.startsWith(fa));
    };
    const same = (a, b) => a.alts.some((x) => b.alts.some((y) => same1(x, y)));
    const go = (text) => {
      text = String(text || '').trim();
      if (!text.startsWith(TAG)) return say('The copied scores weren’t found. On the Results dashboard (or the crossword Results), click 📋 Copy for Sylogist first, then come back and click this bookmark.');
      let data; try { data = JSON.parse(text.slice(TAG.length)); } catch (e) { return say('The copied scores couldn’t be read. Copy them again.'); }
      const list = data.rows.map((r) => { // a student's nicknames count as more ways to match
        const p = parts(r.name); (r.also || []).forEach((n) => { p.alts = p.alts.concat(parts(n).alts); });
        return Object.assign({ p, used: false }, r);
      });
      const near = (a, b) => { // one letter off (ANDREW / ANDREZ), for names of 4+ letters
        if (a === b) return true; if (a.length < 4 || b.length < 4 || Math.abs(a.length - b.length) > 1) return false;
        let i = 0, j = 0, d = 0;
        while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false; if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
        return d + (a.length - i) + (b.length - j) <= 1;
      };
      const close = (a, b) => a.alts.some((x) => b.alts.some((y) => x.last && x.last === y.last && near(x.first.split(' ')[0] || '', y.first.split(' ')[0] || '')));
      // the column: the clicked box's position among the score boxes in its row
      const boxesIn = (tr) => [...tr.querySelectorAll('input')].filter(isBox);
      const row0 = box.closest('tr'); if (!row0) return say('That box isn’t in the gradebook table. Click a student’s score box.');
      const col = boxesIn(row0).indexOf(box);
      const nameOf = (tr) => { // a cell that reads LAST, FIRST
        for (const c of tr.querySelectorAll('a, td, th, span')) {
          const t = (c.textContent || '').trim();
          if (t.length < 60 && /^[A-Za-z][A-Za-z'’ .\-]*,\s*[A-Za-z]/.test(t) && !c.querySelector('input')) return t;
        }
        return '';
      };
      const table = row0.closest('table');
      let rows = [...table.querySelectorAll('tr')].filter((tr) => boxesIn(tr).length > col);
      let names = rows.map(nameOf);
      if (!names.some(Boolean)) { // names in a separate table beside the scores: pair them up in order
        const all = [...doc.querySelectorAll('tr')].filter((tr) => !table.contains(tr)).map(nameOf).filter(Boolean);
        if (all.length === rows.length) names = all;
        else return say('The student names couldn’t be found next to these score boxes, so nothing was filled in.');
      }
      const filled = [], noScore = [], guessed = [];
      rows.forEach((tr, i) => {
        const nm = names[i]; if (!nm) return;
        const p = parts(nm);
        let hit = list.find((r) => !r.used && same(p, r.p));
        if (!hit) { // a shortened name like "Betty S": same first name, and the last name starts with what was typed (only if just one fits)
          const fa = (p.first.split(' ')[0] || '');
          const c = list.filter((r) => !r.used && r.p.last && p.last.startsWith(r.p.last) && (r.p.first.split(' ')[0] || '') === fa);
          if (c.length === 1 && !rows.some((t2, j) => j !== i && names[j] && parts(names[j]).last.startsWith(c[0].p.last) && (parts(names[j]).first.split(' ')[0] || '') === fa)) hit = c[0];
        }
        if (!hit) { // a one-letter difference in the first name, only when exactly one student fits both ways
          const c = list.filter((r) => !r.used && close(p, r.p));
          if (c.length === 1 && !rows.some((t2, j) => j !== i && names[j] && close(parts(names[j]), c[0].p))) { hit = c[0]; hit.guess = true; }
        }
        if (!hit || hit.score === '' || hit.score == null) { noScore.push(nm); return; }
        hit.used = true;
        const input = boxesIn(tr)[col], v = String(hit.score);
        input.focus();
        const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value');
        if (setter && setter.set) setter.set.call(input, v); else input.value = v;
        ['input', 'keyup', 'change'].forEach((t) => input.dispatchEvent(new Event(t, { bubbles: true })));
        input.blur();
        input.style.outline = hit.guess ? '3px solid #e67e22' : '3px solid #2e7d32';
        filled.push(nm); if (hit.guess) guessed.push(`${nm}  ←  ${hit.name}`);
      });
      const extra = list.filter((r) => !r.used && r.score !== '' && r.score != null).map((r) => r.name);
      say(`${data.title ? data.title + '\n' : ''}Filled in ${filled.length} score${filled.length === 1 ? '' : 's'} (outlined in green). Nothing is saved yet: look them over, then save in Sylogist.` +
        (guessed.length ? `\n\nCHECK THESE (outlined in orange): the spelling is one letter different, so make sure it’s the same student:\n${guessed.join('\n')}\n(Adding the other spelling as a nickname on the Classes & roster page makes it match for sure.)` : '') +
        (noScore.length ? `\n\nLeft blank (no score copied for them):\n${noScore.join('\n')}` : '') +
        (extra.length ? `\n\nCopied, but not found on this page (a different period, or a different name in Sylogist):\n${extra.join('\n')}` : ''));
    };
    (navigator.clipboard && navigator.clipboard.readText ? navigator.clipboard.readText() : Promise.reject())
      .then(go, () => go(prompt('Fill Sylogist: press Ctrl+V (⌘V on a Mac) to paste the copied scores here, then OK.') || ''));
  }

  const SRC = 'https://christopherleecross-a11y.github.io/math-practice/sylogist.js';
  // the bookmark loads the newest version of this file (so fixes need no new bookmark); if the page blocks that, it runs the copy inside it
  const href = 'javascript:' + encodeURIComponent(`(function(){var run=${fill.toString()};window.__syloRun=1;var s=document.createElement('script');var done=0;s.src='${SRC}?v='+Date.now();s.onload=function(){done=1;if(window.SYLOGIST&&window.SYLOGIST.fill){window.SYLOGIST.fill();}else{run();}};s.onerror=function(){if(!done){done=1;run();}};setTimeout(function(){if(!done){done=1;run();}},4000);(document.head||document.body).appendChild(s);})()`);

  // rows: [{ name, score }] with score a number (percent) or '' for none
  async function copy(rows, title) {
    const text = TAG + JSON.stringify({ title: title || '', rows: rows.map((r) => ({ name: r.name, also: r.also || [], score: r.score === '' || r.score == null ? '' : Math.round(r.score * 100) / 100 })) });
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; }
  }

  // the card with the bookmark: drag it to the bookmarks bar once
  function installCard(mk) {
    const box = document.createElement('div');
    box.className = mk || '';
    box.innerHTML = `<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">How to put these scores in Sylogist</summary>
      <ol style="margin:8px 0 0;padding-left:20px;line-height:1.5">
        <li>One time: drag this button to your Chrome bookmarks bar → <a class="sylo-bm" style="display:inline-block;padding:4px 12px;border-radius:8px;background:#692b31;color:#fff;text-decoration:none;font-weight:700;cursor:grab" title="Drag me to the bookmarks bar" onclick="alert('Drag this button to your bookmarks bar. Then use it on the Sylogist gradebook page.');return false">Fill Sylogist</a>
          <span style="opacity:.75">(If the bookmarks bar is hidden: View → Always Show Bookmarks Bar.)</span></li>
        <li>Pick the assignment (and period) here and click <strong>📋 Copy for Sylogist</strong>.</li>
        <li>Switch to your Sylogist tab and open that period’s gradebook. Click the white score box in the assignment’s column for any student (for example, the box where you’d type Sarah Barton’s score). The bookmark only works on the Sylogist page, not here.</li>
        <li>Click <strong>Fill Sylogist</strong> on your bookmarks bar. If Chrome asks to see what you copied, click Allow.</li>
        <li>The filled scores are outlined in green, and a message lists anyone it skipped. Look them over, then save in Sylogist as usual.</li>
      </ol></details>`;
    box.querySelector('.sylo-bm').setAttribute('href', href);
    return box;
  }

  // For computers where the bookmark is blocked: the scores in gradebook order (LAST, FIRST), to type straight down the column.
  // rows: [{ name, score }] (score '' = not turned in). Returns a box to put on the page; clicking the button again closes it.
  function orderPanel(rows, title, note) {
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const lf = (n) => { n = String(n || '').trim(); if (n.includes(',')) return n; const w = n.split(/\s+/); return w.length > 1 ? w[w.length - 1] + ', ' + w.slice(0, -1).join(' ') : n; };
    const list = rows.map((r) => ({ n: lf(r.name), s: r.score === '' || r.score == null ? '' : String(Math.round(r.score * 100) / 100) }))
      .sort((x, y) => x.n.localeCompare(y.n, 'en', { sensitivity: 'base' }));
    const box = document.createElement('div');
    box.style.cssText = 'margin-top:10px;padding:12px 14px;border:1px solid #ddd;border-radius:10px;background:#fff';
    box.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><strong>${esc(title || 'Scores')} · in gradebook order</strong>
        <button type="button" class="btn secondary sylo-copy" style="margin-top:0;padding:6px 12px">Copy just the scores</button></div>
      <p style="margin:6px 0 10px;font-size:13px;opacity:.8">Sorted by last name, like the Sylogist gradebook. Type each score down the assignment’s column; a dash means nothing was turned in.${note ? ' ' + esc(note) : ''} If a name is in a different spot in Sylogist (a two-word last name, for example), find it by name.</p>
      <table style="border-collapse:collapse;font-size:16px">${list.map((r, i) => `<tr style="background:${i % 2 ? '#f6f6f6' : '#fff'}"><td style="padding:3px 18px 3px 6px">${esc(r.n)}</td><td style="padding:3px 6px;text-align:right;font-weight:700;font-variant-numeric:tabular-nums">${r.s === '' ? '—' : esc(r.s)}</td></tr>`).join('')}</table>`;
    box.querySelector('.sylo-copy').addEventListener('click', async (e) => {
      const text = list.map((r) => r.s).join('\n'); let ok = true;
      try { await navigator.clipboard.writeText(text); } catch (er) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); }
      const b = e.target; b.textContent = ok ? '✓ Copied, one score per line' : 'Couldn’t copy'; setTimeout(() => (b.textContent = 'Copy just the scores'), 4000);
    });
    return box;
  }

  window.SYLOGIST = { copy, installCard, href, TAG, fill, orderPanel };
})();
