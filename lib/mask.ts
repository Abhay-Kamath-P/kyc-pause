// Keep the placeholders free of digits and separators used by the patterns.
const privateValue = (_match: string, label: string, value: string) => {
  const secret = value.replace(/\.+$/, "");
  if (/^(?:never|not|no|do|don['’]t|avoid|only|please|reply|send|share|keep|enter|use|required|expires|is|was)[!?]*$/i.test(secret)) {
    return label + value;
  }
  const placeholder = secret.length >= 9 ? "[private]" : "•".repeat(Math.min(secret.length, 3));
  return label + placeholder + value.slice(secret.length);
};

function maskUrl(value: string) {
  return "[url]" + (value.match(/[.,;!?]+$/)?.[0] ?? "");
}

export function maskMessage(message: string) {
  return message
    .replace(/\b(?:https?:\/\/|www\.)[^\s<>"']+/gi, maskUrl)
    .replace(/\b[\w.+-]+@[\w.-]+\b/g, "[…]")
    .replace(/\b(?:[\p{L}\p{N}][\p{L}\p{N}-]*\.)+(?:com|in|org|net|io|bank|co|xyz|app|me|ly|info|online|site|top|click|live|link)\b(?:[/?#][^\s<>"']*)?/giu, "[…]")
    .replace(/\b([a-z]{5}\d{4}[a-z])\b/gi, "[ID]")
    .replace(/\b((?:otp|pin|passcode|password|verification code|security code|cvv|account number|card number|customer id|reference id)(?:\s+(?:is|number))?\s*[:=]\s*)([\p{L}\p{N}][\p{L}\p{N}_!@#$%^&*.'’-]*)/giu, privateValue)
    .replace(/\b((?:otp|pin|passcode|password|verification code|security code|cvv|account number|card number|customer id|reference id)\s+(?:is\s+)?)(?=[\p{L}\p{N}]*\d)([\p{L}\p{N}]{3,})\b/giu, privateValue)
    .replace(/(?:\+\d{1,3}[ .-]?)?\b\d(?:[ .-]?\d){5,}\b/g, "[…]")
    .replace(/\b\d{4,5}\b/g, "[…]");
}
