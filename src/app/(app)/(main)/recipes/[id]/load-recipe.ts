import "server-only";

import { notFound } from "next/navigation";

import { idSchema } from "@/lib/validation/meal-plan";
import { requireOnboardedUser } from "@/server/auth/guards";
import { getOwnRecipe } from "@/server/data/recipes";

/** The signed-in user's own recipe, or a 404 (also for another user's recipe, decision Q4). */
export async function loadOwnRecipe(params: Promise<{ id: string }>) {
  const { user, supabase } = await requireOnboardedUser();
  const { id } = await params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound();
  const recipe = await getOwnRecipe(supabase, user.id, parsed.data);
  if (!recipe) notFound();
  return recipe;
}
