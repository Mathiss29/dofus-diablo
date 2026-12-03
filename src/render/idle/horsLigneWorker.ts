import type { WorldData } from '../../sim/gridmap';
import type { EtatJoueur } from '../../sim/sauvegarde';
import type { SauvePilote } from '../../sim/idle/pilote';
import type { Coffre } from '../../sim/coffre';
import { PartieOrdres, coachDonjon, horsLigne, type Compagnon, type RapportHorsLigne } from '../../sim/idle/partie';

/** « Diablofus en ordres » (étape 5) : le hors ligne et le vrai Coach tournent ici, dans un fil à part, pour ne pas figer
 *  la page. La partie est celle de la sim (sans affichage) ; les mondes de la V1 sont lus à leur adresse. */
export type Demande =
  | { k: 'horsLigne'; urls: Record<string, string>; zone: string; classId: string; seed: number; etat: EtatJoueur; pilote: SauvePilote; secondes: number; coffre?: Coffre; compagnons?: Compagnon[] }
  | { k: 'coach'; urls: Record<string, string>; zone: string; classId: string; seed: number; etat: EtatJoueur; pilote: SauvePilote; donjon: string };
export type Reponse =
  | { k: 'avance'; part: number }
  | { k: 'horsLigne'; zone: string; etat: EtatJoueur; pilote: SauvePilote; rapport: RapportHorsLigne; coffre?: Coffre; compagnons?: Compagnon[] }
  | { k: 'coach'; donjon: string; essais: ReturnType<typeof coachDonjon> }
  | { k: 'erreur'; texte: string };

const mondes: Record<string, WorldData> = {};
async function charger(urls: Record<string, string>) {
  await Promise.all(Object.entries(urls).map(async ([m, u]) => {
    if (mondes[m]) return;
    const r = await fetch(u); if (!r.ok) throw new Error(`monde ${m} : ${r.status}`);
    mondes[m] = await r.json() as WorldData;
  }));
}

const envoyer = (r: Reponse) => (self as unknown as { postMessage(m: unknown): void }).postMessage(r);
self.addEventListener('message', async (ev: MessageEvent<Demande>) => {
  const d = ev.data;
  try {
    await charger(d.urls);
    const opts = { mondes, zone: d.zone, classId: d.classId, seed: d.seed, etat: d.etat, pilote: d.pilote, coffre: d.k === 'horsLigne' ? d.coffre : undefined, compagnons: d.k === 'horsLigne' ? d.compagnons : undefined };
    if (d.k === 'horsLigne') {
      const pa = new PartieOrdres(opts);
      const rapport = horsLigne(pa, d.secondes, part => envoyer({ k: 'avance', part }));
      const x = pa.exporter();
      envoyer({ k: 'horsLigne', zone: x.zone, etat: x.etat, pilote: x.pilote, rapport, coffre: pa.w.coffre, compagnons: x.compagnons });
    } else envoyer({ k: 'coach', donjon: d.donjon, essais: coachDonjon(opts, d.donjon) });
  } catch (err) { envoyer({ k: 'erreur', texte: String((err as Error)?.message ?? err) }); }
});
