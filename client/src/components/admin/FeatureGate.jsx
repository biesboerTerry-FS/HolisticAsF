/**
 * @file Route guard for switchable admin modules. Routes remain registered so
 * a deep link resolves, but disabled modules redirect to the dashboard.
 */
import { Navigate } from "react-router-dom";
import { useSettings } from "../../context/SettingsContext";

/**
 * Render children only when the given feature is enabled.
 * @param {{feature: string, children: import("react").ReactNode}} props gate props
 * @returns {JSX.Element} child route or a redirect to the dashboard
 */
const FeatureGate = ({ feature, children }) => {
	const { features } = useSettings();
	if (feature && features[feature] === false) {
		return <Navigate to="/admin" replace />;
	}
	return children;
};

export default FeatureGate;
