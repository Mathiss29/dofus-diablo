/** « Diablofus en ordres » (étape 2, 2026-11-29) : la page diablofus.com/ordres (ordres.html) lance le même jeu avec
 *  <html data-mode="ordres">. Le perso y est joué par le pilote (src/sim/idle/pilote.ts) ; ses persos et son coffre sont à part
 *  de ceux de Diablofus (clés « diablofus.ordres.* » du navigateur), et ne partent pas sur le compte en ligne pour l'instant. */
export const MODE_ORDRES = typeof document !== 'undefined' && document.documentElement?.dataset?.mode === 'ordres';
/** Préfixe des clés du navigateur propres à ce mode. */
export const cleOrdres = (k: string) => (MODE_ORDRES ? k.replace(/^diablofus\./, 'diablofus.ordres.') : k);
/** Diablofus Idle (2026-12-01) : « Diablofus en ordres » devenu un jeu à part, à diablofus.com/idle (idle.html, data-jeu="idle").
 *  Ses héros gardent les clés « diablofus.ordres.* » (rien n'est perdu de l'ancienne page). */
export const MODE_IDLE = MODE_ORDRES && document.documentElement?.dataset?.jeu === 'idle';
