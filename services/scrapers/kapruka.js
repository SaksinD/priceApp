const axios = require('axios');
const cheerio = require('cheerio');

class KaprukaScraper {
  constructor() {
    this.baseUrl = 'https://www.kapruka.com';
    this.searchUrl = 'https://www.kapruka.com/shops/search.jsp?search=';
  }

  async search(query, limit = 20) {
    try {
      const response = await axios.get(`${this.searchUrl}${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        },
        timeout: 10000
      });

      const $ = cheerio.load(response.data);
      const products = [];
      
      const productSelectors = [
        '.product',
        '.item',
        '[class*="product"]',
        '.search-item'
      ];
      
      for (const selector of productSelectors) {
        const elements = $(selector);
        if (elements.length > 0) {
          elements.slice(0, limit).each((i, element) => {
            const $el = $(element);
            const name = this.extractText($el, ['.product-title', '.title', 'h3', 'h2', 'a']);
            const priceText = this.extractText($el, ['.price', '.product-price', '[class*="price"]']);
            const imageUrl = this.extractImage($el);
            const productLink = $el.find('a').first().attr('href');
            const productUrl = productLink ? (productLink.startsWith('http') ? productLink : this.baseUrl + productLink) : '';

            if (name && priceText && productUrl) {
              const price = this.parsePrice(priceText);
              if (price > 0) {
                products.push({
                  name: name.substring(0, 100),
                  price,
                  imageUrl,
                  productUrl,
                  marketplace: 'Kapruka',
                  currency: 'LKR',
                  availability: true
                });
              }
            }
          });
          if (products.length > 0) break;
        }
      }

      console.log(`Kapruka found ${products.length} products for "${query}"`);
      return products;
    } catch (error) {
      console.error('Kapruka scraping error:', error.message);
      return [];
    }
  }
  
  extractText($el, selectors) {
    for (const selector of selectors) {
      const text = $el.find(selector).first().text().trim();
      if (text) return text;
    }
    return '';
  }
  
  extractImage($el) {
    const img = $el.find('img').first();
    return img.attr('src') || img.attr('data-src') || img.attr('data-lazy-src') || '';
  }

  parsePrice(priceText) {
    const cleanText = priceText.replace(/[^\\d,\\.]/g, '');
    const match = cleanText.match(/([\\d,]+(?:\\.\\d{2})?)/);
    return match ? parseFloat(match[1].replace(/,/g, '')) : 0;
  }
}

module.exports = KaprukaScraper;