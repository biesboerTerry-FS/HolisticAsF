import { Toaster } from "react-hot-toast";

/** Shared, theme-aware toaster for both storefront and admin deployments. */
const ThemedToaster = () => (
	<Toaster
		position="top-center"
		gutter={10}
		containerStyle={{ top: 16 }}
		toastOptions={{
			duration: 3400,
			className: "haf-toast",
			success: {
				iconTheme: { primary: "#0a7c6d", secondary: "#ffffff" },
			},
			error: {
				iconTheme: { primary: "#ef4444", secondary: "#ffffff" },
			},
		}}
	/>
);

export default ThemedToaster;
