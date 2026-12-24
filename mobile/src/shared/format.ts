const dateFormat = new Intl.DateTimeFormat("en-GB", {
	day: "numeric",
	month: "short",
	year: "numeric",
});

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));

export const formatName = (name: string) =>
	name
		.trim()
		.split(/\s+/)
		.map((part) => part[0].toUpperCase() + part.slice(1).toLowerCase())
		.join(" ");
