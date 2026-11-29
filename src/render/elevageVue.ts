import { STAT_NAMES, type Stat } from '../sim/items';
import {
  CAPACITES, DUREES_EXPEDITION, FILETS, MONTURE, NOM_TRAIT, OBJETS_ENCLOS, RACES, TEMPERAMENTS, TRAITS, dansAmakna, enfantsPossibles, feconde,
  horloge, lieuxExpedition, mure, race, statsMonture, traitNourriture, xpNiveau, type CmdElevage, type Monture,
} from '../sim/montures';
import type { World } from '../sim/world';
import { esc, iconeObjet, nomObjet } from './butinVue';
import { iconFrame, iconHtml } from './icons';
import { SAUVAGES as SAUVAGES_R } from '../sim/montures';

/** Fenêtre des montures et de l'élevage (« Élevage : » 8A, façon Dofus 3) : liste de l'écurie à gauche, fiche à droite
 *  (jauges des trois traits, capacités, bonus), enclos du Havre-Sac et d'Amakna (l'ordre compte : voisins, 2B),
 *  croisements possibles (4A), expéditions (2D), nourriture (2C), objets du Bricoleur (7B). */
export const ELEVAGE_CSS = `
.dw .win.elevage{width:min(980px,97vw);height:min(720px,95vh)}
.dw .elv{display:grid;grid-template-columns:270px minmax(0,1fr);gap:10px;padding:10px 12px 12px;min-height:0;overflow:hidden;color:#f2ead6;font-family:Lexend,Nunito,system-ui,sans-serif;font-size:12.5px}
.dw .elv .col{display:flex;flex-direction:column;gap:6px;min-height:0;overflow:auto}
.dw .elv .mt{display:grid;grid-template-columns:30px minmax(0,1fr) auto;gap:2px 8px;align-items:center;background:#2b2a26;border:1px solid #46443d;border-radius:6px;padding:5px 7px;cursor:pointer}
.dw .elv .mt.sel{border-color:#ffd86a;background:#35321f}
.dw .elv .mt .ct{grid-row:span 2}
.dw .elv .mt small{color:#c9c4ab}
.dw .elv .mt em{font-style:normal;color:#9ad15a;font-size:11px;white-space:nowrap}
.dw .elv .ct{width:28px;height:28px;border-radius:50%;border:2px solid #1118;background:conic-gradient(var(--a) 0 50%,var(--b) 0 75%,var(--c) 0)}
.dw .elv .ct.gros{width:56px;height:56px}
.dw .elv .ct.ico{border:0;border-radius:0;background:none}.dw .elv .ct.ico .ic{width:100%;height:100%}
.dw .elv .fic{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:auto}
.dw .elv .bloc{background:#1b1a13;border:1px solid #3a3626;border-radius:6px;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
.dw .elv h4{margin:0;font:bold 13px Lexend,sans-serif;color:#ffd86a}
.dw .elv .tete{display:flex;gap:10px;align-items:center}
.dw .elv .tete b{font:bold 17px Rowdies,Lexend,sans-serif}
.dw .elv .jg{display:grid;grid-template-columns:90px minmax(0,1fr) 44px;gap:6px;align-items:center}
.dw .elv .bar{height:9px;border-radius:5px;background:#0007;overflow:hidden}
.dw .elv .bar i{display:block;height:100%}
.dw .elv .tags{display:flex;gap:5px;flex-wrap:wrap}
.dw .elv .tag{background:#24231a;border:1px solid #4a4636;border-radius:4px;padding:2px 6px}
.dw .elv .bt{cursor:pointer;background:#3a2e1a;border:1px solid #8a6a3a;color:#ffd86a;font-weight:700;padding:4px 9px;border-radius:4px;display:inline-flex;gap:4px;align-items:center}
.dw .elv .bt.off{opacity:.4;pointer-events:none}
.dw .elv .rang{display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-height:40px}
.dw .elv .pl{display:flex;flex-direction:column;align-items:center;gap:2px;width:64px;font-size:10.5px;text-align:center;cursor:pointer}
.dw .elv .pl.sel .ct{outline:2px solid #ffd86a}
.dw .elv .msg{color:#ffb35c;min-height:16px}
.dw .elv .ligne{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.dw .elv select{background:#24231a;color:#f2ead6;border:1px solid #4a4636;border-radius:4px;padding:3px}
.dw .elv .nour i{font-style:normal;display:inline-flex;gap:3px;align-items:center;cursor:pointer;background:#24231a;border:1px solid #4a4636;border-radius:4px;padding:2px 5px}
.dw .elv .nour i .ic{width:20px;height:20px}
.dw .elv .ong{display:flex;gap:6px}.dw .elv .ong span{cursor:pointer;padding:4px 10px;border-radius:4px;background:#24231a;border:1px solid #4a4636}.dw .elv .ong span.on{border-color:#ffd86a;color:#ffd86a}
.dw .elv .xp{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.dw .elv .xp input[type=range]{flex:1;min-width:140px;accent-color:#ffd86a}
.dw .elv label.ligne{display:flex;gap:8px;align-items:center;margin:6px 0}.dw .elv label.ligne input{width:auto;flex:none;height:auto;margin:0;padding:0;accent-color:#ffd86a}
.dw .elv .aides{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.dw .elv .aides div{background:#2a3a24;border:1px solid #6a9a4a;border-radius:8px;padding:7px 9px;position:relative}
.dw .elv .aides div b{display:block;color:#c8f08a;margin-bottom:2px}
.dw .elv .carnet{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px}
.dw .elv .carnet .pl{width:auto}.dw .elv .carnet .pl.non .ct{filter:grayscale(1) brightness(.35)}.dw .elv .carnet .pl.non span{color:#7d786a}
@media (max-width:640px){.dw .elv{grid-template-columns:1fr}}
`;

const hex = (c: number) => `#${(c & 0xffffff).toString(16).padStart(6, '0')}`;
const pastille = (m: Monture, gros = false) => {
  const ic = RACES[m.race]?.icone;   // icône officielle de la race (certificat de monture)
  if (ic && iconFrame(ic) >= 0) return `<span class="ct ico${gros ? ' gros' : ''}">${iconHtml(ic)}</span>`;
  const t = RACES[m.race]?.teinte ?? [0, 0, 0]; return `<span class="ct${gros ? ' gros' : ''}" style="--a:${hex(t[0])};--b:${hex(t[1] || t[0])};--c:${hex(t[3] || t[2] || t[0])}"></span>`; };
const COUL: Record<string, string> = { fougue: '#f2c45a', robustesse: '#9ad15a', flair: '#4fc3f7' };
const duree = (s: number) => s >= 3600 ? `${Math.floor(s / 3600)} h ${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}` : `${Math.max(1, Math.ceil(s / 60))} min`;

export interface EtatElevage { sel: number; partenaire: number; msg: string; /** 11A : onglet du carnet des races et race choisie */ onglet: 'ecurie' | 'carnet'; race: string }
export const etatElevageVide = (): EtatElevage => ({ sel: 0, partenaire: 0, msg: '', onglet: 'ecurie', race: '' });

/** « Montures : » 9A-9B (part de l'XP), 4B (remontée), 2A (filets), touches : en tête de la fenêtre. */
function selleHtml(w: World, J: (c: CmdElevage) => string): string {
  const p = w.player, e = p.ecurie, k = e.partXp;
  const filets = Object.keys(FILETS).filter(id => (p.resources[id] ?? 0) > 0).map(id => `${esc(nomObjet(id))} ×${p.resources[id]}`).join(' · ') || "aucun (l'Éleveur de dragodindes en vend, le Bricoleur fabrique les renforcés)";
  return `<div class="bloc"><h4>En selle</h4>
    <div class="xp"><span title="Part de l'XP que tu gagnes en tuant des monstres qui va à ta monture équipée (retirée de la tienne, comme dans Dofus). Sage la double.">XP donnée à la monture : <b>${k} %</b></span>
      <input type="range" min="0" max="${MONTURE.partXpMax}" step="1" value="${k}" data-partxp aria-label="Part de l'XP pour la monture">
      ${[0, 25, 50, 90].map(n => `<span class="bt ${n === k ? 'off' : ''}" data-cmd='${J({ k: 'partXp', n })}'>${n} %</span>`).join('')}</div>
    <label class="ligne"><input type="checkbox" data-remonte ${e.remonte ? 'checked' : ''}> Remonter tout seul quand je cours hors combat (3 s sans coup)</label>
    <small>Filets : ${filets}. Touche 7 : monter · 9 : Galop · 0 : courir vers la quête suivie · carte (M) : clic pour y courir, monté.</small></div>`;
}

/** 7C : trois bulles à la première ouverture (équiper, monter, enclos). */
function aidesHtml(w: World, J: (c: CmdElevage) => string): string {
  if (w.player.ecurie.aides.includes('fenetre')) return '';
  return `<div class="bloc"><div class="aides">
    <div><b>1 · Équiper</b>Choisis une monture à gauche puis « Équiper » : ses bonus comptent tout de suite.</div>
    <div><b>2 · Monter</b>Touche 7 ou le bouton au-dessus de ta barre. Elle remonte seule quand tu cours hors combat.</div>
    <div><b>3 · Enclos</b>Range-la au Havre-Sac : ses voisins lui donnent leurs traits, même jeu fermé, et elle peut s'y croiser.</div>
  </div><div class="ligne"><span class="bt" data-cmd='${J({ k: 'vu', cle: 'fenetre' })}'>Compris</span></div></div>`;
}

/** 11A : carnet des races (toutes les races officielles, en couleur une fois obtenues), avec les parents possibles de celle choisie. */
function carnetHtml(w: World, s: EtatElevage): string {
  const e = w.player.ecurie, l = Object.entries(RACES);
  const fam = (f: string, nom: string) => {
    const r = l.filter(([, x]) => x.famille === f).sort((a, b) => a[1].gen - b[1].gen || a[1].nom.localeCompare(b[1].nom));
    const n = r.filter(([id]) => e.races.includes(id)).length;
    return `<h4>${nom} · ${n}/${r.length}</h4><div class="carnet">${r.map(([id, x]) => `<div class="pl ${e.races.includes(id) ? '' : 'non'} ${s.race === id ? 'sel' : ''}" data-race="${id}" title="${esc(x.nom)} · génération ${x.gen}">${pastille({ race: id } as Monture)}<span>${esc(x.nom.replace(/^(Dragodinde|Muldo) /, ''))}</span><span>Gén. ${x.gen}</span></div>`).join('')}</div>`;
  };
  const r = RACES[s.race];
  let detail = '<small>Clique une race pour voir de quels parents elle peut naître.</small>';
  if (r) {
    const ids = l.filter(([, x]) => x.famille === r.famille).map(([id]) => id), paires: string[] = [];
    for (let i = 0; i < ids.length && paires.length < 12; i++) for (let j = i; j < ids.length && paires.length < 12; j++) {
      if (ids[i] === s.race || ids[j] === s.race) continue;
      if (enfantsPossibles(ids[i], ids[j]).some(x => x.race === s.race)) paires.push(`<span class="tag">${esc(RACES[ids[i]].nom.replace(/^(Dragodinde|Muldo) /, ''))} × ${esc(RACES[ids[j]].nom.replace(/^(Dragodinde|Muldo) /, ''))}</span>`);
    }
    const sauvage = Object.values(SAUVAGES_R).includes(s.race);
    detail = `<div><b>${esc(r.nom)}</b> · génération ${r.gen}${e.races.includes(s.race) ? ' · obtenue' : ''}</div>
      <div class="tags">${sauvage ? '<span class="tag">Capturée à l\'état sauvage</span>' : ''}${paires.join('') || (sauvage ? '' : '<span class="tag">Aucun croisement connu</span>')}</div>`;
  }
  return `<div class="bloc">${fam('dragodinde', 'Dragodindes')}</div><div class="bloc">${fam('muldo', 'Muldos')}</div><div class="bloc">${detail}</div>`;
}

function etat(m: Monture, w: World, actif: boolean, now: number): string {
  if (m.expedition) return `En expédition (${duree(m.expedition.fin - now)})`;
  if (m.gestation) return `Petits dans ${duree(m.gestation.fin - now)}`;
  if (actif) return w.player.monte ? 'Montée' : 'Équipée';
  const e = w.player.ecurie;
  if (e.enclos.includes(m.uid)) return 'Enclos du Havre-Sac';
  if (e.enclosLoue.includes(m.uid)) return "Enclos d'Amakna";
  return 'Étable';
}

export function elevageHtml(w: World, titre: string, s: EtatElevage): string {
  const p = w.player, e = p.ecurie, now = horloge(w), J0 = (c: CmdElevage) => esc(JSON.stringify(c));
  const ong = `<div class="ong"><span class="${s.onglet === 'ecurie' ? 'on' : ''}" data-ong="ecurie">Écurie</span><span class="${s.onglet === 'carnet' ? 'on' : ''}" data-ong="carnet">Carnet des races · ${e.races.length}/${Object.keys(RACES).length}</span></div>`;
  if (s.onglet === 'carnet') return `${titre}<div class="elv" style="grid-template-columns:1fr"><div class="fic">${ong}${carnetHtml(w, s)}</div></div>`;
  if (!e.montures.length) return `${titre}<div class="elv" style="grid-template-columns:1fr"><div class="fic">${ong}<div class="bloc"><h4>Aucune monture pour l'instant</h4>
    <div>Les Dragodindes sauvages vivent sur la Montagne des Koalaks, les Muldos au Bassin des Muldos (Amakna, repères sur la carte M). Équipe un Filet de capture (emplacement Capture de l'inventaire) et bats-en une : elle est capturée en tombant. La toute première à coup sûr, ensuite selon le filet. L'Éleveur de dragodindes du Village d'Amakna vend les filets et t'explique tout.</div></div>${selleHtml(w, J0)}</div></div>`;
  const sel = e.montures.find(m => m.uid === s.sel) ?? e.montures.find(m => m.uid === e.active) ?? e.montures[0];
  s.sel = sel.uid;
  const liste = e.montures.map(m => `<div class="mt ${m.uid === sel.uid ? 'sel' : ''}" data-sel="${m.uid}">${pastille(m)}
    <b>${esc(m.nom)} ${m.male ? '♂' : '♀'}</b><em>Niv. ${m.niveau}</em><small>Gén. ${race(m).gen} · ${etat(m, w, m.uid === e.active, now)}</small><span></span></div>`).join('');
  const r = race(sel), st = statsMonture(sel);
  const jauges = TRAITS.map(t => `<div class="jg"><span>${NOM_TRAIT[t]}</span><div class="bar"><i style="width:${sel[t]}%;background:${COUL[t]}"></i></div><span>${Math.floor(sel[t])}/100</span></div>`).join('');
  const bonus = (Object.entries(st) as [Stat, number][]).filter(([, v]) => v).map(([k, v]) => `<span class="tag">+${v} ${STAT_NAMES[k] ?? k}</span>`).join('');
  const capa = sel.capa.map(c => `<span class="tag" title="${esc(CAPACITES[c]?.officiel ?? '')}">${esc(CAPACITES[c]?.nom ?? '?')}</span>`).join('') || '<span class="tag">Aucune</span>';
  const occupe = !!(sel.expedition || sel.gestation), actif = sel.uid === e.active, loue = e.loueJusqua > now;
  const bt = (cmd: string, txt: string, ok = true, tip = '') => `<span class="bt ${ok ? '' : 'off'}" data-cmd='${cmd}' title="${esc(tip)}">${txt}</span>`;
  const J = (c: CmdElevage) => esc(JSON.stringify(c));
  const actions = [
    bt(J({ k: 'equiper', uid: sel.uid }), actif ? 'Équipée' : 'Équiper', !actif && !occupe),
    bt(J({ k: 'ranger', uid: sel.uid, ou: 'havre' }), 'Enclos du Havre-Sac', !e.enclos.includes(sel.uid) && !sel.expedition && e.enclos.length < MONTURE.enclos),
    bt(J({ k: 'ranger', uid: sel.uid, ou: 'amakna' }), "Enclos d'Amakna", loue && !e.enclosLoue.includes(sel.uid) && !sel.expedition, loue ? '' : "Loue d'abord l'enclos d'Amakna"),
    bt(J({ k: 'ranger', uid: sel.uid, ou: null }), "À l'étable", (e.enclos.includes(sel.uid) || e.enclosLoue.includes(sel.uid))),
    bt(J({ k: 'liberer', uid: sel.uid }), 'Libérer', !occupe, 'Elle retourne à la vie sauvage (définitif).'),
  ].join('');
  // 2C : nourriture de récolte que le perso a sur lui
  const nour = Object.entries(p.resources).filter(([id, n]) => n > 0 && traitNourriture(id)).slice(0, 24)
    .map(([id, n]) => `<i data-cmd='${J({ k: 'nourrir', uid: sel.uid, res: id, n: 10 })}' title="${esc(nomObjet(id))} (${n}) : ${NOM_TRAIT[traitNourriture(id)!]}, clic = 10">${iconeObjet(id)}${n}</i>`).join('') || '<span>Pas de céréales, poissons ni plantes dans ton sac.</span>';
  // 2D : expéditions
  const lieux = lieuxExpedition(w, p);
  const exp = sel.expedition ? `<div>Partie dans ${esc(w.zone.open?.subareas[sel.expedition.sub]?.name ?? '?')}, retour dans ${duree(sel.expedition.fin - now)}.</div>`
    : `<div class="ligne"><select data-lieu>${lieux.map(l => `<option value="${l.sub}">${esc(l.nom)} (niv. ${l.niveau})</option>`).join('')}</select>
       <select data-duree>${DUREES_EXPEDITION.map(d => `<option value="${d}">${duree(d)}</option>`).join('')}</select>
       <span class="bt ${occupe || !lieux.length ? 'off' : ''}" data-exp="${sel.uid}">Envoyer</span></div>`;
  // 4A : croisement avec le partenaire choisi
  const autres = e.montures.filter(m => m.uid !== sel.uid && m.male !== sel.male && race(m).famille === r.famille);
  const part = autres.find(m => m.uid === s.partenaire) ?? autres[0];
  const enfants = part ? enfantsPossibles(sel.race, part.race) : [];
  const tot = enfants.reduce((a, x) => a + x.poids, 0);
  const crois = part ? `<div class="ligne"><select data-part>${autres.map(m => `<option value="${m.uid}" ${m === part ? 'selected' : ''}>${esc(m.nom)} (gén. ${race(m).gen})</option>`).join('')}</select>
      <span class="bt ${feconde(sel, now) && feconde(part, now) ? '' : 'off'}" data-cmd='${J({ k: 'accoupler', a: sel.uid, b: part.uid })}' title="Les deux dans un enclos, adultes et fertiles">Accoupler</span></div>
      <div class="tags">${enfants.map(x => `<span class="tag">${esc(RACES[x.race].nom)} · gén. ${RACES[x.race].gen} · ${Math.round(100 * x.poids / tot)} %</span>`).join('')}</div>`
    : `<div>Il faut une monture ${sel.male ? 'femelle' : 'mâle'} de la même famille.</div>`;
  const maturite = mure(sel, now) ? (sel.portees >= MONTURE.sterile ? 'Stérile' : `Adulte · ${sel.portees}/${MONTURE.sterile} portées`) : `Adulte dans ${duree(MONTURE.maturite - (now - sel.nee))}`;
  // 1A + 1C : les enclos, dans l'ordre (2B : chaque bête transmet son tempérament à ses voisins, chaque heure)
  const rang = (l: number[], cap: number) => `<div class="rang">${l.map(u => { const m = e.montures.find(x => x.uid === u); return m ? `<div class="pl ${u === sel.uid ? 'sel' : ''}" data-sel="${u}">${pastille(m)}<span>${esc(m.nom.replace(/^(Dragodinde|Muldo) /, ''))}</span><span>${TEMPERAMENTS[m.temp].nom}</span></div>` : ''; }).join('')}<small>${l.length}/${cap}</small></div>`;
  const dep = e.enclos.includes(sel.uid) || e.enclosLoue.includes(sel.uid) ? `<div class="ligne">${bt(J({ k: 'deplacer', uid: sel.uid, de: -1 }), '◀ Décaler')}${bt(J({ k: 'deplacer', uid: sel.uid, de: 1 }), 'Décaler ▶')}</div>` : '';
  const loyer = `<div class="ligne">${loue ? `<span>Loué encore ${duree(e.loueJusqua - now)}.</span>` : '<span>Pas loué.</span>'}
    ${bt(J({ k: 'louer' }), `${loue ? 'Prolonger' : 'Louer'} une semaine (${MONTURE.loyer.toLocaleString('fr-FR')} kamas)`, dansAmakna(w, p), "À louer dans Amakna")}</div>`;
  const atelier = w.atelierIci('bricoleur') !== null, niv = p.metierLevel('bricoleur');
  const objets = Object.entries(OBJETS_ENCLOS).map(([id, o]) => {
    const a = e.objets.includes(id), ok = o.recette.every(([x, q]) => (p.resources[x] ?? 0) >= q);
    return `<div class="ligne"><b>${esc(o.nom)}</b><span>${esc(o.effet)}</span>${a ? '<span class="tag">Posé</span>' : `${o.recette.map(([x, q]) => `<span class="tag">${iconeObjet(x)} ${q}</span>`).join('')}
      ${bt(J({ k: 'fabriquer', id }), 'Fabriquer', ok && atelier && niv >= o.niveau, !atelier ? 'À un atelier de Bricoleur' : niv < o.niveau ? `Bricoleur niveau ${o.niveau}` : ok ? '' : 'Ingrédients manquants')}`}</div>`;
  }).join('');
  // 17E : apparences achetées à la boutique Ogrines (couleurs d'une race, sans bonus)
  const app = e.apparences.length ? `<div class="bloc"><h4>Apparence</h4><div class="ligne">${[bt(J({ k: 'apparence', id: '' }), e.apparence ? 'Aucune' : '✓ Aucune', !!e.apparence),
    ...e.apparences.filter(id => RACES[id]).map(id => `<span class="bt ${e.apparence === id ? 'off' : ''}" data-cmd='${J({ k: 'apparence', id })}'>${pastille({ race: id } as Monture)} ${esc(RACES[id].nom)}</span>`)].join('')}</div>
    <small>Toutes tes montures prennent ces couleurs, sans changer leurs bonus. D'autres apparences à la boutique (Montures).</small></div>` : '';
  const gens = `Dragodindes : génération ${e.generations.dragodinde}/10 · Muldos : génération ${e.generations.muldo}/10`;
  return `${titre}<div class="elv">
    <div class="col">${liste}<div class="bloc"><small>${gens}</small></div></div>
    <div class="fic">
      ${ong}
      <div class="msg">${esc(s.msg)}</div>
      ${aidesHtml(w, J)}
      ${selleHtml(w, J)}
      <div class="bloc"><div class="tete">${pastille(sel, true)}<div><b>${esc(sel.nom)}</b> ${sel.male ? '♂' : '♀'}<br>
        ${esc(r.nom)} · génération ${r.gen} · ${TEMPERAMENTS[sel.temp].nom} · ${maturite}<br>
        Niveau ${sel.niveau}${sel.niveau < MONTURE.niveauMax ? ` · ${sel.xp}/${xpNiveau(sel.niveau)} XP` : ''}</div></div>
        ${jauges}<div class="tags">${bonus}</div><div class="tags">Capacités : ${capa}</div><div class="ligne">${actions}</div></div>
      ${app}
      <div class="bloc"><h4>Enclos du Havre-Sac</h4>${rang(e.enclos, MONTURE.enclos)}<h4>Enclos d'Amakna</h4>${loue ? rang(e.enclosLoue, MONTURE.enclosLoue) : ''}${loyer}${dep}
        <small>Chaque heure, même jeu fermé, une monture gagne le trait du tempérament de ses deux voisins.</small></div>
      <div class="bloc"><h4>Croisements</h4>${crois}<small>Gestation ${duree(MONTURE.gestation)}, 1 à 3 petits, stérile après ${MONTURE.sterile} portées.</small></div>
      <div class="bloc"><h4>Nourrir</h4><div class="nour tags">${nour}</div><small>Céréales : Fougue · Poissons : Robustesse · Plantes : Flair.</small></div>
      <div class="bloc"><h4>Expédition</h4>${exp}<small>Elle revient avec des ressources de la région et de l'expérience ; trop dure, elle revient blessée avec peu.</small></div>
      <div class="bloc"><h4>Objets de l'enclos (Bricoleur)</h4>${objets}</div>
    </div></div>`;
}

export function brancherElevage(win: HTMLElement, w: World, s: EtatElevage, refaire: () => void) {
  const faire = (c: CmdElevage) => { s.msg = w.elevage(c) ?? ''; refaire(); };
  win.querySelectorAll<HTMLElement>('[data-sel]').forEach(el => el.addEventListener('click', () => { s.sel = +el.dataset.sel!; s.msg = ''; refaire(); }));
  win.querySelectorAll<HTMLElement>('[data-cmd]').forEach(el => el.addEventListener('click', () => faire(JSON.parse(el.dataset.cmd!))));
  win.querySelectorAll<HTMLElement>('[data-ong]').forEach(el => el.addEventListener('click', () => { s.onglet = el.dataset.ong as EtatElevage['onglet']; refaire(); }));
  win.querySelectorAll<HTMLElement>('[data-race]').forEach(el => el.addEventListener('click', () => { s.race = el.dataset.race!; refaire(); }));
  const px = win.querySelector<HTMLInputElement>('[data-partxp]');
  px?.addEventListener('change', () => faire({ k: 'partXp', n: +px.value }));
  px?.addEventListener('keydown', ev => ev.stopPropagation());
  win.querySelector<HTMLInputElement>('[data-remonte]')?.addEventListener('change', ev => faire({ k: 'remonte', oui: (ev.target as HTMLInputElement).checked }));
  win.querySelector<HTMLSelectElement>('[data-part]')?.addEventListener('change', ev => { s.partenaire = +(ev.target as HTMLSelectElement).value; refaire(); });
  win.querySelector<HTMLElement>('[data-exp]')?.addEventListener('click', () => {
    const sub = win.querySelector<HTMLSelectElement>('[data-lieu]')?.value, d = +(win.querySelector<HTMLSelectElement>('[data-duree]')?.value ?? 0);
    if (sub) faire({ k: 'expedition', uid: s.sel, sub, duree: d });
  });
}
