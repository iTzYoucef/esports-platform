import type { AuthError } from "@supabase/supabase-js";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "Wrong email or password.",
  email_not_confirmed: "Confirm your email first.",
  otp_expired: "That code is wrong or has expired. Check it, or ask for a new one.",
  over_email_send_rate_limit: "Too many emails were sent. Wait a few minutes and try again.",
  over_request_rate_limit: "Too many attempts. Wait a few minutes and try again.",
  weak_password: "Choose a stronger password.",
  user_already_exists: "This email already has an account. Log in instead.",
  email_address_invalid: "That email address cannot be used.",
  email_address_not_authorized: "The confirmation email could not be sent. Please tell the site's support.",
};

export function authMessage(error: AuthError): string {
  if (!MESSAGES[error.code ?? ""]) console.error("Auth error:", error.code, error.message);
  return MESSAGES[error.code ?? ""] ?? "Something went wrong. Try again in a moment.";
}
