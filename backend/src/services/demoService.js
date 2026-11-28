
const demoResponses = [
  {
    keywords: ["salary", "employer", "wages", "payment"],
    en: `Demo response:

If your employer has not paid your salary, preserve your employment agreement, attendance records and payment records.

You may be able to raise the issue with the appropriate labour authority. The correct process depends on your employment arrangement and applicable law.

This is a sample response, not legal advice.`,
    hi: `डेमो उत्तर:

यदि आपके नियोक्ता ने आपका वेतन नहीं दिया है, तो अपना रोजगार समझौता, उपस्थिति रिकॉर्ड और भुगतान से जुड़े दस्तावेज सुरक्षित रखें।

आप संबंधित श्रम प्राधिकरण से शिकायत करने के पात्र हो सकते हैं। सही प्रक्रिया आपकी नौकरी और लागू कानून पर निर्भर करती है।

यह केवल एक नमूना उत्तर है, कानूनी सलाह नहीं।`
  },
  {
    keywords: ["refund", "shopkeeper", "defective", "product", "consumer"],
    en: `Demo response:

If you received a defective product, preserve your invoice, warranty and communication with the seller.

You may have consumer protection remedies depending on the facts and applicable law.

This is a sample response, not legal advice.`,
    hi: `डेमो उत्तर:

यदि आपको खराब उत्पाद मिला है, तो बिल, वारंटी और विक्रेता के साथ हुई बातचीत का रिकॉर्ड सुरक्षित रखें।

तथ्यों और लागू कानून के आधार पर आपको उपभोक्ता संरक्षण के तहत उपाय मिल सकते हैं।

यह केवल एक नमूना उत्तर है, कानूनी सलाह नहीं।`
  },
  {
    keywords: ["photo", "privacy", "permission", "picture"],
    en: `Demo response:

If someone uses your photograph without permission, preserve evidence such as screenshots, URLs and messages.

Possible remedies depend on the circumstances and applicable law.

This is a sample response, not legal advice.`,
    hi: `डेमो उत्तर:

यदि कोई आपकी अनुमति के बिना आपकी तस्वीर का उपयोग कर रहा है, तो स्क्रीनशॉट, लिंक और संदेश जैसे सबूत सुरक्षित रखें।

उपलब्ध कानूनी उपाय परिस्थितियों और लागू कानून पर निर्भर करते हैं।

यह केवल एक नमूना उत्तर है, कानूनी सलाह नहीं।`
  }
];

export function generateDemoAnswer({ question, language = "en" }) {
  const normalizedQuestion = question.toLowerCase();

  const match = demoResponses.find((item) =>
    item.keywords.some((keyword) =>
      normalizedQuestion.includes(keyword)
    )
  );

  if (match) {
    return match[language] || match.en;
  }

  if (language === "hi") {
    return `यह Know Your Rights का डेमो उत्तर है।

आपका प्रश्न प्राप्त हुआ है। वर्तमान में लाइव AI कानूनी विश्लेषण बंद है।

अपने मामले के लिए किसी योग्य कानूनी विशेषज्ञ से सलाह लें।

यह नमूना उत्तर है, कानूनी सलाह नहीं।`;
  }

  return `This is a Know Your Rights demo response.

Your question has been received. Live AI legal analysis is currently disabled.

Please consult a qualified legal professional for advice about your specific situation.

This is a sample response, not legal advice.`;
}
