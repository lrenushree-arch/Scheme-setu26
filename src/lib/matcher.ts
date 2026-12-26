import { SCHEME_COURSE_YEAR_RULES } from '../data/educationInfo.ts';
import { EDUCATION_RANK } from '../data/schemes.ts';
import type { CriterionCheck, MatchEvaluation, Scheme, UserProfile } from '../types/scheme.ts';

export function evaluateScheme(scheme: Scheme, profile: UserProfile): MatchEvaluation {
  const elig = scheme.eligibility || {};
  const reasons: string[] = [];
  const checks: CriterionCheck[] = [];

  if (elig.states && elig.states.length > 0) {
    const residenceState = profile.state;
    const domicileState = profile.domicileState;
    const passed =
      (!residenceState ||
        residenceState === 'All states' ||
        elig.states.includes(residenceState)) ||
      (Boolean(domicileState) &&
        domicileState !== 'All states' &&
        elig.states.includes(domicileState!));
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

  const courseYearRule = SCHEME_COURSE_YEAR_RULES[scheme.id];
  if (courseYearRule) {
    if (profile.course) {
      const excluded =
        (courseYearRule.excludedCourses?.includes(profile.course) ?? false) ||
        (Boolean(courseYearRule.allowedCourses) &&
          !courseYearRule.allowedCourses!.includes(profile.course));
      if (courseYearRule.allowedCourses || courseYearRule.excludedCourses) {
        const reqText =
          courseYearRule.courseLabel ||
          courseYearRule.allowedCourses?.join(' / ') ||
          'Eligible recognized course';
        checks.push({
          label: 'Course / stream',
          requirement: reqText,
          passed: !excluded,
        });
        if (excluded) {
          reasons.push(`Course requirement: ${reqText}`);
        }
      }
    }

    if (profile.yearOfStudy) {
      if (courseYearRule.requiresCompleted) {
        const passed = profile.yearOfStudy === 'Completed / Graduated';
        const reqText = courseYearRule.yearLabel || 'Completed / Graduated degree or diploma';
        checks.push({
          label: 'Year of study',
          requirement: reqText,
          passed,
        });
        if (!passed) {
          reasons.push(reqText);
        }
      } else if (courseYearRule.freshEntryYears && courseYearRule.freshEntryYears.length > 0) {
        const isGraduated = profile.yearOfStudy === 'Completed / Graduated';
        const isFreshYear = courseYearRule.freshEntryYears.includes(profile.yearOfStudy);
        const reqText =
          courseYearRule.yearLabel ||
          `Fresh application: ${courseYearRule.freshEntryYears.join(' or ')}`;
        checks.push({
          label: 'Year of study',
          requirement: reqText,
          passed: isFreshYear,
        });
        if (isGraduated) {
          reasons.push('Requires active student enrolment (not graduated)');
        } else if (!isFreshYear) {
          reasons.push(
            `Fresh entry only in ${courseYearRule.freshEntryYears.join(' / ')} (existing holders may renew)`,
          );
        }
      } else if (
        courseYearRule.excludedCourses?.includes('Completed / Graduated') &&
        profile.yearOfStudy === 'Completed / Graduated'
      ) {
        checks.push({
          label: 'Year of study',
          requirement: 'Currently enrolled student (not yet graduated)',
          passed: false,
        });
        reasons.push('Requires active student enrolment');
      }
    }

    if (profile.institutionType && courseYearRule.requiresPremierInstitution) {
      const isPremier = profile.institutionType.startsWith('Premier');
      checks.push({
        label: 'Institution type',
        requirement: 'Listed NIRF top-ranked Quality Higher Education Institution (verify on portal)',
        passed: isPremier,
      });
      if (!isPremier) {
        reasons.push('Confirm your college is on the 860+ QHEI list on pmvidyalaxmi.co.in');
      }
    }

    const hasPercent =
      profile.marksPercent != null &&
      Number.isFinite(profile.marksPercent) &&
      profile.marksPercent >= 0 &&
      profile.marksPercent <= 100;
    const hasCgpa =
      profile.cgpa != null &&
      Number.isFinite(profile.cgpa) &&
      profile.cgpa >= 0 &&
      profile.cgpa <= 10;
    const useCgpa = profile.scoreScale === 'cgpa' ? hasCgpa : !hasPercent && hasCgpa;
    const effectivePercent = useCgpa
      ? Math.min(100, Number((profile.cgpa! * 9.5).toFixed(2)))
      : hasPercent
        ? profile.marksPercent!
        : null;

    if (effectivePercent != null && courseYearRule.minPercent != null) {
      const isScSt = profile.category === 'SC' || profile.category === 'ST';
      let threshold = courseYearRule.minPercent;
      if (scheme.id === 'sbi-asha-scholarship' && isScSt) threshold = 67.5;
      if (scheme.id === 'nsp-nmms' && isScSt) threshold = 50;
      const passed = effectivePercent >= threshold;
      const reqText =
        courseYearRule.minPercentLabel || `Minimum ${threshold}% marks in qualifying exam`;
      checks.push({
        label: useCgpa ? 'Previous marks (CGPA)' : 'Previous marks (%)',
        requirement: reqText,
        passed,
      });
      if (!passed) {
        reasons.push(
          useCgpa
            ? `Minimum ${threshold}% marks required (you entered ${profile.cgpa} CGPA ≈ ${effectivePercent}%)`
            : `Minimum ${threshold}% marks required (you entered ${effectivePercent}%)`,
        );
      }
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
  course?: string;
  yearOfStudy?: string;
  institutionType?: string;
  studentName?: string;
  domicileState?: string;
  marksPercent?: string;
  cgpa?: string;
  scoreScale?: 'percent' | 'cgpa';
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
  if (profile.course) params.set('course', profile.course);
  if (profile.yearOfStudy) params.set('year', profile.yearOfStudy);
  if (profile.institutionType) params.set('inst', profile.institutionType);
  if (profile.studentName) params.set('name', profile.studentName);
  if (profile.domicileState) params.set('domicile', profile.domicileState);
  if (profile.scoreScale) params.set('scale', profile.scoreScale);
  if (profile.marksPercent !== undefined && profile.marksPercent !== '') {
    params.set('marks', profile.marksPercent);
  }
  if (profile.cgpa !== undefined && profile.cgpa !== '') {
    params.set('cgpa', profile.cgpa);
  }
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
  const rawMarks = params.get('marks');
  const rawCgpa = params.get('cgpa');
  const rawScale = params.get('scale');
  const parsedScale: 'percent' | 'cgpa' | undefined =
    rawScale === 'cgpa' ? 'cgpa' : rawScale === 'percent' ? 'percent' : undefined;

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
    course: params.get('course') || undefined,
    yearOfStudy: params.get('year') || undefined,
    institutionType: params.get('inst') || undefined,
    studentName: params.get('name') || undefined,
    domicileState: params.get('domicile') || undefined,
    marksPercent: rawMarks != null && rawMarks !== '' ? Number(rawMarks) : null,
    cgpa: rawCgpa != null && rawCgpa !== '' ? Number(rawCgpa) : null,
    scoreScale: parsedScale ?? (rawCgpa != null && rawCgpa !== '' ? 'cgpa' : 'percent'),
  };
}
