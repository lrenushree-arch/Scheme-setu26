import { EDUCATION_RANK } from '../data/schemes.ts';
import type { CriterionCheck, MatchEvaluation, Scheme, UserProfile } from '../types/scheme.ts';

export function evaluateScheme(scheme: Scheme, profile: UserProfile): MatchEvaluation {
  const elig = scheme.eligibility || {};
  const reasons: string[] = [];
  const checks: CriterionCheck[] = [];

  if (elig.states && elig.states.length > 0) {
    const passed =
      !profile.state ||
      profile.state === 'All states' ||
      elig.states.includes(profile.state);
    checks.push({
      label: 'State / UT',
      requirement: elig.states.join(', '),
      passed,
    });
    if (!passed) {
      reasons.push(`Available in ${elig.states.join(', ')}`);
    }
  }

  if (elig.min_age != null) {
    const passed = profile.age != null && profile.age >= elig.min_age;
    checks.push({
      label: 'Minimum age',
      requirement: `${elig.min_age} years or older`,
      passed,
    });
    if (!passed) {
      reasons.push(`Minimum age ${elig.min_age}`);
    }
  }

  if (elig.max_age != null) {
    const passed = profile.age != null && profile.age <= elig.max_age;
    checks.push({
      label: 'Maximum age',
      requirement: `${elig.max_age} years or younger`,
      passed,
    });
    if (!passed) {
      reasons.push(`Maximum age ${elig.max_age}`);
    }
  }

  if (elig.gender && elig.gender !== 'Any') {
    const passed = profile.gender === elig.gender;
    checks.push({
      label: 'Gender',
      requirement: elig.gender,
      passed,
    });
    if (!passed) {
      reasons.push(`For ${elig.gender} applicants`);
    }
  }

  if (elig.categories && elig.categories.length > 0) {
    const passed = elig.categories.includes(profile.category);
    checks.push({
      label: 'Social category',
      requirement: elig.categories.join(' / '),
      passed,
    });
    if (!passed) {
      reasons.push(`For ${elig.categories.join(' / ')} categories`);
    }
  }

  if (elig.max_income != null) {
    const passed = profile.income != null && profile.income <= elig.max_income;
    checks.push({
      label: 'Family income',
      requirement: `Up to ₹${elig.max_income} lakh / year`,
      passed,
    });
    if (!passed) {
      reasons.push(`Family income up to ₹${elig.max_income} lakh`);
    }
  }

  if (elig.education_min) {
    const userRank = EDUCATION_RANK[profile.education] ?? -1;
    const reqRank = EDUCATION_RANK[elig.education_min] ?? 0;
    const passed = userRank >= reqRank;
    checks.push({
      label: 'Minimum education',
      requirement: elig.education_min,
      passed,
    });
    if (!passed) {
      reasons.push(`Minimum education: ${elig.education_min}`);
    }
  }

  if (elig.occupation && elig.occupation.length > 0) {
    const passed = elig.occupation.includes(profile.occupation);
    checks.push({
      label: 'Occupation',
      requirement: elig.occupation.join(' / '),
      passed,
    });
    if (!passed) {
      reasons.push(`For ${elig.occupation.join(' / ')}`);
    }
  }

  if (elig.special && elig.special.length > 0) {
    const passed = (profile.special || []).some((item) => elig.special!.includes(item));
    checks.push({
      label: 'Priority group',
      requirement: elig.special.join(' / '),
      passed,
    });
    if (!passed) {
      reasons.push(`Requires: ${elig.special.join(' / ')}`);
    }
  }

  return {
    matched: reasons.length === 0,
    reasons,
    checks,
    gapCount: reasons.length,
  };
}

export function listEligibilityRules(scheme: Scheme): string[] {
  const elig = scheme.eligibility || {};
  const list: string[] = [];

  if (elig.states && elig.states.length > 0) {
    list.push(`Resident of ${elig.states.join(', ')}`);
  }
  if (elig.min_age != null && elig.max_age != null) {
    list.push(`Age between ${elig.min_age} and ${elig.max_age} years`);
  } else if (elig.min_age != null) {
    list.push(`Minimum age: ${elig.min_age} years`);
  } else if (elig.max_age != null) {
    list.push(`Maximum age: ${elig.max_age} years`);
  }
  if (elig.gender && elig.gender !== 'Any') {
    list.push(`Gender: ${elig.gender}`);
  }
  if (elig.categories && elig.categories.length > 0) {
    list.push(`Category: ${elig.categories.join(', ')}`);
  }
  if (elig.max_income != null) {
    list.push(`Annual family income up to ₹${elig.max_income} lakh`);
  }
  if (elig.education_min) {
    list.push(`Education: ${elig.education_min} or higher`);
  }
  if (elig.occupation && elig.occupation.length > 0) {
    list.push(`Occupation: ${elig.occupation.join(', ')}`);
  }
  if (elig.special && elig.special.length > 0) {
    list.push(`Priority group: ${elig.special.join(' or ')}`);
  }

  return list;
}

export function profileToQuery(profile: {
  age: string;
  gender: string;
  category: string;
  income: string;
  education: string;
  occupation: string;
  state: string;
  special: string[];
}): string {
  const params = new URLSearchParams();
  if (profile.age) params.set('age', profile.age);
  if (profile.gender) params.set('gender', profile.gender);
  if (profile.category) params.set('category', profile.category);
  if (profile.income !== '') params.set('income', profile.income);
  if (profile.education) params.set('education', profile.education);
  if (profile.occupation) params.set('occupation', profile.occupation);
  if (profile.state) params.set('state', profile.state);
  if (profile.special.length > 0) params.set('special', profile.special.join(','));
  return params.toString();
}

export function queryToProfile(queryString: string): UserProfile | null {
  const params = new URLSearchParams(queryString);
  const hasCore =
    params.has('age') ||
    params.has('gender') ||
    params.has('category') ||
    params.has('occupation');
  if (!hasCore) return null;

  const rawAge = params.get('age');
  const rawIncome = params.get('income');

  return {
    age: rawAge != null && rawAge !== '' ? Number(rawAge) : null,
    gender: params.get('gender') || '',
    category: params.get('category') || '',
    income: rawIncome != null && rawIncome !== '' ? Number(rawIncome) : null,
    education: params.get('education') || '',
    occupation: params.get('occupation') || '',
    state: params.get('state') || 'All states',
    special: (params.get('special') || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
  };
}
