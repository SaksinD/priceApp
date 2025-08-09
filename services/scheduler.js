const cron = require('node-cron');
const Product = require('../models/Product');
const PriceAggregator = require('./priceAggregator');

class PriceUpdateScheduler {
  constructor() {
    this.aggregator = new PriceAggregator();
  }

  start() {
    // Update prices every 6 hours
    cron.schedule('0 */6 * * *', async () => {
      console.log('Starting scheduled price update...');
      await this.updatePopularProducts();
    });

    // Clean old cache every day at midnight
    cron.schedule('0 0 * * *', async () => {
      console.log('Cleaning old cached products...');
      await this.cleanOldCache();
    });
  }

  async updatePopularProducts() {
    try {
      // Get most searched products
      const popularProducts = await Product.aggregate([
        { $group: { _id: '$name', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 50 }
      ]);

      for (const product of popularProducts) {
        await this.aggregator.searchAllPlatforms(product._id, { useCache: false });
        await new Promise(resolve => setTimeout(resolve, 2000)); // Rate limiting
      }

      console.log(`Updated ${popularProducts.length} popular products`);
    } catch (error) {
      console.error('Price update error:', error);
    }
  }

  async cleanOldCache() {
    try {
      const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000); // 7 days
      const result = await Product.deleteMany({ lastUpdated: { $lt: cutoff } });
      console.log(`Cleaned ${result.deletedCount} old products`);
    } catch (error) {
      console.error('Cache cleanup error:', error);
    }
  }
}

module.exports = PriceUpdateScheduler;