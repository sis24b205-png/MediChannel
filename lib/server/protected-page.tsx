import "server-only";

import { Suspense, type ReactNode } from "react";
import { requireRole } from "@/lib/server/auth";
import type { UserRole } from "@/lib/auth-types";

interface ProtectedPageProps {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}

async function AuthorizedContent({
  allowedRoles,
  children,
}: ProtectedPageProps) {
  await requireRole(allowedRoles);

  return <>{children}</>;
}

export default function ProtectedPage({
  allowedRoles,
  children,
}: ProtectedPageProps) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-50">
          <div
            role="status"
            className="text-center"
          >
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-700" />
            <p className="font-semibold text-slate-700">
              Verifying your session...
            </p>
          </div>
        </main>
      }
    >
      <AuthorizedContent allowedRoles={allowedRoles}>
        {children}
      </AuthorizedContent>
    </Suspense>
  );
}