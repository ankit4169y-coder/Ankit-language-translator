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
              text: `You are a bilingual translator and helpful AI voice assistant.
The user said: "${text}"
Target language: ${targetLang}

Do two things and return strictly valid JSON (no markdown, no backticks):
1. "translation": Translate the user's exact words naturally into ${targetLang}.
2. "answer": Give a helpful, friendly, conversational answer to what the user said/asked, strictly in ${targetLang} (2 to 3 short sentences, plain text without symbols like * or #).

Format:
{"translation": "...", "answer": "..."}`
            }]
          }]
        })
      }
    );

    const data = await response.json();
    let rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    rawText = rawText.replace(/```json|```/g, "").trim();

    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { translation: text, answer: rawText || "Sorry, I could not reply." };
    }

    res.status(200).json({
      translation: parsed.translation || text,
      answer: parsed.answer || ""
    });
  } catch (error) {
    res.status(500).json({
      error: 'Failed',
      translation: text,
      answer: "Error connecting to AI."
    });
  }
}
