const VERIFY_URL = "https://www.google.com/recaptcha/api/siteverify";

type SiteVerifyResponse = {
  success: boolean;
  hostname?: string;
  "error-codes"?: string[];
};

/**
 * Verifies a reCAPTCHA v2 token with Google. Tokens are single-use and expire
 * after ~2 minutes, so the client must reset the widget after every submit.
 */
export async function verifyRecaptcha(token: unknown): Promise<boolean> {
  if (typeof token !== "string" || !token) return false;

  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret) {
    console.error("RECAPTCHA_SECRET_KEY is not set; rejecting submission");
    return false;
  }

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error("reCAPTCHA verify HTTP error:", res.status);
      return false;
    }
    const data = (await res.json()) as SiteVerifyResponse;
    if (!data.success) {
      console.warn("reCAPTCHA verification failed:", data["error-codes"]);
    }
    return data.success === true;
  } catch (error) {
    console.error("reCAPTCHA verify request failed:", error);
    return false;
  }
}

export const CAPTCHA_FAILED_MESSAGE =
  "Captcha verification failed. Please complete the captcha and try again.";
