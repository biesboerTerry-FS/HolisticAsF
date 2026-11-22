import mongoose from "mongoose";

// A recipient is either a real employee from the directory or the special
// "administrators" role. Keys are stable across the API and localStorage.
const recipientSchema = new mongoose.Schema(
	{
		key: { type: String, trim: true, default: "" },
		type: { type: String, enum: ["employee", "role"], default: "employee" },
		employeeId: { type: String, trim: true, default: "" },
		role: { type: String, trim: true, default: "" },
		name: { type: String, trim: true, default: "" },
		email: { type: String, trim: true, default: "" },
		department: { type: String, trim: true, default: "" },
		position: { type: String, trim: true, default: "" },
	},
	{ _id: false },
);

// Groups are derived from real Employee departments/roles (or the two
// predefined role groups) and stored on the message so recipients are durable.
const groupSchema = new mongoose.Schema(
	{
		key: { type: String, trim: true, default: "" },
		type: {
			type: String,
			enum: ["all-employees", "managers", "administrators", "department", "role"],
			required: true,
		},
		label: { type: String, trim: true, default: "" },
		value: { type: String, trim: true, default: "" },
	},
	{ _id: false },
);

const messageSchema = new mongoose.Schema(
	{
		// Stable key shared with the localStorage fallback (e.g. "msg-...").
		key: { type: String, trim: true, index: true, unique: true, sparse: true },
		fromRole: {
			type: String,
			enum: ["admin", "employee", "customer"],
			default: "employee",
		},
		// Legacy inbox routing. Kept so older stored messages still filter.
		toRole: {
			type: String,
			enum: ["admin", "employee", "customer"],
			default: "employee",
		},
		sender: { type: String, trim: true, default: "You" },
		senderEmployeeId: { type: String, trim: true, default: "" },
		subject: { type: String, trim: true, default: "(no subject)" },
		body: { type: String, trim: true, default: "" },
		date: { type: Date, default: Date.now },
		read: { type: Boolean, default: false },
		// Who has opened the message ("admin" or "employee:<employeeId>").
		readBy: { type: [String], default: [] },
		recipients: { type: [recipientSchema], default: [] },
		groups: { type: [groupSchema], default: [] },
	},
	{ timestamps: true },
);

messageSchema.index({ date: -1 });

const Message = mongoose.models.Message || mongoose.model("Message", messageSchema);

export default Message;
