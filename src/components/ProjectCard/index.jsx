import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import './ProjectCard.css';

/**
 * ProjectCard Component
 * Displays a single project in the portfolio grid.
 * Supports expanding to show more details (description, tech stack, links).
 * 
 * @param {Object} props
 * @param {string} props.title - Project title
 * @param {string} props.image - Path to project thumbnail image
 * @param {string} props.descriptionKey - i18n key for the project description
 * @param {string[]} [props.tech] - Array of technology names used
 * @param {boolean} props.isOpen - Whether the card is currently expanded
 * @param {Function} props.onToggle - Handler to toggle expanded state
 */
const ProjectCard = ({ title, image, descriptionKey, tech, isOpen, onToggle }) => {
  const { t } = useTranslation();
  const [loaded, setLoaded] = useState(false);

  return (
    // The whole card toggles; role/tabIndex/keys make it usable without a mouse.
    <div
      className={`project-card ${isOpen ? 'open' : ''}`}
      role="button"
      tabIndex={0}
      aria-expanded={isOpen}
      onClick={onToggle}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onToggle();
        }
      }}
    >
      {/* Fixed height image container */}
      <div className="project-image-container">
        <img
          src={image}
          alt=""
          className={`project-image ${loaded ? 'loaded' : ''}`}
          loading="lazy"
          decoding="async"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          onLoad={() => setLoaded(true)}
        />
      </div>
      
      <div className="project-content">
        <h3 className="project-title">{title}</h3>

        {/* Expandable Content */}
        {isOpen && (
          <div className="project-details">
            <p className="project-description">{t(descriptionKey)}</p>
            
            {/* Tech Stack Badges */}
            <div className="project-tech">
              {tech?.map((item, idx) => (
                <span key={idx} className="tech-badge">{item}</span>
              ))}
            </div>


          </div>
        )}
      </div>
    </div>
  );
};

export default ProjectCard;
