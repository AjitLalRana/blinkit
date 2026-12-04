import mongoose from "mongoose";

const orderSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: [true, "User ID is required"],
        index: true
    },
    orderId: {
        type: String,
        required: [true, "Order ID is required"],
        unique: true
    },
    productId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Product",
    },
    product_details: {
        name: String,
        image: Array,
    },
    items: [
        {
            productId: {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Product",
                required: true
            },
            name: { type: String, required: true },
            image: { type: [String], default: [] },
            unitPrice: { type: Number, required: true },
            discount: { type: Number, default: 0 },
            quantity: { type: Number, required: true, min: 1 },
            lineTotal: { type: Number, required: true }
        }
    ],
    paymentId: {
        type: String,
        default: ""
    },
    paymentMethod: {
        type: String,
        enum: ["card", "upi", "cod"],
        default: "card"
    },
    paymentDetailsMasked: {
        type: String,
        default: ""
    },
    paymentSignature: {
        type: String,
        default: ""
    },
    idempotencyKey: {
        type: String,
        sparse: true,
        unique: true
    },
    payment_status: {
        type: String,
        enum: ["pending", "cod_pending", "paid", "failed", "refunded"],
        default: "pending"
    },
    orderStatus: {
        type: String,
        enum: ["Processing", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled"],
        default: "Confirmed"
    },
    delivery_address: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Address",
    },
    shippingAddressSnapshot: {
        label: String,
        fullName: String,
        address_line: String,
        city: String,
        state: String,
        pincode: String,
        country: String,
        mobile: String
    },
    subTotalAmt: {
        type: Number,
        default: 0
    },
    discountAmt: {
        type: Number,
        default: 0
    },
    shippingAmt: {
        type: Number,
        default: 0
    },
    taxAmt: {
        type: Number,
        default: 0
    },
    couponCode: {
        type: String,
        default: ""
    },
    totalAmt: {
        type: Number,
        default: 0
    },
    invoice_receipt: {
        type: String,
        default: ""
    }
}, {
    timestamps: true
});

const OrderModel = mongoose.model("Order", orderSchema);

export default OrderModel;