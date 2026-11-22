import { readToken, unauthorized, verifyToken } from "./jwt.js";

// Messages are shared by two portals, so a single guard resolves whichever
// demo session is actually in use. The `x-portal-role` header (sent by the
// frontend) disambiguates when a browser holds both cookies.
/**
 * Resolve an authenticated admin from the adminToken cookie/Bearer header.
 * @param {object} request Express request
 * @returns {{role: string, name: string}|null} admin actor or null
 */
const adminActor = (request) => {
	const payload = verifyToken(readToken(request, "adminToken"));
	if (!payload) return null;
	if (payload.scope === "admin-demo") return { role: "admin", name: "Store Manager" };
	if (process.env.ADMIN_EMAIL && payload.email === process.env.ADMIN_EMAIL) {
		return { role: "admin", name: "Store Manager" };
	}
	return null;
};

/**
 * Resolve an authenticated employee from the employeeToken cookie/Bearer header.
 * @param {object} request Express request
 * @returns {{role: string, employeeId: string, name: string}|null} employee actor or null
 */
const employeeActor = (request) => {
	const payload = verifyToken(readToken(request, "employeeToken"));
	if (!payload) return null;
	if (payload.scope !== "employee-demo" && !payload.employeeId) return null;
	return {
		role: "employee",
		employeeId: payload.employeeId || "demo-employee-1",
		name: "",
	};
};

/**
 * Pick the actor matching the portal role header, falling back to either token.
 * @param {object} request Express request with optional `x-portal-role` header
 * @returns {object|null} normalized actor or null when unauthenticated
 */
export const resolveActor = (request) => {
	const portalRole = String(
		request.headers?.["x-portal-role"] || request.query?.role || "",
	)
		.trim()
		.toLowerCase();

	if (portalRole === "admin") return adminActor(request);
	if (portalRole === "employee") return employeeActor(request);

	return adminActor(request) || employeeActor(request);
};

/**
 * Express guard that attaches `request.actor` or returns a uniform 401.
 * @param {object} request Express request
 * @param {object} response Express response
 * @param {Function} next middleware continuation
 * @returns {void|object} next() or a 401 response
 */
export const requireActor = (request, response, next) => {
	const actor = resolveActor(request);
	if (!actor) {
		return unauthorized(response, "Authentication required.");
	}
	request.actor = actor;
	return next();
};

export default requireActor;
