// backend/utils/aiService.js
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// ==========================
// 🧠 Symptom Checker
// ==========================
exports.checkSymptoms = async (symptoms) => {
  try {
    const prompt = `As a medical assistant AI, analyze these symptoms and suggest the most appropriate medical specialization to consult:

Symptoms: ${symptoms}

Provide:
1. Recommended medical specialization
2. Brief explanation (2-3 sentences)
3. Urgency level (low, medium, high, emergency)
4. General advice

Format your response as JSON with keys: specialization, explanation, urgency, advice`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a helpful medical assistant that suggests appropriate medical specializations based on symptoms. Always recommend seeing a healthcare professional for proper diagnosis."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.7,
      max_tokens: 300
    });

    const response = completion.choices[0].message.content;

    try {
      return JSON.parse(response);
    } catch {
      // If AI response is not JSON
      return {
        specialization: "General Physician",
        explanation: response,
        urgency: "medium",
        advice: "Please consult a doctor for proper diagnosis and treatment."
      };
    }
  } catch (error) {
    console.error('AI Symptom Check Error:', error);
    throw new Error('AI service temporarily unavailable');
  }
};

// ==========================
// 🧩 Doctor Suggestions
// ==========================
exports.suggestDoctors = async (filters, doctors) => {
  try {
    const doctorList = doctors.map((d, i) =>
      `${i + 1}. Dr. ${d.userDetails?.name} - ${d.specialization}, ${d.experience} years exp, ₹${d.fees.consultation}, Rating: ${d.rating.average}/5`
    ).join('\n');

    const prompt = `Based on these filters and available doctors, rank the top 3 best matches:

Patient Requirements:
- City: ${filters.city || 'Any'}
- Specialization: ${filters.specialization || 'Any'}
- Max Budget: ${filters.maxFees ? '₹' + filters.maxFees : 'Any'}
- Priority: ${filters.priority || 'Rating and Experience'}

Available Doctors:
${doctorList}

Provide top 3 recommendations with reasoning. Format as JSON array with keys: doctorIndex, reason`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a healthcare recommendation assistant helping patients find the best doctors."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.5,
      max_tokens: 300
    });

    const response = completion.choices[0].message.content;

    try {
      return JSON.parse(response);
    } catch {
      return doctors.slice(0, 3).map((d, i) => ({
        doctorIndex: i,
        reason: "Matches your search criteria"
      }));
    }
  } catch (error) {
    console.error('AI Doctor Suggestion Error:', error);
    return doctors.slice(0, 3).map((d, i) => ({
      doctorIndex: i,
      reason: "Top rated doctor in this category"
    }));
  }
};

// ==========================
// 💬 Chatbot Response
// ==========================
exports.chatbotResponse = async (userMessage, conversationHistory = []) => {
  try {
    const messages = [
      {
        role: "system",
        content: "You are a helpful healthcare assistant for Doctor Finder platform. Help users with: finding doctors, booking appointments, understanding specializations, and general health queries. Keep responses concise and helpful. Always recommend consulting a healthcare professional for medical advice."
      },
      ...conversationHistory,
      { role: "user", content: userMessage }
    ];

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages,
      temperature: 0.7,
      max_tokens: 200
    });

    return completion.choices[0].message.content;
  } catch (error) {
    console.error('AI Chatbot Error:', error);
    return "I'm having trouble processing your request right now. Please try again or contact support.";
  }
};

// ==========================
// 🧭 Sentiment Analysis
// ==========================
exports.analyzeSentiment = async (feedbackText) => {
  try {
    const prompt = `Analyze the sentiment of this medical feedback and provide a sentiment score:

Feedback: "${feedbackText}"

Provide:
1. Sentiment (positive, neutral, or negative)
2. Score between -1 (very negative) and 1 (very positive)
3. Key aspects mentioned (if any)

Format as JSON with keys: sentiment, score, aspects`;

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: "You are a sentiment analysis expert specializing in healthcare feedback."
        },
        { role: "user", content: prompt }
      ],
      temperature: 0.3,
      max_tokens: 150
    });

    const response = completion.choices[0].message.content;

    try {
      const parsed = JSON.parse(response);
      return {
        sentiment: parsed.sentiment || 'neutral',
        score: parsed.score || 0,
        aspects: parsed.aspects || []
      };
    } catch {
      // Fallback sentiment analysis
      const text = feedbackText.toLowerCase();
      let score = 0;

      const positiveWords = ['good', 'great', 'excellent', 'amazing', 'helpful', 'professional', 'caring'];
      const negativeWords = ['bad', 'poor', 'terrible', 'rude', 'unprofessional', 'wait', 'delayed'];

      positiveWords.forEach(word => {
        if (text.includes(word)) score += 0.2;
      });

      negativeWords.forEach(word => {
        if (text.includes(word)) score -= 0.2;
      });

      score = Math.max(-1, Math.min(1, score));

      return {
        sentiment: score > 0.2 ? 'positive' : score < -0.2 ? 'negative' : 'neutral',
        score,
        aspects: []
      };
    }
  } catch (error) {
    console.error('AI Sentiment Analysis Error:', error);
    return { sentiment: 'neutral', score: 0, aspects: [] };
  }
};
