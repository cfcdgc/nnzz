/* page helper for qa/dev/bak.js --eval: plays (mode, id) through the shell like a player (buy / feature / spin) */
window.__oyna = async (mode, id) => {
  await fetch('/mock/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ force: { [mode]: id } }) });
  const k = Kabuk.son, m = (k.oyun.modlar || []).find(x => x.id === mode);
  if (mode === 'base') k.spin();
  else if (m.tur === 'al') { k.eylem('buyAsk', { id: mode }); await new Promise(r => setTimeout(r, 300)); k.eylem('confirmOk', { id: mode }); }
  else { k.eylem('featureAsk', { id: mode }); await new Promise(r => setTimeout(r, 300)); k.eylem('confirmOk', { id: mode }); await new Promise(r => setTimeout(r, 200)); k.ui.closeAll(); k.spin(); }
  await new Promise(r => setTimeout(r, 400)); await k.test.bosta(120000);
  if (m && m.tur === 'acKapa') k.ozellik(mode, false);
  const o = Sahne.test.durum().oyun; return { mode, id, kanca: window.__oyun.kanca.splice(0).join(','), olay: o.sayac.olay, bg: o.bg, bonus: o.bonus, kunye: o.kunyeMetin, hata: window.__oyun.hata };
};
