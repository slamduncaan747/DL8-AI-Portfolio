/** Everything here should agree with the résumé (public/resume.pdf). */

export const HIGHLIGHTS = [
  { title: "Shipman Scholar", detail: "Merit award of $20,000 a year, about 16 recipients per entering class at Michigan" },
  { title: "3.94 GPA", detail: "Honors Mathematics and Computer Science, University of Michigan" },
  { title: "Kaggle silver medal", detail: "9th of 955 community notebooks, March Madness prediction" },
  { title: "Best ML project", detail: "Hack with the Beat, also 2nd best individual overall" },
];

export const EDUCATION = [
  { what: "University of Michigan", detail: "BS, Honors Mathematics and Computer Science. LSA Honors Program.", when: "Expected 2029" },
  { what: "Michigan State University", detail: "Dual enrollment in mathematics during high school. 4.0 GPA.", when: "2024–26" },
];

export const EXPERIENCE = [
  { what: "Freelance full-stack developer", detail: "Built web products for clients and customers, including payments, file delivery and admin tools.", when: "2023–25" },
  { what: "Founder and game developer, DL8 Studios", detail: "Designed, built and published iOS games in Unity.", when: "2020–23" },
];

export const COURSES: Array<{ term: string; rows: Array<[code: string, title: string]> }> = [
  {
    term: "Winter 2027",
    rows: [
      ["CSE 598", "Language Use in Embodied AI (graduate)"],
      ["MATH 525", "Probability Theory"],
      ["MATH 296", "Honors Mathematics II"],
      ["EECS 281", "Data Structures and Algorithms"],
    ],
  },
  {
    term: "Fall 2026",
    rows: [
      ["MATH 295", "Honors Mathematics I"],
      ["MATH 465", "Introduction to Combinatorics and Graph Theory"],
      ["MATH 289", "Putnam Problem Solving Seminar"],
      ["EECS 280", "Programming and Introductory Data Structures"],
    ],
  },
  {
    term: "Michigan State, 2024–26",
    rows: [
      ["", "Honors Real Analysis"],
      ["", "Linear Algebra (proof-based)"],
      ["", "Multivariable Calculus"],
      ["", "Differential Equations"],
    ],
  },
];

export const SKILLS = [
  ["Languages", "Python, TypeScript, JavaScript, C++, C#"],
  ["Machine learning", "PyTorch, Transformers, NumPy, XGBoost, CUDA, MuJoCo"],
  ["Product", "Next.js, Supabase, Stripe, Unity, Git"],
];

export interface SmallProject {
  name: string;
  year: string;
  summary: string;
  stack: string;
  href?: string;
}

/** Work that isn't a demo on the home page, listed on the About page. */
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
