/**
 * HolisticAsF email wiring.
 *
 * Every send goes through sendEmail() (which falls back to demo mode for
 * unverified recipients) and emits a bounded `email.sent` Custom Metric.
 * Email failures are swallowed so checkout/account flows never break.
 */
import { sendEmail } from "./send.js";
import { templates } from "./index.js";
import { recordMetric } from "../../utils/metrics.js";

const APP_NAME = "HolisticAsF";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const LOW_STOCK_THRESHOLD = 10;

// Fixed set keeps the `template` tag cardinality bounded.
const KNOWN_TEMPLATES = new Set([
	"orderConfirmation",
	"paymentReceipt",
	"welcome",
	"passwordReset",
	"adminNewOrder",
	"lowStock",
]);

const adminEmail = () => process.env.ADMIN_EMAIL || "demo-admin@holisticaf.local";

/**
 * Send one rendered template. Returns the sender result; never throws.
 */
export async function sendTemplatedEmail({ to, template, ...templateArgs }) {
	const name = KNOWN_TEMPLATES.has(template) ? template : "unknown";

	if (!to || !EMAIL_RE.test(String(to)) || name === "unknown") {
		recordMetric("email.sent", 1, { template: name, outcome: "skipped" });
		return { demo: true, skipped: true };
	}

	try {
		const content = templates[name]({ ...templateArgs, appName: APP_NAME });
		const result = await sendEmail({ to, ...content });
		recordMetric("email.sent", 1, {
			template: name,
			outcome: result?.demo ? "demo" : "sent",
		});
		return result;
	} catch (error) {
		console.error(`[email] ${name} send failed:`, error?.message);
		recordMetric("email.sent", 1, { template: name, outcome: "error" });
		return { demo: true, error: true };
	}
}

/** New account signup / Clerk sync welcome email. */
export async function sendWelcomeEmail({ name, email }) {
	if (!email) return { demo: true, skipped: true };
	return sendTemplatedEmail({
		to: email,
		template: "welcome",
		name,
		ctaUrl: process.env.CORS_ORIGIN?.split(",")[0]?.trim(),
	});
}

/** Password reset email (used only if a reset flow exists in the backend). */
export async function sendPasswordResetEmail({ name, email, resetUrl }) {
	return sendTemplatedEmail({
		to: email,
		template: "passwordReset",
		name,
		resetUrl,
	});
}

/**
 * Order placed: customer confirmation (+ test-mode receipt for Stripe),
 * plus an ops notification to the admin address.
 */
export async function sendOrderEmails({
	customerName,
	customerEmail,
	orderId,
	items = [],
	total,
	paymentType,
	last4,
}) {
	const common = { name: customerName, items, total, orderId };
	const sends = [];

	if (customerEmail) {
		sends.push(sendTemplatedEmail({
			to: customerEmail,
			template: "orderConfirmation",
			...common,
		}));
		if (paymentType === "stripe") {
			sends.push(sendTemplatedEmail({
				to: customerEmail,
				template: "paymentReceipt",
				name: customerName,
				amount: total,
				orderId,
				last4: last4 || "4242",
			}));
		}
	}

	sends.push(sendTemplatedEmail({
		to: adminEmail(),
		template: "adminNewOrder",
		kind: "order",
		id: orderId,
		total,
		customer: customerName || customerEmail || "Guest",
	}));

	return Promise.all(sends);
}

/** Alert ops when any ordered item is at or below the low-stock threshold. */
export async function sendLowStockAlert(products = []) {
	const lowItems = products
		.filter((product) => {
			const stock = Number(product?.stock);
			return Number.isFinite(stock) && stock >= 0 && stock <= LOW_STOCK_THRESHOLD;
		})
		.map((product) => ({
			name: product.name || "Unnamed product",
			stock: product.stock,
		}));

	if (!lowItems.length) return [];
	return sendTemplatedEmail({
		to: adminEmail(),
		template: "lowStock",
		items: lowItems,
	});
}
