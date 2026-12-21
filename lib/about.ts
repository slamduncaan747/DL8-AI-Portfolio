/** Everything here also appears on the résumé (public/resume.pdf). Keep the two in step. */

/** The first things a visitor should know, shown right under the hero. */
export const HIGHLIGHTS = [
  { title: "9th of 955", detail: "Kaggle silver medal for a March Madness prediction notebook" },
  { title: "Best ML project", detail: "Hack with the Beat, and second best individual overall" },
  { title: "Shipman Scholar", detail: "Michigan merit award, about 16 recipients in each class" },
  { title: "Honors math and CS", detail: "University of Michigan, class of 2029" },
];

export const BACKGROUND: Array<{ title: string; rows: Array<{ what: string; where: string; when: string }> }> = [
  {
    title: "Education",
    rows: [
      { what: "BS, Honors Mathematics and Computer Science", where: "University of Michigan", when: "Expected 2029" },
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
];
