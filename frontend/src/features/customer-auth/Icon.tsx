const paths = {
  email: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-1 2 9 6 9-6',
  password: 'M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Zm2 0V7a5 5 0 0 1 10 0v3m-5 4v3',
  person: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  eye: 'M2 12s3.3-7 10-7 10 7 10 7-3.3 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  hidden: 'M3 3l18 18M9 5.4c1-.3 2-.4 3-.4 6.7 0 10 7 10 7s-.9 1.9-2.6 3.7M6 6.8C3.4 8.8 2 12 2 12s3.3 7 10 7c2 0 3.7-.6 5.2-1.5M10 10a3 3 0 0 0 4 4',
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  check: 'M5 12l4 4 10-10',
};

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" fill="none" width="20" height="20" viewBox="0 0 24 24"
      stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75">
      <path d={paths[name]} />
    </svg>
  );
}
