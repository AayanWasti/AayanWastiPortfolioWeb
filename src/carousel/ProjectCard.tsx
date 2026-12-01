import type { Project } from './projects';
import ProjectImage from './ProjectImage';
import './card-design.css';

// Presentation only. OrbitalCarousel controls size, position and motion.
export default function ProjectCard({ project, onClick }: { project: Project; onClick: () => void }) {
  return (
    <button type="button" className="orbit-card orbit-editorial" data-project={project.id}
      style={{ backgroundColor: project.accent }} onClick={onClick}
      aria-label={`Select ${project.name}`}>
      <span className="editorial-image">
        <ProjectImage key={project.galleryCover} path={project.galleryCover} alt={`${project.name} — AI-generated concept artwork`} />
      </span>
      <span className="editorial-shade" aria-hidden="true" />
      <span className="editorial-title">{project.name}</span>
      <span className="editorial-arrow" aria-hidden="true">↗</span>
    </button>
  );
}
