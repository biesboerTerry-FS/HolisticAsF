/**
 * @file Sales and inventory reporting built from existing order/catalog data.
 * No new backend endpoints: the admin order endpoint is used when available,
 * with the shared local demo orders as an offline fallback.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
	BarChart3,
	Boxes,
	CircleDollarSign,
	Package,
	ReceiptText,
	RefreshCw,
	ShoppingCart,
} from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { catalogProducts } from "../../data/catalog";
import { getDemoOrders } from "../../data/portalData";
import { getHttpErrorMessage } from "../../utils/http";
import { ensureDemoAdminToken } from "../../utils/demoAuth";

/**
 * Normalize the amount field used by different order payloads.
 * @param {Object} order order record
 * @returns {number} numeric order total
 */
const amountOf = (order) => {
	const raw = typeof order?.amount === "object" ? order?.amount?.total : order?.amount;
	const value = Number(raw);
	return Number.isFinite(value) ? value : 0;
};

/**
 * Format a date as a compact MMM d label.
 * @param {string|Date} value date value
 * @returns {string} short label
 */
const shortDate = (value) =>
	new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/**
 * Render the reports module.
 * @returns {JSX.Element} reports page
 */
const Reports = () => {
	const { axios, currency = "$", isAdmin } = useAppContext();
	const [orders, setOrders] = useState([]);
	const [loading, setLoading] = useState(true);
	const [offline, setOffline] = useState(false);
	const [range, setRange] = useState(7);

	/** Fetch admin orders with a local fallback. */
	const load = useCallback(async () => {
		setLoading(true);
		try {
			if (isAdmin) await ensureDemoAdminToken(axios);
			const { data } = await axios.get("/api/order/admin", {
				suppressGlobalErrorToast: true,
			});
			if (!data?.success) throw new Error(data?.message || "Failed to load orders");
			setOrders(Array.isArray(data.orders) ? data.orders : []);
			setOffline(false);
		} catch (error) {
			getHttpErrorMessage(error, "Using local orders");
			setOrders(getDemoOrders());
			setOffline(true);
		} finally {
			setLoading(false);
		}
	}, [axios, isAdmin]);

	useEffect(() => {
		load();
	}, [load]);

	const stats = useMemo(() => {
		const revenue = orders.reduce((sum, order) => sum + amountOf(order), 0);
		const units = orders.reduce(
			(sum, order) => sum + (order.items || []).reduce((n, item) => n + (Number(item.quantity) || 0), 0),
			0,
		);
		const inventoryValue = catalogProducts.reduce(
			(sum, product) => sum + (Number(product.offerPrice || product.regularPrice) || 0) * (Number(product.stock) || 0),
			0,
		);
		return {
			revenue,
			orderCount: orders.length,
			average: orders.length ? revenue / orders.length : 0,
			units,
			inventoryValue,
			products: catalogProducts.length,
		};
	}, [orders]);

	/** Daily revenue series for the selected window. */
	const series = useMemo(() => {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const days = Array.from({ length: range }, (_, index) => {
			const date = new Date(today);
			date.setDate(date.getDate() - (range - 1 - index));
			return { key: date.toISOString().slice(0, 10), label: shortDate(date), total: 0, count: 0 };
		});
		const byKey = new Map(days.map((day) => [day.key, day]));
		orders.forEach((order) => {
			const key = String(order.createdAt || "").slice(0, 10);
			const day = byKey.get(key);
			if (!day) return;
			day.total += amountOf(order);
			day.count += 1;
		});
		return days;
	}, [orders, range]);

	const maxTotal = Math.max(1, ...series.map((day) => day.total));

	const topProducts = useMemo(() => {
		const totals = new Map();
		orders.forEach((order) => {
			(order.items || []).forEach((item) => {
				const name = String(item.name || item.product || "Unknown product");
				const quantity = Number(item.quantity) || 0;
				const previous = totals.get(name) || { name, quantity: 0, revenue: 0 };
				totals.set(name, {
					name,
					quantity: previous.quantity + quantity,
					revenue: previous.revenue + quantity * (Number(item.price) || 0),
				});
			});
		});
		return [...totals.values()]
			.sort((a, b) => b.revenue - a.revenue || b.quantity - a.quantity)
			.slice(0, 6);
	}, [orders]);

	const categoryValue = useMemo(() => {
		const totals = new Map();
		catalogProducts.forEach((product) => {
			const value = (Number(product.offerPrice || product.regularPrice) || 0) * (Number(product.stock) || 0);
			totals.set(product.category, (totals.get(product.category) || 0) + value);
		});
		return [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
	}, []);

	const maxCategory = Math.max(1, ...categoryValue.map(([, value]) => value));
	const money = (value) => `${currency}${Number(value || 0).toFixed(2)}`;

	return (
		<div className="p-4 md:p-6 lg:p-8 text-primary-forest-green">
			<div className="mx-auto max-w-6xl space-y-6">
				<div className="flex flex-col gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-5 shadow-sm backdrop-blur md:flex-row md:items-end md:justify-between md:p-6">
					<div>
						<p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-forest-green/50">
							Insights
						</p>
						<h2 className="mt-1 text-2xl font-semibold tracking-tight">
							Store <span className="text-secondary-golden-honey">reports</span>
						</h2>
						<p className="mt-1 text-sm text-primary-forest-green/65">
							Revenue over time, best-selling products and the current value of stock on hand.
						</p>
					</div>
					<div className="flex flex-wrap gap-2">
						<label className="flex items-center gap-2 rounded-full border border-primary-forest-green/15 bg-primary-warm-white/70 px-3 py-2 text-xs font-medium">
							Window
							<select
								value={range}
								onChange={(event) => setRange(Number(event.target.value))}
								className="bg-transparent text-xs outline-none"
								aria-label="Report window"
							>
								<option value={7}>7 days</option>
								<option value={14}>14 days</option>
								<option value={30}>30 days</option>
							</select>
						</label>
						<button
							type="button"
							onClick={load}
							className="flex items-center gap-1.5 rounded-full border border-primary-forest-green/15 bg-secondary-soft-beige/70 px-4 py-2 text-sm font-medium transition hover:bg-primary-sage-green/15"
						>
							<RefreshCw size={14} aria-hidden="true" /> Refresh
						</button>
					</div>
				</div>

				{offline ? (
					<div className="rounded-2xl border border-secondary-golden-honey/30 bg-secondary-golden-honey/10 p-3 text-xs text-secondary-earthy-brown">
						Backend unavailable — figures use the locally saved demo orders.
					</div>
				) : null}

				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
					{[
						{ label: "Revenue", value: loading ? "—" : money(stats.revenue), hint: "Across all orders", icon: CircleDollarSign },
						{ label: "Orders", value: loading ? "—" : stats.orderCount, hint: `${stats.units} units sold`, icon: ReceiptText },
						{ label: "Average order", value: loading ? "—" : money(stats.average), hint: "Revenue per order", icon: ShoppingCart },
						{ label: "Inventory value", value: loading ? "—" : money(stats.inventoryValue), hint: `${stats.products} catalog items`, icon: Boxes },
					].map(({ label, value, hint, icon: Icon }) => (
						<div key={label} className="rounded-2xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm">
							<p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-primary-forest-green/55">
								<Icon size={14} aria-hidden="true" /> {label}
							</p>
							<p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
							<p className="mt-1 text-xs text-primary-forest-green/55">{hint}</p>
						</div>
					))}
				</div>

				<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
					<div className="flex items-center gap-2">
						<BarChart3 size={17} aria-hidden="true" />
						<h3 className="text-lg font-semibold tracking-tight">Sales over time</h3>
					</div>
					<p className="mt-1 text-xs text-primary-forest-green/55">Daily revenue for the last {range} days</p>
					{loading ? (
						<div className="mt-5 h-44 animate-pulse rounded-2xl bg-primary-sage-green/10" />
					) : (
						<div className="mt-5 flex h-44 items-end gap-2 overflow-x-auto pb-1" role="img" aria-label="Daily revenue bar chart">
							{series.map((day) => (
								<div key={day.key} className="flex min-w-12 flex-1 flex-col items-center gap-1.5">
									<span className="text-[10px] text-primary-forest-green/55">
										{day.total ? money(day.total) : ""}
									</span>
									<div className="flex h-28 w-full items-end rounded-lg bg-primary-sage-green/10">
										<div
											className="w-full rounded-lg bg-gradient-to-t from-primary-forest-green to-secondary-golden-honey/70 transition-all"
											style={{ height: `${Math.max(3, (day.total / maxTotal) * 100)}%` }}
											title={`${day.label}: ${money(day.total)} from ${day.count} order(s)`}
										/>
									</div>
									<span className="text-[10px] text-primary-forest-green/50">{day.label}</span>
								</div>
							))}
						</div>
					)}
				</section>

				<div className="grid gap-6 lg:grid-cols-2">
					<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
						<h3 className="text-lg font-semibold tracking-tight">Top products</h3>
						<p className="mt-1 text-xs text-primary-forest-green/55">Ranked by revenue from order history</p>
						<div className="mt-4 space-y-2">
							{topProducts.length === 0 ? (
								<p className="rounded-xl border border-dashed border-primary-forest-green/15 p-6 text-center text-sm text-primary-forest-green/60">No product data in orders yet.</p>
							) : (
								topProducts.map((product, index) => (
									<div key={product.name} className="flex items-center gap-3 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/45 px-3 py-2.5">
										<span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-forest-green text-[11px] font-semibold text-primary-cream">{index + 1}</span>
										<span className="min-w-0 flex-1 truncate text-sm font-medium">{product.name}</span>
										<span className="text-xs text-primary-forest-green/55">{product.quantity} sold</span>
										<span className="text-sm font-medium">{money(product.revenue)}</span>
									</div>
								))
							)}
						</div>
					</section>

					<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
						<div className="flex items-center gap-2">
							<Package size={17} aria-hidden="true" />
							<h3 className="text-lg font-semibold tracking-tight">Inventory value by category</h3>
						</div>
						<p className="mt-1 text-xs text-primary-forest-green/55">Catalog price × units in stock</p>
						<div className="mt-4 space-y-3">
							{categoryValue.map(([category, value]) => (
								<div key={category}>
									<div className="flex items-center justify-between text-xs">
										<span className="truncate font-medium">{category}</span>
										<span className="text-primary-forest-green/60">{money(value)}</span>
									</div>
									<div className="mt-1 h-2 rounded-full bg-primary-sage-green/15">
										<div
											className="h-2 rounded-full bg-secondary-golden-honey/70"
											style={{ width: `${(value / maxCategory) * 100}%` }}
										/>
									</div>
								</div>
							))}
						</div>
					</section>
				</div>
			</div>
		</div>
	);
};

export default Reports;
