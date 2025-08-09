const express = require('express');
const PriceAggregator = require('../services/priceAggregator');

const router = express.Router();
const aggregator = new PriceAggregator();

// Test search endpoint
router.get('/search/:query', async (req, res) => {
  try {
    const { query } = req.params;
    console.log(`Testing search for: ${query}`);
    
    const results = await aggregator.searchAllPlatforms(query, { limit: 10, useCache: false });
    
    res.json({
      query,
      results,
      count: results.length,
      scrapers: Object.keys(aggregator.scrapers),
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Test search error:', error);
    res.status(500).json({ 
      error: error.message,
      stack: error.stack 
    });
  }
});

module.exports = router;