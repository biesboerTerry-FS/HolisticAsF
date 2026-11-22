/**
 * @file Customer directory with search, detail view and linked order history.
 * Customer records are fictional demo data; orders are read from the existing
 * admin endpoint with the shared local demo orders as a fallback.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
	Mail,
	MapPin,
	Phone,
	Plus,
	RefreshCw,
	Search,
	ShoppingBag,
	Users,
	X,
} from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { getCustomers, upsertCustomer } from "../../data/adminData";
import { getDemoOrders, getOrderOverrides } from "../../data/portalData";
import { toast } from "../../lib/toast";
import { ensureDemoAdminToken } from "../../utils/demoAuth";

/** Blank customer form. @constant {Object} */
const EMPTY_FORM = { name: "", email: "", phone: "", city: "", notes: "" };

/**
 * Extract a numeric order total from the various shapes used by the API.
 * @param {Object} order order record
 * @param {string} currency currency symbol for display
 * @returns {string} formatted amount
 */
const orderAmount = (order, currency) => {
	const raw = typeof order?.amount === "object" ? order?.amount?.total : order?.amount;
	return `${currency}${Number(raw || 0).toFixed(2)}`;
};

/**
 * Match an order to a customer by email or display name.
 * @param {Object} order order record
 * @param {Object} customer customer record
 * @returns {boolean} true when the order belongs to the customer
 */
const orderMatchesCustomer = (order, customer) => {
	const email = String(order?.userId || "").toLowerCase();
	const fullName = `${order?.address?.firstName || ""} ${order?.address?.lastName || ""}`.trim().toLowerCase();
	return (
		(email && email === String(customer.email || "").toLowerCase()) ||
		(Boolean(fullName) && fullName === String(customer.name || "").toLowerCase())
	);
};

/**
 * Render the customer module.
 * @returns {JSX.Element} customers page
 */
const Customers = () => {
	const { axios, currency = "$", isAdmin } = useAppContext();
	const [customers, setCustomers] = useState(() => getCustomers());
	const [orders, setOrders] = useState(() => getDemoOrders());
	const [query, setQuery] = useState("");
	const [selectedId, setSelectedId] = useState(null);
	const [showForm, setShowForm] = useState(false);
	const [form, setForm] = useState(EMPTY_FORM);
	const [loading, setLoading] = useState(true);
	const [offline, setOffline] = useState(false);

	/** Load orders from the backend, falling back to the local demo copy. */
	const loadOrders = useCallback(async () => {
		setLoading(true);
		try {
			if (isAdmin) await ensureDemoAdminToken(axios);
			const { data } = await axios.get("/api/order/admin", {
				suppressGlobalErrorToast: true,
			});
			if (!data?.success) throw new Error(data?.message || "Failed to load orders");
			setOrders(data.orders || []);
			setOffline(false);
		} catch {
			const overrides = getOrderOverrides();
			setOrders(getDemoOrders().map((order) => ({
				...order,
				status: overrides[order._id] || order.status,
			})));
			setOffline(true);
		} finally {
			setLoading(false);
		}
	}, [axios, isAdmin]);

	useEffect(() => {
		loadOrders();
	}, [loadOrders]);

	/** Filtered customer directory. */
	const visible = useMemo(() => {
		const term = query.trim().toLowerCase();
		if (!term) return customers;
		return customers.filter((customer) =>
			`${customer.name} ${customer.email} ${customer.city || ""}`
				.toLowerCase()
				.includes(term),
		);
	}, [customers, query]);

	const selected = useMemo(
		() => customers.find((customer) => customer.id === selectedId) || null,
		[customers, selectedId],
	);

	const linkedOrders = useMemo(
		() => (selected ? orders.filter((order) => orderMatchesCustomer(order, selected)) : []),
		[orders, selected],
	);

	const totalSpend = useMemo(
		() => linkedOrders.reduce((sum, order) => {
			const raw = typeof order?.amount === "object" ? order?.amount?.total : order?.amount;
			return sum + (Number(raw) || 0);
		}, 0),
		[linkedOrders],
	);

	/** Persist a new customer record. @param {React.FormEvent} event submit event */
	const handleSubmit = (event) => {
		event.preventDefault();
		if (!form.name.trim() || !form.email.trim()) {
			toast.error("Name and email are required");
			return;
		}
		setCustomers(upsertCustomer({ ...form, joinedAt: new Date().toISOString() }));
		setForm(EMPTY_FORM);
		setShowForm(false);
		toast.success("Customer added");
	};

	return (
		<div className="p-4 md:p-6 lg:p-8 text-primary-forest-green">
			<div className="mx-auto max-w-6xl space-y-6">
				<div className="flex flex-col gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-5 shadow-sm backdrop-blur md:flex-row md:items-end md:justify-between md:p-6">
					<div>
						<p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-forest-green/50">
							Relationships
						</p>
						<h2 className="mt-1 text-2xl font-semibold tracking-tight">
							Customer <span className="text-secondary-golden-honey">directory</span>
						</h2>
						<p className="mt-1 text-sm text-primary-forest-green/65">
							Look up shoppers, review their contact details, and see the orders linked to their account.
						</p>
					</div>
					<button
						type="button"
						onClick={() => setShowForm((value) => !value)}
						className="self-start rounded-full bg-primary-forest-green px-4 py-2 text-sm font-medium text-primary-cream transition hover:opacity-90"
					>
						{showForm ? "Close form" : "Add customer"}
					</button>
				</div>

				{offline ? (
					<div className="rounded-2xl border border-secondary-golden-honey/30 bg-secondary-golden-honey/10 p-3 text-xs text-secondary-earthy-brown">
						Backend unavailable — showing locally saved demo data.
					</div>
				) : null}

				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					{[
						{ label: "Customers", value: customers.length, icon: Users },
						{ label: "With orders", value: customers.filter((c) => orders.some((o) => orderMatchesCustomer(o, c))).length, icon: ShoppingBag },
						{ label: "Records loaded", value: loading ? "—" : orders.length, icon: RefreshCw },
					].map(({ label, value, icon: Icon }) => (
						<div key={label} className="rounded-2xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm">
							<p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-primary-forest-green/55">
								<Icon size={14} aria-hidden="true" /> {label}
							</p>
							<p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
						</div>
					))}
				</div>

				{showForm ? (
					<form onSubmit={handleSubmit} className="grid gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm md:grid-cols-2 md:p-5">
						{[
							["name", "Full name", "text"],
							["email", "Email", "email"],
							["phone", "Phone", "tel"],
							["city", "City", "text"],
						].map(([field, label, type]) => (
							<label key={field} className="block">
								<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">{label}</span>
								<input
									type={type}
									value={form[field]}
									onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
									placeholder={label}
									className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none transition focus:border-secondary-golden-honey/60 focus:ring-4 focus:ring-secondary-golden-honey/10"
								/>
							</label>
						))}
						<label className="block md:col-span-2">
							<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Notes</span>
							<textarea
								rows={2}
								value={form.notes}
								onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
								className="mt-1.5 w-full resize-y rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none transition focus:border-secondary-golden-honey/60"
							/>
						</label>
						<div className="flex gap-2 md:col-span-2">
							<button type="submit" className="rounded-full bg-primary-forest-green px-5 py-2.5 text-sm font-medium text-primary-cream transition hover:opacity-90">
								Save customer
							</button>
							<button type="button" onClick={() => setShowForm(false)} className="rounded-full border border-primary-forest-green/15 px-5 py-2.5 text-sm font-medium transition hover:bg-primary-sage-green/15">
								Cancel
							</button>
						</div>
					</form>
				) : null}

				<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
					<section className="overflow-hidden rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 shadow-sm backdrop-blur">
						<div className="border-b border-primary-forest-green/10 p-4">
							<div className="relative">
								<Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-55" />
								<input
									type="search"
									value={query}
									onChange={(event) => setQuery(event.target.value)}
									placeholder="Search name, email or city…"
									aria-label="Search customers"
									className="w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-secondary-golden-honey/60"
								/>
							</div>
						</div>
						<ul className="divide-y divide-primary-forest-green/8">
							{visible.length === 0 ? (
								<li className="p-8 text-center text-sm text-primary-forest-green/60">
									No customers match this search.
								</li>
							) : (
								visible.map((customer) => (
									<li key={customer.id}>
										<button
											type="button"
											onClick={() => setSelectedId(customer.id)}
											className={`flex w-full items-center gap-3 p-4 text-left transition hover:bg-primary-sage-green/10 ${selectedId === customer.id ? "bg-secondary-golden-honey/10" : ""}`}
										>
											<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-primary-forest-green/10 bg-secondary-soft-beige/70 text-sm font-semibold">
												{customer.name?.charAt(0).toUpperCase() || "?"}
											</span>
											<span className="min-w-0 flex-1">
												<span className="block truncate text-sm font-medium">{customer.name}</span>
												<span className="block truncate text-xs text-primary-forest-green/55">{customer.email}</span>
											</span>
											<span className="hidden text-xs text-primary-forest-green/45 sm:block">
												{orders.filter((order) => orderMatchesCustomer(order, customer)).length} order(s)
											</span>
										</button>
									</li>
								))
							)}
						</ul>
					</section>

					<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
						{selected ? (
							<>
								<div className="flex items-start justify-between gap-3">
									<div>
										<p className="text-[11px] font-medium uppercase tracking-[0.14em] text-primary-forest-green/50">Customer detail</p>
										<h3 className="mt-1 text-xl font-semibold tracking-tight">{selected.name}</h3>
									</div>
									<button
										type="button"
										onClick={() => setSelectedId(null)}
										aria-label="Close customer detail"
										className="rounded-full border border-primary-forest-green/15 p-1.5 transition hover:bg-secondary-soft-beige"
									>
										<X size={15} aria-hidden="true" />
									</button>
								</div>
								<dl className="mt-4 space-y-2 text-sm">
									{[
										[Mail, "Email", selected.email],
										[Phone, "Phone", selected.phone],
										[MapPin, "City", selected.city],
									].map(([Icon, label, value]) => (
										<div key={label} className="flex items-center gap-3 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/55 px-3 py-2.5">
											<Icon size={15} aria-hidden="true" className="opacity-60" />
											<dt className="text-xs text-primary-forest-green/55">{label}</dt>
											<dd className="ml-auto truncate font-medium">{value || "—"}</dd>
										</div>
									))}
								</dl>
								{selected.notes ? (
									<p className="mt-3 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/45 p-3 text-xs leading-relaxed text-primary-forest-green/70">
										{selected.notes}
									</p>
								) : null}
								<h4 className="mt-5 text-sm font-semibold">Linked orders</h4>
								<p className="text-xs text-primary-forest-green/55">
									{linkedOrders.length} order(s) · {orderAmount({ amount: totalSpend }, currency)} total
								</p>
								<div className="mt-3 space-y-2">
									{loading ? (
										<div className="h-14 animate-pulse rounded-xl bg-primary-sage-green/10" />
									) : linkedOrders.length === 0 ? (
										<p className="rounded-xl border border-dashed border-primary-forest-green/15 p-5 text-center text-xs text-primary-forest-green/60">
											No orders linked to this customer yet.
										</p>
									) : (
										linkedOrders.map((order) => (
											<div key={order._id} className="flex items-center justify-between gap-3 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/45 px-3 py-2.5 text-xs">
												<span className="truncate font-mono">#{String(order._id).slice(-8)}</span>
												<span className="capitalize text-primary-forest-green/60">{order.status || "pending"}</span>
												<span className="font-medium">{orderAmount(order, currency)}</span>
											</div>
										))
									)}
								</div>
							</>
						) : (
							<div className="flex h-full min-h-56 flex-col items-center justify-center gap-2 text-center text-sm text-primary-forest-green/55">
								<Users size={26} aria-hidden="true" className="opacity-40" />
								<p>Select a customer to see their details and order history.</p>
							</div>
						)}
					</section>
				</div>
			</div>
		</div>
	);
};

export default Customers;
