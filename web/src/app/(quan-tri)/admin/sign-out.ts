"use server";

import { redirect } from "next/navigation";
import { clearSession } from "@/quan-tri/lib/session-cookie";

export async function signOut() {
  await clearSession();
  redirect("/login");
}
