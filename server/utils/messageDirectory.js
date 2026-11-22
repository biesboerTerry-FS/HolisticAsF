// Directory helpers shared by the message routes. All groups are derived from
// the real Employee collection — no hardcoded names.

export const MANAGER_TITLE = /manager|supervisor|director/i;

/**
 * Identify management from a real employee's department or job title.
 * @param {{department?: string, position?: string}} employee directory entry
 * @returns {boolean} true for managers/supervisors/directors
 */
export const isManager = (employee = {}) =>
	String(employee.department || "").toLowerCase() === "management" ||
	MANAGER_TITLE.test(String(employee.position || ""));

/**
 * Map a stored Employee document to a stable picker option.
 * @param {object} employee Mongoose document/plain object
 * @returns {object} recipient option keyed by employeeId
 */
export const employeeOption = (employee) => ({
	key: `emp:${employee.employeeId || employee._id}`,
	type: "employee",
	employeeId: employee.employeeId || String(employee._id || ""),
	name: employee.name || "",
	email: employee.email || "",
	department: employee.department || "Sales floor",
	position: employee.position || "Staff",
	active: employee.active !== false,
});

/**
 * Synthetic recipient representing the administrator role.
 * @returns {object} role recipient option
 */
export const adminOption = () => ({
	key: "role:admin",
	type: "role",
	role: "admin",
	name: "Store administrators",
	department: "",
	position: "",
	active: true,
});

/**
 * Build predefined role groups plus one group per real department/position.
 * Employees only receive the management group because of compose scoping.
 * @param {object[]} employees real directory entries
 * @param {{employeeScope?: boolean}} options scope flag
 * @returns {object[]} group descriptors with stable keys
 */
export const buildGroups = (employees = [], { employeeScope = false } = {}) => {
	// Employees may only reach management, so they get the single role group.
	if (employeeScope) {
		return [
			{
				key: "group:managers",
				type: "managers",
				label: "Managers & administrators",
			},
		];
	}

	const visible = employees.filter((employee) => employee.active !== false);
	const departments = [...new Set(visible.map((e) => e.department).filter(Boolean))].sort();
	const positions = [...new Set(visible.map((e) => e.position).filter(Boolean))].sort();

	const groups = [
		{ key: "group:all-employees", type: "all-employees", label: "All employees" },
		{ key: "group:managers", type: "managers", label: "All managers" },
	];
	for (const department of departments) {
		groups.push({
			key: `group:department:${department}`,
			type: "department",
			value: department,
			label: `${department} department`,
		});
	}
	for (const position of positions) {
		groups.push({
			key: `group:role:${position}`,
			type: "role",
			value: position,
			label: `All ${position.toLowerCase()}s`,
		});
	}
	return groups;
};

// Can this actor read the message? Admin sees everything; an employee sees
// messages addressed to them (by id, department, role or group) or ones they
// sent themselves.
/**
 * Decide whether an actor may read a message. Admins see everything; employees
 * see messages addressed to them (id/department/role/group) or ones they sent.
 * @param {object} message normalized message with recipients/groups
 * @param {{role: string, employeeId?: string}} actor request actor
 * @param {{department?: string, position?: string}} employeeMeta real employee attributes
 * @returns {boolean} visibility decision
 */
export const isVisibleTo = (message, actor, employeeMeta = {}) => {
	if (actor.role === "admin") return true;

	const employeeId = actor.employeeId;
	if (
		message.fromRole === "employee" &&
		message.senderEmployeeId &&
		message.senderEmployeeId === employeeId
	) {
		return true;
	}

	const recipients = Array.isArray(message.recipients) ? message.recipients : [];
	const groups = Array.isArray(message.groups) ? message.groups : [];
	const legacy = recipients.length === 0 && groups.length === 0;
	if (legacy) return message.toRole === "employee";

	if (
		recipients.some(
			(recipient) =>
				recipient.type === "employee" && recipient.employeeId === employeeId,
		)
	) {
		return true;
	}

	return groups.some((group) => {
		switch (group.type) {
			case "all-employees":
				return true;
			case "department":
				return String(employeeMeta.department || "") === String(group.value || "");
			case "role":
				return String(employeeMeta.position || "") === String(group.value || "");
			case "managers":
				return isManager(employeeMeta);
			default:
				return false; // administrators never appears in an employee inbox
		}
	});
};

// Restrict what an employee is allowed to target when composing.
/**
 * Enforce role scoping on compose: employees may only target management/admins.
 * @param {object[]} recipients requested individual recipients
 * @param {object[]} groups requested groups
 * @param {{role: string}} actor request actor
 * @returns {{recipients: object[], groups: object[]}} allowed targets
 */
export const scopeRecipients = (recipients = [], groups = [], actor) => {
	if (actor.role !== "employee") {
		return { recipients, groups };
	}
	return {
		recipients: recipients.filter(
			(recipient) =>
				recipient.type === "role"
					? recipient.role === "admin"
					: MANAGER_TITLE.test(String(recipient.position || "")) ||
						String(recipient.department || "").toLowerCase() === "management",
		),
		groups: groups.filter((group) =>
			["managers", "administrators"].includes(group.type),
		),
	};
};

/**
 * Derive the legacy `toRole` from the concrete recipient/group targets.
 * @param {object[]} recipients selected recipients
 * @param {object[]} groups selected groups
 * @returns {{toRole: string, targetsAdmin: boolean}} routing hints
 */
export const targetRoles = (recipients = [], groups = []) => {
	const targetsAdmin =
		recipients.some((recipient) => recipient.type === "role" && recipient.role === "admin") ||
		groups.some((group) => group.type === "administrators");
	return {
		toRole: targetsAdmin ? "admin" : "employee",
		targetsAdmin,
	};
};
