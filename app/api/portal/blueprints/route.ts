import { NextResponse } from "next/server";
import { getPortalUser } from "@/lib/platform-auth";
import { getIndustryBlueprints } from "@/lib/anerp-api/client";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getPortalUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to your company portal." }, { status: 401 });
  }

  const incoming = new URL(request.url);
  const industry = incoming.searchParams.get("industry") || undefined;
  const companySize = incoming.searchParams.get("company_size") || undefined;

  if (companySize && !["small", "medium", "large"].includes(companySize)) {
    return NextResponse.json({ error: "Choose a supported company size." }, { status: 422 });
  }

  try {
    const data = await getIndustryBlueprints({
      industry,
      companySize: companySize as "small" | "medium" | "large" | undefined,
    });
    if (!Array.isArray(data.blueprints)) {
      return NextResponse.json({ error: "The blueprint catalogue response is invalid." }, { status: 502 });
    }
    return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("Blueprint catalogue proxy failed:", error);
    return NextResponse.json(
      { error: "The PNG industry blueprint catalogue is unavailable. Confirm the server-side ANERP API endpoint." },
      { status: 502 },
    );
  }
}
