import { reg } from './registry';

/** Dibujo de cualquier elemento por su nombre; si no existe, se escribe como emoji. */
export const Art = ({ k, ...props }) => {
  const C = reg[k];
  if (C) return <C k={k} {...props} />;
  return <text textAnchor="middle" y="-8" fontSize="56">{k}</text>;
};
