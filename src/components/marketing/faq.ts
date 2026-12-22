/** Shown on the landing page and mirrored in FAQPage structured data, so both always match. */
export const FAQ = [
  {
    question: 'How does voice entry work?',
    answer:
      'Tap the mic and say something like “uber 150 yesterday”. Your browser turns speech into text, and the app reads the amount, category and date from it. It works in Chrome, Edge and Safari, in English and Hindi. In the iPhone Home Screen app, the mic button opens your keyboard so you can use its dictation. Your browser may use its own online speech service to do this.',
  },
  {
    question: 'Can I split expenses with friends?',
    answer:
      'Yes. Write “dinner 900 split with Sam” for an equal split, or open the full form for custom shares. The Balances page works out who owes whom and lets you record repayments.',
  },
  {
    question: 'Can I bring in or take out my data?',
    answer:
      'Both. Paste a list of expenses or upload a CSV and duplicates are flagged before anything is saved. You can export everything to CSV at any time.',
  },
  {
    question: 'Is it free?',
    answer: 'Yes. Create an account with your email and start logging.',
  },
] as const;
