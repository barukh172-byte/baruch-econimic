import express from 'express';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const router = express.Router();
// Note: GoogleGenAI initialized inside the handler to guarantee env is loaded

const SummaryRequestSchema = z.object({
  articles: z.array(z.object({
    id: z.string().optional(),
    title: z.string(),
    link: z.string().optional(),
    source: z.string().optional()
  })).min(1)
});

// POST /api/summary
router.post('/', async (req, res) => {
  try {
    const parseResult = SummaryRequestSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ success: false, error: 'Invalid request body', details: parseResult.error.issues });
      return;
    }

    const { articles } = parseResult.data;
    const articlesText = articles.map(a => `[${a.source || 'Unknown'}] ${a.title}`).join('\n');

    const prompt = `
אתה אנליסט מניות בכיר המתמחה בשווקים הגלובליים (וול סטריט). 
לפניך רשימת כותרות חדשותיות מארה"ב מהשעות האחרונות המייצגות מגזר ספציפי או את השוק כולו. 

אנא כתוב "סיכום מנהלים" תמציתי ומקצועי (בעברית) של המגמות העיקריות המשתקפות מהכותרות הללו. 
אם כל הכותרות עוסקות בנושא ספציפי (למשל קריפטו, טכנולוגיה או מדדי שוק), התמקד בסיכום המגזרי הזה.
אל תמציא מידע. חבר את הנקודות למקשה אחת קריאה ורהוטה.

כותרות להיום (US Market Segment):
${articlesText}
    `;

    // Initialize inside handler so env is guaranteed to be loaded
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
    });

    res.json({ success: true, data: response.text });
  } catch (error) {
    console.error('Error generating summary:', error);
    res.status(500).json({ success: false, error: 'Failed to generate summary' });
  }
});

export default router;
