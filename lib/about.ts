/** Everything here also appears on the résumé (public/resume.pdf). Keep the two in step. */

export const HIGHLIGHTS = [
  { title: "9th of 955", detail: "Kaggle silver medal for a March Madness prediction notebook" },
  { title: "Best ML project", detail: "Hack with the Beat, and second best individual overall" },
  { title: "Shipman Scholar", detail: "Michigan merit award, about 16 recipients in each class" },
  { title: "Honors math and CS", detail: "University of Michigan, class of 2029, 3.94 GPA" },
];

export const BACKGROUND: Array<{ title: string; rows: Array<{ what: string; where: string; when: string }> }> = [
  {
    title: "Education",
    rows: [
      { what: "BS, Honors Mathematics and Computer Science, 3.94 GPA", where: "University of Michigan", when: "Expected 2029" },
      { what: "University mathematics, dual enrollment, 4.0 GPA", where: "Michigan State University", when: "2024–26" },
    ],
  },
  {
    title: "Work",
    rows: [
      { what: "Freelance full-stack developer", where: "Self-employed", when: "2023–25" },
      { what: "Founder and game developer", where: "DL8 Studios", when: "2020–23" },
    ],
  },
  {
    title: "Tools",
    rows: [
      { what: "Python, C++, TypeScript, C#", where: "Languages", when: "" },
      { what: "PyTorch, Transformers, NumPy, XGBoost, CUDA", where: "Machine learning", when: "" },
      { what: "Next.js, Supabase, Stripe, Unity", where: "Product", when: "" },
      { what: "Real analysis, probability, linear algebra, combinatorics", where: "Mathematics", when: "" },
    ],
  },
  {
    title: "Courses",
    rows: [
      { what: "Language Use in Embodied AI, a graduate course", where: "CSE 598", when: "Winter 2027" },
      { what: "Data Structures and Algorithms", where: "EECS 281", when: "Winter 2027" },
      { what: "Probability Theory", where: "Math 525", when: "Winter 2027" },
      { what: "Honors Mathematics II", where: "Math 296", when: "Winter 2027" },
      { what: "Combinatorics and Graph Theory", where: "Math 465", when: "Fall 2026" },
      { what: "Programming and Introductory Data Structures", where: "EECS 280", when: "Fall 2026" },
    ],
  },
];

export interface SmallProject {
  name: string;
  year: string;
  summary: string;
  stack: string;
  href?: string;
}

/** Work that isn't a demo on the wall, listed on the About page. */
export const MORE_PROJECTS: SmallProject[] = [
  {
    name: "Prediction-market forecasting engine",
    year: "2026",
    summary: "Live win probabilities for a World Cup draft pool, priced from 54 Kalshi markets and 50,000 simulated brackets per update.",
    stack: "TypeScript, Next.js, Monte Carlo",
  },
  {
    name: "Motorized ping-pong launcher",
    year: "2026",
    summary: "Joystick-aimed, with dual-flywheel firing, servo aiming and a sensor that clears feeder jams.",
    stack: "Python, Raspberry Pi",
  },
  {
    name: "PupPrints",
    year: "2023–25",
    summary: "A pet-portrait service that fine-tunes an image model for each dog and handles upload, payment and delivery. More than 2,000 images processed.",
    stack: "Replicate, image fine-tuning",
  },
  {
    name: "Storefront for composer John Danziger",
    year: "2023–25",
    summary: "Takes card payments, delivers files on purchase and gives the client an admin page for new work.",
    stack: "Next.js, Stripe, Supabase",
    href: "https://johndanziger.com",
  },
  {
    name: "Drifty Car",
    year: "2020–23",
    summary: "A published iOS racing game with custom physics and procedural tracks. More than 17,000 views across 43 countries.",
    stack: "Unity, C#, Firebase",
  },
];
