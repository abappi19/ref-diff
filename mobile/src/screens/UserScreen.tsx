import { useEffect, useState } from "react";
import { Text } from "react-native";
import { fetchUser } from "../shared/api";
import { formatDate, formatName } from "../shared/format";
import type { User } from "../shared/schema";

export default function UserScreen() {
	const [user, setUser] = useState<User>();
	const [error, setError] = useState<string>();

	useEffect(() => {
		fetchUser("1").then(setUser, (e: Error) => setError(e.message));
	}, []);

	if (error) return <Text>{error}</Text>;
	if (!user) return <Text>Loading...</Text>;
	return (
		<Text>
			{formatName(user.name)}, joined {formatDate(user.joinedAt)}
		</Text>
	);
}
