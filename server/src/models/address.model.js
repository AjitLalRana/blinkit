import mongoose from "mongoose";

const addressSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    label: {
        type: String,
        enum: ["Home", "Work", "Studio", "Other"],
        default: "Home"
    },
    fullName: {
        type: String,
        default: ""
    },
    address_line: {
        type: String,
        required: [true, "Address line is required"]
    },
    city: {
        type: String,
        required: [true, "City is required"]
    },
    state: {
        type: String,
        required: [true, "State is required"]
    },
    pincode: {
        type: String,
        required: [true, "Postal code is required"]
    },
    country: {
        type: String,
        default: "India"
    },
    mobile: {
        type: String,
        required: [true, "Mobile number is required"]
    },
    isDefault: {
        type: Boolean,
        default: false
    },
    status: {
        type: Boolean,
        default: true
    }
},{
    timestamps: true
})

const AddressModel = mongoose.model("Address", addressSchema);

export default AddressModel;