import React from 'react';
import { Link } from 'react-router-dom';
import { Image } from '@/components/ui/image';
import { resolveImageUrl } from '@/lib/local-images';
import {
  formatUsdExact,
  type OrderDetail,
  type OrderItem,
} from '@shared/api.interface';

interface OrderItemsPanelProps {
  order: OrderDetail;
}

const OrderItemsPanel: React.FC<OrderItemsPanelProps> = ({ order }) => {
  return (
    <section>
      <h2 className="font-display text-2xl font-medium">Items</h2>

      <ul className="mt-5 divide-y divide-border border-y border-border">
        {order.items.map((item: OrderItem) => (
          <li key={item.id} className="flex gap-4 py-5 first:pt-5 last:pb-5 sm:gap-5">
            <div className="relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-md bg-gallery p-1.5 shadow-sm sm:w-24">
              <Image
                src={resolveImageUrl(item.imageUrl)}
                alt={`${item.productName} — handcrafted wheat-straw artwork`}
                sizes="96px"
                className="h-full w-full rounded-sm object-cover"
              />
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {item.productSlug ? (
                    <Link
                      to={`/shop/${item.productSlug}`}
                      className="font-display block text-base font-medium leading-tight text-foreground transition-colors hover:text-primary sm:text-lg"
                    >
                      {item.productName}
                    </Link>
                  ) : (
                    <p className="font-display text-base font-medium leading-tight text-foreground sm:text-lg">
                      {item.productName}
                    </p>
                  )}
                  <p className="tnum mt-1.5 text-[11px] text-muted-foreground">
                    Qty {item.quantity} · {formatUsdExact(item.unitPriceCents)} each
                  </p>
                </div>
                <p className="tnum shrink-0 text-sm font-medium text-foreground">
                  {formatUsdExact(item.lineTotalCents)}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default OrderItemsPanel;
