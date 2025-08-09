const axios = require('axios');
const cheerio = require('cheerio');

class AliExpressScraper {
  constructor() {
    this.baseUrl = 'https://www.aliexpress.com';
    this.searchUrl = 'https://www.aliexpress.com/wholesale?SearchText=';
  }

  async search(query, limit = 20) {
    try {
      const response = await axios.get(`${this.searchUrl}${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });

      const $ = cheerio.load(response.data);
      const products = [];

      $('.list-item').slice(0, limit).each((i, element) => {
        const $el = $(element);
        const name = $el.find('.item-title').text().trim();
        const priceText = $el.find('.price-current').text().trim();
        const imageUrl = $el.find('img').attr('src');
        const productUrl = $el.find('a').attr('href');
        const rating = parseFloat($el.find('.star-view').attr('data-score')) || 0;

        if (name && priceText) {
          const price = this.parsePrice(priceText);
          const lkrPrice = Math.round(price * 370); // Approximate USD to LKR

          products.push({
            name,
            price: lkrPrice,
            originalPrice: null,
            imageUrl: imageUrl?.startsWith('//') ? 'https:' + imageUrl : imageUrl,
            productUrl: productUrl?.startsWith('//') ? 'https:' + productUrl : productUrl,
            marketplace: 'AliExpress',
            rating,
            currency: 'LKR',
            shipping: { location: 'International' }
          });
        }
      });

      return products;
    } catch (error) {
      console.error('AliExpress scraping error:', error.message);
      return [];
    }
  }

  parsePrice(priceText) {
    const match = priceText.match(/\$?([\d.]+)/);
    return match ? parseFloat(match[1]) : 0;
  }
}

module.exports = AliExpressScraper;