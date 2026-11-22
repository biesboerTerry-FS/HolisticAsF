// Recipient helpers shared by the admin and employee message composers.
// Employees/groups always come from the directory API (or its local cache) —
// nothing here hardcodes a person.

export const MANAGER_TITLE = /manager|supervisor|director/i;

/**
 * Identify management from directory department/title (no hardcoded names).
 * @param {{department?: string, position?: string}} employee directory entry
 * @returns {boolean} true for managers/supervisors/directors
 */
export const isManager = (employee = {}) =>
	String(employee.department || "").toLowerCase() === "management" ||
	MANAGER_TITLE.test(String(employee.position || ""));

/**
 * Synthetic recipient for the administrator role.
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
 * Normalize directory records into stable picker options.
 * @param {object[]} employees raw employee records from HR data
 * @returns {object[]} recipient options keyed by employeeId
 */
export const employeeOptions = (employees = []) =>
	employees.map((employee) => ({
		key: `emp:${employee.employeeId || employee.id || employee._id}`,
		type: "employee",
		employeeId: employee.employeeId || employee.id || employee._id,
		name: employee.name || "",
		email: employee.email || "",
		department: employee.department || "Sales floor",
		position: employee.position || "Staff",
		active: employee.active !== false,
	}));

/**
 * Canonical audience groups offered by the composer. These cover the whole
 * shopper/staff population; department and role groups are derived separately
 * by `buildGroups` and shown alongside them.
 * @constant {Object[]}
 */
export const AUDIENCE_GROUPS = [
	{ key: "group:all", type: "all", label: "Everyone" },
	{ key: "group:customers", type: "customers", label: "Customers" },
	{ key: "group:staff", type: "staff", label: "All staff" },
	{ key: "group:team", type: "team", label: "Store team" },
];

/**
 * Build role groups plus one per real department/position from the directory.
 * Employee scope exposes only the management group (compose restriction).
 * @param {object[]} employees directory entries
 * @param {{employeeScope?: boolean}} options scope flag
 * @returns {object[]} group descriptors with stable keys
 */
export const buildGroups = (employees = [], { employeeScope = false } = {}) => {
	// Employees may only reach management, so they get the single role group.
	if (employeeScope) {
		return [
			{ key: "group:managers", type: "managers", label: "Managers & administrators" },
		];
	}

	const active = employees.filter((employee) => employee.active !== false);
	const departments = [...new Set(active.map((e) => e.department).filter(Boolean))].sort();
	const positions = [...new Set(active.map((e) => e.position).filter(Boolean))].sort();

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

/**
 * Human-readable recipient summary for inbox rows and the detail pane.
 * Falls back to the legacy `toRole` when no recipients/groups were stored.
 * @param {object} message message to describe
 * @returns {string} comma-separated recipient labels
 */
export const describeRecipients = (message) => {
	if (!message) return "";
	const parts = [];
	for (const recipient of message.recipients || []) {
		parts.push(recipient.type === "role" ? "Administrators" : recipient.name);
	}
	for (const group of message.groups || []) {
		parts.push(group.label || group.value || group.type);
	}
	if (parts.length) return parts.join(", ");
	return message.toRole === "admin" ? "Administrators" : "All employees";
};

/**
 * Case-insensitive search across a recipient's name, email, role and department.
 * @param {object} option recipient option
 * @param {string} query search text
 * @returns {boolean} true when the option matches or the query is empty
 */
export const matchRecipient = (option, query) => {
	const term = String(query || "").trim().toLowerCase();
	if (!term) return true;
	return [option.name, option.email, option.department, option.position]
		.filter(Boolean)
		.some((value) => String(value).toLowerCase().includes(term));
};
