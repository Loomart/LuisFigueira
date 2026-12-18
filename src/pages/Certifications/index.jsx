import React, { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import useDialog from '../../hooks/useDialog';
import './Certifications.css';
import { certifications } from '../../data/certifications';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const CertificationsGallery = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('certifications.title'));
  const [modalImg, setModalImg] = useState(null);
  const [modalAlt, setModalAlt] = useState('');

  const openModal = (img, name) => {
    setModalImg(img);
    setModalAlt(name);
  };

  const closeModal = useCallback(() => {
    setModalImg(null);
    setModalAlt('');
  }, []);
  const dialogRef = useDialog(closeModal, Boolean(modalImg));

  return (
    <section className="certifications-section">
      <h3 className="cert-title">{t('certifications.title')}</h3>

      <div className="certifications-grid">
        {certifications.map((cert, idx) => (
          <div className="cert-card" key={idx}>
            {/* The image is a mouse shortcut; keyboard and screen reader users get the button below. */}
            <img
              src={cert.img}
              alt=""
              className="cert-image"
              loading="lazy"
              decoding="async"
              onClick={() => openModal(cert.img, t(`certifications.gallery.${cert.key}`))}
            />
            <div className="cert-name">
              {t(`certifications.gallery.${cert.key}`)}
            </div>
            <button
              type="button"
              className="cert-button"
              onClick={() => openModal(cert.img, t(`certifications.gallery.${cert.key}`))}
            >
              {t('certifications.view', { defaultValue: 'Ver' })}
            </button>
          </div>
        ))}
      </div>

      {modalImg && (
        <div className="cert-modal" onClick={closeModal}>
          <div
            className="cert-modal-content"
            role="dialog"
            aria-modal="true"
            aria-label={modalAlt}
            tabIndex={-1}
            ref={dialogRef}
            onClick={(e) => e.stopPropagation()}
          >
            <button type="button" className="cert-modal-close" onClick={closeModal} aria-label={t('games.close')}>
              <span aria-hidden="true">✕</span>
            </button>
            <img src={modalImg} alt={modalAlt} />
          </div>
        </div>
      )}
    </section>
  );
};

export default CertificationsGallery;
