// Idempotent, one-time seeding for the two group demo messages. Existing
// messages are never modified — upserts only insert when the key is absent.
import Message from "../models/Message.js";

const SEED_KEY = "message-seed-v1";
let seedPromise = null;

/**
 * Build a Date `days` before now for stable-looking demo timestamps.
 * @param {number} days days to subtract
 * @returns {Date} computed date
 */
const daysAgo = (days) => {
	const date = new Date();
	date.setDate(date.getDate() - days);
	return date;
};

const DEMO_GROUP_MESSAGES = [
	{
		key: "msg-group-demo-1",
		fromRole: "admin",
		toRole: "employee",
		sender: "Store Manager",
		subject: "Updated produce checklist is live",
		body: "Team — the revised produce checklist is pinned in the break room and saved in the shared drive. Please review it before your next shift and flag anything missing to Maya or me. Thanks for keeping the displays sharp!",
		date: daysAgo(1),
		read: false,
		readBy: [],
		recipients: [],
		groups: [{ key: "group:all-employees", type: "all-employees", label: "All employees" }],
	},
	{
		key: "msg-group-demo-2",
		fromRole: "admin",
		toRole: "employee",
		sender: "Store Manager",
		subject: "Register closeout for the sales floor",
		body: "Reminder for the sales floor team: please complete the end-of-day register closeout together and leave the tills balanced before locking up. If you are closing solo, call the manager on duty first.",
		date: daysAgo(2),
		read: false,
		readBy: [],
		recipients: [],
		groups: [
			{
				key: "group:department:Sales floor",
				type: "department",
				value: "Sales floor",
				label: "Sales floor department",
			},
		],
	},
];

/**
 * Insert the two group demo messages once, never touching existing messages.
 * @returns {Promise<void>} resolves when seeding completes
 */
const seedOnce = async () => {
	const marker = await Message.findOne({ key: SEED_KEY }).lean();
	if (marker) return;

	for (const message of DEMO_GROUP_MESSAGES) {
		await Message.updateOne({ key: message.key }, { $setOnInsert: message }, { upsert: true });
	}

	await Message.updateOne(
		{ key: SEED_KEY },
		{ $setOnInsert: { key: SEED_KEY, subject: "message seed marker", body: "" } },
		{ upsert: true },
	);
};

/**
 * Idempotent, memoized seed entry point used by every message route.
 * @returns {Promise<void>} resolves once the seed is present
 */
export const ensureMessageSeed = async () => {
	if (!seedPromise) {
		seedPromise = seedOnce().catch((error) => {
			seedPromise = null;
			throw error;
		});
	}
	return seedPromise;
};

export default ensureMessageSeed;
