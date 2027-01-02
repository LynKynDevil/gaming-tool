/* Gaming Tool · Cronómetro (cfg.timer) e botão no cabeçalho. */
/* ---------- cronómetro (guardado em cfg.timer, por isso segue a conta entre dispositivos) ---------- */
let tmPre = null,
  tmDisc = false;
const TM = () => ST.cfg.timer || null;
const tmEl = t => (t ? (t.acc || 0) + (t.pausedAt ? 0 : Math.max(0, Date.now() - t.start)) : 0);
/* tempo por dia: {dia: ms}. Uma sessão que passa da meia-noite fica repartida pelos dois dias.
   t.days guarda o que já foi contado até à última pausa. */
function tmDays(t, end) {
  const d = { ...(t.days || {}) },
    add = (k, v) => (d[k] = (d[k] || 0) + v),
    had = Object.values(d).reduce((a, v) => a + v, 0);
  if ((t.acc || 0) > had) add(ymd(new Date(t.first || t.start)), t.acc - had);
  if (!t.pausedAt)
    for (let a = t.start; a < end;) {
      const k = ymd(new Date(a)),
        e = Math.min(end, pd(addD(k, 1)).getTime());
      add(k, e - a);
      a = e;
    }
  return d;
}
/* minutos por dia, [[dia, min]…]; um bocado com menos de 5 min junta-se ao dia do lado, sem perder tempo */
function tmParts(t, end) {
  let sum = 0,
    done = 0;
  const l = Object.entries(tmDays(t, end))
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, v]) => {
      sum += v;
      const m = Math.round(sum / 60000) - done;
      done += m;
      return [k, m];
    });
  while (l.length > 1) {
    const i = l.findIndex(x => x[1] < 5);
    if (i < 0) break;
    l[i ? i - 1 : 1][1] += l[i][1];
    l.splice(i, 1);
  }
  if (!l.length) l.push([T(), 1]);
  if (l.length === 1) l[0][1] = Math.max(1, l[0][1]);
  return l;
}
const hms = ms => {
  const x = Math.floor(ms / 1000);
  return Math.floor(x / 3600) + ':' + pad(Math.floor((x % 3600) / 60)) + ':' + pad(x % 60);
};
const hm = ms => {
  const m = Math.floor(ms / 60000);
  return Math.floor(m / 60) + ':' + pad(m % 60);
};
const shortName = n => {
  const a = (n || '').split(/ [-–:] /)[0];
  return a.length > 14 ? a.slice(0, 13) + '…' : a;
};
function tmGames() {
  const c = curGame();
  return [...(c ? [c] : []), ...pool()];
}
function tmBox(where) {
  const t = TM(),
    cur = curGame();
  if (!t) {
    if (where === 'main' && cur)
      return `<div class="tstart"><button type="button" class="pri" data-a="tstart" data-id="${esc(cur.id)}">▶ ${tr('Começar a jogar')}</button></div>`;
    return '';
  }
  const g = ST.games[t.gid],
    zone = cur && t.gid === cur.id ? 'main' : g && g.role === 'avulso' ? 'av' : 'side';
  if (where !== zone) return '';
  const since = new Date(t.first || t.start).toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
  return `<div class="tpanel${t.pausedAt ? ' paused' : ''}"><div><span class="tl"><i></i>${t.pausedAt ? tr('Em pausa') : tr('A jogar desde as {0}', since)}${g && g.id !== ST.cfg.currentId ? ' · ' + esc(g.name) : ''}</span><b data-tm>${hms(tmEl(t))}</b><small>${tr('Continua a contar mesmo que feches a página ou mudes de dispositivo.')}</small></div>
  <div class="tbtns"><button type="button" class="pri" data-a="tstop">${tr('Parar e registar')}</button><button type="button" class="ghost" data-a="tpause">${tr(t.pausedAt ? 'Continuar' : 'Pausar')}</button><button type="button" class="ghost tdis" data-a="tdisc">${tr(tmDisc ? 'Confirmar: descartar' : 'Descartar')}</button></div></div>`;
}
function tmChip() {
  const c = document.getElementById('tchip');
  if (!c) return;
  const t = TM(),
    g = t && ST.games[t.gid];
  if (!t || !g || mode === 'connect' || mode === 'loading') {
    c.hidden = true;
    return;
  }
  c.hidden = false;
  c.className = t.pausedAt ? 'paused' : '';
  c.innerHTML = `<i></i><b>${hm(tmEl(t))}</b><span>${esc(shortName(g.name))}</span>`;
  c.setAttribute('aria-label', tr('Cronómetro: {0}', g.name) + ' · ' + hm(tmEl(t)));
}
function tmFill() {
  if (!tmPre) return;
  const p = tmPre;
  tmPre = null;
  const g = ST.games[p.gid];
  if (!g) return;
  if (p.adv) {
    const vg = document.getElementById('v-g'),
      vm = document.getElementById('v-min');
    if (vg && vm) {
      vg.value = g.id;
      vm.value = p.min;
      vm.focus();
    } else toast(tr('Não dá para adiantar este jogo hoje.'));
    return;
  }
  const x = document.getElementById('x-min');
  if (x && sesEdit) {
    x.value = (+x.value || 0) + p.min;
    x.focus();
    return;
  }
  if (g.role === 'avulso') {
    const an = document.getElementById('av-name'),
      am = document.getElementById('av-min');
    if (an && am) {
      an.value = g.name;
      am.value = p.min;
      am.focus();
    }
    return;
  }
  if (g.role === 'principal') {
    const m = document.getElementById('m-min');
    if (m) {
      m.value = p.min;
      m.focus();
      return;
    }
  }
  const sg = document.getElementById('s-g');
  if (sg) {
    sg.value = g.id;
    const sm = document.getElementById('s-min');
    if (sm) {
      sm.value = p.min;
      sm.focus();
    }
  }
}
setInterval(() => {
  if (!TM()) return;
  const v = hms(tmEl(TM()));
  document.querySelectorAll('[data-tm]').forEach(e => {
    e.textContent = v;
  });
  tmChip();
}, 1000);
