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
}

export interface UserProfile {
  age: number | null;
  gender: string;
  category: string;
  income: number | null;
  education: string;
  occupation: string;
  state: string;
  special: string[];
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
