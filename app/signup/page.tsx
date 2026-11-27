import { DualAuth } from "@/components/dual-auth";

export const metadata = {
  title: "Create account",
};

export default function SignupPage() {
  return <DualAuth tab="create" />;
}
