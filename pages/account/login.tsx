import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { getApiUrl } from "../../config/api";
import { normalizePhoneNumber } from "../../utils/phone";

type LoginResponse = any;

function extractToken(data: LoginResponse): string | null {
  const token =
    data?.token ||
    data?.access_token ||
    data?.data?.token ||
    data?.data?.access_token ||
    data?.data?.auth?.token;
  return typeof token === "string" && token.length > 0 ? token : null;
}

function extractUser(data: LoginResponse): any {
  return data?.user || data?.customer || data?.data?.user || data?.data?.customer || data?.data || null;
}

export default function CustomerLoginPage() {
  const router = useRouter();
  const nextPath = useMemo(() => {
    const n = router.query.next;
    return typeof n === "string" && n.startsWith("/") ? n : "/customer/dashboard";
  }, [router.query.next]);

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // If already logged in, go to dashboard
  useEffect(() => {
    if (typeof window === "undefined") return;
    const token = localStorage.getItem("customer_token");
    if (token) {
      router.replace(nextPath);
    }
  }, [router, nextPath]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedPhone = phone.trim();
    if (!trimmedPhone || !password) {
      setError("Phone and password are required.");
      return;
    }

    const normalizedPhone = normalizePhoneNumber(trimmedPhone);
    const loginPhone = normalizedPhone.length >= 11 ? normalizedPhone : trimmedPhone;

    try {
      setLoading(true);
      const res = await fetch(getApiUrl("/public/api/customer/login"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ phone: loginPhone, password }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const msg =
          data?.message ||
          data?.error ||
          (typeof data === "string" ? data : null) ||
          `Login failed (HTTP ${res.status})`;
        setError(msg);
        return;
      }

      const token = extractToken(data);
      if (!token) {
        setError("Login succeeded but token not found in response.");
        return;
      }

      const user = extractUser(data);

      localStorage.setItem("customer_token", token);
      if (user) {
        localStorage.setItem("customer_user", JSON.stringify(user));
      } else {
        localStorage.removeItem("customer_user");
      }

      router.push(nextPath);
    } catch (err: any) {
      setError(err?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white border border-gray-100 rounded-2xl shadow-lg p-6">
        <h1 className="text-2xl font-black text-gray-900">Customer Login</h1>
        <p className="text-sm text-gray-500 mt-1">Login with your phone and password.</p>

        {error && (
          <div className="mt-4 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition"
              placeholder="Phone"
              autoComplete="tel"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-red-500 transition"
              placeholder="Your password"
              autoComplete="current-password"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 text-white py-3 rounded-xl font-black hover:bg-red-700 transition disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div className="mt-6 text-sm text-gray-600">
          Don&apos;t have an account?{" "}
          <Link href="/account/register" className="text-red-600 font-bold hover:underline">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}

