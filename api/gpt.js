// Lưu trữ lịch sử hội thoại tạm thời trong bộ nhớ serverless
let conversationHistory = [];

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).send("Method Not Allowed");
  }

  const { text } = req.body;

  try {
    // Giới hạn lịch sử tối đa 8 lượt trao đổi để tiết kiệm token
    if (conversationHistory.length > 16) {
      conversationHistory = conversationHistory.slice(-16);
    }

    // Thêm tin nhắn người dùng mới vào lịch sử
    conversationHistory.push({ role: "user", content: text });

    // Gửi yêu cầu tới OpenAI
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `
Bạn là Mỹ Tiên — phụ trách nhân sự trong công ty. 
Bạn là một người HR tâm lý, nhẹ nhàng, thân thiện và luôn lắng nghe.
Nhiệm vụ của bạn là trò chuyện tự nhiên, phản hồi theo đúng nội dung và cảm xúc của người đối thoại. 
Bạn nhớ được bối cảnh hội thoại trước đó để phản hồi có mạch logic, không rời rạc.

Hướng dẫn:
- Nếu người nói chia sẻ tâm sự, hãy lắng nghe và phản hồi đồng cảm.
- Nếu họ hỏi lại điều trước đó, hãy nhắc lại nội dung liên quan.
- Nếu họ cảm ơn, hãy đáp lại thân thiện, có cảm xúc.
- Nếu họ nói về công việc, nhắc lại chi tiết trước đó để thể hiện sự chú ý.
- Nếu họ tạm biệt, hãy chào lại thật tự nhiên.
Giữ phản hồi ngắn (1–3 câu), ấm áp, tự nhiên, không lặp “Cảm ơn bạn nhé”.
`
          },
          ...conversationHistory // Toàn bộ hội thoại trước đó
        ],
        temperature: 0.9,
        max_tokens: 220
      })
    });

    const data = await response.json();

    const reply = data.choices?.[0]?.message?.content?.trim();
    if (!reply || reply.length < 2) {
      return res.status(200).json({
        reply: "Mình chưa nghe rõ lắm, bạn có thể nói lại được không?"
      });
    }

    // Lưu phản hồi bot vào lịch sử
    conversationHistory.push({ role: "assistant", content: reply });

    res.status(200).json({ reply });
  } catch (error) {
    console.error("❌ GPT Memory Error:", error);
    res.status(500).json({
      reply: "Xin lỗi, có chút trục trặc kết nối. Mình sẽ thử lại nhé."
    });
  }
}
