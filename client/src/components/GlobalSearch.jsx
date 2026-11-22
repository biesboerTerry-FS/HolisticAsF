import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import { getDemoOrders } from "../data/portalData";
import { loadEmployees } from "../services/hrApi";
import { ensureDemoAdminToken } from "../utils/demoAuth";
import { OPEN_GLOBAL_SEARCH } from "../lib/searchEvents";
const text = (value) => String(value ?? "").toLowerCase();
const matches = (query, ...fields) =>
	!query || fields.some((field) => text(field).includes(query));

const amountOf = (order) => {
	const value =
		typeof order?.amount === "object"
			? order?.amount?.total
			: order?.amount;
	return Number(value || 0).toFixed(2);
};

/**
 * Cmd/Ctrl+K command palette shared by the storefront and admin deployments.
 * Searches products, orders and (for admins) employees with full keyboard nav.
 */
const GlobalSearch = ({ admin = false }) => {
	const {
		axios,
		products: catalogProducts,
		setSearchQuery,
		isAdmin,
		user,
		currency = "$",
	} = useAppContext();
	const navigate = useNavigate();
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [active, setActive] = useState(0);
	const [orders, setOrders] = useState([]);
	const [employees, setEmployees] = useState([]);
	const inputRef = useRef(null);
	const listRef = useRef(null);
	const adminScope = admin || isAdmin;

	useEffect(() => {
		const onKeyDown = (event) => {
			if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
				event.preventDefault();
				setOpen((current) => !current);
			}
		};
		const onOpen = () => setOpen(true);
		window.addEventListener("keydown", onKeyDown);
		window.addEventListener(OPEN_GLOBAL_SEARCH, onOpen);
		return () => {
			window.removeEventListener("keydown", onKeyDown);
			window.removeEventListener(OPEN_GLOBAL_SEARCH, onOpen);
		};
	}, []);

	useEffect(() => {
		if (!open) return undefined;
		setQuery("");
		setActive(0);
		const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
		let current = true;

		const load = async () => {
			// Anonymous storefront visitors only get products; avoid a pointless
			// 401 (and console noise) from the authenticated order endpoint.
			if (!adminScope && !user?.clerkId) return;
			try {
				if (adminScope) await ensureDemoAdminToken(axios);
				const { data } = await axios.get(
					adminScope ? "/api/order/admin" : "/api/order/user",
					{ suppressGlobalErrorToast: true },
				);
				if (current) {
					setOrders(
						data?.success && Array.isArray(data.orders) ? data.orders : [],
					);
				}
			} catch {
				if (current) setOrders(adminScope ? getDemoOrders() : []);
			}

			if (!adminScope) return;
			try {
				const result = await loadEmployees(axios);
				if (current) setEmployees(result.items || []);
			} catch {
				if (current) setEmployees([]);
			}
		};
		load();

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			current = false;
			window.clearTimeout(focusTimer);
			document.body.style.overflow = previousOverflow;
		};
	}, [open, adminScope, axios, user?.clerkId]);

	const results = useMemo(() => {
		const q = query.trim().toLowerCase();
		const productResults = (catalogProducts || [])
			.filter((product) =>
				matches(
					q,
					product.name,
					product.category,
					product.brand,
					product.description,
					product._id,
					product.id,
					product.upc,
				),
			)
			.slice(0, 6)
			.map((product) => ({
				id: `product-${product._id || product.id || product.upc}`,
				group: "Products",
				title: product.name || "Product",
				subtitle: [product.category, product.brand]
					.filter(Boolean)
					.join(" · ") || "Catalog item",
				badge: product.price
					? `${currency}${typeof product.price === "number" ? product.price.toFixed(2) : product.price}`
					: "",
				run: () => {
					if (product._id || product.upc) {
						navigate(
							`/products/${encodeURIComponent(String(product.category || "all").toLowerCase())}/${encodeURIComponent(product._id || product.upc)}`,
						);
					} else {
						setSearchQuery(product.name);
						navigate("/products");
					}
				},
			}));

		const orderResults = (orders || [])
			.filter((order) =>
				matches(
					q,
					order._id,
					order.status,
					order.paymentType,
					order.address?.firstName,
					order.address?.lastName,
					...(Array.isArray(order.items)
						? order.items.map((item) => item.name)
						: []),
				),
			)
			.slice(0, 5)
			.map((order) => ({
				id: `order-${order._id}`,
				group: "Orders",
				title: `Order #${String(order._id || "").slice(-8)}`,
				subtitle: `${(order.items || []).length} item(s) · ${order.status || "pending"}`,
				badge: `${currency}${amountOf(order)}`,
				run: () =>
					navigate(adminScope ? "/admin/orders" : "/my-orders"),
			}));

		const employeeResults = adminScope
			? (employees || [])
					.filter((employee) =>
						matches(
							q,
							employee.name,
							employee.position,
							employee.department,
							employee.email,
							employee.employeeId,
						),
					)
					.slice(0, 5)
					.map((employee) => ({
						id: `employee-${employee.employeeId || employee._id}`,
						group: "Employees",
						title: employee.name || "Employee",
						subtitle: [employee.position, employee.department]
							.filter(Boolean)
							.join(" · ") || "Team member",
						badge: employee.active === false ? "Inactive" : "Active",
						run: () => navigate("/admin/hr"),
					}))
			: [];

		return [...productResults, ...orderResults, ...employeeResults];
	}, [query, catalogProducts, orders, employees, adminScope, currency, navigate, setSearchQuery]);

	useEffect(() => {
		if (active >= results.length) setActive(0);
	}, [results.length, active]);

	useEffect(() => {
		if (!open) return;
		const node = listRef.current?.querySelector('[data-active="true"]');
		node?.scrollIntoView({ block: "nearest" });
	}, [active, open]);

	if (!open) return null;

	const select = (item) => {
		if (!item) return;
		item.run();
		setOpen(false);
	};

	const handleInputKeyDown = (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			setOpen(false);
		} else if (event.key === "ArrowDown" && results.length) {
			event.preventDefault();
			setActive((current) => (current + 1) % results.length);
		} else if (event.key === "ArrowUp" && results.length) {
			event.preventDefault();
			setActive((current) => (current - 1 + results.length) % results.length);
		} else if (event.key === "Enter") {
			event.preventDefault();
			select(results[active]);
		}
	};

	let lastGroup = null;

	return (
		<div
			className="fixed inset-0 z-[100] flex items-start justify-center bg-[#0a1120]/55 px-4 pt-[10vh] backdrop-blur-sm"
			onMouseDown={(event) => {
				if (event.target === event.currentTarget) setOpen(false);
			}}
		>
			<div
				role="dialog"
				aria-modal="true"
				aria-label="Global search"
				data-testid="global-search"
				className="w-full max-w-2xl overflow-hidden rounded-2xl border border-primary-forest-green/15 bg-primary-warm-white text-primary-forest-green shadow-2xl"
			>
				<div className="flex items-center gap-3 border-b border-primary-forest-green/10 px-4 py-3">
					<span className="text-lg opacity-60" aria-hidden="true">⌕</span>
					<input
						ref={inputRef}
						value={query}
						onChange={(event) => {
							setQuery(event.target.value);
							setActive(0);
						}}
						onKeyDown={handleInputKeyDown}
						placeholder="Search products, orders, employees…"
						aria-label="Search products, orders and employees"
						data-testid="global-search-input"
						className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-primary-forest-green/40"
					/>
					<kbd className="hidden rounded border border-primary-forest-green/15 bg-secondary-soft-beige px-2 py-1 text-[11px] text-primary-forest-green/60 sm:block">
						ESC
					</kbd>
				</div>

				<div
					ref={listRef}
					className="max-h-[55vh] overflow-y-auto p-2"
					role="listbox"
					aria-label="Search results"
				>
					{results.length === 0 ? (
						<div className="px-4 py-10 text-center">
							<p className="font-medium">No matches for “{query.trim()}”</p>
							<p className="mt-1 text-sm text-primary-forest-green/55">
								Try a product name, order ID, or team member.
							</p>
						</div>
					) : (
						results.map((item, index) => {
							const showGroup = item.group !== lastGroup;
							lastGroup = item.group;
							return (
								<div key={item.id}>
									{showGroup ? (
										<p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary-forest-green/45">
											{item.group}
										</p>
									) : null}
									<button
										type="button"
										role="option"
										aria-selected={index === active}
										data-active={index === active}
										data-testid={`global-search-result-${item.group.toLowerCase()}`}
										onMouseEnter={() => setActive(index)}
										onClick={() => select(item)}
										className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
											index === active
												? "bg-primary-sage-green/20"
												: "hover:bg-primary-sage-green/10"
										}`}
									>
										<span className="min-w-0 flex-1">
											<span className="block truncate text-sm font-medium">
												{item.title}
											</span>
											<span className="block truncate text-xs text-primary-forest-green/55">
												{item.subtitle}
											</span>
										</span>
										{item.badge ? (
											<span className="shrink-0 rounded-full bg-secondary-soft-beige px-2 py-1 text-[11px] text-primary-forest-green/60">
												{item.badge}
											</span>
										) : null}
									</button>
								</div>
							);
						})
					)}
				</div>

				<div className="flex items-center gap-4 border-t border-primary-forest-green/10 bg-secondary-soft-beige/70 px-4 py-2 text-[11px] text-primary-forest-green/55">
					<span>↑↓ navigate</span>
					<span>↵ open</span>
					<span>esc close</span>
				</div>
			</div>
		</div>
	);
};

export default GlobalSearch;
