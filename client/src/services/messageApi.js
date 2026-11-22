// Messaging API with a local-first fallback. Every call carries the portal
// role so the backend can pick the right demo session cookie.
import { getHrEmployees } from "../data/hrData";
import { buildGroups, employeeOptions, isManager } from "../data/messageRecipients";
import {
	getLocalMessages,
	getMessages,
	markMessageRead,
	mergeRemoteMessages,
	sendMessage,
} from "../data/portalData";
import { ensureDemoAdminToken, ensureDemoEmployeeToken } from "../utils/demoAuth";

const tokenReady = new Map();

/**
 * Memoize demo token issuance per role so first requests never race the cookie.
 * @param {object} axios configured client
 * @param {string} role "admin" or "employee"
 * @param {string} employeeId employee id for the employee session
 * @returns {Promise<void>} resolves when the demo login finishes
 */
const issueToken = (axios, role, employeeId) => {
	const key = `${role}:${employeeId || ""}`;
	if (!tokenReady.has(key)) {
		tokenReady.set(
			key,
			Promise.resolve(
				role === "admin"
					? ensureDemoAdminToken(axios)
					: ensureDemoEmployeeToken(axios, employeeId),
			),
		);
	}
	return tokenReady.get(key);
};

/**
 * Perform an authenticated message API request with a single 401 retry.
 * @param {object} axios configured client
 * @param {string} role portal role sent as `X-Portal-Role`
 * @param {string} employeeId current employee id (token cache key)
 * @param {string} method HTTP verb
 * @param {string} url API path
 * @param {object} data request body
 * @param {boolean} retried internal retry flag
 * @returns {Promise<object>} response payload
 */
const call = async (axios, role, employeeId, method, url, data, retried = false) => {
	// Obtain the right demo cookie first so the browser never logs a 401 for
	// the initial request (AppContext issues its own token in parallel).
	if (!retried) await issueToken(axios, role, employeeId);
	try {
		const response = await axios({
			method,
			url,
			data,
			headers: { "X-Portal-Role": role },
			suppressGlobalErrorToast: true,
		});
		if (response.data?.success === false) {
			const error = new Error(response.data?.message || "Message request failed.");
			error.httpStatus = response.status;
			throw error;
		}
		return response.data;
	} catch (error) {
		if (!retried && error?.response?.status === 401) {
			tokenReady.delete(`${role}:${employeeId || ""}`);
			await issueToken(axios, role, employeeId);
			return call(axios, role, employeeId, method, url, data, true);
		}
		throw error;
	}
};

/**
 * Load role-scoped messages, merging API data into the local store.
 * @param {object} axios configured client
 * @param {string} role portal role
 * @param {object} employeeMeta current employee attributes
 * @returns {Promise<{messages: object[], offline: boolean}>} scoped messages
 */
export const loadMessages = async (axios, role, employeeMeta = {}) => {
	try {
		const data = await call(axios, role, employeeMeta.employeeId, "get", "/api/messages");
		mergeRemoteMessages(data.messages || []);
		return { messages: getMessages(role, employeeMeta), offline: false };
	} catch (error) {
		if (error?.response || error?.httpStatus) throw error;
		return { messages: getMessages(role, employeeMeta), offline: true };
	}
};

/**
 * Load the real employee directory and derived groups, or the local HR cache.
 * @param {object} axios configured client
 * @param {string} role portal role (employee sessions only see management)
 * @param {string} employeeId current employee id
 * @returns {Promise<{employees: object[], groups: object[], offline: boolean}>} picker data
 */
export const loadRecipients = async (axios, role, employeeId) => {
	try {
		const data = await call(axios, role, employeeId, "get", "/api/messages/recipients");
		return {
			employees: data.employees || [],
			groups: data.groups || buildGroups(data.employees || [], { employeeScope: role === "employee" }),
			administrators: data.administrators,
			offline: false,
		};
	} catch (error) {
		if (error?.response || error?.httpStatus) throw error;
		const employees = employeeOptions(getHrEmployees());
		const scoped = role === "employee" ? employees.filter((e) => isManager(e)) : employees;
		return {
			employees: scoped,
			groups: buildGroups(getHrEmployees(), { employeeScope: role === "employee" }),
			administrators: { key: "role:admin", type: "role", role: "admin", name: "Store administrators" },
			offline: true,
		};
	}
};

/**
 * Persist a composed message remotely with a local fallback on network failure.
 * @param {object} axios configured client
 * @param {string} role portal role
 * @param {object} message message payload including recipients/groups
 * @returns {Promise<{message: object, offline: boolean}>} stored message
 */
export const createMessage = async (axios, role, message) => {
	try {
		const data = await call(axios, role, message.senderEmployeeId, "post", "/api/messages", message);
		mergeRemoteMessages([data.message]);
		return { message: data.message, offline: false };
	} catch (error) {
		if (error?.response || error?.httpStatus) throw error;
		sendMessage(message);
		return { message: { ...message, id: message.key || `msg-${Date.now()}` }, offline: true };
	}
};

/**
 * Mark a message read locally first, then best-effort on the backend.
 * @param {object} axios configured client
 * @param {string} role portal role
 * @param {string} id message id
 * @param {string} employeeId current employee id
 * @returns {object[]} updated local messages
 */
export const setMessageRead = async (axios, role, id, employeeId) => {
	markMessageRead(id, role === "employee" ? `employee:${employeeId}` : "admin");
	try {
		await call(axios, role, employeeId, "patch", `/api/messages/${encodeURIComponent(id)}/read`, {});
	} catch {
		// Read state is already persisted locally.
	}
	return getLocalMessages();
};
