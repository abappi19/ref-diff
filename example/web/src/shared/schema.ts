import { z } from "zod";

export const UserSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.email(),
	joinedAt: z.string(),
	role: z.enum(["admin", "member"])
});

export type User = z.infer<typeof UserSchema>;
