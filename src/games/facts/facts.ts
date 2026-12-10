export interface FactCard {
  statement: string
  isFact: boolean
  explanation: string
}

export const FACT_CARDS: FactCard[] = [
  // Facts
  { statement: 'Octopuses have three hearts.', isFact: true, explanation: 'Two pump blood through the gills; the third pumps it to the rest of the body.' },
  { statement: 'Botanically, bananas are berries but strawberries are not.', isFact: true, explanation: 'A berry develops from a single ovary. A strawberry\'s "seeds" are actually its fruits (achenes).' },
  { statement: 'Wombats produce cube-shaped droppings.', isFact: true, explanation: 'Varying elasticity in the wombat\'s intestinal wall shapes the faeces into cubes.' },
  { statement: 'A day on Venus is longer than a year on Venus.', isFact: true, explanation: 'Venus takes about 243 Earth days to rotate once but only about 225 days to orbit the Sun.' },
  { statement: 'Sharks have existed longer than trees.', isFact: true, explanation: 'Shark-like fish date back roughly 450 million years; the first trees appeared around 385–390 million years ago.' },
  { statement: 'The University of Oxford is older than the Aztec capital Tenochtitlan.', isFact: true, explanation: 'Teaching at Oxford existed by 1096; Tenochtitlan was founded around 1325.' },
  { statement: 'Cleopatra lived closer in time to the Moon landing than to the building of the Great Pyramid.', isFact: true, explanation: 'The Great Pyramid dates to about 2560 BC — roughly 2,500 years before Cleopatra (died 30 BC). The Moon landing came about 2,000 years after her.' },
  { statement: 'A group of flamingos is called a "flamboyance".', isFact: true, explanation: 'It is the most commonly cited collective noun for flamingos.' },
  { statement: 'The shortest recorded war lasted less than an hour.', isFact: true, explanation: 'The Anglo-Zanzibar War of 1896 lasted roughly 38–45 minutes.' },
  { statement: "Scotland's national animal is the unicorn.", isFact: true, explanation: 'The unicorn has been a Scottish heraldic symbol since the 1300s.' },
  { statement: 'Venus is hotter than Mercury, even though Mercury is closer to the Sun.', isFact: true, explanation: "Venus's dense carbon-dioxide atmosphere creates a runaway greenhouse effect (≈465 °C at the surface)." },
  { statement: 'Water expands when it freezes.', isFact: true, explanation: 'Ice is about 9% less dense than liquid water, which is why it floats.' },
  { statement: "Koalas have fingerprints that closely resemble humans'.", isFact: true, explanation: 'They are similar enough that they could, in principle, confuse a forensic examiner.' },
  { statement: 'There are more possible games of chess than atoms in the observable universe.', isFact: true, explanation: "Claude Shannon estimated ~10¹²⁰ possible games, versus roughly 10⁸⁰ atoms." },
  { statement: 'The Eiffel Tower is slightly taller in summer than in winter.', isFact: true, explanation: 'Thermal expansion of the iron can raise its height by up to about 15 cm on hot days.' },
  { statement: 'Honey can stay edible for thousands of years.', isFact: true, explanation: 'Its low water content and acidity inhibit microbes; pots of honey have been found in ancient Egyptian tombs.' },
  { statement: 'Sea otters sometimes hold paws while they sleep.', isFact: true, explanation: 'It helps keep them from drifting apart while floating.' },
  { statement: 'Bananas are naturally slightly radioactive.', isFact: true, explanation: 'They contain potassium, a small fraction of which is the radioactive isotope potassium-40 — harmless at dietary levels.' },
  { statement: 'Light from the Sun takes about eight minutes to reach Earth.', isFact: true, explanation: 'At ~150 million km, sunlight takes about 8 minutes 20 seconds.' },
  { statement: 'Your body contains more bacterial cells than human cells — by about ten to one.', isFact: false, explanation: 'The 10:1 figure is an old overestimate. A 2016 analysis put the ratio at roughly 1:1.' },

  // Fiction (common myths)
  { statement: 'Goldfish have a memory span of only three seconds.', isFact: false, explanation: 'Goldfish can remember things for months and can be trained to respond to cues.' },
  { statement: 'The Great Wall of China is visible from the Moon with the naked eye.', isFact: false, explanation: "It's far too narrow. Even from low Earth orbit it is very hard to see unaided." },
  { statement: 'Humans only use 10% of their brains.', isFact: false, explanation: 'Brain imaging shows activity throughout virtually the whole brain over the course of a day.' },
  { statement: 'Lightning never strikes the same place twice.', isFact: false, explanation: 'Tall structures are hit repeatedly — the Empire State Building is struck around 20 times a year.' },
  { statement: 'Bulls are enraged by the colour red.', isFact: false, explanation: "Cattle are red-green colour-blind. The bull reacts to the cape's movement." },
  { statement: 'Napoleon Bonaparte was unusually short.', isFact: false, explanation: 'He was about 1.69 m (5 ft 7 in), around average for a Frenchman of his time. Confusion between French and English inches fed the myth.' },
  { statement: 'Bats are blind.', isFact: false, explanation: 'All bats can see; many species also use echolocation.' },
  { statement: 'Viking warriors wore horned helmets.', isFact: false, explanation: 'No horned Viking battle helmet has been found. The image was popularised by 19th-century costume design, notably for Wagner\'s operas.' },
  { statement: 'Different parts of the tongue detect different tastes.', isFact: false, explanation: 'The "tongue map" came from a mistranslation; all taste qualities are detected across the tongue.' },
  { statement: 'Cracking your knuckles causes arthritis.', isFact: false, explanation: 'Studies have found no link between habitual knuckle-cracking and arthritis.' },
  { statement: 'Ostriches bury their heads in the sand when frightened.', isFact: false, explanation: 'They lower their heads to the ground to tend eggs in their nests, or lie flat to hide.' },
  { statement: 'Albert Einstein failed maths at school.', isFact: false, explanation: 'He excelled at maths and had mastered calculus by about age 15.' },
  { statement: 'Shaving makes hair grow back thicker and darker.', isFact: false, explanation: 'Shaving cuts hair at a blunt angle, which can feel coarser, but it does not change thickness, colour or growth rate.' },
  { statement: 'Blood in your veins is blue until it touches oxygen.', isFact: false, explanation: 'Blood is always red; veins look blue because of how light penetrates and reflects off skin.' },
  { statement: 'A penny dropped from the top of the Empire State Building could kill someone.', isFact: false, explanation: 'A penny is light and flat; air resistance caps its speed at a level that would sting, not kill.' },
  { statement: 'Glass is a very slow-flowing liquid, which is why old windows are thicker at the bottom.', isFact: false, explanation: 'Glass is an amorphous solid. Old panes were uneven from manufacturing and often installed thick-side down.' },
  { statement: 'Mount Everest is the tallest mountain on Earth measured from base to peak.', isFact: false, explanation: 'Everest has the highest summit above sea level, but Mauna Kea in Hawaii is taller from base (on the sea floor) to peak — over 10,000 m.' },
  { statement: 'Dogs see only in black and white.', isFact: false, explanation: 'Dogs have two types of colour receptors and see mainly blues and yellows.' },
  { statement: 'Sugar makes children hyperactive.', isFact: false, explanation: 'Double-blind studies have repeatedly found no effect of sugar on children\'s behaviour.' },
  { statement: 'Chameleons change colour mainly to blend into their surroundings.', isFact: false, explanation: 'Colour change is driven mostly by communication, mood and temperature control rather than camouflage.' },
]
