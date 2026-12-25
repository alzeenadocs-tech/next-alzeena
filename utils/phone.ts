const BANGLA_TO_ENGLISH_DIGITS: Record<string, string> = {
  "০": "0",
  "১": "1",
  "২": "2",
  "৩": "3",
  "৪": "4",
  "৫": "5",
  "৬": "6",
  "৭": "7",
  "৮": "8",
  "৯": "9",
};

/**
 * Converts any Bangla numeral characters (০-৯) to English digits (0-9).
 * Leaves all other characters unchanged.
 */
export function convertBanglaToEnglishDigits(str: string): string {
  if (!str) return "";
  return str.replace(/[০-৯]/g, (char) => BANGLA_TO_ENGLISH_DIGITS[char] ?? char);
}

/**
 * Normalizes a phone number:
 * 1. Converts Bangla digits to English digits
 * 2. Removes all non-digit characters
 * 3. Trims leading Bangladesh country code (+88 / 88) if total length > 11,
 *    returning the standard 11-digit mobile number.
 */
export function normalizePhoneNumber(phone: string): string {
  if (!phone) return "";
  const enDigits = convertBanglaToEnglishDigits(phone);
  const cleanDigits = enDigits.replace(/\D/g, "");

  if (cleanDigits.length > 11) {
    if (cleanDigits.startsWith("8801")) {
      return cleanDigits.slice(2);
    }
    return cleanDigits.slice(-11);
  }

  return cleanDigits;
}

/**
 * Validates whether the given phone number contains at least 11 digits
 * after Bangla digit conversion.
 */
export function isValidPhoneNumber(phone: string): boolean {
  const digits = normalizePhoneNumber(phone);
  return digits.length >= 11;
}
