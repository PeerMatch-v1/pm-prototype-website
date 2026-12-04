import { auth } from "@/backend/kernel/auth";

export const { GET, POST, PUT, DELETE, PATCH } = auth.handler();
