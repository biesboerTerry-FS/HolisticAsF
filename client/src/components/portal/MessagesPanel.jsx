/**
 * @file Role-scoped messaging panel shared by the admin portal and employee
 * portal. The composer supports three audience modes — Group (all / customers
 * / staff / team), Individual (one team member) and Multi-select (checkboxes
 * with select-all / clear) — plus a sent/received inbox with unread counts.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "../../lib/toast";
import { useAppContext } from "../../context/AppContext";
import {
	adminOption,
	AUDIENCE_GROUPS,
	buildGroups,
	describeRecipients,
	matchRecipient,
} from "../../data/messageRecipients";
import {
	createMessage,
	loadMessages,
	loadRecipients,
	setMessageRead,
} from "../../services/messageApi";

/** Audience modes offered by the composer. @constant {Object[]} */
const MODES = [
	{ id: "group", label: "Group" },
	{ id: "individual", label: "Individual" },
	{ id: "multi", label: "Multi-select" },
];

/**
 * Format a stored date for compact display, falling back to the raw value.
 * @param {string|Date} value message date
 * @returns {string} localized short date
 */
const formatDate = (value) => {
	if (!value) return "—";
	const date = new Date(value);
	return Number.isNaN(date.getTime())
		? value
		: date.toLocaleDateString(undefined, {
				month: "short",
				day: "numeric",
				year: "numeric",
			});
};

/**
 * Label shown for a selected recipient or group chip.
 * @param {{kind?: string, type?: string, label?: string, name?: string, employeeId?: string}} option
 * @returns {string} human-readable label
 */
const optionLabel = (option) => {
	if (!option) return "";
	if (option.kind === "group") return option.label || "";
	if (option.type === "role") return "Store administrators";
	return option.name || option.employeeId || "";
};

const sameOption = (a, b) => Boolean(a && b && a.key === b.key);

/**
 * Role-scoped inbox with Inbox/Sent folders and a directory-backed composer.
 * Admin can target any employee, group or administrator; employees only see
 * management and administrator targets (also enforced by the API).
 * @param {{role: "admin"|"employee"}} props portal role
 * @returns {JSX.Element} messages panel
 */
const MessagesPanel = ({ role }) => {
	const { axios, employee } = useAppContext();
	const employeeId = employee?.employeeId || "demo-employee-1";
	const employeeName = employee?.name || "Team member";
	const employeeMeta = useMemo(
		() => ({
			employeeId,
			name: employeeName,
			department: employee?.department || "Sales floor",
			position: employee?.position || "Staff",
		}),
		[employee, employeeId, employeeName],
	);

	const [messages, setMessages] = useState([]);
	const [loading, setLoading] = useState(true);
	const [selectedId, setSelectedId] = useState(null);
	const [composing, setComposing] = useState(false);
	const [folder, setFolder] = useState("inbox");
	const [form, setForm] = useState({ subject: "", body: "" });
	const [directory, setDirectory] = useState({ employees: [], groups: [] });
	const [search, setSearch] = useState("");
	const [selected, setSelected] = useState([]);
	const [sending, setSending] = useState(false);
	const [mode, setMode] = useState("group");

	/** Load messages plus the scoped recipient directory in parallel. */
	const load = useCallback(async () => {
		setLoading(true);
		try {
			const [messageResult, recipientResult] = await Promise.all([
				loadMessages(axios, role, employeeMeta),
				loadRecipients(axios, role, employeeId),
			]);
			setMessages(messageResult.messages);
			setDirectory({
				employees: recipientResult.employees,
				groups: recipientResult.groups,
			});
		} catch (error) {
			toast.error(error?.message || "Unable to load messages.");
		} finally {
			setLoading(false);
		}
	}, [axios, role, employeeId, employeeMeta]);

	useEffect(() => {
		load();
	}, [load]);

	/**
	 * Classify a message as sent by the current actor (vs. received).
	 * @param {object} message message to classify
	 * @returns {boolean} true for messages authored by this portal user
	 */
	const isOutgoing = useCallback(
		(message) =>
			role === "admin"
				? message.fromRole === "admin"
				: message.fromRole === "employee" &&
					(message.senderEmployeeId === employeeId ||
						(!message.senderEmployeeId && message.sender === employeeName)),
		[role, employeeId, employeeName],
	);

	const inbox = messages.filter((message) => !isOutgoing(message));
	const sent = messages.filter(isOutgoing);
	const visible = folder === "sent" ? sent : inbox;
	const unread = inbox.filter((message) => !message.read).length;

	/**
	 * Switch audience mode and clear the previous selection.
	 * @param {string} next one of "group", "individual", "multi"
	 * @returns {void}
	 */
	const changeMode = (next) => {
		setMode(next);
		setSelected([]);
	};

	/**
	 * Add or remove a recipient/group chip by stable key.
	 * @param {object} option picker option with a `key`
	 * @returns {void}
	 */
	const toggleSelected = (option) => {
		setSelected((current) =>
			current.some((item) => sameOption(item, option))
				? current.filter((item) => !sameOption(item, option))
				: [...current, option],
		);
	};

	/**
	 * Select a single recipient/group (used by Group and Individual modes).
	 * @param {object} option picker option
	 * @returns {void}
	 */
	const selectSingle = (option) => setSelected([option]);

	/**
	 * Select a message and persist the read state optimistically.
	 * @param {object} message message row that was clicked
	 * @returns {void}
	 */
	const openMessage = (message) => {
		setSelectedId(message.id);
		if (!message.read) {
			setMessages((current) =>
				current.map((item) =>
					item.id === message.id ? { ...item, read: true } : item,
				),
			);
			setMessageRead(axios, role, message.id, employeeId);
		}
	};

	/**
	 * Validate and send the composed message, then switch to the Sent folder.
	 * @param {React.FormEvent} event submit event
	 * @returns {Promise<void>}
	 */
	const submit = async (event) => {
		event.preventDefault();
		if (!form.subject.trim()) {
			toast.error("Please add a subject");
			return;
		}
		if (selected.length === 0) {
			toast.error(mode === "group" ? "Choose an audience group" : "Choose at least one recipient");
			return;
		}
		if (mode === "group" && selected[0].kind !== "group") {
			toast.error("Choose an audience group");
			return;
		}
		if (mode !== "group" && selected.some((option) => option.kind === "group")) {
			toast.error("Choose team members, not a group");
			return;
		}
		setSending(true);
		const recipients = selected
			.filter((option) => option.kind !== "group")
			.map((option) => ({ ...option }));
		const groups = selected
			.filter((option) => option.kind === "group")
			.map((group) => ({
				key: group.key,
				type: group.type,
				label: group.label,
				value: group.value || "",
			}));
		const toRole = groups.some(
			(group) =>
				group.type === "administrators" ||
				group.type === "all" ||
				group.type === "customers",
		) || recipients.some((recipient) => recipient.type === "role")
			? "admin"
			: "employee";
		const message = {
			key: `msg-${Date.now()}`,
			fromRole: role,
			toRole,
			sender: role === "admin" ? "Store Manager" : employeeName,
			senderEmployeeId: role === "employee" ? employeeId : "",
			subject: form.subject.trim(),
			body: form.body.trim(),
			recipients,
			groups,
		};
		try {
			const result = await createMessage(axios, role, message);
			setMessages((current) =>
				[result.message || message, ...current].sort(
					(a, b) => new Date(b.date) - new Date(a.date),
				),
			);
			setForm({ subject: "", body: "" });
			setSelected([]);
			setSearch("");
			setComposing(false);
			setFolder("sent");
			toast.success("Message sent");
		} catch (error) {
			toast.error(error?.message || "Unable to send message.");
		} finally {
			setSending(false);
		}
	};

	const employeeChoices = useMemo(() => {
		const options = [...directory.employees];
		if (!options.some((option) => option.type === "role")) {
			options.push(adminOption());
		} else if (!options.some((option) => option.type === "role" && option.role === "admin")) {
			options.push(adminOption());
		}
		return options.filter((option) => matchRecipient(option, search));
	}, [directory.employees, search]);

	/** Real people (not role placeholders) for Individual and Multi-select. */
	const peopleChoices = useMemo(
		() => employeeChoices.filter((option) => option.type === "employee"),
		[employeeChoices],
	);

	const groupChoices = useMemo(() => {
		const derived = directory.groups.length
			? directory.groups
			: buildGroups(directory.employees, { employeeScope: role === "employee" });
		const canonicalKeys = new Set(AUDIENCE_GROUPS.map((group) => group.key));
		const extra = derived.filter((group) => !canonicalKeys.has(group.key));
		const all = role === "employee"
			? AUDIENCE_GROUPS.filter((group) => group.type !== "customers")
			: AUDIENCE_GROUPS;
		return [...all, ...extra].map((group) => ({ ...group, kind: "group" }));
	}, [directory.groups, directory.employees, role]);

	const active = useMemo(
		() => messages.find((message) => message.id === selectedId) || null,
		[messages, selectedId],
	);

	return (
		<section
			data-testid="messages-inbox"
			className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5"
		>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div>
					<h3 className="text-lg font-semibold tracking-tight">Messages</h3>
					<p className="text-xs text-primary-forest-green/55">
						{unread ? `${unread} unread · ` : ""}Inbox for {role}s
					</p>
				</div>
				<button
					data-testid="compose-toggle"
					onClick={() => setComposing((value) => !value)}
					className="rounded-full bg-primary-forest-green px-4 py-2 text-sm font-medium text-primary-cream transition hover:opacity-90"
				>
					{composing ? "Cancel" : "New message"}
				</button>
			</div>

			{composing ? (
				<form
					onSubmit={submit}
					className="mt-4 space-y-4 rounded-2xl border border-primary-forest-green/10 bg-secondary-soft-beige/50 p-4"
				>
					<div>
						<p className="text-[11px] font-medium uppercase tracking-[0.14em] text-primary-forest-green/55">Audience</p>
						<div
							role="tablist"
							aria-label="Audience mode"
							className="mt-2 flex flex-wrap gap-1.5 rounded-full border border-primary-forest-green/10 bg-primary-warm-white/70 p-1"
						>
							{MODES.map((option) => (
								<button
									key={option.id}
									type="button"
									role="tab"
									aria-selected={mode === option.id}
									data-testid={`audience-mode-${option.id}`}
									onClick={() => changeMode(option.id)}
									className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
										mode === option.id
											? "bg-primary-forest-green text-primary-cream shadow-sm"
											: "text-primary-forest-green/65 hover:bg-primary-sage-green/15"
									}`}
								>
									{option.label}
								</button>
							))}
						</div>

						{selected.length ? (
							<div className="mt-3 flex flex-wrap gap-2" data-testid="recipient-chips">
								{selected.map((option, index) => (
									<span
										key={option.key}
										data-testid={`recipient-chip-${index}`}
										className="inline-flex items-center gap-1.5 rounded-full border border-secondary-golden-honey/40 bg-secondary-golden-honey/10 px-3 py-1 text-xs font-medium"
									>
										{optionLabel(option)}
										<button
											type="button"
											data-testid={`remove-recipient-${index}`}
											aria-label={`Remove ${optionLabel(option)}`}
											onClick={() => toggleSelected(option)}
											className="rounded-full px-1 text-primary-forest-green/60 transition hover:bg-primary-forest-green/10 hover:text-primary-forest-green"
										>
											×
										</button>
									</span>
								))}
							</div>
						) : (
							<p className="mt-3 text-xs text-primary-forest-green/50" data-testid="recipient-chips-empty">
								{mode === "group"
									? "Choose an audience group below."
									: mode === "individual"
										? "Choose one team member below."
										: "No team members selected yet."}
							</p>
						)}

						{mode === "group" ? (
							<div className="mt-3 rounded-xl border border-primary-forest-green/10 bg-primary-warm-white/70 p-3">
								<p className="mb-2 text-[11px] font-medium uppercase tracking-[0.12em] text-primary-forest-green/50">Groups</p>
								<div className="grid gap-1.5 sm:grid-cols-2">
									{groupChoices.map((group, index) => {
										const checked = selected.some((item) => sameOption(item, group));
										return (
											<button
												type="button"
												key={group.key}
												data-testid={`group-option-${group.type}-${index}`}
												data-group-type={group.type}
												data-group-value={group.value || ""}
												aria-pressed={checked}
												onClick={() => selectSingle(group)}
												className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
													checked
														? "bg-secondary-golden-honey/20 text-primary-forest-green"
														: "hover:bg-primary-sage-green/15"
												}`}
											>
												<span className="truncate">{group.label}</span>
												<span aria-hidden="true">{checked ? "✓" : "+"}</span>
											</button>
										);
									})}
								</div>
							</div>
						) : (
							<div className="mt-3 rounded-xl border border-primary-forest-green/10 bg-primary-warm-white/70 p-3">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<p className="text-[11px] font-medium uppercase tracking-[0.12em] text-primary-forest-green/50">
										Team members {mode === "multi" ? `· ${selected.length} selected` : ""}
									</p>
									{mode === "multi" ? (
										<div className="flex gap-2">
											<button
												type="button"
												data-testid="recipients-select-all"
												onClick={() => setSelected([...peopleChoices])}
												className="rounded-full border border-primary-forest-green/15 px-2.5 py-1 text-[11px] font-medium transition hover:bg-primary-sage-green/15"
											>
												Select all
											</button>
											<button
												type="button"
												data-testid="recipients-clear"
												onClick={() => setSelected([])}
												className="rounded-full border border-primary-forest-green/15 px-2.5 py-1 text-[11px] font-medium transition hover:bg-primary-sage-green/15"
											>
												Clear
											</button>
										</div>
									) : null}
								</div>
								<input
									data-testid="recipient-search"
									aria-label="Search recipients"
									placeholder="Search by name, role or department"
									value={search}
									onChange={(event) => setSearch(event.target.value)}
									className="mt-2 w-full rounded-lg border border-primary-forest-green/10 bg-primary-warm-white px-2.5 py-1.5 text-xs outline-none focus:border-secondary-golden-honey/60"
								/>
								<div className="mt-2 max-h-44 space-y-1 overflow-y-auto pr-1">
									{peopleChoices.length === 0 ? (
										<p className="px-2 py-3 text-xs text-primary-forest-green/50">No team members match.</p>
									) : (
										peopleChoices.map((option) => {
											const checked = selected.some((item) => sameOption(item, option));
											if (mode === "multi") {
												return (
													<label
														key={option.key}
														data-testid={`recipient-option-${option.employeeId || option.role}`}
														className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition ${
															checked ? "bg-secondary-golden-honey/15" : "hover:bg-primary-sage-green/15"
														}`}
													>
														<input
															type="checkbox"
															checked={checked}
															onChange={() => toggleSelected(option)}
															className="h-3.5 w-3.5 accent-[#0a7c6d]"
														/>
														<span className="min-w-0">
															<span className="block truncate font-medium">{optionLabel(option)}</span>
															<span className="block truncate text-[11px] text-primary-forest-green/50">
																{[option.position, option.department].filter(Boolean).join(" · ")}
															</span>
														</span>
													</label>
												);
											}
											return (
												<button
													type="button"
													key={option.key}
													data-testid={`recipient-option-${option.employeeId || option.role}`}
													data-employee-id={option.employeeId || ""}
													aria-pressed={checked}
													onClick={() => selectSingle(option)}
													className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition ${
														checked
															? "bg-secondary-golden-honey/20 text-primary-forest-green"
															: "hover:bg-primary-sage-green/15"
													}`}
												>
													<span className="min-w-0">
														<span className="block truncate font-medium">{optionLabel(option)}</span>
														<span className="block truncate text-[11px] text-primary-forest-green/50">
															{[option.position, option.department].filter(Boolean).join(" · ")}
														</span>
													</span>
													<span aria-hidden="true">{checked ? "●" : "○"}</span>
												</button>
											);
										})
									)}
								</div>
							</div>
						)}
					</div>

					<input
						aria-label="Message subject"
						placeholder="Subject"
						value={form.subject}
						onChange={(event) =>
							setForm((previous) => ({ ...previous, subject: event.target.value }))
						}
						className="w-full rounded-xl border border-primary-forest-green/10 bg-primary-warm-white/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
					/>
					<textarea
						aria-label="Message body"
						rows={3}
						placeholder="Write your message…"
						value={form.body}
						onChange={(event) =>
							setForm((previous) => ({ ...previous, body: event.target.value }))
						}
						className="w-full resize-y rounded-xl border border-primary-forest-green/10 bg-primary-warm-white/80 px-3.5 py-2.5 text-sm outline-none focus:border-secondary-golden-honey/60"
					/>
					<button
						type="submit"
						data-testid="send-message"
						disabled={sending}
						className="rounded-full bg-primary-forest-green px-4 py-2 text-sm font-medium text-primary-cream transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
					>
						{sending ? "Sending…" : "Send message"}
					</button>
				</form>
			) : null}

			<div className="mt-4 flex gap-2 border-b border-primary-forest-green/10 pb-2">
				{[
					["inbox", `Inbox (${inbox.length})`],
					["sent", `Sent (${sent.length})`],
				].map(([id, label]) => (
					<button
						key={id}
						data-testid={`message-folder-${id}`}
						onClick={() => setFolder(id)}
						className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium transition ${
							folder === id
								? "bg-primary-forest-green text-primary-cream"
								: "text-primary-forest-green/60 hover:bg-primary-sage-green/15"
						}`}
					>
						{label}
						{id === "inbox" && unread ? (
							<span
								data-testid="messages-unread-badge"
								className="rounded-full bg-secondary-golden-honey px-1.5 text-[10px] font-semibold text-primary-forest-green"
							>
								{unread}
							</span>
						) : null}
					</button>
				))}
			</div>

			<div className="mt-4 grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
				<ul className="space-y-2">
					{loading ? (
						<li className="haf-shimmer rounded-2xl border border-dashed border-primary-forest-green/15 p-6 text-center text-sm text-primary-forest-green/60">
							Loading messages…
						</li>
					) : visible.length === 0 ? (
						<li className="rounded-2xl border border-dashed border-primary-forest-green/15 p-6 text-center text-sm text-primary-forest-green/60">
							No messages yet.
						</li>
					) : (
						visible.map((message) => (
							<li key={message.id}>
								<button
									onClick={() => openMessage(message)}
									data-testid={`message-${message.id}`}
									className={`w-full rounded-2xl border px-3.5 py-3 text-left transition hover:border-secondary-golden-honey/40 ${
										selectedId === message.id
											? "border-secondary-golden-honey/60 bg-secondary-golden-honey/10"
											: "border-primary-forest-green/10 bg-secondary-soft-beige/40"
									}`}
								>
									<div className="flex items-start justify-between gap-2">
										<p className="flex items-center gap-2 truncate text-sm font-medium">
											{!message.read && folder === "inbox" ? (
												<span
													aria-label="Unread"
													className="h-2 w-2 shrink-0 rounded-full bg-secondary-golden-honey"
												/>
											) : null}
											<span className="truncate">{message.subject}</span>
										</p>
										<span className="whitespace-nowrap text-[11px] text-primary-forest-green/50">
											{formatDate(message.date)}
										</span>
									</div>
									<p className="mt-1 truncate text-xs text-primary-forest-green/60">
										From {message.sender}
									</p>
									{folder === "sent" ? (
										<p className="mt-0.5 truncate text-[11px] text-primary-forest-green/50">
											To {describeRecipients(message)}
										</p>
									) : null}
								</button>
							</li>
						))
					)}
				</ul>

				<div className="rounded-2xl border border-primary-forest-green/10 bg-secondary-soft-beige/40 p-4">
					{active ? (
						<>
							<p className="text-xs uppercase tracking-[0.14em] text-primary-forest-green/50">
								{active.read ? "Read" : "New"} · {formatDate(active.date)}
							</p>
							<h4 className="mt-1 text-base font-semibold">{active.subject}</h4>
							<p className="mt-1 text-xs text-primary-forest-green/60">From {active.sender}</p>
							<p className="mt-0.5 text-xs text-primary-forest-green/60">
								To {describeRecipients(active)}
							</p>
							<p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-primary-forest-green/80">
								{active.body}
							</p>
						</>
					) : (
						<p className="py-10 text-center text-sm text-primary-forest-green/55">
							Select a message to read it.
						</p>
					)}
				</div>
			</div>
		</section>
	);
};

export default MessagesPanel;
