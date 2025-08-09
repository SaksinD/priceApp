const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  price: { type: Number, required: true },
  currency: { type: String, default: 'LKR' },
  originalPrice: Number,
  discount: Number,
  imageUrl: String,
  productUrl: { type: String, required: true },
  marketplace: { type: String, required: true },
  seller: String,
  rating: Number,
  reviewCount: Number,
  shipping: {
    cost: Number,
    time: String,
    location: String
  },
  availability: { type: Boolean, default: true },
  lastUpdated: { type: Date, default: Date.now },
  searchKeywords: [String]
}, {
  timestamps: true
});

productSchema.index({ name: 'text', searchKeywords: 'text' });
productSchema.index({ marketplace: 1, lastUpdated: -1 });

module.exports = mongoose.model('Product', productSchema);