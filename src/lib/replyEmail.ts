// Offer and confirmation emails for guests, used by the reply page (src/pages/antwort.astro).
// Fields that are still empty appear as placeholders such as [Name].

export type Lang = 'de' | 'en' | 'it';
export type Kind = 'offer' | 'confirmation';
export type RoomKey = 'double' | 'quad' | 'five' | 'eight' | 'other';
export type BoardKey = 'breakfast' | 'halfBoard';

/** Deposit per paying guest in euros. */
export const DEPOSIT = 30;

export const roomBeds: Record<RoomKey, number> = { double: 2, quad: 4, five: 5, eight: 8, other: Infinity };

export interface Prices {
  breakfast: number;
  halfBoard: number;
  /** Supplement for room no. 6, per person and night. */
  room6: number;
  /** Christmas / New Year supplement, per person and night. */
  holiday: number;
  /** Discount in percent for children from 3 up to their 10th birthday. */
  childDiscount: number;
}

export interface Reply {
  kind: Kind;
  lang: Lang;
  name: string;
  email: string;
  /** ISO dates, empty if unknown. */
  arrival: string;
  departure: string;
  adults: number;
  childrenFree: number;
  childrenReduced: number;
  childrenFull: number;
  room: RoomKey;
  /** Room description when `room` is 'other'. */
  roomText: string;
  board: BoardKey;
  room6: boolean;
  holiday: boolean;
  /** Per paying guest; 0 = no deposit. */
  deposit: number;
  /** Agreed total that replaces the calculated one. */
  total: number | null;
}

export const defaultReply: Reply = {
  kind: 'offer',
  lang: 'de',
  name: '',
  email: '',
  arrival: '',
  departure: '',
  adults: 2,
  childrenFree: 0,
  childrenReduced: 0,
  childrenFull: 0,
  room: 'double',
  roomText: '',
  board: 'breakfast',
  room6: false,
  holiday: false,
  deposit: DEPOSIT,
  total: null,
};

interface PriceList {
  offers: { price: string }[];
  extras: { label: string; value: string }[];
}

/** Reads the prices from the German price list in site.ts; fails the build if an entry is missing. */
export function readPrices(list: PriceList): Prices {
  const number = (value: string | undefined, what: string) => {
    const digits = value?.match(/\d+/)?.[0];
    if (!digits) throw new Error(`Price list entry not found: ${what}`);
    return Number(digits);
  };
  const extra = (label: RegExp) => number(list.extras.find((item) => label.test(item.label))?.value, String(label));
  return {
    breakfast: number(list.offers[0]?.price, 'breakfast'),
    halfBoard: number(list.offers[1]?.price, 'half board'),
    room6: extra(/Nr\. 6/),
    holiday: extra(/Weihnachten/),
    childDiscount: extra(/10\. Geburtstag/),
  };
}

export function countNights(arrival: string, departure: string): number {
  const days = (Date.parse(departure) - Date.parse(arrival)) / 86400000;
  return Number.isFinite(days) ? Math.round(days) : NaN;
}

const nightsOf = (reply: Reply) => (reply.arrival && reply.departure ? countNights(reply.arrival, reply.departure) : 1);

/** Children under 3 stay free of charge and pay no deposit. */
export const payingGuests = (reply: Reply) => reply.adults + reply.childrenFull + reply.childrenReduced;

export const depositTotal = (reply: Reply) => Math.round(reply.deposit * payingGuests(reply) * 100) / 100;

/** Calculated price in euros. The child discount applies to the room rate, not to supplements. */
export function calculateTotal(reply: Reply, prices: Prices): number {
  const rate = prices[reply.board];
  const full = reply.adults + reply.childrenFull;
  const supplements = (reply.room6 ? prices.room6 : 0) + (reply.holiday ? prices.holiday : 0);
  const perNight =
    full * rate +
    reply.childrenReduced * rate * (1 - prices.childDiscount / 100) +
    (full + reply.childrenReduced) * supplements;
  return Math.round(perNight * nightsOf(reply) * 100) / 100;
}

export function formatMoney(amount: number, lang: Lang): string {
  const cents = Math.round(amount * 100) % 100 !== 0;
  const [whole, fraction] = amount.toFixed(cents ? 2 : 0).split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, lang === 'en' ? ',' : '.');
  if (lang === 'en') return `€${grouped}${fraction ? `.${fraction}` : ''}`;
  return `€ ${grouped},${fraction ?? '–'}`;
}

const dateLocales: Record<Lang, string> = { de: 'de-AT', en: 'en-GB', it: 'it-IT' };

function formatDate(iso: string, lang: Lang, style: 'full' | 'short'): string {
  const options: Intl.DateTimeFormatOptions =
    style === 'full'
      ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
      : { day: '2-digit', month: '2-digit', year: 'numeric' };
  return new Intl.DateTimeFormat(dateLocales[lang], { ...options, timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`));
}

const SITE = 'https://www.elferhuette.at';
const LOGO_URL = `${SITE}/icon-192.png`;
const LOGO_CID = 'logo@elferhuette.at';
const MAPS =
  'https://www.google.com/maps/search/?api=1&query=Elferh%C3%BCtte%20Restaurant%2C%20Elferh%C3%BCtte%20294%2C%206167%20Neustift%20im%20Stubaital';

type Rows = [string, string][];
type Block =
  | { type: 'p' | 'note' | 'h'; text: string }
  | { type: 'rows'; rows: Rows }
  | { type: 'list'; items: string[] }
  | { type: 'button'; label: string; subject: string }
  | { type: 'maps' };

interface Texts {
  place: string;
  family: string;
  country: string;
  phone: string;
  vat: string;
  legal: string;
  legalPath: string;
  maps: string;
  bank: string;
  holder: string;
  reference: string;
  referenceHint: string;
  includedTitle: string;
  included: string[];
  arrivalTitle: string;
  arrivalText: string;
  regards: string;
  noTax: string;
  noRefund: string;
  depositAmount: (perPerson: string, total: string) => string;
  payment: {
    title: string;
    full: string;
    /** Used when a deposit has been requested. */
    rest: string;
    bringCash: string;
    noCards: string;
  };
  greeting: (name: string) => string;
  placeholders: { name: string; arrival: string; departure: string; room: string };
  labels: Record<'arrival' | 'departure' | 'nights' | 'guests' | 'room' | 'meals' | 'price' | 'children' | 'supplement' | 'total', string>;
  persons: (count: number) => string;
  adults: (count: number) => string;
  children: (count: number) => string;
  childrenFree: (count: number) => string;
  childrenReduced: (count: number, percent: number) => string;
  perPersonNight: (price: string) => string;
  rooms: Record<Exclude<RoomKey, 'other'>, string>;
  boards: Record<BoardKey, string>;
  room6: string;
  holiday: string;
  offer: {
    subject: string;
    title: string;
    intro: string;
    halfBoard: (halfBoard: string, breakfast: string) => string;
    extrasTitle: string;
    childrenUnder3: string;
    childrenUnder10: (percent: number) => string;
    bookTitle: string;
    book: string;
    bookHalfBoard: string;
    bookNext: string;
    deposit: (amount: string) => string;
    accept: string;
    acceptSubject: string;
    closing: string;
  };
  confirmation: {
    subject: string;
    title: string;
    intro: string;
    depositTitle: string;
    deposit: (amount: string) => string;
    infoTitle: string;
    info: string[];
    closing: string;
  };
}

const texts: Record<Lang, Texts> = {
  de: {
    place: '2.080 m · Stubaital · Tirol',
    family: 'Ihre Familie Haas',
    country: 'Österreich',
    phone: 'Telefon',
    vat: 'UID',
    legal: 'Impressum & Datenschutz',
    legalPath: '/de/impressum/',
    maps: 'In Google Maps öffnen',
    bank: 'Bank',
    holder: 'Kontoinhaber',
    reference: 'Verwendungszweck',
    referenceHint: 'Ihr Name und Anreisedatum',
    includedTitle: 'Im Zimmerpreis inklusive',
    included: [
      'Frische Bettwäsche und Handtücher',
      'Heizung sowie Fließwasser warm und kalt im Zimmer',
      'Panoramadusche im 1. Stock inklusive Duschtücher',
      'Gepflegte WC-Anlagen',
      'Kostenloses WLAN für Hausgäste',
    ],
    arrivalTitle: 'Ihr Weg zu uns',
    arrivalText:
      'Von der Bergstation der Elfer Gondelbahn in Neustift erreichen Sie die Elferhütte gemütlich in rund 30 Minuten zu Fuß. Bitte prüfen Sie vor dem Aufbruch die aktuellen Wetter-, Weg- und Bahninformationen, vor allem die Uhrzeit der letzten Bergfahrt.',
    regards: 'Herzliche Grüße aus dem Stubaital',
    noTax: 'Auf der Elferhütte fällt keine Ortstaxe an.',
    depositAmount: (perPerson, total) => `${perPerson} pro Person (insgesamt ${total})`,
    noRefund: 'Bitte beachten Sie: Wenn Sie die Reservierung stornieren oder nicht anreisen, wird die Anzahlung nicht zurückerstattet.',
    payment: {
      title: 'Bezahlung',
      full: 'Die Bezahlung auf der Hütte ist nur in bar möglich.',
      rest: 'Den Restbetrag bezahlen Sie bitte auf der Hütte. Das ist nur in bar möglich.',
      bringCash: 'Bitte bringen Sie genügend Bargeld mit.',
      noCards: 'Kartenzahlung ist leider nicht möglich, weder mit Bankomat- oder Girokarte noch mit Kreditkarte.',
    },
    greeting: (name) => `Guten Tag ${name},`,
    placeholders: { name: '[Name]', arrival: '[Anreisedatum]', departure: '[Abreisedatum]', room: '[Zimmer]' },
    labels: {
      arrival: 'Anreise',
      departure: 'Abreise',
      nights: 'Nächte',
      guests: 'Gäste',
      room: 'Zimmer',
      meals: 'Verpflegung',
      price: 'Preis',
      children: 'Kinder',
      supplement: 'Zuschlag',
      total: 'Gesamtpreis',
    },
    persons: (n) => `${n} ${n === 1 ? 'Person' : 'Personen'}`,
    adults: (n) => `${n} ${n === 1 ? 'Erwachsener' : 'Erwachsene'}`,
    children: (n) => `${n} ${n === 1 ? 'Kind' : 'Kinder'}`,
    childrenFree: (n) => `${n} ${n === 1 ? 'Kind' : 'Kinder'} kostenlos`,
    childrenReduced: (n, percent) => `${n} ${n === 1 ? 'Kind' : 'Kinder'} mit ${percent} % Ermäßigung`,
    perPersonNight: (price) => `${price} pro Person und Nacht`,
    rooms: {
      double: '1 Doppelzimmer (2 Betten)',
      quad: '1 Vierbettzimmer',
      five: '1 Fünfbettzimmer',
      eight: '1 Zimmer mit 8 Betten',
    },
    boards: { breakfast: 'Frühstück', halfBoard: 'Halbpension' },
    room6: 'Zimmer Nr. 6 mit eigener Dusche',
    holiday: 'Weihnachten / Neujahr',
    offer: {
      subject: 'Ihr Angebot der Elferhütte',
      title: 'Ihr Angebot',
      intro: 'herzlichen Dank für Ihre Anfrage und Ihr Interesse an der Elferhütte. Für Ihren Wunschtermin haben wir noch Platz und bieten Ihnen gerne an:',
      halfBoard: (halfBoard, breakfast) =>
        `Gerne verwöhnen wir Sie auch mit Halbpension (Frühstücksbuffet und 3-Gänge-Abendmenü) um ${halfBoard} statt ${breakfast} pro Person und Nacht.`,
      extrasTitle: 'Zuschläge und Ermäßigungen',
      childrenUnder3: 'Kinder bis zum 3. Geburtstag: kostenlos',
      childrenUnder10: (percent) => `Kinder vom 3. bis zum 10. Geburtstag: ${percent} % Ermäßigung`,
      bookTitle: 'So buchen Sie',
      book: 'Antworten Sie einfach kurz auf diese E-Mail.',
      bookHalfBoard: 'Wenn Sie Halbpension wünschen, geben Sie uns bitte gleich Bescheid.',
      bookNext: 'Sie erhalten dann eine Reservierungsbestätigung von uns. Unser Angebot gilt, solange das Zimmer noch frei ist.',
      deposit: (amount) => `Mit der Reservierungsbestätigung bitten wir Sie um eine Anzahlung von ${amount} per Überweisung.`,
      accept: 'Angebot annehmen',
      acceptSubject: 'Zusage zum Angebot der Elferhütte',
      closing: 'Wir würden uns sehr freuen, Sie bei uns am Berg begrüßen zu dürfen.',
    },
    confirmation: {
      subject: 'Reservierungsbestätigung der Elferhütte',
      title: 'Ihre Reservierung ist bestätigt',
      intro: 'vielen Dank für Ihre Buchung. Wir freuen uns auf Sie und bestätigen Ihre Reservierung wie folgt:',
      depositTitle: 'Anzahlung',
      deposit: (amount) => `Bitte überweisen Sie uns innerhalb der nächsten 10 Tage eine spesenfreie Anzahlung von ${amount} auf folgendes Konto:`,
      infoTitle: 'Gut zu wissen',
      info: [
        'Bitte teilen Sie uns Ihre ungefähre Ankunftszeit mit. Falls Sie sich verspäten, rufen Sie uns kurz an: +43 5226 2818.',
        'Hüttenruhe ist täglich ab 22 Uhr.',
        'Die Elferhütte ist keine Selbstversorgerhütte. Abends kochen wir auch nach Speisekarte.',
        'Allergien oder besondere Wünsche? Geben Sie uns bitte vor der Anreise Bescheid.',
      ],
      closing: 'Bitte prüfen Sie die Angaben und melden Sie sich, falls etwas nicht stimmt. Wir wünschen Ihnen eine gute Anreise!',
    },
  },
  en: {
    place: '2,080 m · Stubai Valley · Tyrol',
    family: 'The Haas family',
    country: 'Austria',
    phone: 'Phone',
    vat: 'VAT ID',
    legal: 'Legal notice & privacy',
    legalPath: '/en/legal-notice/',
    maps: 'Open in Google Maps',
    bank: 'Bank',
    holder: 'Account holder',
    reference: 'Payment reference',
    referenceHint: 'Your name and arrival date',
    includedTitle: 'Included in the room rate',
    included: [
      'Fresh bed linen and towels',
      'Heating and hot and cold running water in the room',
      'Panorama shower on the first floor, towels included',
      'Well-kept toilet facilities',
      'Free Wi-Fi for overnight guests',
    ],
    arrivalTitle: 'Getting here',
    arrivalText:
      'From the top station of the Elfer gondola in Neustift, it is an easy walk of around 30 minutes to Elferhütte. Before you set off, please check the current weather, trail and lift information, especially the time of the last ride up.',
    regards: 'Warm regards from the Stubai Valley',
    noTax: 'There is no visitor’s tax at Elferhütte.',
    depositAmount: (perPerson, total) => `${perPerson} per person (${total} in total)`,
    noRefund: 'Please note: if you cancel your reservation or do not arrive, the deposit will not be refunded.',
    payment: {
      title: 'Payment',
      full: 'Payment at the hut is only possible in cash.',
      rest: 'Please pay the remaining amount at the hut. This is only possible in cash.',
      bringCash: 'Please bring enough cash with you.',
      noCards: 'Unfortunately, we do not accept any cards, neither debit nor credit cards.',
    },
    greeting: (name) => `Dear ${name},`,
    placeholders: { name: '[name]', arrival: '[arrival date]', departure: '[departure date]', room: '[room]' },
    labels: {
      arrival: 'Arrival',
      departure: 'Departure',
      nights: 'Nights',
      guests: 'Guests',
      room: 'Room',
      meals: 'Meals',
      price: 'Price',
      children: 'Children',
      supplement: 'Supplement',
      total: 'Total price',
    },
    persons: (n) => `${n} ${n === 1 ? 'person' : 'people'}`,
    adults: (n) => `${n} ${n === 1 ? 'adult' : 'adults'}`,
    children: (n) => `${n} ${n === 1 ? 'child' : 'children'}`,
    childrenFree: (n) => `${n} ${n === 1 ? 'child' : 'children'} free of charge`,
    childrenReduced: (n, percent) => `${n} ${n === 1 ? 'child' : 'children'} with a ${percent}% discount`,
    perPersonNight: (price) => `${price} per person per night`,
    rooms: {
      double: '1 double room (2 beds)',
      quad: '1 four-bed room',
      five: '1 five-bed room',
      eight: '1 room with 8 beds',
    },
    boards: { breakfast: 'Breakfast', halfBoard: 'Half board' },
    room6: 'Room no. 6 with private shower',
    holiday: 'Christmas / New Year',
    offer: {
      subject: 'Your offer from Elferhütte',
      title: 'Your offer',
      intro: 'Thank you very much for your enquiry and your interest in Elferhütte. We have availability for your dates and are pleased to offer you:',
      halfBoard: (halfBoard, breakfast) =>
        `We are also happy to offer half board (breakfast buffet and a 3-course dinner) for ${halfBoard} instead of ${breakfast} per person per night.`,
      extrasTitle: 'Supplements and discounts',
      childrenUnder3: 'Children under 3: free',
      childrenUnder10: (percent) => `Children aged 3 to 10 (until their 10th birthday): ${percent}% discount`,
      bookTitle: 'How to book',
      book: 'Simply send a short reply to this email.',
      bookHalfBoard: 'If you would like half board, please let us know at the same time.',
      bookNext: 'We will then send you a booking confirmation. Our offer is valid for as long as the room is still available.',
      deposit: (amount) => `With the booking confirmation, we will ask you for a deposit of ${amount} by bank transfer.`,
      accept: 'Accept this offer',
      acceptSubject: 'Accepting the offer from Elferhütte',
      closing: 'We would be delighted to welcome you to our home on the mountain.',
    },
    confirmation: {
      subject: 'Your booking confirmation from Elferhütte',
      title: 'Your booking is confirmed',
      intro: 'Thank you for your booking. We look forward to your stay and are pleased to confirm your reservation as follows:',
      depositTitle: 'Deposit',
      deposit: (amount) => `Please transfer a deposit of ${amount} to the following account within the next 10 days, with any bank charges covered by you:`,
      infoTitle: 'Good to know',
      info: [
        'Please let us know your approximate arrival time. If you are running late, give us a quick call: +43 5226 2818.',
        'Quiet hours start daily at 10 pm.',
        'Elferhütte is not a self-catering hut. In the evening we also serve dishes from our menu.',
        'Any allergies or special requests? Please let us know before you arrive.',
      ],
      closing: 'Please check the details above and let us know if anything is not right. We wish you a pleasant journey!',
    },
  },
  it: {
    place: '2.080 m · Valle dello Stubai · Tirolo',
    family: 'Famiglia Haas',
    country: 'Austria',
    phone: 'Telefono',
    vat: 'P. IVA',
    legal: 'Note legali e privacy',
    legalPath: '/it/note-legali/',
    maps: 'Apri in Google Maps',
    bank: 'Banca',
    holder: 'Intestatario',
    reference: 'Causale',
    referenceHint: 'Vostro nome e data di arrivo',
    includedTitle: 'Incluso nel prezzo della camera',
    included: [
      'Biancheria da letto e asciugamani freschi',
      'Riscaldamento e acqua corrente calda e fredda in camera',
      'Doccia panoramica al primo piano, teli doccia inclusi',
      'Servizi igienici curati',
      'Wi-Fi gratuito per gli ospiti',
    ],
    arrivalTitle: 'Come raggiungerci',
    arrivalText:
      'Dalla stazione a monte della cabinovia Elfer a Neustift si raggiunge l’Elferhütte con una comoda passeggiata di circa 30 minuti. Prima di partire controllate le informazioni aggiornate su meteo, sentieri e impianti, in particolare l’orario dell’ultima corsa in salita.',
    regards: 'Cordiali saluti dalla Valle dello Stubai',
    noTax: 'All’Elferhütte non si paga la tassa di soggiorno.',
    depositAmount: (perPerson, total) => `${perPerson} a persona (${total} in totale)`,
    noRefund: 'Nota importante: in caso di cancellazione della prenotazione o di mancato arrivo da parte vostra, l’acconto non verrà rimborsato.',
    payment: {
      title: 'Pagamento',
      full: 'In rifugio è possibile pagare solo in contanti.',
      rest: 'Vi preghiamo di pagare l’importo restante in rifugio. È possibile pagare solo in contanti.',
      bringCash: 'Portate con voi abbastanza contanti.',
      noCards: 'Purtroppo non accettiamo carte di alcun tipo, né bancomat o carte di debito né carte di credito.',
    },
    greeting: (name) => `Buongiorno ${name},`,
    placeholders: { name: '[nome]', arrival: '[data di arrivo]', departure: '[data di partenza]', room: '[camera]' },
    labels: {
      arrival: 'Arrivo',
      departure: 'Partenza',
      nights: 'Notti',
      guests: 'Ospiti',
      room: 'Camera',
      meals: 'Trattamento',
      price: 'Prezzo',
      children: 'Bambini',
      supplement: 'Supplemento',
      total: 'Prezzo totale',
    },
    persons: (n) => `${n} ${n === 1 ? 'persona' : 'persone'}`,
    adults: (n) => `${n} ${n === 1 ? 'adulto' : 'adulti'}`,
    children: (n) => `${n} ${n === 1 ? 'bambino' : 'bambini'}`,
    childrenFree: (n) => `${n} ${n === 1 ? 'bambino' : 'bambini'} gratis`,
    childrenReduced: (n, percent) => `${n} ${n === 1 ? 'bambino' : 'bambini'} con riduzione del ${percent} %`,
    perPersonNight: (price) => `${price} a persona per notte`,
    rooms: {
      double: '1 camera doppia (2 letti)',
      quad: '1 camera a quattro letti',
      five: '1 camera a cinque letti',
      eight: '1 camera con 8 letti',
    },
    boards: { breakfast: 'Colazione', halfBoard: 'Mezza pensione' },
    room6: 'Camera n. 6 con doccia privata',
    holiday: 'Natale / Capodanno',
    offer: {
      subject: 'La vostra offerta dall’Elferhütte',
      title: 'La vostra offerta',
      intro: 'grazie di cuore per la vostra richiesta e per l’interesse per l’Elferhütte. Per le date desiderate abbiamo ancora disponibilità e siamo lieti di proporvi:',
      halfBoard: (halfBoard, breakfast) =>
        `Su richiesta offriamo anche la mezza pensione (colazione a buffet e cena di 3 portate) a ${halfBoard} invece di ${breakfast} a persona per notte.`,
      extrasTitle: 'Supplementi e riduzioni',
      childrenUnder3: 'Bambini fino al 3° compleanno: gratis',
      childrenUnder10: (percent) => `Bambini dal 3° al 10° compleanno: riduzione del ${percent} %`,
      bookTitle: 'Come prenotare',
      book: 'Basta rispondere brevemente a questa e-mail.',
      bookHalfBoard: 'Se desiderate la mezza pensione, indicatecelo nella risposta.',
      bookNext: 'Riceverete poi la nostra conferma di prenotazione. La nostra offerta è valida finché la camera è disponibile.',
      deposit: (amount) => `Con la conferma di prenotazione vi chiederemo un acconto di ${amount} tramite bonifico bancario.`,
      accept: 'Accetta l’offerta',
      acceptSubject: 'Accettazione dell’offerta dell’Elferhütte',
      closing: 'Saremmo felici di darvi il benvenuto da noi in montagna.',
    },
    confirmation: {
      subject: 'Conferma di prenotazione dell’Elferhütte',
      title: 'La vostra prenotazione è confermata',
      intro: 'grazie per la vostra prenotazione. Non vediamo l’ora di accogliervi e vi confermiamo quanto segue:',
      depositTitle: 'Acconto',
      deposit: (amount) => `Vi preghiamo di versare entro i prossimi 10 giorni un acconto di ${amount}, con spese bancarie a vostro carico, sul seguente conto:`,
      infoTitle: 'Da sapere',
      info: [
        'Vi preghiamo di comunicarci l’orario di arrivo previsto. In caso di ritardo chiamateci: +43 5226 2818.',
        'Il silenzio notturno inizia ogni giorno alle 22.',
        'L’Elferhütte non è un rifugio autogestito. La sera cuciniamo anche à la carte.',
        'Allergie o richieste particolari? Fatecelo sapere prima dell’arrivo.',
      ],
      closing: 'Vi preghiamo di controllare i dati e di avvisarci se qualcosa non è corretto. Vi auguriamo buon viaggio!',
    },
  },
};

function stayRows(reply: Reply, prices: Prices): Rows {
  const t = texts[reply.lang];
  const money = (amount: number) => formatMoney(amount, reply.lang);
  const children = reply.childrenFree + reply.childrenReduced + reply.childrenFull;
  const rows: Rows = [
    [t.labels.arrival, reply.arrival ? formatDate(reply.arrival, reply.lang, 'full') : t.placeholders.arrival],
    [t.labels.departure, reply.departure ? formatDate(reply.departure, reply.lang, 'full') : t.placeholders.departure],
    [t.labels.nights, String(nightsOf(reply))],
    [t.labels.guests, children ? `${t.adults(reply.adults)}, ${t.children(children)}` : t.persons(reply.adults)],
    [t.labels.room, reply.room === 'other' ? reply.roomText || t.placeholders.room : t.rooms[reply.room]],
    [t.labels.meals, t.boards[reply.board]],
    [t.labels.price, t.perPersonNight(money(prices[reply.board]))],
  ];
  const discounts = [
    reply.childrenFree && t.childrenFree(reply.childrenFree),
    reply.childrenReduced && t.childrenReduced(reply.childrenReduced, prices.childDiscount),
  ].filter(Boolean);
  if (discounts.length) rows.push([t.labels.children, discounts.join(', ')]);
  if (reply.room6) rows.push([t.labels.supplement, `${t.room6}: ${t.perPersonNight(money(prices.room6))}`]);
  if (reply.holiday) rows.push([t.labels.supplement, `${t.holiday}: ${t.perPersonNight(money(prices.holiday))}`]);
  rows.push([t.labels.total, money(reply.total ?? calculateTotal(reply, prices))]);
  return rows;
}

function bankRows(reply: Reply): Rows {
  const t = texts[reply.lang];
  const reference =
    reply.name && reply.arrival ? `${reply.name}, ${formatDate(reply.arrival, reply.lang, 'short')}` : t.referenceHint;
  return [
    [t.holder, 'Haas'],
    [t.bank, 'Sparkasse Schönberg'],
    ['IBAN', 'AT76 2050 3059 0000 2436'],
    ['BIC', 'SPIHAT22'],
    [t.reference, reference],
  ];
}

function buildBlocks(reply: Reply, prices: Prices): Block[] {
  const t = texts[reply.lang];
  const money = (amount: number) => formatMoney(amount, reply.lang);
  const p = (text: string): Block => ({ type: 'p', text });
  const h = (text: string): Block => ({ type: 'h', text });
  const note = (text: string): Block => ({ type: 'note', text });
  const stay: Block[] = [{ type: 'rows', rows: stayRows(reply, prices) }, p(t.noTax)];
  const included: Block[] = [h(t.includedTitle), { type: 'list', items: t.included }];
  const gettingHere: Block[] = [h(t.arrivalTitle), p(t.arrivalText), { type: 'maps' }];
  const payment = (text: string): Block[] => [h(t.payment.title), p(`${text} ${t.payment.bringCash}`), note(t.payment.noCards)];
  const guests = payingGuests(reply);
  const deposit =
    guests > 1 ? t.depositAmount(money(reply.deposit), money(depositTotal(reply))) : money(depositTotal(reply));

  if (reply.kind === 'confirmation') {
    const c = t.confirmation;
    return [
      p(c.intro),
      ...stay,
      ...(reply.deposit > 0
        ? [h(c.depositTitle), p(c.deposit(deposit)), { type: 'rows', rows: bankRows(reply) } as Block, note(t.noRefund), ...payment(t.payment.rest)]
        : payment(t.payment.full)),
      ...included,
      h(c.infoTitle),
      { type: 'list', items: c.info },
      ...gettingHere,
    ];
  }

  const o = t.offer;
  const breakfastOnly = reply.board === 'breakfast';
  return [
    p(o.intro),
    ...stay,
    ...(breakfastOnly ? [p(o.halfBoard(money(prices.halfBoard), money(prices.breakfast)))] : []),
    ...included,
    h(o.extrasTitle),
    {
      type: 'list',
      items: [
        `${t.room6}: + ${t.perPersonNight(money(prices.room6))}`,
        `${t.holiday}: + ${t.perPersonNight(money(prices.holiday))}`,
        o.childrenUnder3,
        o.childrenUnder10(prices.childDiscount),
      ],
    },
    ...payment(t.payment.full),
    h(o.bookTitle),
    p([o.book, breakfastOnly && o.bookHalfBoard, o.bookNext].filter(Boolean).join(' ')),
    ...(reply.deposit > 0 ? [p(o.deposit(deposit)), note(t.noRefund)] : []),
    { type: 'button', label: o.accept, subject: o.acceptSubject },
    ...gettingHere,
  ];
}

const FOREST = '#1b3024';
const SAND = '#d9c7a8';
const CREAM = '#f5f1e8';
const PAPER = '#fbfaf6';
const INK = '#172019';
const MUTED = '#627063';
const SANS = "'Segoe UI',Helvetica,Arial,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";

const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#x27;' };
const escape = (value: string) =>
  value
    .replace(/[&<>"']/g, (char) => entities[char])
    .replaceAll('€ ', '€&nbsp;')
    .replaceAll(' %', '&nbsp;%');

const table = 'role="presentation" cellpadding="0" cellspacing="0" border="0"';
const fullTable = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

const paragraph = (text: string, extra = '') =>
  `<p style="margin:0 0 16px;font-family:${SANS};font-size:16px;line-height:25px;color:${INK};${extra}">${escape(text)}</p>`;

function rowsHtml(rows: Rows): string {
  const cell = `padding:9px 14px;font-family:${SANS};font-size:15px;line-height:22px;vertical-align:top;`;
  const lines = rows.map(([label, value], index) => {
    const line = index === rows.length - 1 ? '' : 'border-bottom:1px solid #ddd8cb;';
    return `<tr><td width="34%" style="${cell}${line}color:${MUTED};">${escape(label)}</td><td style="${cell}${line}color:${INK};font-weight:bold;">${escape(value)}</td></tr>`;
  });
  return `<table ${fullTable} bgcolor="${CREAM}" style="background:${CREAM};margin:0 0 20px;">${lines.join('\n')}</table>`;
}

function blockHtml(block: Block, t: Texts): string {
  switch (block.type) {
    case 'p':
      return paragraph(block.text);
    case 'note':
      return paragraph(block.text, 'font-weight:bold;');
    case 'h':
      return `<h2 style="margin:28px 0 10px;font-family:${SERIF};font-size:20px;line-height:26px;font-weight:normal;color:${FOREST};">${escape(block.text)}</h2>`;
    case 'rows':
      return rowsHtml(block.rows);
    case 'list': {
      const items = block.items.map((item) => `<li style="margin:0 0 6px;">${escape(item)}</li>`).join('');
      return `<ul style="margin:0 0 16px;padding:0 0 0 22px;font-family:${SANS};font-size:15px;line-height:23px;color:${INK};">${items}</ul>`;
    }
    case 'button':
      return `<table ${table} style="margin:4px 0 20px;"><tr><td bgcolor="${FOREST}" style="background:${FOREST};padding:13px 26px;"><a href="mailto:haas@elferhuette.at?subject=${encodeURIComponent(block.subject)}" style="font-family:${SANS};font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none;">${escape(block.label)}</a></td></tr></table>`;
    case 'maps':
      return `<p style="margin:0 0 24px;font-family:${SANS};font-size:15px;"><a href="${escape(MAPS)}" style="color:${FOREST};">${escape(t.maps)}</a></p>`;
  }
}

function blockText(block: Block): string {
  switch (block.type) {
    case 'p':
    case 'note':
      return `${block.text}\n`;
    case 'h':
      return block.text.toUpperCase();
    case 'rows':
      return `${block.rows.map(([label, value]) => `${label}: ${value}`).join('\n')}\n`;
    case 'list':
      return `${block.items.map((item) => `- ${item}`).join('\n')}\n`;
    case 'button':
      return '';
    case 'maps':
      return `${MAPS}\n`;
  }
}

export interface RenderedEmail {
  subject: string;
  /** Complete HTML document. */
  html: string;
  text: string;
}

export function renderEmail(reply: Reply, prices: Prices, logo: string = LOGO_URL): RenderedEmail {
  const t = texts[reply.lang];
  const kind = t[reply.kind];
  const blocks = buildBlocks(reply, prices);
  const greeting = t.greeting(reply.name || t.placeholders.name);
  const home = `${SITE}/${reply.lang}/`;
  const legal = `${SITE}${t.legalPath}`;
  const address = `Elferhütte 294, 6167 Neustift im Stubaital, ${t.country}`;
  const link = `color:${FOREST};text-decoration:underline;`;

  const content = [
    paragraph(greeting),
    ...blocks.map((block) => blockHtml(block, t)),
    paragraph(kind.closing),
    paragraph(t.regards, 'margin-bottom:2px;'),
    `<p style="margin:0;font-family:${SERIF};font-size:20px;line-height:28px;color:${FOREST};">${escape(t.family)}</p>`,
  ].join('\n');

  const html = `<!doctype html>
<html lang="${reply.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(kind.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};">
<table ${fullTable} bgcolor="${PAPER}" style="background:${PAPER};">
<tr><td align="center" style="padding:20px 8px;">
<!--[if mso]><table role="presentation" width="640" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table ${fullTable} bgcolor="#ffffff" style="max-width:640px;background:#ffffff;text-align:left;">
<tr><td bgcolor="${FOREST}" style="background:${FOREST};padding:16px 24px;">
<table ${table}><tr>
<td width="72" style="padding-right:14px;"><img src="${escape(logo)}" width="72" height="72" alt="Elferhütte" style="display:block;border:0;"></td>
<td style="font-family:${SANS};color:#ffffff;font-size:20px;line-height:26px;font-weight:bold;">Elferhütte<br>
<span style="font-size:13px;line-height:20px;font-weight:normal;color:${SAND};">${escape(t.place)}</span></td>
</tr></table>
</td></tr>
<tr><td style="padding:30px 24px 32px;">
<h1 style="margin:0 0 20px;font-family:${SERIF};font-size:28px;line-height:35px;font-weight:normal;color:${FOREST};">${escape(kind.title)}</h1>
${content}
</td></tr>
<tr><td bgcolor="${CREAM}" style="background:${CREAM};padding:20px 24px;font-family:${SANS};font-size:13px;line-height:21px;color:${MUTED};">
<strong style="color:${INK};">Elferhütte</strong><br>
${escape(address)}<br>
${escape(t.phone)}: <a href="tel:+4352262818" style="${link}">+43 5226 2818</a><br>
<a href="mailto:haas@elferhuette.at" style="${link}">haas@elferhuette.at</a><br>
<a href="${home}" style="${link}">www.elferhuette.at</a><br>
${escape(t.vat)}: ATU30881105<br>
<a href="${legal}" style="${link}">${escape(t.legal)}</a>
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>
`;

  const text = [
    `${greeting}\n`,
    ...blocks.filter((block) => block.type !== 'button').map(blockText),
    `${kind.closing}\n`,
    t.regards,
    `${t.family}\n`,
    '--',
    'Elferhütte',
    address,
    `${t.phone}: +43 5226 2818`,
    'haas@elferhuette.at',
    home,
    `${t.vat}: ATU30881105`,
    `${t.legal}: ${legal}\n`,
  ].join('\n');

  return { subject: kind.subject, html, text };
}

function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

const base64Lines = (bytes: Uint8Array) => toBase64(bytes).replace(/.{76}(?=.)/g, '$&\r\n');
const utf8 = (value: string) => new TextEncoder().encode(value);

/** Encodes a header value (RFC 2047); line breaks cannot start a new header. */
function headerText(value: string): string {
  const clean = value.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  const words: string[] = [];
  let part = '';
  for (const char of clean) {
    if (utf8(part + char).length > 42) {
      words.push(part);
      part = '';
    }
    part += char;
  }
  if (part) words.push(part);
  return words.map((word) => `=?utf-8?B?${toBase64(utf8(word))}?=`).join('\r\n ');
}

/** Builds an .eml file that classic Outlook opens as an editable, unsent draft. */
export function buildDraft(reply: Reply, prices: Prices, logoPng: Uint8Array): string {
  const { subject, html, text } = renderEmail(reply, prices, `cid:${LOGO_CID}`);
  const crlf = (value: string) => utf8(value.replace(/\r?\n/g, '\r\n'));
  const email = reply.email.replace(/[\s<>\u0000-\u001f\u007f]/g, '');
  const part = (headers: string[], bytes: Uint8Array) =>
    [...headers, 'Content-Transfer-Encoding: base64', '', base64Lines(bytes)].join('\r\n');

  return [
    ...(email ? [`To: ${reply.name ? `${headerText(reply.name)}\r\n <${email}>` : email}`] : []),
    `Subject: ${headerText(subject)}`,
    'X-Unsent: 1',
    'MIME-Version: 1.0',
    'Content-Type: multipart/alternative; boundary="=_elfer_alt"',
    '',
    '--=_elfer_alt',
    part(['Content-Type: text/plain; charset="utf-8"'], crlf(text)),
    '--=_elfer_alt',
    'Content-Type: multipart/related; type="text/html"; boundary="=_elfer_rel"',
    '',
    '--=_elfer_rel',
    part(['Content-Type: text/html; charset="utf-8"'], crlf(html)),
    '--=_elfer_rel',
    part(
      [
        'Content-Type: image/png; name="elferhuette-logo.png"',
        `Content-ID: <${LOGO_CID}>`,
        'Content-Disposition: inline; filename="elferhuette-logo.png"',
      ],
      logoPng,
    ),
    '--=_elfer_rel--',
    '',
    '--=_elfer_alt--',
    '',
  ].join('\r\n');
}

/** Sorts children into price groups; `certain` is false if the ages are missing or unclear. */
export function groupChildren(count: number, ages: string) {
  const numbers = (ages.match(/\d+/g) ?? []).map(Number);
  const certain = count === 0 || (numbers.length === count && numbers.every((age) => age < 18) && !/mon|mes|bab/i.test(ages));
  if (!certain) return { childrenFree: 0, childrenReduced: 0, childrenFull: count, certain };
  const known = count === 0 ? [] : numbers;
  return {
    childrenFree: known.filter((age) => age < 3).length,
    childrenReduced: known.filter((age) => age >= 3 && age < 10).length,
    childrenFull: known.filter((age) => age >= 10).length,
    certain,
  };
}

export interface LinkData {
  reply: Reply;
  childAges: string;
  childAgesCertain: boolean;
}

/** Reads the data that api/inquiry.js puts after the # of the links in the enquiry email. */
export function parseLink(hash: string): LinkData | null {
  const match = hash.match(/^#(angebot|bestaetigung)\.([\w-]+)$/);
  if (!match) return null;
  let data: Record<string, unknown>;
  try {
    const binary = atob(match[2].replaceAll('-', '+').replaceAll('_', '/'));
    data = JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))));
  } catch {
    return null;
  }
  if (!data || typeof data !== 'object') return null;

  const string = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '');
  const date = (value: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(value)) && !Number.isNaN(Date.parse(String(value))) ? String(value) : '');
  const count = (value: unknown) => Math.min(50, Math.max(0, Math.trunc(Number(value)) || 0));
  const oneOf = <T extends string>(value: unknown, options: readonly T[]) => options.find((option) => option === value) ?? options[0];

  const childAges = string(data.g, 100);
  const { certain, ...children } = groupChildren(count(data.c), childAges);
  return {
    reply: {
      ...defaultReply,
      kind: match[1] === 'bestaetigung' ? 'confirmation' : 'offer',
      lang: oneOf(data.l, ['de', 'en', 'it'] as const),
      name: string(data.n, 120),
      email: string(data.e, 254),
      arrival: date(data.a),
      departure: date(data.d),
      adults: count(data.p),
      ...children,
      room: oneOf(data.r, ['other', 'double', 'quad', 'five', 'eight'] as const),
      board: oneOf(data.b, ['breakfast', 'halfBoard'] as const),
    },
    childAges,
    childAgesCertain: certain,
  };
}

/** Points to check before sending. `missing` blocks the export, `hints` do not. */
export function checkReply(reply: Reply, today: string): { missing: string[]; hints: string[] } {
  const missing: string[] = [];
  const hints: string[] = [];
  if (!reply.name) missing.push('Name des Gastes');
  if (!reply.arrival) missing.push('Anreise');
  if (!reply.departure) missing.push('Abreise');
  const nights = countNights(reply.arrival, reply.departure);
  if (nights <= 0) missing.push('Abreise nach der Anreise');
  if (payingGuests(reply) < 1) missing.push('Anzahl der Gäste');
  if (reply.room === 'other' && !reply.roomText) missing.push('Zimmer');

  if (!reply.email) hints.push('Die E-Mail-Adresse des Gastes fehlt.');
  const persons = reply.adults + reply.childrenFree + reply.childrenReduced + reply.childrenFull;
  if (persons > roomBeds[reply.room]) hints.push(`${persons} Gäste, aber das Zimmer hat nur ${roomBeds[reply.room]} Betten.`);
  if (reply.arrival) {
    const daysLeft = countNights(today, reply.arrival);
    if (daysLeft < 0) hints.push('Die Anreise liegt in der Vergangenheit.');
    else if (daysLeft <= 10 && reply.kind === 'confirmation' && reply.deposit > 0)
      hints.push('Anreise in höchstens 10 Tagen: Die Zahlungsfrist von 10 Tagen für die Anzahlung passt nicht.');
  }
  if (nights > 0 && !reply.holiday) {
    // Does the stay include a night from 24 December to 1 January?
    const start = Date.parse(reply.arrival);
    const holidayNight = Array.from({ length: Math.min(nights, 366) }, (_, i) => new Date(start + i * 86400000).toISOString().slice(5, 10)).some(
      (day) => day >= '12-24' || day === '01-01',
    );
    if (holidayNight) hints.push('Aufenthalt über Weihnachten / Neujahr: Zuschlag prüfen.');
  }
  return { missing, hints };
}
