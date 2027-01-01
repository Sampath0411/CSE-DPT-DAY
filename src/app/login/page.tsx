import type { Metadata } from "next";
import { redirect } from "next/navigation";
import StudentAuthShell from "@/components/site/StudentAuthShell";
import { getStudentFromCookies } from "@/lib/students";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Student login",
  description:
    "Log in to your CSE 2K27 student account to register for events and open your passes, QR codes and certificates.",
};

function safeNext(value: unknown) {
  if (typeof value === "string" && value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return "/profile";
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const student = await getStudentFromCookies();
  if (student) redirect(next);

  return <StudentAuthShell mode="login" next={next} />;
}
