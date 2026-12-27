/**
 * Free Word (.docx) CV library: ready-to-edit files generated from our own
 * example CVs (fictional people, placeholder contacts) in the free ATS
 * designs. They are original works, so they can be shared without licence
 * worries. Regenerate with: npm run cv:assets
 */
export interface LibraryItem {
  /** File stem in /public/templates/free (…/<id>.docx and …/<id>.jpg). */
  id: string;
  /** Sample id from lib/cv/samples.ts, or 'blank'. */
  sample: string;
  template: 'classic' | 'simple';
  title: string;
  profession: string;
  description: string;
  tags: string[];
}

export const FREE_LIBRARY: LibraryItem[] = [
  {
    id: 'blank-classic-ats-cv',
    sample: 'blank',
    template: 'classic',
    title: 'Blank ATS CV — Classic',
    profession: 'Any job',
    description: 'A clean, fill-in-the-blanks CV with every standard section. Replace the [brackets] with your details.',
    tags: ['Blank'],
  },
  {
    id: 'blank-simple-ats-cv',
    sample: 'blank',
    template: 'simple',
    title: 'Blank ATS CV — Simple',
    profession: 'Any job',
    description: 'Minimal left-aligned layout in Calibri. The safest format for online job portals.',
    tags: ['Blank'],
  },
  {
    id: 'fresh-graduate-cv',
    sample: 'fresh-graduate',
    template: 'classic',
    title: 'Fresh Graduate CV',
    profession: 'Fresh Graduate',
    description: 'Education-first CV with internship, projects, personal details, references and declaration.',
    tags: ['Entry level', 'Nepal / India format'],
  },
  {
    id: 'software-engineer-cv',
    sample: 'software-engineer',
    template: 'simple',
    title: 'Software Engineer CV',
    profession: 'Software Engineer',
    description: 'Results-driven engineering CV with grouped technical skills and measurable achievements.',
    tags: ['IT & Tech', 'Experienced'],
  },
  {
    id: 'accountant-cv',
    sample: 'accountant',
    template: 'classic',
    title: 'Accountant CV',
    profession: 'Accountant',
    description: 'Finance CV highlighting audits, reporting, tax compliance and accounting software.',
    tags: ['Finance', 'Experienced'],
  },
  {
    id: 'nurse-cv',
    sample: 'nurse',
    template: 'classic',
    title: 'Nurse CV',
    profession: 'Nurse',
    description: 'Clinical CV with licences, certifications and patient-care achievements.',
    tags: ['Healthcare', 'Working abroad'],
  },
  {
    id: 'teacher-cv',
    sample: 'teacher',
    template: 'simple',
    title: 'Teacher CV',
    profession: 'Teacher',
    description: 'Teaching CV with classroom results, training and subject expertise.',
    tags: ['Education'],
  },
  {
    id: 'sales-marketing-cv',
    sample: 'sales-marketing',
    template: 'simple',
    title: 'Sales & Marketing CV',
    profession: 'Sales & Marketing',
    description: 'Revenue-focused CV with targets, growth figures and campaign results.',
    tags: ['Sales', 'Working abroad'],
  },
  {
    id: 'customer-service-cv',
    sample: 'customer-service',
    template: 'classic',
    title: 'Customer Service & Hospitality CV',
    profession: 'Customer Service',
    description: 'Front-office and hospitality CV for hotels, airlines, retail and call centres.',
    tags: ['Hospitality', 'Working abroad'],
  },
  {
    id: 'project-manager-cv',
    sample: 'project-manager',
    template: 'simple',
    title: 'Project Manager CV',
    profession: 'Project Manager',
    description: 'Senior CV showing delivery, budgets, stakeholders and certifications (PMP).',
    tags: ['Management', 'Experienced'],
  },
];
