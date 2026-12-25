import { useEffect, useRef, useState } from "react";
import { QuantityPriceRule } from "../../types/promotion";

type Message = {
  title: string;
  body: string;
  tone: "offer" | "success" | "warning";
};

export default function QuantityRulePopup({ rules, totalQuantity }: { rules: QuantityPriceRule[]; totalQuantity: number }) {
  const [message, setMessage] = useState<Message | null>(null);
  const previousTier = useRef<number | null>(null);
  const previousQuantity = useRef(totalQuantity);
  const initialized = useRef(false);
  const validRules = [...rules]
    .filter((rule) => Number(rule.min_quantity) > 0 && Number(rule.unit_price) > 0)
    .sort((a, b) => Number(a.min_quantity) - Number(b.min_quantity));
  const rulesKey = validRules.map((rule) => `${rule.min_quantity}:${rule.unit_price}`).join("|");

  useEffect(() => {
    if (!rulesKey) {
      previousTier.current = null;
      previousQuantity.current = totalQuantity;
      initialized.current = false;
      return;
    }
    const matched = [...validRules].reverse().find((rule) => totalQuantity >= Number(rule.min_quantity));
    const tier = matched ? Number(matched.min_quantity) : null;
    const nextRule = validRules.find((rule) => Number(rule.min_quantity) === totalQuantity + 1);
    const wasInitialized = initialized.current;
    const quantityDecreased = totalQuantity < previousQuantity.current;

    // Show the sad warning only when the customer completely leaves all
    // price-rule tiers. Moving from a higher tier to a lower valid tier is
    // still an active offer and must not be treated as a missed offer.
    if (
      wasInitialized &&
      quantityDecreased &&
      previousTier.current !== null &&
      tier === null
    ) {
      const missedRule = validRules.find(
        (rule) => Number(rule.min_quantity) === previousTier.current
      );
      if (missedRule) {
        const needed = Math.max(1, Number(missedRule.min_quantity) - totalQuantity);
        setMessage({
          title: "দুঃখিত, আপনি অফারটি মিস করেছেন!",
          body: `অফারটি আবার পেতে এই পেজের আরও ${needed}টি প্রোডাক্ট নির্বাচন করুন। মোট ${missedRule.min_quantity}টি প্রোডাক্ট নির্বাচন করলে প্রতি পিস মাত্র ৳${missedRule.unit_price} পাবেন।`,
          tone: "warning",
        });
      }
      previousTier.current = tier;
      previousQuantity.current = totalQuantity;
      return;
    }

    // Only promote a rule when it is exactly one item away.
    if (nextRule) {
      setMessage({
        title: "আর ১ পিস নিলেই বিশেষ মূল্য!",
        body: `এই পেজের প্রোডাক্ট মোট ${nextRule.min_quantity} পিস নিলে প্রতি পিস মাত্র ৳${nextRule.unit_price}। আর প্রয়োজন ১ পিস।`,
        tone: "offer",
      });
      previousTier.current = tier;
      previousQuantity.current = totalQuantity;
      initialized.current = true;
      return;
    }

    if (!wasInitialized) {
      initialized.current = true;
      if (matched) {
        setMessage({
          title: "অভিনন্দন! স্পেশাল অফার চালু হয়েছে",
          body: `এই পেজের প্রোডাক্ট মোট ${totalQuantity} পিস নেওয়ায় এখন প্রতি পিস মাত্র ৳${matched.unit_price}।`,
          tone: "success",
        });
      }
      previousTier.current = tier;
      previousQuantity.current = totalQuantity;
      return;
    }
    if (tier === previousTier.current) return;

    if (matched && (previousTier.current === null || tier! > previousTier.current)) {
      setMessage({
        title: "অভিনন্দন! স্পেশাল অফার চালু হয়েছে",
        body: `এই পেজের প্রোডাক্ট মোট ${totalQuantity} পিস নেওয়ায় এখন প্রতি পিস মাত্র ৳${matched.unit_price}।`,
        tone: "success",
      });
    } else if (matched) {
      setMessage({
        title: "আপনার স্পেশাল অফার পরিবর্তন হয়েছে",
        body: `এই পেজের প্রোডাক্ট বর্তমানে মোট ${totalQuantity} পিস নির্বাচিত আছে। এখন প্রতি পিসের বিশেষ মূল্য ৳${matched.unit_price}।`,
        tone: "warning",
      });
    } else if (previousTier.current !== null) {
      const first = validRules[0];
      const needed = Math.max(0, Number(first.min_quantity) - totalQuantity);
      setMessage({
        title: "দুঃখিত, আপনি স্পেশাল অফারটি মিস করেছেন!",
        body: `অফারটি পেতে এই পেজের প্রোডাক্ট আরও ${needed} পিস যোগ করুন—মোট ${first.min_quantity} পিসে প্রতি পিস মাত্র ৳${first.unit_price}।`,
        tone: "warning",
      });
    }
    previousTier.current = tier;
    previousQuantity.current = totalQuantity;
  }, [rulesKey, totalQuantity]);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(null), 5000);
    return () => window.clearTimeout(timer);
  }, [message]);

  if (!message) return null;
  const styles = {
    offer: { box: "border-amber-300", icon: "bg-amber-400 text-black", symbol: "%" },
    success: { box: "border-emerald-300", icon: "bg-emerald-600 text-white", symbol: "✓" },
    warning: { box: "border-red-300", icon: "bg-red-600 text-white", symbol: "!" },
  }[message.tone];

  return (
    <div className="fixed left-1/2 top-3 z-[2000] w-[calc(100%-1rem)] max-w-xl -translate-x-1/2 px-2 sm:top-6 sm:w-full sm:px-4">
      <div role="status" aria-live="polite" className={`max-h-[85vh] overflow-y-auto rounded-2xl border bg-white p-3 text-slate-900 shadow-2xl sm:p-5 ${styles.box}`}>
        <div className="flex items-center gap-3 sm:gap-4">
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl font-black sm:h-16 sm:w-16 sm:text-3xl ${styles.icon}`}>{styles.symbol}</div>
          <div className="min-w-0 flex-1">
            <div className="text-base font-black leading-6 sm:text-lg sm:leading-7">{message.title}</div>
            <div className="mt-1 break-words text-sm font-medium leading-5 text-slate-600 sm:text-base sm:leading-6">{message.body}</div>
          </div>
          <button type="button" onClick={() => setMessage(null)} className="self-start text-2xl font-bold leading-none text-slate-500" aria-label="পপআপ বন্ধ করুন">×</button>
        </div>
      </div>
    </div>
  );
}
