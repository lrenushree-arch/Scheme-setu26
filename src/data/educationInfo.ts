import type { SchemeEducationInfo } from '../types/scheme';

/**
 * Specific academic, stream, marks, renewal, and benefit-breakdown details
 * for Education, Skill, and graduate-support schemes. Stored separately so
 * schemes loaded from either local catalog or Cloud Firestore stay enriched
 * without modifying matching rules or Firestore schemas.
 */
export const EDUCATION_INFO_BY_SCHEME_ID: Record<string, SchemeEducationInfo> = {
  'nsp-post-matric-sc': {
    courseLevels: [
      'Class 11 & 12',
      'ITI / Polytechnic Diploma',
      'Undergraduate (B.A., B.Sc., B.Com., B.Tech., MBBS)',
      'Postgraduate (M.A., M.Sc., M.Com., M.Tech.)',
      'M.Phil. / PhD',
    ],
    eligibleStreams: [
      'Group 1: Degree & PG in Medicine, Engineering, Agriculture, Management, Law',
      'Group 2: Other professional & postgraduate courses',
      'Group 3: General graduate courses (B.A., B.Sc., B.Com.)',
      'Group 4: Class 11, Class 12 & ITI/Diploma',
    ],
    minAcademicScore: 'Pass in previous qualifying exam (promotion to next class)',
    attendanceRequirement: 'Minimum 75% annual attendance required for renewal',
    institutionType: 'Government, government-aided, or recognized private institutions in India',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in) / State Portal',
    renewalRules: 'Renewed yearly on passing the previous class/semester; not allowed for the same stage twice.',
    typicalWindow: 'Usually opens August–November every academic year (varies by state)',
    benefitBreakdown: [
      'Full compulsory non-refundable tuition & exam fees reimbursed',
      'Academic allowance: ₹2,500–₹7,000/yr (day scholars) or ₹4,000–₹13,500/yr (hostellers)',
      'Extra 10% allowance for students with disabilities',
    ],
  },
  'nsp-post-matric-st': {
    courseLevels: [
      'Class 11 & 12',
      'ITI / Polytechnic Diploma',
      'Undergraduate & Professional Degrees',
      'Postgraduate & Doctoral Programmes',
    ],
    eligibleStreams: [
      'All recognized academic, technical, medical, and vocational streams',
      'Commercial pilot training & correspondence courses from recognized universities',
    ],
    minAcademicScore: 'Pass in previous qualifying examination',
    attendanceRequirement: 'Satisfactory attendance and conduct certified by institution',
    institutionType: 'Recognized universities, colleges, and higher secondary schools in India',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Continued annually upon promotion to the next higher class or semester.',
    typicalWindow: 'Usually opens August–October annually (check state nodal deadlines)',
    benefitBreakdown: [
      'Compulsory tuition, library, exam, and game fees reimbursed',
      'Annual maintenance allowance up to ₹15,000/yr depending on course group & hostel status',
      'Study tour and thesis typing/printing allowance for research scholars',
    ],
  },
  'nsp-post-matric-obc': {
    courseLevels: [
      'Class 11 & 12',
      'Diploma / ITI / Polytechnic',
      'Undergraduate Degrees',
      'Postgraduate & Professional Programmes',
    ],
    eligibleStreams: [
      'Group 1: Engineering, Medicine, MBA, Law, Architecture, Agriculture',
      'Group 2: Pharmacy, Nursing, B.Ed., Diploma & PG Diploma courses',
      'Group 3: B.A., B.Sc., B.Com. & other general degrees',
      'Group 4: Class 11, Class 12 & vocational certificates',
    ],
    minAcademicScore: 'Pass in previous exam; no failed repeat year funded',
    attendanceRequirement: 'Minimum 75% attendance as certified by institute nodal officer',
    institutionType: 'Recognized government, aided, or private colleges/schools in India',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Annual renewal subject to promotion and continued OBC/EBC/DNT income eligibility.',
    typicalWindow: 'Usually opens July–October every year (state-specific extensions may apply)',
    benefitBreakdown: [
      'Academic allowance up to ₹20,000/yr based on course group',
      'Tuition fee reimbursement as per state/central fee ceiling',
      'Disbursed directly via Aadhaar-seeded DBT bank account',
    ],
  },
  'nsp-merit-means-minority': {
    courseLevels: [
      'Undergraduate Technical & Professional Degrees',
      'Postgraduate Technical & Professional Degrees',
    ],
    eligibleStreams: [
      'Engineering & Technology (B.E. / B.Tech. / M.Tech.)',
      'Medicine, Pharmacy, Dentistry, Nursing & Allied Health',
      'Management (MBA), Law, Architecture, Fashion & Hospitality',
    ],
    minAcademicScore: 'Minimum 50% marks (or equivalent grade) in the previous final examination',
    attendanceRequirement: 'Regular full-time student; minimum 75% attendance recommended',
    institutionType: 'Listed technical/professional institutes recognized by AICTE, UGC, NMC, or state bodies',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Maintain at least 50% marks in each semester/year for renewal.',
    typicalWindow: 'Usually opens August–October annually',
    benefitBreakdown: [
      'Course fee reimbursement up to ₹20,000/yr (or actual fee at listed premier institutes)',
      'Maintenance allowance: ₹10,000/yr for hostellers, ₹5,000/yr for day scholars',
      '30% of scholarships earmarked for girl students from minority communities',
    ],
  },
  'central-sector-college': {
    courseLevels: [
      'Undergraduate (Years 1–3 / 4)',
      'Postgraduate (Years 1–2)',
      'Integrated 5-Year Degrees',
    ],
    eligibleStreams: [
      'Science, Arts, Commerce, Engineering, Medical, Law & Management',
      'Excludes diploma, distance, and correspondence courses',
    ],
    minAcademicScore: 'Above 80th percentile in respective State/CBSE/ICSE Class 12 Board Exam',
    attendanceRequirement: 'Minimum 75% attendance every academic year',
    institutionType: 'AICTE/UGC-recognized regular colleges and universities',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Score at least 50% marks in annual exams and maintain 75% attendance (no ragging/discipline issues).',
    typicalWindow: 'Usually opens July–October every year (fresh & renewal)',
    benefitBreakdown: [
      '₹12,000/yr for first 3 years of graduation',
      '₹20,000/yr at postgraduate level (and 4th/5th year of integrated/technical courses)',
      'Maximum 5 years total scholarship support',
    ],
  },
  'aicte-pragati-girls': {
    courseLevels: [
      '1st-year Technical Diploma (or 2nd-year via lateral entry)',
      '1st-year B.E. / B.Tech. / B.Pharm. / B.Arch. / HMCT Degree (or 2nd-year lateral entry)',
    ],
    eligibleStreams: [
      'Engineering & Technology',
      'Architecture, Pharmacy, Applied Arts & Crafts',
      'Hotel Management & Catering Technology (AICTE-approved only)',
    ],
    minAcademicScore: 'Admitted on merit via centralized admission process of Central/State Govt.',
    attendanceRequirement: 'Regular attendance and promotion to next academic year',
    institutionType: 'AICTE-approved technical colleges and polytechnics only',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Up to 2 girl children per family; renewed up to 4 years (degree) or 3 years (diploma) on passing.',
    typicalWindow: 'Usually opens August–December annually',
    benefitBreakdown: [
      '₹50,000/yr lump sum for every year of study',
      'Covers tuition fees, laptop/computer, books, stationery, equipment & software',
      'No separate hostel allowance (included within the ₹50,000 lump sum)',
    ],
  },
  'aicte-saksham': {
    courseLevels: [
      '1st-year Technical Diploma (or 2nd-year lateral entry)',
      '1st-year Technical Degree (or 2nd-year lateral entry)',
    ],
    eligibleStreams: [
      'Engineering & Technology',
      'Pharmacy, Architecture, Management & Applied Arts (AICTE-approved)',
    ],
    minAcademicScore: 'Admission to an AICTE-approved institution; disability certificate of ≥40%',
    attendanceRequirement: 'Regular full-time attendance required for annual renewal',
    institutionType: 'AICTE-approved technical institutions & polytechnics',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Renewed annually upon passing previous year (max 4 yrs degree / 3 yrs diploma).',
    typicalWindow: 'Usually opens August–December annually',
    benefitBreakdown: [
      '₹50,000/yr lump sum toward college fees, computer, books, and assistive software/equipment',
      'Eligible students with ≥40% benchmark disability receive award subject to verification',
    ],
  },
  'inspire-she': {
    courseLevels: [
      'B.Sc. / B.S. (3- or 4-year)',
      'Integrated M.Sc. / M.S. (5-year)',
      'M.Sc. in Basic & Natural Sciences',
    ],
    eligibleStreams: [
      'Physics, Chemistry, Mathematics, Biology, Botany, Zoology',
      'Statistics, Geology, Astrophysics, Astronomy, Electronics, Biochemistry',
      'Excludes Engineering, Medicine, B.Pharm., B.Sc. Agriculture & general B.C.A.',
    ],
    minAcademicScore: 'Top 1% in Class 12 Board Exam (or top 10,000 JEE/NEET rank / Kishore Vaigyanik/Olympiad awardees)',
    attendanceRequirement: 'Full-time regular enrolment; certified by college principal annually',
    institutionType: 'UGC-recognized universities, IISERs, NISER, and degree colleges across India',
    applicationPortal: 'INSPIRE Online Portal (online-inspire.gov.in)',
    renewalRules: 'Maintain ≥60% aggregate marks (or 7.0 CGPA) each year and pursue approved natural science subjects.',
    typicalWindow: 'Usually opens September–November for that year’s Class 12 toppers',
    benefitBreakdown: [
      '₹60,000/yr direct scholarship (paid annually or semester-wise)',
      '₹20,000/yr summer mentorship grant for research project attachment',
      'Total up to ₹80,000/yr for up to 5 years (or until M.Sc. completion)',
    ],
  },
  'pm-vidyalaxmi': {
    courseLevels: [
      'Undergraduate Degrees',
      'Postgraduate Degrees & Diplomas',
      'Integrated Professional Programmes',
    ],
    eligibleStreams: [
      'All full-time streams at top-ranked Quality Higher Education Institutions (QHEIs)',
      'Includes IITs, IIMs, NITs, AIIMS, Central Universities & top NIRF-ranked colleges',
    ],
    minAcademicScore: 'Confirmed merit-based admission into a listed QHEI',
    institutionType: '860+ NIRF top-ranked Indian Quality Higher Education Institutions',
    applicationPortal: 'PM Vidyalaxmi Portal (pmvidyalaxmi.co.in)',
    renewalRules: 'Interest subvention applies during moratorium period (course duration + 1 year).',
    typicalWindow: 'Open year-round upon confirmed admission',
    benefitBreakdown: [
      'Collateral-free, guarantor-free education loans (75% credit guarantee up to ₹7.5 lakh)',
      '3% interest subvention on loans up to ₹10 lakh for family income up to ₹8 lakh/yr',
      'Full interest subsidy option for families earning up to ₹4.5 lakh/yr under PM-USP CSIS',
    ],
  },
  pmkvy: {
    courseLevels: [
      'Short-Term Training (STT) courses (150–300 hours)',
      'Recognition of Prior Learning (RPL)',
      'Special industry-aligned upskilling projects',
    ],
    eligibleStreams: [
      'IT / ITeS, Artificial Intelligence, Robotics & Electronics',
      'Healthcare, Tourism, Retail, Apparel, Construction & Green Jobs',
    ],
    minAcademicScore: 'No formal degree required; school dropouts and college students eligible',
    attendanceRequirement: 'Biometric attendance during training required for assessment & certificate',
    institutionType: 'Skill India registered training centres, PMKKs, ITIs & polytechnics',
    applicationPortal: 'Skill India Digital Hub (skillindiadigital.gov.in)',
    renewalRules: 'One free NSQF-certified course per candidate per role; placement assistance included.',
    typicalWindow: 'Open year-round in rolling batches',
    benefitBreakdown: [
      '100% free tuition, training materials, and digital assessment',
      'NSQF-aligned nationally recognized skill certificate',
      'Placement drives and entrepreneurship orientation upon completion',
    ],
  },
  'national-apprenticeship': {
    courseLevels: [
      'ITI Certificate Holders',
      'Polytechnic / Diploma Students',
      'Graduate & Non-Technical Youth (Class 10/12 pass)',
    ],
    eligibleStreams: [
      'Manufacturing, Automotive, Electrical, Fitter, Welder & Mechanical trades',
      'Banking, Retail, Logistics, IT Support, Pharma & Service sectors',
    ],
    minAcademicScore: 'Minimum Class 10 pass (or trade-specific requirement set by employer)',
    attendanceRequirement: 'On-the-job attendance per signed apprenticeship contract (6–36 months)',
    institutionType: 'Registered factories, PSUs, MSMEs & private companies on NAPS portal',
    applicationPortal: 'Apprenticeship India Portal (apprenticeshipindia.gov.in)',
    renewalRules: 'Fixed contract duration; completion earns a National Apprenticeship Certificate (NAC).',
    typicalWindow: 'Open year-round (new employer vacancies posted daily)',
    benefitBreakdown: [
      'Monthly employer stipend (₹5,000–₹9,000+ depending on qualification)',
      'Government reimburses 25% of stipend (up to ₹1,500/month) via DBT',
      'Industry experience counted toward formal career/recruitment eligibility',
    ],
  },
  'ka-yuva-nidhi': {
    courseLevels: [
      '3- or 4-year Undergraduate Degree (B.A., B.Sc., B.Com., B.E., etc.)',
      'Polytechnic / Government-recognized Diploma',
    ],
    eligibleStreams: ['All recognized degree and diploma streams'],
    minAcademicScore: 'Passed qualifying degree or diploma exam (2022–23 academic batch onward)',
    institutionType: 'Recognized universities and diploma boards (min. 6 yrs study in Karnataka)',
    applicationPortal: 'Seva Sindhu Guarantee Portal (sevasindhu.karnataka.gov.in)',
    renewalRules: 'Monthly self-declaration required; stops automatically after 2 years or upon getting a job/higher-study stipend.',
    typicalWindow: 'Open year-round for eligible recent graduates',
    benefitBreakdown: [
      '₹3,000/month for unemployed degree graduates (up to 24 months)',
      '₹1,500/month for unemployed diploma holders (up to 24 months)',
      'Free access to skill development & career guidance programmes',
    ],
  },
  'wb-kanyashree': {
    courseLevels: [
      'Classes 8 to 12 (Secondary & Higher Secondary)',
      'Vocational / ITI / Technical Courses',
      'Undergraduate & Postgraduate Colleges (K3)',
    ],
    eligibleStreams: ['All recognized school, madrasah, vocational & college streams'],
    minAcademicScore: 'Active enrolment in recognized institution; unmarried status required',
    attendanceRequirement: 'Regular attendance verified by school/college head',
    institutionType: 'State-recognized schools, colleges, and vocational institutes in West Bengal',
    applicationPortal: 'Kanyashree Portal (wbkanyashree.gov.in) via school/college',
    renewalRules: 'K1 renewed annually (ages 13–17); K2 one-time grant at age 18 if unmarried & enrolled.',
    typicalWindow: 'Usually opens April–August every academic year',
    benefitBreakdown: [
      'K1 Annual Scholarship: ₹1,000/yr for girls aged 13–17 in school/college',
      'K2 One-Time Grant: ₹25,000 upon turning 18 (still enrolled & unmarried)',
      'Income ceiling relaxed for girls with ≥40% disability or orphans',
    ],
  },
  'tn-pudhumai-penn': {
    courseLevels: [
      'Undergraduate Degree (Arts, Science, Engineering, Medicine, Law)',
      'Polytechnic Diploma & ITI Courses',
      'Integrated & Professional Programmes',
    ],
    eligibleStreams: ['All recognized undergraduate, diploma, and ITI streams in Tamil Nadu'],
    minAcademicScore: 'Completed Classes 6–12 in Tamil Nadu government schools (verified via EMIS)',
    attendanceRequirement: 'Active college enrolment verified semester-wise by college nodal officer',
    institutionType: 'Recognized colleges, polytechnics, and ITIs in Tamil Nadu (Govt., Aided & Private)',
    applicationPortal: 'Pudhumai Penn Portal (pudhumaipenn.tn.gov.in) via college',
    renewalRules: 'Paid every month directly to student bank account until course completion (no income cap).',
    typicalWindow: 'Applications processed each academic term after college admission',
    benefitBreakdown: [
      '₹1,000/month direct bank transfer (₹12,000/year)',
      'No family income ceiling — available solely based on govt. school background',
      'Can be combined with other merit scholarships where permitted by rules',
    ],
  },
  'ka-ssp-post-matric': {
    courseLevels: [
      'PUC (Class 11 & 12)',
      'ITI / Polytechnic Diploma',
      'Undergraduate Degrees (B.A., B.Sc., B.Com., B.E., B.Tech., MBBS)',
      'Postgraduate & PhD Programmes',
    ],
    eligibleStreams: [
      'All recognized general, engineering, medical, agriculture, pharmacy & diploma streams in Karnataka',
    ],
    minAcademicScore: 'Pass in previous qualifying exam (typically 40%–50% fresh; 50%–60% renewal)',
    attendanceRequirement: 'Satisfactory attendance verified via college nodal officer & e-Attestation',
    institutionType: 'Govt., aided, or recognized private colleges/universities in Karnataka',
    applicationPortal: 'Karnataka State Scholarship Portal (ssp.postmatric.karnataka.gov.in)',
    renewalRules: 'Annual renewal using RD-number caste/income certificates and previous semester marks.',
    typicalWindow: 'Usually opens October–March annually (watch departmental deadlines on SSP)',
    benefitBreakdown: [
      'Tuition & examination fee reimbursement per Karnataka Social Welfare / BCWD norms',
      'Maintenance allowance credited straight to Aadhaar-seeded DBT bank account',
      'Covers SC, ST, Cat-1/2A/3A/3B, Minority, and Brahmin/EWS welfare departments',
    ],
  },
  'ka-vidyasiri': {
    courseLevels: [
      'Post-Matric Courses (PUC / Diploma / ITI)',
      'Undergraduate & Postgraduate Degrees',
      'Professional & Technical Courses (Engineering, Medicine, Pharmacy)',
    ],
    eligibleStreams: ['All recognized post-matric streams in Karnataka'],
    minAcademicScore: 'Pass in previous exam (min. 40%–50% fresh; higher for renewal by category)',
    attendanceRequirement: 'Regular attendance verified monthly/term-wise by college',
    institutionType: 'Govt., local body, aided, or recognized unaided colleges in Karnataka',
    applicationPortal: 'Karnataka State Scholarship Portal (ssp.postmatric.karnataka.gov.in)',
    renewalRules: 'Must NOT have been allotted a government hostel seat; rural students living ≥5 km away.',
    typicalWindow: 'Usually opens October–December each academic year on SSP',
    benefitBreakdown: [
      '₹1,500/month for 10 academic months (₹15,000/yr)',
      'Income cap: ≤₹2.5 lakh (Category-1 / Minority) or ≤₹1 lakh (Cat-2A, 3A, 3B)',
      'Disbursed directly via Aadhaar-linked DBT bank account',
    ],
  },
  'kotak-kanya': {
    courseLevels: [
      '1st-year Professional Undergraduate Degree only (fresh entry)',
      'Renewed annually through degree completion',
    ],
    eligibleStreams: [
      'Engineering (B.E. / B.Tech.), MBBS, Architecture (B.Arch.)',
      'Design, Integrated LLB (5-Year), Integrated BS-MS / BS-Research (IISc / IISER)',
    ],
    minAcademicScore: 'Minimum 75% marks (or equivalent CGPA) in Class 12 Board Examination',
    attendanceRequirement: 'Regular full-time student; maintain strong academic progress annually',
    institutionType: 'Institutes of repute (NIRF / NAAC accredited colleges & universities)',
    applicationPortal: 'Kotak Education Foundation (kotakeducationfoundation.org)',
    renewalRules: 'Renewed every academic year until graduation subject to passing & conduct rules.',
    typicalWindow: 'Usually opens July–October every year for incoming 1st-year girls',
    benefitBreakdown: [
      '₹1,50,000 (₹1.5 lakh) per year until graduation',
      'Covers tuition fees, hostel charges, laptop, books, stationery, internet & transport',
      'Includes mentorship and career-readiness guidance',
    ],
  },
  'reliance-foundation-ug': {
    courseLevels: ['1st-year Regular Full-Time Undergraduate Degree (any stream)'],
    eligibleStreams: [
      'All full-time UG streams: Engineering, Science, Arts, Commerce, Law, Medicine, Computer Applications',
      'Excludes 2nd year+, distance, online, and non-regular degrees',
    ],
    minAcademicScore: 'Minimum 60% marks in Class 12 Board Exam + mandatory online Aptitude Test',
    attendanceRequirement: 'Regular full-time college enrolment',
    institutionType: 'Any recognized Indian college or university (full-time UG)',
    applicationPortal: 'Reliance Foundation Portal (scholarships.reliancefoundation.org)',
    renewalRules: 'Up to 5,000 scholars selected annually; funded across the duration of the UG degree.',
    typicalWindow: 'Usually opens August–October annually',
    benefitBreakdown: [
      'Up to ₹2,00,000 total over the undergraduate degree programme',
      'Priority given to families with annual income below ₹2.5 lakh (eligible up to ₹15 lakh)',
      'Alumni network, leadership workshops & mentoring access',
    ],
  },
  'hdfc-parivartan-ecss': {
    courseLevels: [
      'Classes 1 to 12',
      'Diploma / ITI / Polytechnic',
      'Undergraduate (General & Professional)',
      'Postgraduate (General & Professional)',
    ],
    eligibleStreams: ['All recognized school, diploma, general, and professional UG/PG streams'],
    minAcademicScore: 'Minimum 55% marks in the previous qualifying examination',
    institutionType: 'Recognized Indian schools, ITIs, polytechnics, colleges & universities',
    applicationPortal: 'HDFC Bank Parivartan ECSS (parivartanecss.com)',
    renewalRules: 'Preference for students facing a personal/family crisis in the last 3 years.',
    typicalWindow: 'Usually opens July–October/December each academic year',
    benefitBreakdown: [
      'Classes 1–6: ₹15,000 · Classes 7–12 / Diploma / ITI: up to ₹18,000',
      'UG General: ₹30,000 · UG Professional (B.Tech., MBBS, LLB): ₹50,000',
      'PG General: ₹35,000 · PG Professional: ₹75,000',
    ],
  },
  'sbi-asha-scholarship': {
    courseLevels: [
      'Classes 9 to 12',
      'Undergraduate (NIRF top-300 / premier institutes)',
      'Postgraduate, Medical, IIT & IIM Programmes',
    ],
    eligibleStreams: ['School, Science, Arts, Commerce, Engineering, Medical & Management'],
    minAcademicScore: 'Minimum 75% marks or 7.0 CGPA (67.5% for SC/ST students)',
    institutionType: 'Recognized schools, NIRF-ranked colleges, IITs, IIMs & medical institutions',
    applicationPortal: 'SBI Asha Scholarship Portal (sbiashascholarship.co.in)',
    renewalRules: 'Annual renewal subject to meeting marks and enrolment criteria.',
    typicalWindow: 'Usually opens September–November annually',
    benefitBreakdown: [
      'School (Classes 9–12): up to ₹15,000/yr (income ≤₹3 lakh)',
      'Undergraduate: up to ₹75,000/yr · Postgraduate: up to ₹2,50,000/yr (income ≤₹6 lakh)',
      'Medical: up to ₹4,50,000/yr · IIM / Management: up to ₹5,00,000/yr',
    ],
  },
  'ongc-merit-scholarship': {
    courseLevels: [
      '1st-year Full-Time Engineering (B.E. / B.Tech.)',
      '1st-year MBBS',
      '1st-year MBA / Master’s in Geology or Geophysics',
    ],
    eligibleStreams: ['Engineering, MBBS, MBA, M.Sc. Geology / Geophysics'],
    minAcademicScore: 'Minimum 60% marks (or 6.0 CGPA) in previous qualifying examination',
    attendanceRequirement: 'Full-time regular enrolment; renewed yearly with ≥60% marks',
    institutionType: 'Recognized government and private Indian colleges/universities',
    applicationPortal: 'ONGC Scholarship Portal (ongcscholar.org)',
    renewalRules: 'Renewed annually until completion of the course if ≥60% marks maintained.',
    typicalWindow: 'Usually opens once yearly (check ongcscholar.org for active window)',
    benefitBreakdown: [
      '₹48,000/year (₹4,000/month) paid annually',
      'Income limit: ≤₹4.5 lakh (SC/ST) or ≤₹2 lakh (OBC / General-EWS)',
      '50% of 2,000 scholarships reserved for female students',
    ],
  },
  'sitaram-jindal-scholarship': {
    courseLevels: [
      'Class 11 & 12',
      'ITI & Polytechnic Diploma',
      'Undergraduate (General, Engineering, Medicine)',
      'Postgraduate Degrees',
    ],
    eligibleStreams: ['All recognized academic, vocational, engineering & medical streams'],
    minAcademicScore: '50%–70% depending on course level & gender (relaxed for PwD students)',
    institutionType: 'Government, aided & recognized private institutions across India',
    applicationPortal: 'Sitaram Jindal Foundation (sitaramjindalfoundation.org)',
    renewalRules: 'Year-round intake; renewals based on passing previous year with required marks.',
    typicalWindow: 'Open year-round (rolling applications)',
    benefitBreakdown: [
      '₹500 to ₹3,200/month based on course, gender, and hosteller/day-scholar status',
      'Income limit: ≤₹4 lakh/yr (salaried families) or ≤₹2.5 lakh/yr (others)',
    ],
  },
  'nsp-nmms': {
    courseLevels: ['Class 9 to Class 12 (selection exam in Class 8)'],
    eligibleStreams: ['Secondary & Higher Secondary school streams'],
    minAcademicScore: '55% in Class 7 exam (50% SC/ST) + qualify state NMMS exam in Class 8',
    attendanceRequirement: 'Regular student in government, government-aided, or local body school',
    institutionType: 'Government, aided & local-body schools (excludes private, KVs & JNVs)',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Renewed annually through Class 12 (55% in Class 9/11; 60% in Class 10; 5% SC/ST relaxation).',
    typicalWindow: 'State exam notifications usually August–October; NSP portal October–December',
    benefitBreakdown: [
      '₹12,000/year (₹1,000/month) across Classes 9, 10, 11, and 12',
      'Total ₹48,000 support over 4 years via Aadhaar-seeded DBT',
    ],
  },
  'nsp-ishan-uday': {
    courseLevels: ['1st-year Regular Undergraduate Degree (general, technical, medical)'],
    eligibleStreams: ['All recognized full-time UG general, engineering, medical & paramedical degrees'],
    minAcademicScore: 'Passed Class 12 from a recognized school in the North Eastern Region',
    attendanceRequirement: 'Regular full-time attendance; renewed annually on promotion',
    institutionType: 'UGC-recognized universities & colleges anywhere in India',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Available solely to domicile holders of the 8 NER states (fresh entry in 1st year).',
    typicalWindow: 'Usually opens August–October annually on NSP',
    benefitBreakdown: [
      '₹54,000/year (₹5,400/month for 10 months) for general degree courses',
      '₹78,000/year (₹7,800/month for 10 months) for technical, medical & professional degrees',
    ],
  },
  'aicte-swanath': {
    courseLevels: [
      'AICTE Degree Programmes (1st, 2nd, 3rd, or 4th year)',
      'AICTE Diploma Programmes (1st, 2nd, or 3rd year)',
    ],
    eligibleStreams: ['Engineering & Technology, Architecture, Pharmacy, Management & Applied Arts'],
    minAcademicScore: 'Regular enrolment in AICTE-approved institution + qualifying family circumstance',
    attendanceRequirement: 'Regular attendance and promotion to next academic year',
    institutionType: 'AICTE-approved degree & diploma institutions across India',
    applicationPortal: 'National Scholarship Portal (scholarships.gov.in)',
    renewalRules: 'Cannot hold any other Central/State/AICTE scholarship simultaneously.',
    typicalWindow: 'Usually opens August–December annually on NSP',
    benefitBreakdown: [
      '₹50,000/year lump sum (up to 4 years degree / 3 years diploma)',
      'Covers tuition fees, laptop/computer, books, equipment & software',
      'For orphans, COVID-bereaved wards, or wards of martyred Armed Forces/CAPF personnel',
    ],
  },
};

export const EDUCATION_LEVEL_GUIDANCE: Record<string, string> = {
  'Below 10th':
    'Covers school-level grants such as Kanyashree Prakalpa (Class 8+) and free skill courses under PMKVY 4.0.',
  '10th pass':
    'Unlocks Post-Matric Scholarships (SC/ST/OBC/EWS), AICTE Pragati/Saksham (polytechnic diploma), NAPS apprenticeships, and PMEGP.',
  '12th pass / appearing':
    'Unlocks Central Sector Scholarship (top 80th percentile), INSPIRE SHE (top 1% Science), Minority Merit-cum-Means, PM Vidyalaxmi loans, and Pudhumai Penn.',
  'Diploma / ITI':
    'Unlocks AICTE Pragati/Saksham (lateral entry), NAPS industrial apprenticeships, PMKVY upskilling, and Karnataka Yuva Nidhi.',
  Graduate:
    'Eligible for postgraduate scholarships (NSP Post-Matric, Central Sector PG, Minority MCM), PM Vidyalaxmi loans, NAPS, and Yuva Nidhi.',
  Postgraduate:
    'Eligible for PG scholarships, PM Vidyalaxmi education loans, INSPIRE higher studies, and state graduate support schemes.',
  'Research / PhD':
    'Eligible for Post-Matric SC/ST fellowships, research allowances, and PM Vidyalaxmi financing for top-ranked institutions.',
};

export interface CourseYearRule {
  allowedCourses?: string[];
  excludedCourses?: string[];
  freshEntryYears?: string[];
  requiresCompleted?: boolean;
  requiresPremierInstitution?: boolean;
  minPercent?: number;
  minPercentLabel?: string;
  courseLabel?: string;
  yearLabel?: string;
}

export const SCHEME_COURSE_YEAR_RULES: Record<string, CourseYearRule> = {
  'aicte-pragati-girls': {
    allowedCourses: [
      'Engineering / B.E. / B.Tech',
      'Pharmacy / B.Pharm.',
      'Architecture / B.Arch.',
      'Diploma / Polytechnic',
    ],
    freshEntryYears: ['1st year', '2nd year (lateral entry)'],
    courseLabel: 'AICTE-approved Engineering, Pharmacy, Architecture, or Polytechnic Diploma',
    yearLabel: 'Fresh application: 1st year (or 2nd year lateral entry); renewals for years 2–4',
  },
  'aicte-saksham': {
    allowedCourses: [
      'Engineering / B.E. / B.Tech',
      'Pharmacy / B.Pharm.',
      'Architecture / B.Arch.',
      'Diploma / Polytechnic',
      'Commerce / Management (B.Com. / BBA / MBA)',
    ],
    freshEntryYears: ['1st year', '2nd year (lateral entry)'],
    courseLabel: 'AICTE-approved technical degree or diploma',
    yearLabel: 'Fresh application: 1st year (or 2nd year lateral entry); renewals for years 2–4',
  },
  'aicte-swanath': {
    allowedCourses: [
      'Engineering / B.E. / B.Tech',
      'Pharmacy / B.Pharm.',
      'Architecture / B.Arch.',
      'Diploma / Polytechnic',
      'Commerce / Management (B.Com. / BBA / MBA)',
    ],
    excludedCourses: ['Completed / Graduated'],
    courseLabel: 'AICTE-approved degree or diploma (any year, 1st–4th)',
  },
  'inspire-she': {
    allowedCourses: ['Basic & Natural Science (B.Sc. / M.Sc.)'],
    excludedCourses: [
      'Engineering / B.E. / B.Tech',
      'Medical / MBBS / BDS / Nursing',
      'Pharmacy / B.Pharm.',
      'Diploma / Polytechnic',
      'ITI / Vocational',
      'Arts / Humanities (B.A. / M.A.)',
      'Commerce / Management (B.Com. / BBA / MBA)',
      'Law (LLB)',
    ],
    freshEntryYears: ['1st year'],
    minPercent: 90,
    minPercentLabel: 'Top 1% in Class 12 Science Board Exam (typically ≥90%–95%)',
    courseLabel: 'Basic & Natural Sciences only (B.Sc. / B.S. / Int. M.Sc.) — excludes Engineering & Medicine',
    yearLabel: 'Fresh entry in 1st year after Class 12 (renewed up to 5th year)',
  },
  'nsp-merit-means-minority': {
    allowedCourses: [
      'Engineering / B.E. / B.Tech',
      'Medical / MBBS / BDS / Nursing',
      'Pharmacy / B.Pharm.',
      'Architecture / B.Arch.',
      'Commerce / Management (B.Com. / BBA / MBA)',
      'Law (LLB)',
    ],
    minPercent: 50,
    minPercentLabel: 'Minimum 50% marks in previous final examination',
    courseLabel: 'Professional or technical UG/PG degree (Engineering, Medicine, Pharmacy, Law, MBA, etc.)',
  },
  'central-sector-college': {
    excludedCourses: ['Diploma / Polytechnic', 'ITI / Vocational', 'School (Class 8–12)'],
    freshEntryYears: ['1st year'],
    minPercent: 80,
    minPercentLabel: 'Above 80th percentile in Class 12 Board Exam',
    courseLabel: 'Regular full-time UG/PG college degree (excludes diploma & school)',
    yearLabel: 'Fresh entry in 1st year of college (renewed annually up to year 5)',
  },
  'pm-vidyalaxmi': {
    excludedCourses: ['School (Class 8–12)', 'ITI / Vocational'],
    requiresPremierInstitution: true,
    courseLabel: 'Higher education UG/PG programmes at listed QHEIs',
  },
  'nsp-post-matric-sc': {
    excludedCourses: ['Completed / Graduated'],
    courseLabel: 'Class 11–12, ITI/Diploma, UG, PG & PhD courses (all years)',
  },
  'nsp-post-matric-st': {
    excludedCourses: ['Completed / Graduated'],
    courseLabel: 'Class 11–12, ITI/Diploma, UG, PG & PhD courses (all years)',
  },
  'nsp-post-matric-obc': {
    excludedCourses: ['Completed / Graduated'],
    courseLabel: 'Class 11–12, ITI/Diploma, UG & PG courses (all years)',
  },
  'ka-ssp-post-matric': {
    excludedCourses: ['Completed / Graduated'],
    courseLabel: 'PUC, ITI, Diploma, UG, PG & PhD in Karnataka (all years)',
  },
  'ka-vidyasiri': {
    excludedCourses: ['Completed / Graduated'],
    courseLabel: 'Post-matric courses in Karnataka for non-hostel students (all years)',
  },
  'kotak-kanya': {
    allowedCourses: [
      'Engineering / B.E. / B.Tech',
      'Medical / MBBS / BDS / Nursing',
      'Architecture / B.Arch.',
      'Law (LLB)',
      'Basic & Natural Science (B.Sc. / M.Sc.)',
    ],
    freshEntryYears: ['1st year'],
    minPercent: 75,
    minPercentLabel: 'Minimum 75% marks in Class 12 Board Exam',
    courseLabel: '1st-year Engineering, MBBS, Architecture, Design, Int. LLB, or BS-MS',
    yearLabel: 'Fresh application in 1st year of professional graduation only',
  },
  'reliance-foundation-ug': {
    excludedCourses: ['Diploma / Polytechnic', 'ITI / Vocational', 'School (Class 8–12)'],
    freshEntryYears: ['1st year'],
    minPercent: 60,
    minPercentLabel: 'Minimum 60% marks in Class 12 Board Exam',
    courseLabel: 'Regular full-time UG degree (any stream)',
    yearLabel: 'Fresh application in 1st year of undergraduate study only',
  },
  'hdfc-parivartan-ecss': {
    excludedCourses: ['Completed / Graduated'],
    minPercent: 55,
    minPercentLabel: 'Minimum 55% marks in previous qualifying exam',
    courseLabel: 'Classes 1–12, Diploma, ITI, Polytechnic, UG & PG courses',
  },
  'sbi-asha-scholarship': {
    excludedCourses: ['Completed / Graduated'],
    minPercent: 75,
    minPercentLabel: 'Minimum 75% / 7.0 CGPA (67.5% for SC/ST)',
    courseLabel: 'Classes 9–12, NIRF-ranked UG/PG, IIT, IIM & Medical courses',
  },
  'ongc-merit-scholarship': {
    allowedCourses: [
      'Engineering / B.E. / B.Tech',
      'Medical / MBBS / BDS / Nursing',
      'Commerce / Management (B.Com. / BBA / MBA)',
      'Basic & Natural Science (B.Sc. / M.Sc.)',
    ],
    freshEntryYears: ['1st year'],
    minPercent: 60,
    minPercentLabel: 'Minimum 60% marks (or 6.0 CGPA) in qualifying exam',
    courseLabel: '1st-year Engineering, MBBS, MBA, or M.Sc. Geology / Geophysics',
    yearLabel: 'Fresh application in 1st year only (renewed annually)',
  },
  'sitaram-jindal-scholarship': {
    excludedCourses: ['Completed / Graduated'],
    minPercent: 50,
    minPercentLabel: 'Minimum 50%–70% depending on course & gender',
    courseLabel: 'Class 11–12, ITI, Diploma, UG, PG, Engineering & Medicine',
  },
  'nsp-nmms': {
    allowedCourses: ['School (Class 8–12)'],
    minPercent: 55,
    minPercentLabel: 'Minimum 55% in Class 7 exam (50% SC/ST) + NMMS exam',
    courseLabel: 'Government/aided school Classes 9–12 only',
  },
  'nsp-ishan-uday': {
    excludedCourses: ['Diploma / Polytechnic', 'ITI / Vocational', 'School (Class 8–12)'],
    freshEntryYears: ['1st year'],
    courseLabel: 'Regular full-time UG degree (general, technical, medical)',
    yearLabel: 'Fresh application in 1st year of UG only (8 NE states domicile)',
  },
  'ka-yuva-nidhi': {
    requiresCompleted: true,
    excludedCourses: ['School (Class 8–12)'],
    yearLabel: 'Completed / Graduated degree or diploma (unemployed for 6+ months)',
  },
  'tn-pudhumai-penn': {
    excludedCourses: ['School (Class 8–12)', 'Completed / Graduated'],
    courseLabel: 'Any recognized UG degree, Polytechnic Diploma, or ITI in Tamil Nadu (all years)',
  },
  'wb-kanyashree': {
    excludedCourses: ['Completed / Graduated'],
    courseLabel: 'Class 8–12, Vocational/ITI, or UG/PG enrolment in West Bengal',
  },
};

