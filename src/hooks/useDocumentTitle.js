import { useEffect } from 'react';

const SITE_NAME = 'Luis Figueira';

/**
 * Sets the browser tab title for the current page ("Games · Luis Figueira").
 * Pass an already translated string so the title follows the language selector.
 * On the home page the site name goes first ("Luis Figueira · Full Stack Developer").
 */
const useDocumentTitle = (pageName, { home = false } = {}) => {
  useEffect(() => {
    if (!pageName) document.title = SITE_NAME;
    else document.title = home ? `${SITE_NAME} · ${pageName}` : `${pageName} · ${SITE_NAME}`;
  }, [pageName, home]);
};

export default useDocumentTitle;
