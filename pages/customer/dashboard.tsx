import { useRouter } from "next/router";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getApiUrl, STORE_URL } from "../../config/api";

type AnyObj = Record<string, any>;

type Order = {
  id: number;
  orderNo: string;
  status: string;
  createdAt?: string;
  total?: number;
  itemsCount?: number;
  raw: AnyObj;
};

function toNumber(v: any): number | undefined {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function toText(v: any): string | undefined {
  return typeof v === "string" && v.trim() ? v.trim() : undefined;
}

function pickFirstString(...vals: any[]): string | undefined {
  for (const v of vals) {
    const t = toText(v);
    if (t) return t;
  }
  return undefined;
}

function pickFirstNumber(...vals: any[]): number | undefined {
  for (const v of vals) {
    const n = toNumber(v);
    if (typeof n === "number") return n;
  }
  return undefined;
}

function normalizeStatus(s: string | undefined): string {
  if (!s) return "Unknown";
  const v = s.toLowerCase();
  if (v.includes("pending")) return "Pending";
  if (v.includes("processing")) return "Processing";
  if (v.includes("confirm")) return "Confirmed";
  if (v.includes("ship")) return "Shipped";
  if (v.includes("deliver")) return "Delivered";
  if (v.includes("cancel")) return "Cancelled";
  if (v.includes("return")) return "Returned";
  return s;
}

function parseOrdersResponse(data: any): Order[] {
  const list =
    (Array.isArray(data) && data) ||
    (Array.isArray(data?.data) && data.data) ||
    (Array.isArray(data?.orders) && data.orders) ||
    (Array.isArray(data?.result) && data.result) ||
    [];

  return (list as AnyObj[])
    .map((o) => {
      const id = pickFirstNumber(o.id, o.order_id, o.orderId, o.code_id) ?? 0;
      const orderNo =
        pickFirstString(o.order_no, o.orderNo, o.order_code, o.orderCode, o.code, o.invoice_no) ??
        String(id || "");
      const statusRaw =
        pickFirstString(
          o.status,
          o.order_status?.status_name,
          o.order_status?.name,
          o.orderStatus,
          o.state,
          o.delivery_status
        ) ?? "Unknown";
      const createdAt = pickFirstString(o.created_at, o.createdAt, o.date, o.order_date);
      const total =
        pickFirstNumber(o.total, o.grand_total, o.payable, o.amount, o.subtotal) ??
        undefined;

      const details = o.order_details || o.items || o.products || o.orderItems || o.details;
      const itemsCount = Array.isArray(details)
        ? details.length
        : pickFirstNumber(o.qty, o.count, o.items_count, o.itemsCount);

      return {
        id,
        orderNo,
        status: normalizeStatus(statusRaw),
        createdAt,
        total,
        itemsCount,
        raw: o,
      };
    })
    .filter((o) => o.id || o.orderNo);
}

function statusPillClass(status: string) {
  const s = status.toLowerCase();
  if (s === "delivered") return "bg-green-100 text-green-700 border-green-200";
  if (s === "shipped") return "bg-blue-100 text-blue-700 border-blue-200";
  if (s === "confirmed") return "bg-indigo-100 text-indigo-700 border-indigo-200";
  if (s === "processing") return "bg-yellow-100 text-yellow-700 border-yellow-200";
  if (s === "pending") return "bg-orange-100 text-orange-700 border-orange-200";
  if (s === "cancelled") return "bg-red-100 text-red-700 border-red-200";
  if (s === "returned") return "bg-gray-200 text-gray-700 border-gray-300";
  return "bg-gray-100 text-gray-700 border-gray-200";
}

export default function CustomerDashboardPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [userJson, setUserJson] = useState<string | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [reloadOrdersKey, setReloadOrdersKey] = useState(0);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (typeof window === "undefined") return;
    const t = localStorage.getItem("customer_token");
    const u = localStorage.getItem("customer_user");
    if (!t) {
      router.replace(`/account/login?next=${encodeURIComponent("/customer/dashboard")}`);
      return;
    }
    setToken(t);
    setUserJson(u);
  }, [router]);

  const user = useMemo(() => {
    if (!userJson) return null;
    try {
      return JSON.parse(userJson);
    } catch {
      return null;
    }
  }, [userJson]);

  // Fetch customer orders
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const controller = new AbortController();

    async function load() {
      try {
        setOrdersLoading(true);
        setOrdersError(null);

        const fetchOrders = async (path: string) => {
          const res = await fetch(getApiUrl(path), {
            headers: {
              Accept: "application/json",
              // Laravel-style personal access tokens generally use Bearer auth.
              Authorization: `Bearer ${token}`,
              // Some APIs also accept token via this header; harmless if ignored.
              token: token,
              "X-Requested-With": "XMLHttpRequest",
            } as any,
            signal: controller.signal,
          });
          const data = await res.json().catch(() => null);
          return { res, data };
        };

        // Try /api (matches login URL), then /api
        let out = await fetchOrders("/api/customer/orders");
        if (out.res.status === 401 || out.res.status === 403) {
          out = await fetchOrders("/public/api/customer/orders");
        }

        if (!out.res.ok) {
          // If still unauthorized, force re-login
          if (out.res.status === 401 || out.res.status === 403) {
            localStorage.removeItem("customer_token");
            localStorage.removeItem("customer_user");
            router.replace(`/account/login?next=${encodeURIComponent("/customer/dashboard")}`);
            return;
          }
          const msg =
            out.data?.message ||
            out.data?.error ||
            (typeof out.data === "string" ? out.data : null) ||
            `Failed to load orders (HTTP ${out.res.status})`;
          throw new Error(msg);
        }

        const normalized = parseOrdersResponse(out.data);
        if (!cancelled) setOrders(normalized);
      } catch (err: any) {
        if (err?.name === "AbortError") return;
        if (!cancelled) {
          setOrders([]);
          setOrdersError(err?.message || "Failed to load orders");
        }
      } finally {
        if (!cancelled) setOrdersLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token, router, reloadOrdersKey]);

  const logout = () => {
    if (typeof window === "undefined") return;
    localStorage.removeItem("customer_token");
    localStorage.removeItem("customer_user");
    router.push("/");
  };

  const displayName =
    user?.name ||
    user?.full_name ||
    user?.customer_name ||
    user?.email ||
    user?.phone ||
    "Customer";

  const stats = useMemo(() => {
    const byStatus: Record<string, number> = {};
    for (const o of orders) {
      byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    }
    return {
      pending: (byStatus["Pending"] || 0) + (byStatus["Processing"] || 0) + (byStatus["Confirmed"] || 0),
      shipped: byStatus["Shipped"] || 0,
      delivered: byStatus["Delivered"] || 0,
      cancelled: byStatus["Cancelled"] || 0,
    };
  }, [orders]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="p-6 md:p-8 bg-gradient-to-r from-gray-900 to-gray-800 text-white">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <div className="text-xs font-black tracking-widest text-white/80">CUSTOMER</div>
                <h1 className="text-2xl md:text-3xl font-black mt-1">Dashboard</h1>
                <p className="text-white/80 text-sm mt-2">
                  Welcome back, <span className="font-bold text-white">{displayName}</span>
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Link
                  href="/"
                  className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-bold transition"
                >
                  Continue Shopping
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="px-5 py-2.5 rounded-xl bg-white text-gray-900 font-black hover:bg-gray-100 transition"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div className="p-6 md:p-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="text-xs font-black text-gray-500">Pending</div>
                <div className="text-2xl font-black text-gray-900 mt-1">{stats.pending}</div>
              </div>
              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="text-xs font-black text-gray-500">Shipped</div>
                <div className="text-2xl font-black text-gray-900 mt-1">{stats.shipped}</div>
              </div>
              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="text-xs font-black text-gray-500">Delivered</div>
                <div className="text-2xl font-black text-gray-900 mt-1">{stats.delivered}</div>
              </div>
              <div className="rounded-2xl border border-gray-200 p-4">
                <div className="text-xs font-black text-gray-500">Cancel</div>
                <div className="text-2xl font-black text-gray-900 mt-1">{stats.cancelled}</div>
              </div>
            </div>

            {/* Orders */}
            <div className="mt-10">
              <div className="flex items-end justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-xl font-black text-gray-900">Your Orders</h2>
                  <p className="text-sm text-gray-500 mt-1">All orders from your account.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReloadOrdersKey((v) => v + 1);
                  }}
                  className="hidden md:inline-flex px-4 py-2 rounded-xl border border-gray-300 font-bold text-sm hover:bg-gray-50"
                >
                  Refresh
                </button>
              </div>

              {ordersError && (
                <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
                  {ordersError}
                </div>
              )}

              {ordersLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="bg-white rounded-2xl border border-gray-200 p-4 animate-pulse">
                      <div className="h-4 bg-gray-200 rounded w-1/3" />
                      <div className="mt-3 h-4 bg-gray-200 rounded w-1/2" />
                      <div className="mt-3 h-10 bg-gray-200 rounded w-full" />
                    </div>
                  ))}
                </div>
              ) : orders.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
                  <div className="text-gray-900 font-black text-lg">No orders found</div>
                  <div className="text-gray-500 text-sm mt-2">
                    When you place an order, it will appear here.
                  </div>
                  <div className="mt-6">
                    <Link
                      href="/products"
                      className="inline-flex px-6 py-3 rounded-xl bg-red-600 text-white font-black hover:bg-red-700 transition"
                    >
                      Shop Products
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  {/* Desktop table */}
                  <div className="hidden md:block">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="text-left px-5 py-3 font-black text-gray-600">Order</th>
                          <th className="text-left px-5 py-3 font-black text-gray-600">Status</th>
                          <th className="text-left px-5 py-3 font-black text-gray-600">Date</th>
                          <th className="text-right px-5 py-3 font-black text-gray-600">Items</th>
                          <th className="text-right px-5 py-3 font-black text-gray-600">Total</th>
                          <th className="text-right px-5 py-3 font-black text-gray-600">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {orders.map((o) => {
                          const key = String(o.id || o.orderNo);
                          const isOpen = !!expandedOrders[key];
                          const details: AnyObj[] = Array.isArray(o.raw?.details) ? o.raw.details : [];

                          return (
                            <>
                              <tr
                                key={key}
                                className="border-b last:border-b-0 hover:bg-gray-50 align-top"
                              >
                                <td className="px-5 py-4 font-black text-gray-900">#{o.orderNo}</td>
                                <td className="px-5 py-4">
                                  <span
                                    className={[
                                      "inline-flex px-3 py-1 rounded-full border text-xs font-black",
                                      statusPillClass(o.status),
                                    ].join(" ")}
                                  >
                                    {o.status}
                                  </span>
                                </td>
                                <td className="px-5 py-4 text-gray-600">
                                  {o.createdAt ? o.createdAt : "—"}
                                </td>
                                <td className="px-5 py-4 text-right text-gray-700 font-bold">
                                  {typeof o.itemsCount === "number" ? o.itemsCount : "—"}
                                </td>
                                <td className="px-5 py-4 text-right font-black text-gray-900">
                                  {typeof o.total === "number"
                                    ? `৳${o.total.toLocaleString()}`
                                    : "—"}
                                </td>
                                <td className="px-5 py-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedOrders((prev) => ({
                                        ...prev,
                                        [key]: !prev[key],
                                      }))
                                    }
                                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-gray-300 font-bold text-xs hover:bg-gray-50"
                                  >
                                    {isOpen ? "Hide" : "Details"}
                                    <span className="text-gray-400">{isOpen ? "▲" : "▼"}</span>
                                  </button>
                                </td>
                              </tr>

                              {isOpen && (
                                <tr className="border-b last:border-b-0 bg-gray-50/50">
                                  <td colSpan={6} className="px-5 py-4">
                                    <div className="bg-white rounded-2xl border border-gray-200 p-4">
                                      <div className="flex items-start justify-between gap-4">
                                        <div>
                                          <div className="text-sm font-black text-gray-900">
                                            Order #{o.orderNo}
                                          </div>
                                          <div className="text-xs text-gray-500 mt-1">
                                            {o.raw?.phone ? `Phone: ${o.raw.phone}` : ""}
                                            {o.raw?.phone && o.raw?.address ? " • " : ""}
                                            {o.raw?.address ? `Address: ${o.raw.address}` : ""}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="mt-4 space-y-3">
                                        {details.length === 0 ? (
                                          <div className="text-sm text-gray-500">
                                            No order items found.
                                          </div>
                                        ) : (
                                          details.map((it, idx) => (
                                            <div
                                              key={`${key}-it-${it?.id ?? idx}`}
                                              className="flex items-center gap-3 rounded-xl border border-gray-200 p-3"
                                            >
                                              <div className="w-14 h-14 rounded-lg bg-white border overflow-hidden flex items-center justify-center flex-shrink-0">
                                                {it?.product_image ? (
                                                  <img
                                                    src={`${STORE_URL}/adminimage/backend/product/${it.product_image}`}
                                                    alt={it?.product_name ?? "Product"}
                                                    className="w-full h-full object-contain bg-white"
                                                  />
                                                ) : (
                                                  <div className="w-full h-full bg-gray-100" />
                                                )}
                                              </div>
                                              <div className="min-w-0 flex-1">
                                                <Link
                                                  href={`/products/${it?.slug ?? it?.product_id ?? ""}`}
                                                  className="font-black text-gray-900 text-sm hover:underline line-clamp-1"
                                                >
                                                  {it?.product_name ?? "Product"}
                                                </Link>
                                                <div className="text-xs text-gray-500 mt-1">
                                                  {it?.size_name ? `Size: ${it.size_name}` : ""}
                                                  {it?.size_name && it?.pro_quantity ? " • " : ""}
                                                  {it?.pro_quantity ? `Qty: ${it.pro_quantity}` : ""}
                                                </div>
                                              </div>
                                              <div className="text-right">
                                                <div className="text-sm font-black text-gray-900">
                                                  ৳{Number(it?.offer_price ?? it?.product_price ?? 0).toLocaleString()}
                                                </div>
                                              </div>
                                            </div>
                                          ))
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile cards */}
                  <div className="md:hidden divide-y">
                    {orders.map((o) => {
                      const key = String(o.id || o.orderNo);
                      const isOpen = !!expandedOrders[key];
                      const details: AnyObj[] = Array.isArray(o.raw?.details) ? o.raw.details : [];

                      return (
                      <div key={key} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="font-black text-gray-900">#{o.orderNo}</div>
                            <div className="text-xs text-gray-500 mt-1">
                              {o.createdAt ? o.createdAt : "—"}
                            </div>
                          </div>
                          <span
                            className={[
                              "inline-flex px-3 py-1 rounded-full border text-xs font-black",
                              statusPillClass(o.status),
                            ].join(" ")}
                          >
                            {o.status}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-sm">
                          <div className="text-gray-600">
                            Items:{" "}
                            <span className="font-bold text-gray-900">
                              {typeof o.itemsCount === "number" ? o.itemsCount : "—"}
                            </span>
                          </div>
                          <div className="font-black text-gray-900">
                            {typeof o.total === "number" ? `৳${o.total.toLocaleString()}` : "—"}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setExpandedOrders((prev) => ({
                              ...prev,
                              [key]: !prev[key],
                            }))
                          }
                          className="mt-4 w-full px-4 py-2.5 rounded-xl border border-gray-300 font-black text-sm hover:bg-gray-50 flex items-center justify-center gap-2"
                        >
                          {isOpen ? "Hide order details" : "Show order details"}
                          <span className="text-gray-400">{isOpen ? "▲" : "▼"}</span>
                        </button>

                        {isOpen && (
                          <div className="mt-4 bg-gray-50 rounded-2xl border border-gray-200 p-3 space-y-3">
                            {details.length === 0 ? (
                              <div className="text-sm text-gray-500">No order items found.</div>
                            ) : (
                              details.map((it, idx) => (
                                <div
                                  key={`${key}-m-it-${it?.id ?? idx}`}
                                  className="flex items-center gap-3 bg-white rounded-xl border border-gray-200 p-3"
                                >
                                  <div className="w-14 h-14 rounded-lg bg-white border overflow-hidden flex items-center justify-center flex-shrink-0">
                                    {it?.product_image ? (
                                      <img
                                        src={`${STORE_URL}/adminimage/backend/product/${it.product_image}`}
                                        alt={it?.product_name ?? "Product"}
                                        className="w-full h-full object-contain bg-white"
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-gray-100" />
                                    )}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <Link
                                      href={`/products/${it?.slug ?? it?.product_id ?? ""}`}
                                      className="font-black text-gray-900 text-sm hover:underline line-clamp-1"
                                    >
                                      {it?.product_name ?? "Product"}
                                    </Link>
                                    <div className="text-xs text-gray-500 mt-1">
                                      {it?.size_name ? `Size: ${it.size_name}` : ""}
                                      {it?.size_name && it?.pro_quantity ? " • " : ""}
                                      {it?.pro_quantity ? `Qty: ${it.pro_quantity}` : ""}
                                    </div>
                                  </div>
                                  <div className="text-right">
                                    <div className="text-sm font-black text-gray-900">
                                      ৳{Number(it?.offer_price ?? it?.product_price ?? 0).toLocaleString()}
                                    </div>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    )})}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

