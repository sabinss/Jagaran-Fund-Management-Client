import { Suspense } from "react";
import { ActivateForm } from "./activate-form";

export default function ActivatePage() {
  return (
    <Suspense>
      <ActivateForm />
    </Suspense>
  );
}
