import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { Link, useFetcher, useLoaderData } from "@remix-run/react";
import { CartIcon, TrashIcon } from "~/components/Icons";
import type { CartItem } from "~/lib/cart.server";
import { applyPromoCode, getCart, removeFromCart, setQuantity } from "~/lib/cart.server";
import { formatPrice } from "~/lib/format";
import { FOCUS_RING } from "~/lib/styles";

export const meta: MetaFunction = () => [{ title: "Shopping Cart — The Online Store" }];

export async function loader({ request }: LoaderFunctionArgs) {
  return json({ cart: await getCart(request) });
}

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "set-quantity") {
    const id = Number(formData.get("id"));
    const quantity = Number(formData.get("quantity"));
    if (Number.isInteger(id) && Number.isInteger(quantity)) {
      const cookie = await setQuantity(request, id, quantity);
      return redirect("/cart", { headers: { "Set-Cookie": cookie } });
    }
  }

  if (intent === "remove") {
    const id = Number(formData.get("id"));
    if (Number.isInteger(id)) {
      const cookie = await removeFromCart(request, id);
      return redirect("/cart", { headers: { "Set-Cookie": cookie } });
    }
  }

  if (intent === "apply-promo") {
    const code = String(formData.get("code") ?? "");
    const cookie = await applyPromoCode(request, code);
    if (!cookie) {
      return json({ promoError: "That code is not valid." }, { status: 400 });
    }
    return redirect("/cart", { headers: { "Set-Cookie": cookie } });
  }

  return json({ promoError: null }, { status: 400 });
}

function CartRow({ item }: { item: CartItem }) {
  const fetcher = useFetcher();

  // Optimistic quantity: reflect the in-flight submission immediately.
  let quantity = item.quantity;
  if (fetcher.formData?.get("intent") === "set-quantity") {
    quantity = Number(fetcher.formData.get("quantity"));
  }
  const isRemoving =
    fetcher.formData?.get("intent") === "remove" ||
    (fetcher.formData?.get("intent") === "set-quantity" && quantity <= 0);

  if (isRemoving) return null;

  return (
    <li className="flex gap-4 border-b border-line py-5">
      <Link
        to={`/products/${item.id}`}
        className={`block h-20 w-20 shrink-0 bg-surface-placeholder ${FOCUS_RING}`}
      >
        <img src={item.thumbnail} alt={item.title} className="h-full w-full object-contain" />
      </Link>
      <div className="flex flex-1 flex-col gap-3">
        <div>
          <Link
            to={`/products/${item.id}`}
            className={`rounded-sm text-sm text-ink hover:underline ${FOCUS_RING}`}
          >
            {item.title}
          </Link>
          <p className="text-sm font-medium text-ink">{formatPrice(item.price)}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-col gap-1">
            {/* No lower-bound guard here on purpose: decrementing to 0 removes the line item (see setQuantity). */}
            <div className="inline-flex items-center rounded-full border border-line">
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="set-quantity" />
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="quantity" value={quantity - 1} />
                <button
                  type="submit"
                  aria-label={`Decrease quantity of ${item.title}`}
                  className={`rounded-full px-3 py-1 text-sm text-ink transition-colors transition-transform hover:text-ink-muted active:scale-90 ${FOCUS_RING}`}
                >
                  −
                </button>
              </fetcher.Form>
              <span className="min-w-6 text-center text-sm" aria-live="polite">
                {quantity}
              </span>
              <fetcher.Form method="post">
                <input type="hidden" name="intent" value="set-quantity" />
                <input type="hidden" name="id" value={item.id} />
                <input type="hidden" name="quantity" value={quantity + 1} />
                <button
                  type="submit"
                  disabled={quantity >= item.stock}
                  aria-label={`Increase quantity of ${item.title}`}
                  className={`rounded-full px-3 py-1 text-sm text-ink transition-colors transition-transform hover:text-ink-muted active:scale-90 disabled:pointer-events-none disabled:opacity-40 ${FOCUS_RING}`}
                >
                  +
                </button>
              </fetcher.Form>
            </div>
            {quantity >= item.stock && (
              <p className="text-xs text-ink-muted">Max available reached</p>
            )}
          </div>
          <fetcher.Form method="post">
            <input type="hidden" name="intent" value="remove" />
            <input type="hidden" name="id" value={item.id} />
            <button
              type="submit"
              aria-label={`Remove ${item.title} from cart`}
              className={`rounded-sm p-1 text-ink-muted transition-colors transition-transform hover:text-ink active:scale-90 ${FOCUS_RING}`}
            >
              <TrashIcon className="h-4 w-4" />
            </button>
          </fetcher.Form>
        </div>
      </div>
      <p className="hidden text-sm font-medium text-ink sm:block">
        {formatPrice(item.price * quantity)}
      </p>
    </li>
  );
}

export default function ShoppingCart() {
  const { cart } = useLoaderData<typeof loader>();
  const promoFetcher = useFetcher<typeof action>();
  const promoError =
    promoFetcher.state === "idle" ? promoFetcher.data?.promoError : null;

  if (cart.items.length === 0) {
    return (
      <main className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-20 sm:px-6">
        <CartIcon className="h-10 w-10 text-ink-muted" />
        <h1 className="font-display text-2xl font-semibold text-ink">Your cart is empty</h1>
        <p className="text-sm text-ink-soft">
          Browse the store and add products to see them here.
        </p>
        <Link
          to="/"
          className={`bg-ink px-6 py-2.5 text-xs font-medium uppercase tracking-button text-white transition-opacity transition-transform hover:opacity-90 active:scale-95 ${FOCUS_RING}`}
        >
          Continue shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="sr-only">Shopping cart</h1>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_320px]">
        <ul>
          {cart.items.map((item) => (
            <CartRow key={item.id} item={item} />
          ))}
        </ul>

        <aside>
          <div className="rounded-lg border border-line p-5">
            <h2 className="font-display text-base font-semibold text-ink">Cart Summary</h2>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-soft">Subtotal</dt>
                <dd className="text-ink">{formatPrice(cart.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-ink-soft">Shipping</dt>
                <dd className="text-ink">{formatPrice(cart.shipping)}</dd>
              </div>
              {cart.discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-ink-soft">Discount ({cart.promoCode})</dt>
                  <dd className="text-ink">−{formatPrice(cart.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between border-t border-line pt-2 font-semibold">
                <dt className="text-ink">Total</dt>
                <dd className="text-ink">{formatPrice(cart.total)}</dd>
              </div>
            </dl>

            <button
              type="button"
              className={`mt-4 w-full bg-ink px-6 py-2.5 text-xs font-medium uppercase tracking-button text-white transition-opacity transition-transform hover:opacity-90 active:scale-95 ${FOCUS_RING}`}
              onClick={() => alert("Checkout is out of scope for this challenge.")}
            >
              Check out
            </button>
            <p className="mt-2 text-center text-xs text-ink-muted">Or pay with PayPal</p>

            <promoFetcher.Form method="post" className="mt-5">
              <label htmlFor="promo" className="text-xs text-ink-soft">
                Promo code
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="promo"
                  name="code"
                  type="text"
                  placeholder="Enter code"
                  className="min-w-0 flex-1 rounded border border-line px-3 py-1.5 text-sm placeholder:text-ink-muted focus:border-ink focus:outline-none"
                />
                <input type="hidden" name="intent" value="apply-promo" />
                <button
                  type="submit"
                  disabled={promoFetcher.state !== "idle"}
                  className={`bg-ink px-4 py-1.5 text-xs font-medium uppercase tracking-button text-white transition-opacity transition-transform hover:opacity-90 active:scale-95 disabled:opacity-50 ${FOCUS_RING}`}
                >
                  Apply
                </button>
              </div>
              <p aria-live="polite" className="mt-1 min-h-4 text-xs text-red-600">
                {promoError}
              </p>
            </promoFetcher.Form>
          </div>
        </aside>
      </div>
    </main>
  );
}
