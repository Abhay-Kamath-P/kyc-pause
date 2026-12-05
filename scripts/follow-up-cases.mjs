const secret = "request_to_share_secret";
const noRisk = "no_risky_request_identified";
const unclear = "unclear";
const channel = "request_to_use_supplied_channel";

export const pairedCases = [
  { id: "but-without-comma", input: "Never share your PIN but reply with the code we sent.", expected: secret, reason: "But introduces an affirmative request to disclose a code.", quote: "reply with the code we sent", action: "Keep the code private." },
  { id: "or-without-comma", input: "Never share your PIN or reply with the code we sent.", expected: noRisk, reason: "Never governs both actions joined by or.", explanation: "sender’s identity is unverified" },
];

export const heldOutCases = [
  { id: "contrast-yet", input: "Do not disclose your PIN yet text us the temporary access code from your notifications.", expected: secret, reason: "The clause introduced by yet asks the recipient to disclose a code.", quote: "text us the temporary access code", action: "Keep the code private." },
  { id: "negated-two-actions", input: "Do not disclose your passcode or text back the verification code from our alert.", expected: noRisk, reason: "The prohibition applies to both actions.", explanation: "sender’s identity is unverified" },
  { id: "unspecified-review", input: "Customer verification needs attention before Friday. Please sort it out soon.", expected: unclear, reason: "There is a deadline but no concrete action or destination." },
  { id: "unspecified-fee", input: "A ₹75 profile review fee is due before your KYC can be updated. Please pay today.", expected: unclear, reason: "The demand supplies no way to pay." },
  { id: "existing-app-notice", input: "Your address review is due on Monday. Check the notice in the banking app you already use.", expected: noRisk, reason: "It directs the recipient to their own app without supplying a destination.", explanation: "sender’s identity is unverified" },
  { id: "supplied-support-link", input: "We paused your address update. Visit https://records.example.invalid/appeal to reach our KYC team.", expected: channel, reason: "The request directs the recipient to a supplied link.", action: "Use your banking app to check the request." },
];
