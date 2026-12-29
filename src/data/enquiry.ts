import type { BoardKey, RoomKey } from '../lib/replyEmail';
import { contact, type Locale } from './site';

export const enquiryEmail = contact.emailLabel;

export const enquiryAnchors: Record<Locale, string> = {
  de: 'anfrage',
  en: 'enquiry',
  it: 'richiesta',
};

/** Order of `rooms` in every language and of `prices.offers` in site.ts. */
export const roomKeys: RoomKey[] = ['double', 'quad', 'five', 'eight', 'other'];
export const boardKeys: BoardKey[] = ['breakfast', 'halfBoard'];

interface EnquiryContent {
  title: string;
  intro: string;
  name: string;
  email: string;
  phone: string;
  arrival: string;
  departure: string;
  adults: string;
  children: string;
  childAges: string;
  childAgesPlaceholder: string;
  room: string;
  rooms: string[];
  board: string;
  message: string;
  optional: string;
  submit: string;
  sending: string;
  success: {
    title: string;
    text: string;
    again: string;
  };
  note: string;
  privacyLabel: string;
  dateError: string;
  subject: string;
  fallback: {
    title: string;
    intro: string;
    gmail: string;
    outlook: string;
    copy: string;
    copied: string;
  };
}

export const enquiryContent: Record<Locale, EnquiryContent> = {
  de: {
    title: 'Unverbindliche Anfrage',
    intro: 'Teilen Sie uns Ihre Reisedaten mit – wir melden uns rasch mit einem persönlichen Angebot.',
    name: 'Name',
    email: 'E-Mail',
    phone: 'Telefon',
    arrival: 'Anreise',
    departure: 'Abreise',
    adults: 'Erwachsene',
    children: 'Kinder',
    childAges: 'Alter der Kinder',
    childAgesPlaceholder: 'z. B. 4, 9',
    room: 'Zimmer',
    rooms: ['Doppelzimmer', 'Vierbettzimmer', 'Fünfbettzimmer', 'Zimmer mit 8 Betten', 'Anderer Wunsch (siehe Nachricht)'],
    board: 'Verpflegung',
    message: 'Nachricht',
    optional: 'optional',
    submit: 'Anfrage senden',
    sending: 'Wird gesendet …',
    success: {
      title: 'Vielen Dank! Ihre Anfrage wurde gesendet.',
      text: 'Wir melden uns rasch mit einem persönlichen Angebot. Unsere Antwort geht an die folgende E-Mail-Adresse:',
      again: 'Weitere Anfrage senden',
    },
    note: 'Ihre Anfrage wird per E-Mail direkt an uns gesendet und nicht auf dieser Website gespeichert.',
    privacyLabel: 'Datenschutzerklärung',
    dateError: 'Die Abreise muss nach der Anreise liegen.',
    subject: 'Zimmeranfrage Elferhütte',
    fallback: {
      title: 'Die Anfrage konnte leider nicht gesendet werden',
      intro: `Bitte senden Sie sie auf einem dieser Wege an ${enquiryEmail}:`,
      gmail: 'In Gmail öffnen',
      outlook: 'In Outlook.com öffnen',
      copy: 'Text kopieren',
      copied: `Kopiert! Fügen Sie den Text in eine E-Mail an ${enquiryEmail} ein.`,
    },
  },
  en: {
    title: 'Non-binding enquiry',
    intro: 'Tell us your travel dates – we will get back to you quickly with a personal offer.',
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    arrival: 'Arrival',
    departure: 'Departure',
    adults: 'Adults',
    children: 'Children',
    childAges: 'Children’s ages',
    childAgesPlaceholder: 'e.g. 4, 9',
    room: 'Room',
    rooms: ['Double room', 'Four-bed room', 'Five-bed room', 'Room with 8 beds', 'Other request (see message)'],
    board: 'Meals',
    message: 'Message',
    optional: 'optional',
    submit: 'Send enquiry',
    sending: 'Sending …',
    success: {
      title: 'Thank you! Your enquiry has been sent.',
      text: 'We will get back to you quickly with a personal offer. Our reply will go to the following email address:',
      again: 'Send another enquiry',
    },
    note: 'Your enquiry is sent to us directly by email and is not stored on this website.',
    privacyLabel: 'Privacy policy',
    dateError: 'Departure must be after arrival.',
    subject: 'Room enquiry Elferhütte',
    fallback: {
      title: 'Unfortunately the enquiry could not be sent',
      intro: `Please send it to ${enquiryEmail} in one of these ways:`,
      gmail: 'Open in Gmail',
      outlook: 'Open in Outlook.com',
      copy: 'Copy text',
      copied: `Copied! Paste the text into an email to ${enquiryEmail}.`,
    },
  },
  it: {
    title: 'Richiesta senza impegno',
    intro: 'Indicateci le date del vostro viaggio: vi risponderemo rapidamente con un’offerta personale.',
    name: 'Nome',
    email: 'E-mail',
    phone: 'Telefono',
    arrival: 'Arrivo',
    departure: 'Partenza',
    adults: 'Adulti',
    children: 'Bambini',
    childAges: 'Età dei bambini',
    childAgesPlaceholder: 'ad es. 4, 9',
    room: 'Camera',
    rooms: ['Camera doppia', 'Camera a quattro letti', 'Camera a cinque letti', 'Camera con 8 letti', 'Altra richiesta (vedi messaggio)'],
    board: 'Trattamento',
    message: 'Messaggio',
    optional: 'facoltativo',
    submit: 'Invia la richiesta',
    sending: 'Invio in corso …',
    success: {
      title: 'Grazie! La vostra richiesta è stata inviata.',
      text: 'Vi risponderemo rapidamente con un’offerta personale. Invieremo la risposta al seguente indirizzo e-mail:',
      again: 'Invia un’altra richiesta',
    },
    note: 'La vostra richiesta ci viene inviata direttamente via e-mail e non viene salvata su questo sito.',
    privacyLabel: 'Informativa sulla privacy',
    dateError: 'La partenza deve essere successiva all’arrivo.',
    subject: 'Richiesta camera Elferhütte',
    fallback: {
      title: 'Purtroppo non è stato possibile inviare la richiesta',
      intro: `Inviatela a ${enquiryEmail} in uno di questi modi:`,
      gmail: 'Apri in Gmail',
      outlook: 'Apri in Outlook.com',
      copy: 'Copia il testo',
      copied: `Copiato! Incollate il testo in un’e-mail a ${enquiryEmail}.`,
    },
  },
};
