
export default async function handler(req, res) {
  if (req.method !== "POST")
    return res.status(405).send("Method Not Allowed");

  const { text } = req.body;

  try {
    const response = await fetch("https://api.fpt.ai/hmi/tts/v5", {
      method: "POST",
      headers: {
        "api-key": process.env.FPT_API_KEY,
        "voice": "banmai",
        "speed": "0"
      },
      body: text
    });

    const data = await response.json();

    // Trả lại link mp3 để phát trong trình duyệt
    res.status(200).json({ url: data.async });
  } catch (error) {
    console.error("❌ Lỗi FPT TTS:", error);
    res.status(500).json({ error: "TTS Error" });
  }
}
