/**
 * @file Admin profile — identity, appearance and session summary. Always
 * available; Settings controls cannot hide this page.
 */
import React from "react";
import { Link } from "react-router-dom";
import { Moon, Settings as SettingsIcon, ShieldCheck, UserRound } from "lucide-react";
import ThemeToggle from "../../components/ThemeToggle";
import { useAppContext } from "../../context/AppContext";

/**
 * Render the admin profile page.
 * @returns {JSX.Element} profile page
 */
const Profile = () => {
	const { user, employee, isAdmin } = useAppContext();
	const displayName = user?.name || user?.fullName || employee?.name || "Store administrator";
	const email = user?.email || employee?.email || "—";

	return (
		<div className="p-4 md:p-6 lg:p-8 text-primary-forest-green">
			<div className="mx-auto max-w-4xl space-y-6">
				<div className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-5 shadow-sm backdrop-blur md:p-6">
					<p className="text-xs font-medium uppercase tracking-[0.16em] text-primary-forest-green/50">Account</p>
					<h2 className="mt-1 text-2xl font-semibold tracking-tight">
						Admin <span className="text-secondary-golden-honey">profile</span>
					</h2>
					<p className="mt-1 text-sm text-primary-forest-green/65">
						Your identity, appearance preference and current session at a glance.
					</p>
				</div>

				<div className="grid gap-6 md:grid-cols-2">
					<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
						<div className="flex items-center gap-2">
							<UserRound size={17} aria-hidden="true" />
							<h3 className="text-lg font-semibold tracking-tight">Identity</h3>
						</div>
						<div className="mt-4 flex items-center gap-3 rounded-2xl border border-primary-forest-green/8 bg-secondary-soft-beige/55 p-4">
							<span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-forest-green text-lg font-semibold text-primary-cream">
								{displayName.charAt(0).toUpperCase()}
							</span>
							<div className="min-w-0">
								<p className="truncate font-semibold">{displayName}</p>
								<p className="truncate text-xs text-primary-forest-green/60">{email}</p>
							</div>
						</div>
						<dl className="mt-3 space-y-2 text-sm">
							<div className="flex justify-between rounded-xl border border-primary-forest-green/8 px-3 py-2.5">
								<dt className="text-xs text-primary-forest-green/55">Role</dt>
								<dd className="font-medium">{isAdmin ? "Administrator" : "Staff"}</dd>
							</div>
							<div className="flex justify-between rounded-xl border border-primary-forest-green/8 px-3 py-2.5">
								<dt className="text-xs text-primary-forest-green/55">Department</dt>
								<dd className="font-medium">{employee?.department || "Management"}</dd>
							</div>
						</dl>
					</section>

					<div className="space-y-6">
						<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
							<div className="flex items-center gap-2">
								<Moon size={17} aria-hidden="true" />
								<h3 className="text-lg font-semibold tracking-tight">Appearance</h3>
							</div>
							<p className="mt-1 text-xs text-primary-forest-green/55">Switch between the light and dark admin themes.</p>
							<div className="mt-4"><ThemeToggle /></div>
						</section>

						<section className="rounded-3xl border border-primary-forest-green/10 bg-primary-warm-white/75 p-4 shadow-sm backdrop-blur md:p-5">
							<div className="flex items-center gap-2">
								<ShieldCheck size={17} aria-hidden="true" />
								<h3 className="text-lg font-semibold tracking-tight">Session</h3>
							</div>
							<p className="mt-1 text-xs text-primary-forest-green/55">
								Module access is managed in Settings and saved on this device.
							</p>
							<Link
								to="/admin/settings"
								className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary-forest-green px-4 py-2 text-sm font-medium text-primary-cream transition hover:opacity-90"
							>
								<SettingsIcon size={15} aria-hidden="true" /> Open settings
							</Link>
						</section>
					</div>
				</div>
			</div>
		</div>
	);
};

export default Profile;
