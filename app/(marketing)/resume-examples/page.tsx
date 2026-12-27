import React from 'react';
import Link from 'next/link';
import { Sparkles, FileText, CheckCircle, ArrowRight, UserCheck, Code, Cpu, Database, Settings, Layout } from 'lucide-react';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ATS Resume Examples & Sample Templates - myCVpal',
  description: 'Explore 6 expert ATS resume examples and templates designed specifically to pass automated applicant tracking systems. Start with our free ATS CV Builder and Word templates.',
  alternates: {
    canonical: '/resume-examples',
  },
};

export default function ResumeExamplesPage() {
  const examples = [
    {
      role: 'Full-Stack Engineer',
      level: 'Senior Tier (5+ years)',
      grade: '98%',
      desc: 'Optimized for modern SaaS web development roles, emphasizing database architectures, Redis caches, and React ecosystems.',
      keywords: ['React.js', 'Next.js 14', 'PostgreSQL', 'Redis Cluster', 'REST APIs', 'TypeScript'],
      icon: <Code className="w-5 h-5 text-indigo-400" />,
      color: 'from-indigo-600 to-violet-600',
    },
    {
      role: 'DevOps / Cloud Specialist',
      level: 'Mid-Senior Tier (3+ years)',
      grade: '96%',
      desc: 'Designed for systems engineering, prioritizing automation pipelines, Kubernetes clusters, and AWS containerization.',
      keywords: ['Docker', 'Kubernetes', 'Terraform', 'CI/CD Pipelines', 'AWS IAM', 'Linux Shell'],
      icon: <Settings className="w-5 h-5 text-purple-400" />,
      color: 'from-purple-600 to-pink-600',
    },
    {
      role: 'Data Scientist / ML Analyst',
      level: 'Lead Tier (6+ years)',
      grade: '95%',
      desc: 'Highlights quantitative analysis metrics, custom Python models, and relational data pipelines.',
      keywords: ['Python', 'TensorFlow', 'SQL Queries', 'Pandas/NumPy', 'Data Warehousing', 'MLops'],
      icon: <Cpu className="w-5 h-5 text-pink-400" />,
      color: 'from-pink-600 to-rose-600',
    },
    {
      role: 'UX / Frontend Engineer',
      level: 'Junior-Mid Tier (2+ years)',
      grade: '97%',
      desc: 'Combines creative design systems with frontend UI components, locking spacing metrics cleanly.',
      keywords: ['CSS Flexbox/Grid', 'Figma Assets', 'TailwindCSS', 'React state', 'JavaScript', 'HTML5'],
      icon: <Layout className="w-5 h-5 text-emerald-400" />,
      color: 'from-emerald-600 to-teal-600',
    },
    {
      role: 'Technical Product Manager',
      level: 'Senior Tier (7+ years)',
      grade: '94%',
      desc: 'Focuses on agile velocity metrics, product lifecycles, and cross-functional business analysis.',
      keywords: ['Agile/Scrum', 'Product Roadmaps', 'Jira Systems', 'SQL Analytics', 'User Research', 'A/B Testing'],
      icon: <UserCheck className="w-5 h-5 text-yellow-400" />,
      color: 'from-yellow-600 to-amber-600',
    },
    {
      role: 'Database Developer / DBA',
      level: 'Mid Tier (4+ years)',
      grade: '96%',
      desc: 'Emphasizes low-latency querying, transactional replication, and database security safeguards.',
      keywords: ['PostgreSQL', 'Oracle DB', 'PL/SQL', 'Query Optimization', 'Backup Recovery', 'NoSQL'],
      icon: <Database className="w-5 h-5 text-blue-400" />,
      color: 'from-blue-600 to-indigo-600',
    },
  ];

  return (
    <div className="min-h-screen bg-[#07080a] text-slate-100 font-sans selection:bg-indigo-500/30 selection:text-white relative overflow-hidden py-16 px-6">
      {/* Decorative gradients */}
      <div className="absolute top-[-10%] left-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-br from-indigo-600/10 to-transparent blur-[160px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-20%] w-[80%] h-[60%] rounded-full bg-gradient-to-tr from-violet-600/10 to-transparent blur-[160px] pointer-events-none" />

      <div className="max-w-5xl mx-auto z-10 relative space-y-12">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full text-xs font-bold font-mono tracking-wider">
            <FileText className="w-3.5 h-3.5" /> Resume Templates
          </span>
          <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight">
            ATS Resume{' '}
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400">
              Examples & Samples
            </span>
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
            See how high-performing technical resumes are built. Select a resume layout below to load its target parameters directly in our cloud LaTeX resume compiler.
          </p>
        </div>

        {/* Examples Grid */}
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-8 pt-6">
          {examples.map((item, idx) => (
            <div 
              key={idx}
              className="bg-[#0f1115]/50 border border-slate-850 hover:border-indigo-500/20 rounded-3xl p-6 flex flex-col justify-between transition-all duration-300 hover:translate-y-[-4px] group relative overflow-hidden"
            >
              <div className="space-y-4">
                {/* Visual abstract thumbnail representing the AltaCV style */}
                <div className={`w-full h-24 rounded-xl bg-gradient-to-tr ${item.color} p-3 flex flex-col justify-between shadow-inner`}>
                  <div className="flex justify-between items-start">
                    <span className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-white shrink-0">
                      {item.icon}
                    </span>
                    <span className="text-[9px] font-bold font-mono px-2 py-0.5 rounded bg-white/20 text-white">
                      {item.grade} Parser Grade
                    </span>
                  </div>
                  <div className="w-[60%] h-2 bg-white/30 rounded" />
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-500 font-bold uppercase">{item.level}</span>
                  <h3 className="text-base font-extrabold text-white group-hover:text-indigo-400 transition-colors">
                    {item.role}
                  </h3>
                  <p className="text-[11px] text-slate-400 leading-normal">
                    {item.desc}
                  </p>
                </div>

                {/* Skill Keywords */}
                <div className="space-y-2 border-t border-slate-900 pt-4">
                  <span className="text-[9px] text-slate-500 font-bold font-mono uppercase tracking-wider block">Target Skills</span>
                  <div className="flex flex-wrap gap-1">
                    {item.keywords.map((kw, kwIdx) => (
                      <span key={kwIdx} className="px-2 py-0.5 bg-[#08090d] border border-slate-850 rounded text-[9px] text-slate-400">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="pt-6 mt-4">
                <Link
                  href="/dashboard/builder"
                  className="w-full text-center block py-3 bg-[#161a22] hover:bg-[#1e232e] text-slate-200 hover:text-white rounded-xl text-[10px] font-bold transition-colors flex items-center justify-center gap-1.5 group/btn"
                >
                  <span>Build This Template</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
