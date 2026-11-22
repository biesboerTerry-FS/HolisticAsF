/**
 * @file Local-first demo data for the retail admin modules (customers,
 * promotions, rewards). Each helper seeds realistic fictional records on first
 * use and degrades gracefully when localStorage is unavailable.
 */

const CUSTOMERS_KEY = "holisticaf-admin-customers";
const PROMOTIONS_KEY = "holisticaf-admin-promotions";
const REWARD_MEMBERS_KEY = "holisticaf-admin-reward-members";
const REDEMPTIONS_KEY = "holisticaf-admin-redemptions";

/**
 * Read a JSON value from localStorage with a safe fallback.
 * @param {string} key storage key
 * @param {*} fallback value used when missing or malformed
 * @returns {*} parsed value or fallback
 */
const read = (key, fallback) => {
	try {
		const raw = localStorage.getItem(key);
		if (!raw) return fallback;
		const parsed = JSON.parse(raw);
		return parsed === null || parsed === undefined ? fallback : parsed;
	} catch {
		return fallback;
	}
};

/**
 * Write a JSON value to localStorage without throwing in restricted browsers.
 * @param {string} key storage key
 * @param {*} value value to store
 * @returns {void}
 */
const write = (key, value) => {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// In-memory state still works for the current session.
	}
};

/**
 * Seed a store on first use while preserving records created in earlier visits.
 * @param {string} key storage key
 * @param {Object[]} seed fictional records
 * @param {string} idField stable identifier field
 * @returns {Object[]} merged records
 */
const withSeeded = (key, seed, idField) => {
	const stored = read(key, null);
	if (!Array.isArray(stored)) {
		write(key, seed);
		return seed;
	}
	const known = new Set(stored.map((item) => item[idField]));
	const merged = [...stored, ...seed.filter((item) => !known.has(item[idField]))];
	if (merged.length !== stored.length) write(key, merged);
	return merged;
};

/** ISO date helper relative to today. @param {number} days day offset @returns {string} ISO date */
const daysFromNow = (days) => {
	const date = new Date();
	date.setDate(date.getDate() + days);
	return date.toISOString();
};

// ---- Customers ------------------------------------------------------------

/** Fictional customer directory seed. @constant {Object[]} */
export const CUSTOMER_SEED = [
	{ id: "cus-avery", name: "Avery Customer", email: "avery.customer@example.com", phone: "(503) 555-0101", city: "Portland, OR", joinedAt: daysFromNow(-220), notes: "Prefers pickup orders in the morning." },
	{ id: "cus-sam", name: "Sam Rivera", email: "sam.rivera@example.com", phone: "(503) 555-0102", city: "Portland, OR", joinedAt: daysFromNow(-160), notes: "Organic produce subscriber." },
	{ id: "cus-taylor", name: "Taylor Lee", email: "taylor.lee@example.com", phone: "(512) 555-0114", city: "Austin, TX", joinedAt: daysFromNow(-95), notes: "Rewards member — herbal tea enthusiast." },
	{ id: "cus-jordan", name: "Jordan Ellis", email: "jordan.ellis@example.com", phone: "(971) 555-0177", city: "Beaverton, OR", joinedAt: daysFromNow(-64), notes: "First order was a weekend market basket." },
	{ id: "cus-riley", name: "Riley Morgan", email: "riley.morgan@example.com", phone: "(503) 555-0190", city: "Portland, OR", joinedAt: daysFromNow(-38), notes: "Requested contactless pickup." },
	{ id: "cus-casey", name: "Casey Nguyen", email: "casey.nguyen@example.com", phone: "(360) 555-0128", city: "Vancouver, WA", joinedAt: daysFromNow(-12), notes: "New shopper, referred by a team member." },
];

/**
 * Get the customer directory.
 * @returns {Object[]} customer records
 */
export const getCustomers = () => withSeeded(CUSTOMERS_KEY, CUSTOMER_SEED, "id");

/**
 * Insert or update a customer record.
 * @param {Object} customer customer fields (with `id` for edits)
 * @returns {Object[]} updated directory
 */
export const upsertCustomer = (customer) => {
	const customers = getCustomers();
	const id = customer.id || `cus-${Date.now()}`;
	const next = customers.some((item) => item.id === id)
		? customers.map((item) => (item.id === id ? { ...item, ...customer, id } : item))
		: [{ ...customer, id }, ...customers];
	write(CUSTOMERS_KEY, next);
	return next;
};

// ---- Promotions -----------------------------------------------------------

/** Fictional promotion seed. @constant {Object[]} */
export const PROMOTION_SEED = [
	{ id: "promo-1", title: "Fresh start", code: "FRESH10", type: "percentage", value: 10, scope: "all", category: "", description: "10% off your first online basket.", active: true, expiresAt: daysFromNow(45) },
	{ id: "promo-2", title: "Produce weekend", code: "GREENS15", type: "percentage", value: 15, scope: "category", category: "Produce", description: "Weekend discount on fresh produce.", active: true, expiresAt: daysFromNow(21) },
	{ id: "promo-3", title: "Pantry staple bundle", code: "PANTRY5", type: "fixed", value: 5, scope: "all", category: "", description: "Five dollars off pantry bundles over $30.", active: true, expiresAt: daysFromNow(60) },
	{ id: "promo-4", title: "Holiday tea set", code: "TEA20", type: "percentage", value: 20, scope: "category", category: "Beverages", description: "Seasonal herbal tea gift sets.", active: false, expiresAt: daysFromNow(90) },
];

/**
 * Get all promotions.
 * @returns {Object[]} promotion records
 */
export const getPromotions = () => withSeeded(PROMOTIONS_KEY, PROMOTION_SEED, "id");

/**
 * Insert or update a promotion.
 * @param {Object} promotion promotion fields (with `id` for edits)
 * @returns {Object[]} updated promotions
 */
export const upsertPromotion = (promotion) => {
	const promotions = getPromotions();
	const id = promotion.id || `promo-${Date.now()}`;
	const next = promotions.some((item) => item.id === id)
		? promotions.map((item) => (item.id === id ? { ...item, ...promotion, id } : item))
		: [{ ...promotion, id }, ...promotions];
	write(PROMOTIONS_KEY, next);
	return next;
};

/**
 * Toggle a promotion's active flag.
 * @param {string} id promotion id
 * @returns {Object[]} updated promotions
 */
export const togglePromotion = (id) => {
	const next = getPromotions().map((item) =>
		item.id === id ? { ...item, active: !item.active } : item,
	);
	write(PROMOTIONS_KEY, next);
	return next;
};

/**
 * Remove a promotion permanently.
 * @param {string} id promotion id
 * @returns {Object[]} updated promotions
 */
export const deletePromotion = (id) => {
	const next = getPromotions().filter((item) => item.id !== id);
	write(PROMOTIONS_KEY, next);
	return next;
};

// ---- Rewards --------------------------------------------------------------

/** Reward tier thresholds, lowest first. @constant {Object[]} */
export const REWARD_TIERS = [
	{ name: "Seedling", min: 0 },
	{ name: "Sprout", min: 500 },
	{ name: "Bloom", min: 1500 },
	{ name: "Harvest", min: 3000 },
];

/**
 * Derive the membership tier for a points balance.
 * @param {number} points member point balance
 * @returns {string} tier name
 */
export const tierForPoints = (points) => {
	const value = Number(points) || 0;
	let tier = REWARD_TIERS[0].name;
	for (const entry of REWARD_TIERS) {
		if (value >= entry.min) tier = entry.name;
	}
	return tier;
};

/** Fictional rewards members seed. @constant {Object[]} */
export const REWARD_MEMBER_SEED = [
	{ id: "rew-1", name: "Maya Chen", email: "maya@holisticaf.com", points: 3240, joinedAt: daysFromNow(-410) },
	{ id: "rew-2", name: "Avery Customer", email: "avery.customer@example.com", points: 1860, joinedAt: daysFromNow(-220) },
	{ id: "rew-3", name: "Diego Alvarez", email: "diego@holisticaf.com", points: 940, joinedAt: daysFromNow(-300) },
	{ id: "rew-4", name: "Sam Rivera", email: "sam.rivera@example.com", points: 610, joinedAt: daysFromNow(-160) },
	{ id: "rew-5", name: "Taylor Lee", email: "taylor.lee@example.com", points: 260, joinedAt: daysFromNow(-95) },
	{ id: "rew-6", name: "Aisha Brooks", email: "aisha@holisticaf.com", points: 120, joinedAt: daysFromNow(-75) },
];

/** Fictional redemption queue seed. @constant {Object[]} */
export const REDEMPTION_SEED = [
	{ id: "red-1", memberId: "rew-2", memberName: "Avery Customer", label: "Organic produce box", points: 500, status: "pending", createdAt: daysFromNow(-1) },
	{ id: "red-2", memberId: "rew-3", memberName: "Diego Alvarez", label: "$10 store credit", points: 400, status: "pending", createdAt: daysFromNow(-2) },
	{ id: "red-3", memberId: "rew-5", memberName: "Taylor Lee", label: "Herbal tea sampler", points: 250, status: "pending", createdAt: daysFromNow(-3) },
	{ id: "red-4", memberId: "rew-4", memberName: "Sam Rivera", label: "Free smoothie", points: 150, status: "approved", createdAt: daysFromNow(-8) },
];

/**
 * Get rewards members.
 * @returns {Object[]} member records
 */
export const getRewardMembers = () => withSeeded(REWARD_MEMBERS_KEY, REWARD_MEMBER_SEED, "id");

/**
 * Get the redemption request queue.
 * @returns {Object[]} redemption requests
 */
export const getRedemptions = () => withSeeded(REDEMPTIONS_KEY, REDEMPTION_SEED, "id");

/**
 * Apply a signed point adjustment to a member (negative values debit).
 * @param {string} id member id
 * @param {number} delta points to add or remove
 * @returns {Object[]} updated member records
 */
export const adjustRewardPoints = (id, delta) => {
	const next = getRewardMembers().map((member) =>
		member.id === id
			? { ...member, points: Math.max(0, (Number(member.points) || 0) + delta) }
			: member,
	);
	write(REWARD_MEMBERS_KEY, next);
	return next;
};

/**
 * Approve or decline a redemption request.
 * @param {string} id redemption id
 * @param {"approved"|"declined"} status resolution
 * @returns {Object[]} updated redemptions
 */
export const setRedemptionStatus = (id, status) => {
	const next = getRedemptions().map((item) =>
		item.id === id
			? { ...item, status, resolvedAt: new Date().toISOString() }
			: item,
	);
	write(REDEMPTIONS_KEY, next);
	return next;
};
