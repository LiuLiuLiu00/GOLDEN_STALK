import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  CheckCircle2,
  Clock,
  Loader2,
  PackageCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useAdminOrderActions } from '@/hooks/use-admin';
import { getApiErrorMessage } from '@/lib/api-error';
import {
  SHIPMENT_STATUS_LABELS_ZH,
  type OrderDetail,
} from '@shared/api.interface';
import ShipOrderForm from './ShipOrderForm';
import { tr } from '@/lib/admin-i18n';

interface OrderActionPanelProps {
  token: string;
  order: OrderDetail;
}

const OrderActionPanel: React.FC<OrderActionPanelProps> = ({ token, order }) => {
  const { processOrder, deliverOrder } = useAdminOrderActions(token);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleProcess = async () => {
    if (processOrder.isPending) return;
    try {
      await processOrder.mutateAsync(order.orderNumber);
      toast.success(tr('已进入备货'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, tr('开始备货失败，请稍后重试')));
    }
  };

  const handleDeliver = async () => {
    if (deliverOrder.isPending) return;
    try {
      await deliverOrder.mutateAsync(order.orderNumber);
      setConfirmOpen(false);
      toast.success(tr('订单已签收'));
    } catch (error) {
      toast.error(getApiErrorMessage(error, tr('标记签收失败，请稍后重试')));
    }
  };

  const shipment = order.shipment;
  const carrier = shipment?.carrier ?? order.carrier;
  const trackingNumber = shipment?.trackingNumber ?? order.trackingNumber;

  return (
    <section className="rounded-xl border border-card-border bg-card p-5">
      <h2 className="text-sm font-medium text-foreground">{tr('订单操作')}</h2>

      {order.status === 'pending_payment' ? (
        <Alert variant="warning" className="mt-3">
          <Clock className="size-4" />
          <AlertTitle>{tr('等待客户完成付款')}</AlertTitle>
          <AlertDescription>{tr('客户完成付款后即可开始备货与发货。')}</AlertDescription>
        </Alert>
      ) : null}

      {order.status === 'paid' ? (
        <div className="mt-3 space-y-4">
          <div className="space-y-3">
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              {tr('客户已付款，可先开始备货，也可直接填写物流信息发货。')}
            </p>
            <Button
              type="button"
              className="w-full"
              disabled={processOrder.isPending}
              onClick={() => void handleProcess()}
            >
              {processOrder.isPending ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PackageCheck className="size-4" />
              )}
              {processOrder.isPending ? tr('处理中…') : tr('开始备货')}
            </Button>
          </div>
          <div className="border-t border-border pt-4">
            <p className="mb-3 text-[13px] font-medium text-foreground">{tr('发货信息')}</p>
            <ShipOrderForm token={token} orderNumber={order.orderNumber} />
          </div>
        </div>
      ) : null}

      {order.status === 'processing' ? (
        <div className="mt-3 space-y-3">
          <p className="text-[13px] leading-relaxed text-muted-foreground">
            {tr('备货完成后填写承运商与运单号发货。')}
          </p>
          <ShipOrderForm token={token} orderNumber={order.orderNumber} />
        </div>
      ) : null}

      {order.status === 'shipped' ? (
        <div className="mt-3 space-y-4">
          <div className="rounded-lg border border-border bg-muted/50 p-3 text-[13px]">
            <div className="flex items-center gap-2 text-foreground">
              <Truck className="size-4 text-muted-foreground" />
              <span className="font-medium">{carrier ?? tr('承运商待更新')}</span>
              {shipment ? (
                <span className="ml-auto text-[11px] text-muted-foreground">
                  {SHIPMENT_STATUS_LABELS_ZH[shipment.status]}
                </span>
              ) : null}
            </div>
            <p className="tnum mt-1.5 break-all text-[12px] text-muted-foreground">
              {trackingNumber ?? tr('暂无运单号')}
            </p>
          </div>
          <Button
            type="button"
            className="w-full"
            disabled={deliverOrder.isPending}
            onClick={() => setConfirmOpen(true)}
          >
            {deliverOrder.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <PackageCheck className="size-4" />
            )}
            {deliverOrder.isPending ? tr('处理中…') : tr('标记已签收')}
          </Button>

          <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{tr('确认标记已签收？')}</AlertDialogTitle>
                <AlertDialogDescription>
                  {tr('标记后订单将进入完成状态，并同步更新物流状态，该操作不可撤销。')}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deliverOrder.isPending}>{tr('取消')}</AlertDialogCancel>
                <AlertDialogAction
                  disabled={deliverOrder.isPending}
                  onClick={(event) => {
                    event.preventDefault();
                    void handleDeliver();
                  }}
                >
                  {deliverOrder.isPending ? tr('处理中…') : tr('确认签收')}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : null}

      {order.status === 'delivered' ? (
        <Alert variant="success" className="mt-3">
          <CheckCircle2 className="size-4" />
          <AlertTitle>{tr('订单已完成')}</AlertTitle>
          <AlertDescription>{tr('客户已签收，无需进一步操作。')}</AlertDescription>
        </Alert>
      ) : null}

      {order.status === 'cancelled' ? (
        <Alert variant="destructive" className="mt-3">
          <XCircle className="size-4" />
          <AlertTitle>{tr('订单已取消')}</AlertTitle>
          <AlertDescription>{tr('该订单已取消，无需发货。')}</AlertDescription>
        </Alert>
      ) : null}
    </section>
  );
};

export default OrderActionPanel;
