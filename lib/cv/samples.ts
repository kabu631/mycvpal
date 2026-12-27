/**
 * Example CVs (fictional people, placeholder contact details).
 * Used for: the free DOCX template library, template preview images, and the
 * builder's "Load an example" option.
 */
import { ResumeData, normalizeResume, DEFAULT_DECLARATION_TEXT } from './schema';

export interface SampleMeta {
  id: string;
  profession: string;
  label: string;
  template: string;
  data: ResumeData;
}

const s = (input: any): ResumeData => normalizeResume(input);

export const SAMPLES: SampleMeta[] = [
  {
    id: 'software-engineer',
    profession: 'Software Engineer',
    label: 'Software Engineer (5+ yrs)',
    template: 'tech',
    data: s({
      title: 'Software Engineer CV',
      basics: {
        name: 'Aarav Sharma',
        headline: 'Senior Full-Stack Software Engineer',
        email: 'aarav.sharma@example.com',
        phone: '+977 98XX-XXXXXX',
        location: 'Kathmandu, Nepal',
        linkedin: 'linkedin.com/in/your-profile',
        github: 'github.com/your-username',
        summary:
          'Full-stack software engineer with 6 years of experience building scalable web platforms in TypeScript, React, Node.js and AWS. Led the re-architecture of a fintech payments platform serving 1.2M users, cutting infrastructure costs by 35%. Passionate about clean architecture, developer experience and mentoring engineers.',
      },
      experience: [
        {
          title: 'Senior Software Engineer',
          company: 'Everest Digital Labs',
          location: 'Kathmandu, Nepal',
          startDate: 'Mar 2022',
          current: true,
          bullets: [
            'Lead a team of 5 engineers building a payments platform processing NPR 4B+ in monthly transactions with 99.95% uptime.',
            'Re-architected a monolith into event-driven Node.js microservices on AWS, reducing infrastructure costs by 35% and deployment time from 2 hours to 12 minutes.',
            'Introduced end-to-end testing with Playwright and CI quality gates, cutting production incidents by 48% year over year.',
            'Mentor 4 junior developers through code reviews and pairing; 2 were promoted within 12 months.',
          ],
        },
        {
          title: 'Software Engineer',
          company: 'Himalayan Software House',
          location: 'Lalitpur, Nepal',
          startDate: 'Jun 2019',
          endDate: 'Feb 2022',
          bullets: [
            'Built 20+ React and Next.js features for a SaaS HR product used by 300+ companies across South Asia.',
            'Optimised PostgreSQL queries and added Redis caching, reducing average API latency from 820 ms to 190 ms.',
            'Designed a role-based access control module adopted across 4 internal products.',
          ],
        },
      ],
      projects: [
        {
          name: 'OpenLedger',
          role: 'Creator',
          tech: 'TypeScript, Next.js, PostgreSQL, Prisma',
          url: 'github.com/your-username/openledger',
          description: 'Open-source bookkeeping app for small businesses with multi-currency support; 1,800+ GitHub stars.',
        },
      ],
      education: [
        {
          degree: 'Bachelor of Engineering in Computer Engineering',
          school: 'Kathmandu University',
          location: 'Dhulikhel, Nepal',
          startDate: '2015',
          endDate: '2019',
          grade: 'CGPA: 3.7 / 4.0',
        },
      ],
      skills: [
        { name: 'Languages', items: ['TypeScript', 'JavaScript', 'Python', 'SQL', 'Go'] },
        { name: 'Frameworks', items: ['React', 'Next.js', 'Node.js', 'Express', 'NestJS', 'Tailwind CSS'] },
        { name: 'Cloud & DevOps', items: ['AWS (Lambda, ECS, S3, RDS)', 'Docker', 'Kubernetes', 'Terraform', 'GitHub Actions'] },
        { name: 'Data', items: ['PostgreSQL', 'MySQL', 'Redis', 'Kafka', 'Elasticsearch'] },
      ],
      certifications: [{ name: 'AWS Certified Solutions Architect – Associate', issuer: 'Amazon Web Services', date: '2023' }],
      languages: [
        { name: 'English', level: 'Professional' },
        { name: 'Nepali', level: 'Native' },
        { name: 'Hindi', level: 'Conversational' },
      ],
      settings: { template: 'tech' },
    }),
  },
  {
    id: 'fresh-graduate',
    profession: 'Fresh Graduate',
    label: 'Fresh Graduate / Entry Level',
    template: 'classic',
    data: s({
      title: 'Fresh Graduate CV',
      basics: {
        name: 'Priya Adhikari',
        headline: 'BBA Graduate · Aspiring Business Analyst',
        email: 'priya.adhikari@example.com',
        phone: '+977 98XX-XXXXXX',
        location: 'Pokhara, Nepal',
        linkedin: 'linkedin.com/in/your-profile',
        summary:
          'Analytical and detail-oriented BBA graduate with a concentration in Finance and hands-on internship experience in credit analysis and reporting. Skilled in Excel, Power BI and financial modelling, with a track record of turning raw data into clear recommendations. Eager to contribute to a data-driven business team.',
        details: [
          { label: 'Date of Birth', value: '14 March 2002' },
          { label: 'Nationality', value: 'Nepali' },
          { label: 'Permanent Address', value: 'Syangja, Nepal' },
        ],
      },
      education: [
        {
          degree: 'Bachelor of Business Administration (BBA), Finance',
          school: 'Pokhara University',
          location: 'Pokhara, Nepal',
          startDate: '2020',
          endDate: '2024',
          grade: 'CGPA: 3.62 / 4.0',
          bullets: [
            'Dean’s List (2022, 2023); final-year project on SME lending risk awarded “Best Research Project”.',
            'Relevant coursework: Corporate Finance, Business Statistics, Financial Modelling, Marketing Research.',
          ],
        },
        {
          degree: 'Higher Secondary Education (+2), Management',
          school: 'Prithvi Narayan Campus',
          location: 'Pokhara, Nepal',
          endDate: '2020',
          grade: 'GPA: 3.55 / 4.0',
        },
      ],
      experience: [
        {
          title: 'Finance Intern',
          company: 'Annapurna Finance Ltd.',
          location: 'Pokhara, Nepal',
          startDate: 'Jun 2023',
          endDate: 'Nov 2023',
          bullets: [
            'Prepared credit appraisal summaries for 40+ SME loan applications, helping officers cut review time by 25%.',
            'Built an Excel dashboard tracking loan disbursement and repayment trends across 3 branches.',
            'Reconciled daily cash and deposit reports with 100% accuracy over a 6-month placement.',
          ],
        },
      ],
      projects: [
        {
          name: 'SME Lending Risk Analysis',
          role: 'Final-year research project',
          description:
            'Analysed 3 years of repayment data from 250 small businesses to identify early-warning default indicators; findings presented to the bank’s credit committee.',
        },
      ],
      skills: [
        { name: 'Analytical', items: ['Financial Analysis', 'Credit Appraisal', 'Data Visualisation', 'Reporting'] },
        { name: 'Tools', items: ['Microsoft Excel (Advanced)', 'Power BI', 'Tally ERP', 'Google Workspace'] },
        { name: 'Interpersonal', items: ['Communication', 'Teamwork', 'Presentation', 'Time Management'] },
      ],
      awards: [{ title: 'Best Research Project', issuer: 'Pokhara University School of Business', date: '2024' }],
      languages: [
        { name: 'Nepali', level: 'Native' },
        { name: 'English', level: 'Fluent' },
      ],
      references: [
        { name: 'Dr. Ramesh Poudel', title: 'Associate Professor', organization: 'Pokhara University', email: 'r.poudel@example.com' },
        { name: 'Anita Gurung', title: 'Branch Manager', organization: 'Annapurna Finance Ltd.', email: 'a.gurung@example.com' },
      ],
      declaration: { text: DEFAULT_DECLARATION_TEXT, signature: 'Priya Adhikari', place: 'Pokhara' },
      settings: {
        template: 'classic',
        sectionOrder: ['summary', 'education', 'experience', 'projects', 'skills', 'awards', 'languages', 'personal', 'references', 'declaration', 'certifications'],
        hiddenSections: [],
      },
    }),
  },
  {
    id: 'sales-marketing',
    profession: 'Sales & Marketing',
    label: 'Sales & Marketing Manager',
    template: 'prestige',
    data: s({
      title: 'Sales & Marketing CV',
      basics: {
        name: 'Daniel Brooks',
        headline: 'Sales & Marketing Manager · B2B Growth',
        email: 'daniel.brooks@example.com',
        phone: '+971 5X XXX XXXX',
        location: 'Dubai, United Arab Emirates',
        linkedin: 'linkedin.com/in/your-profile',
        summary:
          'Revenue-focused sales and marketing manager with 9 years of experience growing B2B accounts across the GCC. Built and led teams that delivered 3 consecutive years of 25%+ revenue growth. Combines consultative selling, data-driven campaign management and strong key-account relationships to win and retain enterprise clients.',
      },
      experience: [
        {
          title: 'Sales & Marketing Manager',
          company: 'Gulf Office Solutions LLC',
          location: 'Dubai, UAE',
          startDate: 'Jan 2020',
          current: true,
          bullets: [
            'Grew annual revenue from AED 18M to AED 31M (+72%) by opening 3 new enterprise verticals.',
            'Lead a team of 8 account executives; introduced a weekly pipeline review that lifted win rate from 22% to 34%.',
            'Launched integrated LinkedIn and email campaigns generating 1,400+ qualified leads at 40% lower cost per lead.',
            'Negotiated multi-year contracts with 12 enterprise clients, including two Fortune 500 regional offices.',
          ],
        },
        {
          title: 'Senior Account Executive',
          company: 'Desert Star Trading',
          location: 'Abu Dhabi, UAE',
          startDate: 'Mar 2016',
          endDate: 'Dec 2019',
          bullets: [
            'Exceeded annual sales quota for 4 consecutive years, peaking at 138% of target in 2019.',
            'Managed a portfolio of 60 key accounts with a 95% renewal rate.',
            'Trained 10 new hires on consultative selling and CRM best practice.',
          ],
        },
      ],
      education: [
        { degree: 'MBA, Marketing', school: 'University of Wollongong in Dubai', location: 'Dubai, UAE', endDate: '2018' },
        { degree: 'BA (Hons) Business Management', school: 'University of Leeds', location: 'Leeds, UK', endDate: '2014' },
      ],
      skills: [
        { name: 'Sales', items: ['B2B Sales', 'Key Account Management', 'Negotiation', 'Pipeline Forecasting'] },
        { name: 'Marketing', items: ['Campaign Strategy', 'Lead Generation', 'Market Research', 'Brand Positioning'] },
        { name: 'Tools', items: ['Salesforce', 'HubSpot', 'LinkedIn Sales Navigator', 'Google Analytics'] },
      ],
      certifications: [{ name: 'HubSpot Inbound Marketing Certification', issuer: 'HubSpot Academy', date: '2022' }],
      languages: [
        { name: 'English', level: 'Native' },
        { name: 'Arabic', level: 'Conversational' },
      ],
      settings: { template: 'prestige' },
    }),
  },
  {
    id: 'accountant',
    profession: 'Accountant',
    label: 'Accountant / Finance Officer',
    template: 'executive',
    data: s({
      title: 'Accountant CV',
      basics: {
        name: 'Sunita Karki',
        headline: 'Chartered Accountant · Finance & Audit',
        email: 'sunita.karki@example.com',
        phone: '+977 98XX-XXXXXX',
        location: 'Lalitpur, Nepal',
        linkedin: 'linkedin.com/in/your-profile',
        summary:
          'Chartered Accountant with 7 years of experience in financial reporting, statutory audit and tax compliance for manufacturing and NGO clients. Led month-end close for a group of 4 companies and introduced controls that eliminated audit qualifications. Known for accuracy, integrity and clear communication with management.',
      },
      experience: [
        {
          title: 'Finance Manager',
          company: 'Bagmati Industries Group',
          location: 'Lalitpur, Nepal',
          startDate: 'Apr 2021',
          current: true,
          bullets: [
            'Own month-end and year-end close for 4 group companies with combined turnover of NPR 2.6B.',
            'Shortened the monthly close from 12 to 6 working days by standardising reconciliations and journal templates.',
            'Implemented NFRS-compliant consolidation, achieving unqualified audit opinions for 3 consecutive years.',
            'Manage VAT, TDS and income-tax filings with zero penalties since 2021.',
          ],
        },
        {
          title: 'Audit Senior',
          company: 'Shrestha & Associates, Chartered Accountants',
          location: 'Kathmandu, Nepal',
          startDate: 'Jul 2017',
          endDate: 'Mar 2021',
          bullets: [
            'Led statutory and internal audits for 25+ clients across manufacturing, hospitality and development sectors.',
            'Identified control weaknesses that recovered NPR 14M in duplicate vendor payments for one client.',
            'Supervised and trained teams of 3–5 audit assistants.',
          ],
        },
      ],
      education: [
        { degree: 'Chartered Accountancy (CA)', school: 'Institute of Chartered Accountants of Nepal', endDate: '2017' },
        { degree: 'Bachelor of Business Studies (BBS)', school: 'Tribhuvan University', location: 'Kathmandu, Nepal', endDate: '2013' },
      ],
      skills: [
        { name: 'Finance', items: ['Financial Reporting (NFRS/IFRS)', 'Consolidation', 'Budgeting & Forecasting', 'Cash Flow Management'] },
        { name: 'Audit & Tax', items: ['Statutory Audit', 'Internal Controls', 'VAT & Income Tax', 'Compliance'] },
        { name: 'Systems', items: ['Tally ERP', 'SAP Business One', 'Advanced Excel', 'Power BI'] },
      ],
      certifications: [{ name: 'Certified Information Systems Auditor (CISA) — in progress', issuer: 'ISACA', date: '2025' }],
      languages: [
        { name: 'Nepali', level: 'Native' },
        { name: 'English', level: 'Fluent' },
      ],
      settings: { template: 'executive' },
    }),
  },
  {
    id: 'nurse',
    profession: 'Nurse',
    label: 'Registered Nurse',
    template: 'elegant',
    data: s({
      title: 'Registered Nurse CV',
      basics: {
        name: 'Grace Thompson',
        headline: 'Registered Nurse (BSN) · Acute & Critical Care',
        email: 'grace.thompson@example.com',
        phone: '+44 7700 900123',
        location: 'Manchester, United Kingdom',
        summary:
          'Compassionate NMC-registered nurse with 5 years of acute medical and ICU experience in high-volume NHS settings. Skilled in patient assessment, medication management and multidisciplinary coordination. Recognised for calm leadership during emergencies and a commitment to patient safety and dignity.',
      },
      experience: [
        {
          title: 'Staff Nurse, Intensive Care Unit',
          company: 'Northbridge General Hospital',
          location: 'Manchester, UK',
          startDate: 'Feb 2022',
          current: true,
          bullets: [
            'Provide 1:1 and 1:2 care for critically ill patients on mechanical ventilation and vasopressor support.',
            'Act as shift coordinator for a 14-bed unit, allocating staff and managing admissions and transfers.',
            'Led a pressure-injury prevention initiative that reduced hospital-acquired pressure ulcers by 30%.',
            'Precept and mentor nursing students and newly qualified nurses.',
          ],
        },
        {
          title: 'Staff Nurse, Acute Medical Unit',
          company: 'Riverside University Hospital',
          location: 'Leeds, UK',
          startDate: 'Sep 2019',
          endDate: 'Jan 2022',
          bullets: [
            'Delivered care for up to 8 acutely unwell patients per shift, including sepsis and stroke pathways.',
            'Achieved 100% compliance in medication-administration audits for 2 consecutive years.',
          ],
        },
      ],
      education: [
        { degree: 'BSc (Hons) Adult Nursing', school: 'University of Leeds', location: 'Leeds, UK', endDate: '2019', grade: 'First Class Honours' },
      ],
      certifications: [
        { name: 'NMC Registered Nurse (Adult)', issuer: 'Nursing & Midwifery Council', date: '2019' },
        { name: 'Advanced Life Support (ALS)', issuer: 'Resuscitation Council UK', date: '2024' },
        { name: 'IV Therapy & Cannulation', issuer: 'NHS Trust', date: '2020' },
      ],
      skills: [
        { name: 'Clinical', items: ['Critical Care', 'Patient Assessment', 'Ventilator Management', 'Wound Care', 'Medication Administration'] },
        { name: 'Professional', items: ['Triage', 'Care Planning', 'Infection Control', 'Patient Education', 'Team Leadership'] },
        { name: 'Systems', items: ['EPIC EHR', 'Cerner', 'Microsoft Office'] },
      ],
      settings: { template: 'elegant' },
    }),
  },
  {
    id: 'teacher',
    profession: 'Teacher',
    label: 'Teacher',
    template: 'simple',
    data: s({
      title: 'Teacher CV',
      basics: {
        name: 'Bikash Thapa',
        headline: 'Secondary Mathematics Teacher',
        email: 'bikash.thapa@example.com',
        phone: '+977 98XX-XXXXXX',
        location: 'Bharatpur, Chitwan, Nepal',
        summary:
          'Dedicated mathematics teacher with 8 years of experience teaching Grades 8–12 in national and international curricula. Raised SEE mathematics pass rates through differentiated instruction, technology-enabled lessons and targeted remedial programmes. Committed to making mathematics engaging and accessible for every learner.',
      },
      experience: [
        {
          title: 'Senior Mathematics Teacher',
          company: 'Sunrise Secondary School',
          location: 'Bharatpur, Nepal',
          startDate: 'Apr 2019',
          current: true,
          bullets: [
            'Teach mathematics to 180+ students across Grades 9–12 and coordinate the 4-teacher mathematics department.',
            'Raised the SEE mathematics pass rate from 71% to 93% within 3 academic years.',
            'Introduced GeoGebra and Google Classroom, increasing homework completion by 40%.',
            'Coach the school olympiad team; students won 2 provincial gold medals in 2023.',
          ],
        },
        {
          title: 'Mathematics Teacher',
          company: 'Gyanodaya Higher Secondary School',
          location: 'Hetauda, Nepal',
          startDate: 'Apr 2016',
          endDate: 'Mar 2019',
          bullets: [
            'Taught Grades 8–10 mathematics and science to classes of up to 45 students.',
            'Designed after-school remedial classes that improved average test scores by 18%.',
          ],
        },
      ],
      education: [
        { degree: 'Master of Education (M.Ed.), Mathematics', school: 'Tribhuvan University', location: 'Kathmandu, Nepal', endDate: '2018', grade: 'First Division' },
        { degree: 'Bachelor of Education (B.Ed.), Mathematics', school: 'Tribhuvan University', location: 'Kathmandu, Nepal', endDate: '2015' },
      ],
      skills: [
        { name: 'Teaching', items: ['Lesson Planning', 'Differentiated Instruction', 'Classroom Management', 'Assessment Design'] },
        { name: 'Technology', items: ['GeoGebra', 'Google Classroom', 'Microsoft Office', 'Zoom'] },
        { name: 'Other', items: ['Curriculum Development', 'Mentoring', 'Parent Communication'] },
      ],
      certifications: [{ name: 'Teaching License (Secondary Level)', issuer: 'Teacher Service Commission, Nepal', date: '2016' }],
      languages: [
        { name: 'Nepali', level: 'Native' },
        { name: 'English', level: 'Fluent' },
      ],
      settings: { template: 'simple' },
    }),
  },
  {
    id: 'customer-service',
    profession: 'Customer Service',
    label: 'Customer Service & Hospitality',
    template: 'modern',
    data: s({
      title: 'Customer Service CV',
      basics: {
        name: 'Maria Santos',
        headline: 'Customer Service & Front Office Supervisor',
        email: 'maria.santos@example.com',
        phone: '+974 XXXX XXXX',
        location: 'Doha, Qatar',
        summary:
          'Guest-focused hospitality professional with 6 years of front office and customer service experience in 5-star hotels. Consistently rated in the top 5% for guest satisfaction. Experienced in team supervision, complaint resolution and upselling, with strong multilingual communication skills.',
      },
      experience: [
        {
          title: 'Front Office Supervisor',
          company: 'Pearl Bay Hotel & Resort',
          location: 'Doha, Qatar',
          startDate: 'May 2021',
          current: true,
          bullets: [
            'Supervise a team of 12 receptionists and concierge agents across 24/7 shifts in a 320-room hotel.',
            'Raised the guest satisfaction score from 86% to 94% by introducing a service recovery playbook.',
            'Generated QAR 450K in annual upsell revenue through room upgrade and package promotions.',
            'Train new staff on Opera PMS, check-in standards and VIP guest handling.',
          ],
        },
        {
          title: 'Guest Service Agent',
          company: 'Seaview Grand Hotel',
          location: 'Manila, Philippines',
          startDate: 'Jun 2018',
          endDate: 'Apr 2021',
          bullets: [
            'Handled 150+ guest interactions per day, including check-in, billing and enquiries.',
            'Resolved escalated complaints with a 98% positive resolution rate.',
          ],
        },
      ],
      education: [{ degree: 'BS in Hospitality Management', school: 'University of Santo Tomas', location: 'Manila, Philippines', endDate: '2018' }],
      skills: [
        { name: 'Service', items: ['Guest Relations', 'Complaint Resolution', 'Upselling', 'Reservations'] },
        { name: 'Systems', items: ['Opera PMS', 'Micros POS', 'Microsoft Office'] },
        { name: 'Leadership', items: ['Team Supervision', 'Staff Training', 'Shift Scheduling'] },
      ],
      languages: [
        { name: 'English', level: 'Fluent' },
        { name: 'Filipino', level: 'Native' },
        { name: 'Arabic', level: 'Basic' },
      ],
      settings: { template: 'modern' },
    }),
  },
  {
    id: 'project-manager',
    profession: 'Project Manager',
    label: 'Project Manager (PMP)',
    template: 'compact',
    data: s({
      title: 'Project Manager CV',
      basics: {
        name: 'James Carter',
        headline: 'PMP-Certified Project Manager · Digital Transformation',
        email: 'james.carter@example.com',
        phone: '+1 (416) 555-0142',
        location: 'Toronto, ON, Canada',
        linkedin: 'linkedin.com/in/your-profile',
        summary:
          'PMP-certified project manager with 11 years of experience delivering digital transformation and infrastructure programmes worth up to CAD 25M. Expert in Agile and hybrid delivery, stakeholder management and vendor governance. Delivered 30+ projects on time with an average budget variance under 3%.',
      },
      experience: [
        {
          title: 'Senior Project Manager',
          company: 'Maple Systems Consulting',
          location: 'Toronto, ON',
          startDate: 'Aug 2019',
          current: true,
          bullets: [
            'Direct a CAD 25M ERP transformation for a 4,000-employee retailer across 9 workstreams and 3 vendors.',
            'Delivered phase 1 two weeks early and 4% under budget, enabling CAD 6M in annual process savings.',
            'Introduced hybrid Agile governance and RAID reporting adopted as the firm-wide PMO standard.',
            'Manage executive steering committees and a cross-functional team of 45.',
          ],
        },
        {
          title: 'Project Manager',
          company: 'Northern Lights Telecom',
          location: 'Ottawa, ON',
          startDate: 'Jan 2015',
          endDate: 'Jul 2019',
          bullets: [
            'Led 14 network modernisation projects with budgets of CAD 1–5M, all delivered within scope.',
            'Reduced vendor delivery delays by 35% by renegotiating SLAs and introducing weekly checkpoints.',
          ],
        },
        {
          title: 'Business Analyst',
          company: 'Lakeshore Financial Group',
          location: 'Toronto, ON',
          startDate: 'Jun 2013',
          endDate: 'Dec 2014',
          bullets: ['Gathered requirements and wrote 120+ user stories for an online banking relaunch serving 800K customers.'],
        },
      ],
      education: [{ degree: 'Bachelor of Commerce, Information Systems', school: 'University of Toronto', location: 'Toronto, ON', endDate: '2013' }],
      certifications: [
        { name: 'Project Management Professional (PMP)', issuer: 'PMI', date: '2017' },
        { name: 'Professional Scrum Master I (PSM I)', issuer: 'Scrum.org', date: '2020' },
      ],
      skills: [
        { name: 'Delivery', items: ['Agile / Scrum', 'Waterfall', 'Hybrid Delivery', 'Risk Management', 'Budget Control'] },
        { name: 'Leadership', items: ['Stakeholder Management', 'Vendor Governance', 'Change Management', 'Team Leadership'] },
        { name: 'Tools', items: ['Jira', 'MS Project', 'Smartsheet', 'Confluence', 'Power BI'] },
      ],
      settings: { template: 'compact' },
    }),
  },
];

export function getSample(id: string): SampleMeta | undefined {
  return SAMPLES.find((x) => x.id === id);
}

/** Fill-in-the-blanks CV used for the free blank Word templates. */
export const BLANK_SAMPLE: ResumeData = s({
  title: 'CV Template',
  basics: {
    name: '[Your Full Name]',
    headline: '[Job Title You Are Applying For]',
    email: 'yourname@email.com',
    phone: '[+977 98XXXXXXXX]',
    location: '[City, Country]',
    linkedin: 'linkedin.com/in/your-profile',
    summary:
      '[Profession] with [X] years of experience in [your field/industry]. Skilled in [skill 1], [skill 2] and [skill 3]. [One measurable achievement, e.g. "Increased sales by 20% in 2025".] Looking to bring [your strengths] to a [target role] position.',
    details: [
      { label: 'Date of Birth', value: '[DD Month YYYY]' },
      { label: 'Nationality', value: '[Nationality]' },
      { label: 'Permanent Address', value: '[District, Country]' },
    ],
  },
  experience: [
    {
      title: '[Job Title]',
      company: '[Company Name]',
      location: '[City, Country]',
      startDate: '[Mon YYYY]',
      current: true,
      bullets: [
        '[Action verb] + [what you did] + [result with a number], e.g. "Handled 40+ customer queries daily with a 95% satisfaction score"',
        '[Led / Built / Improved / Reduced] [task or project], resulting in [measurable outcome]',
        '[Responsibility that matches the job you are applying for]',
      ],
    },
    {
      title: '[Previous Job Title]',
      company: '[Company Name]',
      location: '[City, Country]',
      startDate: '[Mon YYYY]',
      endDate: '[Mon YYYY]',
      bullets: ['[Key achievement with a number]', '[Key responsibility relevant to your target job]'],
    },
  ],
  education: [
    {
      degree: '[Degree, e.g. Bachelor of Business Studies]',
      school: '[University / College Name]',
      location: '[City, Country]',
      startDate: '[YYYY]',
      endDate: '[YYYY]',
      grade: '[GPA / Percentage]',
    },
    {
      degree: '[+2 / A-Levels / Higher Secondary]',
      school: '[School Name]',
      location: '[City, Country]',
      endDate: '[YYYY]',
      grade: '[GPA / Percentage]',
    },
  ],
  skills: [
    { name: 'Professional', items: ['[Skill from the job advert]', '[Skill]', '[Skill]', '[Skill]'] },
    { name: 'Software', items: ['[Microsoft Excel]', '[Software]', '[Software]'] },
    { name: 'Soft skills', items: ['[Communication]', '[Teamwork]', '[Problem solving]'] },
  ],
  certifications: [{ name: '[Certification or Training]', issuer: '[Issuing Organisation]', date: '[YYYY]' }],
  languages: [
    { name: '[English]', level: '[Fluent]' },
    { name: '[Nepali]', level: '[Native]' },
  ],
  references: [
    { name: '[Reference Name]', title: '[Position]', organization: '[Organisation]', email: 'reference@email.com', phone: '[Phone]' },
    { name: '[Reference Name]', title: '[Position]', organization: '[Organisation]', email: 'reference@email.com', phone: '[Phone]' },
  ],
  declaration: { text: DEFAULT_DECLARATION_TEXT, place: '[City]', date: '[Date]', signature: '[Your Full Name]' },
  settings: {
    template: 'classic',
    hiddenSections: [],
    sectionOrder: ['summary', 'experience', 'education', 'skills', 'certifications', 'languages', 'personal', 'references', 'declaration'],
  },
});
