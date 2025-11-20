import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile", 
        messages: [
          { role: "system", content: "You are a helpful AI assistant." },
          { role: "user", content: message },
        ],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("GROQ ERROR:", data);
      return NextResponse.json({ reply: "AI Error (GROQ)." });
    }

    const aiReply = data.choices?.[0]?.message?.content || "No reply";

    return NextResponse.json({ reply: aiReply });
  } catch (error) {
    console.error("Server Error:", error);
    return NextResponse.json({ reply: "Server error" });
  }
}
