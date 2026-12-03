export class CustomerApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "CustomerApiError";
  }
}

function errorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const message = (payload as { message?: unknown }).message;
  if (typeof message === "string") return message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === "string").join(", ");
  }
  return fallback;
}

export async function customerRequest<T>(
  route: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${route.replace(/^\/+/, "")}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error("The account service could not be reached. Try again.");
  }

  const text = await response.text();
  let payload: unknown = {};
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error("The account service returned an invalid response.");
    }
  }
  if (!response.ok) {
    throw new CustomerApiError(
      errorMessage(payload, `Request failed (${response.status}).`),
      response.status,
    );
  }
  return payload as T;
}

export async function initializeInvoicePayment(invoiceId: string) {
  const callbackUrl = `${window.location.origin}/checkout/return`;
  const result = await customerRequest<{ authorizationUrl?: string }>(
    "commerce/payments/initialize",
    {
      method: "POST",
      body: JSON.stringify({
        invoiceId,
        provider: "PAYSTACK",
        callbackUrl,
      }),
    },
  );
  if (!result.authorizationUrl) {
    throw new Error("Paystack did not return a checkout link.");
  }
  window.location.assign(result.authorizationUrl);
}
