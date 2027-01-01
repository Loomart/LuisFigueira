import { createContext, useContext } from 'react';

/** Textos, formatos y navegación de la página, para no pasarlos por cada componente. */
export const F1Context = createContext(null);
export const usePage = () => useContext(F1Context);
