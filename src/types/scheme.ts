export const SOCIAL_CATEGORIES = [
  'General',
  'SC',
  'ST',
  'OBC',
  'EWS',
  'Minority',
] as const;

export const EDUCATION_LEVELS = [
  'Below 10th',
  '10th pass',
  '12th pass / appearing',
  'Diploma / ITI',
  'Graduate',
  'Postgraduate',
  'Research / PhD',
] as const;

export const OCCUPATIONS = [
  'Student',
  'Farmer',
  'Salaried',
  'Self-employed / Business',
  'Daily wage',
  'Homemaker',
  'Unemployed',
  'Retired',
] as const;

export const SPECIAL_CATEGORIES = [
  'BPL / Antyodaya',
  'Person with disability',
  'Single woman / widow',
  'Ex-serviceman',
] as const;

export const INDIAN_STATES = [
  'All states',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
] as const;

export const SCHEME_CATEGORIES = [
  'All',
  'Education',
  'Agriculture',
  'Business',
  'Housing',
  'Health',
  'Skill',
  'Welfare',
  'Pension',
  'Insurance',
  'Savings',
  'Maternity',
  'Banking',
] as const;

export type SchemeCategory = Exclude<(typeof SCHEME_CATEGORIES)[number], 'All'>;

export interface SchemeEligibility {
  min_age?: number;
  max_age?: number;
  gender?: 'Male' | 'Female' | 'Other' | 'Any';
  categories?: string[];
  max_income?: number; // in ₹ lakh per annum
  education_min?: string;
  occupation?: string[];
  special?: string[];
  states?: string[]; // omit for pan-India schemes
}

export interface SchemeEducationInfo {
  courseLevels: string[];
  eligibleStreams: string[];
  minAcademicScore: string;
  attendanceRequirement?: string;
  institutionType: string;
  applicationPortal: string;
  renewalRules: string;
  typicalWindow: string;
  benefitBreakdown: string[];
}

export interface Scheme {
  id: string;
  name: string;
  ministry: string;
  category: SchemeCategory;
  level: 'Central' | 'State';
  award: string;
  summary: string;
  link: string;
  featured?: boolean;
  documents: string[];
  steps: string[];
  eligibility: SchemeEligibility;
  educationInfo?: SchemeEducationInfo;
}

export const COURSE_OPTIONS = [
  'Engineering / B.E. / B.Tech',
  'Medical / MBBS / BDS / Nursing',
  'Pharmacy / B.Pharm.',
  'Architecture / B.Arch.',
  'Basic & Natural Science (B.Sc. / M.Sc.)',
  'Diploma / Polytechnic',
  'ITI / Vocational',
  'Commerce / Management (B.Com. / BBA / MBA)',
  'Arts / Humanities (B.A. / M.A.)',
  'Law (LLB)',
  'School (Class 8–12)',
  'Other',
] as const;

export const YEAR_OF_STUDY_OPTIONS = [
  '1st year',
  '2nd year (regular)',
  '2nd year (lateral entry)',
  '3rd year',
  '4th year / Final year',
  '5th year (integrated)',
  'Completed / Graduated',
] as const;

export const INSTITUTION_TYPES = [
  'Government / Govt.-Aided',
  'Private (AICTE / UGC recognized)',
  'Premier / NIRF Top-Ranked (IIT/NIT/IIM/AIIMS)',
] as const;

export interface UserProfile {
  age: number | null;
  gender: string;
  category: string;
  income: number | null;
  education: string;
  occupation: string;
  state: string;
  special: string[];
  course?: string;
  yearOfStudy?: string;
  institutionType?: string;
  studentName?: string;
  domicileState?: string;
  marksPercent?: number | null;
  cgpa?: number | null;
  scoreScale?: 'percent' | 'cgpa';
}

export interface CriterionCheck {
  label: string;
  requirement: string;
  passed: boolean;
}

export interface MatchEvaluation {
  matched: boolean;
  reasons: string[];
  checks: CriterionCheck[];
  gapCount: number;
}
