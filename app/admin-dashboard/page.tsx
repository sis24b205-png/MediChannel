import ProtectedPage from "@/lib/server/protected-page";
import PageContent from "./page-content";

export default function Page() {
  return (
    <ProtectedPage allowedRoles={["ADMIN"]}>
      <PageContent />
    </ProtectedPage>
  );
}