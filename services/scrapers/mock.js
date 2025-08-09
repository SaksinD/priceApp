class MockScraper {
  constructor() {
    this.marketplace = 'Mock Store';
  }

  async search(query, limit = 20) {
    // Return mock data for testing
    const mockProducts = [
      {
        name: `${query} - Premium Quality`,
        price: Math.floor(Math.random() * 50000) + 5000,
        originalPrice: Math.floor(Math.random() * 60000) + 10000,
        discount: Math.floor(Math.random() * 50) + 10,
        imageUrl: 'https://via.placeholder.com/300x300?text=Product',
        productUrl: 'https://example.com/product1',
        marketplace: 'Mock Store',
        rating: (Math.random() * 2 + 3).toFixed(1),
        currency: 'LKR',
        shipping: { location: 'Colombo' }
      },
      {
        name: `${query} - Budget Option`,
        price: Math.floor(Math.random() * 30000) + 2000,
        imageUrl: 'https://via.placeholder.com/300x300?text=Budget',
        productUrl: 'https://example.com/product2',
        marketplace: 'Mock Store',
        rating: (Math.random() * 2 + 3).toFixed(1),
        currency: 'LKR',
        shipping: { location: 'Kandy' }
      }
    ];

    return mockProducts.slice(0, limit);
  }
}

module.exports = MockScraper;