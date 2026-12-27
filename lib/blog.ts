import fs from 'fs';
import path from 'path';

export interface BlogPost {
  title: string;
  description: string;
  publishedDate: string;
  author: string;
  readTime: string;
  ogImage: string;
  slug: string;
  content: string;
}

const BLOG_DIR = path.join(process.cwd(), 'content', 'blog');

// Dynamic frontmatter parser for zero-dependency MDX reading
export function parseFrontmatter(fileContent: string) {
  const match = fileContent.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return { frontmatter: {} as Record<string, string>, content: fileContent };

  const yamlBlock = match[1];
  const content = fileContent.slice(match[0].length).trim();
  const frontmatter: Record<string, string> = {};

  yamlBlock.split('\n').forEach(line => {
    const parts = line.split(':');
    if (parts.length >= 2) {
      const key = parts[0].trim();
      const val = parts.slice(1).join(':').trim().replace(/^['"]|['"]$/g, '');
      frontmatter[key] = val;
    }
  });

  return { frontmatter, content };
}

// Get all posts, sorted by newest date
export function getAllPosts(): BlogPost[] {
  if (!fs.existsSync(BLOG_DIR)) {
    return [];
  }

  const files = fs.readdirSync(BLOG_DIR);
  const posts = files
    .filter(file => file.endsWith('.mdx'))
    .map(file => {
      const filePath = path.join(BLOG_DIR, file);
      const fileContent = fs.readFileSync(filePath, 'utf8');
      const { frontmatter, content } = parseFrontmatter(fileContent);

      return {
        title: frontmatter.title || 'Untitled Post',
        description: frontmatter.description || '',
        publishedDate: frontmatter.publishedDate || '',
        author: frontmatter.author || 'Anonymous',
        readTime: frontmatter.readTime || '3 min read',
        ogImage: frontmatter.ogImage || '/blog/default.jpg',
        slug: frontmatter.slug || file.replace('.mdx', ''),
        content,
      };
    });

  // Sort by published date descending
  return posts.sort((a, b) => new Date(b.publishedDate).getTime() - new Date(a.publishedDate).getTime());
}

// Get single post by slug
export function getPostBySlug(slug: string): BlogPost | null {
  const filePath = path.join(BLOG_DIR, `${slug}.mdx`);
  if (!fs.existsSync(filePath)) {
    return null;
  }

  const fileContent = fs.readFileSync(filePath, 'utf8');
  const { frontmatter, content } = parseFrontmatter(fileContent);

  return {
    title: frontmatter.title || 'Untitled Post',
    description: frontmatter.description || '',
    publishedDate: frontmatter.publishedDate || '',
    author: frontmatter.author || 'Anonymous',
    readTime: frontmatter.readTime || '3 min read',
    ogImage: frontmatter.ogImage || '/blog/default.jpg',
    slug: frontmatter.slug || slug,
    content,
  };
}
