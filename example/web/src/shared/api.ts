import { UserSchema, type User } from "./schema";

const BASE_URL = "https://api.example.com";

export async function fetchUser(id: string): Promise<User> {
	const res = await fetch(`${BASE_URL}/users/${id}`);
	if (!res.ok) throw new Error(`Request failed: ${res.status}`);
	return UserSchema.parse(await res.json());
}
