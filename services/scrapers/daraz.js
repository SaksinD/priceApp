const axios = require('axios');
const cheerio = require('cheerio');
const https = require('https');

class DarazScraper {
  constructor() {
    this.baseUrl = 'https://www.daraz.lk';
    this.searchUrl = 'https://www.daraz.lk/catalog/?q=';
  }

  async search(query, limit = 20) {
    try {
      const response = await axios.get(`${this.searchUrl}${encodeURIComponent(query)}`, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Cache-Control': 'no-cache',
          'Pragma': 'no-cache'
        },
        timeout: 15000,
        httpsAgent: new https.Agent({ rejectUnauthorized: false }),
        maxRedirects: 5
      });

      const $ = cheerio.load(response.data);
      const products = [];
      
      // Try multiple selectors for Daraz products
      const productSelectors = [
        '[data-qa-locator="product-item"]',
        '.Bm3ON',
        '.cRjKsc',
        '.gridItem',
        '[class*="gridItem"]',
        '.product-item'
      ];
      
      let foundProducts = false;
      for (const selector of productSelectors) {
        const elements = $(selector);
        if (elements.length > 0) {
          elements.slice(0, limit).each((i, element) => {
            const $el = $(element);
            const name = this.extractText($el, ['.RfADt', '[class*="title"]', '.title', 'h3', 'h2', 'a']);
            const priceText = this.extractText($el, ['.aBrP0', '[class*="price"]', '.price']);
            const originalPriceText = this.extractText($el, ['.OWgSO', '[class*="origPrice"]', '.origPrice']);
            const imageUrl = this.extractImage($el);
            const productLink = $el.find('a').first().attr('href');
            const productUrl = productLink ? (productLink.startsWith('http') ? productLink : this.baseUrl + productLink) : '';
            
            if (name && priceText && productUrl) {
              const price = this.parsePrice(priceText);
              const originalPrice = originalPriceText ? this.parsePrice(originalPriceText) : null;
              const discount = originalPrice && price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

              products.push({
                name: name.substring(0, 100), // Limit name length
                price,
                originalPrice,
                discount,
                imageUrl,
                productUrl,
                marketplace: 'Daraz',
                currency: 'LKR',
                availability: true
              });
              foundProducts = true;
            }
          });
          if (foundProducts) break;
        }
      }

      console.log(`Daraz found ${products.length} products for "${query}"`);
      return products;
    } catch (error) {
      console.error('Daraz scraping error:', error.message);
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
    // Remove all non-digit characters except commas and dots
    const cleanText = priceText.replace(/[^\d,\.]/g, '');
    const match = cleanText.match(/([\d,]+(?:\.\d{2})?)/);
    return match ? parseFloat(match[1].replace(/,/g, '')) : 0;
  }
}

module.exports = DarazScraper;