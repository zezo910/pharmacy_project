// "How it works" strip under the search page: the customer journey in 3 steps.
const steps = [
  {
    icon: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm10 17-4.35-4.35',
    title: 'Search your medicine',
    text: 'Type the name or pick a category. We show the nearest pharmacies that have it in stock.',
  },
  {
    icon: 'M9 12l2 2 4-4M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z',
    title: 'Reserve in seconds',
    text: 'Only your name and phone. No account needed. If it is sold out, we suggest an equivalent.',
  },
  {
    icon: 'M12 21s-7-5.5-7-11a7 7 0 0 1 14 0c0 5.5-7 11-7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    title: 'Pick it up with your code',
    text: 'Show your reservation code at the pharmacy. Track its status any time.',
  },
];

export function HowItWorks() {
  return (
    <section className="how-it-works" aria-labelledby="how-title">
      <h2 id="how-title">How PharmaLink works</h2>
      <ol>
        {steps.map((step, index) => (
          <li key={step.title}>
            <span className="how-icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={step.icon} />
              </svg>
            </span>
            <span className="how-step">Step {index + 1}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
