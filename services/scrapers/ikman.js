const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');

class IkmanScraper {
  constructor() {
    this.baseUrl = 'https://ikman.lk';
    this.searchUrl = 'https://ikman.lk/en/ads?query=';
  }

  async search(query, limit = 20) {
    try {
      const response = await axios.get(`${this.searchUrl}${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9'
        },
        timeout: 15000,
        httpsAgent: new https.Agent({ rejectUnauthorized: false }),
        maxRedirects: 5
      });

      const $ = cheerio.load(response.data);
      const products = [];
      
      // Try multiple selectors for ikman products
      const productSelectors = [
        '[data-testid="ad-item"]',
        '.item--1GFyf',
        '.gtm-ad-item',
        '[class*="item"]',
        '.ad-item'
      ];
      
      let foundProducts = false;
      for (const selector of productSelectors) {
        const elements = $(selector);
        if (elements.length > 0) {
          elements.slice(0, limit).each((i, element) => {
            const $el = $(element);
            const name = this.extractText($el, ['.title--3s1R8', '[class*="title"]', '.title', 'h3', 'h2']);
            const priceText = this.extractText($el, ['.price--3SnqI', '[class*="price"]', '.price']);
            const imageUrl = this.extractImage($el);
            const productLink = $el.find('a').first().attr('href');
            const productUrl = productLink ? (productLink.startsWith('http') ? productLink : this.baseUrl + productLink) : '';
            const location = this.extractText($el, ['.location--2gBBc', '[class*="location"]', '.location']);

            if (name && priceText && productUrl) {
              const price = this.parsePrice(priceText);
              
              products.push({
                name: name.substring(0, 100),
                price,
                imageUrl,
                productUrl,
                marketplace: 'ikman.lk',
                shipping: { location: location || 'Sri Lanka' },
                currency: 'LKR',
                availability: true
              });
              foundProducts = true;
            }
          });
          if (foundProducts) break;
        }
      }

      console.log(`ikman found ${products.length} products for "${query}"`);
      return products;
    } catch (error) {
      console.error('ikman scraping error:', error.message);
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
    const cleanText = priceText.replace(/[^\d,\.]/g, '');
    const match = cleanText.match(/([\d,]+(?:\.\d{2})?)/);
    return match ? parseFloat(match[1].replace(/,/g, '')) : 0;
  }
}

module.exports = IkmanScraper;