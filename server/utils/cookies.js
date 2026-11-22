// The storefront, admin portal and mobile web app are served from different
// Vercel origins than this API. Vercel Functions may not set NODE_ENV to
// "production", so detect the hosted runtime explicitly — otherwise cookies
// are written with SameSite=Strict and silently dropped on cross-origin calls.
export const isHostedRuntime = () =>
	process.env.NODE_ENV === "production" ||
	process.env.VERCEL === "1" ||
	process.env.VERCEL_ENV === "production";

export const crossSiteCookieOptions = (extra = {}) => {
	const hosted = isHostedRuntime();
	return {
		httpOnly: true,
		secure: hosted,
		sameSite: hosted ? "none" : "lax",
		...extra,
	};
};
