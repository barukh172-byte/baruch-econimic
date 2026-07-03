import express from 'express';
import axios from 'axios';
import { log, ServiceName } from '../utils/logger';
import { generateGeminiPodcast } from '../utils/podcastGenerator';

const router = express.Router();
const RETRIEVER_URL = process.env.RETRIEVER_URL || 'http://localhost:8081';

// POST /api/podcast
router.post('/', async (req, res) => {
  try {
    log(ServiceName.BACKEND, 'PODCAST', 'Initializing podcast generation trigger...');
    
    // 1. Fetch latest news from Retriever
    log(ServiceName.BACKEND, 'PODCAST', 'Fetching latest news from retriever for script generation...');
    const { data: newsData } = await axios.get(`${RETRIEVER_URL}/api/news`);
    
    if (!newsData || !newsData.data || newsData.data.length === 0) {
      throw new Error('No news available to generate podcast.');
    }

    // 2. Generate Podcast using Gemini
    const { audioUrl, script } = await generateGeminiPodcast(newsData.data);

    res.json({ 
      success: true, 
      audioUrl,
      script 
    });
  } catch (error: any) {
    log(ServiceName.BACKEND, 'ERROR', `Podcast generation failed: ${error.message}`);
    res.status(500).json({ success: false, error: 'Failed to generate podcast' });
  }
});

export default router;
