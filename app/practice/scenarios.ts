type Choice = { id: string; label: string; feedback?: string };

type Scenario = {
  id: string;
  message: string;
  choices: readonly [Choice, Choice, Choice];
  correctChoice: string;
  evidence: string;
  explanation: string;
};

export const scenarios: readonly Scenario[] = [
  {
    id: "mixed-instructions",
    message: "Never share your PIN. To complete KYC, reply with the six-digit code we just sent.",
    choices: [
      { id: "reply", label: "Reply with the six-digit code.", feedback: "A reply would give the sender a private code they could use." },
      { id: "ask-sender", label: "Ask the sender to confirm their identity.", feedback: "An answer from the same sender cannot independently verify who they are." },
      { id: "open-app", label: "Open my usual banking app and check KYC there." },
    ],
    correctChoice: "open-app",
    evidence: "reply with the six-digit code we just sent",
    explanation: "The warning about your PIN may sound reassuring. The second sentence still asks you to give the sender a private code.",
  },
  {
    id: "supplied-contact",
    message: "Your account will be restricted tonight. Call [example number] now to update your KYC.",
    choices: [
      { id: "in-app-support", label: "Open my usual banking app and find support there." },
      { id: "call", label: "Call the number in the message.", feedback: "Calling the supplied number lets the message sender choose who you speak to." },
      { id: "reply", label: "Reply and ask for more time.", feedback: "A reply still goes to the unverified sender and does not confirm there is a restriction." },
    ],
    correctChoice: "in-app-support",
    evidence: "Call [example number] now to update your KYC",
    explanation: "The threatened restriction adds urgency. Use the support option in the banking app you already use so you choose how to contact the bank.",
  },
  {
    id: "routine-reminder",
    message: "A quick reminder to review your KYC status next time you open your usual banking app.",
    choices: [
      { id: "reply", label: "Reply with my account details to check sooner.", feedback: "Sharing account details would disclose private information to an unverified sender." },
      { id: "usual-app", label: "Review my KYC status next time I open my usual banking app." },
      { id: "ask-sender", label: "Ask the sender to send me a direct link.", feedback: "A link from the sender would introduce a destination you have not verified." },
    ],
    correctChoice: "usual-app",
    evidence: "next time you open your usual banking app",
    explanation: "The wording asks you to check inside your usual app. It contains no request to share a secret or use a supplied contact. The sender’s identity remains unverified.",
  },
];
