/**
 * @file Staff directory with roles, invitations and removal. Uses the existing
 * HR API layer so records stay in sync with the HR suite; no new endpoints.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Search, ShieldCheck, UserPlus, Users, UserX } from "lucide-react";
import { useAppContext } from "../../context/AppContext";
import { HR_SEED_SETTINGS } from "../../data/hrData";
import { toast } from "../../lib/toast";
import { loadEmployees, saveEmployee, setEmployeeStatus } from "../../services/hrApi";

/** Blank invite form. @constant {Object} */
const EMPTY_FORM = {
	name: "",
	email: "",
	phone: "",
	position: "Store Associate",
	department: "Sales floor",
};

/**
 * Render the employees module.
 * @returns {JSX.Element} employees page
 */
const Employees = () => {
	const { axios } = useAppContext();
	const [employees, setEmployees] = useState([]);
	const [loading, setLoading] = useState(true);
	const [query, setQuery] = useState("");
	const [roleFilter, setRoleFilter] = useState("all");
	const [showForm, setShowForm] = useState(false);
	const [form, setForm] = useState(EMPTY_FORM);
	const [saving, setSaving] = useState(false);

	/** Reload the staff directory through the HR API layer. */
	const refresh = useCallback(async () => {
		setLoading(true);
		try {
			const result = await loadEmployees(axios);
			setEmployees(result.items || []);
		} catch (error) {
			toast.error(error?.message || "Unable to load employees");
		} finally {
			setLoading(false);
		}
	}, [axios]);

	useEffect(() => {
		refresh();
	}, [refresh]);

	const roles = useMemo(() => {
		const values = new Set(employees.map((employee) => employee.position).filter(Boolean));
		HR_SEED_SETTINGS.roles.forEach((role) => values.add(role));
		return [...values].sort();
	}, [employees]);

	const visible = useMemo(() => {
		const term = query.trim().toLowerCase();
		return employees.filter((employee) => {
			const matchesSearch = !term ||
				`${employee.name} ${employee.email} ${employee.position} ${employee.department}`
					.toLowerCase().includes(term);
			const matchesRole = roleFilter === "all" || employee.position === roleFilter;
			return matchesSearch && matchesRole;
		});
	}, [employees, query, roleFilter]);

	const activeCount = employees.filter((employee) => employee.active !== false).length;

	/** Invite a new demo staff member. @param {React.FormEvent} event submit event */
	const handleInvite = async (event) => {
		event.preventDefault();
		if (!form.name.trim() || !form.email.trim()) {
			toast.error("Name and email are required");
			return;
		}
		setSaving(true);
		try {
			const employee = {
				...form,
				employeeId: `emp-${Date.now()}`,
				name: form.name.trim(),
				email: form.email.trim(),
				active: true,
				rate: 0,
				payType: "hourly",
			};
			const result = await saveEmployee(axios, employee, false);
			toast.success(result.message || "Team member invited");
			setEmployees((current) => [result.item || employee, ...current]);
			setForm(EMPTY_FORM);
			setShowForm(false);
		} catch (error) {
			toast.error(error?.message || "Unable to invite team member");
		} finally {
			setSaving(false);
		}
	};

	/** Remove (deactivate) a staff member while keeping their records. @param {Object} employee staff member */
	const handleRemove = async (employee) => {
		if (!window.confirm(`Remove ${employee.name} from the active roster? Their records are kept.`)) return;
		try {
			await setEmployeeStatus(axios, employee, false);
			setEmployees((current) => current.map((item) =>
				item.employeeId === employee.employeeId ? { ...item, active: false } : item,
			));
			toast.success(`${employee.name} removed from the roster`);
		} catch (error) {
			toast.error(error?.message || "Unable to remove team member");
		}
	};

	return (
		<div className="p-4 md:p-6 lg:p-8 text-primary-forest-green">
			<div className="mx-auto max-w-6xl space-y-6">
				<div className="flex flex-col gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-5 shadow-sm backdrop-blur md:flex-row md:items-end md:justify-between md:p-6">
					<div>
						<p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-forest-green/50">People</p>
						<h2 className="mt-1 text-2xl font-semibold tracking-tight">
							Employee <span className="text-secondary-golden-honey">directory</span>
						</h2>
						<p className="mt-1 text-sm text-primary-forest-green/65">
							Review roles and departments, invite new demo staff, and remove leavers from the active roster.
						</p>
					</div>
					<button
						type="button"
						onClick={() => setShowForm((value) => !value)}
						className="self-start rounded-full bg-primary-forest-green px-4 py-2 text-sm font-medium text-primary-cream transition hover:opacity-90"
					>
						{showForm ? "Close form" : "Invite staff"}
					</button>
				</div>

				<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
					{[
						{ label: "Team members", value: employees.length, icon: Users },
						{ label: "Active", value: activeCount, icon: ShieldCheck },
						{ label: "Role types", value: roles.length, icon: UserPlus },
					].map(({ label, value, icon: Icon }) => (
						<div key={label} className="rounded-2xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm">
							<p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.14em] text-primary-forest-green/55">
								<Icon size={14} aria-hidden="true" /> {label}
							</p>
							<p className="mt-2 text-2xl font-semibold tracking-tight">{loading ? "—" : value}</p>
						</div>
					))}
				</div>

				{showForm ? (
					<form onSubmit={handleInvite} className="grid gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm md:grid-cols-2 md:p-5">
						{[
							["name", "Full name", "text"],
							["email", "Email", "email"],
							["phone", "Phone", "tel"],
						].map(([field, label, type]) => (
							<label key={field} className="block">
								<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">{label}</span>
								<input
									type={type}
									value={form[field]}
									onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
									className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
								/>
							</label>
						))}
						<label className="block">
							<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Role</span>
							<select
								value={form.position}
								onChange={(event) => setForm((current) => ({ ...current, position: event.target.value }))}
								className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
							>
								{roles.map((role) => <option key={role} value={role}>{role}</option>)}
							</select>
						</label>
						<label className="block md:col-span-2">
							<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Department</span>
							<select
								value={form.department}
								onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))}
								className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
							>
								{HR_SEED_SETTINGS.departments.map((department) => <option key={department} value={department}>{department}</option>)}
							</select>
						</label>
						<div className="flex gap-2 md:col-span-2">
							<button type="submit" disabled={saving} className="rounded-full bg-primary-forest-green px-5 py-2.5 text-sm font-medium text-primary-cream transition hover:opacity-90 disabled:opacity-60">
								{saving ? "Inviting…" : "Send invite"}
							</button>
							<button type="button" onClick={() => setShowForm(false)} className="rounded-full border border-primary-forest-green/15 px-5 py-2.5 text-sm font-medium transition hover:bg-primary-sage-green/15">
								Cancel
							</button>
						</div>
					</form>
				) : null}

				<section className="overflow-hidden rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 shadow-sm backdrop-blur">
					<div className="flex flex-wrap gap-3 border-b border-primary-forest-green/10 p-4">
						<div className="relative min-w-52 flex-1">
							<Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-55" />
							<input
								type="search"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								placeholder="Search name, email, role…"
								aria-label="Search employees"
								className="w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-secondary-golden-honey/60"
							/>
						</div>
						<select
							value={roleFilter}
							onChange={(event) => setRoleFilter(event.target.value)}
							aria-label="Filter by role"
							className="rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
						>
							<option value="all">All roles</option>
							{roles.map((role) => <option key={role} value={role}>{role}</option>)}
						</select>
					</div>
					{loading ? (
						<div className="space-y-2 p-4">
							<div className="h-14 animate-pulse rounded-xl bg-primary-sage-green/10" />
							<div className="h-14 animate-pulse rounded-xl bg-primary-sage-green/10" />
							<div className="h-14 animate-pulse rounded-xl bg-primary-sage-green/10" />
						</div>
					) : visible.length === 0 ? (
						<p className="p-8 text-center text-sm text-primary-forest-green/60">No team members match this view.</p>
					) : (
						<ul className="divide-y divide-primary-forest-green/8">
							{visible.map((employee) => (
								<li key={employee.employeeId} className="flex flex-wrap items-center justify-between gap-3 p-4">
									<div className="flex min-w-0 items-center gap-3">
										<span
											className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-primary-cream"
											style={{ background: employee.color || "#172033" }}
										>
											{employee.name?.charAt(0).toUpperCase() || "?"}
										</span>
										<div className="min-w-0">
											<p className="truncate text-sm font-medium">{employee.name}</p>
											<p className="truncate text-xs text-primary-forest-green/55">{employee.email} · {employee.department || "—"}</p>
										</div>
									</div>
									<div className="flex items-center gap-3">
										<span className="rounded-full border border-primary-forest-green/10 bg-secondary-soft-beige/70 px-3 py-1 text-xs font-medium">{employee.position || "Staff"}</span>
										<span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${employee.active !== false ? "border-semantic-success/25 bg-semantic-success/10 text-semantic-success" : "border-primary-forest-green/15 bg-secondary-soft-beige/70 text-primary-forest-green/55"}`}>
											{employee.active !== false ? "active" : "inactive"}
										</span>
										{employee.active !== false ? (
											<button
												type="button"
												onClick={() => handleRemove(employee)}
												className="flex items-center gap-1 rounded-full border border-semantic-error/25 px-3 py-1.5 text-xs font-medium text-semantic-error transition hover:bg-semantic-error/10"
											>
												<UserX size={12} aria-hidden="true" /> Remove
											</button>
										) : null}
									</div>
								</li>
							))}
						</ul>
					)}
				</section>
			</div>
		</div>
	);
};

export default Employees;
