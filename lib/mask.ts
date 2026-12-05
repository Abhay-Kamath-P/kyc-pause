function placeholder(secret: string) {
  const length = [...secret].length;
  return length >= 9 ? "[private]" : "•".repeat(Math.min(length, 3));
}

const privateValue = (_match: string, label: string, value: string) => {
  const secret = value.replace(/\.+$/, "");
  if (/^(?:never|not|no|do|don['’]t|avoid|only|please|reply|send|share|keep|enter|use|required|expires|is|was)[!?]*$/i.test(secret)) {
    return label + value;
  }
  return label + placeholder(secret) + value.slice(secret.length);
};

const passwordAssignment = /\b(password(?:[^\S\r\n]+is\b[^\S\r\n]*[:=]?|[^\S\r\n]*[:=])[^\S\r\n]*)((?:"(?:\\[^\r\n]|[^"\\\r\n])*"|'(?:\\[^\r\n]|[^'\\\r\n])*'|“[^”\r\n]*”|‘[^’\r\n]*’)(?=$|[\s.,;!?])|[^\s]+)/giu;
const quotePairs: Record<string, string> = { '"': '"', "'": "'", "“": "”", "‘": "’" };
const maskedValue = /^(?:\[private\]|•{1,3})$/;

function maskPassword(match: string, label: string, value: string) {
  const quote = quotePairs[value[0]];
  if (quote && value.length >= 2 && value.endsWith(quote)) {
    const secret = value.slice(1, -1);
    return maskedValue.test(secret) ? match : label + value[0] + placeholder(secret) + quote;
  }
  if (/^\.+$/.test(value)) return label + placeholder(value);
  return maskedValue.test(value.replace(/\.+$/, "")) ? match : privateValue(match, label, value);
}

function maskUrl(value: string) {
  return "[url]" + (value.match(/[.,;!?]+$/)?.[0] ?? "");
}

export function maskMessage(message: string) {
  return message
    .replace(/\b((?:otp|pin|passcode|password|verification code|security code|cvv)\b(?:[^\S\r\n]+is\b)?[^\S\r\n]*[:=]?[^\S\r\n]*)(\p{Nd}(?:[\p{Zs}\t.-]*\p{Nd}){2,})(?![\p{L}\p{N}])/giu, privateValue)
    .replace(passwordAssignment, maskPassword)
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi, maskUrl)
    .replace(/\b[\w.+-]+@[\w.-]+\b/g, "[…]")
    .replace(/\b(?:[\p{L}\p{N}][\p{L}\p{N}-]*\.)+(?:com|in|org|net|io|bank|co|xyz|app|me|ly|info|online|site|top|click|live|link)\b(?:[/?#][^\s<>"']*)?/giu, "[…]")
    .replace(/\b([a-z]{5}\d{4}[a-z])\b/gi, "[ID]")
    .replace(/\b((?:otp|pin|passcode|password|verification code|security code|cvv|account number|card number|customer id|reference id)(?:\s+(?:is|number))?\s*[:=]\s*)([\p{L}\p{N}][\p{L}\p{N}_!@#$%^&*.'’-]*)/giu, privateValue)
    .replace(/\b((?:otp|pin|passcode|password|verification code|security code|cvv|account number|card number|customer id|reference id)\s+(?:is\s+)?)(?=[\p{L}\p{N}]*\p{Nd})([\p{L}\p{N}]{3,})(?![\p{L}\p{N}])/giu, privateValue)
    .replace(/(?<![\p{L}\p{N}])(?:\+\p{Nd}{1,3}[\p{Zs}\t.-]*)?\p{Nd}(?:[\p{Zs}\t.-]*\p{Nd}){5,}(?![\p{L}\p{N}])/gu, "[…]")
    .replace(/(?<![\p{L}\p{N}])\p{Nd}{4,5}(?![\p{L}\p{N}])/gu, "[…]");
}
