import type { Metadata } from "next";
import { Suspense } from "react";
import { CarDetailSkeleton } from "@/components/luxora/CarDetail";
import { MakeModelServer, makeModelMetadata, makeModelParams } from "@/components/luxora/MakeModelServer";

export async function generateStaticParams() {
  return makeModelParams(true);
}

export async function generateMetadata({ params }: PageProps<"/agua/[country]/[make]/[model]">): Promise<Metadata> {
  return makeModelMetadata(await params);
}

// Params are awaited inside the Suspense boundary so the shell stays static.
export default function Page({ params }: PageProps<"/agua/[country]/[make]/[model]">) {
  return (
    <Suspense fallback={<CarDetailSkeleton />}>
      {params.then((p) => (
        <MakeModelServer scope={p} />
      ))}
    </Suspense>
  );
}
