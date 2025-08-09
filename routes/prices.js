const express = require('express');
const Product = require('../models/Product');

const router = express.Router();

// Get trending products
router.get('/trending', async (req, res) => {
  try {
    const products = await Product.aggregate([
      { $match: { availability: true } },
      { $group: {
        _id: '$name',
        minPrice: { $min: '$price' },
        maxPrice: { $max: '$price' },
        avgPrice: { $avg: '$price' },
        count: { $sum: 1 },
        products: { $push: '$$ROOT' }
      }},
      { $match: { count: { $gte: 2 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    res.json(products);
  } catch (error) {
    console.error('Trending products error:', error);
    res.status(500).json({ error: 'Failed to fetch trending products' });
  }
});

// Get price history for a product
router.get('/history/:productId', async (req, res) => {
  try {
    const { productId } = req.params;
    const product = await Product.findById(productId);
    
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Get similar products for price comparison
    const similarProducts = await Product.find({
      $text: { $search: product.name },
      _id: { $ne: productId }
    }).limit(10);

    res.json({
      product,
      similarProducts,
      priceRange: {
        min: Math.min(...similarProducts.map(p => p.price)),
        max: Math.max(...similarProducts.map(p => p.price)),
        avg: similarProducts.reduce((sum, p) => sum + p.price, 0) / similarProducts.length
      }
    });
  } catch (error) {
    console.error('Price history error:', error);
    res.status(500).json({ error: 'Failed to fetch price history' });
  }
});

// Get products by marketplace
router.get('/marketplace/:marketplace', async (req, res) => {
  try {
    const { marketplace } = req.params;
    const { page = 1, limit = 20 } = req.query;
    
    const products = await Product.find({ marketplace })
      .sort({ price: 1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Product.countDocuments({ marketplace });

    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Marketplace products error:', error);
    res.status(500).json({ error: 'Failed to fetch marketplace products' });
  }
});

module.exports = router;