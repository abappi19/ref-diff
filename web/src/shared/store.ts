import { fetchUser } from "./api";
import type { User } from "./schema";

const cache = new Map<string, User>();

export async function getUser(id: string): Promise<User> {
	const hit = cache.get(id);
	if (hit) return hit;
	const user = await fetchUser(id);
	cache.set(id, user);
	return user;
}
