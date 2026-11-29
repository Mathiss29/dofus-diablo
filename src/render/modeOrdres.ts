/** « Diablofus en ordres » (étape 2, 2026-11-29) : la page diablofus.com/ordres (ordres.html) lance le même jeu avec
 *  <html data-mode="ordres">. Le perso y est joué par le pilote (src/sim/pilote.ts) ; ses persos et son coffre sont à part
 *  de ceux de Diablofus (clés « diablofus.ordres.* » du navigateur), et ne partent pas sur le compte en ligne pour l'instant. */
export const MODE_ORDRES = typeof document !== 'undefined' && document.documentElement.dataset.mode === 'ordres';
/** Préfixe des clés du navigateur propres à ce mode. */
export const cleOrdres = (k: string) => (MODE_ORDRES ? k.replace(/^diablofus\./, 'diablofus.ordres.') : k);
