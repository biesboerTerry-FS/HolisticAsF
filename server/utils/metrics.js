import { metric } from "@vercel/functions";

// metric() is a no-op outside a Vercel Function, so local development and
// self-hosted runs are unaffected. The guard keeps an unsupported runtime from
// ever breaking an order request.
export const recordMetric = (name, value, tags) => {
	try {
		metric(name, value, tags);
	} catch {
		// Custom Metrics unavailable — observability is best-effort.
	}
};

export const startTimer = () => performance.now();

export const recordDuration = (name, startedAt, tags) =>
	recordMetric(name, Math.round(performance.now() - startedAt), tags);
