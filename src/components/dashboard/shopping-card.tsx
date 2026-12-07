import { ShoppingBasket } from "lucide-react";

import { ButtonLink } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { ShoppingSummary } from "@/lib/dashboard/summary";

export function ShoppingCard({ shopping }: { shopping: ShoppingSummary | null }) {
  return (
    <Card aria-labelledby="shopping-title">
      <CardHeader title="Shopping list" titleId="shopping-title" />
      {!shopping || shopping.total === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title="No shopping list yet"
          description="Your list is built from your meal plan once you have one."
          action={
            <ButtonLink href="/shopping-list" variant="secondary">
              Open shopping list
            </ButtonLink>
          }
        />
      ) : (
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-3 gap-3 text-center">
            <Stat label="To buy" value={shopping.toBuy} />
            <Stat label="Bought" value={shopping.purchased} />
            <Stat label="In pantry" value={shopping.pantry} />
          </dl>
          <ButtonLink href="/shopping-list" variant="secondary" fullWidth>
            Open shopping list
          </ButtonLink>
        </div>
      )}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse gap-1 rounded-sm bg-cream-50 p-3">
      <dt className="text-small text-muted">{label}</dt>
      <dd className="text-h2 font-display">{value}</dd>
    </div>
  );
}
