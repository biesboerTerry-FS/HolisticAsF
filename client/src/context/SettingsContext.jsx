/**
 * @file Admin feature-toggle state. Every switchable retail module is listed
 * in `FEATURE_KEYS`; Dashboard, Profile and Settings are deliberately absent
 * so they can never be disabled. Values persist under
 * `holisticasf-admin-settings` and fall back to defaults when storage is
 * unavailable or the stored payload is malformed.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

/** localStorage key for persisted admin feature settings. @constant {string} */
export const SETTINGS_STORAGE_KEY = "holisticasf-admin-settings";

/** Switchable admin modules. @constant {string[]} */
export const FEATURE_KEYS = [
	"orders",
	"catalog",
	"customers",
	"messages",
	"announcements",
	"schedule",
	"hr",
	"employees",
	"reports",
	"promotions",
	"rewards",
];

/** Modules that are always available regardless of settings. @constant {string[]} */
export const ALWAYS_ON_MODULES = ["dashboard", "profile", "settings"];

/** All modules enabled — the default state. @constant {Object<string, boolean>} */
export const DEFAULT_FEATURES = Object.fromEntries(
	FEATURE_KEYS.map((key) => [key, true]),
);

/** React context carrying the feature map and its mutators. */
export const SettingsContext = createContext(null);

/**
 * Read persisted feature flags, merging them with the defaults so newly added
 * modules appear automatically and unknown/stale keys are discarded.
 * @returns {Object<string, boolean>} sanitized feature map
 */
const readFeatures = () => {
	if (typeof window === "undefined") return { ...DEFAULT_FEATURES };
	try {
		const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
		if (!raw) return { ...DEFAULT_FEATURES };
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
			return { ...DEFAULT_FEATURES };
		}
		return Object.fromEntries(
			FEATURE_KEYS.map((key) => [key, parsed[key] !== false]),
		);
	} catch {
		return { ...DEFAULT_FEATURES };
	}
};

/**
 * Provider for the admin feature-toggle state.
 * @param {{children: import("react").ReactNode}} props provider props
 * @returns {JSX.Element} context provider
 */
export const SettingsProvider = ({ children }) => {
	const [features, setFeatures] = useState(readFeatures);

	useEffect(() => {
		try {
			window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(features));
		} catch {
			// Private browsing: the in-memory state still drives this session.
		}
	}, [features]);

	/**
	 * Flip one switchable module. Locked/unknown keys are ignored so Dashboard,
	 * Profile and Settings can never disappear from the navigation.
	 * @param {string} key feature key from FEATURE_KEYS
	 * @returns {void}
	 */
	const toggleFeature = useCallback((key) => {
		if (!FEATURE_KEYS.includes(key)) return;
		setFeatures((current) => ({ ...current, [key]: !current[key] }));
	}, []);

	/** Restore every module to its enabled default. @returns {void} */
	const reset = useCallback(() => setFeatures({ ...DEFAULT_FEATURES }), []);

	const value = useMemo(
		() => ({ features, toggleFeature, reset }),
		[features, toggleFeature, reset],
	);

	return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

/**
 * Access the admin feature-toggle state. A read-only default is returned when
 * no provider is mounted so isolated components never crash on a missing
 * wrapper; the real app always mounts `SettingsProvider`.
 * @returns {{features: Object<string, boolean>, toggleFeature: (key: string) => void, reset: () => void}} settings state
 */
export const useSettings = () =>
	useContext(SettingsContext) || {
		features: { ...DEFAULT_FEATURES },
		toggleFeature: () => {},
		reset: () => {},
	};

export default SettingsProvider;
