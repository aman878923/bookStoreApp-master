import { useEffect, useState } from "react";
import apiClient from "../../api/client";

const money = (value) => `$${Number(value).toFixed(2)}`;
const errorMessage = (error) => error.response?.data?.message || "Request failed. Please try again.";
const blankCoupon = {
  code: "", discountType: "percentage", value: "", minOrderAmount: "0",
  usageLimit: "", expiresAt: "", active: true,
};

export function CouponManager() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(blankCoupon);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    apiClient.get("/admin/coupons")
      .then(({ data }) => setCoupons(data))
      .catch((requestError) => setError(errorMessage(requestError)))
      .finally(() => setLoading(false));
  }, []);

  const edit = (coupon) => {
    const expiration = coupon.expiresAt ? new Date(coupon.expiresAt) : null;
    if (expiration) expiration.setMinutes(expiration.getMinutes() - expiration.getTimezoneOffset());
    setForm({
      ...coupon,
      usageLimit: coupon.usageLimit ?? "",
      expiresAt: expiration?.toISOString().slice(0, 16) ?? "",
    });
    setError("");
    setNotice("");
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = {
        ...form,
        value: Number(form.value),
        minOrderAmount: Number(form.minOrderAmount),
        usageLimit: form.usageLimit === "" ? null : Number(form.usageLimit),
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
      };
      const { data } = form._id
        ? await apiClient.put(`/admin/coupons/${form._id}`, payload)
        : await apiClient.post("/admin/coupons", payload);
      setCoupons((previous) => [...previous.filter((coupon) => coupon._id !== data._id), data]
        .sort((a, b) => a.code.localeCompare(b.code)));
      setForm(blankCoupon);
      setNotice(`Saved ${data.code}.`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const field = (event) => {
    const { name, value, checked, type } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  };

  return (
    <section className="surface-card p-5 space-y-4">
      <h2 className="font-display text-xl">{form._id ? `Edit ${form.code}` : "Create coupon"}</h2>
      {error && <p role="alert" className="text-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <form onSubmit={save}>
        <fieldset disabled={saving || loading} className="grid gap-3 sm:grid-cols-2">
          <label>Code<input className="input-editorial w-full" name="code" value={form.code} onChange={field} readOnly={Boolean(form._id)} required pattern="[A-Za-z0-9_\-]{2,32}" /></label>
          <label>Discount type<select className="input-editorial w-full" name="discountType" value={form.discountType} onChange={field}>
            <option value="percentage">Percentage</option><option value="fixed">Fixed amount</option>
          </select></label>
          <label>Discount value<input className="input-editorial w-full" type="number" name="value" value={form.value} onChange={field} min="0.01" max={form.discountType === "percentage" ? 100 : undefined} step="0.01" required /></label>
          <label>Minimum spend ($)<input className="input-editorial w-full" type="number" name="minOrderAmount" value={form.minOrderAmount} onChange={field} min="0" step="0.01" required /></label>
          <label>Usage limit (optional)<input className="input-editorial w-full" type="number" name="usageLimit" value={form.usageLimit} onChange={field} min="1" step="1" /></label>
          <label>Expires (local time, optional)<input className="input-editorial w-full" type="datetime-local" name="expiresAt" value={form.expiresAt} onChange={field} /></label>
          <label className="flex items-center gap-2"><input type="checkbox" name="active" checked={form.active} onChange={field} /> Active</label>
          <div className="flex gap-3">
            <button className="btn-primary" type="submit">{saving ? "Saving…" : "Save coupon"}</button>
            {form._id && <button type="button" onClick={() => setForm(blankCoupon)}>Cancel</button>}
          </div>
        </fieldset>
      </form>
      <h2 className="font-display text-xl">Coupons</h2>
      {loading && <p role="status">Loading coupons…</p>}
      {!loading && coupons.length === 0 && !error && <p>No coupons yet.</p>}
      <ul className="divide-y divide-line dark:divide-line-dark">
        {coupons.map((coupon) => (
          <li key={coupon._id} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="font-semibold">{coupon.code} · {coupon.discountType === "percentage" ? `${coupon.value}%` : money(coupon.value)}</p>
              <p className="text-sm">{coupon.active ? "Active" : "Paused"} · {coupon.usedCount ?? 0}{coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""} uses · {money(coupon.minOrderAmount)} minimum</p>
              {coupon.expiresAt && <p className="text-sm">Expires {new Date(coupon.expiresAt).toLocaleString()}</p>}
            </div>
            <button type="button" className="underline" disabled={saving} onClick={() => edit(coupon)}>Edit</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CustomerLookup() {
  const [input, setInput] = useState("");
  const [search, setSearch] = useState({ q: "", page: 1 });
  const [result, setResult] = useState(null);
  const [customer, setCustomer] = useState(null);
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [orderError, setOrderError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    apiClient.get("/admin/customers", { params: search, signal: controller.signal })
      .then(({ data }) => setResult(data))
      .catch((requestError) => {
        if (!controller.signal.aborted) setError(errorMessage(requestError));
      });
    return () => controller.abort();
  }, [search]);

  useEffect(() => {
    if (!customer) return;
    const controller = new AbortController();
    apiClient.get(`/admin/customers/${customer._id}/orders`, { signal: controller.signal })
      .then(({ data }) => setOrders(data))
      .catch((requestError) => {
        if (!controller.signal.aborted) setOrderError(errorMessage(requestError));
      });
    return () => controller.abort();
  }, [customer]);

  const runSearch = (q, page) => {
    setResult(null);
    setCustomer(null);
    setError("");
    setSearch({ q, page });
  };

  return (
    <section className="surface-card p-5 space-y-4">
      <h2 className="font-display text-xl">Customer lookup</h2>
      <form className="flex flex-wrap gap-2" onSubmit={(event) => {
        event.preventDefault();
        runSearch(input.trim(), 1);
      }}>
        <input className="input-editorial flex-1" aria-label="Name, email, or full order ID" placeholder="Name, email, or full order ID" value={input} maxLength={120} onChange={(event) => setInput(event.target.value)} />
        <button type="submit" className="btn-primary">Search</button>
      </form>
      {error && <p role="alert" className="text-error">{error}</p>}
      {!result && !error && <p role="status">Loading customers…</p>}
      {result?.customers.length === 0 && <p>No matching customers.</p>}
      <ul className="divide-y divide-line dark:divide-line-dark">
        {result?.customers.map((item) => (
          <li key={item._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div><p className="font-semibold">{item.fullname}</p><p className="text-sm break-all">{item.email} · {item.role}</p></div>
            <button type="button" className="underline" aria-pressed={customer?._id === item._id} onClick={() => {
              if (customer?._id === item._id && !orderError) return;
              setOrders(null);
              setOrderError("");
              setCustomer({ ...item });
            }}>View orders</button>
          </li>
        ))}
      </ul>
      {result && (search.page > 1 || result.hasMore) && (
        <div className="flex gap-4">
          <button type="button" disabled={search.page === 1} onClick={() => runSearch(search.q, search.page - 1)}>Previous</button>
          <span>Page {search.page}</span>
          <button type="button" disabled={!result.hasMore} onClick={() => runSearch(search.q, search.page + 1)}>Next</button>
        </div>
      )}
      {customer && (
        <div className="border-t border-line pt-4 dark:border-line-dark">
          <h3 className="font-semibold">Recent orders for {customer.fullname}</h3>
          {orderError && <p role="alert" className="text-error">{orderError}</p>}
          {!orders && !orderError && <p role="status">Loading orders…</p>}
          {orders?.length === 0 && <p>No orders found.</p>}
          <ul className="space-y-2 mt-2">
            {orders?.map((order) => (
              <li key={order._id} className="text-sm">
                <span className="break-all">{order._id}</span> · {new Date(order.createdAt).toLocaleDateString()} · {order.status} · {order.paymentStatus} · {money(order.totalAmount)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
