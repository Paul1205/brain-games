import type { Lang } from './strings'
import type { GameId } from './stats'

export interface Guide {
  goal: string
  steps: string[]
}

export const GUIDES: Record<GameId, Record<Lang, Guide>> = {
  sudoku: {
    en: {
      goal: 'Fill the 9×9 grid so that every row, every column and every 3×3 box contains each digit from 1 to 9 exactly once.',
      steps: [
        'Select an empty square, then tap a number below (or type 1–9 on your keyboard).',
        'Bold numbers are given at the start and cannot be changed.',
        'Use the rule to narrow things down: if a row already has a 5, no other square in that row can be 5. The same goes for columns and boxes.',
        'Good place to start: pick a 3×3 box and a digit it is missing, then check where that digit is blocked by rows and columns. If only one square is left, it goes there.',
        'Not sure yet? Turn on Notes to pencil in the possible digits for a square. Placing a digit removes it from the notes of nearby squares.',
        'Red numbers clash with the rules or the solution. Turn off “Highlight mistakes” for a harder challenge, or use Hint if you are stuck.',
        'Every puzzle has exactly one solution. Keyboard: arrows move, Backspace erases, N toggles notes.',
      ],
    },
    ro: {
      goal: 'Completează grila de 9×9 astfel încât fiecare rând, fiecare coloană și fiecare pătrat de 3×3 să conțină cifrele de la 1 la 9, fiecare o singură dată.',
      steps: [
        'Alege o căsuță goală, apoi apasă o cifră de mai jos (sau tastează 1–9).',
        'Cifrele îngroșate sunt date de la început și nu pot fi schimbate.',
        'Folosește regula ca să elimini variante: dacă un rând are deja un 5, nicio altă căsuță din rândul acela nu poate fi 5. La fel pentru coloane și pătrate.',
        'Un început bun: alege un pătrat de 3×3 și o cifră care îi lipsește, apoi vezi unde e blocată cifra de rânduri și coloane. Dacă rămâne o singură căsuță liberă, acolo e locul ei.',
        'Nu ești sigur? Pornește Notițele ca să scrii cu creionul cifrele posibile într-o căsuță. Când pui o cifră, ea dispare din notițele căsuțelor vecine.',
        'Cifrele roșii încalcă regulile sau soluția. Oprește „Evidențiază greșelile” pentru o provocare mai grea, sau folosește Indiciu dacă te-ai blocat.',
        'Fiecare puzzle are o singură soluție. Tastatură: săgețile mută, Backspace șterge, N pornește/oprește notițele.',
      ],
    },
  },
  crossword: {
    en: {
      goal: 'Fill every white square so each word matches its clue.',
      steps: [
        'Click a square or a clue, then type. The highlighted squares show the current word.',
        'Click the selected square again (or press Space) to switch between across and down. Tab jumps to the next clue.',
        'Correct letters turn green and wrong ones red; when a word is right you jump straight to the next one. Turn off “Check as I type” to solve without help.',
        'Stuck? Reveal a letter or a whole word. Each new puzzle uses different words.',
      ],
    },
    ro: {
      goal: 'Completează fiecare căsuță albă astfel încât cuvintele să se potrivească definițiilor.',
      steps: [
        'Apasă pe o căsuță sau pe o definiție, apoi scrie. Căsuțele evidențiate arată cuvântul curent.',
        'Apasă din nou pe căsuța selectată (sau Spațiu) ca să treci între orizontal și vertical. Tab sare la definiția următoare.',
        'Cuvintele se scriu fără diacritice, ca în rebusurile obișnuite (de exemplu, ȘAH se scrie SAH).',
        'Literele corecte se fac verzi, iar cele greșite roșii; când un cuvânt e corect, treci direct la următorul. Oprește „Verifică pe loc” ca să rezolvi fără ajutor. Te-ai blocat? Arată o literă sau un cuvânt.',
      ],
    },
  },
  mini: {
    en: {
      goal: 'Fill the small, packed grid: every letter belongs to one word across and one word down.',
      steps: [
        'Tap a square, then type. The clue for the highlighted word is shown above the grid; tap it (or the selected square) to switch between across and down.',
        'Use ‹ and › next to the clue, or Tab, to move between clues. On phones, type on the keyboard under the grid.',
        'Correct letters turn green and wrong ones red; when a word is right you jump straight to the next one. Turn off “Check as I type” for a harder solve.',
        'Stuck? Reveal a letter or a word. There is a new Daily Mini every day.',
      ],
    },
    ro: {
      goal: 'Completează grila mică și plină: fiecare literă face parte dintr-un cuvânt orizontal și unul vertical.',
      steps: [
        'Apasă pe o căsuță, apoi scrie. Definiția cuvântului evidențiat apare deasupra grilei; apasă pe ea (sau pe căsuța selectată) ca să treci între orizontal și vertical.',
        'Folosește ‹ și › de lângă definiție, sau Tab, ca să treci de la o definiție la alta. Pe telefon, scrie cu tastatura de sub grilă.',
        'Cuvintele se scriu fără diacritice (de exemplu, ȘASE se scrie SASE). Literele corecte se fac verzi, iar cele greșite roșii; când un cuvânt e corect, treci direct la următorul.',
        'Te-ai blocat? Arată o literă sau un cuvânt. În fiecare zi ai un nou Rebus mini al zilei.',
      ],
    },
  },
  trivia: {
    en: {
      goal: 'Answer multiple-choice questions before the timer runs out: ten a round, or five in Daily Trivia.',
      steps: [
        'Each correct answer is worth 100 points, plus up to 100 more for answering quickly.',
        'Three or more correct answers in a row multiply your points by 1.5.',
        'Pick a category, or “Mixed bag” for a bit of everything.',
        'Daily Trivia asks everyone the same five questions each day, one from each of five categories, and you get one go.',
      ],
    },
    ro: {
      goal: 'Răspunde la întrebări cu variante înainte să expire timpul: zece într-o rundă sau cinci la Trivia zilei.',
      steps: [
        'Fiecare răspuns corect valorează 100 de puncte, plus până la 100 în plus dacă răspunzi repede.',
        'Trei sau mai multe răspunsuri corecte la rând îți înmulțesc punctele cu 1,5.',
        'Alege o categorie sau „Amestec” pentru câte puțin din toate.',
        'Trivia zilei pune tuturor aceleași cinci întrebări în fiecare zi, câte una din cinci categorii, și ai o singură încercare.',
      ],
    },
  },
  facts: {
    en: {
      goal: 'Decide whether each statement is a true fact or a popular myth.',
      steps: [
        'Tap Fact or Fiction. After each answer you get a short explanation of what is really true.',
        'A round has ten cards. Can you get them all right?',
      ],
    },
    ro: {
      goal: 'Decide dacă fiecare afirmație este adevărată sau doar un mit popular.',
      steps: [
        'Apasă Adevăr sau Mit. După fiecare răspuns primești o scurtă explicație despre ce este adevărat.',
        'O rundă are zece cartonașe. Le nimerești pe toate?',
      ],
    },
  },
  scramble: {
    en: {
      goal: 'Rearrange the letters to find the hidden word.',
      steps: [
        'Type your answer and press Enter. Each word is worth 10 points.',
        'Showing the clue costs 2 points, and so does each revealed letter.',
        'Daily Scramble gives everyone the same five words each day, shortest first. Your score and the squares you share show which words needed help.',
      ],
    },
    ro: {
      goal: 'Rearanjează literele ca să găsești cuvântul ascuns.',
      steps: [
        'Scrie răspunsul și apasă Enter. Fiecare cuvânt valorează 10 puncte. Cuvintele se scriu fără diacritice.',
        'Indiciul costă 2 puncte, la fel și fiecare literă dezvăluită.',
        'Anagrama zilei le dă tuturor aceleași cinci cuvinte în fiecare zi, de la cel mai scurt. Scorul și pătratele pe care le distribui arată la ce cuvinte ai avut nevoie de ajutor.',
      ],
    },
  },
}
