/**
 * @file Admin settings — one switch per retail module, with a reset action.
 * Dashboard, Profile and Settings are always on and shown for clarity.
 */
import React from "react";
import {
	ShoppingBag,
	Boxes,
	Users,
	MessageSquare,
	Megaphone,
	CalendarDays,
	BriefcaseBusiness,
	UserRound,
	ChartNoAxesCombined,
	Tag,
	Gift,
} from "lucide-react";
import { toast } from "../../lib/toast";
import {
	ALWAYS_ON_MODULES,
	useSettings,
} from "../../context/SettingsContext";

/** Display metadata for every switchable module. @constant {Object[]} */
const FEATURE_META = [
	{ key: "orders", label: "Orders", hint: "Fulfillment and status updates", icon: ShoppingBag },
	{ key: "catalog", label: "Catalog / Inventory", hint: "Products, stock and new listings", icon: Boxes },
	{ key: "customers", label: "Customers", hint: "Directory and linked orders", icon: Users },
	{ key: "messages", label: "Messages", hint: "Inbox, groups and announcements to staff", icon: MessageSquare },
	{ key: "announcements", label: "Announcements", hint: "Store bulletins and notices", icon: Megaphone },
	{ key: "schedule", label: "Schedule", hint: "Shifts, availability and requests", icon: CalendarDays },
	{ key: "hr", label: "HR suite", hint: "People ops, payroll and performance", icon: BriefcaseBusiness },
	{ key: "employees", label: "Employees", hint: "Staff directory and invitations", icon: UserRound },
	{ key: "reports", label: "Reports", hint: "Sales, top products and inventory value", icon: ChartNoAxesCombined },
	{ key: "promotions", label: "Promotions / Deals", hint: "Active offers and discount rules", icon: Tag },
	{ key: "rewards", label: "Rewards", hint: "Members, tiers and redemptions", icon: Gift },
];

/**
 * Accessible on/off switch for one module.
 * @param {{label: string, checked: boolean, onChange: () => void, hint?: string}} props switch props
 * @returns {JSX.Element} toggle row
 */
const ToggleRow = ({ label, checked, onChange, hint }) => (
	<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary-forest-green/8 bg-secondary-soft-beige/55 p-3.5 transition hover:border-secondary-golden-honey/30">
		<div className="min-w-0">
			<p className="text-sm font-medium">{label}</p>
			{hint ? <p className="mt-0.5 text-xs text-primary-forest-green/55">{hint}</p> : null}
		</div>
		<button
			type="button"
			role="switch"
			aria-checked={checked}
			aria-label={`${checked ? "Disable" : "Enable"} ${label}`}
			data-testid={`feature-toggle-${label.toLowerCase().replace(/[^a-z]+/g, "-")}`}
			onClick={onChange}
			className={`relative h-7 w-12 shrink-0 rounded-full border transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-golden-honey ${
				checked
					? "border-secondary-golden-honey/40 bg-primary-forest-green"
					: "border-primary-forest-green/15 bg-primary-sage-green/25"
			}`}
		>
			<span
				aria-hidden="true"
				className={`absolute top-0.5 h-5 w-5 rounded-full bg-primary-warm-white shadow-sm transition-all ${
					checked ? "left-[22px]" : "left-0.5"
				}`}
			/>
		</button>
	</div>
);

/**
 * Render module switches, their always-on counterparts and a reset action.
 * @returns {JSX.Element} settings page
 */
const Settings = () => {
	const { features, toggleFeature, reset } = useSettings();

	/** Restore defaults and announce it through the themed toast surface. */
	const handleReset = () => {
		reset();
		toast.success("Settings reset to defaults");
	};

	return (
		<div className="p-4 md:p-6 lg:p-8 text-primary-forest-green">
			<div className="mx-auto max-w-5xl space-y-6">
				<div className="flex flex-col gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-5 shadow-sm backdrop-blur md:flex-row md:items-end md:justify-between md:p-6">
					<div>
						<p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-forest-green/50">
							Workspace
						</p>
						<h2 className="mt-1 text-2xl font-semibold tracking-tight">
							Admin <span className="text-secondary-golden-honey">settings</span>
						</h2>
						<p className="mt-1 text-sm text-primary-forest-green/65">
							Switch modules on or off. Disabled modules leave the navigation and redirect to the dashboard — nothing is deleted.
						</p>
					</div>
					<button
						type="button"
						onClick={handleReset}
						data-testid="settings-reset"
						className="self-start rounded-full border border-primary-forest-green/15 bg-secondary-soft-beige/70 px-4 py-2 text-sm font-medium transition hover:bg-primary-sage-green/15"
					>
						Reset to defaults
					</button>
				</div>

				<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
					<div className="mb-4 flex items-center justify-between gap-3">
						<div>
							<h3 className="text-lg font-semibold tracking-tight">Modules</h3>
							<p className="text-xs text-primary-forest-green/55">
								{FEATURE_META.filter((item) => features[item.key]).length} of {FEATURE_META.length} enabled
							</p>
						</div>
						<span className="hidden text-xs text-primary-forest-green/45 sm:block">
							Saved on this device
						</span>
					</div>
					<div className="grid gap-3 md:grid-cols-2">
						{FEATURE_META.map(({ key, label, hint, icon: Icon }) => (
							<div key={key} className="flex gap-3 rounded-2xl border border-primary-forest-green/8 bg-secondary-soft-beige/55 p-3.5">
								<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-primary-forest-green/10 bg-primary-warm-white/70">
									<Icon size={17} aria-hidden="true" className="opacity-75" />
								</span>
								<div className="min-w-0 flex-1">
									<ToggleRow
										label={label}
										hint={hint}
										checked={Boolean(features[key])}
										onChange={() => toggleFeature(key)}
									/>
								</div>
							</div>
						))}
					</div>
				</section>

				<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
					<h3 className="text-lg font-semibold tracking-tight">Always available</h3>
					<p className="mt-1 text-xs text-primary-forest-green/55">
						These core screens stay in the navigation and cannot be switched off.
					</p>
					<div className="mt-4 flex flex-wrap gap-2">
						{ALWAYS_ON_MODULES.map((name) => (
							<span
								key={name}
								className="rounded-full border border-semantic-success/25 bg-semantic-success/10 px-3 py-1.5 text-xs font-medium capitalize text-primary-forest-green/80"
							>
								{name} · on
							</span>
						))}
					</div>
				</section>
			</div>
		</div>
	);
};

export default Settings;
