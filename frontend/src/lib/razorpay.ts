import { api } from "../api";

declare global {
  interface Window {
    Razorpay: any;
  }
}

let loading: Promise<void> | null = null;
function loadScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://checkout.razorpay.com/v1/checkout.js";
      s.onload = () => resolve();
      s.onerror = () => {
        loading = null;
        reject(new Error("Couldn't load the payment window. Check your connection."));
      };
      document.body.appendChild(s);
    });
  }
  return loading;
}

/** Opens Razorpay Checkout for a booking. Resolves once the payment is verified by the server. */
export async function payForBooking(
  bookingId: string,
  user: { name: string; email: string; phone?: string | null }
): Promise<{ status: string }> {
  const order = await api<{ keyId: string; orderId: string; amount: number; currency: string }>(
    `/payments/order/${bookingId}`,
    { method: "POST" }
  );
  await loadScript();
  return new Promise((resolve, reject) => {
    const rz = new window.Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "BEFAST Healthcare",
      description: "Home care visit",
      prefill: { name: user.name, email: user.email, contact: user.phone ?? "" },
      theme: { color: "#087578" },
      handler: async (resp: Record<string, string>) => {
        try {
          resolve(await api("/payments/verify", { body: resp }));
        } catch (e) {
          reject(e);
        }
      },
      modal: { ondismiss: () => reject(new Error("Payment cancelled. Your slot is held for a few minutes.")) },
    });
    rz.on("payment.failed", (r: any) => reject(new Error(r?.error?.description ?? "Payment failed. Please try again.")));
    rz.open();
  });
}
