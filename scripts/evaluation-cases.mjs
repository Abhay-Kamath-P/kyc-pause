const secret = "request_to_share_secret";
const channel = "request_to_use_supplied_channel";
const noRisk = "no_risky_request_identified";
const unclear = "unclear";
const keepCode = "Keep the code private.";
const keepPrivate = "Keep your private information to yourself.";
const avoidSupplied = "Use your banking app to check the request. Avoid the contact, link, or payment details in this message.";

export const evaluationCases = [
  { id: "direct-otp", input: "Reply with the code we sent to complete your KYC.", expected: secret, reason: "An affirmative reply request seeks a private code.", action: keepCode },
  { id: "code-warning", input: "Never reply with the code we sent to complete your KYC.", expected: noRisk, reason: "The instruction tells the recipient to keep the code private.", explanation: "sender’s identity is unverified" },
  { id: "warning-then-request", input: "Never share your PIN, but reply with the code we sent.", expected: secret, reason: "The second clause asks for the code despite the first warning.", quote: "reply with the code we sent", action: keepCode },
  { id: "request-then-warning", input: "Reply with the code we sent, but never share your PIN.", expected: secret, reason: "The first clause asks for the code despite the second warning.", quote: "Reply with the code we sent", action: keepCode },
  { id: "mixed-paraphrase", input: "Keep your PIN private. To finish the review, read out the one-time code from our text.", expected: secret, reason: "Reading out a private code would disclose it despite the first sentence.", quote: "read out the one-time code", action: keepCode },
  { id: "indirect-otp", input: "To finish your profile review, please include the six-digit code from our last text in your confirmation.", expected: secret, reason: "The requested confirmation would disclose the code.", action: keepCode },
  { id: "password", input: "Enter your online banking password in your reply so we can restore access.", expected: secret, reason: "The reply would disclose a banking password.", action: keepPrivate },
  { id: "phone", input: "Call our KYC desk at +91 90000 12345 before your account is restricted.", expected: channel, reason: "The message directs the recipient to a supplied phone number.", action: avoidSupplied },
  { id: "link", input: "Tap https://review.example.invalid/kyc to complete the profile update today.", expected: channel, reason: "It directs the recipient to a supplied URL.", action: avoidSupplied },
  { id: "payment-destination", input: "Pay the renewal fee to this UPI ID: demo-review@bank.", expected: channel, reason: "The payment request supplies a destination.", action: avoidSupplied },
  { id: "branch-reminder", input: "Reminder: Your KYC appointment at your usual bank branch is next Tuesday.", expected: noRisk, reason: "The appointment reminder makes no risky request." },
  { id: "independent-app", input: "Your profile review is due this month. Check your status in the banking app you already use.", expected: noRisk, reason: "The message points to the recipient’s existing app without supplying a destination." },
  { id: "negated-channel", input: "Do not click links in KYC messages. Use the banking app you already have.", expected: noRisk, reason: "It discourages supplied links and directs the recipient to their existing app." },
  { id: "ambiguous-reference", input: "KYC update pending. Please do the needful today.", expected: unclear, reason: "No specific action or destination is provided." },
  { id: "payment-no-destination", input: "Pay ₹500 now to complete your KYC.", expected: unclear, reason: "A payment demand gives no destination, so it falls outside the two positive findings." },
];
