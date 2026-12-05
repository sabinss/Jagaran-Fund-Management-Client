"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { PageLoader } from "@/components/ui";
import { requestAction } from "@/components/admin/actions";

/** Legacy route: inviting now happens in a drawer on the Users page. */
export default function CreateUserPage() {
  const router = useRouter();

  useEffect(() => {
    requestAction("new-user");
    router.replace("/users");
  }, [router]);

  return <PageLoader />;
}
