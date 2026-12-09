const numbers = { egy: 1, két: 2, kettő: 2, három: 3, négy: 4, öt: 5, hat: 6, hét: 7, nyolc: 8, kilenc: 9, tíz: 10 };
const simple = { előző: 'previous', következő: 'next', felolvasás: 'read', 'időzítő leállítása': 'cancel' };

export function cookVoiceCommand(transcript) {
  if (typeof transcript !== 'string') return null;
  const command = transcript.toLocaleLowerCase('hu').trim().replace(/[.!?]+$/, '').replace(/\s+/g, ' ');
  if (Object.hasOwn(simple, command)) return { type: simple[command] };
  const time = command.match(/^időzítő[, ]+([\p{L}\d]+) perc(?:re)?$/u)?.[1];
  if (!time) return null;
  const minutes = Object.hasOwn(numbers, time) ? numbers[time] : Number(time);
  return Number.isInteger(minutes) && minutes > 0 && minutes <= 180 ? { type: 'timer', minutes } : null;
}

export const recognitionMessage = (reason) => ({
  'not-allowed': 'A mikrofonengedély hiányzik. Engedélyezd ezt az oldalt a böngésző beállításaiban.',
  'service-not-allowed': 'A beszédfelismerő szolgáltatás hozzáférése nincs engedélyezve.',
  'audio-capture': 'A böngésző nem talál használható mikrofont.',
  network: 'A beszédfelismerő szolgáltatás kapcsolata megszakadt.',
  'no-speech': 'Nem hallottam hangparancsot. Próbáld újra.',
  aborted: '',
}[reason] ?? 'A beszédfelismerés nem sikerült.');
