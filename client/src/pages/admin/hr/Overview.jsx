/**
 * @file HR overview — a single-page summary of headcount, payroll, time off
 * and recent performance notes. Uses the same fictional seed data as the rest
 * of the HR suite.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../../../context/AppContext";
import { getTimeOffRequests } from "../../../data/portalData";
import { loadEmployees, loadNotes, loadPayRuns } from "../../../services/hrApi";
import { EmptyState, HrHeader, OfflineBanner, Pill } from "./HrUi";
import { formatDate, formatMoney } from "./hrStyles";

/**
 * Render the HR overview page.
 * @returns {JSX.Element} HR overview
 */
const Overview = () => {
	const { axios } = useAppContext();
	const [employees, setEmployees] = useState([]);
	const [payRuns, setPayRuns] = useState([]);
	const [notes, setNotes] = useState([]);
	const [loading, setLoading] = useState(true);
	const [offline, setOffline] = useState(false);

	useEffect(() => {
		let current = true;
		const load = async () => {
			setLoading(true);
			try {
				const [staff, runs, performance] = await Promise.all([
					loadEmployees(axios),
					loadPayRuns(axios),
					loadNotes(axios),
				]);
				if (!current) return;
				setEmployees(staff.items || []);
				setPayRuns(runs.items || []);
				setNotes(performance.items || []);
				setOffline(Boolean(staff.offline || runs.offline || performance.offline));
			} finally {
				if (current) setLoading(false);
			}
		};
		load();
		return () => {
			current = false;
		};
	}, [axios]);

	const timeOff = useMemo(() => getTimeOffRequests(), []);
	const pendingTimeOff = timeOff.filter((request) => request.status === "pending");
	const active = employees.filter((employee) => employee.active !== false);
	const pendingPay = payRuns.filter((run) => run.status === "pending");
	const upcoming = [...pendingTimeOff]
		.sort((a, b) => new Date(a.startDate) - new Date(b.startDate))
		.slice(0, 4);

	const departments = useMemo(() => {
		const counts = new Map();
		active.forEach((employee) => {
			const name = employee.department || "Unassigned";
			counts.set(name, (counts.get(name) || 0) + 1);
		});
		return [...counts.entries()].sort((a, b) => b[1] - a[1]);
	}, [active]);

	return (
		<div className="space-y-6">
			<HrHeader
				eyebrow="People ops"
				title="HR"
				accent="overview"
				description="Headcount, payroll and upcoming time off across the team."
			/>
			<OfflineBanner offline={offline} />

			<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{[
					{ label: "Team members", value: loading ? "—" : employees.length, hint: `${active.length} active` },
					{ label: "Pending payroll", value: loading ? "—" : pendingPay.length, hint: "Runs awaiting payment" },
					{ label: "Time off requests", value: pendingTimeOff.length, hint: "Awaiting a decision" },
					{ label: "Performance notes", value: loading ? "—" : notes.length, hint: "Across the team" },
				].map((stat) => (
					<div key={stat.label} className="rounded-2xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm">
						<p className="text-[11px] font-medium uppercase tracking-[0.14em] text-primary-forest-green/55">{stat.label}</p>
						<p className="mt-2 text-2xl font-semibold tracking-tight">{stat.value}</p>
						<p className="mt-1 text-xs text-primary-forest-green/55">{stat.hint}</p>
					</div>
				))}
			</div>

			<div className="grid gap-6 lg:grid-cols-2">
				<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
					<h3 className="text-lg font-semibold tracking-tight">Upcoming time off</h3>
					<p className="mt-1 text-xs text-primary-forest-green/55">Pending requests sorted by start date</p>
					<div className="mt-4 space-y-2">
						{upcoming.length === 0 ? (
							<EmptyState>No pending time off requests.</EmptyState>
						) : (
							upcoming.map((request) => (
								<div key={request.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/50 p-3 text-sm">
									<div>
										<p className="font-medium">{request.employeeName}</p>
										<p className="text-xs text-primary-forest-green/55">{formatDate(request.startDate)} – {formatDate(request.endDate)}</p>
									</div>
									<Pill status={request.status} />
								</div>
							))
						)}
					</div>
				</section>

				<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
					<h3 className="text-lg font-semibold tracking-tight">Department mix</h3>
					<p className="mt-1 text-xs text-primary-forest-green/55">Active staff by department</p>
					<div className="mt-4 space-y-3">
						{departments.length === 0 ? (
							<EmptyState>No active staff on record.</EmptyState>
						) : (
							departments.map(([name, count]) => (
								<div key={name} className="flex items-center justify-between gap-3 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/45 px-3 py-2.5 text-sm">
									<span className="truncate font-medium">{name}</span>
									<span className="rounded-full bg-primary-forest-green px-2.5 py-0.5 text-xs font-semibold text-primary-cream">{count}</span>
								</div>
							))
						)}
					</div>
				</section>
			</div>

			<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
				<h3 className="text-lg font-semibold tracking-tight">Recent payroll runs</h3>
				<p className="mt-1 text-xs text-primary-forest-green/55">Latest scheduled and paid runs</p>
				<div className="mt-4 space-y-2">
					{payRuns.length === 0 ? (
						<EmptyState>No payroll runs recorded yet.</EmptyState>
					) : (
						[...payRuns]
							.sort((a, b) => new Date(b.endDate || b.createdAt || 0) - new Date(a.endDate || a.createdAt || 0))
							.slice(0, 5)
							.map((run) => (
								<div key={run.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary-forest-green/8 bg-secondary-soft-beige/45 px-3 py-2.5 text-sm">
									<div>
										<p className="font-medium">{run.employeeName || "Team member"}</p>
										<p className="text-xs text-primary-forest-green/55">{run.period || "Pay period"} · {formatDate(run.endDate || run.paidAt)}</p>
									</div>
									<div className="flex items-center gap-3">
										<span className="font-semibold">{formatMoney(run.amount)}</span>
										<Pill status={run.status} />
									</div>
								</div>
							))
					)}
				</div>
			</section>
		</div>
	);
};

export default Overview;
