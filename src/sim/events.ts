import type { Element, SpellDef } from './defs';
import type { Item, Rarity } from './items';
import type { SorteConso } from './consommables';
/** Point de retour (dernier Zaap atteint) : nom et position. */
export interface PointDeRetour { name: string; x: number; y: number }
/** Havre-Sac (maquette Hub 2A) : où était le perso avant d'y entrer, pour en ressortir au même endroit. */
export interface RetourHavreSac { zone: string; x: number; y: number; point: PointDeRetour }

/** Ce que la simulation signale à l'affichage (effets, sons, interface).
 *  La simulation ne dessine rien : elle pousse des événements, l'affichage les consomme. */
export type SimEvent =
  /** Maquette Recharges 9C : une recharge de 5 s ou plus vient de revenir. */
  | { k: 'rechargePrete'; id: string }
  /** Impact d'un coup du joueur : fx = forme de l'effet, size = portée / longueur / rayon, boosted = renforcé par la Rage. */
  | { k: 'spell'; fx: SpellDef['fx']; id: string; x: number; y: number; facing: number; size: number; arc: number; element: Element; big: boolean; boosted: boolean;
      /** Sort d'un monstre de base : éclat seul, sans cercle de zone. */
      discret?: boolean;
      /** Position du lanceur quand l'effet est joué ailleurs (sort ciblé) : les effets « lanceur » y sont joués. */
      cx?: number; cy?: number }
  /** Une flèche part (l'affichage lit world.projectiles pour la dessiner en vol). */
  | { k: 'shoot'; id: string; x: number; y: number; facing: number; element: Element; boosted: boolean }
  | { k: 'slam'; x: number; y: number; radius: number }
  /** Un monstre commence un de ses sorts officiels (nom affiché au-dessus de lui). */
  | { k: 'monsterCast'; id: number; name: string; x: number; y: number }
  /** Sort au contact d'un monstre qui touche : l'affichage joue l'effet officiel du sort sur la cible. */
  | { k: 'spellFx'; id: string; x: number; y: number; facing: number }
  /** Retrait ou bonus de PA / PM / Puissance (texte flottant façon Dofus). */
  | { k: 'status'; x: number; y: number; text: string; color: string }
  /** Maquette « Aggro » 6A : série en cours (n monstres, +bonus % d'XP) et fin de série. */
  | { k: 'massacre'; n: number; bonus: number }
  | { k: 'massacreFin'; n: number }
  | { k: 'hit'; target: 'monster' | 'player' | 'allie'; id?: number; x: number; y: number; z: number; amount: number; crit: boolean; element?: Element;
      /** Coup d'arme : éclat de la couleur de l'élément (maquette Armes 3B). */
      eclat?: boolean;
      /** Sort qui a frappé (partie de test : DPS sort par sort, journal des coups ; « poussee », « saignement », « renvoi »). */
      sort?: string;
      /** Coup reçu par un joueur (canaux du tchat 3C, récap de mort) : monstre qui frappe (type) et nom de son sort officiel. */
      de?: string; nomSort?: string }
  /** XP gagnée en tuant un monstre (choix 1A : chiffre au-dessus de lui). */
  | { k: 'xp'; x: number; y: number; z: number; n: number }
  | { k: 'kill'; x: number; y: number; radius: number; monster: string }
  /** Bête de l'Osamodas tombée (pas un monstre vaincu : ni XP, ni bestiaire, ni quêtes). */
  | { k: 'beteMorte'; id: number; x: number; y: number; radius: number; name: string; discret?: boolean }
  /** Sadida : un Arbre devient Feuillu ; l'Infection propage un sort (lianes du premier Infecté vers les autres, 13A) ; ralliement (6B). */
  | { k: 'feuillu'; id: number; x: number; y: number }
  | { k: 'infection'; x: number; y: number; cibles: [number, number][] }
  | { k: 'ralliement'; x: number; y: number }
  /** Ouginak : Proie marquée, Forme Bestiale (on = début, sinon fin), bond au contact de la Proie (Traque, Chasse). */
  | { k: 'proie'; id: number; x: number; y: number }
  | { k: 'bete'; id: number; x: number; y: number; on: boolean }
  | { k: 'bondOug'; x: number; y: number; tx: number; ty: number }
  /** Sram : Invisibilité qui commence ou finit (on), piège qui saute. */
  | { k: 'invisible'; id: number; x: number; y: number; on: boolean }
  | { k: 'piege'; id: number; x: number; y: number; r: number }
  /** Osamodas : soin (chiffre vert), bête invoquée, bête éveillée (8C), monstre dompté (15A). */
  | { k: 'heal'; x: number; y: number; z: number; amount: number }
  /** Eniripsa 12C : fil de soin vert du soigneur (ou de sa bête) vers l'allié soigné, vu de tous les joueurs. */
  | { k: 'filSoin'; x: number; y: number; tx: number; ty: number; amount: number }
  /** Enutrof 15A : pièces qui volent du monstre vaincu vers le coffre au trésor. */
  | { k: 'pieces'; x: number; y: number; tx: number; ty: number; n: number }
  /** Interface du coffre 7D : le coffre au trésor s'ouvre (palier atteint, nombre d'objets qui vont jaillir). */
  | { k: 'tresorOuvert'; x: number; y: number; palier: number; n: number }
  /** Écaflip : cartes posées sur la Table (couleur × 4 + valeur), Main gagnante (4C : jackpot), effet de la Roulette. */
  | { k: 'cartesJouees'; x: number; y: number; cartes: number[] }
  | { k: 'mainGagnante'; x: number; y: number; nom: string; jackpot: boolean }
  | { k: 'roulette'; x: number; y: number; effet: string }
  | { k: 'invocation'; id: number; x: number; y: number }
  | { k: 'eveil'; id: number; name: string; x: number; y: number }
  /** Sacrieur : échange de place (Assaut, Transposition), palier de Souffrance qui change, PV sacrifiés. */
  | { k: 'echange'; x: number; y: number; ox: number; oy: number }
  | { k: 'souffrance'; n: number; avant: number; x: number; y: number }
  | { k: 'sacrifice'; x: number; y: number; amount: number }
  /** Forgelance : la Lance est plantée, rappelée ou reprise à pied (id du joueur ; o = d'où elle part). */
  | { k: 'lance'; quoi: 'plante' | 'rappel' | 'reprise'; id: number; x: number; y: number; ox: number; oy: number }
  | { k: 'dompte'; id: number; name: string; x: number; y: number }
  | { k: 'impact'; hitstop: number; shake: number; big: boolean }
  | { k: 'playerHurt' }
  /** Gros coup reçu (maquette « Danger » 3A) : bords de l'écran rouges. */
  /** dx, dy : d'où vient le coup, par rapport au joueur (« Idées Thor : » 8A, vibration du bon côté). */
  | { k: 'grosCoup'; dx?: number; dy?: number }
  /** Boss : entrée en combat (7A) et passage Furieux sous la moitié des PV (5A). */
  | { k: 'bossIntro'; id: number; monster: string }
  | { k: 'furieux'; id: number; name: string; x: number; y: number }
  | { k: 'wave'; n: number; boss: string | null; archi: string | null }
  /** Arène d'un donjon (maquette « Donjons en vagues ») : carte-titre à l'arrivée (11A), vague suivante (nom = vague à thème,
   *  boss = arrivée du boss), palier du boss (8C), boss vaincu (temps, nouveau record ; portail et coffre, 13A). */
  | { k: 'areneDebut'; nom: string; boss: string | null; vagues: number; cle: string | null; reprise: number }
  | { k: 'areneVague'; n: number; total: number; nom: string | null; boss: string | null }
  /** 0.7 (5A) : on descend à l'étage n du Koulosse (sur total). */
  | { k: 'areneEtage'; n: number; total: number }
  | { k: 'arenePalier'; id: number; name: string; n: number; renforts?: string | null; awmuwe?: boolean }
  /** « Wabbits : 7C » : un Kiafin court donner l'alarme (n = 0), ou l'a donnée (n renforts arrivent). */
  | { k: 'areneAlarme'; id: number; x: number; y: number; n: number }
  /** « Wabbits : 8B » : le boss s'enfuit dans un trou ; premiers = joueurs que le trou mène au donjon suite (9A). */
  | { k: 'wobot'; id: number; x: number; y: number; quoi: 'tampon' | 'twansmute' | 'carapace' | 'brisee' | 'durcie' | 'substitution' }
  | { k: 'bossEpilogue'; id: number; name: string; x: number; y: number }
  | { k: 'bossFuite'; id: number; name: string; x: number; y: number; suite: string; premiers: number[] }
  | { k: 'areneFin'; nom: string; temps: number; record: boolean; /** 0.6 (18D) : score d'idoles du groupe (plafonné en donjon), pour le Ladder. */ idoles: number }
  /** Guerre des Cawottes (0.4) : attaque d'un champ (annoncée aux joueurs de l'île), vague, cawotte volée ou emportée par un
   *  Kiafin (fuite = il est sorti du champ avec), Kiafin qui s'enfuit, cawotte replantée, bilan (coffre, Cawottes gagnées, record). */
  /** 0.5 « monde vivant » : boss du monde annoncé 10 min avant (2D), arrivé, combat commencé (minuterie 3D), palier (3C), fin ;
   *  vaincu = la part de ce joueur (coffre, Pépites, titre la première fois). */
  | { k: 'bossMondeAnnonce'; cle: string; nom: string; lieu: string; dans: number; heure: string }
  | { k: 'bossMondeArrive'; cle: string; nom: string; lieu: string; x: number; y: number }
  | { k: 'bossMondeCombat'; cle: string; nom: string; minuterie: number }
  | { k: 'bossMondePalier'; cle: string; nom: string; n: number; x: number; y: number }
  | { k: 'bossMondeFin'; cle: string; nom: string; fin: 'vaincu' | 'parti' | 'enfui' }
  /** « En ligne : » 3D : dans le monde d'un groupe, ce joueur arrive près du boss du monde : il part dans le combat commun. */
  | { k: 'versBossMonde'; joueur: number; cle: string; creneau: number }
  | { k: 'bossMondeVaincu'; cle: string; nom: string; premier: boolean; titre: string; pepites: number }
  /** Invasion de l'heure (5B), jauge pleine (7A : Pépites de ce joueur, coffre posé), coffre ouvert avec des Éclats (7B). */
  | { k: 'invasionDebut'; nom: string; sub: number; fin: number }
  | { k: 'invasionPleine'; nom: string; pepites: number; x: number; y: number }
  | { k: 'invasionCoffre'; nom: string; x: number; y: number }
  /** Petit événement près du joueur (8A défense, 8B coffre gardé). */
  | { k: 'evenementDebut'; id: number; sorte: 'defense' | 'coffre'; nom: string; lieu: string; x: number; y: number }
  | { k: 'evenementFin'; id: number; sorte: 'defense' | 'coffre'; reussi: boolean; nom: string }
  | { k: 'guerreDebut'; champ: string; spontanee: boolean; vagues: number; cawottes: number }
  | { k: 'guerreVague'; n: number; total: number }
  | { k: 'guerreVol'; x: number; y: number; reste: number; fuite: boolean }
  | { k: 'guerreFuite'; id: number; x: number; y: number }
  | { k: 'guerreReplantee'; x: number; y: number }
  | { k: 'guerreFin'; champ: string; sauvees: number; total: number; coffre: 'or' | 'argent' | 'bronze' | null; gain: number; temps: number; record: boolean }
  | { k: 'siegeDebut'; nom: string; duree: number }
  | { k: 'siegeVague'; n: number; total: number }
  | { k: 'siegePierre'; reste: number; x: number; y: number }
  | { k: 'siegeFin'; nom: string; coffre: 'or' | 'argent' | 'bronze' | null; pierre: number; temps: number }
  | { k: 'bossDown'; monster: string }
  | { k: 'playerDeath'; wave: number }
  | { k: 'potion'; x: number; y: number; amount: number }
  | { k: 'levelUp'; level: number }
  /** Nouveau sort débloqué (niveau officiel), placé seul dans la barre si une case est libre (choix 7A). */
  | { k: 'newSpell'; id: string; slot: number }
  | { k: 'noResource'; res: 'pa' | 'pm' }
  /** Jauge de classe pleine, puis dépensée par un sort renforcé. */
  | { k: 'rageFull' }
  | { k: 'rageSpent'; spell: string }
  /** Monde ouvert : le joueur entre dans une autre sous-zone. */
  | { k: 'enterArea'; name: string; level: number }
  /** Entrée dans un intérieur nommé (maquette Entrées 5A) : Taverne, atelier, donjon… */
  | { k: 'enterLieu'; name: string; region: string; level: number }
  | { k: 'groupCleared' }
  /** 0.6 (6D) : premier groupe vaincu sur cette carte par ce perso (bonus de découverte touché). */
  | { k: 'decouverte'; carte: string }
  /** 0.6 (21) : autel de combat pris. */
  | { k: 'autel'; effet: string; dieu: string; nom: string }
  /** 0.6 (22A) : un Coffre Malveillant se met à détaler. */
  | { k: 'coffreFuyard'; x: number; y: number }
  | { k: 'gobrechaun'; x: number; y: number }
  | { k: 'tresorPortail'; x: number; y: number }
  /** 0.6 (19-20) : palier de renommée atteint ; sanctuaire des Douze trouvé. */
  | { k: 'renommee'; region: string; palier: number; texte: string }
  | { k: 'sanctuaire'; dieu: string; carac: string; bonus: number; region: string; n: number; total: number }
  /** 0.6 (17-18) : idole fabriquée, ou idoles actives changées. */
  | { k: 'idole'; id: string; quoi: 'fabriquee' | 'active' }
  | { k: 'respawn' }
  /** Butin : un objet tombe (rareté pour l'effet), puis il est ramassé. */
  | { k: 'itemDrop'; x: number; y: number; rarity: Rarity }
  | { k: 'loot'; item: Item }
  | { k: 'lootResource'; id: string; n: number }
  /** Sac à rareté garantie reçu en récompense (contrat, Avis de recherche). */
  | { k: 'sacQuete'; id: string; rarity: Rarity }
  /** Message court d'un objectif de quête (défense, contre la montre, défi raté). */
  | { k: 'queteInfo'; texte: string }
  /** Métiers : niveau gagné, recette faite, plat mangé. */
  | { k: 'metierLevel'; metier: string; level: number }
  | { k: 'craft'; id: string; n: number; /** Équipement fabriqué (0.3) : combien sont sortis Rares. */ rares?: number }
  /** Métiers UI : arrivé au poste d'un atelier (ouvre l'Artisanat) ; fabrication lancée (barre de 1 s) ou interrompue. */
  | { k: 'atelier'; poste: number; metier: string }
  | { k: 'fabricationDebut'; recette: number; n: number; duree: number }
  | { k: 'fabricationStop' }
  | { k: 'eat'; id: string; heal: number }
  /** « Métiers : » 4A-4C, 5A : repas, élixir, boisson de résistance ou parchemin utilisé. */
  | { k: 'consommer'; id: string; sorte: SorteConso }
  /** « Métiers : » 2A + 2C : objet travaillé à l'atelier (palier de chef-d'œuvre, châsse percée, pierre sertie). */
  | { k: 'travail'; uid: number; quoi: 'oeuvre' | 'perce' | 'pierre'; palier?: number }
  /** Emp (0.2) : achat dans sa boutique, Potion de Rappel bue, réponse « service » d'un PNJ. */
  /** Forgemagie : rune posée (issue officielle, lignes perdues), objets brisés en runes, runes fusionnées, mode « viser » terminé. */
  | { k: 'forge'; uid: number; rune: string; issue: 'critique' | 'neutre' | 'echec' | 'puits'; stat: string; gain: number; pertes: [string, number][]; kamas: number; exo: boolean;
      /** v2 9C : la ligne vient de passer au-dessus de son max officiel (over) ; nom de l'objet pour l'annonce. */ over: boolean; objet: string }
  /** Forgemagie v2 : Orbe régénérant utilisé (7A), ligne relancée chez Malek (7B), potion d'élément posée sur une arme (6A). */
  | { k: 'fmOrbe'; uid: number; objet: string }
  | { k: 'fmRelance'; uid: number; stat: string; jets: [number, number]; avant: number; apres: number; kamas: number }
  | { k: 'fmPotion'; uid: number; potion: string; element: string }
  /** auto : objet Commun brisé dès le ramassage (« Équipement en trop » 5B), id de cet objet. */
  | { k: 'brisage'; n: number; runes: Record<string, number>; kamas?: number; auto?: string }
  /** Codex (0.3) : un pouvoir enregistré en brisant un Légendaire ; une impression sur un objet Rare ou Épique. */
  | { k: 'codex'; id: string }
  | { k: 'codexOuvert' }
  /** Coffre partagé (0.3) : ouvert devant le coffre ; changé (l'affichage le sauve avec le perso). */
  | { k: 'coffreOuvert' } | { k: 'coffre' }
  /** 0.6 Havre-Sac (src/sim/deco.ts) : meuble posé ou rangé (ok), ou refus (texte) ; meuble gagné (11C, 11B, 9A) ;
   *  clic sur un socle de vitrine ou une parcelle à semer (fenêtre de choix). */
  | { k: 'deco'; ok: boolean; texte?: string } | { k: 'meubleGagne'; id: number } | { k: 'meubleActif'; sorte: 'potager' | 'vitrine' | 'mannequin'; c: number }
  /** Forgemagie v2 2B : arrivé devant l'établi de forgemagie du Havre-Sac. */
  | { k: 'etabliForge' }
  /** Archimonstre capturé (0.3, 15B) ; neuf : première fois pour ce perso. */
  | { k: 'capture'; monster: string; neuf: boolean; /** objet reçu (« Âme capturée : … », Archis 6A) */ ame?: string }
  /** « Archis : » 7B : une âme relâchée dans l'arène des âmes du Bastion. */
  | { k: 'ameRelachee'; monster: string; x: number; y: number }
  /** Arène des âmes (« Arène : ») : départ (âmes, défi), chaque vague, défi raté, fin (victoire ou échec, record, enchaînement, « Encore ! »). */
  | { k: 'areneAmesDebut'; ames: string[]; defi: string; texte: string }
  | { k: 'areneAmesVague'; n: number; total: number; monster: string; corrompue: boolean; x: number; y: number }
  | { k: 'areneAmesDefi'; reussi: boolean; nom: string }
  | { k: 'areneAmesFin'; victoire: boolean; temps: number; record: boolean; defi: string; reussi: boolean; chaine: boolean; encore: boolean; ames: number }
  | { k: 'impression'; uid: number; id: string }
  /** Collection d'apparences (1C) : premier exemplaire d'une coiffe, cape ou bouclier brisé ou recyclé. */
  | { k: 'apparence'; id: string; /** « Apparats : » 3A */ rarete?: Rarity }
  /** 0.7 (17A, Élevage) : monté / descendu, capture, naissance, retour d'expédition. */
  | { k: 'monture'; joueur: number; monte: boolean; race: string }
  | { k: 'montureCapturee'; joueur: number; race: string; nom: string; rare?: boolean }
  /** « Montures : » 2B : le filet a cédé ; 3C / 7C : bulle d'aide ; 6C : Galop ; 5B : Charge ; 12A : sauvage rare apparue. */
  | { k: 'filetCede'; joueur: number; nom: string }
  | { k: 'aideMonture'; joueur: number; cle: string; texte: string; x: number; y: number }
  | { k: 'galop'; joueur: number; t: number }
  | { k: 'chargeMonture'; joueur: number; x: number; y: number; tx: number; ty: number }
  | { k: 'sauvageRare'; x: number; y: number; race: string }
  | { k: 'montureNee'; joueur: number; race: string; nom: string; gen: number }
  | { k: 'montureExpedition'; joueur: number; nom: string; butin: Record<string, number>; blessee: boolean }
  /** « Enclos : 6A-6B » : une monture devient adulte ; un petit né sans place à l'enclos attend à l'étable. */
  | { k: 'montureAdulte'; joueur: number; nom: string } | { k: 'enclosPlein'; joueur: number; nom: string }
  /** « Familiers : » 6A : nouveau familier dans la Ménagerie (n = combien en tout). */
  | { k: 'menagerie'; id: string; nom: string; n: number }
  | { k: 'fusion'; de: string; vers: string; n: number }
  /** Commande à Malek (Forgemagie UI 9E) : confiée, prête (l'objet attend chez lui), reprise. */
  | { k: 'commande'; etat: 'confiee' | 'prete' | 'retiree'; reste: number; essais: number }
  | { k: 'signature'; uid: number; nom: string }
  | { k: 'achat'; id: string; prix: number; /** « kamas », Cawottes (id), sinon Pépites */ monnaie?: string; /** acheté par lot (Maj + clic) */ n?: number }
  /** Familier : niveau gagné, et repas (XP donnée). */
  | { k: 'familierNiveau'; nom: string; niveau: number }
  | { k: 'familierRepas'; xp: number }
  | { k: 'rappel'; name: string }
  | { k: 'cleManquante'; id: string }
  /** Métiers de récolte : geste commencé (durée), interrompu, ressource récoltée (quantité, dorée), niveau de métier trop bas. */
  | { k: 'recolteDebut'; id: number; duree: number }
  | { k: 'recolteFin'; id: number; item: string; n: number; dore: boolean }
  | { k: 'recolteStop' }
  | { k: 'recolteNiveau'; metier: string; niveau: number }
  | { k: 'service'; service: string; pnj: string }
  | { k: 'almanax'; bonus: string; pepites: number }
  | { k: 'dofusPassif'; dofus: string; x: number; y: number; n?: number }
  | { k: 'dofusGagne'; id: string }
  | { k: 'lootKamas'; n: number }
  /** Sac plein : l'objet reste au sol. */
  | { k: 'bagFull' }
  /** Nouveau point de retour (Zaap). */
  | { k: 'checkpoint'; name: string }
  /** Le joueur clique une porte : il s'arrête devant pendant World.PASSAGE s (le rendu fond au noir). */
  | { k: 'portalStart'; nom: string }
  /** Partie tenue par le serveur : un joueur prend le portail de sortie de l'arène, il quitte le groupe. */
  | { k: 'sortieArene'; joueur: number }
  /** « En ligne : » 4C : dans le monde du groupe tenu par le serveur, un joueur passe la porte d'un donjon : il part dans l'arène du groupe. */
  | { k: 'versArene'; joueur: number; tag: string; nom: string }
  /** Le joueur arrive ailleurs d'un coup (porte, fin de quête) : le rendu garde le noir jusqu'à ce que les cartes soient posées. */
  | { k: 'portal'; nom: string }
  /** Partie de test : un ordre du panneau F1 a été fait (message court pour l'interface). */
  | { k: 'test'; texte: string }
  /** Portail vers une autre zone : l'affichage sauve le perso et relance la partie là-bas (case b de la porte). */
  /** Changement de zone : par un portail (arrivee), vers le Havre-Sac (retour = d'où l'on vient), en sortant du Havre-Sac
   *  (position exacte + point de retour d'avant) ou par son Zaap (zaap = nom du Zaap d'arrivée). */
  | { k: 'changeZone'; zone: string; arrivee?: [string, number]; nom: string; position?: { x: number; y: number }; point?: PointDeRetour; zaap?: string; retour?: RetourHavreSac }
  /** Havre-Sac : incantation commencée (durée), coupée, arche du Havre-Sac touchée (ouvre la liste des Zaaps), PNJ qui emménagent. */
  | { k: 'incantation'; duree: number }
  | { k: 'incantationStop' }
  | { k: 'arche' }
  /** Zaap (maquette « Zaap : » 3A, 9A) : nouveau Zaap découvert ; départ en téléportation (le voyage part dans un instant). */
  | { k: 'zaapDecouvert'; name: string }
  /** Carte du monde (« Carte suite : » 17A) : lieu à découvrir trouvé (bandeau, XP). g = icône du repère. */
  | { k: 'lieuDecouvert'; nom: string; g: number; xp: number }
  /** Signal Alt + clic (14B) : un cercle qui pulse au sol chez tout le groupe. */
  | { k: 'signal'; x: number; y: number; joueur: number }
  | { k: 'zaapDepart'; x: number; y: number }
  | { k: 'emmenage'; noms: string[] }
  /** Le joueur lance un sort ou son attaque (objectifs « utiliser »). */
  | { k: 'cast'; id: string }
  /** Quêtes : prise, étape suivante, fin (sautee = passée) ; bulle d'un PNJ ; objet de quête ramassé ; succès obtenu. */
  | { k: 'queteDebut'; id: string }
  | { k: 'queteEtape'; id: string; etape: number }
  | { k: 'queteFin'; id: string; sautee: boolean }
  | { k: 'bulle'; pnj: string; texte: string }
  /** Campagne (maquette Campagne) : chapitre suivant annoncé (2D), Sceau des Douze repris (10B), acte fini, élite de chapitre qui surgit (10A). */
  | { k: 'campagneSuite'; id: string }
  | { k: 'sceau'; n: number; id: string }
  | { k: 'acteFini'; acte: string }
  | { k: 'campagneBoss'; x: number; y: number; nom: string }
  | { k: 'objetQuete'; nom: string; n: number; sur: number }
  | { k: 'succes'; id: string }
  /** Récompense d'un succès récupérée dans la fenêtre Succès (menu des succès 5B). */
  | { k: 'succesRecupere'; id: string; xp: number; pepites?: number };

/** Zones au sol affichées avant un coup (rouge = danger, or = sort du joueur). */
export type Telegraph =
  | { kind: 'circle'; x: number; y: number; r: number; progress: number; danger: boolean }
  | { kind: 'rect'; x: number; y: number; facing: number; len: number; w: number; progress: number; danger: boolean };
