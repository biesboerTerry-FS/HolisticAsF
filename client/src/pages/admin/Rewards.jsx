/**
 * @file Rewards console — member balances, tier mix, redemption review and
 * staff point adjustments. All member records are fictional demo data.
 */
import React, { useMemo, useState } from "react";
import {
	CheckCircle2,
	Coins,
	Gift,
	Search,
	Trophy,
	Users,
	XCircle,
} from "lucide-react";
import {
	REWARD_TIERS,
	adjustRewardPoints,
	getRedemptions,
	getRewardMembers,
	setRedemptionStatus,
	tierForPoints,
} from "../../data/adminData";
import { toast } from "../../lib/toast";

/** Blank point-adjustment form. @constant {Object} */
const EMPTY_ADJUSTMENT = { memberId: "", points: "", reason: "" };

/**
 * Format a date as a short local label.
 * @param {string|Date} value date value
 * @returns {string} formatted date
 */
const formatDate = (value) =>
	value
		? new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
		: "—";

/**
 * Render the rewards module.
 * @returns {JSX.Element} rewards page
 */
const Rewards = () => {
	const [members, setMembers] = useState(() => getRewardMembers());
	const [redemptions, setRedemptions] = useState(() => getRedemptions());
	const [query, setQuery] = useState("");
	const [adjustment, setAdjustment] = useState(EMPTY_ADJUSTMENT);
	const [adjusting, setAdjusting] = useState(false);

	const tierCounts = useMemo(() => {
		const counts = Object.fromEntries(REWARD_TIERS.map((tier) => [tier.name, 0]));
		members.forEach((member) => {
			const tier = member.tier || tierForPoints(member.points);
			if (Object.hasOwn(counts, tier)) counts[tier] += 1;
		});
		return counts;
	}, [members]);

	const maxTierCount = Math.max(1, ...Object.values(tierCounts));
	const pointsIssued = members.reduce((sum, member) => sum + (Number(member.points) || 0), 0);
	const pending = redemptions.filter((item) => item.status === "pending");

	const visibleMembers = useMemo(() => {
		const term = query.trim().toLowerCase();
		if (!term) return members;
		return members.filter((member) =>
			`${member.name} ${member.email} ${tierForPoints(member.points)}`.toLowerCase().includes(term),
		);
	}, [members, query]);

	const sortedRedemptions = useMemo(
		() => [...redemptions].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)),
		[redemptions],
	);

	/** Apply a signed point adjustment with validation and a themed toast. @param {React.FormEvent} event submit event */
	const handleAdjust = (event) => {
		event.preventDefault();
		const delta = Math.floor(Number(adjustment.points));
		if (!adjustment.memberId || !Number.isFinite(delta) || delta === 0) {
			toast.error("Choose a member and enter a non-zero whole point value");
			return;
		}
		setAdjusting(true);
		setMembers(adjustRewardPoints(adjustment.memberId, delta));
		const name = members.find((member) => member.id === adjustment.memberId)?.name || "Member";
		toast.success(`${name}: ${delta > 0 ? "+" : ""}${delta} points applied`);
		setAdjustment(EMPTY_ADJUSTMENT);
		setAdjusting(false);
	};

	/** Resolve a redemption request. @param {Object} redemption request @param {"approved"|"declined"} status resolution */
	const handleResolve = (redemption, status) => {
		if (redemption.status !== "pending") return;
		setRedemptions(setRedemptionStatus(redemption.id, status));
		toast.success(`Redemption ${status}`);
	};

	return (
		<div className="p-4 md:p-6 lg:p-8 text-primary-forest-green">
			<div className="mx-auto max-w-6xl space-y-6">
				<div className="flex flex-col gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-5 shadow-sm backdrop-blur md:flex-row md:items-end md:justify-between md:p-6">
					<div>
						<p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-forest-green/50">Growth</p>
						<h2 className="mt-1 text-2xl font-semibold tracking-tight">
							Member <span className="text-secondary-golden-honey">rewards</span>
						</h2>
						<p className="mt-1 text-sm text-primary-forest-green/65">
							Review balances and tiers, resolve redemption requests, and adjust points for service recovery.
						</p>
					</div>
					<span className="self-start rounded-full border border-secondary-golden-honey/25 bg-secondary-golden-honey/10 px-4 py-2 text-xs font-medium">
						{pending.length} pending review
					</span>
				</div>

				<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
					{[
						{ label: "Members", value: members.length, hint: "Enrolled shoppers", icon: Users },
						{ label: "Points outstanding", value: pointsIssued.toLocaleString(), hint: "Current member balances", icon: Coins },
						{ label: "Redemptions", value: redemptions.length, hint: "All requests", icon: Gift },
						{ label: "Awaiting review", value: pending.length, hint: "Pending requests", icon: CheckCircle2 },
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

				<div className="grid gap-6 lg:grid-cols-2">
					<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
						<div className="flex items-center gap-2">
							<Trophy size={17} aria-hidden="true" />
							<h3 className="text-lg font-semibold tracking-tight">Tier distribution</h3>
						</div>
						<p className="mt-1 text-xs text-primary-forest-green/55">Members by current tier</p>
						<ul className="mt-4 space-y-3">
							{REWARD_TIERS.map((tier) => (
								<li key={tier.name} className="flex items-center gap-3 text-xs">
									<span className="w-20 shrink-0 font-medium">{tier.name}</span>
									<span className="h-2 flex-1 rounded-full bg-primary-sage-green/15">
										<span
											className="block h-2 rounded-full bg-secondary-golden-honey/70"
											style={{ width: `${(tierCounts[tier.name] / maxTierCount) * 100}%` }}
										/>
									</span>
									<span className="w-6 text-right font-semibold">{tierCounts[tier.name]}</span>
								</li>
							))}
						</ul>
					</section>

					<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
						<div className="flex items-center gap-2">
							<Coins size={17} aria-hidden="true" />
							<h3 className="text-lg font-semibold tracking-tight">Point adjustment</h3>
						</div>
						<p className="mt-1 text-xs text-primary-forest-green/55">Credit or debit a member with an operational reason</p>
						<form onSubmit={handleAdjust} className="mt-4 grid gap-3 sm:grid-cols-2">
							<label className="block sm:col-span-2">
								<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Member</span>
								<select
									value={adjustment.memberId}
									onChange={(event) => setAdjustment((current) => ({ ...current, memberId: event.target.value }))}
									className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
								>
									<option value="">Select a member</option>
									{members.map((member) => (
										<option key={member.id} value={member.id}>{member.name} · {member.email}</option>
									))}
								</select>
							</label>
							<label className="block">
								<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Points (+ / −)</span>
								<input
									type="number"
									step="1"
									value={adjustment.points}
									onChange={(event) => setAdjustment((current) => ({ ...current, points: event.target.value }))}
									placeholder="50"
									className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
								/>
							</label>
							<label className="block">
								<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Reason</span>
								<input
									value={adjustment.reason}
									onChange={(event) => setAdjustment((current) => ({ ...current, reason: event.target.value }))}
									placeholder="Service recovery"
									className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
								/>
							</label>
							<button
								type="submit"
								disabled={adjusting}
								className="rounded-full bg-primary-forest-green px-5 py-2.5 text-sm font-medium text-primary-cream transition hover:opacity-90 disabled:opacity-60 sm:col-span-2"
							>
								Apply adjustment
							</button>
						</form>
					</section>
				</div>

				<section className="overflow-hidden rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 shadow-sm backdrop-blur">
					<div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary-forest-green/10 p-4">
						<div>
							<h3 className="text-lg font-semibold tracking-tight">Member directory</h3>
							<p className="text-xs text-primary-forest-green/55">Current balances and tier standing</p>
						</div>
						<div className="relative">
							<Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-55" />
							<input
								type="search"
								value={query}
								onChange={(event) => setQuery(event.target.value)}
								placeholder="Search members…"
								aria-label="Search rewards members"
								className="w-56 rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 py-2 pl-9 pr-3 text-sm outline-none focus:border-secondary-golden-honey/60"
							/>
						</div>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full min-w-[560px] text-left text-sm">
							<thead className="text-primary-forest-green/55">
								<tr className="border-b border-primary-forest-green/10">
									<th className="px-4 py-2.5 font-medium">Member</th>
									<th className="px-4 py-2.5 font-medium">Email</th>
									<th className="px-4 py-2.5 font-medium">Points</th>
									<th className="px-4 py-2.5 font-medium">Tier</th>
									<th className="px-4 py-2.5 font-medium">Joined</th>
								</tr>
							</thead>
							<tbody>
								{visibleMembers.length === 0 ? (
									<tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-primary-forest-green/60">No members match this search.</td></tr>
								) : (
									visibleMembers.map((member) => (
										<tr key={member.id} className="border-b border-primary-forest-green/8 last:border-0 hover:bg-primary-sage-green/5">
											<td className="px-4 py-3 font-medium">{member.name}</td>
											<td className="px-4 py-3 text-xs text-primary-forest-green/65">{member.email}</td>
											<td className="px-4 py-3 font-semibold">{(Number(member.points) || 0).toLocaleString()}</td>
											<td className="px-4 py-3"><span className="rounded-full border border-secondary-golden-honey/25 bg-secondary-golden-honey/10 px-2.5 py-0.5 text-[11px] font-medium">{tierForPoints(member.points)}</span></td>
											<td className="px-4 py-3 text-xs text-primary-forest-green/60">{formatDate(member.joinedAt)}</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</div>
				</section>

				<section className="overflow-hidden rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 shadow-sm backdrop-blur">
					<div className="border-b border-primary-forest-green/10 p-4">
						<h3 className="text-lg font-semibold tracking-tight">Redemption queue</h3>
						<p className="text-xs text-primary-forest-green/55">Review requests before they are claimed at the counter</p>
					</div>
					<div className="overflow-x-auto">
						<table className="w-full min-w-[640px] text-left text-sm">
							<thead className="text-primary-forest-green/55">
								<tr className="border-b border-primary-forest-green/10">
									<th className="px-4 py-2.5 font-medium">Request</th>
									<th className="px-4 py-2.5 font-medium">Member</th>
									<th className="px-4 py-2.5 font-medium">Reward</th>
									<th className="px-4 py-2.5 font-medium">Points</th>
									<th className="px-4 py-2.5 font-medium">Requested</th>
									<th className="px-4 py-2.5 font-medium">Status</th>
									<th className="px-4 py-2.5 font-medium">Action</th>
								</tr>
							</thead>
							<tbody>
								{sortedRedemptions.length === 0 ? (
									<tr><td colSpan={7} className="px-4 py-8 text-center text-sm text-primary-forest-green/60">No redemption requests yet.</td></tr>
								) : (
									sortedRedemptions.map((redemption) => (
										<tr key={redemption.id} className="border-b border-primary-forest-green/8 last:border-0 hover:bg-primary-sage-green/5">
											<td className="px-4 py-3 font-mono text-xs">{redemption.id}</td>
											<td className="px-4 py-3">{redemption.memberName}</td>
											<td className="px-4 py-3">{redemption.label}</td>
											<td className="px-4 py-3 font-semibold">{redemption.points}</td>
											<td className="px-4 py-3 text-xs text-primary-forest-green/60">{formatDate(redemption.createdAt)}</td>
											<td className="px-4 py-3">
												<span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium capitalize ${
													redemption.status === "approved"
														? "border-semantic-success/25 bg-semantic-success/10 text-semantic-success"
														: redemption.status === "declined"
															? "border-semantic-error/25 bg-semantic-error/10 text-semantic-error"
															: "border-secondary-golden-honey/30 bg-secondary-golden-honey/10"
												}`}>
													{redemption.status}
												</span>
											</td>
											<td className="px-4 py-3">
												{redemption.status === "pending" ? (
													<div className="flex gap-2">
														<button type="button" onClick={() => handleResolve(redemption, "approved")} aria-label={`Approve ${redemption.id}`} className="flex items-center gap-1 rounded-full bg-primary-forest-green px-3 py-1.5 text-xs font-medium text-primary-cream transition hover:opacity-90">
															<CheckCircle2 size={13} aria-hidden="true" /> Approve
														</button>
														<button type="button" onClick={() => handleResolve(redemption, "declined")} aria-label={`Decline ${redemption.id}`} className="flex items-center gap-1 rounded-full border border-primary-forest-green/15 px-3 py-1.5 text-xs font-medium transition hover:bg-primary-sage-green/15">
															<XCircle size={13} aria-hidden="true" /> Decline
														</button>
													</div>
												) : (
													<span className="text-xs text-primary-forest-green/50">Resolved</span>
												)}
											</td>
										</tr>
									))
								)}
							</tbody>
						</table>
					</div>
				</section>
			</div>
		</div>
	);
};

export default Rewards;
