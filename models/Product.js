const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: [true, "Product name is required"],
    },
    brand: {
      type: String,
      required: [true, "Give the brand name"],
    },
    productDesc: {
      type: String,
      required: [true, "Description is required"],
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [200, "Description cannot exceed 200 characters"],
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category id is missing"],
    },
    sellerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Seller",
      required: [true, "Seller id is missing"],
    },
    couponId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      required: false,
      default: null,
    },
    stock: {
      type: Number,
      required: [true, "Give stock number"],
      min: [0, "Stock cannot be negative"],
    },
    mrp: {
      type: Number,
      required: [true, "MRP rate is required"],
      min: [1, "MRP must be greater than 0"],
    },
    offerPrice: {
      type: Number,
      min: [0, "Offer price cannot be negative"],
      required: [true, "Offer price is required"],
      validate: {
        validator: function (value) {
          return value <= this.mrp;
        },
        message: "Offer price must be less than or equal to MRP",
      },
    },
    offerPercentage: {
      type: Number,
      default: 0,
    },
    ordered: { type: Number, default: 0 },
    productImage: [
      {
        url: {
          type: String,
          required: true,
        },
        publicId: {
          type: String,
          required: true,
        },
      },
    ],
  },
  {
    timestamps: true,
  },
);

productSchema.index({
  productName: "text",
  brand: "text",
  productDesc: "text",
});

// newest/oldest listing (default path)
productSchema.index({ createdAt: -1 });

// category + date sort
productSchema.index({ categoryId: 1, createdAt: -1 });
productSchema.index({ offerPrice: -1, createdAt: -1 });

// category + price range/sort (+ date tiebreak)
productSchema.index({ categoryId: 1, offerPrice: 1, createdAt: -1 });
productSchema.index({ categoryId: 1, offerPrice: -1, createdAt: -1 });

// price range/sort without a category
productSchema.index({ offerPrice: 1, createdAt: -1 });

// seller store page (filtering by sellerId)
productSchema.index({ sellerId: 1, createdAt: -1 });

// featured path (see below)
productSchema.index({ categoryId: 1, ordered: -1, createdAt: -1 });

productSchema.pre("save", function () {
  if (this.mrp > 0) {
    this.offerPercentage = Math.round(
      ((this.mrp - this.offerPrice) / this.mrp) * 100,
    );
  }
});

module.exports = mongoose.model("Product", productSchema);
