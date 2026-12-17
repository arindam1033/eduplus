export const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

export const MODEL_LABELS = {
  linear_regression: "Linear Regression",
  ridge_regression: "Ridge Regression",
  decision_tree: "Decision Tree",
  random_forest: "Random Forest",
  gradient_boosting: "Gradient Boosting",
};

export const MODEL_DESCRIPTIONS = {
  linear_regression: "Fast, interpretable baseline estimating linear additive effects across student features.",
  ridge_regression: "L2-regularized linear model that reduces overfitting across correlated habits.",
  decision_tree: "Rule-based tree capturing clear threshold splits such as G2 cutoffs and absences.",
  random_forest: "Ensemble of 180 decision trees averaging out variance for stable predictions.",
  gradient_boosting: "Sequential boosted trees correcting residual errors — strongest overall accuracy.",
};

export const GROUP_TABS = [
  { id: "academics", label: "Academics & Grades" },
  { id: "habits", label: "Study & Support" },
  { id: "family", label: "Family & Background" },
  { id: "lifestyle", label: "Lifestyle & Wellbeing" },
];

export const OPTION_FRIENDLY = {
  GP: "GP (Gabriel Pereira)",
  MS: "MS (Mousinho da Silveira)",
  F: "Female",
  M: "Male",
  U: "Urban",
  R: "Rural",
  LE3: "3 or fewer",
  GT3: "More than 3",
  T: "Living together",
  A: "Living apart",
  yes: "Yes",
  no: "No",
  teacher: "Teacher / Educator",
  health: "Healthcare",
  services: "Civil / Public Services",
  at_home: "At Home",
  other: "Other",
  home: "Close to home",
  reputation: "School reputation",
  course: "Course preference",
  mother: "Mother",
  father: "Father",
};

export function gradeColor(grade) {
  if (grade >= 16) return "#10b981";
  if (grade >= 12) return "#4f46e5";
  if (grade >= 10) return "#f59e0b";
  return "#ef4444";
}

export function riskClass(risk) {
  const r = (risk || "").toLowerCase();
  if (r === "low") return "pill-emerald";
  if (r === "moderate") return "pill-amber";
  return "pill-rose";
}
