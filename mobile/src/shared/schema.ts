import { z } from "zod";

export const UserSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.email(),
	joinedAt: z.string(),
});

export type User = z.infer<typeof UserSchema>;
