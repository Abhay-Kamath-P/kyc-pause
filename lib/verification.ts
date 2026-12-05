import type { Finding } from "./contract";

export const verificationAdvice = "Open your banking app yourself to check the request.";

export const verificationSteps = {
  request_to_share_secret: [
    "Keep the code, PIN, or other private information to yourself.",
    "Open the banking app you normally use and look for your KYC status.",
  ],
  request_to_use_supplied_channel: [
    "Open the banking app you normally use.",
    "Use the support option inside that app to check the request.",
  ],
  no_risky_request_identified: [
    "Open the banking app you normally use.",
    "Look for the reminder in your notifications or KYC status.",
  ],
  unclear: [
    "Pause before acting on the message.",
    "Open your banking app and ask through its support option whether anything is due.",
  ],
} as const satisfies Record<Finding, readonly [string, string]>;
