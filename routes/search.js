const express = require('express');
const multer = require('multer');
const path = require('path');
const PriceAggregator = require('../services/priceAggregator');
const ImageSearchService = require('../services/imageSearch');

const router = express.Router();
const aggregator = new PriceAggregator();
const imageSearch = new ImageSearchService();

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: 'uploads/',
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Text search
router.post('/text', async (req, res) => {
  try {
    const { query, limit = 50 } = req.body;
    
    if (!query || query.trim().length < 2) {
      return res.status(400).json({ error: 'Query must be at least 2 characters' });
    }

    const results = await aggregator.searchAllPlatforms(query.trim(), { limit });
    
    res.json({
      query,
      results,
      count: results.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Text search error:', error);
    res.status(500).json({ error: 'Search failed' });
  }
});

// Image search
router.post('/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided' });
    }

    const imagePath = req.file.path;
    const analysis = await imageSearch.analyzeImage(imagePath);
    
    if (!analysis.searchQuery) {
      return res.status(400).json({ error: 'Could not identify product in image' });
    }

    const results = await aggregator.searchAllPlatforms(analysis.searchQuery);
    
    res.json({
      query: analysis.searchQuery,
      keywords: analysis.keywords,
      results,
      count: results.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Image search error:', error);
    res.status(500).json({ error: 'Image search failed' });
  }
});

// URL search
router.post('/url', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url || !isValidUrl(url)) {
      return res.status(400).json({ error: 'Valid URL required' });
    }

    const results = await aggregator.getProductByUrl(url);
    
    res.json({
      originalUrl: url,
      results,
      count: results.length,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('URL search error:', error);
    res.status(500).json({ error: 'URL search failed' });
  }
});

function isValidUrl(string) {
  try {
    new URL(string);
    return true;
  } catch (_) {
    return false;
  }
}

module.exports = router;