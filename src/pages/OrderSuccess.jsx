import { Link, useLocation } from "react-router-dom";
import { CheckCircle2, Package, ArrowRight, ShoppingBag } from "lucide-react";

export default function OrderSuccess() {
  const { state } = useLocation();
  const orderId = state?.orderId || "";
  const total = state?.total;
  const method = state?.method || "cod";

  return (
    <div className="min-h-[70vh] bg-[#F7F8FA] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E8DFC8] shadow-sm p-8 text-center">
        <div className="mx-auto mb-4 w-20 h-20 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 size={48} className="text-green-600" />
        </div>
        <h1 className="text-2xl font-bold text-[#43291B] mb-2">Order Confirmed!</h1>
        <p className="text-sm text-[#6B5545] mb-5">
          Thank you for your order. We will send you updates about your delivery.
        </p>

        <div className="rounded-xl bg-[#FFFCF5] border border-[#E8DFC8] p-4 text-left space-y-2 text-sm mb-6">
          {orderId && (
            <div className="flex justify-between gap-2">
              <span className="text-[#6B5545]">Order ID</span>
              <span className="font-semibold text-[#212121] break-all">{orderId}</span>
            </div>
          )}
          {total !== undefined && (
            <div className="flex justify-between gap-2">
              <span className="text-[#6B5545]">Total Amount</span>
              <span className="font-bold text-[#E8742C]">₹{Number(total).toFixed(2)}</span>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <span className="text-[#6B5545]">Payment</span>
            <span className="font-semibold text-[#212121]">
              {method === "paytm" ? "Paytm" : method === "razorpay" ? "Online" : "Cash on Delivery"}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#6B5545]">Status</span>
            <span className="font-semibold text-green-700">Confirmed</span>
          </div>
        </div>

        <Link
          to="/orders"
          style={{ color: "#fff" }}
          className="w-full inline-flex items-center justify-center gap-2 bg-[#E8742C] hover:bg-[#D96520] text-white font-bold py-3 rounded-full shadow transition mb-3"
        >
          <Package size={18} /> View My Orders <ArrowRight size={16} />
        </Link>
        <Link
          to="/catalog"
          className="w-full inline-flex items-center justify-center gap-2 border border-[#E8DFC8] text-[#43291B] font-semibold py-3 rounded-full hover:bg-[#F6ECD8] transition"
        >
          <ShoppingBag size={18} /> Continue Shopping
        </Link>
      </div>
    </div>
  );
}
