import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { tourSchema } from "./crm-schemas";
import type { Tour } from "./types";

/** Official reservation catalog plus CRM-only tours; never modifies the reservation system. */
export async function loadCrmCatalog(client: SupabaseClient<Database>): Promise<Tour[]> {
  const [official, internal] = await Promise.all([
    client.from("tours").select("id,name,location,price,image_url,description").order("id").limit(500),
    client.from("crm_tours").select("data").order("id").limit(500),
  ]);
  if (official.error || internal.error) throw new Error("Não foi possível carregar o catálogo de passeios.");
  const tours = (official.data ?? []).map((tour) => tourSchema.parse({
    id: tour.id, name: tour.name, location: tour.location ?? "", price: Math.max(0, tour.price ?? 0),
    image: tour.image_url ?? "", description: tour.description ?? "", keywords: [],
  }));
  const ids = new Set(tours.map((tour) => tour.id));
  return [...tours, ...(internal.data ?? []).map((row) => tourSchema.parse(row.data)).filter((tour) => !ids.has(tour.id))];
}