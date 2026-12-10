import { PROJECTS, OWNER, SITE } from '../config.js';

export { OWNER, SITE };

export const CARDS = PROJECTS.map((project, index) => ({
    ...project,
    index,
    lines: String(project.headline || project.tagline).split(/\s*\/\s*/),
    href: `/work/${project.id}/`
}));

export const COUNT = CARDS.length;
export const pad2 = (n) => String(n).padStart(2, '0');
