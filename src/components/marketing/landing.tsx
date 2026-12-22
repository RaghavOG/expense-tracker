import Link from 'next/link';
import { FAQ } from '@/components/marketing/faq';
import { TryIt } from '@/components/marketing/try-it';
import { Button } from '@/components/ui/button';
import { OWNER, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

const FEATURES = [
  {
    title: 'One tap for the usual',
    body: 'Things you buy again and again turn into buttons. Tap your ₹20 chai and it is saved, with Undo if you slip.',
  },
  {
    title: 'Splits that add up',
    body: 'Share a bill equally or by exact amounts, down to the paisa. Balances show who owes whom, after repayments.',
  },
  {
    title: 'Paid back over UPI',
    body: 'Email a friend their share with a link that opens Google Pay, PhonePe or Paytm with the amount filled in.',
  },
  {
    title: 'Budgets that speak up',
    body: 'Set a monthly limit for everything or for one category. You get a warning at 80% and again when it is gone.',
  },
];

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: 'en-IN',
      publisher: { '@id': `${OWNER.url}/#person` },
    },
    {
      '@type': 'Person',
      '@id': `${OWNER.url}/#person`,
      name: OWNER.name,
      url: OWNER.url,
    },
    {
      '@type': 'WebApplication',
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      applicationCategory: 'FinanceApplication',
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      image: `${SITE_URL}/opengraph-image.png`,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'INR' },
      creator: { '@id': `${OWNER.url}/#person` },
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map((f) => ({
        '@type': 'Question',
        name: f.question,
        acceptedAnswer: { '@type': 'Answer', text: f.answer },
      })),
    },
  ],
};

export function Landing() {
  return (
    <>
      <script
        type="application/ld+json"
        // Static content from this repo; "<" is escaped so it can never close the script tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />

      <section className="grid grid-cols-1 items-center gap-10 py-10 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div>
          <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tighter sm:text-6xl">
            Say it. It’s in your expenses.
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg text-muted-foreground">
            An expense tracker for people who give up on expense trackers. Speak or type one line,
            and the amount, category, date and split fill themselves in.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button asChild size="lg">
              <Link href="/register">Start free</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/login">Sign in</Link>
            </Button>
          </div>
        </div>
        <TryIt />
      </section>

      <section className="border-t border-border py-14">
        <h2 className="text-3xl font-extrabold tracking-tight">Then it looks after the rest</h2>
        <div className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title}>
              <h3 className="text-lg font-bold">{f.title}</h3>
              <p className="mt-1.5 max-w-[52ch] text-muted-foreground">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border py-14">
        <h2 className="text-3xl font-extrabold tracking-tight">Questions</h2>
        <dl className="mt-8 grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2">
          {FAQ.map((f) => (
            <div key={f.question}>
              <dt className="font-bold">{f.question}</dt>
              <dd className="mt-1.5 max-w-[56ch] text-muted-foreground">{f.answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
