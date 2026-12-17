import { latestPhoto } from "../../../../lib/gateWatch";

// The photo from the most recent gate alert, for the banner on the fridge.
export const dynamic = "force-dynamic";

export async function GET() {
  const photo = latestPhoto();
  if (!photo) return new Response("No photo", { status: 404 });
  return new Response(photo, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" } });
}
