import type { Ecurie } from '../sim/montures';
import { esc } from './butinVue';

/** « Enclos : 5A + 5C » : ce qui s'est passé à l'enclos pendant l'absence du joueur (journal de l'écurie après `depuis`).
 *  Rend le texte de la carte « Pendant ton absence » et la ligne du tchat, ou null s'il ne s'est rien passé. */
export function resumeAbsence(e: Ecurie, depuis: number, now: number): { titre: string; lignes: string[]; tchat: string } | null {
  const l = e.journal.filter(x => x.t > depuis && x.t <= now + 1);
  if (!l.length) return null;
  const lignes: string[] = [], court: string[] = [];
  const nes = l.filter(x => x.k === 'naissance');
  if (nes.length) {
    lignes.push(`<b>${nes.length} petit${nes.length > 1 ? 's' : ''}</b> ${nes.length > 1 ? 'sont nés' : 'est né'} : ${nes.map(x => `${esc(x.nom)}${x.nouvelle ? ' <i class="neuf">(nouvelle race !)</i>' : ''}`).join(', ')}`);
    court.push(`${nes.length} naissance${nes.length > 1 ? 's' : ''}`);
  }
  const t = { fougue: 0, robustesse: 0, flair: 0 };
  for (const x of l) if (x.k === 'traits') { t.fougue += x.fougue; t.robustesse += x.robustesse; t.flair += x.flair; }
  const somme = t.fougue + t.robustesse + t.flair;
  if (somme >= 1) {
    lignes.push(`Fougue +${Math.round(t.fougue)} · Robustesse +${Math.round(t.robustesse)} · Flair +${Math.round(t.flair)} dans l'enclos`);
    court.push(`+${Math.round(somme)} traits`);
  }
  const ad = l.filter(x => x.k === 'adulte');
  if (ad.length) lignes.push(`${ad.map(x => esc(x.nom)).join(', ')} ${ad.length > 1 ? 'sont devenues adultes' : 'est devenue adulte'}`);
  for (const x of l) if (x.k === 'expedition') lignes.push(`${esc(x.nom)} est revenue d'expédition avec ${x.n} objet${x.n > 1 ? 's' : ''}`);
  const pl = l.filter(x => x.k === 'plein');
  if (pl.length) lignes.push(`<span class="rouge">Enclos plein : ${pl.length} petit${pl.length > 1 ? 's attendent' : ' attend'} à l'étable</span>`);
  if (!lignes.length) return null;
  const h = (now - depuis) / 3600, duree = h >= 48 ? `${Math.floor(h / 24)} jours` : h >= 1 ? `${Math.floor(h)} h` : `${Math.max(1, Math.round(h * 60))} min`;
  return { titre: `Pendant ton absence · ${duree}`, lignes, tchat: `Élevage pendant ton absence : ${court.join(', ') || lignes.length + ' nouvelles'}` };
}

const CSS = `
.res-enclos{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:60;width:min(460px,92vw);background:#14130fee;border:1px solid #c9a24a;border-radius:12px;
  padding:16px 18px;display:grid;gap:10px;box-shadow:0 14px 40px #000a;color:#f2ead6;font:14px/1.5 Lexend,Nunito,system-ui,sans-serif}
.res-enclos h3{margin:0;font:400 18px Rowdies,Lexend,sans-serif;color:#ffd86a}
.res-enclos ul{margin:0;padding-left:18px;display:grid;gap:5px}
.res-enclos .neuf{font-style:normal;color:#b9e54b}.res-enclos .rouge{color:#ff8a7a}
.res-enclos .bts{display:flex;gap:8px;flex-wrap:wrap}
.res-enclos button{all:unset;cursor:pointer;background:#3a2e1a;border:1px solid #8a6a3a;color:#ffd86a;font-weight:700;padding:6px 12px;border-radius:6px}
.res-enclos button:focus-visible{outline:2px solid #ffd86a}`;

/** La carte « Pendant ton absence » (5A) : « Ouvrir l'élevage » ou « Fermer ». */
export function montrerResume(r: { titre: string; lignes: string[] }, ouvrir: () => void): () => void {
  if (!document.getElementById('res-enclos-css')) { const st = document.createElement('style'); st.id = 'res-enclos-css'; st.textContent = CSS; document.head.append(st); }
  document.querySelector('.res-enclos')?.remove();
  const d = document.createElement('div'); d.className = 'res-enclos'; d.setAttribute('role', 'dialog');
  d.innerHTML = `<h3>${esc(r.titre)}</h3><ul>${r.lignes.map(x => `<li>${x}</li>`).join('')}</ul>
    <div class="bts"><button type="button" data-o>Ouvrir l'élevage</button><button type="button" data-f>Fermer</button></div>`;
  const fermer = () => d.remove();
  d.querySelector('[data-o]')!.addEventListener('click', () => { fermer(); ouvrir(); });
  d.querySelector('[data-f]')!.addEventListener('click', fermer);
  document.body.append(d);
  return fermer;
}
