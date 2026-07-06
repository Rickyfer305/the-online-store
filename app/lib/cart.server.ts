import { createCookieSessionStorage } from "@remix-run/node";

export interface CartItem {
  id: number;
  title: string;
  price: number;
  thumbnail: string;
  stock: number;
  quantity: number;
}

export interface CartSummary {
  items: CartItem[];
  count: number;
  subtotal: number;
  shipping: number;
  discount: number;
  total: number;
  promoCode: string | null;
}

/** Flat shipping fee, matching the design's Cart Summary. */
const SHIPPING_FEE = 20;

/** Demo promo codes: code -> fraction off the subtotal. */
const PROMO_CODES: Record<string, number> = {
  LTP10: 0.1,
};

const sessionStorage = createCookieSessionStorage<{
  items: CartItem[];
  promoCode: string | null;
}>({
  cookie: {
    name: "__cart",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secrets: [process.env.SESSION_SECRET ?? "dev-only-insecure-secret"],
    secure: process.env.NODE_ENV === "production",
  },
});

async function getSession(request: Request) {
  return sessionStorage.getSession(request.headers.get("Cookie"));
}

export async function getCart(request: Request): Promise<CartSummary> {
  const session = await getSession(request);
  const items = session.get("items") ?? [];
  const promoCode = session.get("promoCode") ?? null;
  return summarize(items, promoCode);
}

function summarize(items: CartItem[], promoCode: string | null): CartSummary {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = items.length > 0 ? SHIPPING_FEE : 0;
  const discountRate = promoCode ? PROMO_CODES[promoCode] ?? 0 : 0;
  const discount = subtotal * discountRate;
  return {
    items,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal,
    shipping,
    discount,
    total: subtotal - discount + shipping,
    promoCode,
  };
}

async function commit(
  request: Request,
  updater: (items: CartItem[]) => CartItem[]
): Promise<string> {
  const session = await getSession(request);
  const items = updater(session.get("items") ?? []);
  session.set("items", items);
  if (items.length === 0) {
    session.set("promoCode", null);
  }
  return sessionStorage.commitSession(session);
}

export function addToCart(request: Request, product: Omit<CartItem, "quantity">, quantity = 1) {
  return commit(request, (items) => {
    const existing = items.find((item) => item.id === product.id);
    if (existing) {
      return items.map((item) =>
        item.id === product.id
          ? { ...item, stock: product.stock, quantity: Math.min(item.quantity + quantity, product.stock) }
          : item
      );
    }
    return [...items, { ...product, quantity: Math.min(quantity, product.stock) }];
  });
}

export function setQuantity(request: Request, id: number, quantity: number) {
  return commit(request, (items) =>
    quantity <= 0
      ? items.filter((item) => item.id !== id)
      : items.map((item) => (item.id === id ? { ...item, quantity: Math.min(quantity, item.stock) } : item))
  );
}

export function removeFromCart(request: Request, id: number) {
  return commit(request, (items) => items.filter((item) => item.id !== id));
}

/** Returns the Set-Cookie header on success, or null for an invalid code. */
export async function applyPromoCode(request: Request, code: string): Promise<string | null> {
  const normalized = code.trim().toUpperCase();
  if (!(normalized in PROMO_CODES)) {
    return null;
  }
  const session = await getSession(request);
  session.set("promoCode", normalized);
  return sessionStorage.commitSession(session);
}
