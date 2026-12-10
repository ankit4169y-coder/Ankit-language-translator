export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { text, targetLang } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `Translate the following message naturally into ${targetLang} (understand Hinglish, slang, and conversational tone accurately). Return ONLY the translated text without quotes or explanations:\n\n"${text}"`
            }]
          }]
        })
      }
    );

    const data = await response.json();
    const translatedText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || text;
    res.status(200).json({ translatedText });
  } catch (error) {
    res.status(500).json({ error: 'Translation failed', translatedText: text });
  }
}
