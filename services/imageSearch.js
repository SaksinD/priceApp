const vision = require('@google-cloud/vision');

class ImageSearchService {
  constructor() {
    try {
      if (process.env.GOOGLE_VISION_KEY_PATH && require('fs').existsSync(process.env.GOOGLE_VISION_KEY_PATH)) {
        this.client = new vision.ImageAnnotatorClient({
          keyFilename: process.env.GOOGLE_VISION_KEY_PATH
        });
      } else {
        this.client = null;
        console.log('Google Vision API not configured - using fallback image search');
      }
    } catch (error) {
      this.client = null;
      console.log('Google Vision API initialization failed - using fallback');
    }
  }

  async analyzeImage(imagePath) {
    try {
      if (!process.env.GOOGLE_VISION_KEY_PATH || !require('fs').existsSync(process.env.GOOGLE_VISION_KEY_PATH)) {
        // Fallback: return generic search terms
        return {
          keywords: ['product', 'item', 'gadget'],
          searchQuery: 'mobile phone'
        };
      }

      const [result] = await this.client.labelDetection(imagePath);
      const labels = result.labelAnnotations;
      
      const keywords = labels
        .filter(label => label.score > 0.7)
        .map(label => label.description)
        .slice(0, 5);

      // Try web detection for better product matching
      const [webResult] = await this.client.webDetection(imagePath);
      const webEntities = webResult.webDetection?.webEntities || [];
      
      const webKeywords = webEntities
        .filter(entity => entity.score > 0.5)
        .map(entity => entity.description)
        .slice(0, 3);

      return {
        keywords: [...new Set([...keywords, ...webKeywords])],
        searchQuery: this.generateSearchQuery(keywords, webKeywords)
      };
    } catch (error) {
      console.error('Image analysis error:', error);
      // Fallback for any error
      return {
        keywords: ['product', 'item'],
        searchQuery: 'mobile phone'
      };
    }
  }

  generateSearchQuery(labels, webEntities) {
    const allKeywords = [...labels, ...webEntities];
    const productKeywords = allKeywords.filter(keyword => 
      !['person', 'human', 'hand', 'finger', 'background'].includes(keyword.toLowerCase())
    );
    
    return productKeywords.slice(0, 3).join(' ');
  }
}

module.exports = ImageSearchService;