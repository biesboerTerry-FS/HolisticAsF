import React from "react";
import { Link } from "react-router-dom";

/** Themed shimmer block. Used by every list skeleton so loading feels coherent. */
export const Shimmer = ({ className = "" }) => (
	<span className={`haf-shimmer block ${className}`} aria-hidden="true" />
);

export const ProductGridSkeleton = ({ count = 8 }) => (
	<div
		className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-1.5 md:gap-3 mt-6"
		role="status"
		aria-busy="true"
		aria-label="Loading products"
	>
		{Array.from({ length: count }, (_, index) => (
			<div
				key={index}
				className="rounded-md border border-primary-forest-green bg-primary-forest-green/80 p-3 md:px-4 md:py-2"
			>
				<Shimmer className="h-32 w-full rounded-md md:h-40" />
				<Shimmer className="mt-3 h-3 w-1/3 rounded" />
				<Shimmer className="mt-2 h-5 w-3/4 rounded" />
				<Shimmer className="mt-2 h-4 w-2/3 rounded" />
				<div className="mt-4 flex items-end justify-between gap-3">
					<Shimmer className="h-6 w-20 rounded" />
					<Shimmer className="h-8 w-16 rounded" />
				</div>
			</div>
		))}
	</div>
);

export const OrderListSkeleton = ({ count = 3 }) => (
	<div
		className="space-y-3"
		role="status"
		aria-busy="true"
		aria-label="Loading orders"
	>
		{Array.from({ length: count }, (_, index) => (
			<div
				key={index}
				className="rounded-2xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm md:p-5"
			>
				<div className="mb-4 flex items-center justify-between gap-4">
					<Shimmer className="h-3 w-32 rounded" />
					<Shimmer className="h-6 w-24 rounded-full" />
				</div>
				<div className="flex flex-col gap-4 md:flex-row md:items-center">
					<Shimmer className="h-12 w-12 shrink-0 rounded-xl" />
					<div className="flex-1 space-y-2">
						<Shimmer className="h-4 w-2/3 rounded" />
						<Shimmer className="h-3 w-1/2 rounded" />
					</div>
					<Shimmer className="h-12 w-28 rounded-xl" />
					<Shimmer className="h-12 w-32 rounded-xl" />
				</div>
			</div>
		))}
	</div>
);

export const TableRowsSkeleton = ({ rows = 5, columns = 4 }) => (
	<div role="status" aria-busy="true" aria-label="Loading rows">
		{Array.from({ length: rows }, (_, row) => (
			<div
				key={row}
				className="flex items-center gap-4 border-t border-primary-forest-green/8 px-4 py-4 md:px-5"
			>
				{Array.from({ length: columns }, (_, column) => (
					<Shimmer
						key={column}
						className={`h-9 rounded ${column === 0 ? "w-2/5" : "w-1/5"}`}
					/>
				))}
			</div>
		))}
	</div>
);

/** Friendly, theme-aware empty state used across product and order lists. */
export const EmptyState = ({
	title,
	description,
	actionLabel,
	actionTo,
	onAction,
	compact = false,
	icon,
}) => (
	<div
		className={`rounded-3xl border border-dashed border-primary-forest-green/20 bg-primary-warm-white/60 text-center shadow-sm ${
			compact ? "p-6" : "p-10"
		}`}
	>
		{icon ? (
			<div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-sage-green/15 text-secondary-golden-honey">
				{icon}
			</div>
		) : null}
		<p className="font-medium text-primary-forest-green">
			{title || "Nothing here yet"}
		</p>
		{description ? (
			<p className="mx-auto mt-2 max-w-md text-sm text-primary-forest-green/60">
				{description}
			</p>
		) : null}
		{actionLabel && (actionTo || onAction) ? (
			actionTo ? (
				<Link
					to={actionTo}
					className="mt-5 inline-flex rounded-full bg-secondary-golden-honey px-5 py-2.5 text-sm font-medium text-primary-warm-white transition hover:opacity-90"
				>
					{actionLabel}
				</Link>
			) : (
				<button
					type="button"
					onClick={onAction}
					className="mt-5 inline-flex cursor-pointer rounded-full bg-secondary-golden-honey px-5 py-2.5 text-sm font-medium text-primary-warm-white transition hover:opacity-90"
				>
					{actionLabel}
				</button>
			)
		) : null}
	</div>
);

export default EmptyState;
