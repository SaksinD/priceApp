class SampleScraper {
  constructor() {
    this.marketplace = 'Sample Store';
  }

  async search(query, limit = 20) {
    // Return sample shoe data for testing
    if (query.toLowerCase().includes('shoe') || query.toLowerCase().includes('white')) {
      return [
        {
          name: 'White Canvas Sneakers - Men',
          price: 4500,
          originalPrice: 5500,
          discount: 18,
          imageUrl: 'https://via.placeholder.com/300x300/ffffff/000000?text=White+Shoe',
          productUrl: 'https://example.com/white-sneakers-men',
          marketplace: 'Sample Store',
          rating: 4.2,
          currency: 'LKR',
          availability: true
        },
        {
          name: 'White Running Shoes - Women',
          price: 6200,
          originalPrice: 7500,
          discount: 17,
          imageUrl: 'https://via.placeholder.com/300x300/ffffff/000000?text=Running+Shoe',
          productUrl: 'https://example.com/white-running-women',
          marketplace: 'Sample Store',
          rating: 4.5,
          currency: 'LKR',
          availability: true
        },
        {
          name: 'White Leather Formal Shoes',
          price: 8900,
          imageUrl: 'https://via.placeholder.com/300x300/ffffff/000000?text=Formal+Shoe',
          productUrl: 'https://example.com/white-formal-leather',
          marketplace: 'Sample Store',
          rating: 4.0,
          currency: 'LKR',
          availability: true
        }
      ];
    }
    return [];
  }
}

module.exports = SampleScraper;