const DarazScraper = require('./scrapers/daraz');
const IkmanScraper = require('./scrapers/ikman');
const QuickeeScraper = require('./scrapers/quickee');
const TudoScraper = require('./scrapers/tudo');
const GlomarkScraper = require('./scrapers/glomark');
const KaprukaScraper = require('./scrapers/kapruka');
const TemuScraper = require('./scrapers/temu');
const AliExpressScraper = require('./scrapers/aliexpress');
const SampleScraper = require('./scrapers/sample');
const Product = require('../models/Product');
const axios = require('axios');
const cheerio = require('cheerio');

class PriceAggregator {
  constructor() {
    this.scrapers = {
      sample: new SampleScraper(),
      daraz: new DarazScraper(),
      ikman: new IkmanScraper(),
      quickee: new QuickeeScraper(),
      tudo: new TudoScraper(),
      glomark: new GlomarkScraper(),
      kapruka: new KaprukaScraper(),
      temu: new TemuScraper(),
      aliexpress: new AliExpressScraper()
    };
  }

  async searchAllPlatforms(query, options = {}) {
    const { limit = 50, useCache = false, maxAge = 3600000 } = options; // Disable cache for real-time data
    
    console.log(`Searching for "${query}" across ${Object.keys(this.scrapers).length} platforms...`);
    
    // Check cache first (only if explicitly requested)
    if (useCache) {
      const cachedResults = await this.getCachedResults(query, maxAge);
      if (cachedResults.length > 0) {
        console.log(`Found ${cachedResults.length} cached results`);
        return this.sortByPrice(cachedResults);
      }
    }

    const promises = Object.entries(this.scrapers).map(async ([platform, scraper]) => {
      try {
        console.log(`Scraping ${platform}...`);
        const results = await scraper.search(query, Math.ceil(limit / Object.keys(this.scrapers).length));
        console.log(`${platform} returned ${results.length} products`);
        return results.map(product => ({
          ...product,
          searchKeywords: this.generateKeywords(query, product.name)
        }));
      } catch (error) {
        console.error(`Error scraping ${platform}:`, error.message);
        return [];
      }
    });

    const results = await Promise.all(promises);
    const allProducts = results.flat();
    
    console.log(`Total products found: ${allProducts.length}`);

    // Cache results for future use
    if (allProducts.length > 0) {
      try {
        await this.cacheResults(allProducts);
      } catch (error) {
        console.error('Cache save error:', error.message);
      }
    }

    return this.sortByPrice(allProducts);
  }

  async getCachedResults(query, maxAge) {
    const cutoff = new Date(Date.now() - maxAge);
    return await Product.find({
      $text: { $search: query },
      lastUpdated: { $gte: cutoff }
    }).limit(50);
  }

  async cacheResults(products) {
    const operations = products.map(product => ({
      updateOne: {
        filter: { productUrl: product.productUrl },
        update: { $set: { ...product, lastUpdated: new Date() } },
        upsert: true
      }
    }));

    if (operations.length > 0) {
      await Product.bulkWrite(operations);
    }
  }

  generateKeywords(query, productName) {
    const words = [...query.toLowerCase().split(' '), ...productName.toLowerCase().split(' ')];
    return [...new Set(words.filter(word => word.length > 2))];
  }

  sortByPrice(products) {
    return products.sort((a, b) => a.price - b.price);
  }

  async getProductByUrl(url) {
    // Extract product info from URL and search for alternatives
    const domain = new URL(url).hostname;
    let productInfo = null;

    if (domain.includes('daraz.lk')) {
      productInfo = await this.extractDarazProduct(url);
    }
    
    if (productInfo) {
      return await this.searchAllPlatforms(productInfo.name);
    }
    
    return [];
  }

  async extractDarazProduct(url) {
    try {
      const response = await axios.get(url);
      const $ = cheerio.load(response.data);
      
      return {
        name: $('.pdp-mod-product-badge-title').text().trim(),
        price: this.parsePrice($('.pdp-price').text()),
        imageUrl: $('.item-gallery img').first().attr('src')
      };
    } catch (error) {
      console.error('Error extracting product from URL:', error);
      return null;
    }
  }

  parsePrice(priceText) {
    const match = priceText.match(/Rs\.?\s*([\d,]+)/);
    return match ? parseInt(match[1].replace(/,/g, '')) : 0;
  }
}

module.exports = PriceAggregator;