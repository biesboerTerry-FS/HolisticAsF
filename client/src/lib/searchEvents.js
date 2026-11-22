export const OPEN_GLOBAL_SEARCH = "holisticaf:open-search";

export const openGlobalSearch = () =>
	window.dispatchEvent(new Event(OPEN_GLOBAL_SEARCH));
