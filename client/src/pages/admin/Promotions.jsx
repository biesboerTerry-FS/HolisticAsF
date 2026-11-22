/**
 * @file Promotions / deals console. Offers are fictional demo records stored
 * locally; no payment or checkout fields are involved.
 */
import React, { useMemo, useState } from "react";
import { Pencil, Tag, Trash2 } from "lucide-react";
import {
	deletePromotion,
	getPromotions,
	togglePromotion,
	upsertPromotion,
} from "../../data/adminData";
import { toast } from "../../lib/toast";

/** Blank promotion form. @constant {Object} */
const EMPTY_FORM = {
	title: "",
	code: "",
	type: "percentage",
	value: "",
	scope: "all",
	category: "",
	description: "",
	expiresAt: "",
	active: true,
};

/**
 * Render a formatted discount summary.
 * @param {Object} promotion promotion record
 * @returns {string} human-readable discount
 */
const discountLabel = (promotion) =>
	promotion.type === "fixed"
		? `$${Number(promotion.value || 0).toFixed(2)} off`
		: `${Number(promotion.value || 0)}% off`;

/**
 * Render the promotions module.
 * @returns {JSX.Element} promotions page
 */
const Promotions = () => {
	const [promotions, setPromotions] = useState(() => getPromotions());
	const [form, setForm] = useState(EMPTY_FORM);
	const [editingId, setEditingId] = useState(null);
	const [showForm, setShowForm] = useState(false);
	const [filter, setFilter] = useState("all");

	const visible = useMemo(
		() => promotions.filter((item) => {
			if (filter === "active") return item.active;
			if (filter === "inactive") return !item.active;
			return true;
		}),
		[promotions, filter],
	);

	/** Persist the current form as a new or edited promotion. @param {React.FormEvent} event submit event */
	const handleSubmit = (event) => {
		event.preventDefault();
		if (!form.title.trim() || !form.code.trim() || !form.value) {
			toast.error("Title, code and discount value are required");
			return;
		}
		const value = Number(form.value);
		if (!Number.isFinite(value) || value <= 0) {
			toast.error("Enter a positive discount value");
			return;
		}
		if (form.type === "percentage" && value > 100) {
			toast.error("Percentage discounts cannot exceed 100%");
			return;
		}
		setPromotions(upsertPromotion({
			...form,
			title: form.title.trim(),
			code: form.code.trim().toUpperCase(),
			value,
			id: editingId || undefined,
			expiresAt: form.expiresAt || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
		}));
		toast.success(editingId ? "Promotion updated" : "Promotion created");
		setForm(EMPTY_FORM);
		setEditingId(null);
		setShowForm(false);
	};

	/** Populate the form for editing. @param {Object} promotion promotion to edit */
	const handleEdit = (promotion) => {
		setEditingId(promotion.id);
		setForm({
			title: promotion.title || "",
			code: promotion.code || "",
			type: promotion.type || "percentage",
			value: String(promotion.value ?? ""),
			scope: promotion.scope || "all",
			category: promotion.category || "",
			description: promotion.description || "",
			expiresAt: promotion.expiresAt ? String(promotion.expiresAt).slice(0, 10) : "",
			active: Boolean(promotion.active),
		});
		setShowForm(true);
		window.scrollTo?.({ top: 0, behavior: "smooth" });
	};

	/** Close the form without saving. */
	const handleCancel = () => {
		setForm(EMPTY_FORM);
		setEditingId(null);
		setShowForm(false);
	};

	/** Flip a promotion's active state. @param {Object} promotion promotion record */
	const handleToggle = (promotion) => {
		setPromotions(togglePromotion(promotion.id));
		toast.success(promotion.active ? "Promotion paused" : "Promotion activated");
	};

	/** Delete a promotion after confirmation. @param {Object} promotion promotion record */
	const handleDelete = (promotion) => {
		if (!window.confirm(`Delete "${promotion.title}"? This cannot be undone.`)) return;
		setPromotions(deletePromotion(promotion.id));
		toast.success("Promotion deleted");
		if (editingId === promotion.id) handleCancel();
	};

	return (
		<div className="p-4 md:p-6 lg:p-8 text-primary-forest-green">
			<div className="mx-auto max-w-6xl space-y-6">
				<div className="flex flex-col gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-5 shadow-sm backdrop-blur md:flex-row md:items-end md:justify-between md:p-6">
					<div>
						<p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-forest-green/50">Growth</p>
						<h2 className="mt-1 text-2xl font-semibold tracking-tight">
							Promotions <span className="text-secondary-golden-honey">& deals</span>
						</h2>
						<p className="mt-1 text-sm text-primary-forest-green/65">
							Create discount codes, pause offers, and keep the active lineup tidy.
						</p>
					</div>
					<button
						type="button"
						onClick={() => (showForm ? handleCancel() : setShowForm(true))}
						className="self-start rounded-full bg-primary-forest-green px-4 py-2 text-sm font-medium text-primary-cream transition hover:opacity-90"
					>
						{showForm ? "Close form" : "New promotion"}
					</button>
				</div>

				{showForm ? (
					<form onSubmit={handleSubmit} className="grid gap-3 rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm md:grid-cols-3 md:p-5">
						{[
							["title", "Title", "text"],
							["code", "Promo code", "text"],
							["value", "Discount value", "number"],
						].map(([field, label, type]) => (
							<label key={field} className="block">
								<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">{label}</span>
								<input
									type={type}
									min={type === "number" ? "0" : undefined}
									step={type === "number" ? "0.01" : undefined}
									value={form[field]}
									onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
									className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
								/>
							</label>
						))}
						{[
							["type", "Discount type", ["percentage", "fixed"]],
							["scope", "Applies to", ["all", "category"]],
						].map(([field, label, options]) => (
							<label key={field} className="block">
								<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">{label}</span>
								<select
									value={form[field]}
									onChange={(event) => setForm((current) => ({ ...current, [field]: event.target.value }))}
									className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm capitalize outline-none focus:border-secondary-golden-honey/60"
								>
									{options.map((option) => <option key={option} value={option}>{option}</option>)}
								</select>
							</label>
						))}
						<label className="block">
							<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Category (if scoped)</span>
							<input
								value={form.category}
								onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
								placeholder="e.g. Produce"
								className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
							/>
						</label>
						<label className="block">
							<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Expires on</span>
							<input
								type="date"
								value={form.expiresAt}
								onChange={(event) => setForm((current) => ({ ...current, expiresAt: event.target.value }))}
								className="mt-1.5 w-full rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
							/>
						</label>
						<label className="flex items-center gap-2 self-end rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/60 px-3 py-3 text-sm">
							<input
								type="checkbox"
								checked={form.active}
								onChange={(event) => setForm((current) => ({ ...current, active: event.target.checked }))}
								className="h-4 w-4 accent-[#0a7c6d]"
							/>
							Active offer
						</label>
						<label className="block md:col-span-3">
							<span className="text-xs font-medium uppercase tracking-[0.12em] text-primary-forest-green/60">Description</span>
							<textarea
								rows={2}
								value={form.description}
								onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
								className="mt-1.5 w-full resize-y rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
							/>
						</label>
						<div className="flex gap-2 md:col-span-3">
							<button type="submit" className="rounded-full bg-primary-forest-green px-5 py-2.5 text-sm font-medium text-primary-cream transition hover:opacity-90">
								{editingId ? "Save changes" : "Create promotion"}
							</button>
							<button type="button" onClick={handleCancel} className="rounded-full border border-primary-forest-green/15 px-5 py-2.5 text-sm font-medium transition hover:bg-primary-sage-green/15">
								Cancel
							</button>
						</div>
					</form>
				) : null}

				<section className="overflow-hidden rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 shadow-sm backdrop-blur">
					<div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary-forest-green/10 p-4">
						<div>
							<h3 className="text-lg font-semibold tracking-tight">All offers</h3>
							<p className="text-xs text-primary-forest-green/55">{promotions.length} promotion(s) on record</p>
						</div>
						<div className="flex gap-1 rounded-full border border-primary-forest-green/10 bg-secondary-soft-beige/70 p-1">
							{["all", "active", "inactive"].map((id) => (
								<button
									key={id}
									type="button"
									onClick={() => setFilter(id)}
									className={`rounded-full px-3 py-1.5 text-xs font-medium capitalize transition ${filter === id ? "bg-primary-forest-green text-primary-cream" : "text-primary-forest-green/65 hover:bg-primary-sage-green/15"}`}
								>
									{id}
								</button>
							))}
						</div>
					</div>
					{visible.length === 0 ? (
						<p className="p-8 text-center text-sm text-primary-forest-green/60">No promotions in this view yet.</p>
					) : (
						<ul className="divide-y divide-primary-forest-green/8">
							{visible.map((promotion) => (
								<li key={promotion.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
									<div className="flex min-w-0 gap-3">
										<span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-forest-green/10 bg-secondary-soft-beige/70">
											<Tag size={17} aria-hidden="true" className="opacity-70" />
										</span>
										<div className="min-w-0">
											<div className="flex flex-wrap items-center gap-2">
												<p className="font-semibold">{promotion.title}</p>
												<span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${promotion.active ? "border-semantic-success/25 bg-semantic-success/10 text-semantic-success" : "border-primary-forest-green/15 bg-secondary-soft-beige/70 text-primary-forest-green/60"}`}>
													{promotion.active ? "active" : "inactive"}
												</span>
											</div>
											<p className="mt-1 text-xs text-primary-forest-green/60">
												<span className="font-mono">{promotion.code}</span> · {discountLabel(promotion)} · {promotion.scope === "category" ? promotion.category || "category" : "all products"}
											</p>
											{promotion.description ? <p className="mt-1 text-xs text-primary-forest-green/55">{promotion.description}</p> : null}
											<p className="mt-1 text-[11px] text-primary-forest-green/45">
												Expires {promotion.expiresAt ? new Date(promotion.expiresAt).toLocaleDateString() : "—"}
											</p>
										</div>
									</div>
									<div className="flex shrink-0 flex-wrap gap-2">
										<button type="button" onClick={() => handleEdit(promotion)} className="flex items-center gap-1 rounded-full border border-primary-forest-green/15 px-3 py-1.5 text-xs font-medium transition hover:bg-primary-sage-green/15">
											<Pencil size={12} aria-hidden="true" /> Edit
										</button>
										<button type="button" onClick={() => handleToggle(promotion)} className="rounded-full border border-primary-forest-green/15 px-3 py-1.5 text-xs font-medium transition hover:bg-primary-sage-green/15">
											{promotion.active ? "Pause" : "Activate"}
										</button>
										<button type="button" onClick={() => handleDelete(promotion)} aria-label={`Delete ${promotion.title}`} className="rounded-full border border-semantic-error/25 px-3 py-1.5 text-xs font-medium text-semantic-error transition hover:bg-semantic-error/10">
											<Trash2 size={12} aria-hidden="true" />
										</button>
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

export default Promotions;
