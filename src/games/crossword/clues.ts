import type { Lang } from '../../lib/strings'
import { dailyRng } from '../../lib/daily'
import { EN_MORE, RO_MORE } from './clues.more'
import { generateCrossword, type ClueEntry, type Crossword } from './engine'

/** English word bank for Crossword and Word Scramble. Answers: A–Z only. */
const EN: ClueEntry[] = [
  // nature & animals
  { answer: 'OCEAN', clue: 'Vast body of salt water' },
  { answer: 'EAGLE', clue: 'Bird of prey on the Great Seal of the United States' },
  { answer: 'ZEBRA', clue: 'Striped African equine' },
  { answer: 'TIGER', clue: 'Largest living species of cat' },
  { answer: 'PENGUIN', clue: 'Flightless seabird of the Southern Hemisphere' },
  { answer: 'DOLPHIN', clue: 'Intelligent marine mammal that breathes through a blowhole' },
  { answer: 'GIRAFFE', clue: 'Tallest living land animal' },
  { answer: 'OWL', clue: 'Nocturnal bird known for hooting' },
  { answer: 'BEE', clue: 'Insect that makes honey' },
  { answer: 'ANT', clue: 'Colony-dwelling insect' },
  { answer: 'OAK', clue: 'Tree that grows from an acorn' },
  { answer: 'EMU', clue: 'Large flightless bird of Australia' },
  { answer: 'WHALE', clue: 'The blue one is the largest animal ever known' },
  { answer: 'SHARK', clue: 'Ocean predator with a skeleton of cartilage' },
  { answer: 'OTTER', clue: 'Playful aquatic mammal that uses rocks as tools' },
  { answer: 'CORAL', clue: 'Marine organism that builds reefs' },
  { answer: 'CRANE', clue: 'Long-legged wading bird, or a construction machine' },
  { answer: 'CAMEL', clue: 'Desert animal with one or two humps' },
  { answer: 'KOALA', clue: 'Eucalyptus-eating Australian marsupial' },
  { answer: 'FALCON', clue: 'The peregrine is the fastest bird in a dive' },
  { answer: 'ISLAND', clue: 'Land surrounded by water' },
  { answer: 'DESERT', clue: 'The Sahara or the Gobi' },
  { answer: 'VOLCANO', clue: 'Mountain that may erupt with lava' },
  { answer: 'GLACIER', clue: 'Slow-moving river of ice' },
  { answer: 'RAINBOW', clue: 'Arc of colours seen when sunlight hits raindrops' },
  { answer: 'TORNADO', clue: 'Violent rotating column of air touching the ground' },
  { answer: 'THUNDER', clue: 'Rumble that follows lightning' },
  { answer: 'RIVER', clue: 'Flowing body of fresh water' },
  { answer: 'WINTER', clue: 'Coldest season of the year' },
  { answer: 'AUTUMN', clue: 'Season of falling leaves' },
  { answer: 'SPRING', clue: 'Season of blooming flowers' },
  // science & space
  { answer: 'ORBIT', clue: 'Path of a planet around the Sun' },
  { answer: 'PRISM', clue: 'Glass shape that splits white light into a spectrum' },
  { answer: 'GALAXY', clue: 'The Milky Way, for one' },
  { answer: 'PLANET', clue: 'Mars or Venus, for example' },
  { answer: 'OXYGEN', clue: 'Element with the symbol O' },
  { answer: 'CARBON', clue: 'Element at the heart of organic chemistry' },
  { answer: 'GRAVITY', clue: 'Force that keeps your feet on the ground' },
  { answer: 'ATOM', clue: 'Smallest unit of a chemical element' },
  { answer: 'ECHO', clue: 'Reflected sound' },
  { answer: 'SUN', clue: 'Star at the centre of our solar system' },
  { answer: 'MOON', clue: "Earth's only natural satellite" },
  { answer: 'STAR', clue: 'Twinkler in the night sky' },
  { answer: 'COMET', clue: 'Icy body that grows a glowing tail near the Sun' },
  { answer: 'NEBULA', clue: 'Interstellar cloud of gas and dust' },
  { answer: 'LASER', clue: 'Device emitting a narrow, focused beam of light' },
  { answer: 'MAGNET', clue: 'Object that attracts iron' },
  { answer: 'ROCKET', clue: 'Vehicle that carries astronauts to space' },
  { answer: 'ROBOT', clue: 'Programmable machine that performs tasks' },
  { answer: 'ICE', clue: 'Frozen water' },
  // places
  { answer: 'NILE', clue: 'River that flows through Cairo' },
  { answer: 'ROME', clue: 'Capital of Italy' },
  { answer: 'PARIS', clue: 'City of the Eiffel Tower' },
  { answer: 'TOKYO', clue: 'Capital of Japan' },
  { answer: 'CAIRO', clue: 'Capital of Egypt' },
  { answer: 'LIMA', clue: 'Capital of Peru' },
  { answer: 'OSLO', clue: 'Capital of Norway' },
  { answer: 'MADRID', clue: 'Capital of Spain' },
  { answer: 'BERLIN', clue: 'Capital of Germany' },
  { answer: 'LONDON', clue: 'City on the River Thames' },
  { answer: 'ALPS', clue: 'European mountain range that includes Mont Blanc' },
  { answer: 'ANDES', clue: "South America's great mountain range" },
  { answer: 'PYRAMID', clue: 'Ancient tomb at Giza' },
  // culture & games
  { answer: 'PIANO', clue: 'Instrument with 88 keys' },
  { answer: 'ATLAS', clue: 'Book of maps' },
  { answer: 'OPERA', clue: 'Drama set to music and sung' },
  { answer: 'NOVEL', clue: 'Long work of prose fiction' },
  { answer: 'GUITAR', clue: 'Instrument usually with six strings' },
  { answer: 'VIOLIN', clue: 'Highest-pitched member of the orchestral string family' },
  { answer: 'BALLET', clue: 'Classical dance form performed en pointe' },
  { answer: 'POET', clue: 'Writer of verse' },
  { answer: 'HAIKU', clue: 'Japanese poem of 5, 7 and 5 syllables' },
  { answer: 'SONNET', clue: 'Fourteen-line poem' },
  { answer: 'KNIGHT', clue: 'Chess piece that moves in an L shape' },
  { answer: 'BISHOP', clue: 'Chess piece that moves diagonally' },
  { answer: 'CHESS', clue: 'Board game ending in checkmate' },
  { answer: 'SUDOKU', clue: 'Number puzzle on a 9x9 grid' },
  { answer: 'RIDDLE', clue: 'Puzzling question' },
  { answer: 'PUZZLE', clue: 'Brain teaser, like this one' },
  { answer: 'TENNIS', clue: 'Sport played at Wimbledon' },
  { answer: 'SOCCER', clue: 'Sport of the FIFA World Cup' },
  { answer: 'GOLF', clue: 'Sport with tees, fairways and greens' },
  { answer: 'CASTLE', clue: 'Fortified medieval residence' },
  { answer: 'SWORD', clue: "Knight's bladed weapon" },
  { answer: 'SHIELD', clue: 'Defensive armour carried on the arm' },
  { answer: 'ARROW', clue: 'Projectile shot from a bow' },
  // everyday things
  { answer: 'OPAL', clue: 'Iridescent gemstone; an October birthstone' },
  { answer: 'RUBY', clue: 'Red gemstone' },
  { answer: 'PEARL', clue: 'Gem formed inside an oyster' },
  { answer: 'DIAMOND', clue: 'Hardest naturally occurring mineral' },
  { answer: 'BRIDGE', clue: 'Structure spanning a river' },
  { answer: 'TUNNEL', clue: 'Underground passage' },
  { answer: 'CLOCK', clue: 'Device with hands that tells time' },
  { answer: 'CANDLE', clue: 'Wax stick with a wick' },
  { answer: 'MIRROR', clue: 'Reflective surface' },
  { answer: 'ENGINE', clue: 'Machine that powers a car' },
  { answer: 'COMPASS', clue: 'Navigation tool whose needle points north' },
  { answer: 'COFFEE', clue: 'Brewed drink made from roasted beans' },
  { answer: 'BREAD', clue: 'Baked loaf' },
  { answer: 'HONEY', clue: 'Sweet substance made by bees' },
  { answer: 'APPLE', clue: "Fruit that, in legend, fell on Newton's head" },
  { answer: 'MANGO', clue: 'Tropical stone fruit' },
  { answer: 'LEMON', clue: 'Sour yellow citrus fruit' },
  { answer: 'PIZZA', clue: 'Dish famously associated with Naples' },
  { answer: 'CANOE', clue: 'Narrow boat propelled with a paddle' },
]

/**
 * Romanian word bank. Answers are written WITHOUT diacritics (Ș→S, Ț→T, Ă/Â→A, Î→I),
 * as is customary in Romanian crosswords (rebus); clues keep full spelling.
 */
const RO: ClueEntry[] = [
  // natură și animale
  { answer: 'OCEAN', clue: 'Întindere vastă de apă sărată' },
  { answer: 'VULTUR', clue: 'Pasăre de pradă cu vedere ageră' },
  { answer: 'ZEBRA', clue: 'Ecvideu african cu dungi' },
  { answer: 'TIGRU', clue: 'Cea mai mare specie de felină' },
  { answer: 'PINGUIN', clue: 'Pasăre marină din emisfera sudică, care nu zboară' },
  { answer: 'DELFIN', clue: 'Mamifer marin inteligent, care respiră printr-un orificiu de pe cap' },
  { answer: 'GIRAFA', clue: 'Cel mai înalt animal terestru' },
  { answer: 'BUFNITA', clue: 'Pasăre de noapte cu ochi mari' },
  { answer: 'ALBINA', clue: 'Insectă care face miere' },
  { answer: 'FURNICA', clue: 'Insectă harnică ce trăiește în colonii' },
  { answer: 'STEJAR', clue: 'Copac care face ghinde' },
  { answer: 'URS', clue: 'Animal mare care hibernează iarna' },
  { answer: 'LUP', clue: 'Strămoșul sălbatic al câinelui' },
  { answer: 'VULPE', clue: 'Animal roșcat, viclean în povești' },
  { answer: 'BALENA', clue: 'Cea albastră este cel mai mare animal cunoscut' },
  { answer: 'RECHIN', clue: 'Prădător marin cu schelet cartilaginos' },
  { answer: 'VIDRA', clue: 'Mamifer acvatic jucăuș' },
  { answer: 'CORAL', clue: 'Organism marin care formează recifuri' },
  { answer: 'BARZA', clue: 'Pasăre migratoare care își face cuibul pe stâlpi și hornuri' },
  { answer: 'CAMILA', clue: 'Animal al deșertului, cu una sau două cocoașe' },
  { answer: 'KOALA', clue: 'Marsupial australian care mănâncă frunze de eucalipt' },
  { answer: 'CERB', clue: 'Animal al pădurii cu coarne ramificate' },
  { answer: 'INSULA', clue: 'Uscat înconjurat de apă' },
  { answer: 'DESERT', clue: 'Sahara sau Gobi' },
  { answer: 'VULCAN', clue: 'Munte care poate erupe' },
  { answer: 'GHETAR', clue: 'Râu de gheață care se mișcă foarte încet' },
  { answer: 'CURCUBEU', clue: 'Arc colorat pe cer după ploaie' },
  { answer: 'TORNADA', clue: 'Coloană de aer care se rotește violent' },
  { answer: 'TUNET', clue: 'Bubuitul care urmează fulgerului' },
  { answer: 'RAU', clue: 'Curs de apă mai mic decât fluviul' },
  { answer: 'MUNTE', clue: 'Formă de relief foarte înaltă' },
  { answer: 'NOR', clue: 'Masă de picături care plutește pe cer' },
  { answer: 'VANT', clue: 'Aer în mișcare' },
  { answer: 'ZAPADA', clue: 'Precipitație albă de iarnă' },
  { answer: 'PLOAIE', clue: 'Apă care cade din nori' },
  { answer: 'IARNA', clue: 'Cel mai rece anotimp' },
  { answer: 'TOAMNA', clue: 'Anotimpul frunzelor căzătoare' },
  { answer: 'PRIMAVARA', clue: 'Anotimpul în care înfloresc pomii' },
  // știință și spațiu
  { answer: 'ORBITA', clue: 'Drumul unei planete în jurul Soarelui' },
  { answer: 'PRISMA', clue: 'Corp de sticlă care descompune lumina albă' },
  { answer: 'GALAXIE', clue: 'Calea Lactee, de exemplu' },
  { answer: 'PLANETA', clue: 'Marte sau Venus, de exemplu' },
  { answer: 'OXIGEN', clue: 'Element chimic cu simbolul O' },
  { answer: 'CARBON', clue: 'Elementul de bază al chimiei organice' },
  { answer: 'ATOM', clue: 'Cea mai mică unitate a unui element chimic' },
  { answer: 'ECOU', clue: 'Sunet reflectat' },
  { answer: 'SOARE', clue: 'Steaua din centrul sistemului nostru solar' },
  { answer: 'LUNA', clue: 'Singurul satelit natural al Pământului' },
  { answer: 'STEA', clue: 'Punct luminos care sclipește noaptea pe cer' },
  { answer: 'COMETA', clue: 'Corp de gheață cu coadă strălucitoare' },
  { answer: 'MAGNET', clue: 'Obiect care atrage fierul' },
  { answer: 'RACHETA', clue: 'Vehicul care duce astronauții în spațiu' },
  { answer: 'ROBOT', clue: 'Mașină programabilă care execută sarcini' },
  { answer: 'GHEATA', clue: 'Apă înghețată' },
  // locuri
  { answer: 'NIL', clue: 'Fluviul care trece prin Cairo' },
  { answer: 'ROMA', clue: 'Capitala Italiei' },
  { answer: 'PARIS', clue: 'Orașul Turnului Eiffel' },
  { answer: 'TOKYO', clue: 'Capitala Japoniei' },
  { answer: 'LIMA', clue: 'Capitala statului Peru' },
  { answer: 'OSLO', clue: 'Capitala Norvegiei' },
  { answer: 'MADRID', clue: 'Capitala Spaniei' },
  { answer: 'BERLIN', clue: 'Capitala Germaniei' },
  { answer: 'LONDRA', clue: 'Oraș traversat de Tamisa' },
  { answer: 'ALPI', clue: 'Lanț muntos european din care face parte Mont Blanc' },
  { answer: 'DUNAREA', clue: 'Fluviul care se varsă în Marea Neagră printr-o deltă' },
  { answer: 'CARPATI', clue: 'Munții care traversează România în formă de arc' },
  { answer: 'BUCURESTI', clue: 'Capitala României' },
  { answer: 'IASI', clue: 'Oraș din Moldova, fostă capitală a principatului' },
  { answer: 'SIBIU', clue: 'Oraș transilvănean, Capitală Europeană a Culturii în 2007' },
  { answer: 'DELTA', clue: 'Zonă în care un fluviu se desparte în brațe înainte de mare' },
  { answer: 'PIRAMIDA', clue: 'Mormânt antic de la Giza' },
  // cultură și jocuri
  { answer: 'PIAN', clue: 'Instrument cu 88 de clape' },
  { answer: 'ATLAS', clue: 'Carte cu hărți' },
  { answer: 'OPERA', clue: 'Spectacol în care actorii cântă' },
  { answer: 'ROMAN', clue: 'Operă literară lungă, în proză' },
  { answer: 'CHITARA', clue: 'Instrument care are de obicei șase corzi' },
  { answer: 'VIOARA', clue: 'Instrumentul cu cel mai înalt registru din familia coardelor' },
  { answer: 'BALET', clue: 'Dans clasic executat pe poante' },
  { answer: 'POET', clue: 'Scriitor de versuri' },
  { answer: 'SONET', clue: 'Poezie cu paisprezece versuri' },
  { answer: 'NAI', clue: 'Instrument popular din tuburi de lungimi diferite' },
  { answer: 'DOINA', clue: 'Cântec popular românesc de dor și jale' },
  { answer: 'CAL', clue: 'Piesă de șah care sare în formă de L' },
  { answer: 'NEBUN', clue: 'Piesă de șah care se mișcă pe diagonală' },
  { answer: 'SAH', clue: 'Joc pe tablă care se termină cu mat' },
  { answer: 'SUDOKU', clue: 'Joc cu cifre pe o grilă de 9x9' },
  { answer: 'ENIGMA', clue: 'Mister greu de dezlegat' },
  { answer: 'TENIS', clue: 'Sport jucat la Wimbledon' },
  { answer: 'FOTBAL', clue: 'Sportul Campionatului Mondial FIFA' },
  { answer: 'GOLF', clue: 'Sport cu crose și găuri' },
  { answer: 'CASTEL', clue: 'Reședință fortificată medievală' },
  { answer: 'SABIE', clue: 'Armă cu lamă lungă a cavalerului' },
  { answer: 'SCUT', clue: 'Armură purtată pe braț pentru apărare' },
  { answer: 'SAGEATA', clue: 'Proiectil tras cu arcul' },
  // obiecte și mâncare
  { answer: 'OPAL', clue: 'Piatră prețioasă cu reflexe irizate' },
  { answer: 'RUBIN', clue: 'Piatră prețioasă roșie' },
  { answer: 'PERLA', clue: 'Bijuterie formată într-o stridie' },
  { answer: 'DIAMANT', clue: 'Cel mai dur mineral natural' },
  { answer: 'POD', clue: 'Construcție peste un râu' },
  { answer: 'TUNEL', clue: 'Galerie subterană' },
  { answer: 'CEAS', clue: 'Instrument care arată ora' },
  { answer: 'LUMANARE', clue: 'Băț de ceară cu fitil' },
  { answer: 'OGLINDA', clue: 'Suprafață în care îți vezi chipul' },
  { answer: 'MOTOR', clue: 'Mașinăria care pune în mișcare un automobil' },
  { answer: 'BUSOLA', clue: 'Instrument cu ac care arată nordul' },
  { answer: 'CAFEA', clue: 'Băutură din boabe prăjite' },
  { answer: 'PAINE', clue: 'Aliment copt din făină' },
  { answer: 'MIERE', clue: 'Substanță dulce produsă de albine' },
  { answer: 'MAR', clue: 'Fructul care, potrivit legendei, i-a căzut lui Newton în cap' },
  { answer: 'MANGO', clue: 'Fruct tropical cu sâmbure' },
  { answer: 'LAMAIE', clue: 'Citric galben și acru' },
  { answer: 'PIZZA', clue: 'Preparat celebru din Napoli' },
  { answer: 'CANOE', clue: 'Barcă îngustă condusă cu o vâslă' },
  { answer: 'SARMALE', clue: 'Mâncare tradițională din foi de varză umplute' },
  { answer: 'MAMALIGA', clue: 'Mâncare tradițională din mălai fiert' },
  { answer: 'COZONAC', clue: 'Prăjitură tradițională de sărbători, adesea cu nucă' },
]

/** Every word: Word Scramble, practice crosswords, and daily crosswords from GROWN_FROM on. */
export const CLUE_BANKS: Record<Lang, ClueEntry[]> = { en: [...EN, ...EN_MORE], ro: [...RO, ...RO_MORE] }

/**
 * The first daily crossword drawn from the grown bank. Earlier days keep the original lists, so
 * their puzzles (in the archive, or half-solved today) never change. Must not be before the day
 * the grown bank ships.
 */
export const GROWN_FROM = '2026-12-21'

/**
 * Each crossword is built from this many words picked at random from the bank. Building from
 * the whole bank would take ~10x longer (it grows with the candidates), and the sample keeps any
 * one word from coming back often: the generator places long words first, so without it the
 * same long words would appear most days.
 */
export const CANDIDATES = 40

/** The daily crossword for a YYYY-MM-DD day, the same for everyone. */
export function dailyCrossword(lang: Lang, day: string): Crossword {
  const rng = dailyRng('crossword', day, lang)
  if (day < GROWN_FROM) return generateCrossword({ en: EN, ro: RO }[lang], { rng })
  return generateCrossword(CLUE_BANKS[lang], { rng, pool: CANDIDATES })
}

/** A random crossword for practice. */
export const practiceCrossword = (lang: Lang): Crossword => generateCrossword(CLUE_BANKS[lang], { pool: CANDIDATES })

/** English bank, kept for backwards compatibility. */
export const CLUE_BANK = EN
