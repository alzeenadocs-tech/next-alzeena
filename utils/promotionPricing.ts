import { PromotionProduct, QuantityPriceRule } from "../types/promotion";

export const getPromotionUnitPrice = (
  product: PromotionProduct,
  totalQuantity: number,
  rules: QuantityPriceRule[] = []
) => {
  const catalogPrice =
    Number(product.discount_price) > 0
      ? Number(product.discount_price)
      : Number(product.sell_price);

  const matchedRule = [...rules]
    .filter(
      (rule) =>
        Number(rule.min_quantity) > 0 &&
        Number(rule.unit_price) > 0 &&
        totalQuantity >= Number(rule.min_quantity)
    )
    .sort((a, b) => Number(b.min_quantity) - Number(a.min_quantity))[0];

  return matchedRule ? Number(matchedRule.unit_price) : catalogPrice;
};
