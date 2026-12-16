/* Handlowiec Simulator — dane gry (auta, części, branże, ulepszenia, eventy, osiągnięcia) */
'use strict';

const DATA = {};

/* ---------- AUTA ----------
   fuel: spalanie l/100 km, speed: prędkość dojazdu (km/h), prestige: prestiż, tank: bak (l)
   body: kształt nadwozia do SVG, color: kolor lakieru */
DATA.cars = [
  { id: 'bora',    name: 'VW Bora 1.9 TDI 2001',        price: 0,         fuel: 5.5, speed: 190, prestige: 3,   tank: 55,  body: 'sedan', color: '#2b4f8a', desc: 'Niemiec płakał, jak sprzedawał. 420 tys. przebiegu, z czego 400 tys. prawdziwe.' },
  { id: 'tico',    name: 'Daewoo Tico 0.8',             price: 2500,      fuel: 4.6, speed: 135, prestige: 0,   tank: 30,  body: 'hatch', color: '#c9c9c9', desc: 'Pali mniej niż zapalniczka. Prestiż na poziomie piwnicy.' },
  { id: 'seicento',name: 'Fiat Seicento Sporting',      price: 4500,      fuel: 5.8, speed: 155, prestige: 1,   tank: 35,  body: 'hatch', color: '#d1261f', desc: 'Sporting, bo czerwony. Rajdowiec z osiedla.' },
  { id: 'astra',   name: 'Opel Astra G 1.6',            price: 8000,      fuel: 7.4, speed: 185, prestige: 3,   tank: 52,  body: 'hatch', color: '#8a8f96', desc: 'Korozja gratis. Każdy szwagier umie ją naprawić.' },
  { id: 'passat',  name: 'VW Passat B5 FL 1.9 TDI',     price: 15000,     fuel: 6.0, speed: 200, prestige: 7,   tank: 62,  body: 'wagon', color: '#1d1d1f', desc: 'Passerati. Król parkingu pod kościołem.' },
  { id: 'a4',      name: 'Audi A4 B6 Avant 1.9 TDI',    price: 22000,     fuel: 5.9, speed: 205, prestige: 9,   tank: 70,  body: 'wagon', color: '#3c4048', desc: 'Kombi dla ambitnego handlowca. Czterech pierścieni się nie zapomina.' },
  { id: 'e46',     name: 'BMW E46 320d',                price: 30000,     fuel: 6.4, speed: 220, prestige: 12,  tank: 63,  body: 'sedan', color: '#14306b', desc: 'Kierunkowskazy opcjonalne, bokiem standard.' },
  { id: 'octavia', name: 'Skoda Octavia RS',            price: 60000,     fuel: 7.2, speed: 240, prestige: 15,  tank: 55,  body: 'hatch', color: '#2e8b3e', desc: 'Najszybsza furgonetka handlowca. Zielona, bo musi.' },
  { id: 'a6',      name: 'Audi A6 C6 3.0 TDI quattro',  price: 120000,    fuel: 8.5, speed: 245, prestige: 22,  tank: 80,  body: 'sedan', color: '#55595f', desc: 'Kierownik regionu jeździ takim. Ty też już możesz.' },
  { id: 'm5',      name: 'BMW M5 E60 V10',              price: 300000,    fuel: 15.0,speed: 305, prestige: 34,  tank: 70,  body: 'sedan', color: '#0e1a3d', desc: 'V10 z Formuły 1. Panewki z Allegro.' },
  { id: 'sklasa',  name: 'Mercedes S W221 500',         price: 650000,    fuel: 12.5,speed: 250, prestige: 45,  tank: 90,  body: 'limo',  color: '#111111', desc: 'Klient widzi S-klasę i podpisuje bez czytania.' },
  { id: 'p911',    name: 'Porsche 911 Carrera S',       price: 1500000,   fuel: 11.0,speed: 308, prestige: 58,  tank: 64,  body: 'coupe', color: '#e8c21b', desc: 'Silnik z tyłu, rozsądek też gdzieś z tyłu.' },
  { id: 'rr',      name: 'Range Rover Autobiography',   price: 3000000,   fuel: 13.0,speed: 225, prestige: 66,  tank: 90,  body: 'suv',   color: '#2c3a2f', desc: 'Pół dnia w serwisie, pół dnia w prestiżu.' },
  { id: 'g63',     name: 'Mercedes G63 AMG',            price: 7000000,   fuel: 17.0,speed: 220, prestige: 76,  tank: 100, body: 'suv',   color: '#2a2b2e', desc: 'Kanciak. Nawet sołtys zdejmuje czapkę.' },
  { id: 'bentley', name: 'Bentley Continental GT',      price: 20000000,  fuel: 15.0,speed: 318, prestige: 88,  tank: 90,  body: 'coupe', color: '#0f3d2e', desc: 'Skóra, drewno i W12. Pachnie pieniędzmi.' },
  { id: 'huracan', name: 'Lamborghini Huracán',         price: 60000000,  fuel: 14.0,speed: 325, prestige: 100, tank: 83,  body: 'super', color: '#7ac70c', desc: 'Jak przejedziesz przez Wikielec, to ludzie gadają do Wielkanocy.' },
  { id: 'phantom', name: 'Rolls-Royce Phantom',         price: 180000000, fuel: 15.0,speed: 250, prestige: 125, tank: 100, body: 'limo',  color: '#e8e4dc', desc: 'Parasol w drzwiach. Szofer opcjonalny.' },
  { id: 'chiron',  name: 'Bugatti Chiron',              price: 600000000, fuel: 22.0,speed: 420, prestige: 150, tank: 100, body: 'super', color: '#123a8f', desc: '1500 KM. Na prostej do Iławy dojedziesz zanim wyjedziesz.' },
  { id: 'polonez', name: 'Złoty Polonez Caro Plus',     price: 2500000000,fuel: 10.0,speed: 160, prestige: 220, tank: 70,  body: 'sedan', color: '#d4af37', desc: 'Legenda. Pokryty 24-karatowym złotem. Nadal nie odpala na mrozie.' }
];

/* ---------- CZĘŚCI TUNINGOWE ----------
   cat: normal | wies | ultra; slot: jedno miejsce na auto (nowa część zastępuje starą)
   fx: fuel (% spalania, ujemne = lepiej), speed (+km/h), prestige, respect (szacunek), risk (% szansy na mandat przy dojeździe) */
DATA.slots = {
  wheels: 'Felgi', tires: 'Opony', susp: 'Zawieszenie', chip: 'Chip', intercooler: 'Intercooler',
  clutch: 'Sprzęgło', exhaust: 'Wydech', intake: 'Dolot', brakes: 'Hamulce', lights: 'Światła',
  windows: 'Szyby', injectors: 'Wtryski', scent: 'Zapach', underglow: 'Podświetlenie', stickers: 'Naklejki',
  spoiler: 'Spojler', roof: 'Dach', horn: 'Klakson', mirror: 'Lusterko', reartext: 'Napis na szybie',
  audio: 'Audio', bumper: 'Zderzak', body: 'Karoseria', engine: 'Silnik', turbo: 'Turbo', wrap: 'Oklejenie',
  hood: 'Maska', nitro: 'Nitro', badge: 'Znaczek', doors: 'Drzwi'
};

DATA.parts = [
  // ===== NORMALNY =====
  { id: 'rim_steel',  cat: 'normal', slot: 'wheels', name: 'Felgi stalowe + kołpaki', price: 300,   fx: { prestige: 0.5 }, desc: 'Kołpaki z Tesco, ale wszystkie cztery takie same.' },
  { id: 'rim_alu17',  cat: 'normal', slot: 'wheels', name: 'Felgi aluminiowe 17"',    price: 2000,  fx: { prestige: 2, speed: 3 }, desc: 'Lekkie, błyszczące, prawie bez krzywizn.' },
  { id: 'rim_bbs',    cat: 'normal', slot: 'wheels', name: 'Felgi BBS 18"',           price: 9000,  fx: { prestige: 5, speed: 5 }, desc: 'Złota siateczka. Klasyk, który nigdy się nie nudzi.' },
  { id: 'rim_forged', cat: 'normal', slot: 'wheels', name: 'Felgi kute 19"',          price: 40000, fx: { prestige: 9, speed: 8 }, desc: 'Czarne, kute, droższe niż twoje auto.' },
  { id: 'tire_budget',cat: 'normal', slot: 'tires',  name: 'Opony bieżnikowane',      price: 200,   fx: { fuel: 2, speed: 1 }, desc: 'Gumy z odzysku. Trzymają się drogi... czasami.' },
  { id: 'tire_prem',  cat: 'normal', slot: 'tires',  name: 'Opony letnie premium',    price: 1500,  fx: { fuel: -3, speed: 5 }, desc: 'Niskie opory toczenia, wysoka pewność siebie.' },
  { id: 'tire_slick', cat: 'normal', slot: 'tires',  name: 'Opony semi-slick',        price: 7000,  fx: { fuel: 2, speed: 12, prestige: 1 }, desc: 'Na tor i na dojazd do klienta w Lubawie.' },
  { id: 'susp_cheap', cat: 'normal', slot: 'susp',   name: 'Gwint budżetowy',         price: 1500,  fx: { speed: 5, prestige: 1 }, desc: 'Niżej, twardziej, plomby wypadają.' },
  { id: 'susp_kw',    cat: 'normal', slot: 'susp',   name: 'Gwint KW V3',             price: 6000,  fx: { speed: 10, prestige: 3 }, desc: 'Regulowane wszystko. Nawet humor.' },
  { id: 'chip1',      cat: 'normal', slot: 'chip',   name: 'Chip Stage 1',            price: 1000,  fx: { fuel: -6, speed: 10 }, desc: '+30 KM i mniej spala. Pan Mirek wgrał w garażu.' },
  { id: 'chip2',      cat: 'normal', slot: 'chip',   name: 'Chip Stage 2',            price: 4500,  fx: { fuel: -3, speed: 20, prestige: 1 }, desc: 'Kopci jak lokomotywa, ale jedzie jak marzenie.' },
  { id: 'chip3',      cat: 'normal', slot: 'chip',   name: 'Chip Stage 3',            price: 16000, fx: { fuel: 6, speed: 35, prestige: 3 }, desc: 'Większa turbina, większe ego, większe spalanie.' },
  { id: 'ic_fmic',    cat: 'normal', slot: 'intercooler', name: 'Intercooler FMIC',   price: 2500,  fx: { speed: 8, fuel: -1 }, desc: 'Wielki aluminiowy grill za zderzakiem. Widać z kilometra.' },
  { id: 'dmf_new',    cat: 'normal', slot: 'clutch', name: 'Dwumasa (nowa)',          price: 3500,  fx: { fuel: -3, speed: 2, prestige: 1 }, desc: 'W końcu nie klekocze na wolnych obrotach.' },
  { id: 'smf',        cat: 'normal', slot: 'clutch', name: 'Jednomasa z kitu',        price: 1500,  fx: { speed: 4, prestige: -1 }, desc: 'Wibracje masują plecy. Darmowe SPA.' },
  { id: 'exh_remus',  cat: 'normal', slot: 'exhaust',name: 'Wydech sportowy',         price: 4000,  fx: { speed: 4, prestige: 3 }, desc: 'Dwie końcówki, przyjemny bulgot.' },
  { id: 'exh_dp',     cat: 'normal', slot: 'exhaust',name: 'Downpipe + wydech 3"',    price: 7000,  fx: { speed: 9, prestige: 2, fuel: -1 }, desc: 'Oddycha jak po rzuceniu fajek.' },
  { id: 'intake_cone',cat: 'normal', slot: 'intake', name: 'Filtr stożkowy',          price: 300,   fx: { speed: 2 }, desc: 'Syczy przy każdym gazie. +5 KM w głowie.' },
  { id: 'brk_brembo', cat: 'normal', slot: 'brakes', name: 'Hamulce Brembo',          price: 9000,  fx: { speed: 5, prestige: 4 }, desc: 'Czerwone zaciski. Hamujesz z klasą.' },
  { id: 'lights_led', cat: 'normal', slot: 'lights', name: 'Lampy LED soczewkowe',    price: 3000,  fx: { prestige: 3 }, desc: 'Widzisz klienta zanim on zobaczy ciebie.' },
  { id: 'win_tint',   cat: 'normal', slot: 'windows',name: 'Przyciemniane szyby (legalne)', price: 800, fx: { prestige: 1 }, desc: 'Homologacja jest. Klimat też.' },
  { id: 'inj_regen',  cat: 'normal', slot: 'injectors', name: 'Regenerowane wtryski', price: 2200,  fx: { fuel: -9, speed: 2 }, desc: 'Pompowtryski po regeneracji. Spala jak rower.' },

  // ===== WIEŚ =====
  { id: 'w_springs',  cat: 'wies', slot: 'susp',     name: 'Cięte sprężyny',          price: 50,    fx: { respect: 8, risk: 3, speed: -3 }, desc: 'Szlifierka, 10 minut i nisko jak u Niemca. Progi zwalniające to wrogowie.' },
  { id: 'w_tree1',    cat: 'wies', slot: 'scent',    name: 'Choinka zapachowa „Wanilia”', price: 10, fx: { respect: 1, risk: 0.2 }, desc: 'Klasyk. Folia zostaje na choince, żeby starczyło na dłużej.' },
  { id: 'w_tree5',    cat: 'wies', slot: 'scent',    name: 'Pięć choinek naraz',      price: 50,    fx: { respect: 4, risk: 1 }, desc: 'Wanilia, Black Ice, Truskawka, Nowe Auto i Pina Colada. Klient mdleje, ale szanuje.' },
  { id: 'w_led',      cat: 'wies', slot: 'underglow',name: 'LED pod autem',           price: 400,   fx: { respect: 6, risk: 3 }, desc: 'Fioletowa poświata pod Borą. Policja też lubi kolory.' },
  { id: 'w_pipe',     cat: 'wies', slot: 'exhaust',  name: 'Prosta rura',             price: 200,   fx: { respect: 10, risk: 5, speed: 1 }, desc: 'Tłumik wyrzucony do rowu. Cała wieś wie, że jedziesz.' },
  { id: 'w_jdm',      cat: 'wies', slot: 'stickers', name: 'Naklejki JDM',            price: 80,    fx: { respect: 4, risk: 0.5 }, desc: 'Japońskie krzaczki na niemieckim aucie. Nikt nie wie, co znaczą.' },
  { id: 'w_spoiler',  cat: 'wies', slot: 'spoiler',  name: 'Spojler od innego auta',  price: 150,   fx: { respect: 7, risk: 2, speed: -2 }, desc: 'Od Golfa III, w innym kolorze. Przykręcony na wkręty do drewna.' },
  { id: 'w_tape',     cat: 'wies', slot: 'roof',     name: 'Szyberdach z taśmy',      price: 60,    fx: { respect: 5, risk: 2, fuel: 3 }, desc: 'Srebrna taśma, folia i wiara. Przy deszczu masz basen.' },
  { id: 'w_horn',     cat: 'wies', slot: 'horn',     name: 'Klakson „La Cucaracha”',  price: 120,   fx: { respect: 5, risk: 2 }, desc: 'Pod kościołem robi największe wrażenie.' },
  { id: 'w_blacktint',cat: 'wies', slot: 'windows',  name: 'Szyby na czarno 5%',      price: 250,   fx: { respect: 6, risk: 4, prestige: -1 }, desc: 'W środku nic nie widać. Na zewnątrz też.' },
  { id: 'w_dice',     cat: 'wies', slot: 'mirror',   name: 'Kostki pluszowe na lusterku', price: 30, fx: { respect: 2, risk: 0.3 }, desc: 'Puszyste, puszysto-różowe. Szczęście gwarantowane.' },
  { id: 'w_goldcaps', cat: 'wies', slot: 'wheels',   name: 'Złote kołpaki z bazaru',  price: 100,   fx: { respect: 4, risk: 1, prestige: -1 }, desc: 'Prawie jak felgi. Z daleka. W nocy.' },
  { id: 'w_blue',     cat: 'wies', slot: 'lights',   name: 'Niebieskie żarówki „xenon”', price: 90, fx: { respect: 5, risk: 4 }, desc: 'Świecą na niebiesko i na nic więcej.' },
  { id: 'w_tdi',      cat: 'wies', slot: 'reartext', name: 'Napis „TDI POWER” na szybie', price: 40, fx: { respect: 3, risk: 0.3 }, desc: 'Żeby nikt nie miał wątpliwości.' },
  { id: 'w_sub',      cat: 'wies', slot: 'audio',    name: 'Subwoofer 12" w bagażniku', price: 900, fx: { respect: 9, risk: 3, fuel: 2 }, desc: 'Lusterka drgają, sąsiedzi też.' },
  { id: 'w_zipties',  cat: 'wies', slot: 'bumper',   name: 'Zderzak na trytytkach',   price: 20,    fx: { respect: 4, risk: 2 }, desc: 'Trzyma lepiej niż fabryczne zaczepy. Podobno.' },

  // ===== ULTRA =====
  { id: 'u_widebody', cat: 'ultra', slot: 'body',    name: 'Bodykit Widebody',        price: 250000,   fx: { prestige: 25, speed: 6, respect: 5 }, desc: 'Poszerzenia na nitach. Szerszy niż brama do stodoły.' },
  { id: 'u_2jz',      cat: 'ultra', slot: 'engine',  name: 'Swap silnika 2JZ',        price: 600000,   fx: { speed: 60, prestige: 12, fuel: 20 }, desc: 'Japońska legenda w niemieckiej budzie.' },
  { id: 'u_v8',       cat: 'ultra', slot: 'engine',  name: 'Swap V8 5.0',             price: 1500000,  fx: { speed: 85, prestige: 20, fuel: 35 }, desc: 'Amerykański bulgot pod Iławą.' },
  { id: 'u_ev',       cat: 'ultra', slot: 'engine',  name: 'Swap elektryczny',        price: 5000000,  fx: { speed: 70, prestige: 25, fuel: -65 }, desc: 'Prąd z dachu stodoły. Cisza jak w kościele.' },
  { id: 'u_turbo',    cat: 'ultra', slot: 'turbo',   name: 'Turbo Garrett GT35',      price: 400000,   fx: { speed: 45, prestige: 8, fuel: 10 }, desc: 'Psssst! Wszyscy słyszą wastegate.' },
  { id: 'u_twin',     cat: 'ultra', slot: 'turbo',   name: 'Twin-turbo',              price: 2000000,  fx: { speed: 95, prestige: 18, fuel: 15 }, desc: 'Dwie turbiny. Bo jedna to dla biednych.' },
  { id: 'u_airride',  cat: 'ultra', slot: 'susp',    name: 'Airride z kompresorem',   price: 300000,   fx: { prestige: 20, respect: 10, speed: 5 }, desc: 'Jeden przycisk i leżysz na asfalcie. Drugi i przejedziesz przez pole.' },
  { id: 'u_wrapgold', cat: 'ultra', slot: 'wrap',    name: 'Wrap złoty chrom',        price: 500000,   fx: { prestige: 30, respect: 6, risk: 1 }, desc: 'Oślepia kierowców z naprzeciwka. I klientów.' },
  { id: 'u_wrapmatte',cat: 'ultra', slot: 'wrap',    name: 'Wrap matowa czerń',       price: 150000,   fx: { prestige: 15 }, desc: 'Jak batmobil, tylko z Wikielca.' },
  { id: 'u_rotiform', cat: 'ultra', slot: 'wheels',  name: 'Felgi magnezowe 21"',     price: 1000000,  fx: { prestige: 20, speed: 10 }, desc: 'Lżejsze od piórka, droższe od domu.' },
  { id: 'u_carbon',   cat: 'ultra', slot: 'hood',    name: 'Karbonowa maska',         price: 800000,   fx: { speed: 15, prestige: 10 }, desc: 'Prawdziwy karbon, nie folia z Allegro.' },
  { id: 'u_ceramic',  cat: 'ultra', slot: 'brakes',  name: 'Hamulce ceramiczne',      price: 1200000,  fx: { speed: 10, prestige: 15 }, desc: 'Żółte zaciski. Hamują nawet ceny.' },
  { id: 'u_nitro',    cat: 'ultra', slot: 'nitro',   name: 'Nitro (podtlenek azotu)', price: 3000000,  fx: { speed: 110, fuel: 30, risk: 3, respect: 8 }, desc: 'Płomienie z rury. Jak w filmach, tylko mandat prawdziwy.' },
  { id: 'u_goldbadge',cat: 'ultra', slot: 'badge',   name: 'Złote logo 24K',          price: 10000000, fx: { prestige: 50 }, desc: 'Ważniejsze od silnika.' },
  { id: 'u_lambodoors',cat:'ultra', slot: 'doors',   name: 'Drzwi lambo',             price: 4000000,  fx: { prestige: 35, respect: 10 }, desc: 'Otwierają się do góry. Wysiadasz jak gwiazda.' }
];

DATA.partCats = [
  { id: 'normal', name: 'Normalny', icon: 'wrench', desc: 'Bonusy do spalania i szybkości. Bez ryzyka.' },
  { id: 'wies',   name: 'Wieś',     icon: 'leaf', desc: 'Szacunek na dzielni, ale drogówka też patrzy. Każda część dokłada szansę na mandat.' },
  { id: 'ultra',  name: 'Ultra',    icon: 'diamond', desc: 'Kosmicznie drogie, kosmiczne bonusy.' }
];

/* ---------- BRANŻE ----------
   commission: bazowa prowizja, chance: bazowa szansa umowy, leadCost: cena leada,
   distance: km dojazdu do klienta, expPrestige: oczekiwany prestiż auta, rep: reputacja/umowa,
   reqMoney/reqRep: próg do przebranżowienia dalej (reqRep = ranga Prezes) */
DATA.industries = [
  { id: 'internet', name: 'Internet',          icon: 'globe', commission: 25,      chance: 0.45, leadCost: 2,      distance: 10,  expPrestige: 4,   rep: 1,  reqMoney: 50000,       reqRep: 1500,    fine: 200,
    product: 'światłowód', client: ['Pani Halina z Wikielca', 'Sołtys', 'Pan Zdzisiu spod sklepu', 'Wujek Staszek', 'Proboszcz', 'Kółko Gospodyń Wiejskich'] },
  { id: 'phones',   name: 'Telefony',          icon: 'phone', commission: 120,     chance: 0.38, leadCost: 10,     distance: 15,  expPrestige: 10,  rep: 2,  reqMoney: 2000000,     reqRep: 6000,   fine: 500,
    product: 'abonament z telefonem', client: ['Nastolatek z Iławy', 'Babcia Krysia', 'Pan Rysiek mechanik', 'Licealistka', 'Kierowca TIR-a', 'Pani z poczty'] },
  { id: 'cars',     name: 'Auta używane',      icon: 'car', commission: 900,     chance: 0.30, leadCost: 70,     distance: 30,  expPrestige: 25,  rep: 3,  reqMoney: 100000000,   reqRep: 20000,  fine: 1500,
    product: 'Golf IV od Niemca', client: ['Pan Marek z Ostródy', 'Młody z prawkiem od tygodnia', 'Rolnik po dopłatach', 'Taksówkarz', 'Handlarz konkurencji'] },
  { id: 'estate',   name: 'Nieruchomości',     icon: 'house', commission: 9000,    chance: 0.22, leadCost: 600,    distance: 40,  expPrestige: 45,  rep: 5,  reqMoney: 8000000000,  reqRep: 70000,  fine: 8000,
    product: 'dom z widokiem na jezioro', client: ['Para z Warszawy', 'Deweloper', 'Pan z Anglii po latach', 'Lekarka z Olsztyna', 'Inwestor z Gdańska'] },
  { id: 'yachts',   name: 'Jachty',            icon: 'boat', commission: 120000,  chance: 0.15, leadCost: 8000,   distance: 120, expPrestige: 75,  rep: 8,  reqMoney: 80000000000, reqRep: 160000,  fine: 50000,
    product: 'jacht na Jeziorak', client: ['Biznesmen z Sopotu', 'Piłkarz', 'Szejk na wakacjach w Iławie', 'Celebrytka', 'Prezes spółdzielni'] },
  { id: 'jets',     name: 'Prywatne odrzutowce', icon: 'plane', commission: 2000000, chance: 0.10, leadCost: 150000, distance: 250, expPrestige: 110, rep: 12, reqMoney: Infinity,    reqRep: 350000, fine: 500000,
    product: 'odrzutowiec', client: ['Miliarder z Monako', 'Gwiazda rocka', 'Oligarcha', 'Influencer z 10 mln obserwujących', 'Właściciel sieci dyskontów'] }
];

DATA.REBIRTH_MULT = 1.5;

/* ---------- RANGI ---------- (ułamek reqRep branży) */
DATA.ranks = [
  { name: 'Stażysta',   at: 0,    mult: 1.00 },
  { name: 'Handlowiec', at: 0.10, mult: 1.15 },
  { name: 'Senior',     at: 0.30, mult: 1.35 },
  { name: 'Kierownik',  at: 0.60, mult: 1.60 },
  { name: 'Prezes',     at: 1.00, mult: 2.00 }
];

/* ---------- ULEPSZENIA ---------- */
DATA.upgrades = [
  { id: 'phone',  name: 'Telefon',            icon: 'phone', base: 50,   growth: 2.3,  max: 10, oneTime: false,
    tiers: ['Nokia 3310', 'Siemens C35', 'Motorola RAZR', 'Sony Ericsson K750i', 'Samsung Galaxy S2', 'iPhone 4', 'Huawei z zagranicy', 'Samsung Fold', 'iPhone Pro Max', 'Złoty Vertu', 'Satelitarny z anteną'],
    effect: 'Krótsze rozmowy, więcej odpowiedzi na SMS-y, co 3 poziomy +1 miejsce w skrzynce leadów, +3% prowizji' },
  { id: 'suit',   name: 'Garnitur',           icon: 'suit', base: 80,   growth: 2.4,  max: 12, oneTime: false,
    tiers: ['Dres z bazaru', 'Koszula z komunii', 'Marynarka po tacie', 'Garnitur z Pepco', 'Garnitur z outletu', 'Bossy z wyprzedaży', 'Garnitur Vistula', 'Szyty na miarę', 'Włoski jedwab', 'Garnitur z kamizelką', 'Smoking z muszką', 'Garnitur ze złotą nitką', 'Prezesowski płaszcz'],
    effect: '+4 prestiżu na poziom — liczy się na spotkaniu' },
  { id: 'course', name: 'Kurs sprzedaży',     icon: 'cap', base: 100,  growth: 1.95, max: 20, oneTime: false,
    effect: '+8% szansy w rozmowie na poziom' },
  { id: 'intern', name: 'Stażysta',           icon: 'person', base: 60,   growth: 1.21, max: Infinity, oneTime: false,
    effect: 'Dzwoni sam: +0,2 rozmowy/s. Umowy zespołu dają bazową prowizję.' },
  { id: 'team',   name: 'Handlowiec w zespole', icon: 'people', base: 2500, growth: 1.26, max: Infinity, oneTime: false,
    effect: 'Doświadczony handlowiec: +1,5 rozmowy/s.' },
  { id: 'ads',    name: 'Reklama',            icon: 'megaphone', base: 150,  growth: 1.23, max: Infinity, oneTime: false,
    effect: '+0,4 leada/s (ulotki, Facebook, plakat na przystanku)' },
  { id: 'fuelcard', name: 'Karta paliwowa',   icon: 'card', base: 750,  growth: 1, max: 1, oneTime: true,
    effect: 'Automatycznie tankuje do pełna, gdy bak spadnie poniżej 20%.' },
  { id: 'crm',    name: 'CRM z auto-zakupem leadów', icon: 'cpu', base: 4000, growth: 1, max: 1, oneTime: true,
    effect: 'Automatycznie dokupuje leady, gdy się kończą (wydaje max 10% kasy naraz).' }
];

/* ---------- TYPY LEADÓW ----------
   Wybierasz, do kogo dzwonisz. Typ klienta decyduje, co się liczy na spotkaniu. */
DATA.leadTypes = {
  std:     { name: 'Standard',  value: 1.0, hint: 'Liczy się prestiż auta' },
  wies:    { name: 'Wiejski',   value: 0.8, hint: 'Liczy się szacunek, prestiż mniej' },
  premium: { name: 'Premium',   value: 2.2, hint: 'Prestiż auta albo nic' },
  rush:    { name: 'Pilny',     value: 1.4, hint: 'Liczy się prędkość auta, szybko wygasa' }
};
DATA.leadTemps = {
  cold: { name: 'Zimny',  chance: 0.6 },
  warm: { name: 'Ciepły', chance: 1.0 },
  hot:  { name: 'Gorący', chance: 1.5 }
};
// udział typów leadów w branżach [std, wies, premium, rush]
DATA.leadMix = [[45, 35, 5, 15], [45, 28, 10, 17], [45, 20, 17, 18], [45, 8, 30, 17], [40, 3, 42, 15], [35, 1, 52, 12]];

/* ---------- TEKSTY ROZMÓW ---------- */
DATA.talk = {
  ok: [
    '„Dobra, biorę, tylko niech pan już nie dzwoni.”',
    '„Szwagier mówił, że pan uczciwy. Podpisuję.”',
    '„A rabat będzie? Nie? To i tak biorę.”',
    '„Ładnie pan mówi. Jak ksiądz na kazaniu.”',
    '„Widziałam pana auto pod sklepem. Biorę!”',
    '„No dobra, przekonał mnie pan tym uśmiechem.”',
    '„Pan przyjedzie z umową, kawa będzie.”'
  ],
  fail: [
    '„Nie dzwonić tu więcej!” *rozłączył się*',
    '„A pan z jakiej firmy? Nieważne. Nie.”',
    '„Mąż decyduje. Męża nie ma. Do widzenia.”',
    '„Mam już od szwagra.”',
    '„Jestem w oborze, nie mogę gadać.”',
    '„To pan z tej piramidy finansowej?”',
    '„Proszę wysłać ofertę faksem.”',
    '„Ja tu tylko sprzątam.”',
    '*sygnał zajętości* — od trzech godzin'
  ],
  nofuel: '„Chętnie, niech pan przyjedzie!” — ale bak pusty. Klient poszedł do konkurencji.',
  noleads: 'Nie masz do kogo dzwonić. Kup leady albo wyślij SMS-y.'
};

/* ---------- EVENTY LOSOWE ----------
   cond(ctx) — czy event może wystąpić; run(ctx) — efekt, zwraca tekst wyniku.
   ctx: { s: state, G: Game, ind, st: statystyki auta } */
DATA.events = [
  // --- dobre, ogólne ---
  { id: 'aunt', good: true, title: 'Ciocia na weselu', text: 'Ciocia z Wikielca rozdała twoje wizytówki na weselu. Między oczepinami a tortem.',
    run: c => { const n = 30 + c.s.industry * 10; c.s.leads += n; return `+${n} leadów`; } },
  { id: 'viral', good: true, title: 'Viral na TikToku', text: 'Ktoś nagrał, jak tańczysz przy Borze na stacji. 2 mln wyświetleń.',
    run: c => { c.G.addBuff('leads', 3, 180, 'Viral: leady z reklamy ×3'); c.s.leads += 50; return '+50 leadów, reklama ×3 przez 3 min'; } },
  { id: 'wrongtransfer', good: true, title: 'Pomyłka w przelewie', text: 'Klient dopisał zero do przelewu. Mówi, że „niech zostanie, za fatygę”.',
    run: c => { const m = c.G.commission() * 10; c.s.money += m; c.s.stats.earned += m; return `+${fmtMoney(m)}`; } },
  { id: 'orlen', good: true, title: 'Promocja na stacji', text: 'Paliwo tańsze o 40 gr... a nie, o 40%! Ktoś się pomylił w cenniku.',
    run: c => { c.G.addBuff('fuelprice', 0.6, 240, 'Tanie paliwo −40%'); return 'Paliwo −40% przez 4 min'; } },
  { id: 'brotherinlaw', good: true, title: 'Szwagier z kanistrem', text: 'Szwagier wpadł z kanistrem „z pracy”. Lepiej nie pytać.',
    run: c => { c.s.fuel = c.G.carStats().tank; return 'Bak pełny za darmo'; } },
  { id: 'openday', good: true, title: 'Dzień otwarty', text: 'Robisz dzień otwarty w remizie. Kiełbasa z grilla czyni cuda.',
    run: c => { c.G.addBuff('chance', 1.25, 150, 'Dzień otwarty: szansa ×1,25'); return 'Szansa na umowę ×1,25 przez 2,5 min'; } },
  { id: 'coffee', good: true, title: 'Kawa z prezesem', text: 'Wypiłeś z szefem trzy kawy i jedną nalewkę. Zmotywował cię.',
    run: c => { c.G.addBuff('commission', 2, 120, 'Motywacja: prowizja ×2'); return 'Prowizja ×2 przez 2 min'; } },
  { id: 'lottery', good: true, title: 'Zdrapka', text: 'Kupiłeś zdrapkę na stacji. Wygrałeś!',
    run: c => { const m = Math.max(500, c.s.money * 0.05); c.s.money += m; c.s.stats.earned += m; return `+${fmtMoney(m)}`; } },
  // --- dobre, wiejskie (szacunek) ---
  { id: 'soltys', good: true, title: 'Sołtys docenił', text: 'Sołtys zobaczył twój tuning i powiedział „no, to jest auto”. Cała wieś już wie.',
    cond: c => c.st.respect >= 15, run: c => { const r = Math.ceil(c.ind.rep * 40); c.G.addRep(r); c.s.leads += 25; return `+${r} reputacji, +25 leadów`; } },
  { id: 'meet', good: true, title: 'Zlot pod Biedronką', text: 'Piątkowy zlot tuningowy na parkingu. Twoje auto wygrało konkurs na najgłośniejszy wydech.',
    cond: c => c.st.respect >= 25, run: c => { const m = c.G.commission() * 15; c.s.money += m; c.s.stats.earned += m; c.G.addBuff('chance', 1.2, 180, 'Sława ze zlotu: szansa ×1,2'); return `+${fmtMoney(m)} i szansa ×1,2 przez 3 min`; } },
  { id: 'wedding', good: true, title: 'Auto do ślubu', text: 'Kuzyn chce twoje auto do ślubu. Wstążki, balony, klakson całą drogę.',
    cond: c => c.st.respect >= 10, run: c => { const m = c.G.commission() * 8; c.s.money += m; c.s.stats.earned += m; return `+${fmtMoney(m)} za wynajem`; } },
  // --- dobre, prestiż ---
  { id: 'impressed', good: true, title: 'Klient pod wrażeniem', text: 'Klient zobaczył twoje auto przez okno i sam zadzwonił.',
    cond: c => c.st.prestige >= c.ind.expPrestige, run: c => { c.G.addBuff('commission', 1.5, 180, 'Prestiż: prowizja ×1,5'); return 'Prowizja ×1,5 przez 3 min'; } },
  // --- dobre, branżowe ---
  { id: 'i_competitor', good: true, ind: 'internet', title: 'Konkurencji padł Internet', text: 'Konkurencji padły łącza w całej gminie. Wszyscy dzwonią do ciebie.',
    run: c => { c.s.leads += 80; return '+80 leadów'; } },
  { id: 'p_iphone', good: true, ind: 'phones', title: 'Premiera nowego telefonu', text: 'Wyszedł nowy model. Ma trzy aparaty i jeden więcej niż poprzedni.',
    run: c => { c.G.addBuff('commission', 2, 180, 'Premiera: prowizja ×2'); return 'Prowizja ×2 przez 3 min'; } },
  { id: 'c_german', good: true, ind: 'cars', title: 'Dostawa od Niemca', text: 'Przyjechała laweta z Niemiec. Wszystkie bezwypadkowe, wszystkie płakały.',
    run: c => { c.s.leads += 40; c.G.addBuff('chance', 1.3, 120, 'Świeża dostawa: szansa ×1,3'); return '+40 leadów, szansa ×1,3 przez 2 min'; } },
  { id: 'e_lake', good: true, ind: 'estate', title: 'Nowe osiedle nad jeziorem', text: 'Deweloper postawił osiedle „Jeziorak Residence”. Domy jak z Instagrama.',
    run: c => { c.s.leads += 30; c.G.addBuff('commission', 1.8, 150, 'Boom: prowizja ×1,8'); return '+30 leadów, prowizja ×1,8 przez 2,5 min'; } },
  { id: 'y_sheikh', good: true, ind: 'yachts', title: 'Szejk na Mazurach', text: 'Szejk przyjechał na Mazury i chce kupić „coś, co pływa”.',
    run: c => { const m = c.G.commission() * 3; c.s.money += m; c.s.stats.earned += m; return `+${fmtMoney(m)}`; } },
  { id: 'j_influencer', good: true, ind: 'jets', title: 'Influencer chce odrzutowiec', text: 'Influencer chce odrzutowiec „do contentu”. Płaci gotówką i follow.',
    run: c => { const m = c.G.commission() * 2; c.s.money += m; c.s.stats.earned += m; c.s.leads += 5; return `+${fmtMoney(m)}, +5 leadów`; } },

  // --- złe, ogólne ---
  { id: 'police', good: false, title: 'Drogówka za stodołą', text: 'Panowie z drogówki stali za stodołą z suszarką. „Dokumenty proszę. A co to za sprężyny?”',
    cond: c => c.st.risk > 0, run: c => { const f = c.G.fineAmount() * 2; c.G.payFine(f); return `Mandat ${fmtMoney(f)}`; } },
  { id: 'dmf', good: false, title: 'Klekot dwumasy', text: 'Dwumasa zaczęła klekotać jak traktor sąsiada. Trzeba naprawiać.',
    cond: c => c.G.currentParts().clutch !== 'dmf_new', run: c => { const f = Math.max(1500, c.s.money * 0.03); c.G.spend(f, true); return `Naprawa: −${fmtMoney(f)}`; } },
  { id: 'marten', good: false, title: 'Kuna w silniku', text: 'Kuna przegryzła kable w nocy. Auto stoi, telefony też.',
    run: c => { const f = Math.max(300, c.s.money * 0.02); c.G.spend(f, true); c.s.fuel *= 0.5; return `Naprawa −${fmtMoney(f)}, wyciek: połowa paliwa`; } },
  { id: 'complaint', good: false, title: 'Reklamacja', text: 'Klient zgłosił reklamację i napisał opinię na Google: „1 gwiazdka, pan się uśmiechał podejrzanie”.',
    run: c => { const r = Math.floor(c.s.rep * 0.05); c.s.rep = Math.max(0, c.s.rep - r); return `−${fmtNum(r)} reputacji`; } },
  { id: 'fuelhike', good: false, title: 'Paliwo po 9 zł', text: 'Ceny na stacji poszły w górę. Kierowcy płaczą, stacja się śmieje.',
    run: c => { c.G.addBuff('fuelprice', 1.5, 240, 'Drogie paliwo ×1,5'); return 'Paliwo ×1,5 przez 4 min'; } },
  { id: 'boss', good: false, title: 'Szef zabrał leady', text: 'Szef „pożyczył” twoje leady dla swojego szwagra.',
    run: c => { const n = Math.floor(c.s.leads * 0.3); c.s.leads -= n; return `−${fmtNum(n)} leadów`; } },
  { id: 'motherinlaw', good: false, title: 'Teściowa pożyczyła auto', text: 'Teściowa pojechała „tylko do Lubawy na targ”. Wróciła na oparach.',
    run: c => { c.s.fuel = c.s.fuel * 0.2; return 'Zostało 20% paliwa'; } },
  { id: 'tax', good: false, title: 'Kontrola ze skarbówki', text: 'Urząd skarbowy chce zobaczyć faktury za choinki zapachowe.',
    run: c => { const f = c.s.money * 0.05; c.G.spend(f, true); return `−${fmtMoney(f)}`; } },
  { id: 'cold', good: false, title: 'Zła passa', text: 'Wstałeś lewą nogą, kawa się wylała, a klienci czują to przez telefon.',
    run: c => { c.G.addBuff('chance', 0.75, 120, 'Zła passa: szansa ×0,75'); return 'Szansa ×0,75 przez 2 min'; } },
  // --- złe, wieś / prestiż ---
  { id: 'priest', good: false, title: 'Kolęda', text: 'Ksiądz po kolędzie skomentował twoje LED-y z ambony. Pół parafii odwołało spotkania.',
    cond: c => c.st.respect >= 20, run: c => { c.G.addBuff('chance', 0.7, 150, 'Obgadany z ambony: szansa ×0,7'); return 'Szansa ×0,7 przez 2,5 min'; } },
  { id: 'speedbump', good: false, title: 'Próg zwalniający', text: 'Twoje cięte sprężyny poznały nowy próg zwalniający pod szkołą. Miska olejowa nie przeżyła.',
    cond: c => ['w_springs', 'u_airride', 'susp_kw', 'susp_cheap'].includes(c.G.currentParts().susp), run: c => { const f = Math.max(800, c.s.money * 0.03); c.G.spend(f, true); return `Naprawa: −${fmtMoney(f)}`; } },
  { id: 'shame', good: false, title: 'Wstyd przed klientem', text: 'Podjechałeś do klienta za stary samochodem. Klient: „Pan na pewno sprzedaje TO, co ja myślę?”',
    cond: c => c.st.prestige < c.ind.expPrestige * 0.5, run: c => { c.G.addBuff('commission', 0.7, 150, 'Wstyd: prowizja ×0,7'); return 'Prowizja ×0,7 przez 2,5 min. Kup lepsze auto!'; } },
  { id: 'neighbor', good: false, title: 'Sąsiad zazdrości', text: 'Sąsiad z zazdrości zgłosił twój wydech na policję.',
    cond: c => c.G.currentParts().exhaust === 'w_pipe' || c.G.currentParts().audio === 'w_sub', run: c => { const f = c.G.fineAmount() * 1.5; c.G.payFine(f); return `Mandat ${fmtMoney(f)}`; } }
];

/* ---------- OSIĄGNIĘCIA ---------- (każde daje +1% prowizji na stałe) */
DATA.achievements = [
  { id: 'first_call', name: 'Halo, halo?',            desc: 'Wykonaj pierwszy telefon.',       check: s => s.stats.calls >= 1 },
  { id: 'first_deal', name: 'Pierwsza umowa',         desc: 'Zamknij pierwszą umowę.',          check: s => s.stats.deals >= 1 },
  { id: 'deals100',   name: 'Rozkręcony',             desc: 'Zamknij 100 umów.',                check: s => s.stats.deals >= 100 },
  { id: 'deals1k',    name: 'Maszyna sprzedażowa',    desc: 'Zamknij 1 000 umów.',              check: s => s.stats.deals >= 1000 },
  { id: 'deals10k',   name: 'Legenda handlu',         desc: 'Zamknij 10 000 umów.',             check: s => s.stats.deals >= 10000 },
  { id: 'deals100k',  name: 'Wilk z Wikielca',        desc: 'Zamknij 100 000 umów.',            check: s => s.stats.deals >= 100000 },
  { id: 'fail100',    name: 'Odporny na „nie”',       desc: 'Usłysz 100 odmów.',                check: s => s.stats.fails >= 100 },
  { id: 'premium10',  name: 'Klient premium',         desc: 'Zamknij 10 umów z klientami premium.', check: s => s.stats.premiumDeals >= 10 },
  { id: 'wies25',     name: 'Swój chłop',             desc: 'Zamknij 25 umów z wiejskimi klientami.', check: s => s.stats.wiesDeals >= 25 },
  { id: 'expired50',  name: 'Nie odbieram',           desc: 'Pozwól wygasnąć 50 leadom.',       check: s => s.stats.expired >= 50 },
  { id: 'sms50',      name: 'Spamer gminny',          desc: 'Wyślij SMS-y 50 razy.',            check: s => s.stats.sms >= 50 },
  { id: 'money10k',   name: 'Na flaszkę i paliwo',    desc: 'Zarób łącznie 10 tys. zł.',        check: s => s.stats.earned >= 1e4 },
  { id: 'money1m',    name: 'Milioner z Wikielca',    desc: 'Zarób łącznie 1 mln zł.',          check: s => s.stats.earned >= 1e6 },
  { id: 'money1b',    name: 'Miliarder',              desc: 'Zarób łącznie 1 mld zł.',          check: s => s.stats.earned >= 1e9 },
  { id: 'money1t',    name: 'Bilioner (serio?)',      desc: 'Zarób łącznie 1 bln zł.',          check: s => s.stats.earned >= 1e12 },
  { id: 'car2',       name: 'Drugie auto',            desc: 'Kup pierwsze nowe auto.',          check: s => Object.keys(s.cars).length >= 2 },
  { id: 'car5',       name: 'Komis u siebie',         desc: 'Miej 5 aut w garażu.',             check: s => Object.keys(s.cars).length >= 5 },
  { id: 'carall',     name: 'Kolekcjoner',            desc: 'Miej wszystkie auta.',             check: s => Object.keys(s.cars).length >= DATA.cars.length },
  { id: 'tune1',      name: 'Pierwsza przeróbka',     desc: 'Zamontuj pierwszą część.',         check: s => s.stats.partsBought >= 1 },
  { id: 'tune25',     name: 'Mechanik z powołania',   desc: 'Zamontuj 25 części.',              check: s => s.stats.partsBought >= 25 },
  { id: 'wies_king',  name: 'Król Wikielca',          desc: 'Miej 10 części „Wieś” na jednym aucie.', check: s => Object.values(s.cars).some(c => Object.values(c.parts).filter(p => partById(p) && partById(p).cat === 'wies').length >= 10) },
  { id: 'ultra1',     name: 'Pierwszy milion w aucie',desc: 'Zamontuj część Ultra.',            check: s => Object.values(s.cars).some(c => Object.values(c.parts).some(p => partById(p) && partById(p).cat === 'ultra')) },
  { id: 'fine1',      name: 'Pan władza',             desc: 'Zapłać pierwszy mandat.',          check: s => s.stats.fines >= 1 },
  { id: 'fine10',     name: 'Stały klient drogówki',  desc: 'Zapłać 10 mandatów.',              check: s => s.stats.fines >= 10 },
  { id: 'km1000',     name: 'Tysiąc kilometrów',      desc: 'Przejedź 1 000 km do klientów.',   check: s => s.stats.km >= 1000 },
  { id: 'km100k',     name: 'Okrążenie Ziemi x2,5',   desc: 'Przejedź 100 000 km.',             check: s => s.stats.km >= 100000 },
  { id: 'team10',     name: 'Mam ludzi',              desc: 'Zatrudnij 10 osób (stażyści + zespół).', check: s => s.upgrades.intern + s.upgrades.team >= 10 },
  { id: 'team100',    name: 'Korporacja',             desc: 'Zatrudnij 100 osób.',              check: s => s.upgrades.intern + s.upgrades.team >= 100 },
  { id: 'prezes',     name: 'Pan Prezes',             desc: 'Zdobądź rangę Prezes.',            check: s => s.stats.prezesCount >= 1 },
  { id: 'ind1',       name: 'Przebranżowiony',        desc: 'Przejdź do branży Telefony.',      check: s => s.industry >= 1 },
  { id: 'ind2',       name: 'Handlarz autami',        desc: 'Przejdź do branży Auta używane.',  check: s => s.industry >= 2 },
  { id: 'ind3',       name: 'Pośrednik',              desc: 'Przejdź do branży Nieruchomości.', check: s => s.industry >= 3 },
  { id: 'ind4',       name: 'Kapitan',                desc: 'Przejdź do branży Jachty.',        check: s => s.industry >= 4 },
  { id: 'ind5',       name: 'Pilot biznesu',          desc: 'Przejdź do branży Odrzutowce.',    check: s => s.industry >= 5 },
  { id: 'event10',    name: 'Życie pisze scenariusze',desc: 'Przeżyj 10 eventów.',              check: s => s.stats.events >= 10 },
  { id: 'empty',      name: 'Na oparach',             desc: 'Utknij z umówionym spotkaniem i pustym bakiem.',check: s => s.stats.nofuel >= 1 },
  { id: 'polonez',    name: 'Złoty Polonez',          desc: 'Kup Złotego Poloneza.',            check: s => !!s.cars.polonez }
];

function carById(id) { return DATA.cars.find(c => c.id === id); }
function partById(id) { return DATA.parts.find(p => p.id === id); }
function upgradeById(id) { return DATA.upgrades.find(u => u.id === id); }
