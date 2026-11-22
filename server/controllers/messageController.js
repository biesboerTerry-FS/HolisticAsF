// Messaging API: directory-backed recipients, role-scoped inbox and durable
// recipient/group data. LocalStorage helpers on the client are the fallback.
import Employee from "../models/Employee.js";
import Message from "../models/Message.js";
import {
	adminOption,
	buildGroups,
	employeeOption,
	isManager,
	isVisibleTo,
	scopeRecipients,
	targetRoles,
} from "../utils/messageDirectory.js";
import { ensureMessageSeed } from "../utils/messageSeed.js";

const trim = (value) => (typeof value === "string" ? value.trim() : "");
const fail = (res, message, status = 400) =>
	res.status(status).json({ success: false, message });

/**
 * Convert a stored document into the client-facing message shape.
 * @param {object} doc Mongoose lean document
 * @returns {object} message with string id and ISO date
 */
const normalizeMessage = (doc) => ({
	id: doc.key || String(doc._id),
	key: doc.key || String(doc._id),
	fromRole: doc.fromRole || "employee",
	toRole: doc.toRole || "employee",
	sender: doc.sender || "You",
	senderEmployeeId: doc.senderEmployeeId || "",
	subject: doc.subject || "(no subject)",
	body: doc.body || "",
	date: doc.date ? new Date(doc.date).toISOString() : new Date().toISOString(),
	read: Boolean(doc.read),
	readBy: Array.isArray(doc.readBy) ? doc.readBy : [],
	recipients: Array.isArray(doc.recipients) ? doc.recipients : [],
	groups: Array.isArray(doc.groups) ? doc.groups : [],
});

/**
 * Whitelist/validate recipient input and assign a stable fallback key.
 * @param {object[]} list raw recipients from the client
 * @returns {object[]} sanitized recipients with an identifier
 */
const cleanRecipients = (list) =>
	(arrayOrEmpty(list))
		.map((item) => ({
			key: trim(item?.key) || `emp:${trim(item?.employeeId) || trim(item?.role)}`,
			type: item?.type === "role" ? "role" : "employee",
			employeeId: trim(item?.employeeId),
			role: trim(item?.role),
			name: trim(item?.name),
			email: trim(item?.email),
			department: trim(item?.department),
			position: trim(item?.position),
		}))
		.filter((item) => (item.type === "role" ? item.role : item.employeeId));

/**
 * Whitelist group input against the supported group rule types.
 * @param {object[]} list raw groups from the client
 * @returns {object[]} sanitized groups
 */
const cleanGroups = (list) =>
	(arrayOrEmpty(list))
		.map((item) => ({
			key: trim(item?.key) || `group:${trim(item?.type)}:${trim(item?.value)}`,
			type: trim(item?.type),
			label: trim(item?.label),
			value: trim(item?.value),
		}))
		.filter((item) =>
			[
				"all-employees",
				"managers",
				"administrators",
				"department",
				"role",
			].includes(item.type),
		);

/**
 * Coerce an unknown input into an array.
 * @param {*} value possible array
 * @returns {object[]} array or empty array
 */
const arrayOrEmpty = (value) => (Array.isArray(value) ? value : []);

/**
 * Remove duplicate options by their stable key.
 * @param {object[]} items recipient/group options
 * @returns {object[]} unique options
 */
const dedupeByKey = (items) => {
	const seen = new Set();
	return items.filter((item) => {
		if (seen.has(item.key)) return false;
		seen.add(item.key);
		return true;
	});
};

/**
 * Look up a message by its stable key, falling back to a Mongo ObjectId.
 * @param {string} id client-facing message id
 * @returns {Promise<object|null>} lean document or null
 */
const findMessage = async (id) => {
	const key = trim(id);
	if (!key) return null;
	const byKey = await Message.findOne({ key }).lean();
	if (byKey) return byKey;
	if (/^[a-f0-9]{24}$/i.test(key)) {
		return Message.findById(key).lean();
	}
	return null;
};

/**
 * GET /api/messages/recipients — real directory entries and derived groups.
 * Employee sessions only receive management entries for compose scoping.
 * @param {object} req Express request with `actor`
 * @param {object} res Express response
 * @returns {Promise<object>} JSON payload with employees/groups/administrators
 */
export const listRecipients = async (req, res) => {
	try {
		await ensureMessageSeed();
		const employees = await Employee.find({}).sort({ active: -1, name: 1 }).lean();
		const employeeScope = req.actor.role === "employee";
		const visibleEmployees = employeeScope
			? employees.filter(isManager)
			: employees;
		return res.json({
			success: true,
			employees: visibleEmployees.map(employeeOption),
			groups: buildGroups(employees, { employeeScope }),
			administrators: adminOption(),
			scope: req.actor.role,
		});
	} catch (error) {
		return fail(res, error.message, 500);
	}
};

/**
 * GET /api/messages — messages the current actor is allowed to see.
 * @param {object} req Express request with `actor`; employee metadata is looked up
 * @param {object} res Express response
 * @returns {Promise<object>} JSON payload with visible messages
 */
export const listMessages = async (req, res) => {
	try {
		await ensureMessageSeed();
		const actor = req.actor;
		let employeeMeta = {};
		if (actor.role === "employee") {
			const employee = await Employee.findOne({ employeeId: actor.employeeId }).lean();
			employeeMeta = employee
				? { department: employee.department, position: employee.position }
				: {
						department: trim(req.query.department),
						position: trim(req.query.position),
					};
		}
		const stored = await Message.find({}).sort({ date: -1 }).lean();
		const messages = stored
			.filter((doc) => !String(doc.key || "").startsWith("message-seed"))
			.map(normalizeMessage)
			.filter((message) => isVisibleTo(message, actor, employeeMeta));
		return res.json({ success: true, messages });
	} catch (error) {
		return fail(res, error.message, 500);
	}
};

/**
 * POST /api/messages — persist a composed message with recipients/groups.
 * Employee input is re-scoped server-side; invalid targets are rejected.
 * @param {object} req Express request with `actor` and message body
 * @param {object} res Express response
 * @returns {Promise<object>} JSON payload with the created message
 */
export const createMessage = async (req, res) => {
	try {
		await ensureMessageSeed();
		const actor = req.actor;
		const subject = trim(req.body?.subject);
		if (!subject) return fail(res, "Please add a subject.");

		let recipients = dedupeByKey(cleanRecipients(req.body?.recipients));
		let groups = dedupeByKey(cleanGroups(req.body?.groups));
		const scoped = scopeRecipients(recipients, groups, actor);
		recipients = scoped.recipients;
		groups = scoped.groups;
		if (recipients.length === 0 && groups.length === 0) {
			return fail(
				res,
				actor.role === "employee"
					? "Employees can only message managers or administrators."
					: "Choose at least one recipient.",
			);
		}

		let sender = trim(req.body?.sender);
		let senderEmployeeId = "";
		if (actor.role === "employee") {
			senderEmployeeId = actor.employeeId;
			const employee = await Employee.findOne({ employeeId: actor.employeeId }).lean();
			sender = employee?.name || sender || "Team member";
		} else {
			sender = sender || "Store Manager";
		}

		const { toRole } = targetRoles(recipients, groups);
		const key = trim(req.body?.key) || `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
		const existing = await Message.findOne({ key }).lean();
		if (existing) return fail(res, "A message with that id already exists.", 409);

		const message = await Message.create({
			key,
			fromRole: actor.role === "admin" ? "admin" : "employee",
			toRole,
			sender,
			senderEmployeeId,
			subject,
			body: trim(req.body?.body),
			read: true, // the author has obviously seen it
			readBy: [actor.role === "employee" ? `employee:${actor.employeeId}` : "admin"],
			recipients,
			groups,
		});

		return res.json({ success: true, message: normalizeMessage(message.toObject()) });
	} catch (error) {
		return fail(res, error.message, 500);
	}
};

/**
 * PATCH /api/messages/:id/read — record the actor's read state.
 * @param {object} req Express request with `actor` and message id
 * @param {object} res Express response
 * @returns {Promise<object>} JSON payload with the updated message
 */
export const markRead = async (req, res) => {
	try {
		const message = await findMessage(req.params.id);
		if (!message) return fail(res, "Message not found.", 404);
		const actorKey =
			req.actor.role === "employee"
				? `employee:${req.actor.employeeId}`
				: "admin";
		const readBy = Array.isArray(message.readBy) ? [...message.readBy] : [];
		if (!readBy.includes(actorKey)) readBy.push(actorKey);
		const updated = await Message.findOneAndUpdate(
			{ _id: message._id },
			{ $set: { read: true, readBy } },
			{ new: true },
		).lean();
		return res.json({ success: true, message: normalizeMessage(updated) });
	} catch (error) {
		return fail(res, error.message, 500);
	}
};
