export type Category = 'Science' | 'Geography' | 'History' | 'Arts & Literature' | 'Sports' | 'General'

export interface Question {
  category: Category
  question: string
  /** First entry is the correct answer; the UI shuffles them. */
  answers: [string, string, string, string]
  note?: string
}

export const CATEGORIES: Category[] = ['Science', 'Geography', 'History', 'Arts & Literature', 'Sports', 'General']

export const QUESTIONS: Question[] = [
  // Science
  { category: 'Science', question: 'What is the chemical symbol for gold?', answers: ['Au', 'Ag', 'Gd', 'Go'], note: 'From the Latin "aurum".' },
  { category: 'Science', question: 'Which planet has the most confirmed moons?', answers: ['Saturn', 'Jupiter', 'Uranus', 'Neptune'], note: 'Saturn passed 270 confirmed moons in 2025.' },
  { category: 'Science', question: 'What is the hardest naturally occurring mineral?', answers: ['Diamond', 'Quartz', 'Topaz', 'Corundum'] },
  { category: 'Science', question: 'Which organelle produces most of a cell\'s ATP?', answers: ['Mitochondrion', 'Nucleus', 'Ribosome', 'Golgi apparatus'] },
  { category: 'Science', question: 'Roughly how fast does light travel in a vacuum?', answers: ['300,000 km/s', '30,000 km/s', '3,000,000 km/s', '343 m/s'], note: 'Exactly 299,792.458 km/s. 343 m/s is the speed of sound in air.' },
  { category: 'Science', question: 'What is the most abundant gas in Earth\'s atmosphere?', answers: ['Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon'], note: 'About 78% nitrogen, 21% oxygen.' },
  { category: 'Science', question: 'How many bones are in the typical adult human body?', answers: ['206', '186', '226', '256'] },
  { category: 'Science', question: 'Which element has atomic number 1?', answers: ['Hydrogen', 'Helium', 'Lithium', 'Carbon'] },
  { category: 'Science', question: 'Who developed the general theory of relativity?', answers: ['Albert Einstein', 'Isaac Newton', 'Niels Bohr', 'Max Planck'], note: 'Published in 1915.' },
  { category: 'Science', question: 'What is the pH of pure water at 25 °C?', answers: ['7', '0', '1', '14'] },
  { category: 'Science', question: 'What is the largest organ of the human body?', answers: ['Skin', 'Liver', 'Brain', 'Lungs'] },
  { category: 'Science', question: 'Which red-cell blood type is the universal donor?', answers: ['O negative', 'AB positive', 'A negative', 'B positive'] },
  { category: 'Science', question: 'Which gas do plants take in for photosynthesis?', answers: ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Hydrogen'] },
  { category: 'Science', question: 'What is the smallest planet in our solar system?', answers: ['Mercury', 'Mars', 'Venus', 'Pluto'], note: 'Pluto was reclassified as a dwarf planet in 2006.' },
  { category: 'Science', question: 'What is the hottest planet in our solar system?', answers: ['Venus', 'Mercury', 'Mars', 'Jupiter'], note: 'Its thick CO₂ atmosphere traps heat; surface ≈ 465 °C.' },

  // Geography
  { category: 'Geography', question: 'What is the capital of Australia?', answers: ['Canberra', 'Sydney', 'Melbourne', 'Perth'] },
  { category: 'Geography', question: 'Which is the largest ocean on Earth?', answers: ['Pacific', 'Atlantic', 'Indian', 'Arctic'] },
  { category: 'Geography', question: 'Which country is the largest by land area?', answers: ['Russia', 'Canada', 'China', 'United States'] },
  { category: 'Geography', question: 'What is the capital of Canada?', answers: ['Ottawa', 'Toronto', 'Montreal', 'Vancouver'] },
  { category: 'Geography', question: 'Mount Everest lies on the border between Nepal and which country?', answers: ['China', 'India', 'Bhutan', 'Pakistan'], note: 'Specifically, the Tibet Autonomous Region of China.' },
  { category: 'Geography', question: 'What is the smallest country in the world by area?', answers: ['Vatican City', 'Monaco', 'San Marino', 'Liechtenstein'] },
  { category: 'Geography', question: 'On which continent is the Sahara Desert?', answers: ['Africa', 'Asia', 'Australia', 'South America'] },
  { category: 'Geography', question: 'What is the capital of Brazil?', answers: ['Brasília', 'Rio de Janeiro', 'São Paulo', 'Salvador'], note: 'Brasília replaced Rio de Janeiro as capital in 1960.' },
  { category: 'Geography', question: 'Which US state is the largest by area?', answers: ['Alaska', 'Texas', 'California', 'Montana'] },
  { category: 'Geography', question: 'The Atacama Desert is mainly in which country?', answers: ['Chile', 'Mexico', 'Egypt', 'Mongolia'] },
  { category: 'Geography', question: 'Which river flows through Baghdad?', answers: ['Tigris', 'Euphrates', 'Jordan', 'Indus'] },
  { category: 'Geography', question: 'Which strait separates Europe from Africa at the Mediterranean\'s western end?', answers: ['Strait of Gibraltar', 'Bosporus', 'Strait of Hormuz', 'Strait of Messina'] },
  { category: 'Geography', question: 'What is the capital of New Zealand?', answers: ['Wellington', 'Auckland', 'Christchurch', 'Queenstown'] },
  { category: 'Geography', question: 'Which country has the most people?', answers: ['India', 'China', 'United States', 'Indonesia'], note: 'India overtook China in 2023 per UN estimates.' },
  { category: 'Geography', question: 'Which is the highest mountain in Africa?', answers: ['Kilimanjaro', 'Mount Kenya', 'Atlas', 'Table Mountain'] },

  // History
  { category: 'History', question: 'In what year did World War II end?', answers: ['1945', '1944', '1946', '1939'] },
  { category: 'History', question: 'Who was the first President of the United States?', answers: ['George Washington', 'John Adams', 'Thomas Jefferson', 'Benjamin Franklin'] },
  { category: 'History', question: 'In what year did the Berlin Wall fall?', answers: ['1989', '1991', '1985', '1961'], note: '1961 is when it was built.' },
  { category: 'History', question: 'Who was the first person to walk on the Moon?', answers: ['Neil Armstrong', 'Buzz Aldrin', 'Yuri Gagarin', 'Michael Collins'], note: 'Apollo 11, July 1969.' },
  { category: 'History', question: 'Which of the Seven Wonders of the Ancient World still stands?', answers: ['Great Pyramid of Giza', 'Colossus of Rhodes', 'Lighthouse of Alexandria', 'Hanging Gardens of Babylon'] },
  { category: 'History', question: 'In what year was Magna Carta sealed?', answers: ['1215', '1066', '1415', '1314'] },
  { category: 'History', question: 'Which ocean liner sank on its maiden voyage in 1912?', answers: ['Titanic', 'Lusitania', 'Britannic', 'Queen Mary'] },
  { category: 'History', question: 'Who was the first Roman emperor?', answers: ['Augustus', 'Julius Caesar', 'Nero', 'Caligula'], note: 'Julius Caesar was dictator, never emperor.' },
  { category: 'History', question: 'In what year did Columbus first reach the Americas?', answers: ['1492', '1498', '1500', '1453'] },
  { category: 'History', question: 'Which civilization built Machu Picchu?', answers: ['Inca', 'Aztec', 'Maya', 'Olmec'] },
  { category: 'History', question: 'In what year did the French Revolution begin?', answers: ['1789', '1776', '1815', '1799'] },
  { category: 'History', question: 'Who was British Prime Minister for most of World War II?', answers: ['Winston Churchill', 'Neville Chamberlain', 'Clement Attlee', 'Anthony Eden'] },
  { category: 'History', question: 'Which country gave the Statue of Liberty to the United States?', answers: ['France', 'United Kingdom', 'Spain', 'Italy'] },
  { category: 'History', question: 'Who was the first person to travel into space?', answers: ['Yuri Gagarin', 'Alan Shepard', 'John Glenn', 'Valentina Tereshkova'], note: 'Vostok 1, 12 April 1961.' },
  { category: 'History', question: 'Which empire was ruled by Suleiman the Magnificent?', answers: ['Ottoman', 'Persian', 'Mughal', 'Byzantine'] },

  // Arts & Literature
  { category: 'Arts & Literature', question: 'Who wrote "Pride and Prejudice"?', answers: ['Jane Austen', 'Charlotte Brontë', 'Mary Shelley', 'George Eliot'] },
  { category: 'Arts & Literature', question: 'Who painted the Mona Lisa?', answers: ['Leonardo da Vinci', 'Michelangelo', 'Raphael', 'Titian'] },
  { category: 'Arts & Literature', question: 'Who wrote "Nineteen Eighty-Four"?', answers: ['George Orwell', 'Aldous Huxley', 'Ray Bradbury', 'H. G. Wells'] },
  { category: 'Arts & Literature', question: 'Who composed "The Four Seasons"?', answers: ['Antonio Vivaldi', 'J. S. Bach', 'Mozart', 'Handel'] },
  { category: 'Arts & Literature', question: 'Who painted "The Starry Night"?', answers: ['Vincent van Gogh', 'Claude Monet', 'Paul Cézanne', 'Edvard Munch'] },
  { category: 'Arts & Literature', question: 'Who wrote "One Hundred Years of Solitude"?', answers: ['Gabriel García Márquez', 'Jorge Luis Borges', 'Isabel Allende', 'Mario Vargas Llosa'] },
  { category: 'Arts & Literature', question: 'In which Shakespeare play does "To be, or not to be" appear?', answers: ['Hamlet', 'Macbeth', 'King Lear', 'Othello'] },
  { category: 'Arts & Literature', question: 'Who painted the ceiling of the Sistine Chapel?', answers: ['Michelangelo', 'Raphael', 'Botticelli', 'Caravaggio'] },
  { category: 'Arts & Literature', question: 'Who wrote "Moby-Dick"?', answers: ['Herman Melville', 'Mark Twain', 'Nathaniel Hawthorne', 'Jack London'] },
  { category: 'Arts & Literature', question: 'How many symphonies did Beethoven complete?', answers: ['9', '5', '7', '12'] },
  { category: 'Arts & Literature', question: 'Which ancient poet is traditionally credited with "The Odyssey"?', answers: ['Homer', 'Virgil', 'Ovid', 'Sophocles'] },
  { category: 'Arts & Literature', question: 'Who painted "Guernica"?', answers: ['Pablo Picasso', 'Salvador Dalí', 'Joan Miró', 'Francisco Goya'] },
  { category: 'Arts & Literature', question: 'Who wrote "Don Quixote"?', answers: ['Miguel de Cervantes', 'Lope de Vega', 'Dante Alighieri', 'Federico García Lorca'] },
  { category: 'Arts & Literature', question: 'Which author created Sherlock Holmes?', answers: ['Arthur Conan Doyle', 'Agatha Christie', 'Edgar Allan Poe', 'Wilkie Collins'] },

  // Sports
  { category: 'Sports', question: 'How many players does each team have on the field in soccer?', answers: ['11', '10', '9', '12'] },
  { category: 'Sports', question: 'How many rings are on the Olympic flag?', answers: ['5', '4', '6', '7'] },
  { category: 'Sports', question: 'Which country has won the most men\'s FIFA World Cups?', answers: ['Brazil', 'Germany', 'Italy', 'Argentina'], note: 'Brazil has five titles.' },
  { category: 'Sports', question: 'Which Grand Slam tennis tournament is played on clay?', answers: ['French Open', 'Wimbledon', 'US Open', 'Australian Open'] },
  { category: 'Sports', question: 'How long is a marathon?', answers: ['42.195 km', '40 km', '26.2 km', '50 km'], note: '42.195 km is 26.2 miles.' },
  { category: 'Sports', question: 'What is the maximum break in standard snooker?', answers: ['147', '155', '100', '180'], note: '180 is the maximum three-dart score in darts.' },
  { category: 'Sports', question: 'How many holes are played in a standard round of golf?', answers: ['18', '9', '12', '21'] },
  { category: 'Sports', question: 'Where were the first modern Olympic Games held in 1896?', answers: ['Athens', 'Paris', 'London', 'Rome'] },
  { category: 'Sports', question: 'How many points is a touchdown worth in American football?', answers: ['6', '7', '3', '5'] },
  { category: 'Sports', question: 'In which sport is the Stanley Cup awarded?', answers: ['Ice hockey', 'Baseball', 'Basketball', 'American football'] },
  { category: 'Sports', question: 'How many players are on the court per team in basketball?', answers: ['5', '6', '7', '4'] },

  // General
  { category: 'General', question: 'Which of these is NOT a primary color of light?', answers: ['Yellow', 'Red', 'Green', 'Blue'] },
  { category: 'General', question: 'What is the largest animal ever known to have lived?', answers: ['Blue whale', 'Argentinosaurus', 'African elephant', 'Megalodon'] },
  { category: 'General', question: 'What is the fastest land animal?', answers: ['Cheetah', 'Pronghorn', 'Lion', 'Greyhound'] },
  { category: 'General', question: 'How many days are in a leap year?', answers: ['366', '365', '364', '367'] },
  { category: 'General', question: 'What is the currency of Japan?', answers: ['Yen', 'Won', 'Yuan', 'Ringgit'] },
  { category: 'General', question: 'How many minutes are in a day?', answers: ['1,440', '1,200', '3,600', '1,000'] },
  { category: 'General', question: 'Which language has the most native speakers?', answers: ['Mandarin Chinese', 'English', 'Spanish', 'Hindi'] },
  { category: 'General', question: 'How many sides does a hexagon have?', answers: ['6', '5', '7', '8'] },
  { category: 'General', question: 'Which is the only mammal capable of true, sustained flight?', answers: ['Bat', 'Flying squirrel', 'Sugar glider', 'Colugo'], note: 'The others glide.' },
  { category: 'General', question: 'What is the freezing point of water in Fahrenheit?', answers: ['32 °F', '0 °F', '100 °F', '212 °F'] },
]
