import { toast as hotToast } from "react-hot-toast";

// One shared toast surface for the storefront and the admin portal.
// Styling lives in index.css (.haf-toast) so it follows the active theme
// without every call site having to pass inline colours.
const withType = (type) => (message, options = {}) =>
	hotToast[type](message, {
		...options,
		className: `haf-toast haf-toast--${type} ${options.className || ""}`.trim(),
	});

export const toast = {
	success: withType("success"),
	error: withType("error"),
	loading: withType("loading"),
	dismiss: hotToast.dismiss,
	remove: hotToast.remove,
	promise: hotToast.promise,
};

export default toast;
