import Coupon from "../model/coupon.model.js";

const DEFAULT_COUPONS = [
  {
    code: "WELCOME10",
    discountType: "percentage",
    value: 10,
    minOrderAmount: 0,
    active: true,
  },
  {
    code: "READER15",
    discountType: "percentage",
    value: 15,
    minOrderAmount: 25,
    active: true,
  },
  {
    code: "BOOK5",
    discountType: "fixed",
    value: 5,
    minOrderAmount: 20,
    active: true,
  },
];

const seedCoupons = async () => {
  try {
    for (const coupon of DEFAULT_COUPONS) {
      await Coupon.updateOne(
        { code: coupon.code },
        { $setOnInsert: coupon },
        { upsert: true }
      );
    }
    console.log("Default coupons ensured");
  } catch (error) {
    console.error("Error seeding coupons:", error);
  }
};

export default seedCoupons;
