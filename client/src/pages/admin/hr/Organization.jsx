/**
 * @file HR organization view — department headcounts, leads and role labels.
 * The vocabulary is shared with HR settings via the same API layer.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../../../context/AppContext";
import { HR_SEED_SETTINGS } from "../../../data/hrData";
import { toast } from "../../../lib/toast";
import { loadEmployees, loadSettings, saveSettings } from "../../../services/hrApi";
import { HrHeader, OfflineBanner } from "./HrUi";
import { inputClass, primaryButton, secondaryButton } from "./hrStyles";

/**
 * Render the organization page.
 * @returns {JSX.Element} HR organization page
 */
const Organization = () => {
	const { axios } = useAppContext();
	const [employees, setEmployees] = useState([]);
	const [departments, setDepartments] = useState([]);
	const [roles, setRoles] = useState([]);
	const [departmentInput, setDepartmentInput] = useState("");
	const [roleInput, setRoleInput] = useState("");
	const [loading, setLoading] = useState(true);
	const [offline, setOffline] = useState(false);
	const [dirty, setDirty] = useState(false);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		let current = true;
		const load = async () => {
			setLoading(true);
			try {
				const [staff, settings] = await Promise.all([
					loadEmployees(axios),
					loadSettings(axios),
				]);
				if (!current) return;
				setEmployees(staff.items || []);
				setDepartments(settings.settings.departments || HR_SEED_SETTINGS.departments);
				setRoles(settings.settings.roles || HR_SEED_SETTINGS.roles);
				setOffline(Boolean(staff.offline || settings.offline));
			} catch (error) {
				if (current) toast.error(error?.message || "Unable to load organization data");
			} finally {
				if (current) setLoading(false);
			}
		};
		load();
		return () => {
			current = false;
		};
	}, [axios]);

	const membersByDepartment = useMemo(() => {
		const map = new Map();
		employees.filter((employee) => employee.active !== false).forEach((employee) => {
			const name = employee.department || "Unassigned";
			if (!map.has(name)) map.set(name, []);
			map.get(name).push(employee);
		});
		return map;
	}, [employees]);

	const membersByRole = useMemo(() => {
		const map = new Map();
		employees.forEach((employee) => {
			const name = employee.position || "Unassigned";
			map.set(name, (map.get(name) || 0) + 1);
		});
		return map;
	}, [employees]);

	/** Add a department label. @param {React.FormEvent} event submit event */
	const addDepartment = (event) => {
		event.preventDefault();
		const value = departmentInput.trim();
		if (!value) return;
		if (departments.some((item) => item.toLowerCase() === value.toLowerCase())) {
			toast.error("That department already exists");
			return;
		}
		setDepartments((current) => [...current, value]);
		setDepartmentInput("");
		setDirty(true);
	};

	/** Add a role label. @param {React.FormEvent} event submit event */
	const addRole = (event) => {
		event.preventDefault();
		const value = roleInput.trim();
		if (!value) return;
		if (roles.some((item) => item.toLowerCase() === value.toLowerCase())) {
			toast.error("That role already exists");
			return;
		}
		setRoles((current) => [...current, value]);
		setRoleInput("");
		setDirty(true);
	};

	/** Persist the organization vocabulary. */
	const handleSave = async () => {
		setSaving(true);
		try {
			const result = await saveSettings(axios, { departments, roles });
			setDepartments(result.settings.departments || departments);
			setRoles(result.settings.roles || roles);
			setDirty(false);
			setOffline(Boolean(result.offline));
			toast.success("Organization saved");
		} catch (error) {
			toast.error(error?.message || "Unable to save organization");
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="space-y-6">
			<HrHeader
				eyebrow="People ops"
				title="Organization"
				accent="structure"
				description="Departments, their leads and the role labels used across the team directory."
				actions={dirty ? (
					<button type="button" onClick={handleSave} disabled={saving} className={primaryButton}>
						{saving ? "Saving…" : "Save changes"}
					</button>
				) : null}
			/>
			<OfflineBanner offline={offline} />

			<div className="grid gap-6 lg:grid-cols-2">
				<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
					<h3 className="text-lg font-semibold tracking-tight">Departments</h3>
					<p className="mt-1 text-xs text-primary-forest-green/55">Headcount and current leads</p>
					<div className="mt-4 space-y-2">
						{loading ? (
							<div className="h-16 animate-pulse rounded-xl bg-primary-sage-green/10" />
						) : departments.length === 0 ? (
							<p className="rounded-xl border border-dashed border-primary-forest-green/15 p-6 text-center text-sm text-primary-forest-green/60">No departments yet.</p>
						) : (
							departments.map((department) => {
								const members = membersByDepartment.get(department) || [];
								const lead = members.find((member) => /manager|supervisor|director|lead/i.test(member.position || ""));
								return (
									<div key={department} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/50 px-3 py-2.5 text-sm">
										<div className="min-w-0">
											<p className="font-medium">{department}</p>
											<p className="text-xs text-primary-forest-green/55">Lead: {lead?.name || "Unassigned"}</p>
										</div>
										<div className="flex items-center gap-2">
											<span className="rounded-full bg-primary-forest-green px-2.5 py-0.5 text-xs font-semibold text-primary-cream">{members.length}</span>
											<button
												type="button"
												onClick={() => {
													setDepartments((current) => current.filter((item) => item !== department));
													setDirty(true);
												}}
												className="rounded-full border border-primary-forest-green/15 px-2.5 py-1 text-xs transition hover:bg-primary-sage-green/15"
											>
												Remove
											</button>
										</div>
									</div>
								);
							})
						)}
					</div>
					<form onSubmit={addDepartment} className="mt-4 flex gap-2 border-t border-primary-forest-green/10 pt-4">
						<input
							value={departmentInput}
							onChange={(event) => setDepartmentInput(event.target.value)}
							placeholder="New department"
							aria-label="New department"
							className={inputClass}
						/>
						<button type="submit" className={secondaryButton}>Add</button>
					</form>
				</section>

				<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
					<h3 className="text-lg font-semibold tracking-tight">Role labels</h3>
					<p className="mt-1 text-xs text-primary-forest-green/55">Positions used across the roster</p>
					<div className="mt-4 space-y-2">
						{roles.map((role) => (
							<div key={role} className="flex items-center justify-between gap-2 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/50 px-3 py-2.5 text-sm">
								<span className="truncate font-medium">{role}</span>
								<div className="flex items-center gap-2">
									<span className="text-xs text-primary-forest-green/55">{membersByRole.get(role) || 0} staff</span>
									<button
										type="button"
										onClick={() => {
											setRoles((current) => current.filter((item) => item !== role));
											setDirty(true);
										}}
										className="rounded-full border border-primary-forest-green/15 px-2.5 py-1 text-xs transition hover:bg-primary-sage-green/15"
									>
										Remove
									</button>
								</div>
							</div>
						))}
					</div>
					<form onSubmit={addRole} className="mt-4 flex gap-2 border-t border-primary-forest-green/10 pt-4">
						<input
							value={roleInput}
							onChange={(event) => setRoleInput(event.target.value)}
							placeholder="New role label"
							aria-label="New role label"
							className={inputClass}
						/>
						<button type="submit" className={secondaryButton}>Add</button>
					</form>
				</section>
			</div>
		</div>
	);
};

export default Organization;
