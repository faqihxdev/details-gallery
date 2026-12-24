export type PhoneParseResult =
  | { formatted: string; error?: undefined }
  | { error: string; formatted?: undefined };

export function readPhone(raw: string): PhoneParseResult {
  const value = raw.trim();
  if (!value) return { error: 'Enter a phone number.' };
  if (/[^\d\s\-().+]/.test(value)) {
    return { error: 'Use digits only. Spaces, dashes and +65 are fine.' };
  }

  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('0065')) digits = digits.slice(4);
  else if (value.startsWith('+') && digits.startsWith('65')) digits = digits.slice(2);
  else if (digits.length === 10 && digits.startsWith('65')) digits = digits.slice(2);

  if (digits.length !== 8) {
    const n = digits.length;
    return { error: `That’s ${n} ${n === 1 ? 'digit' : 'digits'}. Singapore numbers have 8.` };
  }

  if (!/^[3689]/.test(digits)) {
    return { error: 'Singapore numbers start with 3, 6, 8 or 9.' };
  }

  return { formatted: `${digits.slice(0, 4)} ${digits.slice(4)}` };
}
