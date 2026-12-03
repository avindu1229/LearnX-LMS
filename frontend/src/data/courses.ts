// Sample data. Courses are not stored in the database yet.
export interface Course {
  id: string
  title: string
  subject: string
  level: string
  semester: string
  lecturer: string
  topics: number
  weeks: number
  price: number
  tone: 'blue' | 'green' | 'amber'
  summary: string
  learn: string[]
  curriculum: { name: string; lessons: number; note: string }[]
}

export const courses: Course[] = [
  {
    id: 'physics', title: 'Physics', subject: 'Physics', level: 'Foundation', semester: 'Semester 01',
    lecturer: 'Dr. Nimal Perera', topics: 12, weeks: 12, price: 12500, tone: 'blue',
    summary: 'Build a strong understanding of matter, motion, waves and electricity through guided lessons, worked examples and practice questions.',
    learn: ['Apply physical principles to everyday problems.', 'Understand current, voltage, resistance and circuit behaviour.', 'Interpret waves, forces, motion and the structure of matter.'],
    curriculum: [
      { name: 'Mechanics', lessons: 4, note: 'Forces, motion and energy' },
      { name: 'Electricity', lessons: 4, note: 'Current, voltage and circuits' },
      { name: 'Waves & Matter', lessons: 4, note: 'Sound, light and materials' },
    ],
  },
  {
    id: 'mathematics', title: 'Mathematics', subject: 'Mathematics', level: 'Foundation', semester: 'Semester 01',
    lecturer: 'Dr. Ayesha Silva', topics: 10, weeks: 12, price: 12500, tone: 'green',
    summary: 'Strengthen algebra, functions and calculus with step-by-step lessons and timed practice.',
    learn: ['Solve algebraic equations with confidence.', 'Work with functions and their graphs.', 'Use basic calculus to model change.'],
    curriculum: [
      { name: 'Algebra', lessons: 4, note: 'Equations and inequalities' },
      { name: 'Functions', lessons: 3, note: 'Graphs and transformations' },
      { name: 'Calculus', lessons: 3, note: 'Limits and derivatives' },
    ],
  },
  {
    id: 'chemistry', title: 'Chemistry', subject: 'Chemistry', level: 'Foundation', semester: 'Semester 01',
    lecturer: 'Dr. Kasun Fernando', topics: 12, weeks: 12, price: 12500, tone: 'amber',
    summary: 'Explore atoms, bonding and reactions with clear explanations and lab-style questions.',
    learn: ['Describe atomic structure and bonding.', 'Balance and interpret chemical equations.', 'Understand acids, bases and reaction rates.'],
    curriculum: [
      { name: 'Atoms & Bonding', lessons: 4, note: 'Structure of matter' },
      { name: 'Reactions', lessons: 4, note: 'Equations and stoichiometry' },
      { name: 'Acids & Bases', lessons: 4, note: 'pH and equilibrium' },
    ],
  },
]

export const lkr = (n: number) => `LKR ${n.toLocaleString('en-US')}`
