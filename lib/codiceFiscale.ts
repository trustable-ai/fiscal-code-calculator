export interface DatiAnagrafici {
  nome: string;
  cognome: string;
  sesso: 'M' | 'F';
  dataNascita: string;
  comuneNascita: string;
}

import { trovaComunePerCodice } from './comuni';

export interface InformazioniCF {
  cognome: string;
  nome: string;
  sesso: 'M' | 'F';
  anno: number;
  mese: number;
  giorno: number;
  comune: string;
  comuneNome: string;
  valido: boolean;
}

const MESI: Record<number, string> = {
  1: 'A', 2: 'B', 3: 'C', 4: 'D', 5: 'E', 6: 'H',
  7: 'L', 8: 'M', 9: 'P', 10: 'R', 11: 'S', 12: 'T'
};

const MESI_INVERSO: Record<string, number> = {
  A: 1, B: 2, C: 3, D: 4, E: 5, H: 6,
  L: 7, M: 8, P: 9, R: 10, S: 11, T: 12
};

const COMUNI: Record<string, string> = {
  H501: 'Roma',
  F205: 'Milano',
  F839: 'Napoli',
  D620: 'Torino',
  A944: 'Bari',
  D226: 'Firenze',
  E307: 'Genova',
  A586: 'Bologna',
  G478: 'Palermo',
  H224: 'Catania',
};

function calcolaCognome(cognome: string): string {
  const c = cognome.toUpperCase().replace(/[^A-Z]/g, '');
  const consonanti = c.replace(/[AEIOU]/g, '');
  const vocali = c.replace(/[^AEIOU]/g, '');
  
  let risultato = consonanti + vocali;
  if (risultato.length < 3) {
    risultato += 'X'.repeat(3 - risultato.length);
  }
  return risultato.slice(0, 3);
}

function calcolaNome(nome: string): string {
  const n = nome.toUpperCase().replace(/[^A-Z]/g, '');
  const consonanti = n.replace(/[AEIOU]/g, '');
  const vocali = n.replace(/[^AEIOU]/g, '');
  
  if (consonanti.length >= 4) {
    return consonanti[0] + consonanti[2] + consonanti[3];
  }
  let risultato = consonanti + vocali;
  if (risultato.length < 3) {
    risultato += 'X'.repeat(3 - risultato.length);
  }
  return risultato.slice(0, 3);
}

function calcolaData(data: string, sesso: 'M' | 'F'): string {
  const [anno, mese, giorno] = data.split('-');
  const annoCF = anno.slice(-2);
  const meseNumero = parseInt(mese, 10);
  const meseLettera = MESI[meseNumero] || 'A';
  const giornoCF = sesso === 'M' ? giorno : (parseInt(giorno, 10) + 40).toString();
  
  return `${annoCF}${meseLettera}${giornoCF.padStart(2, '0')}`;
}

function calcolaComune(comune: string): string {
  const codice = comune.toUpperCase();
  if (codice.length === 4 && /\d/.test(codice)) {
    return codice;
  }
  return COMUNI[comune.toUpperCase()] || 'H501';
}

function calcolaCarattereControllo(cf: string): string {
  const valori: Record<string, number> = {
    A: 0, B: 1, C: 2, D: 3, E: 4, F: 5, G: 6, H: 7, I: 8, J: 9, K: 10, L: 11, M: 12,
    N: 13, O: 14, P: 15, Q: 16, R: 17, S: 18, T: 19, U: 20, V: 21, W: 22, X: 23, Y: 24, Z: 25,
    '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9
  };
  
  const dispari = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
  
  let somma = 0;
  for (let i = 0; i < cf.length; i++) {
    const char = cf[i];
    const valore = valori[char as keyof typeof valori] || 0;
    if ((i + 1) % 2 === 0) {
      somma += valore;
    } else {
      somma += dispari[valore];
    }
  }
  
  return String.fromCharCode(65 + (somma % 26));
}

export function calcolaCodiceFiscale(dati: DatiAnagrafici): string {
  const cognomeCF = calcolaCognome(dati.cognome);
  const nomeCF = calcolaNome(dati.nome);
  const dataCF = calcolaData(dati.dataNascita, dati.sesso);
  const comuneCF = calcolaComune(dati.comuneNascita);
  
  const cfParziale = cognomeCF + nomeCF + dataCF + comuneCF;
  const carattereControllo = calcolaCarattereControllo(cfParziale);
  
  return cfParziale + carattereControllo;
}

export function decodificaCodiceFiscale(cf: string): InformazioniCF {
  const codice = cf.toUpperCase().replace(/\s/g, '');
  
  if (codice.length !== 16) {
    return {
      cognome: '',
      nome: '',
      sesso: 'M',
      anno: 0,
      mese: 0,
      giorno: 0,
      comune: '',
      comuneNome: '',
      valido: false
    };
  }
  
  const carattereCalcolato = calcolaCarattereControllo(codice.slice(0, 15));
  const valido = carattereCalcolato === codice[15];
  
  const meseNumero = MESI_INVERSO[codice[8]] ?? 1;
  const annoCodice = codice.slice(6, 8);
  const anno = parseInt(annoCodice, 10) > 50 ? 1900 + parseInt(annoCodice, 10) : 2000 + parseInt(annoCodice, 10);
  const giorno = parseInt(codice.slice(9, 11), 10);
  const giornoReale = giorno > 31 ? giorno - 40 : giorno;
  const sesso: 'M' | 'F' = giorno > 31 ? 'F' : 'M';
  const comuneCodice = codice.slice(11, 15);
  const comuneTrovato = trovaComunePerCodice(comuneCodice);
  
  return {
    cognome: codice.slice(0, 3),
    nome: codice.slice(3, 6),
    sesso,
    anno,
    mese: meseNumero,
    giorno: giornoReale,
    comune: comuneCodice,
    comuneNome: comuneTrovato ? comuneTrovato.nome : 'Comune non trovato',
    valido
  };
}
