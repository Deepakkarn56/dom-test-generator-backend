const express = require("express");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.get("/", (req, res) => {
  res.json({ status: "Backend is running!" });
});

app.post("/generate", async (req, res) => {
  const { domContent, testFocus, additionalContext, screenshotBase64 } = req.body;

  if (!domContent) {
    return res.status(400).json({ error: "DOM content is required" });
  }

  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `You are an expert QA automation engineer. Generate Playwright test code based on the following information.

DOM Structure:
${domContent}

Test Focus: ${testFocus || "General UI testing"}

Additional Context: ${additionalContext || "None"}

Instructions:
- Generate complete, ready-to-run Playwright tests in JavaScript
- Use best practice locators: getByRole, getByLabel, getByPlaceholder, getByText
- Include proper assertions
- Add comments explaining each test
- Use describe and test blocks
- Handle async/await properly

Return ONLY the Playwright test code, no explanation.`;

    let result;

    if (screenshotBase64) {
      const imagePart = {
        inlineData: {
          data: screenshotBase64,
          mimeType: "image/png",
        },
      };
      result = await model.generateContent([prompt, imagePart]);
    } else {
      result = await model.generateContent(prompt);
    }

    const text = result.response.text();
    res.json({ tests: text });

  } catch (error) {
    console.error("Gemini API error:", error);
    res.status(500).json({ error: "Failed to generate tests. Please try again." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
