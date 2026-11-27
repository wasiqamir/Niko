import { connection } from "next/server";
import { getOptionalUser } from "@/lib/auth";
import { getDashboardBundle } from "@/lib/dashboard-data";

export async function GET() {
  await connection();
  const user = await getOptionalUser();
  if (!user) return Response.json({ redirect: "/signin" }, { status: 401 });
  if (!user.emailVerifiedAt) {
    return Response.json({ redirect: `/check-email?email=${encodeURIComponent(user.email)}` }, { status: 401 });
  }
  return Response.json(await getDashboardBundle(user.id));
}
