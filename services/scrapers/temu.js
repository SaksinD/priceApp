const axios = require('axios');
const cheerio = require('cheerio');

class TemuScraper {
  constructor() {
    this.baseUrl = 'https://www.temu.com';
    this.searchUrl = 'https://www.temu.com/search_result.html?search_key=';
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

      $('[data-testid="product-item"]').slice(0, limit).each((i, element) => {
        const $el = $(element);
        const name = $el.find('[data-testid="product-title"]').text().trim();
        const priceText = $el.find('[data-testid="price"]').text().trim();
        const imageUrl = $el.find('img').attr('src');
        const productUrl = this.baseUrl + $el.find('a').attr('href');

        if (name && priceText) {
          const price = this.parsePrice(priceText);
          const lkrPrice = Math.round(price * 370); // USD to LKR

          products.push({
            name,
            price: lkrPrice,
            imageUrl,
            productUrl,
            marketplace: 'Temu',
            currency: 'LKR',
            shipping: { location: 'International' }
          });
        }
      });

      return products;
    } catch (error) {
      console.error('Temu scraping error:', error.message);
      return [];
    }
  }

  parsePrice(priceText) {
    const match = priceText.match(/\$?([\d.]+)/);
    return match ? parseFloat(match[1]) : 0;
  }
}

module.exports = TemuScraper;