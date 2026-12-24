import { useEffect, useState } from "react";
import { formatDate, formatName } from "./shared/format";
import type { User } from "./shared/schema";
import { getUser } from "./shared/store";

export default function App() {
	const [user, setUser] = useState<User>();
	const [error, setError] = useState<string>();

	useEffect(() => {
		getUser("1").then(setUser, (e: Error) => setError(e.message));
	}, []);

	if (error) return <p>{error}</p>;
	if (!user) return <p>Loading...</p>;
	return (
		<p>
			{formatName(user.name)} ({user.role}), joined {formatDate(user.joinedAt)}
		</p>
	);
}
