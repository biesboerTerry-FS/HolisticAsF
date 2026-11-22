/**
 * Safe Resend sender with a demo-mode guard.
 *
 * Demo mode (nothing is sent — the rendered email is logged instead) applies
 * when there is no API key, when EMAILS_ENABLED !== 'true', or when the
 * recipient is not an explicitly verified address. Set SEND_DEMO_EMAILS=true
 * to opt in to delivering to arbitrary addresses (local testing only).
 *
 * The Resend API key is read from the environment and never logged.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_VERIFIED_RECIPIENT = "hello@thatdudeterry.com";

/** Addresses we are allowed to deliver to without SEND_DEMO_EMAILS=true. */
function verifiedRecipients() {
	const from = String(process.env.EMAIL_FROM || "");
	const fromAddress =
		from.match(/<([^>]+)>/)?.[1]?.trim().toLowerCase() ||
		from.trim().toLowerCase();
	const configured = String(process.env.EMAIL_VERIFIED_RECIPIENTS || "")
		.split(",")
		.map((value) => value.trim().toLowerCase())
		.filter(Boolean);
	return new Set([DEFAULT_VERIFIED_RECIPIENT, fromAddress, ...configured].filter(Boolean));
}

export function isVerifiedRecipient(to) {
	return verifiedRecipients().has(String(to).trim().toLowerCase());
}

export async function sendEmail({ to, subject, html, text, from, replyTo }) {
	if (!to || !EMAIL_RE.test(String(to))) {
		throw new Error("sendEmail: a valid `to` address is required");
	}
	if (!subject || !html) {
		throw new Error("sendEmail: `subject` and `html` are required");
	}

	const apiKey = process.env.RESEND_API_KEY;
	const enabled = process.env.EMAILS_ENABLED === "true";
	const allowArbitraryRecipients = process.env.SEND_DEMO_EMAILS === "true";

	let demoReason = "";
	if (!apiKey) demoReason = "no RESEND_API_KEY";
	else if (!enabled) demoReason = "EMAILS_ENABLED is not true";
	else if (!allowArbitraryRecipients && !isVerifiedRecipient(to)) {
		demoReason = "recipient is not verified";
	}

	if (demoReason) {
		// Demo mode — never send a real email.
		if (process.env.NODE_ENV !== "test") {
			console.info(`[email:demo] would send "${subject}" to ${to} (${demoReason})`);
		}
		return { id: `demo_${Date.now()}`, demo: true };
	}

	const response = await fetch("https://api.resend.com/emails", {
		method: "POST",
		headers: {
			Authorization: `Bearer ${apiKey}`,
			"Content-Type": "application/json",
		},
		body: JSON.stringify({
			from: from || process.env.EMAIL_FROM || "thatDevTerry <hello@thatdudeterry.com>",
			to,
			subject,
			html,
			text: text || undefined,
			reply_to: replyTo,
		}),
	});

	const data = await response.json().catch(() => ({}));
	if (!response.ok) {
		throw new Error(`Resend error ${response.status}: ${data.message || "unknown"}`);
	}

	return { ...data, demo: false };
}

export function emailsEnabled() {
	return Boolean(process.env.RESEND_API_KEY) && process.env.EMAILS_ENABLED === "true";
}
